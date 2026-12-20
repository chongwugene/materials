export const part=(name='',price='',sku='',qty='1',mpn='',maker='')=>({name,price,sku,qty,mpn,maker,unit:'ea'})
export const purchase=()=>({store:'',ref:'',extra:'0',tax:'0',subtotal:'',expected:'',parts:[part()]})
export const newJob=()=>({title:'New job',business:'',location:'',client:'',note:'',date:new Date().toLocaleDateString('sv-SE'),codes:true,suppliers:true,buys:[]})
export const money=n=>Number.isFinite(n)?(n/100).toLocaleString('en-US',{style:'currency',currency:'USD'}):'—'
export function num(value,d=2){
 const s=String(value).trim().replace(/^\$/,'')
 if(!new RegExp(`^-?(?:\\d{1,7}|\\d{1,3}(?:,\\d{3}){1,2}|)(?:\\.\\d{1,${d}})?$`).test(s)||!/\d/.test(s))return NaN
 const n=Number(s.replaceAll(',',''))
 return Math.abs(n)<=9999999?Math.round(n*10**d):NaN
}
export function amount(p){
 const v=num(p.qty,3)*num(p.price)
 return Number.isSafeInteger(v)?Math.sign(v)*Math.round(Math.abs(v)/1000):NaN
}
export function totals(buys){
 let sum=0,tax=0,extra=0
 for(const b of buys){
   for(const p of b.parts)sum+=amount(p)
   tax+=num(b.tax);extra+=num(b.extra)
 }
 return {sum,tax,extra,total:sum+tax+extra}
}
export function issue(b){
 if(!b.parts.length||b.parts.some(p=>!p.name.trim()||!p.unit.trim()||!num(p.qty,3)||!Number.isFinite(amount(p))))return 'Check each description, quantity, unit and price.'
 const {sum,total}=totals([b])
 if(!Number.isSafeInteger(total))return 'Enter tax and adjustments, or 0 if none.'
 if(b.subtotal.trim()&&sum!==num(b.subtotal))return 'Items do not match the receipt subtotal.'
 if(b.expected.trim()&&total!==num(b.expected))return 'Job cost does not match the receipt total.'
 return ''
}
export function rows(job){
 const map=new Map()
 for(const b of job.buys)for(const p of b.parts){
   const ids=p.maker.trim()&&p.mpn.trim()?['m',p.maker,p.mpn]:b.store.trim()&&p.sku.trim()?['s',b.store,p.sku,p.maker,p.mpn]:null
   const key=ids?JSON.stringify([...ids,p.unit,String(num(p.price))].map(s=>s.trim().toLowerCase())):Symbol()
   const r=map.get(key)||{...p,quantity:0,cost:0,sources:new Set()}
   r.quantity+=num(p.qty,3);r.cost+=amount(p)
   r.sources.add([job.suppliers&&b.store,job.codes&&p.sku&&(job.suppliers||!b.store)&&'#'+p.sku].filter(Boolean).join(' '))
   r.detail=[r.maker,job.codes&&r.mpn,...r.sources].filter(Boolean).join(' · ')
   map.set(key,r)
 }
 return [...map.values()]
}
export function restore(data){
 function pick(template,obj){
  const out={}
  for(const [key,v] of Object.entries(template)){
   if(Array.isArray(v))continue
   const val=obj[key]??v
   if(typeof val!==typeof v)throw Error()
   out[key]=val
  }
  return out
 }
 return data.map(j=>{
   if(typeof j.date==='number')j.date=new Date((j.date+978307200)*1000).toLocaleDateString('sv-SE')
   const job=pick(newJob(),j)
   job.buys=j.buys.map(b=>{
     const x=pick(purchase(),b)
     x.parts=b.parts.map(p=>pick(part(),p))
     if(issue(x))throw Error()
     return x
   })
   return job
 })
}
