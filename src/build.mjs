import {mkdirSync,readFileSync,writeFileSync,copyFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
// Deterministically bundle browser-compatible modules without dependencies.
// Replace only locked import statements; no transpilation or network access.
mkdirSync('dist',{recursive:true});
const spec=JSON.parse(readFileSync('spec/questionnaire.json','utf8'));
const core=readFileSync('src/core.mjs','utf8').replace("import spec from '../spec/questionnaire.json' with {type:'json'};",'const spec = '+JSON.stringify(spec)+';');
const collection=readFileSync('src/collection.mjs','utf8').replace("from './core.mjs'","from './core.mjs'");
writeFileSync('dist/core.mjs',core);writeFileSync('dist/collection.mjs',collection);
const manifest={};
for(const f of ['core.mjs','collection.mjs'])manifest[f]=createHash('sha256').update(readFileSync('dist/'+f)).digest('hex');
writeFileSync('dist/sha256.json',JSON.stringify(manifest,null,2)+'\n');
console.log('Built browser domain modules in dist/ (not a finished application)');
