import {advanceObservedMonth,observationEnd} from './observed-month.mjs';
import {newGrandGame,upgradeSave} from '../engine.js';
for(const seed of [503,2027,29,211,49049,8191,12345,83,7321,9191,101,17,402,914,4109]){
 let s=newGrandGame('parthia');s.seed=seed;
 let n=0,rematches=0;
 while(n<24&&!s.civilWarOutcome){
  if(!advanceObservedMonth(s))break;
  n++;
  if(n%6===0)s=upgradeSave(JSON.parse(JSON.stringify(s)));
  for(const a of s.armies)if(a.move&&s.battles?.some(b=>b.month===s.month&&b.year===s.year&&b.region===a.move.to&&!b.meeting&&!b.attackerWins&&b.attacker.owner===a.owner&&b.lossA>=b.attacker.men*.2&&s.militaryRecon.some(r=>r.owner===a.owner&&r.source==='battle'&&r.year===s.year&&r.month===s.month&&r.armyId===a.id&&r.regionId===b.region)))rematches++;
 }
 console.log(JSON.stringify({seed,n,...observationEnd(s,24,n),result:s.civilWarOutcome?.winner||'open',rematches,battles:s.battles?.length||0,sea:s.naval.reports.filter(r=>r.kind==='battle').length}));
}