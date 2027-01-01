import test from 'node:test'
import assert from 'node:assert/strict'
import {act, empty, midnight, price} from '../lib/model.ts'
const friday=midnight('2027-01-01'), saturday=friday+24
 test('weekend rates are optional and respect day/night boundaries',()=>{
 const s=empty(); assert.equal(price(0,saturday+12,s.settings),s.settings.day)
 const f={action:'config',...s.settings,weekendDay:1300,weekendNight:1900}
 assert.throws(()=>act(s,f,'cashier'))
 act(s,f,'owner'); assert.equal(price(0,friday+12,s.settings),1000)
 assert.equal(price(0,saturday+12,s.settings),1300)
 assert.equal(price(0,saturday+18,s.settings),1900)
 assert.equal(price(1,saturday+12,s.settings),150)
 assert.throws(()=>act(s,{...f,weekendDay:-1},'owner'))
 act(s,{...f,weekendDay:null,weekendNight:null},'owner')
 assert.equal(price(0,saturday+12,s.settings),1000)
 })
