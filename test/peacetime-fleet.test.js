import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,upgradeSave,nationalBudget,tick} from '../engine.js';
import {advanceNaval,reserveFleet,fleetUpkeepDue} from '../naval.js';

const squadron=s=>s.naval.fleets.find(f=>f.id==='caesar-adriatic');
function peace(pressure){
 const s=newGrandGame('parthia');
 s.wars=[];
 s.armies=s.armies.filter(a=>a.owner!=='caesar');
 s.naval.routes=[];
 s.naval.pirates=[{zone:'adriatic',pressure}];
 s.factions.caesar.treasury=180;
 assert.ok(reserveFleet(s,'caesar',squadron(s).id).ok);
 assert.ok(nationalBudget(s,'caesar').projectedNet>3);
 return s;
}

test('peace and surplus alone do not recommission an idle squadron',()=>{
 const s=peace(0);
 for(let i=0;i<3;i++)advanceNaval(s);
 const f=squadron(s);
 assert.ok(f.reserve);
 assert.ok(!f.mobilizing);
 assert.equal(fleetUpkeepDue(f),2);
});

test('piracy warrants a paid refit and patrol after reload',()=>{
 const quiet=peace(0);
 let s=peace(75);
 advanceNaval(quiet);
 advanceNaval(s);
 assert.equal(s.factions.caesar.treasury,quiet.factions.caesar.treasury-6);
 assert.equal(squadron(s).mobilizing,2);
 s=upgradeSave(JSON.parse(JSON.stringify(s)));
 advanceNaval(s);
 assert.equal(squadron(s).mobilizing,1);
 advanceNaval(s);
 const f=squadron(s);
 assert.equal(f.reserve,false);
 assert.equal(f.order?.kind,'patrol');
 assert.equal(fleetUpkeepDue(f),10);
});

test('an isolated army can trigger a real peacetime provisioning voyage',()=>{
 const s=peace(0),f=squadron(s);
 const port=s.regions.find(r=>r.id==='t003');
 assert.equal(port.owner,'caesar');
 port.food=.2;
 s.armies.push({...s.armies[0],id:'short',owner:'caesar',region:port.id,men:1500,operationalSupply:.3});
 f.ships.transport=2;
 for(let i=0;i<3;i++)advanceNaval(s);
 assert.equal(f.order?.kind,'supply');
 assert.equal(f.order.targetPort,port.id);
 assert.equal(f.order.cargo,6);
});

test('a second squadron waits while a peacetime refit is underway',()=>{
 const s=peace(75),f=squadron(s);
 s.naval.fleets.push({...structuredClone(f),id:'second-squadron',mobilizing:2,ships:{light:1}});
 assert.ok(nationalBudget(s,'caesar').projectedNet>3);
 advanceNaval(s);
 assert.ok(!f.mobilizing);
 assert.equal(s.naval.fleets.find(x=>x.id==='second-squadron').mobilizing,1);
});

function returningPatrol(){
 const s=peace(75);
 s.factions.caesar.treasury=240;
 for(let i=0;i<3;i++)tick(s);
 assert.equal(squadron(s).order?.kind,'patrol');
 s.naval.pirates[0].pressure=0;
 tick(s);
 assert.equal(squadron(s).order?.kind,'return');
 assert.equal(squadron(s).reserve,false);
 tick(s);
 assert.equal(squadron(s).port,'cisalpine');
 assert.equal(squadron(s).aiHarborWatch.count,1);
 tick(s);
 assert.equal(squadron(s).aiHarborWatch.count,2);
 return upgradeSave(JSON.parse(JSON.stringify(s)));
}

test('peaceful patrol sails home before three quiet harbor reviews and reserve across reload',()=>{
 const s=returningPatrol();
 assert.equal(fleetUpkeepDue(squadron(s)),10);
 tick(s);
 assert.ok(squadron(s).reserve);
 assert.equal(squadron(s).aiHarborWatch,undefined);
 assert.equal(fleetUpkeepDue(squadron(s)),2);
});

test('renewed piracy breaks a harbor watch immediately',()=>{
 const s=returningPatrol();
 s.naval.pirates[0].pressure=40;
 tick(s);
 assert.equal(squadron(s).order?.kind,'patrol');
 assert.equal(squadron(s).reserve,false);
 assert.equal(squadron(s).aiHarborWatch,undefined);
});

test('a declaration of war breaks the quiet harbor sequence',()=>{
 const s=returningPatrol();
 s.wars=[['caesar','senate']];
 advanceNaval(s);
 assert.equal(squadron(s).reserve,false);
 assert.equal(squadron(s).aiHarborWatch,undefined);
});

test('same-month review cannot count twice and a skipped review resets the watch',()=>{
 const s=returningPatrol();
 advanceNaval(s);
 assert.equal(squadron(s).aiHarborWatch.count,2);
 s.month+=2;
 advanceNaval(s);
 assert.equal(squadron(s).aiHarborWatch.count,1);
});

test('a quiet harbor review crosses from December 1 BC to January AD 1',()=>{
 const s=returningPatrol(),f=squadron(s);
 Object.assign(f.aiHarborWatch,{year:-1,month:12});
 s.year=1;s.month=1;
 advanceNaval(s);
 assert.ok(f.reserve);
});

function wartimeReserve(enemy,cash){
 const s=peace(0),f=squadron(s);
 s.wars=[['caesar',enemy]];
 s.naval.fleets=[f];
 f.ships={trireme:1,light:2};
 s.factions.caesar.treasury=cash;
 assert.ok(nationalBudget(s,'caesar').projectedNet+fleetUpkeepDue(f)-fleetUpkeepDue({...f,reserve:false})>=0);
 return s;
}

test('a solvent war against a distant land power does not itself justify a refit',()=>{
 const s=wartimeReserve('parthia',180);
 for(let i=0;i<3;i++){
  advanceNaval(s);
  assert.ok(squadron(s).reserve);
  assert.ok(!squadron(s).mobilizing);
 }
});

test('a local hostile coast warrants a solvent light search below the general patrol threshold',()=>{
 let s=wartimeReserve('senate',74);
 const f=squadron(s),upkeep=fleetUpkeepDue(f);
 advanceNaval(s);
 assert.equal(f.mobilizing,2);
 assert.equal(s.factions.caesar.treasury,74-upkeep-6);
 s=upgradeSave(JSON.parse(JSON.stringify(s)));
 advanceNaval(s);
 assert.equal(squadron(s).mobilizing,1);
 advanceNaval(s);
 assert.equal(squadron(s).reserve,false);
 assert.equal(squadron(s).order?.kind,'recon');
});

test('optional coastal refits protect the staging reserve and require a crew and active upkeep',()=>{
 for(const change of [
  s=>s.factions.caesar.treasury=41, // Below 41 after paying reserve upkeep.
  s=>squadron(s).sailors=1,
  s=>squadron(s).ships={trireme:2,light:2,transport:2}
 ]){
  const s=wartimeReserve('senate',74);
  change(s);
  advanceNaval(s);
  assert.ok(!squadron(s).mobilizing);
 }
});

test('a truce during a paid refit cancels the purpose of the sortie after reload',()=>{
 let s=wartimeReserve('senate',74);
 advanceNaval(s);
 assert.equal(squadron(s).mobilizing,2);
 s.wars=[];
 s=upgradeSave(JSON.parse(JSON.stringify(s)));
 advanceNaval(s);
 advanceNaval(s);
 assert.equal(squadron(s).reserve,false);
 assert.ok(!squadron(s).order);
 assert.equal(squadron(s).port,'cisalpine');
});
