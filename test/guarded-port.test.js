import test from 'node:test';
import assert from 'node:assert/strict';
import {advanceDevelopment,settleGranaryReserves} from '../development.js';
import{newGrandGame,aiTurn,nationalBudget,armySupply,upgradeSave}from'../engine.js';
function frontier(){
 const s=newGrandGame('parthia');
 s.month=5;s.wars=[];
 s.armies=s.armies.filter(a=>a.owner!=='caesar');
 s.naval.fleets=s.naval.fleets.filter(f=>f.owner!=='caesar');
 for(const r of s.regions)if(r.owner==='caesar'&&r.macro==='cisalpine')r.owner='senate';
 for(const r of s.regions.filter(r=>r.owner==='caesar').slice(0,3))r.buildings.push('workshop');
 Object.assign(s.factions.caesar,{treasury:80,food:120,manpower:12000});
 return s;
}

const army=s=>s.armies.filter(a=>a.owner==='caesar');
const port=s=>s.regions.find(r=>r.id==='t040');
const supply=s=>armySupply(s,{owner:'caesar',region:port(s).id});
function build(){
 const s=frontier(),d=s.development.caesar;
 const before={...d.materials};
 assert.equal(supply(s),.68);
 aiTurn(s,'caesar');
 assert.equal(port(s).construction.buildingId,'granary');
 assert.equal(s.factions.caesar.treasury,62);
 assert.equal(d.materials.stone,before.stone-1);
 assert.equal(d.materials.timber,before.timber-2);
 for(let i=0;i<3;i++){s.month++;advanceDevelopment(s)}
 assert.ok(port(s).buildings.includes('granary'));
 assert.equal(supply(s),.68);
 return s;
}

test('national food stocks only support a new guard after construction, transfer and paid muster',()=>{
 let s=build();
 const grain=s.factions.caesar.food;
 assert.equal(settleGranaryReserves(s,'caesar'),2);
 assert.equal(port(s).grainReserve,2);
 assert.equal(s.factions.caesar.food,grain-2);
 s=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.equal(supply(s),1);
 s.month=12;s.factions.caesar.treasury=108;
 const f=s.factions.caesar,loyalty=port(s).loyalty,men=f.manpower,food=f.food;
 aiTurn(s,'caesar');
 assert.deepEqual(army(s).map(a=>[a.region,a.men]),[['t040',3000]]);
 assert.equal(f.manpower,men-3000);
 assert.equal(f.food,food-6);
 assert.ok(f.treasury<=84);
 assert.equal(port(s).loyalty,loyalty-3);
 assert.ok(nationalBudget(s,'caesar').foodNet>=0);
 const loaded=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.equal(armySupply(loaded,army(loaded)[0]),1);
});

test('no priority muster at an empty granary or below the cash requirement',()=>{
 for(const funded of [false,true]){
  const s=build();
  if(!funded)settleGranaryReserves(s,'caesar');
  s.month=12;s.factions.caesar.treasury=funded?108:107;
  aiTurn(s,'caesar');
  assert.equal(army(s).length,0);
 }
});

test('a forward grain store needs technology, a surplus, materials and a vacant theater',()=>{
 for(const change of [
  s=>s.development.caesar.knownMaterial=[],
  s=>s.development.caesar.materials.stone=0,
  s=>s.regions.forEach(r=>r.buildings=[]),
  s=>s.factions.caesar.food=59,
  s=>s.factions.caesar.treasury=65,
  s=>s.regions.forEach(r=>{if(r.owner==='caesar')r.loyalty=40}),
  s=>s.armies.push({id:'guard',region:'gaul',owner:'caesar',men:6000,morale:60})
 ]){
  const s=frontier();change(s);
  aiTurn(s,'caesar');
  assert.ok(!s.regions.some(r=>r.owner==='caesar'&&r.construction?.buildingId==='granary'));
 }
});
