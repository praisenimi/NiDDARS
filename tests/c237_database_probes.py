"""Run only on fresh copies of generated synthetic examples. No user or patient records."""
from pathlib import Path
import csv,json,shutil,subprocess,sys,tempfile,sqlite3
root=Path(sys.argv[1]).resolve();probes=[]
def change(p,file,fn):
 f=p/(file+'.csv');rows=list(csv.DictReader(f.open(newline='')));heads=list(rows[0]);fn(rows)
 with f.open('w',newline='') as w:
  wr=csv.DictWriter(w,fieldnames=heads);wr.writeheader();wr.writerows(rows)
def test(name,mutate,optimised=False):
 with tempfile.TemporaryDirectory() as td:
  p=Path(td)/'export';shutil.copytree(root/'research/example',p);(p/'research.sqlite').unlink(missing_ok=True)
  mutate(p)
  args=[sys.executable]+(['-O'] if optimised else [])+[str(root/'research/database.py'),str(p)]
  r=subprocess.run(args,capture_output=True,text=True)
  db=p/'research.sqlite'
  probes.append({'case':name,'result':'ACCEPTED' if r.returncode==0 and db.exists() else 'REJECTED','optimised':optimised,'exit':r.returncode,'database_exists':db.exists(),'stdout':r.stdout.strip(),'stderr_last':r.stderr.strip().splitlines()[-1:]})
test('unmodified synthetic baseline',lambda p:None)
test('alter score total only',lambda p:change(p,'assessments',lambda rows:rows[0].update(nidrs_total='5')))
test('alter score total with assertions disabled',lambda p:change(p,'assessments',lambda rows:rows[0].update(nidrs_total='5')),True)
test('unmapped response code outside original domain',lambda p:change(p,'responses',lambda rows:rows[0].update(response_code='F9')))
test('alter form and score version',lambda p:change(p,'assessments',lambda rows:rows[0].update(form_version='wrong',score_version='wrong')))
test('latest subset score differs from canonical',lambda p:change(p,'latest_assessments',lambda rows:rows[0].update(nidrs_total='9')))
test('corrupted canonical JSON ignored by snapshot builder',lambda p:(p/'collection.json').write_text('invalid JSON'))
test('incorrect summary rows count reported as verified',lambda p:(p/'summary.json').write_text(json.dumps({**json.loads((p/'summary.json').read_text()),'responses':2})))
test('duplicate response key',lambda p:change(p,'responses',lambda rows:rows.append(rows[0].copy())))
test('missing component',lambda p:change(p,'components',lambda rows:rows.pop(0)))
print(json.dumps(probes,indent=2))

assert probes[0]['result']=='ACCEPTED' and all(x['result']=='REJECTED' and not x['database_exists'] for x in probes[1:])
