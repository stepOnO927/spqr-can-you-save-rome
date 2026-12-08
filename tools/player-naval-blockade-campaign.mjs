// Sustained player-directed Senate naval campaign, without injected resources.
// The player chooses whether to contest Caesar's Adriatic harbor and repairs
// between sorties. AI decisions, weather and combat use the normal simulation.
import assert from 'node:assert/strict';
import {newGrandGame,tick,upgradeSave,nationalBudget} from '../engine.js';
import {orderFleet} from '../naval.js';

const seeds=(process.env.SPQR_BLOCKADE_SEEDS||'29,503,2027').split(',').map(Number);
const months=Number(process.env.SPQR_BLOCKADE_MONTHS||48);
assert.ok(seeds.length&&seeds.every(Number.isInteger)&&Number.isInteger(months)&&months>=12&&months<=360);

for(const seed of seeds){
 let state=newGrandGame('senate');state.seed=seed;
 let sorties=0;const events=[],snapshots=[],seen=new Set();
 for(let month=1;month<=months;month++){
  const fleet=state.naval.fleets.find(f=>f.id==='senate-adriatic');
  const target=state.regions.find(r=>r.id==='cisalpine');
  if(fleet?.port&&fleet.hull>=65&&fleet.supply>=80&&!fleet.order&&!fleet.reserve&&target?.owner==='caesar'&&state.wars.some(w=>w.includes('senate')&&w.includes('caesar'))){
   const issued=orderFleet(state,'senate',fleet.id,'blockade','cisalpine');
   if(issued.ok){sorties++;events.push({month,kind:'player-blockade',hull:fleet.hull,treasury:state.factions.senate.treasury})}
  }
  tick(state);
  if(month%12===0)state=upgradeSave(structuredClone(state));
  const after=state.naval.fleets.find(f=>f.id==='senate-adriatic');
  assert.ok(!(after&&!after.port&&after.supply<20&&!after.order),`${seed}, month ${month}: fleet stranded without orders or stores`);
  for(const report of state.naval.reports){
   if(seen.has(report.id))continue;seen.add(report.id);
   if(['battle','blockade-ended','storm','mutiny','supply-loss'].includes(report.kind))events.push({month,kind:report.kind,zone:report.zone,owner:report.owner,to:report.to,targetPort:report.targetPort,reason:report.reason,participants:report.participants,winner:report.winner,losses:report.losses,transportDisruptions:report.transportDisruptions});
  }
  if(month%12===0){
   const own=state.naval.fleets.find(f=>f.id==='senate-adriatic'),enemy=state.naval.fleets.find(f=>f.id==='caesar-adriatic');
   snapshots.push({month,war:state.wars.some(w=>w.includes('senate')&&w.includes('caesar')),senateTreasury:state.factions.senate.treasury,senateNet:nationalBudget(state,'senate').projectedNet,caesarTreasury:state.factions.caesar.treasury,caesarNet:nationalBudget(state,'caesar').projectedNet,senateFleet:own&&{port:own.port,hull:own.hull,supply:own.supply,ships:own.ships,order:own.order?.kind},caesarFleet:enemy&&{port:enemy.port,hull:enemy.hull,supply:enemy.supply,ships:enemy.ships,order:enemy.order?.kind,reserve:!!enemy.reserve},civilWarOutcome:state.civilWarOutcome?.kind||null});
  }
  assert.ok(Number.isFinite(state.factions.senate.treasury));
 }
 console.log(JSON.stringify({seed,months,sorties,battles:events.filter(e=>e.kind==='battle').length,events,snapshots}));
}
