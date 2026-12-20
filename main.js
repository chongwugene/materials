import '@fontsource-variable/inter/index.css'
import './style.css'
import {createIcons,Camera,Upload,FolderOpen,Plus,FileDown,ClipboardPaste,ChevronRight,Pencil,X,Trash2,ReceiptText,Share2,Download,Box,Check,ArrowUpRight,Smartphone,ScanLine} from 'lucide'
import {newJob,purchase,part,amount,totals,money,rows,issue,restore,num} from './model'
import {parse} from './parse'
const icons=()=>createIcons({icons:{Camera,Upload,FolderOpen,Plus,FileDown,ClipboardPaste,ChevronRight,Pencil,X,Trash2,ReceiptText,Share2,Download,Box,Check,ArrowUpRight,Smartphone,ScanLine}})
const $=s=>document.querySelector(s),main=$('main'),dialog=$('dialog')
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const icon=s=>`<i data-lucide="${s}"></i>`
const btn=(a,t,i='',c='')=>`<button data-act="${a}" class="${c}" type="button">${i?icon(i):''}${t}</button>`
const field=(obj,key,title,mode='text',required=false)=>`<label>${title}<input name="${key}" value="${esc(obj[key])}" ${required?'required':''} ${mode==='decimal'?'inputmode="decimal"':`type="${mode}"`} maxlength="250"></label>`
const key='materials.jobbook.1'
let jobs=[],selected=0,tab=0,job,draft,idx,raw='',source='',pdfFile,controller,blocked=false
try{
 const data=JSON.parse(localStorage.getItem(key)||'null')
 if(data){jobs=restore(data.jobs);selected=data.selected}
}catch{blocked=true}
if(!jobs.length)jobs.push(newJob())
function render(){
 job=jobs[selected]||jobs[0]
 const {sum,tax,extra,total}=totals(job.buys),lines=rows(job)
 if(!blocked)try{localStorage.setItem(key,JSON.stringify({jobs,selected}))}catch{blocked=true}
 main.innerHTML=`<header><div><strong><img src="./mark.svg" alt="">Materials</strong>${btn('jobs','Jobs','folder-open')}</div></header>
 <section>${blocked?'<p role="alert">Storage unavailable. Export your jobs before leaving.</p>':''}
 <div class="between title"><div><button data-act="details" class="link"><h1>${esc(job.title)}</h1>${icon('pencil')}</button><p>${esc([job.client,job.location,job.date&&new Date(job.date+'T12:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})].filter(Boolean).join(' · '))}</p></div>
 ${btn('report','PDF','file-down','export')}</div>
 <div class="hero"><div class="above">Total job cost</div><div class="number">${money(total)}</div>
 <div class="metrics">${[['Materials',sum],['Sales tax',tax],['Adjustments',extra]].map(([n,v])=>`<div>${n}<b>${money(v)}</b></div>`).join('')}</div></div>
 <div class="actions">${btn('camera','Scan receipt','camera','accent')}${btn('file','Upload','upload')}${btn('manual','Manual','plus')}${btn('paste','Paste','clipboard-paste')}</div>
 <div class="list"><nav>${btn('items','Materials <small>'+lines.length+'</small>','',!tab?'active':'')}${btn('buys','Purchases <small>'+job.buys.length+'</small>','',tab?'active':'')}</nav>
 ${!lines.length?`<div class="empty">${icon('receipt-text')}<h2>No purchases yet</h2><p>Scan a receipt, upload a photo or PDF,<br> paste an order, or enter items manually.</p></div>`:
 tab?job.buys.map((b,i)=>`<button class="row" data-act="edit-${i}"><span>${esc(b.store||'Manual purchase')}<sub>${esc(b.ref||b.parts[0].name)} · ${b.parts.length} lines</sub></span>${money(totals([b]).total)}${icon('chevron-right')}</button>`).join(''):
 lines.map(r=>`<div class="row"><span>${esc(r.name)}<sub>${esc(r.detail)}</sub><sub>${r.quantity/1000} ${esc(r.unit)} × ${money(num(r.price))}</sub></span>${money(r.cost)}</div>`).join('')+'<p class="center">Edit individual items under Purchases.</p>'}</div>
 <footer>${icon('smartphone')} ${blocked?'Unsaved':'Saved in this browser'} · ${btn('jobs','Transfer jobs','','link')}</footer></section>`
 icons()
}
function modal(title,body,actions='',save){
 dialog.innerHTML=`<form><div class="top between"><h2>${title}</h2>${btn('close','<span class="sr">Close</span>','x','link')}</div><article>${body}</article>${actions?`<div class="bottom">${actions}</div>`:''}</form>`
 $('form').onsubmit=e=>{e.preventDefault();save?.(new FormData(e.target))}
 icons()
 if(!dialog.open)dialog.showModal()
 $('article').scrollTop=0
}
function close(){
 controller?.abort();controller=null
 if(source)URL.revokeObjectURL(source)
 source='';raw='';draft=null;pdfFile=null
 dialog.close();dialog.innerHTML=''
}
dialog.oncancel=e=>{e.preventDefault();cancel()}
function cancel(){if(!draft||confirm('Discard this purchase draft?'))close()}
const submit=t=>`<button class="primary">${t}</button>`
function details(fresh=false){
 const j=fresh?{...newJob(),title:'',business:job.business}:job
 modal(fresh?'New job':'Job details',field(j,'title','Job name','text',true)+field(j,'client','Client')+field(j,'location','Site address')+field(j,'business','Your business and contact')+field(j,'date','Report date','date',true)+field(j,'note','Client note')+
 ['suppliers','codes'].map((k,i)=>`<label class="check"><input type="checkbox" name="${k}" ${j[k]?'checked':''}>Show ${i?'part numbers':'suppliers'} on PDF</label>`).join(''),(!fresh?btn('deletejob','Delete job','','danger'):'')+submit('Save job'),data=>{
   if(!data.get('title').trim())return alert('Enter a job name.')
   Object.assign(j,Object.fromEntries(data),{suppliers:data.has('suppliers'),codes:data.has('codes')})
   if(fresh){jobs.unshift(j);selected=0;tab=0}
   close();render()
 })
}
function library(){
 modal('Your jobs',jobs.map((j,i)=>`<button type="button" class="row" data-act="job-${i}"><span>${esc(j.title)}<sub>${esc(j.client)} · ${j.buys.length} purchases</sub></span>${money(totals(j.buys).total)}${icon(i===selected?'check':'chevron-right')}</button>`).join('')+
 `<h3>Transfer or back up jobs</h3><p>Jobs stay in this browser. Save a JSON file and import it on another device. Imports add copies. Back up before clearing browser data.</p><div class="pair">${btn('backup','All jobs','download')}${btn('one','This job','download')}</div>${btn('import','Import jobs','upload','wide')}`,btn('new','New job','plus','primary'))
}
function edit(b,index=-1){
 draft=b;idx=index
 modal(index>=0?'Edit purchase':raw||source?'Review receipt':'Manual entry',
 `${source?`<details open><summary>Original receipt</summary>${pdfFile?`<a href="${source}" target="_blank" rel="noopener">Open PDF</a>`:`<a href="${source}" target="_blank" rel="noopener"><img src="${source}" alt="Receipt"></a>`}</details>`:''}
 ${raw?`<details><summary>Recognized text</summary><pre>${esc(raw)}</pre></details>`:''}
 <p>${raw||source?'Check every item and price against the original. ':''}Use negative quantities for returns.</p><div class="pair">${field(b,'store','Supplier')}${field(b,'ref','Private reference')}</div><div id="parts"></div>
 ${btn('add','Add item','plus','wide')}
 <h3>Purchase costs</h3>
 <div class="pair">${field(b,'tax','Sales tax','decimal') }${field(b,'extra','Fees / credits')}</div>
 <p>Optional checks below. Clear both if using only part of a receipt and adjust the tax.</p>
 <div class="pair">${field(b,'subtotal','Receipt subtotal','decimal')}${field(b,'expected','Receipt total','decimal')}</div>
 ${index>=0?btn('deletebuy','Remove purchase','trash-2','danger'):''}`,
 `<div class="status"><div id="calc"></div><small id="issue" role="status"></small></div>`+submit('Save purchase'),()=>{
    if(issue(b))return alert(issue(b))
    if(job.buys.some((x,i)=>i!==index&&x.store.trim().toLowerCase()===b.store.trim().toLowerCase()&&totals([x]).total===totals([b]).total)&&!confirm('Same supplier and amount as an existing purchase. Save again?'))return
    if(index<0)job.buys.push(b);else job.buys[index]=b
    close();render()
 })
 $('form').oninput=e=>{
   const el=e.target,p=el.closest('[data-line]')
   if(el.name)(p?b.parts[p.dataset.line]:b)[el.name]=el.value
   calc()
 }
 drawParts()
}
function drawParts(){
 $('#parts').innerHTML=draft.parts.map((p,i)=>`<fieldset data-line="${i}"><div class="between"><b>Item ${i+1} · <output></output></b>${btn('remove-'+i,'<span class="sr">Remove item</span>','trash-2','link')}</div>
 ${field(p,'name','Description','text',true)}<div class="trio">${field(p,'qty','Quantity','text',true)}${field(p,'unit','Unit','text',true)}${field(p,'price','Unit cost','decimal',true)}</div>
 <details ${p.sku||p.mpn||p.maker?'open':''}><summary>SKU and manufacturer</summary>${field(p,'sku','Store SKU or UPC')}<div class="pair">${field(p,'maker','Manufacturer')}${field(p,'mpn','Part number')}</div></details></fieldset>`).join('')
 icons();calc()
}
function calc(){
 const t=totals([draft])
 document.querySelectorAll('output').forEach((o,i)=>o.textContent=money(amount(draft.parts[i])))
 $('#calc').textContent='Items '+money(t.sum)+' · Total '+money(t.total)
 $('#issue').textContent=issue(draft)
}
async function readFile(input){
 const f=input.files[0];input.value=''
 if(!f)return
 if(input.id==='import'){
  try{
   const incoming=restore(JSON.parse(await f.text()))
   if(!incoming.length)throw Error()
   if(!confirm('Add '+incoming.length+' jobs to this browser?'))return
   jobs=incoming.concat(jobs);selected=tab=0;close();render()
  }catch{alert('Choose a valid Materials JSON backup.')}
  return
 }
 controller=new AbortController()
 const {signal}=controller
 source=URL.createObjectURL(f);pdfFile=/\.pdf$/i.test(f.name)||f.type==='application/pdf'
 modal('Scanning receipt',`<div class="empty">${icon('scan-line')}<h3 id="progress">Loading scanner…</h3><p>Keep this window open. Your receipt stays on this device.</p></div>`,btn('close','Cancel'))
 try{
   const {scan}=await import('./scan')
   if(signal.aborted)return
   const text=await scan(f,s=>{if(!signal.aborted)$('#progress').textContent=s},signal)
   if(signal.aborted)return
   raw=text;edit(parse(raw))
 }catch{
   if(!signal.aborted){alert('Could not read this file. Try a clear JPEG, an unlocked PDF, or enter items by hand.');close()}
 }
}
document.querySelectorAll('input[type=file]').forEach(el=>el.onchange=()=>readFile(el))
function download(blob,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
async function report(){
 if(!job.buys.length)return alert('Add a purchase first.')
 modal('Materials summary','Preparing PDF…')
 const active=$('form')
 try{
  const {makePDF}=await import('./report')
  if(active!==$('form'))return
  pdfFile=new File([makePDF(job)],job.title.replace(/[^\p{L}\p{N} -]/gu,'_')+' - Materials.pdf',{type:'application/pdf'})
  source=URL.createObjectURL(pdfFile)
  modal('Materials summary',`<h3>${esc(job.title)}</h3><p>${esc([job.client,job.location].filter(Boolean).join(' · '))}</p><h2>${money(totals(job.buys).total)}</h2><p>Check the PDF before sending. Change supplier and part number visibility in Job details.</p><a class="wide" href="${source}" target="_blank" rel="noopener">Open preview ${icon('arrow-up-right')}</a>`,btn('savepdf','Download','download','primary')+(navigator.canShare?.({files:[pdfFile]})?btn('share','Share','share-2'):''))
 }catch(e){close();alert(e.message)}
}
document.addEventListener('click',async e=>{
 const action=e.target.closest('[data-act]')?.dataset.act
 if(!action)return
 const [a,n]=action.split('-'),i=Number(n)
 switch(a){
  case 'close':cancel();break
  case 'jobs':library();break
  case 'new':details(true);break
  case 'details':details();break
  case 'job':selected=i;tab=0;close();render();break
  case 'items':case 'buys':tab=Number(a==='buys');render();break
  case 'file':case 'camera':case 'import':$('#'+a).click();break
  case 'manual':edit(purchase());break
  case 'paste':modal('Paste receipt',`<label>Order email or receipt text<textarea name="text" required rows="11"></textarea></label>`,submit('Review items'),d=>{raw=d.get('text');edit(parse(raw))});break
  case 'edit':edit(structuredClone(job.buys[i]),i);break
  case 'remove':if(draft.parts[i].name&&!confirm('Remove this item?'))return;draft.parts.splice(i,1);drawParts();break
  case 'add':draft.parts.push(part());drawParts();$('#parts fieldset:last-child input').focus();break
  case 'deletejob':if(confirm('Delete '+job.title+' and all its purchases?')){jobs.splice(selected,1);if(!jobs.length)jobs.push(newJob());selected=tab=0;close();render()}break
  case 'deletebuy':if(confirm('Remove this purchase?')){job.buys.splice(idx,1);close();render()}break
  case 'backup':case 'one':download(new Blob([JSON.stringify(a==='one'?[job]:jobs)],{type:'application/json'}),'Materials-'+Date.now()+'.json');break
  case 'report':report();break
  case 'savepdf':download(pdfFile,pdfFile.name);break
  case 'share':try{await navigator.share({files:[pdfFile]})}catch(err){if(err.name!=='AbortError')alert('Unable to share. Download the PDF first.')}break
 }
})
window.addEventListener('storage',e=>{if(e.key===key){blocked=true;alert('Jobs changed in another tab. Reload to use those changes. Export any unsaved work first.')}})
render()
