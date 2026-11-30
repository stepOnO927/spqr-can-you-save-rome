import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame, tick, upgradeSave, region} from '../engine.js';
import {localEntity, offerLocalContact, advanceLocalEntities, besiegeLocalEntity} from '../local-polities.js';
import {footholdConnected, footholdQuote, footholdShipmentQuote, startFoothold, stockFoothold, resupplyAtFoothold, advanceFootholds} from '../foothold.js';
import {startupDiagnostics} from '../inspector-diagnostics.js';
import {validPlayableCampaign} from '../local-campaign-save.js';

function negotiatedPort() {
  const state = newGame('caesar'), city = localEntity(state, 'massilia');
  city.seed = 0;
  assert.equal(offerLocalContact(state, city.id, 'caesar', 'access').ok, true);
  advanceLocalEntities(state); advanceLocalEntities(state);
  assert.equal(city.lastOutcome.accepted, true);
  return {state, city};
}

test('a negotiated port can become a funded camp with bounded stored food and real army rest', () => {
  const {state, city} = negotiatedPort();
  const army = state.armies.find(unit => unit.id === 'viii');
  const resources = {treasury: state.factions.caesar.treasury, food: state.factions.caesar.food};
  assert.equal(footholdQuote(state, city.id).level, 1);
  assert.equal(startFoothold(state, city.id).ok, true);
  assert.equal(state.factions.caesar.treasury, resources.treasury - 8);
  assert.equal(state.factions.caesar.food, resources.food - 3);
  advanceFootholds(state);
  assert.equal(city.foothold.level, 1);
  assert.equal(city.foothold.stockFood, 0);
  const transport = footholdShipmentQuote(state, city.id, 'caesar', 6).route.treasury;
  assert.equal(stockFoothold(state, city.id, 'caesar', 6).ok, true);
  assert.equal(state.factions.caesar.food, resources.food - 9);
  assert.equal(state.factions.caesar.treasury, resources.treasury - 8 - transport);
  assert.equal(city.foothold.stockFood, 0);
  assert.equal(city.foothold.shipments.length, 1);
  assert.equal(resupplyAtFoothold(state, city.id, army.id).ok, false);
  assert.equal(upgradeSave(JSON.parse(JSON.stringify(state))).regions.find(place => place.id === 'narbo').localEntities[0].foothold.shipments.length, 1);
  advanceFootholds(state);
  const morale = army.morale;
  assert.equal(resupplyAtFoothold(state, city.id, army.id).ok, true);
  assert.ok(army.morale > morale);
  assert.equal(city.foothold.stockFood, 4);
  assert.equal(upgradeSave(JSON.parse(JSON.stringify(state))).regions.find(place => place.id === 'narbo').localEntities[0].foothold.stockFood, 4);
});

test('a blocked convoy delays and eventually loses its finite cargo', () => {
  const {state, city} = negotiatedPort();
  startFoothold(state, city.id); advanceFootholds(state);
  assert.equal(stockFoothold(state, city.id, 'caesar', 4).ok, true);
  region(state, 'narbo').owner = 'senate';
  advanceFootholds(state);
  assert.equal(city.foothold.shipments[0].blockedMonths, 1);
  assert.equal(city.foothold.stockFood, 0);
  advanceFootholds(state); advanceFootholds(state);
  assert.equal(city.foothold.shipments.length, 0);
  assert.equal(city.lastShipmentLoss.food, 4);
  assert.equal(city.foothold.stockFood, 0);
});

