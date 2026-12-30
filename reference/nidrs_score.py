"""NiDRS-TF-1.0 threshold form; not a clinical prediction model."""
import json
from pathlib import Path
SPEC=json.loads(Path(__file__).with_name('nidrs_spec.json').read_text())
ITEMS={i['item_id']:i for i in SPEC['items']}
def score(responses, mode='frequency', version='NiDRS-TF-1.0'):
    groups=dict.fromkeys(ITEMS); points=groups.copy(); raw={}; errors=[]
    if version!=SPEC['specification_id']: errors.append('VERSION_INVALID')
    if mode not in ('frequency','binary'): errors.append('MODE_INVALID')
    if not isinstance(responses,list): errors.append('RESPONSES_INVALID'); responses=[]
    for row in responses:
        if not isinstance(row,dict) or set(row)!={'item_id','response'}: errors.append('ROW_INVALID'); continue
        k,v=row['item_id'],row['response']
        if not isinstance(k,str) or k not in ITEMS: errors.append('ITEM_UNKNOWN'); continue
        if k in raw: errors.append('ITEM_DUPLICATE:'+k); continue
        raw[k]=v
    missing=[k for k in ITEMS if raw.get(k) is None]
    if mode in ('frequency','binary') and version==SPEC['specification_id']:
        for k in ITEMS:
            v=raw.get(k)
            if v is None: continue
            if type(v) is not int or not 0<=v<=(6 if mode=='frequency' else 1):
                errors.append('ITEM_INVALID:'+k); continue
            if 'ITEM_DUPLICATE:'+k in errors: continue
            groups[k]=g=(v if mode=='binary' else int(v>=ITEMS[k]['threshold_code']))
            points[k]=g*ITEMS[k]['weight']
    status='INVALID' if errors else 'INCOMPLETE' if missing else 'COMPLETE'
    return dict(specification_id=SPEC['specification_id'],response_mode=mode,status=status,groups=groups,points=points,total=sum(points.values()) if status=='COMPLETE' else None,missing_items=missing,errors=errors,clinical_category=None)
if __name__=='__main__':
    import sys
    d=json.loads(Path(sys.argv[1]).read_text()); print(json.dumps(score(d['responses'],d['response_mode'],d['specification_id']),indent=2))
