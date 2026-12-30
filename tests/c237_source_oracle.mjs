// Independent vector transcribed from thesis Table 5.5, not generated from implementation spec.
import assert from 'node:assert/strict';
import {writeFileSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const root=resolve(process.argv[2]);const dest=process.argv[3];
const {blank,evaluate,report,finalise}=await import(pathToFileURL(root+'/src/core.mjs'));
const {importJSON,exportJSON,exportCSV,createStore}=await import(pathToFileURL(root+'/src/collection.mjs'));
const {tables}=await import(pathToFileURL(root+'/research/export.mjs'));
const Q=[11,8,10,13,14,16,17,18,19,20,23],T=[1,2,1,2,2,3,3,1,2,1,3],W=[3,3,3,4,2,1,2,3,3,3,3];
const rid='SIM-'+'a'.repeat(32);const suffix=n=>String(n).padStart(2,'0');
const id=(mode,i)=>mode==='integrated'?'nidst_q'+suffix(Q[i]):'nidrs'+suffix(i+1);
function base(mode){let r=blank(mode,rid);for(const item of r.responses){item.status='answered';item.response_code=mode==='standalone_binary'?'B0':item.item_id==='nidst_q24'?'S0':item.item_id==='nidst_q25'?'M0':'F0';}return r;}
function set(r,i,v,status='answered'){let item=r.responses.find(x=>x.item_id===id(r.mode,i));item.status=status;item.response_code=v;}
const result={modes:{},invalid_controls:[],source:'Thesis Table 5.5 pp 171 and S5.1 p 297; exact integer arithmetic'};
for(const mode of ['integrated','standalone_frequency','standalone_binary']){
 const m={vectors:0,frequency_boundaries:0,mapped_missing:0,unmapped_missing:0,totals_histogram:{}};
 for(let mask=0;mask<2048;mask++){
  const r=base(mode),bits=W.map((_,i)=>(mask>>i)&1);
  for(let i=0;i<11;i++)set(r,i,mode==='standalone_binary'?'B'+bits[i]:'F'+(bits[i]?T[i]:0));
  const expected=bits.map((x,i)=>x*W[i]);const s=evaluate(r);
  assert.deepEqual(s.components.map(x=>x.points),expected);assert.equal(s.nidrs_total,expected.reduce((a,b)=>a+b,0));assert.equal(s.clinical_category,null);assert.equal(s.errors.length,0);
  const f=finalise(r);assert.equal(report(f).result.nidrs_total,s.nidrs_total);m.vectors++;m.totals_histogram[s.nidrs_total]=(m.totals_histogram[s.nidrs_total]||0)+1;
 }
 if(mode!=='standalone_binary')for(let i=0;i<11;i++)for(let freq=0;freq<7;freq++){
  const r=base(mode);set(r,i,'F'+freq);assert.equal(evaluate(r).nidrs_total,freq>=T[i]?W[i]:0);m.frequency_boundaries++;
 }
 for(let i=0;i<11;i++)for(const status of ['missing','declined','unclear']){
  const r=base(mode);set(r,i,null,status);let s=evaluate(r);assert.equal(s.nidrs_total,null);assert.equal(s.nidrs_status,'INCOMPLETE');assert.throws(()=>finalise(r));m.mapped_missing++;
 }
 if(mode==='integrated')for(const row of base(mode).responses.filter(r=>!Q.includes(Number(r.item_id.slice(-2)))))for(const status of ['missing','declined','unclear']){
  const r=base(mode);Object.assign(r.responses.find(x=>x.item_id===row.item_id),{status,response_code:null});const s=evaluate(r);assert.equal(s.nidrs_total,0);assert.equal(s.nidrs_status,'COMPLETE');assert.equal(s.nidst_status,'INCOMPLETE');assert.throws(()=>finalise(r));m.unmapped_missing++;
 }
 result.modes[mode]=m;
}
const f=finalise(base('integrated'));const store=createStore();store.save(f);
const bads=['{"format":"NiDDARS-collection-0.2","format":"NiDDARS-collection-0.2","records":[]}', '{"format":"NiDDARS-collection-0.2","records":[],"__proto__":{}}', '{"format":"NiDDARS-collection-0.2","records":[null]}', '{"format":"NiDDARS-collection-0.2","records":['+JSON.stringify({...f,synthetic:false})+']}', '{"format":"NiDDARS-collection-0.2","records":['+JSON.stringify({...f,revision:2})+']}', '{"format":"NiDDARS-collection-0.2","records":['+JSON.stringify({...f,assessment_id:'=1+1'})+']}'];
for(const [i,b] of bads.entries()){assert.throws(()=>store.replace(b));assert.deepEqual(store.list(),[f]);result.invalid_controls.push({case:i+1,atomic_rejection:true});}
const src=importJSON(readFileSync(root+'/research/example/collection.json','utf8'));
const t=tables(src);assert.deepEqual(t.assessments.map(r=>r.nidrs_total),[6,3,0,30,30]);assert.equal(t.responses.length,97);assert.equal(t.components.length,55);
const reversed=structuredClone(src[0]);reversed.responses.reverse();const admitted=importJSON(exportJSON([reversed]))[0];assert.equal(evaluate(admitted).nidrs_total,6);result.shuffled_input={admitted:true,first_item:admitted.responses[0].item_id,total:evaluate(admitted).nidrs_total};
result.research_sample={records:t.assessments.length,responses:t.responses.length,components:t.components.length,latest_sum:t.assessments.filter(x=>x.is_latest).reduce((s,x)=>s+x.nidrs_total,0)};
writeFileSync(dest,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
