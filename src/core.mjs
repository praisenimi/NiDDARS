/** NiDDARS C2.3.2 domain engine. Synthetic research demonstration only. */
import spec from '../spec/questionnaire.json' with {type:'json'};
const freeze=o=>{if(o&&typeof o==="object"&&!Object.isFrozen(o)){Object.values(o).forEach(freeze);Object.freeze(o);}return o;};
export const SPEC = freeze(spec);
const keys=['schema_version','application_version','form_version','score_version','synthetic','assessment_id','revision','state','mode','responses'];
const modes=Object.keys(spec.modes);
const own=(obj,key)=>Object.hasOwn(obj,key);
function exact(o,fields){return o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===fields.length&&fields.every(k=>own(o,k));}
const fail=(reason)=>{throw new Error(reason);};
export function blank(mode,id){
 if(!modes.includes(mode)||typeof id!=='string'||(id.length!==36||!/^SIM-[0-9a-f]{32}$/.test(id)))fail('BAD_NEW_RECORD');
 return {schema_version:spec.schema_version, application_version:spec.application_version, form_version:spec.form_version, score_version:spec.score_version, synthetic:true, assessment_id:id,revision:1,state:'draft',mode,responses:spec.modes[mode].map(i=>({item_id:i.item_id,status:'missing',response_code:null}))};
}
export function evaluate(record){
 const errors=[], missing=[], raw=new Map();
 const bad=(reason)=>errors.push(reason);
 const invalid=()=>({nidst_status:record?.mode==='integrated'?'INVALID':null,nidst_missing:[],nidrs_status:'INVALID',nidrs_total:null,components:null,clinical_category:null,errors});
 if(!exact(record,keys)){bad('RECORD_FIELDS');return invalid();}
 if(record.schema_version!==spec.schema_version||record.application_version!==spec.application_version||record.form_version!==spec.form_version||record.score_version!==spec.score_version)bad('VERSION_INVALID');
 if(record.synthetic!==true||typeof record.assessment_id!=='string'||(record.assessment_id.length!==36||!/^SIM-[0-9a-f]{32}$/.test(record.assessment_id))||!Number.isSafeInteger(record.revision)||record.revision<1||record.revision>1000000||!['draft','finalised'].includes(record.state))bad('METADATA_INVALID');
 if(!modes.includes(record.mode)||!Array.isArray(record.responses)){bad('MODE_OR_ROWS_INVALID');return invalid();}
 const integrated=record.mode==='integrated', items=spec.modes[record.mode], expected=new Map(items.map(i=>[i.item_id,i]));
 if(record.responses.length!==items.length){bad('ROW_COUNT_INVALID');return invalid();}
 for(const row of record.responses){
  if(!exact(row,['item_id','status','response_code'])){bad('ROW_INVALID');continue;}
  const {item_id:k,status:s,response_code:c}=row;
  if(!expected.has(k)){bad('ITEM_UNKNOWN');continue;}
  if(raw.has(k)){bad('ITEM_DUPLICATE:'+k);continue;} raw.set(k,row);
  if(!spec.response_statuses.includes(s))bad('STATUS_INVALID:'+k);
  else if(s==='answered'&&!expected.get(k).codes.includes(c))bad('CODE_INVALID:'+k);
  else if(s!=='answered'&&c!==null)bad('NONANSWER_CODE:'+k);
  else if(s==='invalid')bad('ITEM_INVALID:'+k);
  else if(s==='not_applicable'&&k!=='nidst_q25')bad('NOT_APPLICABLE_INVALID:'+k);
 }
 for(const i of items){if(!raw.has(i.item_id))bad('ROW_MISSING:'+i.item_id);else if(!['answered','not_applicable'].includes(raw.get(i.item_id).status))missing.push(i.item_id);}
 if(errors.length)return invalid();
 const components=spec.mapping.map(m=>{
  const row=raw.get(integrated?m.nidst_item_id:m.nidrs_item_id);
  const group=row.status==='answered'?Number(record.mode==='standalone_binary'?row.response_code==='B1':Number(row.response_code[1])>=m.threshold):null;
  return {item_id:m.nidrs_item_id,source_item_id:row.item_id,response_code:row.response_code,group,points:group===null?null:group*m.weight};
 });
 const nidstComplete=missing.length===0, nidrsComplete=components.every(c=>c.points!==null);
 if(record.state==='finalised'&&(!nidrsComplete||(integrated&&!nidstComplete))){bad('FINAL_INCOMPLETE');return invalid();}
 return {nidst_status:integrated?(nidstComplete?'COMPLETE':'INCOMPLETE'):null,nidst_missing:integrated?missing:[],nidrs_status:nidrsComplete?'COMPLETE':'INCOMPLETE',nidrs_total:nidrsComplete?components.reduce((a,c)=>a+c.points,0):null,components,clinical_category:null,errors};
}
export function change(record,itemId,status,responseCode){
 if(record.state!=='draft'||evaluate(record).errors.length)fail('EDIT_REJECTED');
 if(!record.responses.some(r=>r.item_id===itemId))fail('ITEM_UNKNOWN');
 const next=structuredClone(record);
 const row=next.responses.find(r=>r.item_id===itemId);
 row.status=status;row.response_code=responseCode;
 if(evaluate(next).errors.length)fail('RESPONSE_REJECTED');
 return next;
}
export function finalise(record){
 const s=evaluate(record);
 if(record.state!=='draft'||s.nidrs_status!=='COMPLETE'||s.nidst_status==='INCOMPLETE')fail('FINALISE_REJECTED');
 return {...structuredClone(record),state:'finalised'};
}
export function revise(record){
 if(record.state!=='finalised'||evaluate(record).nidrs_status!=='COMPLETE'||record.revision>=1000000)fail('REVISION_REJECTED');
 return {...canonicalRecord(record),revision:record.revision+1,state:'draft'};
}
export function canonicalRecord(record){
 const next=structuredClone(record); const index=new Map(SPEC.modes[next.mode].map((item,i)=>[item.item_id,i]));
 next.responses.sort((a,b)=>index.get(a.item_id)-index.get(b.item_id));return next;
}
// Presentation-only editorial changes; the frozen source spec and scoring are untouched.
export function displayItem(item){
 const out={...item};
 const fixes=[['Maise','Maize'],['Semolina,Fonio','Semolina, Fonio'],['5live','5Alive'],['Fura da nonon','Fura da nono']];
 if(out.examples_or_prompt)out.examples_or_prompt=fixes.reduce((s,[a,b])=>s.replace(a,b),out.examples_or_prompt).replace(/\)\?$/,')');
 if(out.item_id==='nidst_q14')out.label='Fast (takeaway) foods';
 if(out.item_id==='nidst_q25')out.label='What type of milk do you usually drink?';
 return out;
}
export function report(record){
 const result=evaluate(record); if(result.errors.length)fail('INVALID_REPORT');
 record=canonicalRecord(record);
 const itemMap=new Map(spec.modes[record.mode].map(i=>[i.item_id,i]));
 return {assessment:structuredClone(record),result,reference_period:spec.reference_period,responses:record.responses.map(r=>({item_id:r.item_id,label:displayItem(itemMap.get(r.item_id)).label,status:r.status,response_label:r.status==='not_applicable'&&r.item_id==='nidst_q25'?'No usual milk type recorded':r.response_code===null?null:record.mode==='standalone_binary'?(r.response_code==='B0'?itemMap.get(r.item_id).low_label:itemMap.get(r.item_id).high_label):spec.response_labels[r.response_code]})),notice:'Synthetic demonstration only. Integer threshold-form score; not a diagnosis, probability or clinical risk category.'};
}

