from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import json,sys
root=Path(__file__).resolve().parents[1]
html=(root/'dist/NiDDARS_Prototype_v0_3_0.html').as_uri()
evidence=root/'evidence'; shots=evidence/'screenshots'
shots.mkdir(exist_ok=True)
results=[]; errors=[]; remote=[]
def test(name,fn):
 fn();results.append({'test':name,'status':'PASS'});print('PASS',name,flush=True)
def fresh(p):
 p.goto(html);expect(p.get_by_role('heading',name='Digital dietary assessment')).to_be_visible()
def mode(p,m):
 p.locator(f'[data-mode="{m}"]').click()
def fill(p,mode_name,code):
 num=5 if mode_name=='integrated' else 3
 for i in range(num):
  for sel in p.locator('.question select').all():
   item=sel.get_attribute('name')
   value= 'S0' if item=='nidst_q24' else 'M0' if item=='nidst_q25' else code
   sel.select_option(value)
  if i<num-1:p.get_by_role('button',name='Next questions').click()
def check_width(p):
 assert p.evaluate('document.documentElement.scrollWidth <= window.innerWidth'),(p.evaluate('document.documentElement.scrollWidth'),p.evaluate('window.innerWidth'))
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=__import__('os').environ.get('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox'])
 ctx=browser.new_context(viewport={'width':1440,'height':1000},accept_downloads=True,offline=True)
 p=ctx.new_page()
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' else None)
 p.on('request',lambda req:remote.append(req.url) if req.url.startswith(('http:','https:')) else None)
 test('Standalone HTML opens offline without network',lambda:fresh(p))
 p.screenshot(path=str(shots/'01_dashboard_desktop.png'),full_page=True)
 test('Desktop layout no horizontal page overflow',lambda:check_width(p))
 def integrated():
  mode(p,'integrated');expect(p.locator('.question')).to_have_count(5)
  p.screenshot(path=str(shots/'02_questionnaire_desktop.png'),full_page=True)
  expect(p.get_by_test_id('total')).to_have_text('— / 30')
  p.get_by_role('button',name='Review assessment').first.click()
  expect(p.get_by_test_id('finalise')).to_be_disabled()
  p.get_by_role('button',name='Back to questionnaire').click()
  fill(p,'integrated','F0');expect(p.get_by_test_id('total')).to_have_text('0 / 30')
  p.get_by_role('button',name='Review assessment').last.click()
  expect(p.get_by_test_id('finalise')).to_be_enabled()
  expect(p.locator('.review-table tbody tr')).to_have_count(25)
  expect(p.locator('.component')).to_have_count(11)
 test('Integrated all 25 prompts, incomplete score blocked, complete score zero',integrated)
 def correction():
  p.get_by_role('button',name='Edit Eggs and egg products').click()
  p.locator('#q-nidst_q11').select_option('F1');expect(p.get_by_test_id('total')).to_have_text('3 / 30')
  p.get_by_role('button',name='Review assessment').first.click()
  p.get_by_role('button',name='Edit Processed Meats').click()
  p.locator('#q-nidst_q10').select_option('F1')
  expect(p.get_by_test_id('total')).to_have_text('6 / 30')
  p.get_by_role('button',name='Review assessment').first.click()
  p.screenshot(path=str(shots/'03_review_desktop.png'),full_page=True)
  p.get_by_test_id('finalise').click()
  expect(p.get_by_role('heading',name='Assessment report')).to_be_visible()
  expect(p.get_by_test_id('total')).to_have_text('6 / 30')
  p.pdf(path=str(evidence/'Simulated_Assessment_Print_Example.pdf'),format='A4',print_background=True)
 test('Review edit recomputes score and finalises report',correction)
 def collection():
  p.get_by_role('button',name='Back to collection').click()
  expect(p.locator('tbody tr')).to_have_count(1)
  with p.expect_download() as dl:p.get_by_role('button',name='Export JSON').click()
  data=json.loads(Path(dl.value.path()).read_text());assert len(data['records'])==1;assert data['records'][0]['synthetic'] is True
  with p.expect_download() as dl2:p.get_by_role('button',name='Export CSV').click()
  csv=Path(dl2.value.path()).read_text();assert len(csv.splitlines())==26
  p.screenshot(path=str(shots/'04_collection_desktop.png'),full_page=True)
  p.get_by_role('button',name='Revise').click()
  p.get_by_role('button',name='Questions 11 to 15').click()
  p.locator('#q-nidst_q11').select_option('F0');p.get_by_role('button',name='Review assessment').first.click()
  p.get_by_test_id('finalise').click();expect(p.get_by_test_id('total')).to_have_text('3 / 30')
  p.get_by_role('button',name='Back to collection').click();expect(p.locator('tbody tr')).to_have_count(2)
 test('Collection JSON/CSV export and immutable revision history',collection)
 def import_test():
  p.once('dialog',lambda d:d.accept())
  p.locator('#import-file').set_input_files({'name':'one.json','mimeType':'application/json','buffer':json.dumps(data_for_import()).encode()})
  expect(p.locator('tbody tr')).to_have_count(1)
  p.locator('#import-file').set_input_files({'name':'bad.json','mimeType':'application/json','buffer':b'{"format":"wrong","records":[]}'})
  expect(p.locator('#toast')).to_contain_text('Import rejected');expect(p.locator('tbody tr')).to_have_count(1)
 def data_for_import():
  with p.expect_download() as dl:p.get_by_role('button',name='Export JSON').click()
  data=json.loads(Path(dl.value.path()).read_text());data['records']=data['records'][:1];return data
 test('Valid JSON replacement confirmed and invalid import rejected',import_test)
 def clear():
  p.once('dialog',lambda d:d.accept());p.get_by_role('button',name='Clear session').click()
  expect(p.get_by_text('No finalised simulated assessments.')).to_be_visible()
 test('Clear session with confirmation',clear)
 def standalone_frequency():
  p.get_by_role('button',name='Dashboard').click();mode(p,'standalone_frequency');fill(p,'standalone_frequency','F6');expect(p.get_by_test_id('total')).to_have_text('30 / 30');p.get_by_role('button',name='Review assessment').last.click();expect(p.locator('.review-table tbody tr')).to_have_count(11)
  p.get_by_test_id('finalise').click();expect(p.get_by_test_id('total')).to_have_text('30 / 30')
 test('Standalone frequency assessment maximum and 11 rows',standalone_frequency)
 def standalone_binary():
  p.get_by_role('button',name='Dashboard').click();mode(p,'standalone_binary')
  expect(p.locator('#q-nidrs01 option[value=B1]')).to_have_text('1–2 times/week or more')
  fill(p,'standalone_binary','B1');expect(p.get_by_test_id('total')).to_have_text('30 / 30')
  p.get_by_role('button',name='Review assessment').last.click();expect(p.locator('.review-table tbody tr')).to_have_count(11);expect(p.locator('.review-table tbody tr').first).to_contain_text('1–2 times/week or more')
  p.get_by_test_id('finalise').click()
 test('Standalone binary labels and maximum score',standalone_binary)
 def missing_workflow():
  p.get_by_role('button',name='Dashboard').click();p.get_by_role('button',name='Load simulated example').click()
  expect(p.get_by_test_id('total')).to_have_text('6 / 30')
  p.get_by_role('button',name='Edit Fruit',exact=True).click();p.locator('#q-nidst_q01').select_option('declined');expect(p.get_by_test_id('total')).to_have_text('6 / 30')
  p.get_by_role('button',name='Review assessment').first.click();expect(p.get_by_text('NiDST incomplete',exact=True)).to_be_visible()
  p.get_by_role('button',name='Edit Eggs and egg products').click();p.locator('#q-nidst_q11').select_option('unclear');expect(p.get_by_test_id('total')).to_have_text('— / 30')
  p.get_by_role('button',name='Review assessment').first.click();expect(p.get_by_test_id('finalise')).to_be_disabled()
  p.get_by_role('button',name='Edit Eggs and egg products').click();p.locator('#q-nidst_q11').select_option('F1')
  p.get_by_role('button',name='Review assessment').first.click();p.once('dialog',lambda d:d.accept());p.get_by_test_id('finalise').click();expect(p.get_by_text('NiDST incomplete',exact=True)).to_be_visible();expect(p.get_by_test_id('total')).to_have_text('6 / 30')
 test('Mapped and nonmapped missing statuses handled separately',missing_workflow)
 def responsive(width,height,name):
  q=ctx.new_page();q.set_viewport_size({'width':width,'height':height});fresh(q);check_width(q);q.screenshot(path=str(shots/f'05_dashboard_{name}.png'),full_page=True);mode(q,'integrated');check_width(q);q.screenshot(path=str(shots/f'06_questionnaire_{name}.png'),full_page=True)
  # keyboard interaction from focus of a native select
  q.locator('#q-nidst_q01').focus();q.keyboard.press('ArrowDown');expect(q.locator('#q-nidst_q01')).to_have_value('F0')
  q.get_by_role('button',name='Review assessment').first.click();check_width(q);q.close()
 test('Tablet 768px layout and keyboard input',lambda:responsive(768,1024,'tablet'))
 test('Phone 360px layout and keyboard input',lambda:responsive(360,800,'mobile'))
 def attribution():
  p.get_by_role('button',name='About',exact=True).click();expect(p.get_by_role('heading',name='Dr Nimisoere Peace Batubo')).to_be_visible();expect(p.locator('.source-list a')).to_have_count(4)
 test('Scientific attribution and source links visible',attribution)
 def privacy():
  assert p.evaluate('localStorage.length===0 && sessionStorage.length===0');p.reload();p.get_by_role('button',name='Collection',exact=True).click();expect(p.get_by_text('No finalised simulated assessments.')).to_be_visible();assert not remote,remote;assert not errors,errors
 test('No persistent records, network requests or browser errors observed',privacy)
 results.append({'chromium_version':browser.version,'offline':True,'viewport_widths':[1440,768,360],'browser_errors':errors,'remote_requests':remote})
 browser.close()
(evidence/'C233_browser_verification.json').write_text(json.dumps(results,indent=2)+'\n')
print('Browser workflow cases:',len(results)-1)
