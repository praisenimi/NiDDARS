"""Compare exported CSVs with XLSX files previously converted using LibreOffice Calc."""
from pathlib import Path
import csv,sys,json,openpyxl
base,qa=map(Path,sys.argv[1:3])
numeric={'revision','is_latest','synthetic','nidrs_total','group_code','points'}
result=[]
for name in ('assessments','components','latest_assessments','responses'):
 with (base/(name+'.csv')).open(newline='',encoding='utf-8') as f: expected=list(csv.reader(f))
 book=openpyxl.load_workbook(qa/(name+'.xlsx'),read_only=True,data_only=True)
 actual=list(book.active.values);book.close();diffs=[]
 assert len(expected)==len(actual)
 for i,(x,y) in enumerate(zip(expected,actual)):
  assert len(x)==len(y)
  for j,(a,b) in enumerate(zip(x,y)):
   if a=='' and b is None:continue
   if str(b)!=a or (i>0 and a!='' and ((expected[0][j] in numeric and not isinstance(b,int)) or (expected[0][j] not in numeric and not isinstance(b,str)))):diffs.append((i,j,a,b))
 result.append({'table':name,'rows':len(actual)-1,'columns':len(actual[0]),'differences':diffs})
print(json.dumps(result,indent=2,default=str))
assert all(not x['differences'] for x in result)
