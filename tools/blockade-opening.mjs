import assert from 'node:assert/strict';
import {newGrandGame} from '../engine.js';
import {orderFleet} from '../naval.js';

export function blockadeOpening(seed,split){
 const s=newGrandGame('senate');
 s.seed=seed;
 const lead=s.naval.fleets.find(f=>f.id==='senate-adriatic');
 const wing={...structuredClone(lead),id:'second-squadron',commanderId:null,name:['Second Squadron','第二分舰队']};
 if(split)s.naval.fleets.push(wing);
 for(const f of split?[lead,wing]:[lead]){
  const count=split?(f===lead?4:3):7;
  f.ships={trireme:count};f.sailors=count*180;
  assert.ok(orderFleet(s,'senate',f.id,'blockade','cisalpine').ok);
 }
 return s;
}
