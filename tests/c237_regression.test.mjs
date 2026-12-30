import {test} from 'node:test';import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,existsSync,rmSync,readdirSync} from 'node:fs';
import {join} from 'node:path';import {tmpdir} from 'node:os';
import {importJSON,exportJSON} from '../src/collection.mjs';
import {report} from '../src/core.mjs';import {produce} from '../research/export.mjs';
const records=importJSON(readFileSync(new URL('../research/example_collection.json',import.meta.url),'utf8'));
test('permuted records canonicalise across all modes',()=>{for(const r of records){const reversed=structuredClone(r);reversed.responses.reverse();assert.deepEqual(report(reversed),report(r));}const reversed=structuredClone(records);for(const r of reversed)r.responses.reverse();assert.equal(exportJSON(reversed),exportJSON(records));});
test('oversize and injected write failure leave no destination',()=>{const d=mkdtempSync(join(tmpdir(),'niddars-rc-'));try{const input=join(d,'input');const out=join(d,'out');writeFileSync(input,Buffer.alloc(5000001));assert.throws(()=>produce(input,out),/IMPORT_LIMIT/);assert(!existsSync(out));writeFileSync(input,exportJSON(records));let n=0;assert.throws(()=>produce(input,out,{writer:(...args)=>{if(++n===3)throw Error('injected');writeFileSync(...args);}}),/injected/);assert(!existsSync(out));assert.deepEqual(readdirSync(d),['input']);}finally{rmSync(d,{recursive:true,force:true});}});
