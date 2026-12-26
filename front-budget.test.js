import {ledger} from './front.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {tick,advanceRomanDefeat,advanceRomanVictory,recruit,forecastEconomy,levyForecast,newGame,previewMarch,previewRoute,moveArmy} from './engine.js?v=world-main-merge-1';

test('a deficit does not charge a nonexistent road toll',()=>{
 const s=newGame('caesar');s.factions.caesar.treasury=-45;
 assert.equal(previewMarch(s,'xiii','narbo').ok,true);
 assert.equal(previewRoute(s,'xiii',['narbo']).ok,true);
 assert.equal(moveArmy(s,'xiii','narbo').ok,true);
 assert.equal(s.factions.caesar.treasury,-45);
});
test('shipping must still be paid for in a deficit',()=>{
 const s=newGame('senate');s.factions.senate.treasury=-5;
 s.armies.find(a=>a.id==='pompey').region='italiaS';
 assert.equal(previewMarch(s,'pompey','epirus').reason,'transport');
});
test('Levy preview does not recruit or advance the RNG and matches home upkeep',()=>{
 const s=newGame('caesar'),id='cisalpine';
 const before=JSON.stringify(s),q=levyForecast(s,id);
 assert.equal(JSON.stringify(s),before);
 assert.ok(recruit(s,id));
 ledger(s);
 const delta=forecastEconomy(s),f=s.factions.caesar;
 assert.deepEqual(q,{gold:f.treasury+delta.treasury,food:f.food+delta.food});
 f.treasury=23;
 assert.equal(levyForecast(s,id).reason,'gold');
});

test('A resisting city outlasts the siege, then the courier starts on the capture date',()=>{
 for(const player of ['caesar','senate']){
  const s=newGame(player);ledger(s);
  const army=s.armies.find(a=>a.id==='xiii');
  s.armies=[army];army.siege={region:'roma',remaining:6};
  const advance=player==='caesar'?advanceRomanVictory:advanceRomanDefeat;
  for(let i=0;i<6;i++){advance(s);assert.ok(!s.victory&&!s.defeat);army.siege.remaining--}
  delete army.siege;s.regions.find(x=>x.id==='roma').owner='caesar';advance(s);
  assert.equal((s.world.romanVictoryNotice||s.world.romanDefeatNotice).remaining,3);
 }
});

test('Starting a new siege with other provinces held cannot cancel a dispatched courier on either side',()=>{
 for(const player of ['caesar','senate']){
  const s=newGame(player);ledger(s);
  const army=s.armies.find(a=>a.id==='xiii');
  s.armies=[army];
  const advance=player==='caesar'?advanceRomanVictory:advanceRomanDefeat;
  advance(s);
  army.siege={region:'roma',remaining:6};
  for(let i=0;i<2;i++){advance(s);assert.ok(!s.victory&&!s.defeat)}
  advance(s);
  assert.equal(s.victor,'caesar');
  assert.ok(player==='caesar'?s.victory:s.defeat);
 }
});

test('An indebted AI can check joint commitments before demobilizing after peace',()=>{
 for(const index of [42,64]){
  const s=newGame('caesar');s.seed=4904901+Math.floor(index/2)*113;s.difficulty='standard';
  for(const a of s.armies.filter(a=>a.owner===s.player)){a.men=Math.floor(a.men*.32);a.morale=40}
  for(let month=0;month<90&&!s.defeat&&!s.victory&&!s.peacefulVictory;month++)tick(s,{autoplayPlayer:true});
  assert.ok(s.armies.every(a=>Number.isFinite(a.men)&&a.men>=0));
 }
});

import {readFormation} from './engine.js?v=world-main-merge-1';
import {breakout,bestConsignment} from './front.js';

