import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame, moveArmy, provisionRomanArmy, previewMarch, previewRoute, tick, upgradeSave} from '../engine.js?v=world-main-merge-1';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {validPlayableCampaign} from '../local-campaign-save.js';
import {planRoutes} from '../route-planner.js';
import {inspectState} from '../inspector-diagnostics.js?v=world-main-merge-1';

const reload = s => upgradeSave(JSON.parse(JSON.stringify(s)));
const army = s => s.armies.find(a=>a.id==='italy');
const advance = s => tick(s,{autoplayPlayer:true});

test('a three-month march quotes the six whole rations it needs even with a five-ration pack', () => {
  const s = newGame('caesar');
  s.wars = [];
  s.month = 3;
  const a = s.armies.find(unit=>unit.id==='xiii');
  Object.assign(a, {men:1500,provisions:5});
  const march = previewMarch(s,a.id,'narbo');
  const path = previewRoute(s,a.id,['narbo']);
  const quote = planRoutes(s,a.id,'narbo').recommended.brief.marchSupply;
  assert.deepEqual([march.months,march.provisionCost,path.provisionCost,quote.projectedFood],[3,6,6,6]);
  assert.deepEqual([quote.knownRations.firstShortage,quote.knownRations.shortfall],['narbo',1]);
  assert.ok(moveArmy(s,a.id,'narbo').ok);
  // Older saves stored the unrounded four-unit demand for this leg.
  const legacy = reload(s);
  const old = legacy.armies.find(unit=>unit.id===a.id);
  old.move.provisionCost = 4;
  for (const left of [3,1,0]) {
    tick(s);
    tick(legacy);
    assert.deepEqual([a.provisions,old.provisions],[left,left]);
  }
  assert.equal(a.region,'narbo');
  assert.equal(old.region,a.region);
});

test('the route ledger spends only the uncovered half-month and the saved march agrees',()=>{
  let s=newGame('caesar');
  s.wars=[];s.month=3;
  const find=()=>s.armies.find(a=>a.id==='xiii');
  Object.assign(find(),{men:1500,provisions:5});
  const quote=()=>planRoutes(s,'xiii','narbo').recommended.brief;
  find().fieldRations=749;
  assert.equal(quote().marchSupply.knownRations.shortfall,1);
  assert.ok(quote().risk.some(r=>r.kind==='carried_provisions'));
  find().fieldRations=0;
  assert.equal(provisionRomanArmy(s,'caesar','xiii',1).fieldRations,6000);
  const brief=quote(),leg=brief.marchSupply.legs[0];
  assert.equal(leg.fieldUsed,750);
  assert.equal(brief.marchSupply.knownRations.status,'covered');
  assert.deepEqual(brief.marchSupply.knownRations.field,{carried:6000,remaining:5250});
  assert.ok(!brief.risk.some(r=>r.kind==='carried_provisions'));
  assert.equal(find().fieldRations,6000);
  assert.ok(moveArmy(s,'xiii','narbo').ok);
  for(const left of [3,1,0]){
    tick(s);s=reload(s);
    assert.equal(find().provisions,left);
    assert.equal(find().fieldRations,left?6000:5250);
  }
  assert.equal(find().provisionsUsed,leg.fieldUsed);
  assert.equal(find().region,'narbo');
});

test('an autonomous column uses a funded home road and responds to shortages and changing control', () => {
  let s = configureStartingDifficulty(newGame('senate',{eurasia:true,seed:1}),'expert',false,{localSeed:1});
  for (let i=0; i<10; i++) advance(s);
  const order = army(s).expedition;
  assert.deepEqual(order.nodes,['cisalpine','narbo','gaul']);
  assert.equal(order.homeRoadTarget,'caesar');
  assert.equal(order.stagingAutoLoad,undefined);
  assert.equal(army(s).move.provisionCost,12);
  s = reload(s);
  advance(s); advance(s);
  assert.equal(army(s).provisions,8);
  const short = reload(s);
  const station = short.regions.find(r=>r.id==='narbo');
  const normal = station.supply;
  station.supply = 2;
  advance(short);
  assert.equal(army(short).region,'narbo');
  assert.equal(army(short).expedition.reason,'supply');
  assert.ok(!army(short).move);
  station.supply = normal;
  advance(short);
  assert.equal(army(short).move.to,'gaul');
  for (const reason of ['peace','other court']) {
    const held = reload(s);
    if (reason === 'peace') held.wars = held.wars.filter(w=>!w.includes('caesar')||!w.includes('senate'));
    else {
      held.regions.find(r=>r.id==='gaul').owner='egypt';
      held.controlKnowledge.senate.gaul.owner='egypt';
    }
    advance(held);
    assert.equal(army(held).expedition.reason,'permission');
    assert.ok(!army(held).move);
  }
  advance(s);
  assert.equal(army(s).move.provisionCost,15);
  assert.equal(army(s).provisions,4);
  s = reload(s);
  assert.ok(validPlayableCampaign(s));
  const corrupt = structuredClone(s);
  army(corrupt).expedition.homeRoadTarget = {};
  assert.equal(validPlayableCampaign(corrupt),false);
  for (const remaining of [11,6,1]) {
    advance(s);
    assert.equal(army(s).provisions,remaining);
  }
  assert.equal(army(s).expedition.status,'completed');
  assert.equal(army(s).region,'gaul');
  assert.deepEqual(inspectState(s),[]);
});
