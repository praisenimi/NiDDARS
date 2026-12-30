import test from 'node:test';import assert from 'node:assert/strict';
import {SPEC,blank,change,evaluate,finalise,researchInterpretation,displayItem,report} from '../src/core.mjs';
import {importJSON} from '../src/collection.mjs';
test('D-01 reviewer scenario: two three-point components, fruit declined, score 6 only in draft',()=>{
 let r=blank('integrated','SIM-'+'b'.repeat(32));
 for(const row of r.responses)r=change(r,row.item_id,'answered',row.item_id==='nidst_q24'?'S0':row.item_id==='nidst_q25'?'M0':['nidst_q10','nidst_q11'].includes(row.item_id)?'F1':'F0');
 for(const status of ['declined','missing','unclear']){
  const partial=change(r,'nidst_q01',status,null),s=evaluate(partial);
  assert.deepEqual([s.nidst_status,s.nidrs_status,s.nidrs_total,s.clinical_category],['INCOMPLETE','COMPLETE',6,null]);
  assert.deepEqual(s.nidst_missing,['nidst_q01']);assert.equal(researchInterpretation(s),null);
  assert.throws(()=>finalise(partial));assert.throws(()=>importJSON(JSON.stringify({format:'NiDDARS-collection-0.2',records:[{...partial,state:'finalised'}]})));
 }
 assert.equal(finalise(r).state,'finalised');assert.equal(researchInterpretation(evaluate(r)).category,'Lower dietary-risk group');
});
test('D-03 editorial changes affect presentation only, retain question 24 punctuation and source codes',()=>{
 const integrated=SPEC.modes.integrated;
 for(const [q,before,after] of [[3,'Maise','Maize'],[4,'Semolina,Fonio','Semolina, Fonio'],[19,'5live','5Alive'],[22,'Fura da nonon','Fura da nono']]){
  const item=integrated[q-1];assert(item.examples_or_prompt.includes(before));assert(displayItem(item).examples_or_prompt.includes(after));assert.deepEqual(displayItem(item).codes,item.codes);
 }
 assert.equal(displayItem(integrated[13]).label,'Fast (takeaway) foods');assert.equal(displayItem(integrated[24]).label,'What type of milk do you usually drink?');
 assert(displayItem(integrated[23]).examples_or_prompt.endsWith('?'));
 for(const mode of ['standalone_frequency','standalone_binary'])assert(displayItem(SPEC.modes[mode][8]).examples_or_prompt.includes('5Alive'));
 const r=blank('integrated','SIM-'+'c'.repeat(32));assert.equal(report(r).responses[24].label,'What type of milk do you usually drink?');
});
