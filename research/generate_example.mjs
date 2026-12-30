import {blank,change,finalise,revise} from '../src/core.mjs';
import {exportJSON} from '../src/collection.mjs';
import {writeFileSync} from 'node:fs';
const id=n=>'SIM-'+n.toString(16).padStart(32,'0');
function make(mode,n,high=false){let r=blank(mode,id(n));
 for(const row of r.responses)r=change(r,row.item_id,'answered',row.item_id==='nidst_q24'?'S0':row.item_id==='nidst_q25'?'M0':mode==='standalone_binary'?(high?'B1':'B0'):(high?'F6':'F0'));return r;}
let a=make('integrated',1);a=change(a,'nidst_q10','answered','F1');a=change(a,'nidst_q11','answered','F1');a=finalise(a);
let b=revise(a);b=change(b,'nidst_q11','answered','F0');b=finalise(b);
let c=make('integrated',2);c=change(c,'nidst_q25','not_applicable',null);c=finalise(c);
let d=finalise(make('standalone_frequency',3,true)),e=finalise(make('standalone_binary',4,true));
writeFileSync(process.argv[2],exportJSON([a,b,c,d,e]));
