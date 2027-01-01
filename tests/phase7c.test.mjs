import test from 'node:test'
import assert from 'node:assert/strict'
import {act,empty,midnight} from '../lib/model.ts'
test('rescheduling preserves charge and rejects conflicts and cashier access',()=>{
 const s=empty(), d=midnight('2027-01-01'), now=d+8
 const book=start=>act(s,{action:'book',key:crypto.randomUUID().replaceAll('-',''),start,duration:1,a:0,qty:1,total:1000,name:'Test team',phone:'03000000000',method:'Cash in hand'},'owner',now)
 const b=book(d+12); book(d+13)
 const move=start=>({action:'reschedule',id:b.id,start})
 assert.throws(()=>act(s,move(d+13),'owner',now)); assert.throws(()=>act(s,move(d+14),'cashier',now)); assert.equal(b.start,d+12)
 act(s,move(d+14),'owner',now); assert.equal(b.start,d+14); assert.equal(b.total,1000)
})
