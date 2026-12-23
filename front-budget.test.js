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
