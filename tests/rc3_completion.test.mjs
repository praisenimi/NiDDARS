import test from 'node:test';import assert from 'node:assert/strict';
import {SPEC,blank,change,evaluate,finalise,researchInterpretation} from '../src/core.mjs';
import {importJSON} from '../src/collection.mjs';
const id='SIM-1234567890abcdef1234567890abcdef';
test('Separate draft score availability from finalisation and interpretation in every mode',()=>{
 for(const mode of ['integrated','standalone_frequency','standalone_binary']){
  let r=blank(mode,id);for(const row of r.responses)r=change(r,row.item_id,'answered',mode==='standalone_binary'?'B1':row.item_id==='nidst_q24'?'S0':row.item_id==='nidst_q25'?'M0':'F6');
  assert.equal(evaluate(r).nidrs_total,30);
  for(const row of r.responses)for(const status of ['missing','declined','unclear']){
   const incomplete=change(r,row.item_id,status,null);const nonScored=mode==='integrated'&&!SPEC.mapping.some(m=>m.nidst_item_id===row.item_id);assert.equal(evaluate(incomplete).nidrs_total,nonScored?30:null);
   assert.equal(researchInterpretation(evaluate(incomplete)),null);assert.throws(()=>finalise(incomplete));
   assert.throws(()=>importJSON(JSON.stringify({format:'NiDDARS-collection-0.2',records:[{...incomplete,state:'finalised'}]})));
  }
  if(mode==='integrated'){const milk=change(r,'nidst_q25','not_applicable',null);assert.equal(evaluate(milk).nidrs_total,30);assert.equal(finalise(milk).state,'finalised');}
 }
});
