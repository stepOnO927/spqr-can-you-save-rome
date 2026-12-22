import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,tick,upgradeSave,startExpedition,cancelExpedition} from '../engine.js';
import {localEntity} from '../local-polities.js';
import {advanceFootholds,chooseAiFoothold,chooseAiFootholdAbandon,chooseAiFootholdShipment,footholdQuote,footholdSupplyRoute,resupplyAiAtFoothold,stockFoothold} from '../foothold.js';
import {validPlayableCampaign} from '../local-campaign-save.js';

test('standard AI chooses a legal depot for its strained army instead of map order', () => {
  const state = newGame('senate');
  state.difficulty = 'standard';
  const date = state.year * 12 + state.month;
  for (const id of ['massilia', 'bibracte']) localEntity(state, id).access.caesar = date + 24;
  const gaul = state.armies.find(army => army.id === 'xiii');
  const narbo = state.armies.find(army => army.id === 'viii');
  gaul.region = 'gaul';
  gaul.morale = 95;
  narbo.morale = 0;
  assert.equal(footholdQuote(state, 'bibracte', 'caesar').ok, true);
  assert.equal(footholdQuote(state, 'massilia', 'caesar').ok, true);
  assert.equal(chooseAiFoothold(state, 'caesar')?.id, 'massilia', 'Bibracte appears first in map order, but the Narbonensis army needs the depot');
});

test('expert AI funds a legal depot where its strained field army needs it', () => {
  const state = newGame('senate');
  state.difficulty = 'expert';
  const date = state.year * 12 + state.month;
  for (const id of ['massilia', 'bibracte']) localEntity(state, id).access.caesar = date + 24;
  const gaul = state.armies.find(army => army.id === 'xiii');
  const narbo = state.armies.find(army => army.id === 'viii');
  gaul.region = 'gaul';
  gaul.morale = 30;
  assert.equal(footholdQuote(state, 'bibracte', 'caesar').ok, true);
  assert.equal(chooseAiFoothold(state, 'caesar')?.id, 'bibracte');

  gaul.morale = 90;
  narbo.morale = 20;
  assert.equal(chooseAiFoothold(state, 'caesar')?.id, 'massilia');

  delete localEntity(state, 'massilia').access.caesar;
  assert.equal(footholdQuote(state, 'massilia', 'caesar').ok, false);
  assert.equal(footholdQuote(state, 'narbo-martius', 'caesar').ok, true);
  assert.equal(chooseAiFoothold(state, 'caesar')?.id, 'narbo-martius', 'use the owned colony for the strained army after Massilia closes');

  // Advance both deployments from the same closed Massilia corridor.
  for(const [gallicMorale,narboMorale,target,other] of [
    [90,20,'narbo-martius','bibracte'],
    [30,90,'bibracte','narbo-martius']
  ]){
    const scenario=structuredClone(state);
    scenario.armies.find(unit=>unit.id===gaul.id).morale=gallicMorale;
    scenario.armies.find(unit=>unit.id===narbo.id).morale=narboMorale;
    scenario.month=3;
    scenario.factions.caesar.treasury=100;
    assert.equal(chooseAiFoothold(scenario,'caesar')?.id,target);
    tick(scenario);
    assert.equal(localEntity(scenario,target).foothold?.project?.targetLevel,1);
    assert.equal(localEntity(scenario,other).foothold,undefined);
    assert.equal(localEntity(scenario,'massilia').foothold,undefined);
  }
});

test('expert AI sends finite food toward the strained garrison and consumes it at the depot', () => {
  const state = newGame('senate');state.difficulty = 'expert';
  const date = state.year * 12 + state.month;
  for (const id of ['massilia', 'bibracte']) {
    const site = localEntity(state, id);
    site.access.caesar = date + 24;
    site.foothold = {owner: 'caesar', level: 1, stockFood: 0, project: null, shipments: []};
  }
  state.factions.caesar.food = 40;state.factions.caesar.treasury = 100;
  const gaul = state.armies.find(army => army.id === 'xiii');
  const narbo = state.armies.find(army => army.id === 'viii');
  gaul.region = 'gaul';gaul.morale = 30;narbo.morale = 90;
  const plan = chooseAiFootholdShipment(state, 'caesar');
  assert.equal(plan?.id, 'bibracte');assert.equal(plan?.food, 4);
  const before = {food: state.factions.caesar.food, treasury: state.factions.caesar.treasury};
  const sent = stockFoothold(state, plan.id, 'caesar', plan.food);
  assert.equal(sent.ok, true);assert.equal(state.factions.caesar.food, before.food - 4);
  assert.equal(state.factions.caesar.treasury, before.treasury - sent.shipment.transportCost);
  assert.equal(localEntity(state, 'bibracte').foothold.stockFood, 0);
  assert.equal(validPlayableCampaign(state), true);
  assert.equal(localEntity(upgradeSave(structuredClone(state)), 'bibracte').foothold.shipments[0].food, 4);
  assert.equal(chooseAiFootholdShipment(state, 'caesar')?.id, 'bibracte', 'a large garrison needs a second finite load');
  localEntity(state, 'bibracte').foothold.stockFood = 4;
  const morale = gaul.morale;
  assert.equal(resupplyAiAtFoothold(state, 'caesar').ok, true);
  assert.equal(localEntity(state, 'bibracte').foothold.stockFood, 2);
  assert.equal(gaul.morale, morale + 4);
  assert.equal(resupplyAiAtFoothold(state, 'caesar').ok, true);
  assert.equal(localEntity(state, 'bibracte').foothold.stockFood, 0);
  assert.equal(resupplyAiAtFoothold(state, 'caesar').ok, false);
});

