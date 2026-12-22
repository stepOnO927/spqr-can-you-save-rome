import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,upgradeSave,nationalBudget} from '../engine.js';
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
