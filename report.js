import {jsPDF} from 'jspdf'
import {money,rows,totals,num} from './model.js'
export function makePDF(j){
 const d=new jsPDF({unit:'pt',format:'letter',compress:true})
 const ink='#122f30',gray='#536964',green='#106550'
 let y=0,page=0
 const text=(s,x,t,size=10,color=ink,bold=false,right=false)=>{
   d.setFont('helvetica',bold?'bold':'normal').setTextColor(color).setFontSize(size)
   d.text(s,x,t,{align:right?'right':'left'})
 }
 function wrap(s,w,size,bold=false){
   d.setFont('helvetica',bold?'bold':'normal').setFontSize(size)
   return s?d.splitTextToSize(s,w):[]
 }
 const rule=()=>d.setDrawColor('#d4dedb').line(40,y,572,y)
 function start(table=true){
   if(page++)d.addPage()
   d.setFillColor(green).rect(40,34,30,4,'F')
   text('Cost breakdown only   /   No payment requested',40,755,9,gray)
   text('Page '+page,572,755,9,gray,false,true)
   text(j.date,572,56,10,gray,false,true)
   y=56
   for(const [s,z,c,b] of [[j.business||'JOB MATERIALS',11,green,true],['Materials summary',24,ink,true],[j.title,14,ink,true],[[j.client,j.location].filter(Boolean).join('   /   '),10,gray,false]]){
     const lines=wrap(s,414,z,b)
     if(lines.length){text(lines,40,y,z,c,b);y+=z*1.2*lines.length+(z===11?16:6)}
   }
   if(y>375)throw Error('Shorten the job details to fit the page.')
   y+=6
   if(!table)return
   d.setFillColor(ink).rect(40,y,532,25,'F')
   for(const [s,x] of [['MATERIAL',48],['QUANTITY',379],['UNIT COST',470],['AMOUNT',564]])text(s,x,y+16,9,'#ffffff',true,x>48)
   y+=25
 }
 start()
 for(const r of rows(j)){
   const name=wrap(r.name,244,10,true),detail=wrap(r.detail,244,9),qty=wrap(r.quantity/1000+' '+r.unit,77,9)
   const height=12+Math.max(12*name.length+11*detail.length,qty.length*11)
   if(y+height>721)start()
   if(y+height>721)throw Error('Shorten the item details to fit the report.')
   text(name,48,y+15,10,ink,true)
   if(detail.length)text(detail,48,y+15+name.length*12,9,gray)
   text(qty,379,y+15,9,ink,false,true)
   text(money(num(r.price)),470,y+15,9,ink,false,true)
   const s=money(r.cost)
   if(s.length>18)throw Error('Amount too large for the report.')
   text(s,564,y+15,s.length>14?8:9,ink,true,true)
   y+=height;rule()
 }
 const {sum,extra,tax,total}=totals(j.buys)
 if(y+100>725)start(false)
 y+=23
 for(const [label,cost] of [['Materials',sum],['Adjustments',extra],['Sales tax',tax],['Total cost',total]]){
   if(label==='Adjustments'&&!cost)continue
   const b=label==='Total cost',size=b?14:10
   text(label,300,y,size,b?green:gray,b)
   text(money(cost),564,y,size,b?green:ink,b,true)
   y+=21
 }
 if(j.note){
  const note=wrap(j.note,515,10)
  if(y+note.length*12>727)start(false)
  text(note,40,y,10,gray)
 }
 return d.output('blob')
}
