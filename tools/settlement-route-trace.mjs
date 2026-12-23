// Replay the thirteen Caesarian wins observed in the bridgehead cohorts.
// Track end-of-month Senate-to-Caesar control changes before any concession.
// These are diagnostic inputs only. The campaign has no fixture-specific rules.
import {newGrandGame,tick,upgradeSave} from '../engine.js';

const seeds=[503,49049,83,9191,17,914,143165576,715827882,1574821341,2147483648,2720145954,3006477107,3292808260];
for(const seed of seeds){
 let s=newGrandGame('parthia');s.seed=seed;
 let history=[];
 for(let m=1;m<=24&&!s.civilWarOutcome;m++){
  const before=new Map(s.regions.map(r=>[r.id,r.owner]));
  tick(s);
  if(m%6===0)s=upgradeSave(JSON.parse(JSON.stringify(s)));
  const concession=s.civilWarOutcome?.territory;
  const taken=s.regions.filter(r=>before.get(r.id)==='senate'&&r.owner==='caesar'&&r.id!==concession);
  if(taken.length)history.push([m,...taken.map(r=>r.id)]);
 }
 console.log(seed,JSON.stringify(history));
}
