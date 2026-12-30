"""C2.3.1 feasibility reference, not the NiDDARS application or a clinical tool."""
from pathlib import Path
import json
from nidrs_score import score
SPEC=json.loads(Path(__file__).with_name('NiDDARS_Proposed_Integration_Specification.json').read_text())
ITEMS={i['item_id']:i for i in SPEC['nidst_items']}
MAP=SPEC['integration_mapping']
STATUSES=set(SPEC['response_statuses'])

def assess(rows, form_version='thesis-2024-S5.1'):
    """Require an explicit row per item. Invalid full records suppress release of score.
    All questions must have valid responses before releasing the score.
    """
    errors=[]; raw={}; missing=[]
    if form_version!=SPEC['source_form']: errors.append('FORM_VERSION_INVALID')
    if not isinstance(rows,list): errors.append('ROWS_INVALID'); rows=[]
    for row in rows:
        if not isinstance(row,dict) or set(row)!={'item_id','status','response_code'}:
            errors.append('ROW_INVALID');continue
        k,s,c=row['item_id'],row['status'],row['response_code']
        if not isinstance(k,str) or k not in ITEMS:
            errors.append('ITEM_UNKNOWN');continue
        if k in raw:errors.append('ITEM_DUPLICATE:'+k);continue
        raw[k]=(s,c)
        if not isinstance(s,str) or s not in STATUSES:errors.append('STATUS_INVALID:'+k)
        elif s=='answered' and (not isinstance(c,str) or c not in ITEMS[k]['codes']):errors.append('CODE_INVALID:'+k)
        elif s!='answered' and c is not None:errors.append('NONANSWER_CODE:'+k)
        elif s=='invalid':errors.append('ITEM_INVALID:'+k)
        elif s=='not_applicable' and k!='nidst_q25':errors.append('NOT_APPLICABLE_INVALID:'+k)
    for k in ITEMS:
        if k not in raw:errors.append('ROW_MISSING:'+k)
        elif raw[k][0] not in ('answered','not_applicable'):missing.append(k)
    if errors:
        return {'nidst_status':'INVALID','nidst_missing':missing,'nidrs_status':'INVALID','nidrs_total':None,
                'nidrs_components':None,'errors':errors,'clinical_category':None}
    responses=[]
    for m in MAP:
        s,c=raw[m['nidst_item_id']]
        responses.append({'item_id':m['nidrs_item_id'],'response':int(c[1]) if s=='answered' else None})
    result=score(responses,'frequency',SPEC['source_score'])
    return {'nidst_status':'INCOMPLETE' if missing else 'COMPLETE','nidst_missing':missing,
            'nidrs_status':result['status'],'nidrs_total':result['total'],'nidrs_components':result,
            'errors':result['errors'],'clinical_category':None}
