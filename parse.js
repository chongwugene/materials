import {purchase,part,amount,num} from './model.js'
export function parse(raw){
 const b=purchase()
 b.parts=[];b.tax=''
 b.store=/lo[wv]e['’]?s|item #.*model #/i.test(raw)?'Lowe’s':/home depot|how doers|internet #/i.test(raw)?'Home Depot':/grain\s*ger/i.test(raw)?'Grainger':''
 const lines=raw.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
 let ended=false
 for(let i=0;i<lines.length;i++){
  const s=lines[i],l=n=>lines[i+n]||''
  let a
  if(!/unit price/i.test(s)&&(a=s.match(/\b(?:sub\s*total|materials):?\s*\$?([\d,]+\.\d\d)/i))){b.subtotal=a[1];ended=true;continue}
  if((a=s.match(/\btax:?\s*\$?(-?[\d,]+\.\d\d)/i))){b.tax=a[1];ended=true;continue}
  if((a=s.match(/\btotal(?: cost)?:?\s*\$?(-?[\d,]+\.\d\d)/i))){b.expected=a[1];ended=true;continue}
  if(ended||/\b(visa|cash|amex|mastercard|payment|debit|credit|auth|change|tracking|savings|discount|balance|amount|unit price|shipping|tax|invoice)\b/i.test(s))continue
  if((a=s.match(/^(.+?)\s+(-?\d+(?:\.\d+)?)\s*(ea|ft|in|pcs?|each|box|pk|pack|roll|lb|set|yd|m|units?)?\s+\$?(-?[\d,]+\.\d\d)\s+\$?(-?[\d,]+\.\d\d)$/i))){
   const code=a[1].match(/^(\d{5,16})\s+(.+)$/)
   const row=part(code?.[2]||a[1],a[4],code?.[1],a[2])
   row.unit=a[3]||'ea'
   if(amount(row)!==num(a[5]))row.price=''
   b.parts.push(row)
  }else if((a=s.match(/item\s*#:?\s*(\S+).*model\s*#:?\s*(\S+)/i))){
   const q=(l(-2)+' '+l(-1)).match(/(.+?)\s+qty:?\s*(\d+)/i)
   b.parts.push(part(q?.[1]||l(-2),l(1).match(/unit price:?\s*\$?([\d,.]+)/i)?.[1],a[1],q?.[2],a[2]))
  }else if((a=s.match(/\bsku\s*#?:?\s*(\S+)/i))){
   let j=i-1
   while(j>0&&i-j<5&&!/^[A-Z &.-]{2,}$/.test(lines[j])&&!/qty|tracking/i.test(lines[j-1]))j--
   const name=lines.slice(Math.max(0,j+1),i).join(' ')||l(-1)
   const q=lines.slice(i+1,i+5).join(' ').match(/qty:?\s*(\d+)\s*\$?([\d,]+\.\d\d)/i)
   b.parts.push(part(name,q?.[2],a[1],q?.[1],name.match(/\(([\w-]+)\)$/)?.[1],lines[j]))
  }else if((a=s.match(/item\s*#\s*(\w+)/i))){
   const block=lines.slice(Math.max(0,i-7),i).join('\n')
   const m=block.match(/([^\n]*?)\s+status\s+qty:?\s*(\d+)\s+([\s\S]+)/i)
   if(m)b.parts.push(part(m[3].replace(/ready for pickup|[»!]/ig,'').trim(),l(1).match(/\$([\d,.]+)/)?.[1],a[1],m[2],'',m[1]))
  }else if((a=s.match(/(?:^|\s)(\d{5,16}|[A-Z\d]{10,16})\s+(.+?)\s*(?:<A[=»>])?\s*\$?(-?[\d,]+\.\d\d)\b/i))){
   let name=a[2]
   if(b.store==='Home Depot'&&l(1)&&!/\d{6}|subtotal|\.\d\d/i.test(l(1)))name=l(1)
   b.parts.push(part(name,a[3],a[1]))
  }else if((a=s.match(/(\d+?)\s*[@0x]\s*(\d+\.\d\d).*?\d+\.\d\d/i))&&/\d{6}/.test(l(-2))){
   b.parts.push(part(l(-1),a[2],l(-2).match(/\d{6,}/)[0],a[1]))
  }else if((a=s.match(/^(.+?)\s+(\d+(?:\.\d+)?)\s*[@x]\s*\$?([\d,]+\.\d\d)(?:\s+\$?[\d,]+\.\d\d)?$/i))){
   b.parts.push(part(a[1],a[3],'',a[2]))
  }else if(!/qty/i.test(s)&&(a=s.match(/^(.+?[a-z].*?)\s+\$?(-?[\d,]+\.\d\d)$/i)))b.parts.push(part(a[1],a[2]))
 }
 if(!b.parts.length)b.parts.push(part())
 return b
}