test('a long-distance depot convoy progresses one leg at a time and survives an old home changing hands', () => {
  const state = newGame('caesar'), city = localEntity(state, 'commagene');
  for (const place of state.regions) { place.owner = 'caesar'; place.administrativeStatus = 'occupied'; }
  region(state, 'cisalpine').administrativeStatus = 'integrated';
  city.controller = 'caesar';
  city.foothold = {owner: 'caesar', level: 1, stockFood: 0, project: null};
  state.factions.caesar.food = 100; state.factions.caesar.treasury = 200;
  const quote = footholdShipmentQuote(state, city.id, 'caesar', 4);
  assert.equal(quote.ok, true);
  assert.ok(quote.route.nodes.length >= 4);
  assert.ok(quote.route.seaLegs > 0, 'the long supply line includes a real sea crossing');
  const sent = stockFoothold(state, city.id, 'caesar', 4);
  assert.equal(sent.ok, true);
  const shipment = sent.shipment, closure = shipment.route.at(-2);
  const step = campaign => { campaign.month++; if (campaign.month > 12) { campaign.month = 1; campaign.year++; } advanceFootholds(campaign); };
  const uninterrupted = structuredClone(state), direct = localEntity(uninterrupted, city.id);
  for (let i = 1; i < quote.route.months; i++) step(uninterrupted);
  assert.equal(direct.foothold.stockFood, 0, 'the quote cannot credit long-distance food early');
  step(uninterrupted);
  assert.equal(direct.foothold.stockFood, 4, 'the quoted journey ends with the real delivery');
  const advanceMonth = () => step(state);
  assert.equal(shipment.leg, 0);
  assert.equal(validPlayableCampaign(state), true);
  const legacy = structuredClone(state), old = localEntity(legacy, city.id).foothold.shipments[0];
  delete old.leg; delete old.legRemaining;
  region(legacy, closure).owner = 'egypt'; legacy.wars.push(['caesar', 'egypt']);
  advanceFootholds(legacy);
  assert.equal(old.blockedMonths, 1, 'old in-transit saves keep their original whole-route rule');
  assert.equal(validPlayableCampaign(upgradeSave(legacy)), true);
  region(state, closure).owner = 'egypt'; state.wars.push(['caesar', 'egypt']);
  for (let i = 0; i < 8 && shipment.leg === 0; i++) advanceMonth();
  assert.equal(shipment.leg, 1, 'a distant border does not halt the origin leg');
  region(state, 'cisalpine').owner = 'egypt';
  for (let i = 0; i < 40 && shipment.leg < shipment.route.length - 3; i++) advanceMonth();
  assert.equal(shipment.leg, shipment.route.length - 3);
  assert.equal(city.foothold.stockFood, 0);
  advanceMonth();
  assert.equal(shipment.blockedMonths, 1);
  assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))), true);
  const corrupted = structuredClone(state); localEntity(corrupted, city.id).foothold.shipments[0].leg = 999;
  assert.equal(validPlayableCampaign(corrupted), false);
  assert.ok(startupDiagnostics(corrupted).warnings.some(item => item.code === 'invalid-foothold-shipment'));
  region(state, closure).owner = 'caesar'; state.wars = [];
  for (let i = 0; i < 8 && city.foothold.shipments.length; i++) advanceMonth();
  assert.equal(city.foothold.shipments.length, 0);
  assert.equal(city.foothold.stockFood, 4);
});

test('in-transit food occupies capacity and invalid saved cargo is diagnosed', () => {
  const {state, city} = negotiatedPort();
  startFoothold(state, city.id); advanceFootholds(state);
  assert.equal(stockFoothold(state, city.id, 'caesar', 10).ok, true);
  const food = state.factions.caesar.food;
  assert.equal(footholdShipmentQuote(state, city.id, 'caesar', 4).reason, 'capacity');
  assert.equal(state.factions.caesar.food, food);
  assert.equal(startupDiagnostics(state).warnings.length, 0);
  city.foothold.shipments[0].remaining = -1;
  assert.ok(startupDiagnostics(state).warnings.some(item => item.code === 'invalid-foothold-shipment'));
});

test('AI sends a paid convoy to its depleted foothold', () => {
  const state = newGame('senate'), city = localEntity(state, 'bibracte');
  city.access.caesar = state.year * 12 + state.month + 24;
  state.armies.find(unit => unit.id === 'xiii').region = 'gaul';
  assert.equal(startFoothold(state, city.id, 'caesar').ok, true);
  advanceFootholds(state);
  state.month = 1;
  tick(state);
  assert.equal(city.foothold.shipments?.[0]?.food, 4);
  assert.ok(city.foothold.shipments[0].transportCost > 0);
});

test('a city outpost requires real control; a severed hostile host pauses construction', () => {
  const {state, city} = negotiatedPort();
  startFoothold(state, city.id); advanceFootholds(state);
  assert.equal(footholdQuote(state, city.id).reason, 'control');
  assert.equal(besiegeLocalEntity(state, city.id, 'viii').ok, true);
  for (let month = 0; month < 3; month++) advanceLocalEntities(state);
  assert.equal(city.controller, 'caesar');
  assert.equal(footholdQuote(state, city.id).level, 2);
  startFoothold(state, city.id);
  const remaining = city.foothold.project.remaining;
  region(state, 'narbo').owner = 'senate';
  assert.equal(footholdConnected(state, city.id, 'caesar'), false);
  advanceFootholds(state);
  assert.equal(city.foothold.project.remaining, remaining);
  region(state, 'narbo').owner = 'caesar';
  advanceFootholds(state); advanceFootholds(state);
  assert.equal(city.foothold.level, 2);
});