test('repeat tactics are recognized on either AI seat without automating a human defence',()=>{
 const b={attacker:{owner:'senate'},defender:{owner:'caesar'},year:-49,month:1,tactic:'charge'};
 for(const player of ['caesar','senate']){
  const s={player,difficulty:'expert',year:-49,month:2,battles:[b,b]};
  assert.equal(readFormation(s,'senate','caesar',true),'charge');
  assert.equal(readFormation(s,'senate','caesar'),player==='caesar'?null:'charge');
  s.battles.pop();
  assert.equal(readFormation(s,'senate','caesar',true),null);
 }
});
function checkWaves(breakout){
 const s={front:{},player:'caesar',wars:[['caesar','senate']],regions:[{id:'narbo',owner:'caesar'}],factions:{caesar:{food:45}},armies:['slow','fast'].map(id=>({id,owner:'caesar',men:3400,morale:80,region:'narbo'}))};
 const run=()=>{const orders=[];breakout(s,'caesar',(_,id,kind)=>{orders.push(id+':'+kind);return {ok:true}},()=>false,()=>({owner:'senate',estimate:4200}),(id,to,opts)=>({ok:true,hostile:true,months:id==='slow'&&!opts?3:2}));return orders.join(',')};
 if(run()!=='slow:forced,fast:attack')throw Error('no coordinated departure');
 s.armies[0].fatigue=50;
 if(run())throw Error('forced exhausted army');
 s.armies[0].fatigue=0;s.factions.caesar.food=5;
 if(run())throw Error('sent hungry formation');
}
test('a rested slower legion catches up without forcing the faster one',()=>checkWaves(breakout));
function checkMarket(sell){
 const s={year:-49,month:1,factions:{caesar:{food:50,treasury:1}},regions:[],markets:{regions:{}},armies:[{siege:{region:'closed'}}]};
 for(const [id,price] of Object.entries({cheap:2,port:6,closed:20,enemy:50})){
  s.regions.push({id,owner:id==='enemy'?'senate':'caesar',loyalty:70});
  s.markets.regions[id]={goods:{grain:{price,stock:0,consumption:2,production:1}}};
 }
 if(!sell(s,'caesar')||s.factions.caesar.food!==38||s.factions.caesar.treasury!==15)throw Error('sale balance');
 for(const r of s.regions)if(s.markets.regions[r.id].goods.grain.stock!==(r.id==='port'?3:0))throw Error('stock duplication');
}
test('only the best eligible market gets the ration lots',()=>checkMarket(bestConsignment));

import {theatreOrders} from './front.js';
function testCohort(orders){
 const a={id:'viii',owner:'caesar',region:'narbo',men:3000,morale:70};
 const s={player:'caesar',year:-49,month:4,front:{},wars:[['caesar','senate']],armies:[a],regions:[{id:'narbo',owner:'caesar'}],factions:{caesar:{treasury:40,food:50,manpower:1000}}};
 let n=0;
 const issue=(_,id,kind)=>{if(id!=='viii'||kind!=='reinforce')throw Error('wrong order');n++;return {ok:true}};
 orders(s,'caesar',issue,()=>true);
 if(n)throw Error('committed unit');
 orders(s,'caesar',issue,()=>false);
 if(n!==1||a.trainingMonth!==-584)throw Error('missing reinforcement');
}
test('the Narbo reserve requests a full cohort unless already committed',()=>testCohort(theatreOrders));

import {issueMilitaryOrder} from './engine.js?v=world-main-merge-1';
test('Narbo regular cohort pays full costs only once and dilutes veteran experience',()=>{
 const s=newGame('caesar'),f=s.factions.caesar,a=s.armies.find(x=>x.id==='xiii');
 ledger(s);
 s.regions.find(x=>x.id==='cisalpine').owner='senate';
 Object.assign(a,{region:'narbo',men:2800,morale:75,experience:2,organization:80});
 Object.assign(f,{treasury:80,food:40,manpower:2000});
 const run=blocked=>theatreOrders(s,'caesar',issueMilitaryOrder,k=>blocked||k!==a.id);
 run(true);
 assert.equal(a.men,2800);
 run(false);run(false);
 assert.deepEqual([a.men,f.treasury,f.food,f.manpower],[3800,70,37,1000]);
 assert.ok(a.experience<2);
 s.month++;a.morale=30;run(false);
 assert.equal(a.men,3800);
});

