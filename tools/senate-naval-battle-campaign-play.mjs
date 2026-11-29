// A player holds the Adriatic patrol from a Senate opening with an extra
// Caesarian war reserve. The enemy fleet still follows its ordinary AI rules.
import assert from 'node:assert/strict';
import {newGrandGame,tick,orderFleet,upgradeSave} from '../engine.js';
import {portZone,seaRoute} from '../naval.js';

let state=newGrandGame('senate');
state.seed=14;
state.factions.caesar.treasury=250;
assert.equal(orderFleet(state,'senate','senate-adriatic','intercept','adriatic').ok,true);
let battle=null,battleTurn=null,returnOrdered=false,returned=false,returnPort=null;
const dates=[];
for(let turn=0;turn<60;turn++){
 const fleet=state.naval.fleets.find(f=>f.id==='senate-adriatic');
 if(battle&&!returnOrdered&&fleet?.hull>0&&Object.values(fleet.ships).some(n=>n>0)){
  const friendly=state.regions.filter(r=>r.owner==='senate'&&r.port)
   .map(r=>({id:r.id,path:seaRoute(fleet.zone,portZone(r.id))}))
   .filter(r=>r.path).sort((a,b)=>a.path.length-b.path.length||a.id.localeCompare(b.id));
  returnPort=friendly[0]?.id;
  assert.ok(returnPort,'a surviving fleet needs a reachable friendly harbor');
  assert.equal(orderFleet(state,'senate',fleet.id,'return',returnPort).ok,true,
   'a beaten squadron must be allowed to return even when supplies are empty');
  returnOrdered=true;
  dates.push({turn:turn+1,event:'return ordered',port:returnPort});
 }
 tick(state);
 const found=state.naval.reports.find(r=>r.kind==='battle'&&r.participants?.includes('senate-adriatic'));
 if(found&&!battle){
  battle=structuredClone(found);battleTurn=turn+1;
  assert.equal(found.zone,'adriatic');
  assert.ok(found.snapshots['senate-adriatic'].supply<100,'the intercept must consume supplies at sea');
  assert.ok(found.losses['senate-adriatic'].sailors>0,'battle must cause real casualties');
  dates.push({turn:turn+1,date:`${state.year}/${state.month}`,event:'naval battle',winner:found.winner,
   ownLosses:found.losses['senate-adriatic'],observedEnemyLosses:found.observedLosses.senate});
 }
 if(returnOrdered&&fleet?.port===returnPort){returned=true;dates.push({turn:turn+1,date:`${state.year}/${state.month}`,event:'docked',port:returnPort});break}
 if([7,23,39,43].includes(turn)){
  const before={date:[state.year,state.month],reports:state.naval.reports.map(r=>r.id),order:fleet?.order};
  state=upgradeSave(structuredClone(state));
  assert.deepEqual({date:[state.year,state.month],reports:state.naval.reports.map(r=>r.id),order:state.naval.fleets.find(f=>f.id==='senate-adriatic')?.order},before);
  dates.push({turn:turn+1,event:'save reload'});
 }
}
assert.ok(battle&&battleTurn&&returnOrdered&&returned,'player order, AI naval battle, retreat and docking must all complete');
assert.equal(state.naval.reports.filter(r=>r.id===battle.id).length,1,'reload must not duplicate battle evidence');
console.log(JSON.stringify({scenario:'Senate opening, 49 BCE',battleTurn,battleId:battle.id,winner:battle.winner,
 ownBefore:battle.snapshots['senate-adriatic'],enemyObserved:battle.observedLosses.senate,
 finalFleet:state.naval.fleets.find(f=>f.id==='senate-adriatic'),dates},null,2));
