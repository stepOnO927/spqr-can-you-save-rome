import test from 'node:test';
import assert from 'node:assert/strict';
import {requisition} from '../front.js';

function setup(){
 const grain={stock:6,consumption:2.5,consumed:1};
 const r={id:'gaul',owner:'caesar',loyalty:60};
 const s={player:"caesar",year:-49,month:3,difficulty:'expert',front:{},wars:[['caesar','senate']],
  armies:[],regions:[r],markets:{regions:{gaul:{goods:{grain}}}},factions:{caesar:{food:-9}}};
 return {s,r,grain};
}
test('paid lots and civilian demand are reserved, a levy survives reload only once',()=>{
 const {s,r,grain}=setup(),before=structuredClone(s);
 const quote=requisition(s,'caesar',-9,'gaul');
 assert.deepEqual(quote,{where:'gaul',food:8,loyalty:4});
 assert.deepEqual(s,before);
 grain.stock--;grain.consumed++;
 assert.deepEqual(requisition(s,'caesar',-9,null,true),quote);
 assert.deepEqual([grain.stock,grain.consumed,r.loyalty,s.factions.caesar.food],[3,4,56,-1]);
 grain.stock+=10;
 assert.equal(requisition(JSON.parse(JSON.stringify(s)),'caesar',-1),null);
 s.month++;s.difficulty='hard';
 assert.equal(requisition(s,'caesar',-1).food,4);
});
test('no levy without shortage, secure territory and surplus during a high difficulty civil war',()=>{
 for(const change of [s=>s.difficulty='standard',s=>s.wars=[],s=>s.regions[0].owner='senate',
  s=>s.regions[0].loyalty=44,s=>s.armies.push({siege:{region:'gaul'}}),
  s=>s.markets.regions.gaul.goods.grain.stock=3]){
  const {s}=setup();change(s);
  assert.equal(requisition(s,'caesar',-4,null,true),null);
 }
 const {s}=setup();
 assert.equal(requisition(s,'caesar',0),null);
 assert.equal(requisition(s,'caesar',-100).food,12);
});

import {newGame,forecastEconomy,projectTaxPath} from '../engine.js?v=world-main-merge-1';
import {ledger} from '../front.js';
test('the monthly estimate debits neither the paid lot nor the subsequent levy twice',()=>{
 const s=newGame('caesar');ledger(s);s.difficulty='expert';
 const f=s.factions.caesar;
 f.food=-35;f.treasury=100;
 const a=s.armies.find(a=>a.owner==='caesar');
 a.move=null;a.siege=null;
 const r=s.regions.find(r=>r.id===a.region);
 r.owner='caesar';r.loyalty=80;
 const grain=s.markets.regions[r.id].goods.grain;
 Object.assign(grain,{price:3,stock:10,consumption:2});
 for(const unit of s.armies)if(unit.owner==='caesar')unit.provisions=0;
 const snapshot=JSON.stringify([grain,f,r.loyalty]);
 const quote=forecastEconomy(s);
 const [actual]=projectTaxPath(s,'caesar',f.tax,1);
 assert.equal(actual.food,quote.food);
 assert.equal(actual.treasury,quote.treasury);
 assert.equal(JSON.stringify([grain,f,r.loyalty]),snapshot);
});

import {civilWork,furlough} from '../front.js';
import {tick,upgradeSave} from '../engine.js?v=world-main-merge-1';

