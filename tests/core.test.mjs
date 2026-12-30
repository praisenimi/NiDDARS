import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SPEC,blank,evaluate,change,finalise,revise,report} from '../src/core.mjs';
import {createStore,exportJSON,exportCSV,importJSON} from '../src/collection.mjs';
const id='SIM-1234567890abcdef1234567890abcdef';
const complete=(mode,values={})=>{const r=blank(mode,id);for(const row of r.responses){row.status='answered';row.response_code=values[row.item_id]??(mode==='standalone_binary'?'B0':row.item_id==='nidst_q24'?'S0':row.item_id==='nidst_q25'?'M0':'F0');}return r;};
const oracle=JSON.parse(readFileSync(new URL('../fixtures/oracle.json',import.meta.url)));
let n=0;
for(const c of oracle){
 test('Python oracle '+(++n)+' '+c.mode,()=>{
  const vals={};for(const [k,v] of Object.entries(c.values))vals[k]=typeof v==='string'?v:(c.mode==='standalone_binary'?'B':'F')+v;
  const result=evaluate(complete(c.mode,vals));assert.equal(result.nidrs_status,'COMPLETE');assert.equal(result.nidrs_total,c.total);
  for(const comp of result.components){assert.equal(comp.group,c.groups[comp.item_id]);assert.equal(comp.points,c.points[comp.item_id]);}
 });
}
for(const m of SPEC.mapping)for(const status of ['missing','declined','unclear']){
 test('mapped nonresponse '+m.nidst_item_id+' '+status,()=>{const r=change(complete('integrated'),m.nidst_item_id,status,null),s=evaluate(r);assert.equal(s.nidrs_total,null);assert.equal(s.nidrs_status,'INCOMPLETE');assert.throws(()=>finalise(r));});
}
for(const item of SPEC.modes.integrated.filter(i=>!SPEC.mapping.some(m=>m.nidst_item_id===i.item_id)))for(const status of ['missing','declined','unclear']){
 test('nonmapped nonresponse '+item.item_id+' '+status,()=>{const r=change(complete('integrated'),item.item_id,status,null),s=evaluate(r);assert.equal(s.nidrs_total,0);assert.equal(s.nidrs_status,'COMPLETE');assert.equal(s.nidst_status,'INCOMPLETE');assert.throws(()=>finalise(r));});
}
for(const mutation of [
 r=>r.score_version='wrong',r=>r.form_version='wrong',r=>r.schema_version='1',r=>r.application_version='1',r=>r.synthetic=false,r=>r.name='patient',r=>r.assessment_id='=bad',r=>r.revision=0,r=>r.mode='mixed',r=>r.responses=null,r=>r.responses.pop(),r=>r.responses.push(r.responses[0]),r=>r.responses[0].item_id='unknown',r=>r.responses[0].response_code=0,r=>r.responses[0].response_code='S0',r=>r.responses[0].status='other',r=>r.responses[0].status='missing',r=>{r.responses[0].status='invalid';r.responses[0].response_code=null;},r=>{r.responses[0].status='not_applicable';r.responses[0].response_code=null;},r=>r.responses[0].note='free text',r=>r.responses[0]=null,r=>r.state='deleted'
]){
 test('malformed record '+mutation.toString(),()=>{const r=complete('integrated');mutation(r);const s=evaluate(r);assert.equal(s.nidrs_status,'INVALID');assert.equal(s.nidrs_total,null);assert.throws(()=>report(r));});
}
test('milk not applicable',()=>{const r=change(complete('integrated'),'nidst_q25','not_applicable',null);assert.equal(evaluate(r).nidst_status,'COMPLETE');assert.equal(evaluate(r).nidrs_total,0);});
test('table salt independent',()=>{for(const code of ['S0','S1','S2'])assert.equal(evaluate(change(complete('integrated'),'nidst_q24','answered',code)).nidrs_total,0);});
test('milk type independent',()=>{for(const code of ['M0','M1','M2'])assert.equal(evaluate(change(complete('integrated'),'nidst_q25','answered',code)).nidrs_total,0);});
test('all high maximum',()=>{const r=complete('standalone_binary',Object.fromEntries(SPEC.mapping.map(m=>[m.nidrs_item_id,'B1'])));assert.equal(evaluate(r).nidrs_total,30);assert.equal(evaluate(r).clinical_category,null);});
test('standalone mode mismatch',()=>{const r=complete('standalone_binary');r.responses[0].response_code='F1';assert.equal(evaluate(r).nidrs_status,'INVALID');});
test('standalone missing',()=>{for(const m of ['standalone_binary','standalone_frequency']){assert.equal(evaluate(blank(m,id)).nidrs_total,null);assert.throws(()=>finalise(blank(m,id)));}});
test('record finalisation and revision preserves original',()=>{const initial=complete('integrated');const r=finalise(initial);const store=createStore();store.save(r);assert.throws(()=>change(r,'nidst_q11','answered','F1'));const next=finalise(change(store.beginRevision(id),'nidst_q11','answered','F1'));store.save(next);assert.equal(evaluate(store.list()[0]).nidrs_total,0);assert.equal(evaluate(store.list()[1]).nidrs_total,3);next.responses[0].response_code='F6';assert.equal(store.list()[1].responses[0].response_code,'F0');assert.throws(()=>store.save(r));});
test('collection gap rejected',()=>{const r=finalise(complete('integrated'));assert.throws(()=>exportJSON([finalise(revise(r))]));});
test('draft export rejected',()=>assert.throws(()=>exportJSON([complete('integrated')])));
test('JSON round trip and CSV',()=>{const r=finalise(complete('integrated'));const text=exportJSON([r]);assert.deepEqual(importJSON(text),[r]);const csv=exportCSV([r]);assert.equal(csv.trimEnd().split('\r\n').length,26);assert.match(csv,/"nidrs01","0","0"/);});
test('import validation and atomic replacement',()=>{const store=createStore();const r=finalise(complete('integrated'));store.save(r);for(const input of ['null','{}','{"format":"wrong","records":[]}',JSON.stringify({format:'NiDDARS-collection-0.2',records:[{...r,synthetic:false}]}), ' '.repeat(5_000_001)]){assert.throws(()=>store.replace(input));assert.equal(store.list().length,1);}store.clear();assert.deepEqual(store.list(),[]);});
test('empty export',()=>{assert.equal(exportCSV([]).split('\r\n').length,2);assert.deepEqual(importJSON(exportJSON([])),[]);});
test('forged final incomplete',()=>{const r=blank('integrated',id);r.state='finalised';assert.equal(evaluate(r).nidrs_status,'INVALID');});
test('source spec frozen',()=>assert.throws(()=>{SPEC.mapping[0].weight=999;}));
test('standalone binary report preserves component-specific labels',()=>{const r=complete('standalone_binary',{nidrs01:'B1'});const out=report(r);assert.equal(out.responses[0].response_label,SPEC.modes.standalone_binary[0].high_label);assert.equal(out.responses[1].response_label,SPEC.modes.standalone_binary[1].low_label);});
