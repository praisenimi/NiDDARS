import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {SPEC,blank,change,evaluate,finalise} from '../src/core.mjs';
import {createStore,exportJSON,exportCSV,importJSON} from '../src/collection.mjs';
import {buildReportPDF} from '../src/report_pdf.mjs';
const id=n=>'SIM-'+n.toString(16).padStart(32,'0');
function complete(mode='integrated',n=1){let r=blank(mode,id(n));for(const row of r.responses)r=change(r,row.item_id,'answered',row.item_id==='nidst_q24'?'S0':row.item_id==='nidst_q25'?'M0':mode==='standalone_binary'?'B0':'F0');return finalise(r);}
const valid=complete(),json=exportJSON([valid]);
const badJSON=[
 ['duplicate format','{"format":"other","format":"NiDDARS-collection-0.2","records":[]}'],
 ['duplicate encoded key','{"format":"NiDDARS-collection-0.2","f\\u006frmat":"NiDDARS-collection-0.2","records":[]}'],
 ['duplicate record key',json.replace('"synthetic":true','"synthetic":false,"synthetic":true')],
 ['duplicate row key',json.replace('"status":"answered"','"status":"missing","status":"answered"')],
 ['prototype key','{"format":"NiDDARS-collection-0.2","records":[],"__proto__":{}}'],
 ['constructor key','{"format":"NiDDARS-collection-0.2","records":[],"constructor":{}}'],
 ['deep nesting','['.repeat(100)+'0'+']'.repeat(100)],
 ['oversized text',' '.repeat(5_000_001)],
 ['oversized string','"'+ 'a'.repeat(2050)+'"'],
 ['trailing text',json+'null'],
 ['unclosed string','{"format":"bad'],
 ['unescaped control','{"format":"bad\n","records":[]}'],
 ['trailing comma','{"format":"NiDDARS-collection-0.2","records":[],}'],
 ['leading-zero number','{"format":"NiDDARS-collection-0.2","records":[01]}'],
 ['nonfinite overflow',json.replace('"revision":1','"revision":1e999')],
 ['unknown field',json.replace('"synthetic":true','"synthetic":true,"patient_name":"dummy"')],
 ['forged score',json.replace('"synthetic":true','"synthetic":true,"nidrs_total":30')],
 ['wrong synthetic flag',json.replace('"synthetic":true','"synthetic":false')],
 ['invalid ID newline',json.replace(id(1),id(1)+'\\n')],
 ['unsafe formula ID',json.replace(id(1),'=SUM(1,2)')],
 ['unknown item',json.replace('nidst_q01','nidst_q99')],
 ['incompatible schema',json.replace('"schema_version":"0.2.0"','"schema_version":"0.3.0"')]
];
for(const [name,bad] of badJSON)test('Import rejection and atomicity: '+name,()=>{const store=createStore();store.save(valid);assert.throws(()=>store.replace(bad));assert.deepEqual(store.list(),[valid]);});
test('Valid JSON escaped key accepted',()=>{assert.deepEqual(importJSON(json.replace('"format"','"f\\u006frmat"')),[valid]);});
test('Valid previous pretty JSON accepted',()=>assert.deepEqual(importJSON(JSON.stringify(JSON.parse(json),null,2)),[valid]));
test('Record limit and large response array rejected',()=>{assert.throws(()=>exportJSON(Array(1001).fill(valid)));const r=structuredClone(valid);r.responses=Array(100000).fill(r.responses[0]);assert.equal(evaluate(r).nidrs_status,'INVALID');});
test('Full 1000 integrated-record export re-imports within same byte bound',()=>{const records=Array.from({length:1000},(_,n)=>{const r=structuredClone(valid);r.assessment_id=id(n+1);return r;});const text=exportJSON(records);assert(new TextEncoder().encode(text).length<=5_000_000);assert.deepEqual(importJSON(text),records);});
test('CSV has fixed widths, safe cells and expected totals',()=>{const r=complete('standalone_binary',2);const csv=exportCSV([valid,r]);const lines=csv.trimEnd().split('\r\n');assert.equal(lines.length,37);assert.equal(lines[0].split(',').length,18);for(const line of lines.slice(1)){assert.equal(line.split(',').length,18);assert(!/(?:^|,)"[=+@\-]/.test(line));}});
test('Returned store copies cannot mutate finalised revision',()=>{const st=createStore();st.save(valid);const read=st.list();read[0].responses[0].response_code='F6';assert.equal(st.list()[0].responses[0].response_code,'F0');});
test('Revision numbering duplicate gaps and changed mode rejected',()=>{const st=createStore();st.save(valid);const second=complete('standalone_binary');second.revision=2;assert.throws(()=>st.save(second));const third=structuredClone(valid);third.revision=3;assert.throws(()=>st.save(third));assert.throws(()=>st.save(valid));});
test('PDF validates finalised state and uses all response labels',()=>{assert.throws(()=>buildReportPDF(blank('integrated',id(1))));const pdf=buildReportPDF(valid);const text=new TextDecoder().decode(pdf);assert(text.startsWith('%PDF-1.4'));assert(text.includes('NiDRS total: 0 / 30'));assert(text.includes('Milk')||text.includes('milk'));assert(text.includes('Dr Nimisoere Peace Batubo'));assert(text.includes('Page 1 of'));assert(text.endsWith('%%EOF\n'));const m=text.match(/startxref\n(\d+)/);assert.equal(text.slice(Number(m[1]),Number(m[1])+4),'xref');});
for(const mode of ['integrated','standalone_frequency','standalone_binary'])test('PDF generation mode: '+mode,()=>{const r=complete(mode);const text=new TextDecoder().decode(buildReportPDF(r));assert(text.includes('NiDRS total: 0 / 30'));assert(text.includes('Recorded questionnaire responses'));});
