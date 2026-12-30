"""Generate deterministic synthetic oracle from C2.3.1 Python scoring implementation."""
import json,itertools
from pathlib import Path
from integration_reference import assess, SPEC
from nidrs_score import score, ITEMS
out=Path(__file__).resolve().parents[1]/'fixtures'/'oracle.json'
cases=[]
def add(mode,values):
    if mode=='integrated':
        rows=[{'item_id':i['item_id'],'status':'answered','response_code':values.get(i['item_id'],'S0' if i['item_id']=='nidst_q24' else 'M0' if i['item_id']=='nidst_q25' else 'F0')} for i in SPEC['nidst_items']]
        res=assess(rows); s=res['nidrs_components']
    else:
        rows=[{'item_id':k,'status':'answered','response_code':('B' if mode=='standalone_binary' else 'F')+str(values.get(k,0))} for k in ITEMS]
        s=score([{'item_id':r['item_id'],'response':int(r['response_code'][1])} for r in rows],'binary' if mode=='standalone_binary' else 'frequency')
    cases.append({'mode':mode,'values':values,'total':s['total'],'groups':s['groups'],'points':s['points']})
for bits in itertools.product((0,1),repeat=11):
    add('integrated',{m['nidst_item_id']:'F'+str(m['threshold'] if b else 0) for m,b in zip(SPEC['integration_mapping'],bits)})
    add('standalone_binary',dict(zip(ITEMS,bits)))
for m in SPEC['integration_mapping']:
    for f in range(7):
        add('integrated',{m['nidst_item_id']:'F'+str(f)})
        add('standalone_frequency',{m['nidrs_item_id']:f})
out.write_text(json.dumps(cases,separators=(',',':'))+'\n')
print(f'{len(cases)} oracle cases')
