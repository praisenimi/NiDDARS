from pathlib import Path
import base64,hashlib,json,re
root=Path(__file__).resolve().parents[1]
ui=root/'ui'
spec=(root/'spec/questionnaire.json').read_text()
core=(root/'src/core.mjs').read_text().replace("import spec from '../spec/questionnaire.json' with {type:'json'};",'const spec = '+spec.strip()+';')
collection=(root/'src/collection.mjs').read_text().replace("import {evaluate,report,revise,canonicalRecord} from './core.mjs';",'')
pdf=(root/'src/report_pdf.mjs').read_text().replace("import {SPEC,report,researchInterpretation} from './core.mjs';",'').replace('export function ','function ')
htmlreport=(root/'src/report_html.mjs').read_text().replace("import {SPEC,report,researchInterpretation} from './core.mjs';",'').replace('export function ','function ')
app=(ui/'app.mjs').read_text()
app=re.sub(r'^import .*?;\n','',app,flags=re.M)
inputs=['spec/questionnaire.json','src/core.mjs','src/collection.mjs','src/report_pdf.mjs','src/report_html.mjs','src/release.mjs','ui/app.mjs','ui/style.css','ui/template.html','ui/build.py']
release={'version':'1.0.0','build_id':hashlib.sha256(b''.join((root/x).read_bytes() for x in inputs)).hexdigest()}
# Encapsulate each source module in its own scope; only expose its explicit exports.
core=core.replace('export const ','const ').replace('export function ','function ')
collection=collection.replace('export const ','const ').replace('export function ','function ')
script="(()=>{'use strict';\nconst {SPEC,blank,change,evaluate,finalise,revise,report,canonicalRecord,researchInterpretation,displayItem}=(()=>{\n"+core+"\nreturn {SPEC,blank,change,evaluate,finalise,revise,report,canonicalRecord,researchInterpretation,displayItem};})();\nconst {createStore,exportJSON,exportCSV,importJSON}=(()=>{\n"+collection+"\nreturn {createStore,exportJSON,exportCSV,importJSON};})();\n"+ "const {buildReportPDF}=(()=>{\n"+pdf+"\nreturn {buildReportPDF};})();\n"+"const {buildReportHTML}=(()=>{\n"+htmlreport+"\nreturn {buildReportHTML};})();\nconst RELEASE=Object.freeze("+json.dumps(release)+");\n"+app+"\n})();"
style=(ui/'style.css').read_text()
assert '</script' not in script.lower() and '</style' not in style.lower()
hashval=lambda s:base64.b64encode(hashlib.sha256(s.encode()).digest()).decode()
csp=f"default-src 'none'; script-src 'sha256-{hashval(script)}'; style-src 'sha256-{hashval(style)}'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; img-src 'none'; font-src 'none'"
html=(ui/'template.html').read_text().replace('__CSP__',csp).replace('__STYLE__',style).replace('__SCRIPT__',script)
out=root/'dist/NiDDARS_Application_v1_0_0.html';out.parent.mkdir(exist_ok=True);out.write_text(html)
sha=hashlib.sha256(html.encode()).hexdigest()
(root/'dist/build_metadata.json').write_text(json.dumps({**release,'html_sha256':sha},indent=2)+'\n')
print(out,sha)