// Educational interpretation only. Retain the canonical clinical_category=null.
export function researchInterpretation(s){
 if(s?.nidrs_status!=='COMPLETE'||s.nidst_status==='INCOMPLETE'||!Number.isInteger(s.nidrs_total)||s.nidrs_total<0||s.nidrs_total>30||!Array.isArray(s.components)||s.components.length!==11)return null;
 const above=s.nidrs_total>11.3;
 const items=[
 'Review egg portions and preparation; choose boiled rather than fried eggs where appropriate.',
 'Discuss the frequency and portions of red meat and consider beans, fish or other suitable alternatives.',
 'Reduce frequent processed meats; choose less processed protein sources.',
 'Choose grilled, steamed, boiled or baked foods more often than deep-fried foods.',
 'Choose home-prepared or less processed meals more often; check salt and fat content.',
 'Review soups and stews for added salt, seasoning cubes and oil; retain vegetables and other nutritious ingredients.',
 'Review the type and amount of cooking fats and oils; favour unsaturated oils over saturated and trans fats.',
 'Reduce frequent sugary desserts and sweets; choose fruit or unsweetened alternatives.',
 'Choose water or unsweetened drinks instead of frequent sugar-sweetened soft drinks.',
 'Discuss reducing or avoiding alcohol; do not start drinking for health benefits.',
 'Reduce added salt and high-sodium seasonings; use herbs, spices and other lower-sodium flavourings.'
 ];
 const flagged=SPEC.mapping.map((m,i)=>({component:m.component,points:s.components[i].points,advice:items[i]})).filter(x=>x.points>0).sort((a,b)=>b.points-a.points);
 return {category:above?'Higher dietary-risk group':'Lower dietary-risk group',cutoff:11.3,above,explanation:'Using the historical cut-off of 11.3, scores above 11.3 (12–30 on the integer form) fall into the provisional higher dietary-risk group, while scores of 11.3 or below (0–11) fall into the provisional lower dietary-risk group. This classification has not been clinically validated for the digital integer score. It does not diagnose hypertension or estimate individual probability. A lower score does not exclude hypertension.',source:'Batubo (2024), pp. 171–172, 177; Batubo et al. (2025), discussion, doi:10.1111/tmi.14089.',guidance:above?'Prioritise discussion of the contributing dietary components and arrange routine measured blood pressure assessment by a healthcare professional.':'Maintain healthy dietary habits, review any contributing components and continue routine measured blood pressure assessment.',general:'For hypertension prevention, discuss a balanced diet rich in vegetables, fruit, legumes and whole grains, less salt, free sugars and saturated/trans fats, and regular physical activity as appropriate. Follow existing professional advice; do not change treatment on the basis of this score.',recommendation_source:'World Health Organization, Hypertension fact sheet: https://www.who.int/news-room/fact-sheets/detail/hypertension',flagged};
}
