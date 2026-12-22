import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,aiTurn,armySupply,upgradeSave} from '../engine.js';

function peace(){
 const s=newGrandGame('parthia');
 s.month=12;
 s.wars=[];
 s.factions.senate.treasury=600;
 s.armies=s.armies.filter(a=>a.owner!=='senate');
 return s;
}
const units=s=>s.armies.filter(a=>a.owner==='senate');
test('a funded peace levy consumes food, men and local loyalty at a supplied base',()=>{
 const s=peace(),f=s.factions.senate,prior=structuredClone(s);
 aiTurn(s,'senate');
 const [unit]=units(s);
 assert.equal(units(s).length,1);
 assert.equal(unit.men,3000);
 assert.equal(f.manpower,prior.factions.senate.manpower-3000);
 assert.equal(f.food,prior.factions.senate.food-6);
 const site=s.regions.find(r=>r.id===unit.region);
 assert.ok(site.port||site.terrain==='urban');
 assert.equal(site.loyalty,prior.regions.find(r=>r.id===site.id).loyalty-3);
 assert.ok(armySupply(s,unit)>=.8);
 const loaded=upgradeSave(structuredClone(s));
 assert.equal(units(loaded)[0].region,unit.region);
});
for(const [name,change] of Object.entries({
 cash:s=>s.factions.senate.treasury=299,
 food:s=>s.factions.senate.food=59,
 manpower:s=>s.factions.senate.manpower=5999,
 date:s=>s.month=11,
 strength:s=>s.armies.push({id:'field',owner:'senate',region:'roma',men:12000,morale:70}),
 loyalty:s=>s.regions.filter(r=>r.owner==='senate').forEach(r=>r.loyalty=40)
}))test('peace recruitment respects '+name,()=>{
 const s=peace();
 change(s);
 const count=units(s).length;
 aiTurn(s,'senate');
 assert.equal(units(s).length,count);
});

function pocket(){
 const s=peace();
 s.month=5;
 for(const r of s.regions)if(r.owner==='senate'&&!['t011','t012'].includes(r.id))r.owner='caesar';
 for(const id of ['t011','t012'])s.armies.push({id:'levy-'+id,owner:'senate',men:3000,morale:65,region:id});
 return s;
}
test('isolated levy preserves three quarters of released men and release cooldown survives load',()=>{
 let s=pocket();
 const before=s.factions.senate.manpower;
 assert.ok(units(s).every(a=>armySupply(s,a)<.5));
 aiTurn(s,'senate');
 assert.equal(s.factions.senate.manpower,before+1125);
 assert.deepEqual(units(s).map(a=>a.men),[1500,3000]);
 s=upgradeSave(structuredClone(s));
 s.month=6;
 aiTurn(s,'senate');
 assert.deepEqual(units(s).map(a=>a.men),[1500,3000]);
 s.month=8;
 aiTurn(s,'senate');
 assert.deepEqual(units(s).map(a=>a.men),[1500,1500]);
});
test('stocked isolated granary prevents emergency demobilization',()=>{
 const s=pocket(),site=s.regions.find(r=>r.id==='t011');
 site.buildings.push('granary');
 site.grainReserve=10;
 aiTurn(s,'senate');
 assert.deepEqual(units(s).map(a=>a.men),[3000,3000]);
});
