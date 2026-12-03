// Exercise a real multi-zone troop voyage from Ostia toward North Africa.
// The controlled enemy patrol is a stress fixture, not the historical opening.
import assert from 'node:assert/strict';
import {newGrandGame,moveArmy,previewMarch,tick,upgradeSave} from '../engine.js';
import {orderFleet,portZone,seaRoute} from '../naval.js';

const seeds=Number(process.argv.find(arg=>arg.startsWith('--seeds='))?.slice(8)??6);
const intercept=process.argv.includes('--intercept');
const interceptZone=process.argv.find(arg=>arg.startsWith('--intercept-zone='))?.slice(17)||'sicilian';
const loseReturnPort=process.argv.includes('--lose-return-port');
const waitForPort=process.argv.includes('--wait-for-port');
assert.ok(Number.isInteger(seeds)&&seeds>=1&&seeds<=24);
assert.ok(['sicilian','african'].includes(interceptZone));
assert.ok(!loseReturnPort||intercept,'a lost return port requires an interrupted voyage');
assert.ok(!waitForPort||intercept&&interceptZone==='african'&&!loseReturnPort,'offshore waiting requires a distant interception');
const results=[];
for(let sample=1;sample<=seeds;sample++){
 let state=newGrandGame('senate');
 state.seed=(Math.imul(sample,2654435761)>>>0)||1;
 const unit=state.armies.find(a=>a.id==='italy'),convoy=state.naval.fleets.find(f=>f.id==='senate-adriatic');
 const enemy=state.naval.fleets.find(f=>f.id==='caesar-adriatic');
 unit.region='t016';unit.men=5200;
 convoy.port='t016';convoy.zone=portZone('t016');
 state.regions.find(r=>r.id==='africa').owner='caesar';
 state.factions.senate.treasury=250;state.factions.caesar.treasury=250;
 state.naval.pirates=[];
 if(intercept){
  enemy.port=null;enemy.zone=interceptZone;enemy.ships={quinquereme:4,trireme:2};enemy.sailors=1600;enemy.hull=100;enemy.supply=100;enemy.morale=80;
  assert.equal(orderFleet(state,'caesar',enemy.id,'intercept',interceptZone).ok,true);
 }else state.naval.fleets=state.naval.fleets.filter(f=>f.id!==enemy.id);
 const zones=seaRoute(convoy.zone,portZone('africa'));
 assert.deepEqual(zones,['sicilian','african']);
 assert.equal(previewMarch(state,unit.id,'africa').ok,true);
 assert.equal(moveArmy(state,unit.id,'africa').ok,true);
 assert.deepEqual(convoy.order.path,zones);
 const timeline=[],reports=new Set(),encounters=[];
 for(let turn=0;turn<12;turn++){
  tick(state);
  const army=state.armies.find(a=>a.id===unit.id),ship=state.naval.fleets.find(f=>f.id===convoy.id);
  assert.ok(army,`boarded army disappeared at turn ${turn+1}: ${JSON.stringify({civil:state.civilWarOutcome,campaign:state.campaignOutcome,ship,otherArmies:state.armies.filter(a=>a.owner==='senate')})}`);
  if(loseReturnPort&&turn===1)state.regions.find(r=>r.id==='t016').owner='caesar';
  if(waitForPort&&turn===1)for(const harbor of state.regions.filter(r=>r.owner==='senate'&&r.port))harbor.owner='caesar';
  if(waitForPort&&turn===2)state.regions.find(r=>r.id==='t029').owner='senate';
  for(const report of state.naval.reports.filter(r=>r.kind==='battle'&&!reports.has(r.id))){reports.add(report.id);if(report.participants?.includes(convoy.id))encounters.push({turn:turn+1,id:report.id,zone:report.zone,winner:report.winner,disruption:report.transportDisruptions?.[convoy.id]||null})}
  timeline.push({turn:turn+1,armyRegion:army.region,armyRegionOwner:state.regions.find(r=>r.id===army.region)?.owner,targetOwner:state.regions.find(r=>r.id==='africa')?.owner,move:army.move&&{to:army.move.to,sea:army.move.sea,ready:army.move.transportReady,returning:army.move.returning},men:army.men,nationalFood:state.factions.senate.food,operationalSupply:army.operationalSupply,fleetZone:ship?.zone,fleetPort:ship?.port,fleetOrder:ship?.order?.kind,fleetPath:ship?.order?.path,supply:ship?.supply});
  if(waitForPort&&turn>1&&army.move?.sea&&timeline[turn-1].move?.sea&&state.factions.senate.food>=0&&!encounters.some(item=>item.turn===turn+1))assert.equal(army.men,timeline[turn-1].men,'offshore soldiers must not suffer land-route attrition without a battle or food shortage');
  if(army.move?.sea&&!army.move.transportReady){assert.equal(ship?.owner,army.owner);assert.equal(ship.order?.armyId,army.id)}
  if(ship?.port)assert.equal(state.regions.find(r=>r.id===ship.port)?.owner,ship.owner,'a convoy must dock only at its own port');
  if([0,1,2,4].includes(turn)){
   const snapshot=()=>({army:state.armies.find(a=>a.id===unit.id)?.move,fleet:state.naval.fleets.find(f=>f.id===convoy.id)?.order,reports:state.naval.reports.map(r=>r.id)});
   const before=structuredClone(snapshot());state=upgradeSave(JSON.parse(JSON.stringify(state)));
   assert.deepEqual(snapshot(),before,'mid-voyage save reload must retain assignment and reports');
  }
 }
 for(const encounter of encounters){
  const interruption=encounter.disruption;
  if(!interruption?.returning)continue;
  const hit=timeline[encounter.turn-1];
  assert.equal(hit.move?.returning,true,'defeated troops must remain embarked during the return');
  assert.equal(hit.fleetOrder,'return');
  const later=timeline.slice(encounter.turn).find(item=>!item.move&&item.fleetPort);
  assert.ok(later,'the intercepted convoy must take its survivors to a safe port');
  assert.equal(later.armyRegion,later.fleetPort);
  assert.equal(later.armyRegionOwner,'senate','the army must disembark in a friendly region');
  if(waitForPort)assert.equal(later.fleetPort,'t029','the delayed convoy must use the restored Sicilian harbor');
  else if(loseReturnPort)assert.notEqual(later.fleetPort,'t016','the lost harbor must not receive the convoy');
  else assert.equal(later.fleetPort,'t016');
  if(interceptZone==='african'&&!loseReturnPort)assert.ok(later.turn>encounter.turn+1,'a distant-zone return must spend time crossing sea zones');
 }
 if(!intercept){
  assert.deepEqual(encounters,[],'the isolated convoy should meet no opposing war fleet');
  assert.ok(timeline.some(item=>item.armyRegion==='africa'&&!item.move&&item.fleetPort==='africa'&&item.targetOwner==='senate'),'the army and convoy must land together after taking the target');
 }
 results.push({sample,intercept,interceptZone,loseReturnPort,waitForPort,encounters,timeline,finalRegion:state.armies.find(a=>a.id===unit.id)?.region});
}
if(intercept)assert.ok(results.some(result=>result.encounters.some(encounter=>encounter.disruption?.returning)),'the hostile squadron must interrupt at least one voyage');
console.log(JSON.stringify(results,null,2));