test('an active AI expedition funds forward depot food before its arriving army can consume it',()=>{
 const state=newGame('senate');state.wars=[];state.difficulty='expert';
 const army=state.armies.find(unit=>unit.id==='xiii');
 state.armies.find(unit=>unit.id==='viii').region='cisalpine';
 const depot=localEntity(state,'massilia');
 depot.access.caesar=state.year*12+state.month+20;
 depot.foothold={owner:'caesar',level:1,stockFood:4,project:null,shipments:[]};
 assert.equal(chooseAiFootholdShipment(state,'caesar'),null);
 const route=['cisalpine','narbo','gaul'];
 assert.equal(startExpedition(state,army.id,route,'caesar',{stagingStops:['narbo'],stagingAutoLoad:['narbo']}).ok,true);
 const revoked=upgradeSave(structuredClone(state));
 localEntity(revoked,'massilia').access.caesar=revoked.year*12+revoked.month;
 assert.equal(chooseAiFootholdShipment(revoked,'caesar'),null,'an expired depot lease prevents advance cargo');
 const cancelled=upgradeSave(structuredClone(state));
 assert.equal(cancelExpedition(cancelled,army.id,'caesar').ok,true);
 assert.equal(chooseAiFootholdShipment(cancelled,'caesar'),null,'a cancelled route does not justify advance cargo');
 const food=state.factions.caesar.food,treasury=state.factions.caesar.treasury;
 tick(state);
 assert.equal(depot.foothold.stockFood,4);
 assert.deepEqual(depot.foothold.shipments.map(shipment=>shipment.food),[4]);
 assert.equal(state.factions.caesar.food<food,true);
 assert.equal(state.factions.caesar.treasury<treasury,true);
 tick(state);
 assert.equal(depot.foothold.stockFood,8,'paid cargo reaches the depot before the army');
 tick(state);
 assert.equal(army.region,'narbo');
 assert.equal(depot.foothold.stockFood,0,'the arriving army auto-loads the stored eight food');
 assert.equal(army.expedition.status,'active');
 assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))),true);
});

test('a normal AI campaign turn spends stocked depot food on its field army', () => {
  const state = newGame('senate');state.difficulty = 'expert';state.month = 2;
  const base = localEntity(state, 'bibracte');
  base.access.caesar = state.year * 12 + state.month + 24;
  base.foothold = {owner: 'caesar', level: 1, stockFood: 4, project: null, shipments: []};
  const army = state.armies.find(unit => unit.id === 'xiii');army.region = 'gaul';army.morale = 30;
  tick(state);
  assert.equal(base.foothold.stockFood, 2);
  assert.ok(army.morale > 30);
});

function isolatedBibracte() {
  const state = newGame('senate');
  state.difficulty = 'expert';
  state.wars = [];
  const site = localEntity(state, 'bibracte');
  site.access.caesar = state.year * 12 + state.month + 24;
  site.foothold = {owner: 'caesar', level: 1, stockFood: 0, project: null, shipments: []};
  state.regions.find(region => region.id === 'gaul').owner = 'senate';
  assert.equal(footholdSupplyRoute(state, site.id, 'caesar'), null);
  return {state, site};
}

test('AI waits three isolated months and retains a base with a force, food or a possible supply restoration', () => {
  const {state, site} = isolatedBibracte();
  for (let months = 1; months <= 3; months++) {
    state.month++;
    advanceFootholds(state);
    assert.equal(site.foothold.isolationMonths, months);
    assert.equal(chooseAiFootholdAbandon(state, 'caesar')?.id, months === 3 ? site.id : undefined);
  }
  assert.equal(localEntity(upgradeSave(structuredClone(state)), site.id).foothold.isolationMonths, 3);
  const forged = structuredClone(state);
  localEntity(forged, site.id).foothold.isolationMonths = 99;
  assert.equal(validPlayableCampaign(forged), false);

  site.foothold.stockFood = 1;
  assert.equal(chooseAiFootholdAbandon(state, 'caesar'), null);
  site.foothold.stockFood = 0;
  site.foothold.shipments.push({food: 1});
  assert.equal(chooseAiFootholdAbandon(state, 'caesar'), null);
  site.foothold.shipments.length = 0;
  const army = state.armies.find(unit => unit.id === 'xiii');
  army.move = {to: 'gaul'};
  assert.equal(chooseAiFootholdAbandon(state, 'caesar'), null);
  army.move = null;
  army.region = 'gaul';
  assert.equal(chooseAiFootholdAbandon(state, 'caesar'), null);
  army.region = 'cisalpine';

  state.regions.find(region => region.id === 'gaul').owner = 'caesar';
  advanceFootholds(state);
  assert.equal(site.foothold.isolationMonths, 0);
  assert.equal(chooseAiFootholdAbandon(state, 'caesar'), null);
});

test('an AI turn abandons an untenable base without changing local title or control', () => {
  const {state, site} = isolatedBibracte();
  site.foothold.isolationMonths = 2;
  const prior = {controller: site.controller, legalSovereign: site.legalSovereign};
  tick(state);
  assert.equal(site.foothold, null);
  assert.equal(site.lastFootholdLoss.reason, 'abandoned');
  assert.equal(site.lastFootholdLoss.owner, 'caesar');
  assert.equal(site.lastFootholdLoss.level, 1);
  assert.equal(site.controller, prior.controller);
  assert.equal(site.legalSovereign, prior.legalSovereign);
  assert.equal(validPlayableCampaign(state), true);
  assert.equal(localEntity(upgradeSave(structuredClone(state)), site.id).lastFootholdLoss.reason, 'abandoned');
});
