import {SPEC,report,researchInterpretation} from './core.mjs';

// Dependency-free A4 PDF, standard PDF fonts. Input is the finalised, validated source record.
// WinAnsi supports Western European accents; other scripts are transliterated
// when possible and otherwise represented explicitly by their Unicode code point.
// The HTML report preserves the original Unicode without conversion.
const winExtra=new Map([..."€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ"].map((c,i)=>[c,[128,130,131,132,133,134,135,136,137,138,139,140,142,145,146,147,148,149,150,151,152,153,154,155,156,158,159][i]]));
const supported=c=>{const n=c.codePointAt(0);return n>=32&&n<=126||n>=160&&n<=255||winExtra.has(c);};
export function pdfDisplayText(s){return [...String(s).normalize('NFC').replace(/\s+/gu,' ')].map(c=>{if(supported(c))return c;const t=c.normalize('NFKD').replace(/\p{M}/gu,'');return t&&[...t].every(supported)?t:'[U+'+c.codePointAt(0).toString(16).toUpperCase()+']';}).join('');}
export function pdfLiteral(s){return [...pdfDisplayText(s)].map(c=>{const n=winExtra.get(c)??c.codePointAt(0);return n>=128?'\\'+n.toString(8).padStart(3,'0'):c==='\\'||c==='('||c===')'?'\\'+c:c;}).join('');}
function wrap(s,max=78){
 const result=[];let line='';
 for(let word of pdfDisplayText(s).split(/ +/)){
  while(word.length>max){if(line){result.push(line);line='';}result.push(word.slice(0,max));word=word.slice(max);}
  if(!word)continue;
  if(line&&line.length+1+word.length>max){result.push(line);line=word;}else line+=(line?' ':'')+word;
 }
 if(line)result.push(line);return result.length?result:[''];
}
export function buildReportPDF(record,release={version:'1.0.0',build_id:'source-module'}){
 if(record.state!=='finalised')throw Error('REPORT_NOT_FINALISED');
 const rep=report(record),s=rep.result;
 if(s.nidrs_status!=='COMPLETE')throw Error('REPORT_INVALID');
 const labels={integrated:'Integrated NiDST + NiDRS',standalone_frequency:'NiDRS frequency assessment',standalone_binary:'NiDRS binary assessment'};
 const pages=[];let ops=[],y=0;
 const text=(txt,x,yy,font='F1',size=10)=>ops.push('BT /'+font+' '+size+' Tf 1 0 0 1 '+x+' '+yy+' Tm ('+pdfLiteral(txt)+') Tj ET');
 const line=(x1,y1,x2,y2)=>ops.push('0.65 G 0.5 w '+x1+' '+y1+' m '+x2+' '+y2+' l S 0 G');
 function newPage(){
  if(ops.length)pages.push(ops);
  ops=[];y=750;
  text('NiDDARS',42,795,'F2',20);
  text('Nigerian Digital Dietary Assessment and Risk-Scoring System',42,775,'F1',10);
  line(42,763,553,763);
 }
 function need(n){if(y-n<63)newPage();}
 function heading(s){need(35);text(s,42,y,'F2',12);y-=21;}
 function paragraph(s){const lines=wrap(s);need(lines.length*13+6);for(const l of lines){text(l,42,y,'F3',10);y-=13;}y-=4;}
 function entry(n,label,response){const lines=wrap(n+'. '+label+'  |  '+response);need(lines.length*13+5);for(const l of lines){text(l,42,y,'F3',10);y-=13;}y-=4;}
 newPage();
 heading('Individual assessment report - synthetic demonstration');
 paragraph('Mode: '+labels[record.mode]+' | Revision: '+record.revision);
 paragraph('Assessment ID: '+record.assessment_id);
 paragraph('Reference period: '+rep.reference_period);
 text('NiDRS total: '+s.nidrs_total+' / 30',42,y,'F2',18);y-=27;
 paragraph('NiDRS status: '+s.nidrs_status+' | NiDST status: '+(s.nidst_status??'NOT APPLICABLE'));
 const interpretation=researchInterpretation(s);
 heading('Hypertension-related dietary risk - provisional');
 paragraph(interpretation.category);paragraph(interpretation.explanation);paragraph(interpretation.source);
 heading('Educational dietary recommendations');paragraph(interpretation.guidance);
 if(!interpretation.flagged.length)paragraph('No components reached their higher-frequency threshold. This does not exclude hypertension.');
 for(const f of interpretation.flagged)paragraph(f.component+' ('+f.points+(f.points===1?' point':' points')+'): '+f.advice);
 paragraph(interpretation.general);paragraph(interpretation.recommendation_source);
 heading('NiDRS component contributions');
 for(const [i,m] of SPEC.mapping.entries())entry(i+1,m.component,s.components[i].points+'/'+m.weight+' points');
 heading('Recorded questionnaire responses');
 for(const [i,r] of rep.responses.entries())entry(i+1,r.label,(r.response_label??'No response')+' ['+r.status+']');
 heading('Scientific attribution and versions');
 paragraph('Dr Nimisoere Peace Batubo | College of Medical Sciences, Rivers State University, Port Harcourt, Nigeria.');
 paragraph('Form: '+record.form_version+' | Score: '+record.score_version+' | Contract: '+record.schema_version+' | Producer: '+release.version);
 paragraph('Producer build: '+release.build_id);
 paragraph('Historical fractional scores and published performance do not transfer to this integer form. Use the accessible HTML report for the full Unicode text. PDF uses WinAnsi and explicit transliteration or code point notation where needed.');
 paragraph('Synthetic research and teaching demonstration. No patient data are authorised.');
 pages.push(ops);
 // Page tree and content streams. All output characters are ASCII; byte offsets equal string offsets.
 const objects=[null,'<< /Type /Catalog /Pages 2 0 R >>',null,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>','<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>'];
 const kids=[];
 for(const [i,commands] of pages.entries()){
  const pageId=objects.length,streamId=pageId+1;kids.push(pageId+' 0 R');
  const foot='BT /F1 9 Tf 1 0 0 1 42 37 Tm (Synthetic demonstration - NiDDARS | Page '+(i+1)+' of '+pages.length+') Tj ET\n'+'BT /F1 8 Tf 1 0 0 1 42 24 Tm ('+pdfLiteral('Original thesis copyright: © 2024 The University of Leeds and Nimisoere Batubo')+') Tj ET\n'+'BT /F1 8 Tf 1 0 0 1 42 13 Tm ('+pdfLiteral('CC BY-NC-SA 4.0 | https://creativecommons.org/licenses/by-nc-sa/4.0/')+') Tj ET';
  const stream=commands.join('\n')+'\n'+foot+'\n';
  objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> /Contents '+streamId+' 0 R >>','<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream');
 }
 objects[2]='<< /Type /Pages /Kids ['+kids.join(' ')+'] /Count '+kids.length+' >>';
 let pdf='%PDF-1.4\n',offsets=[0];
 for(let n=1;n<objects.length;n++){offsets[n]=pdf.length;pdf+=n+' 0 obj\n'+objects[n]+'\nendobj\n';}
 const xref=pdf.length;pdf+='xref\n0 '+objects.length+'\n0000000000 65535 f \n';
 for(let n=1;n<objects.length;n++)pdf+=String(offsets[n]).padStart(10,'0')+' 00000 n \n';
 pdf+='trailer\n<< /Size '+objects.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
 return new TextEncoder().encode(pdf);
}
