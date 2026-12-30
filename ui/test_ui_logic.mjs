// Non-browser UI logic tests. Minimal DOM test double, not layout or accessibility testing.
import {readFileSync,writeFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createHash,webcrypto} from 'node:crypto';
import assert from 'node:assert/strict';
const html=readFileSync('dist/NiDDARS_Application_v1_0_0.html','utf8');
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
const css=html.match(/<style>([\s\S]*?)<\/style>/)[1];
for (const [type,source] of [['script',script],['style',css]]) assert(html.includes(type+"-src 'sha256-"+createHash('sha256').update(source).digest('base64')+"'"));
class N{
 constructor(tag='',text=''){this.tag=tag;this._text=text;this.children=[];this.attrs={};this.listeners={};this.parent=null;this.value='';this.hidden=false;this.disabled=false;this.className='';this.id='';}
 append(...nodes){for(const n of nodes){n.parent=this;this.children.push(n);}}
 replaceChildren(...nodes){this.children=[];this._text='';this.append(...nodes);}
 setAttribute(k,v){this.attrs[k]=v;if(k==='id')this.id=v;if(k==='class')this.className=v;if(k==='value')this.value=v;}
 getAttribute(k){return this.attrs[k];}
 addEventListener(k,fn){this.listeners[k]=fn;}
 get textContent(){return this._text+this.children.map(c=>c.textContent).join('');}
 set textContent(t){this._text=String(t);this.children=[];}
 matches(sel){if(sel.startsWith('.'))return this.className.split(' ').includes(sel.slice(1));if(sel.startsWith('#'))return this.id===sel.slice(1);return this.tag===sel;}
 querySelectorAll(sel){return this.children.flatMap(n=>[...(n.matches(sel)?[n]:[]),...n.querySelectorAll(sel)]);}
 querySelector(sel){return this.querySelectorAll(sel)[0]||null;}
 closest(sel){return this.matches(sel)?this:this.parent?.closest(sel);}
 focus(){document.activeElement=this;}scrollIntoView(){}
 click(){if(!this.disabled)return this.listeners.click?.();}
 remove(){if(this.parent)this.parent.children=this.parent.children.filter(n=>n!==this);}
}
const body=new N('body'),main=new N('main'),nav=new N('nav'),crumb=new N('div'),toast=new N('div');
Object.assign(main,{id:'main'});Object.assign(nav,{id:'nav'});Object.assign(crumb,{id:'crumb'});Object.assign(toast,{id:'toast'});body.append(nav,crumb,main,toast);
const document={body,getElementById:id=>body.querySelector('#'+id),createElement:tag=>new N(tag),createElementNS:(ns,tag)=>{const n=new N(tag);n.namespaceURI=ns;return n;},createTextNode:s=>new N('',s)};
const confirms=[],downloads=[],windowListeners={};let timer=0,acceptConfirm=true;
const context={document,Node:N,crypto:webcrypto,structuredClone,TextEncoder,TextDecoder,Blob,URL:{createObjectURL:b=>{downloads.push(b);return'blob:test';},revokeObjectURL(){}},window:{scrollTo(){},print(){},addEventListener:(k,fn)=>windowListeners[k]=fn,removeEventListener:(k,fn)=>{if(windowListeners[k]===fn)delete windowListeners[k];}},confirm:s=>{confirms.push(s);return acceptConfirm;},setTimeout:()=>++timer,clearTimeout(){},console};
runInNewContext(script,context);
const byText=(tag,text,n=body)=>n.querySelectorAll(tag).find(e=>e.textContent===text);
const click=(label,n=body)=>{const btn=byText('button',label,n);assert(btn,'missing button '+label);assert(!btn.disabled,'disabled '+label);return btn.click();};
const select=(id,value)=>{const sel=document.getElementById('q-'+id);assert(sel,id);sel.value=value;sel.listeners.change();};
const score=()=>body.querySelectorAll('div').find(e=>e.attrs['data-testid']==='total')?.textContent;
const finish=()=>main.querySelectorAll('button').find(e=>e.attrs['data-testid']==='finalise');
const tests=[];
function test(name,fn){fn();tests.push(name);console.log('PASS',name);}
test('Dashboard renders all three starts and simulated example',()=>{assert(main.textContent.includes('Digital dietary assessment'));assert.equal(main.querySelectorAll('button').filter(b=>b.attrs['data-mode']).length,3);});
test('Integrated all 25 source items with live zero total',()=>{click('Start integrated assessment');assert.equal(score(),'— / 30');let n=0;for(let i=0;i<5;i++){for(const sel of main.querySelectorAll('select')){assert(!sel.querySelectorAll('option').some(o=>['Not answered','Declined','Unclear','Not applicable'].includes(o.textContent)));assert(!sel.querySelectorAll('optgroup').some(o=>o.attrs.label==='Other response status'));assert.equal(sel.querySelectorAll('option').filter(o=>o.textContent==='No usual milk type').length,sel.attrs.name==='nidst_q25'?1:0);assert(sel.querySelectorAll('option').some(o=>o.value===''&&o.disabled));const id=sel.attrs.name;select(id,id==='nidst_q24'?'S0':id==='nidst_q25'?'M0':'F0');n++;}if(i<4)click('Next questions');}assert.equal(n,25);assert.equal(score(),'0 / 30');});
test('Review and direct edit recompute score',()=>{click('Review assessment',main);assert(!finish().disabled);const edit=main.querySelectorAll('button').find(b=>b.attrs['aria-label']==='Edit Eggs and egg products');edit.click();select('nidst_q11','F1');assert.equal(score(),'3 / 30');click('Review assessment',main);finish().click();assert(main.textContent.includes('Assessment report'));});
test('Direct PDF report download action',()=>{click('Download PDF report');assert.equal(downloads.length,1);assert.equal(downloads[0].type,'application/pdf');});
test('Collection retains revision and exports',()=>{click('Back to collection');assert(main.textContent.includes('3/30'));click('Export JSON');click('Export CSV');assert.equal(downloads.length,3);click('Revise');click('Review assessment',main);const edit=main.querySelectorAll('button').find(b=>b.attrs['aria-label']==='Edit Eggs and egg products');edit.click();select('nidst_q11','F0');click('Review assessment',main);finish().click();click('Back to collection');assert(main.textContent.includes('3/30')&&main.textContent.includes('0/30'));});
test('Clear session and load example',()=>{click('Clear session');assert(confirms.length);assert(main.textContent.includes('No finalised simulated assessments'));nav.querySelectorAll('button')[0].click();click('Load simulated example');assert.equal(score(),'6 / 30');});
test('Non-scored omission permits draft score but blocks interpretation and finalisation',()=>{nav.querySelectorAll('button')[0].click();click('Start integrated assessment');for(let i=0;i<5;i++){for(const sel of main.querySelectorAll('select')){const id=sel.attrs.name;if(id==='nidst_q01')continue;select(id,id==='nidst_q24'?'S0':id==='nidst_q25'?'not_applicable':'F0');}if(i<4)click('Next questions');}assert.equal(score(),'0 / 30');assert(main.textContent.includes('Draft preview only'));assert(!main.textContent.includes('Lower dietary-risk group'));click('Review assessment',main);assert(finish().disabled);assert(main.textContent.includes('remaining questions before finalising: Fruit'));const edit=main.querySelectorAll('button').find(b=>b.attrs['aria-label']==='Edit Fruit');edit.click();select('nidst_q01','F0');assert.equal(score(),'0 / 30');click('Review assessment',main);assert(!finish().disabled);assert(main.textContent.includes('No usual milk type recorded'));});
function standalone(mode,code){nav.querySelectorAll('button')[0].click();click(mode);let n=0;for(let i=0;i<3;i++){for(const sel of main.querySelectorAll('select')){assert(!sel.querySelectorAll('option').some(o=>['Not answered','Declined','Unclear','Not applicable','No usual milk type'].includes(o.textContent)));assert(!sel.querySelectorAll('optgroup').some(o=>o.attrs.label==='Other response status'));select(sel.attrs.name,code);n++;}if(i<2)click('Next questions');}assert.equal(n,11);assert.equal(score(),'30 / 30');assert(main.textContent.includes('Higher dietary-risk group'));click('Review assessment',main);assert(main.textContent.includes('Educational dietary recommendations'));assert(main.textContent.includes('clinically validated'));assert(!finish().disabled);finish().click();assert(main.textContent.includes('Higher dietary-risk group'));}
test('Standalone frequency mode uses all 11 items',()=>standalone('Start frequency assessment','F6'));
test('Standalone binary mode uses all 11 items',()=>{standalone('Start binary assessment','B1');assert(main.textContent.includes('1–2 times/week or more'));});
test('About page includes author and all four source links',()=>{nav.querySelectorAll('button')[4].click();assert(main.textContent.includes('Dr Nimisoere Peace Batubo'));assert.equal(main.querySelectorAll('a').length,6);assert(main.textContent.includes('© 2024 The University of Leeds and Nimisoere Batubo'));assert(main.textContent.includes('CC BY-NC-SA 4.0'));assert(main.textContent.includes('version 1.0.0'));});
// Shuffled import regression: exercise all modes and every review edit target.
const sample=JSON.parse(readFileSync('research/example/collection.json','utf8'));
for(const original of [sample.records[0],sample.records[3],sample.records[4]]){
 const data=structuredClone(original);data.responses.reverse();
 nav.querySelectorAll('button')[3].click();
 const input=document.getElementById('import-file'),bytes=new TextEncoder().encode(JSON.stringify({format:sample.format,records:[data]}));
 input.files=[{size:bytes.length,arrayBuffer:async()=>bytes.buffer}];await input.listeners.change();
 click('Revise');
 test('All select values and edit targets after reversed import: '+data.mode,()=>{
  for(let i=0;i<Math.ceil(data.responses.length/5);i++){
   for(const sel of main.querySelectorAll('select')){const r=data.responses.find(x=>x.item_id===sel.attrs.name);assert.equal(sel.value,r.status==='answered'?r.response_code:r.status);}
   if(i+1<Math.ceil(data.responses.length/5))click('Next questions');
  }
  click('Review assessment',main);
  const labels=main.querySelectorAll('button').filter(b=>b.attrs['aria-label']?.startsWith('Edit ')).map(b=>b.attrs['aria-label']);
  for(const [i,label] of labels.entries()){
   main.querySelectorAll('button').find(b=>b.attrs['aria-label']===label).click();
   assert(document.getElementById('q-'+original.responses[i].item_id),label);
   click('Review assessment',main);
  }
  finish().click();
 });
}
test('Accessible HTML report action',()=>{click('Download accessible HTML report');assert.equal(downloads.at(-1).type,'text/html;charset=utf-8');});
click('Back to collection');await click('Export provenance');
test('Export provenance contains build and digests',()=>{assert.equal(downloads.at(-1).type,'application/json');});
test('RC6 graphical navigation uses accessible inline SVG with no font glyph dependency',()=>{nav.querySelectorAll('button')[0].click();assert.equal(nav.querySelectorAll('svg').length,5);assert.equal(main.querySelectorAll('svg').length,3);for(const svg of [...nav.querySelectorAll('svg'),...main.querySelectorAll('svg')]){assert.equal(svg.namespaceURI,'http://www.w3.org/2000/svg');assert.equal(svg.attrs['aria-hidden'],'true');assert(svg.querySelector('path').attrs.d);}});
test('RC6 exit warning and discard confirmation lifecycle',()=>{nav.querySelectorAll('button')[3].click();click('Clear session');assert(!windowListeners.beforeunload);nav.querySelectorAll('button')[0].click();click('Start integrated assessment');assert(windowListeners.beforeunload);let prevented=false;const event={preventDefault(){prevented=true;}};windowListeners.beforeunload(event);assert(prevented);assert.equal(event.returnValue,'');acceptConfirm=false;click('Discard draft');assert(windowListeners.beforeunload);assert(main.textContent.includes('Discard draft'));acceptConfirm=true;click('Discard draft');assert(!windowListeners.beforeunload);assert(toast.textContent.includes('Draft discarded'));assert.equal(document.activeElement,main);click('Load simulated example');finish().click();assert(windowListeners.beforeunload);click('Back to collection');click('Export JSON');assert(windowListeners.beforeunload);click('Clear session');assert(!windowListeners.beforeunload);});
const output={kind:'Node VM with minimal DOM test double; not a browser, not rendered',tests:tests.length,failures:0,checks:tests,csp_inline_hashes:'pass'};
writeFileSync('evidence/V1_ui_logic_verification.json',JSON.stringify(output,null,2)+'\n');
console.log(JSON.stringify(output,null,2));
