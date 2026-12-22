import {blockadeOpening} from './blockade-opening.mjs';
import {tick,upgradeSave} from '../engine.js';
import {isPortBlockaded} from '../naval.js';

// Prepared Adriatic scenario. Keep all economic rules and monthly AI turns.
for(const seed of [29,503,2027]){
 for(const split of [false,true]){
  let s=blockadeOpening(seed,split);
  let blockade=0,firstSortie=null,firstBattle=null,battles=0,war=0,debts=0,turn=0;
  for(;turn<60;){
   tick(s);turn++;
   if(turn%12===0)s=upgradeSave(JSON.parse(JSON.stringify(s)));
   if(isPortBlockaded(s,'cisalpine'))blockade++;
   if(s.wars.some(w=>w.includes('caesar')&&w.includes('senate')))war++;
   if(s.factions.caesar.treasury<0)debts++;
   const defense=s.naval.fleets.find(f=>f.id==='caesar-adriatic');
   if(defense?.order?.kind==='intercept')firstSortie??=turn;
   for(const r of s.naval.reports)if(r.year===s.year&&r.month===s.month&&r.kind==='battle'&&r.participants.includes('caesar-adriatic')){
    firstBattle??=turn;battles++;
   }
   if(s.achievementState?.finalized)break;
  }
  const remaining=s.naval.fleets.find(f=>f.id==='caesar-adriatic');
  console.log(JSON.stringify({seed,split,turn,blockade,firstSortie,firstBattle,battles,war,debts,hull:remaining?.hull??0,cash:s.factions.caesar.treasury}));
 }
}
