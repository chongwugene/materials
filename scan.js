import { createWorker } from 'tesseract.js'
import workerPath from 'tesseract.js/dist/worker.min.js?url'
import corePath from 'tesseract.js-core/tesseract-core-lstm.wasm.js?url'

export function enhance(source) {
  const canvas=document.createElement('canvas')
  const scale=Math.min(2.5,1850/source.width,3200/source.height)
  const w=canvas.width=Math.round(source.width*scale),h=canvas.height=Math.round(source.height*scale)
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  ctx.fillStyle='white';ctx.fillRect(0,0,w,h)
  ctx.drawImage(source,0,0,w,h)
  const pixels=ctx.getImageData(0,0,w,h)
  // Normalize uneven lighting and phone shadows against a blurred background.
  if(!('filter' in ctx))return canvas
  ctx.filter='blur(13px)';ctx.drawImage(canvas,0,0)
  const bg=ctx.getImageData(0,0,w,h).data,a=pixels.data
  for(let i=0;i<a.length;i+=4){
    const gray=(a[i]+2*a[i+1]+a[i+2])/4
    const base=(bg[i]+2*bg[i+1]+bg[i+2])/4
    a[i]=a[i+1]=a[i+2]=Math.min(gray*1.65,285+(gray-base)*3.4)
  }
  ctx.putImageData(pixels,0,0)
  return canvas
}
export async function scan(file,progress,signal) {
  let worker,doc
  const stop=()=>worker?.terminate()
  signal.addEventListener('abort',stop)
  try{
    let page=1
    const pdf=/\.pdf$/i.test(file.name)||file.type==='application/pdf'
    if(pdf){
      const lib=await import('pdfjs-dist/legacy/build/pdf.mjs')
      lib.GlobalWorkerOptions.workerSrc=(await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')).default
      doc=await lib.getDocument({data:await file.arrayBuffer(),isEvalSupported:false}).promise
    }
    async function prepare(){
    if(worker)return
    worker=await createWorker('eng',1,{workerPath:new URL(workerPath,location.href).href,corePath:new URL(corePath,location.href).href,langPath:new URL('./ocr',location.href).href,workerBlobURL:false,logger:m=>{
      if(m.status==='recognizing text')progress('Reading page '+page+' · '+Math.round(m.progress*100)+'%')
    }})
    signal.throwIfAborted()
    await worker.setParameters({tessedit_pageseg_mode:'6'})
    }
    const lines=[]
    for(;page<=(doc?.numPages||1);page++){
      let src
      if(doc){
        const p=await doc.getPage(page),v=p.getViewport({scale:1})
        signal.throwIfAborted()
        const content=await p.getTextContent()
        const rows=[]
        for(const t of content.items.filter(t=>t.str?.trim()).sort((a,b)=>b.transform[5]-a.transform[5])){
          const last=rows.at(-1)
          if(last&&Math.abs(t.transform[5]-last[0].transform[5])<Math.max(2,t.height*.36))last.push(t)
          else rows.push([t])
        }
        const text=rows.map(row=>row.sort((a,b)=>a.transform[4]-b.transform[4]).map(t=>t.str.trim()).join(' ')).join('\n')
        if(text.length>35&&/\d+\.\d\d/.test(text)&&/[a-z]{3}/i.test(text)){
          lines.push(text)
          continue
        }
        const viewport=p.getViewport({scale:Math.min(1800/v.width,2800/v.height)})
        src=document.createElement('canvas');src.width=viewport.width;src.height=viewport.height
        await p.render({canvas:src,viewport}).promise
      }else src=await createImageBitmap(file)
      await prepare()
      const canvas=enhance(src)
      src.close?.()
      lines.push((await worker.recognize(canvas)).data.text)
      canvas.width=1
    }
    return lines.join('\n')
  }finally{stop();doc?.destroy();signal.removeEventListener('abort',stop)}
}
