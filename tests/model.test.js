import test from 'node:test'
import assert from 'node:assert/strict'
import {rows,issue,totals,purchase,newJob,part,amount,restore} from '../model.js'
import {parse} from '../parse.js'
import {makePDF} from '../report.js'
test('rounding, credits and returns',()=>{
 assert.equal(amount(part('Wire','1','','-1.125')),-113)
 const b={...purchase(),tax:'0.9',extra:'-2',parts:[part('Box','5.58','','2')]}
 assert.equal(totals([b]).total,1006)
})
test('store IDs are local, manufacturer IDs consolidate',()=>{
 const j=newJob()
 j.buys=['A','B'].map(store=>({...purchase(),store,parts:[part('Plate','2','123')]}))
 assert.equal(rows(j).length,2)
 for(const b of j.buys)Object.assign(b.parts[0],{maker:'Brand',mpn:'ABC'})
 assert.equal(rows(j)[0].cost,400)
 assert.deepEqual(restore([j]),[j])
 j.buys[1].parts[0].price='1'
 assert.equal(rows(j).length,2)
})
test('a subtotal mismatch blocks saving',()=>{
 const b=parse('Hardware\n123456 wire $3.75\nSUBTOTAL 3.78\nSALES TAX 0.21\nTOTAL 3.99')
 assert.match(issue(b),/subtotal/)
 b.parts[0].price='3.78'
 assert.equal(issue(b),'')
})
test('unpriced pickup and unknown sales tax require review',()=>{
 const b=parse('Grainger\nBrand STATUS QTY 1\nReceptacle\nItem # 123X')
 assert.equal(b.parts[0].sku,'123X')
 assert.ok(issue(b))
 b.parts[0].price='20'
 assert.match(issue(b),/tax/)
})
test('multi-page PDF',async()=>{
 const j=newJob()
 j.buys=[{...purchase(),parts:Array.from({length:120},(_,i)=>part('Item '+i,'1'))}]
 const raw=await makePDF(j).text()
 assert.ok(raw.startsWith('%PDF'))
 assert.ok(raw.match(/\/Type \/Page\b/g).length>3)
})
