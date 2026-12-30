"""Repeatable browser and viewport acceptance runner. Requires locally installed Playwright browsers.
Run: python ui/test_cross_browser.py [chromium firefox webkit]
This is a later-execution harness; C2.3.4 observed Chrome results are recorded separately.
"""
import json,sys,os
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]
url=(root/'dist/NiDDARS_Application_v1_0_0.html').as_uri()
out=[]
engines=sys.argv[1:] or ['chromium','firefox','webkit']
with sync_playwright() as pw:
 for engine in engines:
  try:
   kw={'headless':True}
   if engine=='chromium' and os.environ.get('CHROMIUM_PATH'):kw['executable_path']=os.environ['CHROMIUM_PATH']
   browser=getattr(pw,engine).launch(**kw)
  except Exception as e:
   out.append({'engine':engine,'status':'NOT RUN','reason':str(e).splitlines()[0]});continue
  for width,height in [(1363,936),(768,1024),(360,800)]:
   ctx=browser.new_context(viewport={'width':width,'height':height},accept_downloads=True,offline=True)
   p=ctx.new_page()
   errs=[]; req=[]
   p.on('pageerror',lambda err:errs.append(str(err)))
   p.on('request',lambda r:req.append(r.url) if r.url.startswith(('http:','https:')) else None)
   try:
    p.goto(url);expect(p.get_by_role('heading',name='Digital dietary assessment')).to_be_visible()
    assert p.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
    assert p.locator('#nav svg[aria-hidden="true"]').count()==5
    assert p.locator('.mode-card svg[aria-hidden="true"]').count()==3
    # Synthetic cancelable event tests handler registration, not the native dialog.
    assert p.evaluate("window.dispatchEvent(new Event('beforeunload',{cancelable:true}))")
    p.get_by_role('button',name='Start integrated assessment').click()
    assert not p.evaluate("window.dispatchEvent(new Event('beforeunload',{cancelable:true}))")
    p.once('dialog',lambda d:d.dismiss())
    p.get_by_role('button',name='Discard draft').click()
    expect(p.get_by_role('button',name='Discard draft')).to_be_visible()
    p.once('dialog',lambda d:d.accept())
    p.get_by_role('button',name='Discard draft').click()
    expect(p.locator('#toast')).to_contain_text('Draft discarded')
    assert p.evaluate("document.activeElement.id === 'main'")
    assert p.evaluate("window.dispatchEvent(new Event('beforeunload',{cancelable:true}))")
    p.get_by_role('button',name='Load simulated example').click()
    expect(p.get_by_test_id('total')).to_have_text('6 / 30')
    expect(p.locator('.review-table tbody tr')).to_have_count(25)
    assert p.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
    # New integrated assessment, leaving non-scored fruit unresolved.
    p.get_by_role('button',name='Dashboard').click()
    p.once('dialog',lambda d:d.accept())
    p.get_by_role('button',name='Start integrated assessment').click()
    for group in range(5):
     for selector in p.locator('select').all():
      item=selector.get_attribute('name')
      options=selector.locator('option').all_text_contents()
      assert not any(v in options for v in ['Not answered','Declined','Unclear','Not applicable'])
      if item=='nidst_q01':continue
      selector.select_option('S0' if item=='nidst_q24' else 'M0' if item=='nidst_q25' else 'F1' if item in ['nidst_q10','nidst_q11'] else 'F0')
     if group<4:p.get_by_role('button',name='Next questions').click()
    expect(p.get_by_test_id('total')).to_have_text('6 / 30')
    expect(p.get_by_test_id('research-category')).to_have_count(0)
    p.get_by_role('button',name='Review assessment').first.click()
    expect(p.get_by_test_id('finalise')).to_be_disabled()
    expect(p.locator('main')).to_contain_text('remaining questions before finalising: Fruit')
    p.get_by_role('button',name='Edit Fruit').click()
    p.locator('#q-nidst_q01').select_option('F0')
    p.get_by_role('button',name='Review assessment').first.click()
    expect(p.get_by_test_id('research-category')).to_have_text('Lower dietary-risk group')
    p.get_by_test_id('finalise').click()
    with p.expect_download() as dl:p.get_by_role('button',name='Download PDF report').click()
    assert Path(dl.value.path()).read_bytes().startswith(b'%PDF-')
    p.get_by_role('button',name='Back to collection').click()
    with p.expect_download() as dl:p.get_by_role('button',name='Export JSON').click()
    data=Path(dl.value.path()).read_bytes();assert len(json.loads(data)['records'])==1
    with p.expect_download() as dl:p.get_by_role('button',name='Export CSV').click()
    assert len(Path(dl.value.path()).read_text().splitlines())==26
    p.locator('#import-file').set_input_files({'name':'duplicate.json','mimeType':'application/json','buffer':b'{"format":"wrong","format":"NiDDARS-collection-0.2","records":[]}'})
    expect(p.locator('#toast')).to_contain_text('Import rejected')
    expect(p.locator('tbody tr')).to_have_count(1)
    p.once('dialog',lambda d:d.accept())
    p.locator('#import-file').set_input_files({'name':'valid.json','mimeType':'application/json','buffer':data})
    expect(p.locator('#toast')).to_contain_text('Validated collection imported')
    assert not errs,errs
    assert not req,req
    out.append({'engine':engine,'browser_version':browser.version,'viewport':[width,height],'status':'PASS'})
   except Exception as e:out.append({'engine':engine,'viewport':[width,height],'status':'FAIL','reason':str(e)})
   finally:ctx.close()
  browser.close()
path=root/'evidence/latest_cross_browser_runner_results.json';path.write_text(json.dumps(out,indent=2)+'\n')
print(json.dumps(out,indent=2))
if any(v['status']=='FAIL' for v in out):sys.exit(1)