test('civil work spends reservists once, protects the cadre, and cannot use besieged land',()=>{
 const s=newGame();ledger(s);s.difficulty='expert';
 const id=s.player,f=s.factions[id],net={treasury:-3,food:-2};
 Object.assign(f,{treasury:2,food:3,manpower:1200+180*12});
 const before=structuredClone(f),q=civilWork(s,id,net);
 assert.deepEqual(f,before);assert.ok(q.food&&q.treasury);
 assert.deepEqual(civilWork(s,id,net,true),q);
 assert.equal(f.manpower,1200);assert.equal(f.food,3+q.food);
 assert.equal(f.treasury,2+q.treasury);assert.equal(q.manpower,(q.food+q.treasury)*180);
 f.manpower=10000;
 const restored=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.equal(civilWork(restored,id,net,true),null);
 s.month++;s.difficulty='standard';assert.equal(civilWork(s,id,net),null);
 s.difficulty='hard';
 for(const r of s.regions.filter(r=>r.owner===id))s.armies.push({siege:{region:r.id}});
 assert.equal(civilWork(s,id,net),null);
});
test('furlough conserves men, respects operations and does not cycle monthly',()=>{
 const s=newGame();ledger(s);s.difficulty='hard';
 const f=s.factions.caesar,net={food:-8,treasury:-3};
 f.food=2;
 const total=()=>f.manpower+s.armies.filter(a=>a.owner==='caesar').reduce((n,a)=>n+a.men,0);
 const before=total();
 assert.equal(furlough(s,'caesar',net,()=>true,true),null);
 const q=furlough(s,'caesar',net);
 const served=furlough(s,'caesar',net,undefined,true);
 assert.equal(q.count,served.count);assert.ok(served.army.men>=3000);assert.equal(total(),before);
 s.month+=2;assert.equal(furlough(s,'caesar',net),null);
 s.month++;assert.ok(furlough(s,'caesar',net));
 s.wars=[];assert.equal(furlough(s,'caesar',net),null);
});
test('expert campaign 38 can meet payroll during the first year of truce',()=>{
 const s=newGame('caesar');s.seed=4904901+19*113;s.difficulty='expert';
 for(let t=1;t<=72&&!s.defeat&&!s.victory&&!s.peacefulVictory;t++){
  tick(s,{autoplayPlayer:true});
  for(const id of ['caesar','senate']){
   const f=s.factions[id];
   assert.ok(f.treasury>=0&&f.food>=0,id+' month '+t);
  }
 }
});

import {fieldPayroll} from '../front.js';
test('emergency field pay preserves the march reserve and cannot refinance old debt',()=>{
 const {s}=setup();
 s.armies.push({owner:'caesar',men:6600});
 assert.equal(fieldPayroll(s,'caesar',-20,100,0),6);
 assert.equal(fieldPayroll(s,'caesar',-20,100,-18),2);
 assert.equal(fieldPayroll(s,'caesar',-20,12,0),2);
 assert.equal(fieldPayroll(s,'caesar',-20,8,0),0);
 s.regions.push({owner:'caesar'});
 assert.equal(fieldPayroll(s,'caesar',-20,100,0),0);
});
test('the last province pays for substituted wages in both the forecast and the ledger',()=>{
 const s=newGame('caesar');ledger(s);s.difficulty='expert';
 const f=s.factions.caesar;
 Object.assign(f,{food:200,treasury:0});
 for(const r of s.regions.filter(r=>r.owner==='caesar').slice(1))r.owner='senate';
 const quote=forecastEconomy(s);
 const [actual]=projectTaxPath(s,'caesar',f.tax,1);
 assert.equal(actual.food,quote.food);
 assert.equal(actual.treasury,quote.treasury);
 f.treasury=200;
 const funded=forecastEconomy(s);
 assert.ok(quote.treasury>funded.treasury);
 assert.equal(funded.food-quote.food,3*(quote.treasury-funded.treasury));
});
test('peace work parties only respond to a shrinking critical food reserve',()=>{
 const s=newGame('caesar');ledger(s);s.difficulty='hard';s.wars=[];
 const f=s.factions.caesar;Object.assign(f,{food:5,manpower:6000});
 assert.equal(civilWork(s,'caesar',{food:0,treasury:-2}),null);
 assert.ok(civilWork(s,'caesar',{food:-2,treasury:0}).food);
 f.food=6;
 assert.equal(civilWork(s,'caesar',{food:-2,treasury:0}),null);
});
