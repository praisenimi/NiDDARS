import {evaluate,report,revise,canonicalRecord} from './core.mjs';
const FORMAT='NiDDARS-collection-0.2';
const MAX=1000;
const MAX_BYTES=5_000_000;

function check(records){
 if(!Array.isArray(records)||records.length>MAX)throw Error('COLLECTION_LIMIT');
 const groups=new Map();
 for(const r of records){
  if(evaluate(r).errors.length||r.state!=='finalised')throw Error('INVALID_EXPORT_RECORD');
  if(!groups.has(r.assessment_id))groups.set(r.assessment_id,[]);
  groups.get(r.assessment_id).push(r);
 }
 for(const history of groups.values()){
  history.sort((a,b)=>a.revision-b.revision);
  for(let i=0;i<history.length;i++)if(history[i].revision!==i+1||history[i].mode!==history[0].mode)throw Error('BROKEN_HISTORY');
 }
 return records.map(canonicalRecord).sort((a,b)=>a.assessment_id.localeCompare(b.assessment_id)||a.revision-b.revision);
}
export function createStore(){
 let records=[];
 return Object.freeze({
  list:()=>structuredClone(records),
  save:r=>{records=structuredClone(check([...records,r]));},
  beginRevision:id=>{const latest=records.filter(r=>r.assessment_id===id).at(-1);if(!latest)throw Error('UNKNOWN_HISTORY');return revise(latest);},
  clear:()=>{records=[];},
  replace:json=>{records=importJSON(json);}
 });
}
// Validate the lexical structure before JSON.parse can discard duplicate members.
// The bounded parser recognises JSON syntax, decodes each key, and rejects ambiguous or unsafe keys.
function parseStrict(text){
 if(typeof text!=='string'||text.length>MAX_BYTES||new TextEncoder().encode(text).length>MAX_BYTES)throw Error('IMPORT_LIMIT');
 let i=0,tokens=0;
 const fail=()=>{throw Error('JSON_SYNTAX_INVALID');};
 const ws=()=>{while(i<text.length&&' \t\r\n'.includes(text[i]))i++;};
 function string(){
  if(text[i++]!=='"')fail();const start=i-1;
  while(i<text.length){
   const c=text[i++];
   if(i-start>2048)throw Error('JSON_STRING_LIMIT');
   if(c==='"'){try{return JSON.parse(text.slice(start,i));}catch{fail();}}
   if(c==='\\'){if(i>=text.length)fail();i++;}
   else if(c.charCodeAt(0)<32)fail();
  }fail();
 }
 function val(depth){
  if(depth>12||++tokens>250000)throw Error('JSON_STRUCTURE_LIMIT');ws();const c=text[i];
  if(c==='"'){string();return;}
  if(c==='{'){i++;ws();const seen=new Set();if(text[i]==='}'){i++;return;}
   while(true){ws();const k=string();if(seen.has(k))throw Error('JSON_DUPLICATE_KEY');
    if(['__proto__','constructor','prototype'].includes(k))throw Error('JSON_UNSAFE_KEY');
    seen.add(k);ws();if(text[i++]!==':')fail();val(depth+1);ws();
    if(text[i]==='}'){i++;return;}if(text[i++]!==',')fail();}
  }
  if(c==='['){i++;ws();if(text[i]===']'){i++;return;}while(true){val(depth+1);ws();if(text[i]===']'){i++;return;}if(text[i++]!==',')fail();}}
  const lit=/true|false|null|-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?/y;
  lit.lastIndex=i;const match=lit.exec(text);if(!match)fail();i=lit.lastIndex;
 }
 val(0);ws();if(i!==text.length)fail();
 return JSON.parse(text);
}
export const exportJSON=records=>{
 const text=JSON.stringify({format:FORMAT,records:check(records)})+'\n';
 if(new TextEncoder().encode(text).length>MAX_BYTES)throw Error('EXPORT_LIMIT');
 return text;
};
export function importJSON(text){
 const data=parseStrict(text);
 if(!data||typeof data!=='object'||Array.isArray(data)||Object.keys(data).length!==2||data.format!==FORMAT||!Object.hasOwn(data,'records'))throw Error('FORMAT_INVALID');
 return structuredClone(check(data.records));
}
const cols=['assessment_id','revision','state','synthetic','schema_version','application_version','form_version','score_version','mode','item_id','status','response_code','nidst_status','nidrs_status','nidrs_total','nidrs_component_id','group','points'];
const cell=v=>v===null||v===undefined?'': '"'+String(v).replaceAll('"','""')+'"';
export function exportCSV(records){
 const lines=[cols.join(',')];
 for(const r of check(records)){
  const {result}=report(r);const comp=new Map(result.components.map(c=>[c.source_item_id,c]));
  for(const row of r.responses){
   const c=comp.get(row.item_id);
   lines.push([r.assessment_id,r.revision,r.state,r.synthetic,r.schema_version,r.application_version,r.form_version,r.score_version,r.mode,row.item_id,row.status,row.response_code,result.nidst_status,result.nidrs_status,result.nidrs_total,c?.item_id,c?.group,c?.points].map(cell).join(','));
  }
 }
 return lines.join('\r\n')+'\r\n';
}
