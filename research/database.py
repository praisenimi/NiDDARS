"""Create a local SQLite analysis snapshot from companion-produced CSVs; synthetic data only."""
import csv, json, sqlite3, sys, subprocess, tempfile, os
from pathlib import Path
p=Path(sys.argv[1]); db=p/'research.sqlite'
if db.exists(): raise SystemExit('Database already exists; use a fresh export directory')
# Source records remain canonical JSON. SQLite is a derived, disposable research snapshot.
def require(condition,message='DATA_INTEGRITY_FAILURE'):
 if not condition: raise ValueError(message)
# Validate canonical source and compare all independently regenerated derivatives before SQL writes.
with tempfile.TemporaryDirectory() as td:
 expected=Path(td)/'verified'
 exporter=Path(__file__).resolve().parent/'export.mjs'
 subprocess.run(['node',str(exporter),str(p/'collection.json'),str(expected)],check=True,stdout=subprocess.DEVNULL)
 actual_names={str(f.relative_to(p)) for f in p.rglob('*') if f.is_file()}
 expected_names={str(f.relative_to(expected)) for f in expected.rglob('*') if f.is_file()}
 require(actual_names==expected_names,'EXPORT_FILE_SET_MISMATCH')
 for name in expected_names:
  actual=p/name; derived=expected/name
  require(not actual.is_symlink() and actual.stat().st_size==derived.stat().st_size and actual.read_bytes()==derived.read_bytes(),'DERIVATIVE_MISMATCH: '+name)
fd,tempname=tempfile.mkstemp(prefix='.research-',suffix='.sqlite',dir=p);os.close(fd)
tmp=Path(tempname)
con=sqlite3.connect(tmp)
try:
 con.execute('PRAGMA foreign_keys=ON')
 con.executescript("""
 CREATE TABLE assessments(assessment_id TEXT NOT NULL, revision INTEGER NOT NULL CHECK(revision>=1), is_latest INTEGER NOT NULL CHECK(is_latest IN(0,1)), synthetic INTEGER NOT NULL CHECK(synthetic=1), schema_version TEXT NOT NULL CHECK(schema_version='0.2.0'), application_version TEXT NOT NULL CHECK(application_version='0.2.0'), form_version TEXT NOT NULL, score_version TEXT NOT NULL, mode TEXT NOT NULL CHECK(mode IN('integrated','standalone_frequency','standalone_binary')), nidst_status TEXT CHECK(nidst_status IN('COMPLETE')), nidrs_status TEXT NOT NULL CHECK(nidrs_status='COMPLETE'), nidrs_total INTEGER NOT NULL CHECK(nidrs_total BETWEEN 0 AND 30), PRIMARY KEY(assessment_id,revision));
 CREATE TABLE responses(assessment_id TEXT NOT NULL, revision INTEGER NOT NULL, item_id TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN('answered','not_applicable')), response_code TEXT, CHECK((status='answered' AND response_code IS NOT NULL) OR (status!='answered' AND response_code IS NULL)), PRIMARY KEY(assessment_id,revision,item_id), FOREIGN KEY(assessment_id,revision) REFERENCES assessments);
 CREATE TABLE components(assessment_id TEXT NOT NULL, revision INTEGER NOT NULL, component_id TEXT NOT NULL, source_item_id TEXT NOT NULL, group_code INTEGER NOT NULL CHECK(group_code IN(0,1)), points INTEGER NOT NULL CHECK(points BETWEEN 0 AND 4), PRIMARY KEY(assessment_id,revision,component_id), FOREIGN KEY(assessment_id,revision,source_item_id) REFERENCES responses(assessment_id,revision,item_id));
 CREATE VIEW latest_assessments AS SELECT * FROM assessments WHERE is_latest=1;
 """)
 with con:
  for table in ('assessments','responses','components'):
   with (p/(table+'.csv')).open(newline='',encoding='utf-8') as f:
    rd=csv.reader(f); headers=next(rd)
    expected=[r[1] for r in con.execute('PRAGMA table_info('+table+')')]
    require(headers==expected,'HEADER_MISMATCH')
    con.executemany('INSERT INTO '+table+' VALUES('+','.join('?' for _ in headers)+')',([None if v=='' else v for v in row] for row in rd))
  # Independent reconciliation against fixed thesis-derived weights and threshold vector.
  q=[11,8,10,13,14,16,17,18,19,20,23]; t=[1,2,1,2,2,3,3,1,2,1,3]; w=[3,3,3,4,2,1,2,3,3,3,3]
  ids=[r['nidrs_item_id'] for r in json.loads((Path(__file__).resolve().parents[1]/'spec/questionnaire.json').read_text())['mapping']]
  for a,rev,mode,total,nst in con.execute('SELECT assessment_id,revision,mode,nidrs_total,nidst_status FROM assessments'):
   rows=con.execute('SELECT item_id,status,response_code FROM responses WHERE assessment_id=? AND revision=?',(a,rev)).fetchall()
   require(len(rows)==(25 if mode=='integrated' else 11))
   raw={i:(s,c) for i,s,c in rows}
   comp=dict((i,(src,g,pt)) for i,src,g,pt in con.execute('SELECT component_id,source_item_id,group_code,points FROM components WHERE assessment_id=? AND revision=?',(a,rev)))
   require(len(comp)==11)
   expected_total=0
   for i,qq,tt,ww in zip(ids,q,t,w):
    source=f'nidst_q{qq:02}' if mode=='integrated' else i
    status,code=raw[source]; require(status=='answered')
    group=int(code=='B1') if mode=='standalone_binary' else int(int(code[1:])>=tt)
    require(comp[i]==(source,group,group*ww));expected_total+=group*ww
   require(total==expected_total)
   if mode=='integrated':
    require(nst=='COMPLETE' and all(s=='answered' or (i=='nidst_q25' and s=='not_applicable') for i,s,_ in rows))
   else: require(nst is None)
  require(not con.execute('SELECT assessment_id FROM assessments GROUP BY assessment_id HAVING COUNT(*) != MAX(revision) OR MIN(revision)!=1 OR SUM(is_latest)!=1 OR COUNT(DISTINCT mode)!=1').fetchall())
  require(not con.execute('SELECT assessment_id FROM assessments a WHERE is_latest != (revision=(SELECT MAX(revision) FROM assessments b WHERE b.assessment_id=a.assessment_id))').fetchall())
  require(con.execute('PRAGMA foreign_key_check').fetchall()==[])
  require(con.execute('PRAGMA integrity_check').fetchone()[0]=='ok')
  count=con.execute('SELECT COUNT(*),COALESCE(SUM(nidrs_total),0) FROM latest_assessments').fetchone()
  summary=json.loads((p/'summary.json').read_text()); require(count==(summary['unique_assessments'],summary['latest_score_sum']))
  print(json.dumps({'status':'PASS','latest_count':count[0],'latest_score_sum':count[1],'sqlite_version':sqlite3.sqlite_version,'revisions':summary['revisions'],'responses':summary['responses'],'components':summary['components']},indent=2))
except BaseException:
 con.close();tmp.unlink(missing_ok=True);raise
finally: con.close()
if db.exists():
 tmp.unlink(missing_ok=True);raise SystemExit('Database already exists')
os.rename(tmp,db)