test('outpost upgrades reserve finite local timber and stone before work starts', () => {
  const {state, city} = negotiatedPort();
  startFoothold(state, city.id); advanceFootholds(state);
  assert.equal(besiegeLocalEntity(state, city.id, 'viii').ok, true);
  for (let month = 0; month < 3; month++) advanceLocalEntities(state);
  const goods = state.markets.regions.narbo.goods;
  const before = {treasury: state.factions.caesar.treasury, food: state.factions.caesar.food};
  goods.timber.stock = 1; goods.stone.stock = 1;
  assert.equal(footholdQuote(state, city.id).reason, 'materials');
  assert.deepEqual(footholdQuote(state, city.id).missingMaterials, ['timber']);
  assert.equal(startFoothold(state, city.id).ok, false);
  assert.equal(state.factions.caesar.treasury, before.treasury);
  goods.timber.stock = 2;
  const quote = footholdQuote(state, city.id);
  assert.equal(quote.ok, true);
  assert.deepEqual(quote.materials, {timber: 2, stone: 1});
  assert.equal(startFoothold(state, city.id).ok, true);
  assert.equal(goods.timber.stock, 0);
  assert.equal(goods.stone.stock, 0);
  assert.equal(state.factions.caesar.treasury, before.treasury - quote.treasury);
  assert.equal(state.factions.caesar.food, before.food - quote.food);
  assert.deepEqual(city.foothold.project.materials, quote.materials);
  assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))), true);
  const malformed = structuredClone(state);
  localEntity(malformed, city.id).foothold.project.materials.stone = 900;
  assert.equal(validPlayableCampaign(malformed), false);
  assert.ok(startupDiagnostics(malformed).warnings.some(item => item.code === 'invalid-foothold-materials'));
  advanceFootholds(state); advanceFootholds(state);
  assert.equal(city.foothold.level, 2);
  assert.equal(goods.timber.stock, 0, 'materials are not charged again on completion');
  state.factions.caesar.treasury = 100; state.factions.caesar.food = 100;
  for (const [good, amount] of Object.entries({timber: 3, stone: 2, iron: 1})) goods[good].stock = amount;
  assert.deepEqual(footholdQuote(state, city.id).materials, {timber: 3, stone: 2, iron: 1});
  assert.equal(startFoothold(state, city.id).ok, true);
  const oldProject = structuredClone(state);
  delete localEntity(oldProject, city.id).foothold.project.materials;
  assert.equal(validPlayableCampaign(oldProject), true, 'an older prepaid project still loads');
  for (let month = 0; month < 3; month++) advanceFootholds(state);
  assert.equal(city.foothold.level, 3);
  city.administrativeStatus = 'administered';
  for (const [good, amount] of Object.entries({timber: 4, stone: 4, iron: 2, weapons: 1})) goods[good].stock = amount;
  assert.deepEqual(footholdQuote(state, city.id).materials, {timber: 4, stone: 4, iron: 2, weapons: 1});
  assert.equal(startFoothold(state, city.id).ok, true);
  assert.equal(goods.weapons.stock, 0);
  for (let month = 0; month < 4; month++) advanceFootholds(state);
  assert.equal(city.foothold.level, 4);
});

test('loss of local rights removes an outpost and records its previous level', () => {
  const {state, city} = negotiatedPort();
  startFoothold(state, city.id); advanceFootholds(state);
  delete city.access.caesar;
  advanceFootholds(state);
  assert.equal(city.foothold, null);
  assert.equal(city.lastFootholdLoss.owner, 'caesar');
  assert.equal(city.lastFootholdLoss.level, 1);
});

test('inspector detects impossible depot inventory in a saved city', () => {
  const {state, city} = negotiatedPort();
  startFoothold(state, city.id); advanceFootholds(state);
  assert.equal(startupDiagnostics(state).warnings.length, 0);
  city.foothold.stockFood = 999;
  assert.ok(startupDiagnostics(state).warnings.some(item => item.code === 'invalid-foothold'));
});
