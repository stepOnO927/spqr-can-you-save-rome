// Sustained player-directed Senate naval campaign, without injected resources.
// The player chooses whether to contest Caesar's Adriatic harbor and repairs
// between sorties. AI decisions, weather and combat use the normal simulation.
import assert from 'node:assert/strict';
import {newGrandGame,tick,upgradeSave,nationalBudget} from '../engine.js';
import {orderFleet,reserveFleet,isPortBlockaded,seaRoute,portZone} from '../naval.js';

const seeds=(process.env.SPQR_BLOCKADE_SEEDS||'29,503,2027').split(',').map(Number);
const months=Number(process.env.SPQR_BLOCKADE_MONTHS||48);
const policy=process.env.SPQR_BLOCKADE_POLICY||'blockade';
assert.ok(seeds.length&&seeds.every(Number.isInteger)&&Number.isInteger(months)&&months>=12&&months<=360);
assert.ok(['blockade','none'].includes(policy));

for(const seed of seeds){
 let state=newGrandGame('senate');state.seed=seed;
 let sorties=0,returns=0,layups=0,blockadedMonths=0,caesarActiveWarshipMonths=0;const events=[],snapshots=[],seen=new Set(),recentFleet=[];
 for(let month=1;month<=months;month++){
  const fleet=state.naval.fleets.find(f=>f.id==='senate-adriatic');
  const target=state.regions.find(r=>r.id==='cisalpine');
  if(policy==='blockade'&&fleet&&!fleet.port&&!fleet.order&&!fleet.reserve){
   const home=state.regions.filter(r=>r.owner==='senate'&&r.port&&!isPortBlockaded(state,r.id)).map(r=>({id:r.id,path:seaRoute(fleet.zone,portZone(r.id))})).filter(r=>r.path).sort((a,b)=>a.path.length-b.path.length||a.id.localeCompare(b.id))[0];
   if(home&&orderFleet(state,'senate',fleet.id,'return',home.id).ok){returns++;events.push({month,kind:'player-return',to:home.id,supply:fleet.supply})}
  }
  if(policy==='blockade'&&fleet?.port&&!fleet.reserve&&!fleet.order&&!Object.entries(fleet.ships).some(([kind,count])=>['light','trireme','quadrireme','quinquereme'].includes(kind)&&count>0)){
   if(reserveFleet(state,'senate',fleet.id).ok){layups++;events.push({month,kind:'player-layup',port:fleet.port})}
  }
  if(policy==='blockade'&&fleet?.port&&fleet.hull>=65&&fleet.supply>=80&&!fleet.order&&!fleet.reserve&&target?.owner==='caesar'&&state.wars.some(w=>w.includes('senate')&&w.includes('caesar'))){
   const issued=orderFleet(state,'senate',fleet.id,'blockade','cisalpine');
   if(issued.ok){sorties++;events.push({month,kind:'player-blockade',hull:fleet.hull,treasury:state.factions.senate.treasury})}
  }
  tick(state);
  if(month%12===0)state=upgradeSave(structuredClone(state));
  blockadedMonths+=Number(isPortBlockaded(state,'cisalpine'));
  caesarActiveWarshipMonths+=state.naval.fleets.filter(f=>f.owner==='caesar'&&!f.port&&!f.reserve&&!f.mobilizing&&Object.entries(f.ships).some(([kind,count])=>['light','trireme','quadrireme','quinquereme'].includes(kind)&&count>0)).length;
  const after=state.naval.fleets.find(f=>f.id==='senate-adriatic');
  recentFleet.push({month,port:after?.port,zone:after?.zone,ships:after?.ships,supply:after?.supply,order:after?.order?.kind});if(recentFleet.length>16)recentFleet.shift();
  if(policy==='blockade')assert.ok(!(after&&!after.port&&after.supply<20&&!after.order),JSON.stringify({seed,month,problem:'fleet stranded without orders or stores',fleet:after,recentFleet,events:events.slice(-10),ports:state.regions.filter(r=>r.owner==='senate'&&r.port).map(r=>({id:r.id,route:seaRoute(after?.zone,portZone(r.id))}))}));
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
 console.log(JSON.stringify({seed,months,policy,sorties,returns,layups,blockadedMonths,caesarActiveWarshipMonths,battles:events.filter(e=>e.kind==='battle').length,events,snapshots}));
}
