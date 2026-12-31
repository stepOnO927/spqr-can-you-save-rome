import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,stageCaravan,upgradeSave} from '../engine.js';
import {journey,action} from '../paths.js';
import {newScenario} from '../scenarios.js';
import {tick} from '../engine.js';
import {startClock} from '../campaign-clock.js';
import {validPlayableCampaign} from '../local-campaign-save.js';
import {advanceExpeditionSupply} from '../expedition-supply.js';

test('open Eurasia keeps its expedition budget and optional Roman campaigns survive a reload',()=>{
  for (const key of ['frontier','open','blitz']) {
    const classic=key==='frontier';
    const state=newScenario('eurasia','senate',{seed:314,fourPaths:!classic});
    startClock(state,key);
    for(let i=0;i<4;i++)tick(state);
    const saved=upgradeSave(JSON.parse(JSON.stringify(state)));
    tick(saved);
    assert.equal(validPlayableCampaign(saved),true);
    assert.equal(!!saved.paths,!classic);
    assert.equal(!!saved.front,!classic);
    assert.equal(saved.race?.key,key==='blitz'?'blitz':undefined);
    assert.ok(saved.regions.some(r=>r.id==='puli'));
  }
});

test('the Eurasian road replaces the abstract Media–Shanshan crossing for armies and travelers',()=>{
  const s=newGame('parthia',{eurasia:true,seed:314,fourPaths:true});
  const a=s.armies.find(x=>x.owner==='parthia');
  a.region='media';
  s.wars.push(['parthia','shanshan']);
  const route=journey(s,'media','shanshanOasis','parthia');
  assert.ok(route.length>2);
  const before=structuredClone(s.factions.parthia);
  assert.equal(action(s,'parthia','passage',a.id,'shanshanOasis'),'route');
  assert.equal(stageCaravan(s,'parthia',[a],new Set()),false);
  assert.deepEqual(s.factions.parthia,before);
  assert.ok(!a.move);
  const separate=newGame('han');
  assert.deepEqual(journey(separate,'media','shanshanOasis','han'),['media','shanshanOasis']);
});

test('isolation spends only one month of field rations, including across a reload',()=>{
  const s=newGame('caesar'),a=s.armies.find(x=>x.id==='xiii');
  a.region='roma';
  a.fieldRations=a.men;
  const spent=a.provisionsUsed||0;
  advanceExpeditionSupply(s);
  assert.equal(a.expeditionSupply.status,'full');
  assert.equal(a.fieldRations,0);
  assert.equal(a.provisionsUsed,spent+a.men);
  const copy=upgradeSave(JSON.parse(JSON.stringify(s)));
  const b=copy.armies.find(x=>x.id===a.id);
  advanceExpeditionSupply(copy);
  assert.equal(b.expeditionSupply.status,'full');
  copy.month++;
  advanceExpeditionSupply(copy);
  assert.equal(b.expeditionSupply.status,'cut_off');
  assert.equal(b.provisionsUsed,spent+a.men);
});
