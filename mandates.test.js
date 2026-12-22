import test from 'node:test';
import assert from 'node:assert/strict';
import {createCouncil,advanceCouncil,accept,choices,history,risk} from './mandates.js';
function fixture(){
 const s={player:'caesar',year:-49,month:1,regions:[{id:'roma',owner:'senate'},{id:'base',owner:'caesar'}],
  armies:[{id:'xiii',owner:'caesar',region:'base',men:3000,morale:55}],
  wars:[['caesar','senate']],factions:{caesar:{food:50,treasury:30,manpower:2000,legitimacy:50,stability:57}}};
 s.fieldCouncil=createCouncil(s);
 return s;
}
const roads=()=>[{to:'roma'}];
function step(s,n=1){
 for(let i=0;i<n;i++){
  s.month++;if(s.month>12){s.month=1;s.year++}
  advanceCouncil(s,s.regions[0].owner===s.player);
 }
}
test('Rome decree requires control and cannot be farmed',()=>{
 const s=fixture();
 assert.ok(!accept(s,'bread',roads));
 s.regions[0].owner=s.player;advanceCouncil(s,false);
 assert.ok(accept(s,'bread',roads));
 assert.equal(s.factions.caesar.food,42);
 s.regions[0].owner='senate';advanceCouncil(s,true);
 s.regions[0].owner=s.player;advanceCouncil(s,false);
 assert.ok(!accept(s,'levy',roads));
});
test('reserve is debited once, survives serialization and joins after three months',()=>{
 let s=fixture();step(s,6);
 assert.ok(accept(s,'drill',roads));assert.ok(!accept(s,'hold',roads));
 assert.equal(s.factions.caesar.manpower,1100);
 step(s,2);s=JSON.parse(JSON.stringify(s));assert.equal(s.armies[0].men,3000);
 step(s,1);assert.equal(s.armies[0].men,3900);assert.equal(s.armies[0].morale,73);
 step(s,2);assert.ok(!choices(s,roads).some(o=>o.kind==='drill'));
 assert.deepEqual(history(s).operations,[1,1]);
});
test('taking the unit away refunds men but not costs',()=>{
 const s=fixture();step(s,6);accept(s,'drill',roads);s.armies[0].move={to:'roma'};step(s,2);
 assert.equal(s.factions.caesar.manpower,2000);assert.equal(s.factions.caesar.treasury,21);
 assert.equal(s.factions.caesar.legitimacy,48);
});
test('advancing a year through peace cancels the contract without repeated rewards',()=>{
 const s=fixture();step(s,6);accept(s,'drill',roads);s.wars=[];step(s,12);
 assert.equal(s.factions.caesar.manpower,2000);assert.equal(s.factions.caesar.legitimacy,50);
 assert.equal(choices(s,roads).length,0);
});
test('forecast uses no hidden enemy force, reflects doctrine and food',()=>{
 const s=fixture(),forecast=t=>risk(s,[s.armies[0]],{men:3000,food:0,months:1,first:1},{terrain:'urban',id:'roma'},t,null,false,null,[],true);
 const charge=forecast('charge');s.armies.push({owner:'senate',men:90000,region:'roma'});
 assert.equal(charge,forecast('charge'));assert.notEqual(charge,forecast('cover'));
 s.factions.caesar.food=0;assert.match(forecast('cover'),/缺粮/);
});
test('road objective needs both garrisons, including across the year boundary',()=>{
 const s=fixture();s.regions[1].id='italiaN';s.armies[0].region='italiaN';step(s,6);
 assert.ok(accept(s,'link',roads));
 s.regions[0].owner='caesar';step(s,5);assert.equal(s.fieldCouncil.wins,0);
 s.armies.push({id:'new',owner:'caesar',men:800,region:'roma'});step(s);
 assert.equal(s.fieldCouncil.wins,1);assert.equal(s.factions.caesar.food,61);
});
test('two completed orders rotate out and early decrees survive the recent log',()=>{
 const s=fixture();s.regions[0].owner=s.player;
 advanceCouncil(s,false);accept(s,'bread',roads);
 step(s,6);accept(s,'drill',roads);step(s,5);accept(s,'hold',roads);step(s,6);
 const menu=choices(s,roads);
 assert.ok(menu.every(o=>!['drill','hold'].includes(o.kind)));
 assert.ok(menu.some(o=>o.kind==='granary'));
 step(s,1);
 for(let i=0;i<100;i++){
  if(choices(s,roads).length)accept(s,'strike',roads);
  step(s);
 }
 assert.ok(history(s).log.some(e=>e.kind==='capture'));
 assert.ok(history(s).log.some(e=>e.kind==='bread'));
});
