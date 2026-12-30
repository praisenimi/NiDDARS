"""Synthetic exhaustive reference checks; no patient records."""
from itertools import product
from collections import defaultdict
from copy import deepcopy
import json
from integration_reference import ITEMS,MAP,assess
# Independently transcribed from thesis Tables 5.5 and S5.1, not generated from crosswalk.
Q=[11,8,10,13,14,16,17,18,19,20,23]; T=[1,2,1,2,2,3,3,1,2,1,3]; W=[3,3,3,4,2,1,2,3,3,3,3]
counts=defaultdict(int)
def base():
 return [dict(item_id=f'nidst_q{i:02}',status='answered',response_code='F0' if i<=23 else 'S0' if i==24 else 'M0') for i in range(1,26)]
def run(r,case,nst,rs,total):
 out=assess(r)
 assert (out['nidst_status'],out['nidrs_status'],out['nidrs_total'])==(nst,rs,total),(case,out)
 assert out['clinical_category'] is None
 counts[case]+=1
 return out
for b in product((0,1),repeat=11):
 r=base()
 for q,t,v in zip(Q,T,b):r[q-1]['response_code']='F'+str(t if v else 0)
 out=run(r,'exhaustive_binary_via_NiDST','COMPLETE','COMPLETE',sum(w*v for w,v in zip(W,b)))
 assert list(out['nidrs_components']['points'].values())==[w*v for w,v in zip(W,b)]
for q,t,w in zip(Q,T,W):
 for c in range(7):
  r=base();r[q-1]['response_code']='F'+str(c);run(r,'frequency_boundary','COMPLETE','COMPLETE',w if c>=t else 0)
for q in Q:
 for s in ['missing','declined','unclear']:
  r=base();r[q-1].update(status=s,response_code=None);run(r,'mapped_nonresponse','INCOMPLETE','INCOMPLETE',None)
for q in sorted(set(range(1,26))-set(Q)):
 for s in ['missing','declined','unclear']:
  r=base();r[q-1].update(status=s,response_code=None);run(r,'unmapped_nonresponse','INCOMPLETE','COMPLETE',0)
for code in ['S0','S1','S2']:
 r=base();r[23]['response_code']=code;run(r,'table_salt_excluded','COMPLETE','COMPLETE',0)
for code in ['M0','M1','M2']:
 r=base();r[24]['response_code']=code;run(r,'milk_type_excluded','COMPLETE','COMPLETE',0)
r=base();r[24].update(status='not_applicable',response_code=None);run(r,'milk_not_applicable','COMPLETE','COMPLETE',0)
for bad in [0,True,'F7','S0','',None]:
 r=base();r[10]['response_code']=bad;run(r,'invalid_frequency_type','INVALID','INVALID',None)
r=base();r[23]['response_code']='F3';run(r,'wrong_code_domain','INVALID','INVALID',None)
r=base();r[0].update(status='not_applicable',response_code=None);run(r,'invalid_nonapplicability','INVALID','INVALID',None)
r=base();r[0]['status']='missing';run(r,'stale_nonanswer_code','INVALID','INVALID',None)
r=base();r[0].update(status='invalid',response_code=None);run(r,'invalid_unmapped','INVALID','INVALID',None)
r=base();run(r+r[:1],'duplicate','INVALID','INVALID',None)
run(base()[:-1],'missing_row','INVALID','INVALID',None)
r=base();r[0]['item_id']='nidst_q99';run(r,'unknown_item','INVALID','INVALID',None)
r=base();r[0]['status']=[];run(r,'malformed_status','INVALID','INVALID',None)
r=base();r[0]={'item_id':'nidst_q01'};run(r,'malformed_row','INVALID','INVALID',None)
assert assess(base(),'other')['nidrs_total'] is None;counts['wrong_version']+=1
# Illustrative mixed case: eggs, red meat, fried foods, soups/stews = 11.
r=base()
for q,c in [(11,1),(8,2),(13,2),(16,3)]:r[q-1]['response_code']='F'+str(c)
run(r,'mixed_case','COMPLETE','COMPLETE',11)
print(json.dumps({'checks':sum(counts.values()),'failures':0,'by_case':dict(counts),'scope':'Python reference integration only; synthetic inputs; not clinical validation'},indent=2))
