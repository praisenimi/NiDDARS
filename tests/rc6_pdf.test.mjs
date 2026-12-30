import test from 'node:test';import assert from 'node:assert/strict';
import {pdfDisplayText,pdfLiteral,buildReportPDF} from '../src/report_pdf.mjs';
import {blank,change,finalise} from '../src/core.mjs';
test('RC6 preserves WinAnsi accents and punctuation and marks unsupported Unicode explicitly',()=>{
 assert.equal(pdfDisplayText('Café – “niño” ₦ 漢'),'Café – “niño” [U+20A6] [U+6F22]');
 assert.equal(pdfLiteral('Café – (test)\\'),'Caf\\351 \\226 \\(test\\)\\\\');
 assert.equal(pdfDisplayText('e\u0301'),'é');
 assert.equal(pdfDisplayText('ọ'),'o');
});
test('RC6 PDF uses WinAnsi and ASCII-safe byte offsets',()=>{
 let r=blank('standalone_binary','SIM-'+'a'.repeat(32));for(const row of r.responses)r=change(r,row.item_id,'answered','B0');const data=buildReportPDF(finalise(r));
 const text=new TextDecoder().decode(data);assert(text.includes('/WinAnsiEncoding'));assert([...text].every(c=>c.codePointAt(0)<128));
 const xref=Number(text.match(/startxref\n(\d+)/)[1]);assert.equal(text.slice(xref,xref+4),'xref');
});
