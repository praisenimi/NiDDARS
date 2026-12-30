/** Validated, dependency-free research export companion. Node 22+. */
import {readFileSync,writeFileSync,mkdirSync,existsSync,openSync,fstatSync,readSync,closeSync,mkdtempSync,renameSync,rmSync,readdirSync} from 'node:fs';
import {join,dirname,resolve} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {importJSON,exportJSON} from '../src/collection.mjs';
import {report} from '../src/core.mjs';
import {buildReportPDF} from '../src/report_pdf.mjs';
import {createHash} from 'node:crypto';
import {buildReportHTML} from '../src/report_html.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const dist=new URL('../dist/',import.meta.url);
const max=5_000_000;
function bounded(input){
 const fd=openSync(input,'r');try{const st=fstatSync(fd);if(!st.isFile()||st.size>max)throw Error('IMPORT_LIMIT');
 const buf=Buffer.alloc(max+1);let n=0,k;while(n<buf.length&&(k=readSync(fd,buf,n,buf.length-n,null))>0)n+=k;if(n>max)throw Error('IMPORT_LIMIT');return buf.subarray(0,n);
 }finally{closeSync(fd);}
}
export const fields={
 assessments:['assessment_id','revision','is_latest','synthetic','schema_version','application_version','form_version','score_version','mode','nidst_status','nidrs_status','nidrs_total'],
 responses:['assessment_id','revision','item_id','status','response_code'],
 components:['assessment_id','revision','component_id','source_item_id','group_code','points']
};
const csv=(keys,rows)=>[keys.join(','),...rows.map(r=>keys.map(k=>r[k]==null?'': '"'+String(r[k]).replaceAll('"','""')+'"').join(','))].join('\r\n')+'\r\n';
export function tables(records){
 // Revalidate collection including history before derivation.
 records=importJSON(exportJSON(records));
 const latest=new Map();for(const r of records)latest.set(r.assessment_id,r.revision);
 const out={assessments:[],responses:[],components:[]};
 for(const r of records){
 const s=report(r).result;const key={assessment_id:r.assessment_id,revision:r.revision};
 out.assessments.push({...key,is_latest:Number(latest.get(r.assessment_id)===r.revision),synthetic:1,schema_version:r.schema_version,application_version:r.application_version,form_version:r.form_version,score_version:r.score_version,mode:r.mode,nidst_status:s.nidst_status,nidrs_status:s.nidrs_status,nidrs_total:s.nidrs_total});
 for(const row of r.responses)out.responses.push({...key,...row});
 for(const c of s.components)out.components.push({...key,component_id:c.item_id,source_item_id:c.source_item_id,group_code:c.group,points:c.points});
 }
 return out;
}
export function produce(input,out,{writer=writeFileSync}={}){
 out=resolve(out);if(existsSync(out))throw Error('Destination must be a new directory');
 const records=importJSON(new TextDecoder('utf-8',{fatal:true}).decode(bounded(input)));
 const release=JSON.parse(readFileSync(new URL('build_metadata.json',dist),'utf8'));
 if(sha(readFileSync(new URL('NiDDARS_Application_v1_0_0.html',dist)))!==release.html_sha256)throw Error('BUILD_MISMATCH');
 const t=tables(records),tmp=mkdtempSync(join(dirname(out),'.niddars-tmp-'));
 try{
 const canonical=exportJSON(records);writer(join(tmp,'collection.json'),canonical);
 for(const k in fields)writer(join(tmp,k+'.csv'),csv(fields[k],t[k]));
 const latest=t.assessments.filter(r=>r.is_latest===1);
 writer(join(tmp,'latest_assessments.csv'),csv(fields.assessments,latest));
 mkdirSync(join(tmp,'reports'));
 for(const record of records){const stem=join(tmp,'reports',record.assessment_id+'_r'+record.revision);writer(stem+'.pdf',buildReportPDF(record,release));writer(stem+'.html',buildReportHTML(record,release));}
 const summary={companion_version:'1.1.0',app_version:release.version,build_id:release.build_id,contract:'0.2.0',revisions:t.assessments.length,unique_assessments:latest.length,responses:t.responses.length,components:t.components.length,latest_score_sum:latest.reduce((a,r)=>a+r.nidrs_total,0),latest_totals:latest.map(r=>r.nidrs_total)};
 writer(join(tmp,'summary.json'),JSON.stringify(summary,null,2)+'\n');
 writer(join(tmp,'provenance.json'),JSON.stringify({producer:release,companion_version:summary.companion_version,contract:'0.2.0',collection_sha256:sha(canonical),note:'Reporting producer only; original record creation build is not established for imported records.'},null,2)+'\n');
 const names=readdirSync(tmp).filter(x=>x!=='reports').concat(readdirSync(join(tmp,'reports')).map(x=>'reports/'+x)).sort();
 writer(join(tmp,'SHA256_MANIFEST.txt'),names.map(n=>sha(readFileSync(join(tmp,n)))+'  '+n).join('\n')+'\n');
 if(existsSync(out))throw Error('Destination already exists');renameSync(tmp,out);return summary;
 }catch(e){rmSync(tmp,{recursive:true,force:true});throw e;}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 if(process.argv.length!==4)throw Error('Usage: node research/export.mjs collection.json NEW_DIRECTORY');
 console.log(produce(process.argv[2],process.argv[3]));
}
