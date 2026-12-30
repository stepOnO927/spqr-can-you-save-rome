import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,tick,upgradeSave,army,region,aiTurn,nationalBudget} from '../engine.js';
import {fleet,reliefSquadron} from '../naval.js';

const reload=s=>upgradeSave(JSON.parse(JSON.stringify(s)));
const ship=s=>fleet(s,'senate-adriatic');
const opening=newGrandGame('parthia');
opening.seed=29;
for(let i=0;i<7;i++)tick(opening);
const levy=opening.armies.find(a=>a.aiCoastalRelief);

test('an ordinary Senate muster crosses the Adriatic and guards Ariminum through reloads',()=>{
 let s=reload(opening);
 assert.equal(levy.region,'t072');
 assert.equal(levy.men,3000);
 assert.equal(levy.aiCoastalRelief.to,'italiaN');
 assert.equal(region(s,'italiaN').loyalty,38);
 assert.equal(ship(s).order.targetPort,levy.region);
 for(const remaining of [2,1]){
  tick(s);s=reload(s);
  const a=army(s,levy.id);
  assert.equal(a.move.remaining,remaining);
  assert.equal(a.move.transportFleetId,ship(s).id);
  assert.equal(ship(s).order.armyId,a.id);
  assert.equal(a.region,levy.region);
  assert.equal(a.aiCoastalRelief,undefined);
 }
 assert.equal(region(s,'cisalpine').owner,'caesar');
 assert.equal(army(s,'xiii').region,'cisalpine');
 assert.equal(army(s,'xiii').move,null);
 tick(s);
 const guard=army(s,levy.id);
 assert.equal(guard.region,'italiaN');
 assert.equal(guard.aiGarrisonRegion,guard.region);
 assert.equal(guard.stance,'hold');
 assert.equal(ship(s).port,guard.region);
 assert.ok(!ship(s).order?.armyId);
});

test('an obsolete relief order cannot turn into a blind assault or sail without lift',()=>{
 for(const change of [
  s=>s.wars=[],
  s=>region(s,'italiaN').owner='caesar',
  s=>s.factions.senate.treasury=0,
  s=>ship(s).sailors=1,
  s=>ship(s).reserve=true,
  s=>army(s,levy.id).aiCoastalRelief.month--,
  s=>s.naval.intel.senate={foe:{owner:'caesar',zone:'adriatic',year:s.year,month:s.month,source:'recon',range:[6,10],confidence:'high'}}
 ]){
  const s=reload(opening);
  Object.assign(ship(s),{order:null,port:levy.region});
  s.month++;
  change(s);
  aiTurn(s,'senate');
  const a=army(s,levy.id);
  assert.equal(a.aiCoastalRelief,undefined);
  assert.ok(!a.move,String(change));
  assert.notEqual(ship(s).order?.armyId,a.id);
 }
});

test('reachable freight, piracy, pending work and fleet readiness take priority',()=>{
 const s=reload(opening),f=ship(s);
 const select=()=>reliefSquadron(s,'senate','t072','italiaN',3000);
 assert.ok(!select(),'already assigned');
 delete army(s,levy.id).aiCoastalRelief;
 f.order={kind:'escort',target:'egypt-papyrus'};
 const voyage=s.naval.voyages.find(v=>v.routeId===f.order.target);
 assert.equal(select()?.id,f.id,'shipment will arrive before the escort');
 voyage.path=['ionian','central'];
 assert.ok(!select());
 f.order={kind:'patrol'};
 s.naval.pirates.push({zone:f.zone,pressure:20});
 assert.ok(!select());
 f.order=null;
 s.naval.queues.push({aiFleetId:f.id});
 assert.ok(!select());
 s.naval.queues.pop();
 f.supply=39;
 assert.ok(!select());
});

test('the last defender weighs the reserve fleet bill before a friendly detour',()=>{
 // Replay the pre-budget order so XIII is large enough to consider leaving.
 const ready=upgradeSave(JSON.parse(gunzipSync(readFileSync(new URL('./fixtures/cisalpine-73e7d0fd.json.gz',import.meta.url)))));
 assert.equal(army(ready,'xiii').reconPending.kind,'reinforce');
 tick(ready);
 assert.equal(army(ready,'xiii').men,6390);
 for(const variant of ['exposed','funded','no reserve']){
  const s=reload(ready);
  if(variant==='funded')s.factions.caesar.treasury+=20;
  if(variant==='no reserve')s.naval.fleets=s.naval.fleets.filter(f=>f.id!=='caesar-adriatic');
  tick(s);
  assert.equal(army(s,'xiii').move?.to,variant==='exposed'?undefined:'t006');
 }
});

test('a port that can no longer be reinforced releases its guard after peace',()=>{
 const s=reload(opening);
 tick(s);tick(s);tick(s);
 const guard=army(s,levy.id);
 assert.equal(guard.aiCoastalGuard,'italiaN');
 s.wars=[];
 aiTurn(s,'senate');
 assert.equal(guard.aiCoastalGuard,undefined);
 assert.equal(guard.aiGarrisonRegion,undefined);
});

test('defeated governments can retire an idle levy only when a quarter of losses exhausts cash',()=>{
 for(const kind of ['deficit','solvent','victor','garrison']){
  const s=newGrandGame('parthia');
  s.civilWarOutcome={year:s.year,month:s.month,kind:'settlement',winner:'senate',loser:'caesar'};
  if(kind==='victor')Object.assign(s.civilWarOutcome,{winner:'caesar',loser:'senate'});
  s.armies=s.armies.filter(a=>a.owner!=='caesar'||a.id==='xiii');
  const a=army(s,'xiii');
  a.men=4650;
  if(kind==='garrison')a.aiGarrisonRegion=a.region;
  s.wars=[];
  s.factions.caesar.treasury=kind==='solvent'?50:4;
  const manpower=s.factions.caesar.manpower;
  aiTurn(s,'caesar');
  assert.equal(a.men,kind==='deficit'?1650:4650,kind);
  assert.equal(s.factions.caesar.manpower-manpower,kind==='deficit'?2250:0,kind);
 }
});

test('a defeated treasury needs a surplus to clear old debt, while zero cash alone is safe',()=>{
 for(const balance of [-21,0]){
  const s=newGrandGame('parthia');
  s.wars=[];
  s.armies=s.armies.filter(a=>a.owner!=='caesar'||a.id==='xiii');
  s.factions.caesar.treasury=balance;
  army(s,'xiii').men=4650;
  s.civilWarOutcome={year:s.year,month:s.month,kind:'military',winner:'senate',loser:'caesar'};
  // Model a surviving revenue base that pays exactly the remaining upkeep.
  const port=region(s,'cisalpine');
  for(let i=0;i<100&&nationalBudget(s,'caesar').projectedNet<0;i++)port.tax+=.1;
  assert.equal(nationalBudget(s,'caesar').projectedNet,0);
  aiTurn(s,'caesar');
  assert.equal(army(s,'xiii').men,balance<0?1650:4650);
  if(balance<0)assert.ok(nationalBudget(s,'caesar').projectedNet>0);
 }
});