test('expert opening treaty initiative and treasury do not depend on the observer seat',()=>{
 const seats=['caesar','senate'];
 const results=seats.map(player=>{
  const s=newGame(player);s.seed=4905014;s.difficulty='expert';
  tick(s,{autoplayPlayer:true});
  return seats.map(id=>[s.factions[id].treasury,!!s.mail.generated['accord-sender:'+s.year+':'+id]]);
 });
 assert.deepEqual(results[0],results[1]);
 // The funded court may send. Test both explicit command priorities.
 assert.equal(results[0][1][1],true);
 for(const style of ['guard','rush']){
  const s=newGame('caesar');s.seed=4905014;s.difficulty='expert';s.doctrines={caesar:style};
  tick(s,{autoplayPlayer:true});
  assert.equal(!!s.mail.generated['accord-sender:'+s.year+':caesar'],style==='rush');
 }
 for(const player of seats){
  const s=newGame(player);s.seed=4905014;s.difficulty='hard';
  tick(s,{autoplayPlayer:true});
  for(const id of seats)assert.ok(s.mail.generated['accord-sender:'+s.year+':'+id]);
 }
 const human=newGame('caesar');human.difficulty='expert';tick(human);
 assert.ok(!human.mail.generated['accord-sender:'+human.year+':caesar']);
});

function checkWithdrawal(theatreOrders){
 const s={year:-49,month:2,player:'caesar',front:{},wars:[['caesar','senate']],factions:{caesar:{food:62,treasury:85}},
  regions:['cisalpine','narbo'].map(id=>({id,owner:'caesar'})),
  armies:['xiii','viii'].map((id,i)=>({id,region:i?'narbo':'cisalpine',owner:'caesar',men:2200,morale:40}))};
 const log=[];
 theatreOrders(s,'caesar',(_,id,kind,to)=>{log.push([id,kind,to].join('/'));return {ok:true}},()=>false);
 if(log.join(',')!=='viii/defend/,xiii/retreat/narbo')throw Error(log.join(','));
 if(s.armies[1].trainingMonth!==-586)throw Error('rear guard could receive a second order');
}
test('the shaken rear guard secures Narbo before the withdrawal',()=>checkWithdrawal(theatreOrders));

import {romanFieldCommand} from './engine.js?v=world-main-merge-1';
function verifyFieldCommand(check,win,lose){
 for(const id of ['caesar','senate']){
  const rival=id==='caesar'?'senate':'caesar';
  const u={owner:id,men:1},v={owner:id,men:78};
  const s={year:-49,month:2,player:rival,log:[],front:{},world:{},regions:[{id:'roma',owner:rival}],armies:[u,v,{owner:rival,men:3000}],wars:[[id,rival]]};
  if(check(s,id))throw Error('fragment');
  u.men++;if(!check(s,id))throw Error('aggregate');
  u.men=1;u.siege={remaining:2,region:'roma'};if(!check(s,id))throw Error('siege');
  delete u.siege;s.regions.push({id:'gaul',owner:id});if(!check(s,id))throw Error('home');
  s.regions.pop();v.men=0;
  const other={...s,player:id,world:{}};
  win(s);
  if(s.victory||s.world.romanVictoryNotice?.remaining!==3)throw Error('courier did not start');
  for(let i=0;i<3;i++){s.month++;win(s)}
  lose(other);
  if(!s.victory||!other.defeat||s.victor!==rival||other.victor!==rival||u.men!==1)throw Error('asymmetric result');
 }
}
test('a landless survivor cannot prolong the war for either seat',()=>verifyFieldCommand(romanFieldCommand,advanceRomanVictory,advanceRomanDefeat));

import {closeCollapsedFront} from './engine.js?v=world-main-merge-1';
test('a confirmed collapse releases the civil-war budget but leaves foreign wars and live forces alone',()=>{
 const s=newGame('senate');
 s.front||={};
 s.wars=[['caesar','senate'],['senate','egypt']];
 s.victor='senate';s.victory=true;
 assert.equal(closeCollapsedFront(s),false);
 for(const r of s.regions)if(r.owner==='caesar')r.owner='senate';
 assert.equal(closeCollapsedFront(s),false);
 s.armies=s.armies.filter(a=>a.owner!=='caesar');
 s.victory=false;
 assert.equal(closeCollapsedFront(s),false);
 s.victory=true;
 assert.equal(closeCollapsedFront(s),true);
 assert.deepEqual(s.wars,[['senate','egypt']]);
 assert.equal(closeCollapsedFront(s),false);
});
