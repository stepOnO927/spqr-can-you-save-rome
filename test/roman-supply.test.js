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

import {emergencyTax} from '../front.js';
test('emergency revenue stops at the reserve floor and cannot be renewed immediately',()=>{
 const {s}=setup(),f=s.factions.caesar;
 const tax=(s,id,level)=>{s.factions[id].tax=level;return true};
 Object.assign(f,{tax:'normal',food:20,treasury:9});
 s.regions[0].loyalty=75;
 emergencyTax(s,'caesar',tax);
 assert.equal(f.tax,'high');
 s.month++;f.food=7;
 emergencyTax(s,'caesar',tax);
 assert.equal(f.tax,'normal');
 s.month++;f.food=50;
 emergencyTax(s,'caesar',tax);
 assert.equal(f.tax,'normal');
});
