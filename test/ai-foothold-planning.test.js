import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,tick,upgradeSave} from '../engine.js';
import {localEntity} from '../local-polities.js';
import {chooseAiFoothold,chooseAiFootholdShipment,footholdQuote,resupplyAiAtFoothold,stockFoothold} from '../foothold.js';
import {validPlayableCampaign} from '../local-campaign-save.js';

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
  assert.equal(chooseAiFoothold(state, 'caesar')?.id, 'bibracte');

  state.month = 3;
  state.factions.caesar.treasury = 100;
  tick(state);
  assert.equal(localEntity(state, 'bibracte').foothold?.project?.targetLevel, 1);
  assert.equal(localEntity(state, 'massilia').foothold, undefined);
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
