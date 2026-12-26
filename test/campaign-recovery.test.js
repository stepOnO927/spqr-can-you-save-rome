import {ledger} from '../front.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,forecastEconomy,releaseSurplusRations,upgradeSave} from '../engine.js?v=world-main-merge-1';

test('a relief transfer reserves a march and debits the same surplus exactly once',()=>{
 const s=newGame('caesar'),a=s.armies.find(a=>a.owner==='caesar');
 ledger(s);s.armies=[a];
 Object.assign(a,{men:4000,provisions:12,move:null,siege:null,reorg:null});
 s.regions.find(r=>r.id===a.region).owner=a.owner;
 s.factions.caesar.food=-20;
 assert.equal(releaseSurplusRations(s,a.owner,-20),9);
 assert.equal(a.provisions,12);
 const quote=forecastEconomy(s,a.owner);
 assert.deepEqual(forecastEconomy(s,a.owner),quote);
 assert.equal(a.provisions,12);
 assert.equal(releaseSurplusRations(s,a.owner,-4,true),4);
 assert.equal(a.provisions,8);
 assert.equal(releaseSurplusRations(s,a.owner,-20,true),5);
 assert.equal(a.provisions,3);
 assert.equal(releaseSurplusRations(s,a.owner,-20,true),0);
 assert.equal(upgradeSave(JSON.parse(JSON.stringify(s))).armies.find(b=>b.id===a.id).provisions,3);
});
test('a mobile, undersupplied or besieged army cannot release rations',()=>{
 const s=newGame('caesar'),a=s.armies.find(a=>a.owner==='caesar');
 ledger(s);s.armies=[a];s.regions.find(r=>r.id===a.region).owner=a.owner;
 Object.assign(a,{men:4000,provisions:12,move:{to:'roma'}});
 assert.equal(releaseSurplusRations(s,a.owner,-4,true),0);
 a.move=null;s.armies.push({owner:'senate',men:1,siege:{region:a.region}});
 assert.equal(releaseSurplusRations(s,a.owner,-4,true),0);
 assert.equal(a.provisions,12);
});

import {accounts,discharge} from '../front.js';
import {action,advancePaths,metrics} from '../paths.js';
test('civilian relief pays from physical grain and respects local cooldown after restore',()=>{
 const s=newGame('senate'),f=s.factions.senate,r=s.regions.find(r=>r.owner==='senate');
 f.food=20;r.loyalty=12;r.population.satisfaction=22;
 const cash=f.treasury;
 assert.equal(action(s,'caesar','annona',null,r.id),'region');
 assert.equal(action(s,'senate','annona',null,r.id),'ok');
 assert.deepEqual([f.food,f.treasury,r.loyalty,r.population.satisfaction],[8,cash,20,27]);
 const saved=upgradeSave(JSON.parse(JSON.stringify(s)));
 saved.factions.senate.food=12;
 assert.equal(action(saved,'senate','annona',null,r.id),'busy');
 saved.month+=3;
 saved.armies.push({owner:'caesar',men:10,siege:{region:r.id}});
 assert.equal(action(saved,'senate','annona',null,r.id),'region');
 saved.armies.pop();
 saved.factions.senate.food=11;
 assert.equal(action(saved,'senate','annona',null,r.id),'cost');
 saved.factions.senate.food=12;
 assert.equal(action(saved,'senate','annona',null,r.id),'ok');
 assert.equal(saved.factions.senate.food,0);
});
test('post-war pay uses real stocks, never credits cash or consumes safety stock',()=>{
 const s=newGame('senate');ledger(s);s.wars=[];
 const f=s.factions.senate,rs=s.regions.filter(r=>r.owner==='senate');
 s.front.inKind={senate:true};s.armies=[{owner:'senate',men:11000,region:rs[0].id}];
 f.treasury=34;f.food=48;
 assert.deepEqual(accounts(s,'senate',rs),{pay:-2,food:-6,inKind:2});
 assert.equal(f.food,48);
 f.food=39;assert.equal(accounts(s,'senate',rs).inKind,0);
 f.food=200;assert.equal(accounts(s,'senate',rs).inKind,5);
 f.treasury=35;assert.deepEqual(accounts(s,'senate',rs),{food:0,pay:0});
 s.wars=[['senate','egypt']];assert.equal(discharge(s,'senate'),undefined);
});
test('late relief spends stock only for automated courts and leaves a reserve',()=>{
 for(const auto of [false,true]){
  const s=newGame('senate'),f=s.factions.senate;
  s.wars=[];s.paths.start-=96;
  for(const r of s.regions.filter(r=>r.owner==='senate'))r.loyalty=0;
  f.food=84;f.treasury=-10;
  advancePaths(s,auto);
  assert.equal(f.food,auto?72:84);
  assert.equal(s.regions.filter(r=>r.owner==='senate'&&r.lastAnnona!=null).length,auto?1:0);
  assert.equal(s.paths.wins.length,0);
  assert.equal(metrics(s,'senate')[2].duration,6);
 }
});

import {stageCaravan} from '../engine.js?v=world-main-merge-1';
test('western dominion stages a paid eight-month passage and respects reservations and peace',()=>{
 const s=newGame('han'),id='senate',n=s.paths.nations[id];
 const a=s.armies.find(x=>x.owner===id);
 Object.assign(a,{region:'media',move:null,order:null,siege:null,men:6000,morale:70});
 s.regions.find(r=>r.id==='media').owner=id;
 s.paths.start-=84;n.goal=2;n.progress[2]=77;
 const f=s.factions[id];Object.assign(f,{food:80,treasury:80,legitimacy:80,stability:80});
 s.wars=[[id,'shanshan']];
 assert.equal(stageCaravan(s,id,[a],new Set(['shanshanOasis'])),false);
 s.simPeace=true;assert.equal(stageCaravan(s,id,[a],new Set()),false);s.simPeace=false;
 assert.equal(stageCaravan(s,id,[a],new Set()),true);
 assert.deepEqual([a.region,a.move.to,a.move.remaining,f.food,f.treasury],['media','shanshanOasis',8,60,62]);
 assert.equal(stageCaravan(s,id,[a],new Set()),false);
 const restored=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.equal(restored.armies.find(x=>x.id===a.id).move.remaining,8);
});
