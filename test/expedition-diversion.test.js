import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame, upgradeSave} from '../engine.js?v=world-main-merge-1';
import {proposeAgreement} from '../agreements.js?v=world-main-merge-1';
import {advanceExpeditionSupply, armyExpeditionSupply, landDetourQuote, rerouteLandCargo, setLandSupplyPlan} from '../expedition-supply.js';
import {expeditionSupportMap} from '../map-lab/expedition-support-map.js';
import {localEntity} from '../local-polities.js';
import {villageFoodQuote} from '../local-villages.js';
import {validPlayableCampaign} from '../local-campaign-save.js';
import {transferFieldCommand,validLandSupplyCargo,validSeaSupplyCargo} from '../expedition-supply.js';

function blockedConvoy() {
  const state = newGame('caesar');
  state.wars = [];
  state.difficulty = 'expert';
  const army = state.armies.find(a => a.id === 'xiii');
  army.region = 'galatia';
  const base = state.regions.find(r => r.id === 'egypt');
  Object.assign(base, {owner: 'caesar', legalSovereign: 'caesar', administrativeStatus: 'integrated'});
  for (const [host, territories] of [['senate',['syria','anatolia']], ['galatia',['galatia']], ['parthia',['parthia']], ['armenia',['armenia']]]) {
    state.relations[['caesar', host].sort().join(':')] = 70;
    const access = {permittedParty: 'caesar', permittedTerritories: territories};
    if (!proposeAgreement(state, 'caesar', host, 'military_access', {priorConsent: true, access}).ok) throw Error('Passage refused by ' + host);
  }
  advanceExpeditionSupply(state);
  setLandSupplyPlan(state, army.id, 1, true);
  state.agreements.find(a => a.type === 'military_access' && a.parties.includes('senate')).terms.access.permittedTerritories = ['syria'];
  state.month++;
  advanceExpeditionSupply(state);
  return state;
}

const legion = state => state.armies.find(a => a.id === 'xiii');
const batch = state => legion(state).landSupplyCargo.shipments[0];
const route = ['egypt', 'syria', 'parthia', 'armenia', 'galatia'];

test('a paid detour preserves the traveled prefix, physical leg, destination, grain and departure date through saves', () => {
  let state = blockedConvoy();
  const original = structuredClone(batch(state));
  assert.deepEqual(original.route, ['egypt','syria','anatolia','galatia']);
  assert.equal(original.leg, 1);
  assert.equal(original.blockedMonths, 1);
  const {treasury, food} = state.factions.caesar;
  const quote = landDetourQuote(state, 'xiii', original.id);
  assert.deepEqual(quote, {ok:true, remaining:route.slice(1), months:3, treasury:4, food:2});
  assert.deepEqual(batch(state), original);
  assert.deepEqual(rerouteLandCargo(state, 'xiii', original.id), quote);
  assert.equal(rerouteLandCargo(state, 'xiii', original.id).ok, false);
  assert.deepEqual(batch(state), {...original, route, blockedMonths:0});
  assert.ok(validPlayableCampaign(state));
  const points = Object.fromEntries(route.map((id,i) => [id, [i, i+1]]));
  const line = expeditionSupportMap(state, points).lines.features.find(f => f.properties.shipmentId === original.id);
  assert.deepEqual(line.geometry.coordinates, route.slice(1).map(id => points[id]));
  for (let leg = 2; leg <= 4; leg++) {
    state = upgradeSave(JSON.parse(JSON.stringify(state)));
    state.month++;
    advanceExpeditionSupply(state);
    advanceExpeditionSupply(state);
    if (leg < 4) {
      assert.equal(batch(state).leg, leg);
      assert.equal(legion(state).expeditionSupply.status, 'partial');
    }
  }
  assert.equal(legion(state).expeditionSupply.status, 'land_supply');
  assert.deepEqual(legion(state).landSupplyCargo, {stockFood:0, shipments:[]});
  assert.equal(state.factions.caesar.treasury, treasury - 4);
  assert.equal(state.factions.caesar.food, food);
});

test('missing reports do not reveal a path and stale orders do not pay, teleport or expose a new controller', () => {
  const state = blockedConvoy(), row = batch(state), before = structuredClone(row);
  const knowledge = state.controlKnowledge.caesar, saved = knowledge.parthia;
  delete knowledge.parthia;
  assert.equal(landDetourQuote(state, 'xiii', row.id).reason, 'no_route');
  knowledge.parthia = saved;
  state.regions.find(r => r.id === 'parthia').owner = 'numidia';
  assert.equal(landDetourQuote(state, 'xiii', row.id).ok, true);
  const treasury = state.factions.caesar.treasury;
  assert.deepEqual(rerouteLandCargo(state, 'xiii', row.id), {ok:false, reason:'closed'});
  assert.equal(state.factions.caesar.treasury, treasury);
  assert.deepEqual(row, before);
});

test('cargo cannot be redirected without funds, from another faction, after a march or via a wartime corridor', () => {
  const state = blockedConvoy(), row = batch(state), before = structuredClone(row);
  state.factions.caesar.treasury = 3;
  assert.equal(rerouteLandCargo(state, 'xiii', row.id).reason, 'resources');
  state.factions.caesar.treasury = 50;
  assert.equal(rerouteLandCargo(state, 'xiii', row.id, 'egypt').ok, false);
  legion(state).move = {to:'armenia'};
  assert.equal(rerouteLandCargo(state, 'xiii', row.id).ok, false);
  legion(state).move = null;
  state.wars.push(['caesar','armenia']);
  assert.equal(landDetourQuote(state, 'xiii', row.id).reason, 'no_route');
  assert.deepEqual(row, before);
});

test('only funded high difficulty AI diverts a blocked convoy and an unrescued one expires', () => {
  for (const [player, mode, treasury, rescued] of [['caesar','expert',30,false],['egypt','standard',30,false],['egypt','expert',13,false],['egypt','hard',14,true],['egypt','expert',30,true]]) {
    const state = blockedConvoy();
    state.player = player;
    state.difficulty = mode;
    state.factions.caesar.treasury = treasury;
    state.month++;
    advanceExpeditionSupply(state);
    assert.equal(batch(state).leg, rescued ? 2 : 1);
    assert.equal(state.factions.caesar.treasury, treasury - (rescued ? 4 : 0));
    state.month++;
    advanceExpeditionSupply(state);
    if (rescued) assert.equal(batch(state).leg, 3);
    else assert.equal(legion(state).landSupplyCargo.lastLoss.food, 2);
  }
});

test('merging armies preserve paid supplies, defectors cannot redirect their old command’s shipments', () => {
  const state = blockedConvoy(), army = legion(state);
  army.seaSupplyCargo = {stockFood: 1, shipments: [{
    id:'sea-cargo:xiii:1', owner:army.owner, route:['italiaS','sicilia'], leg:0,
    blockedMonths:0, sent:{month:1,year:state.year}, food:2
  }]};
  const before = structuredClone(batch(state));
  transferFieldCommand(army,'egypt');
  assert.deepEqual(batch(state), {...before,owner:'egypt'});
  assert.ok(validLandSupplyCargo(state,army) && validSeaSupplyCargo(state,army));
  assert.equal(army.seaSupplyCargo.shipments[0].owner,'egypt');
  transferFieldCommand(army,'egypt_claimant',{defection:true});
  assert.deepEqual(army.seaSupplyCargo,{stockFood:1,shipments:[]});
  assert.deepEqual(army.landSupplyCargo,{stockFood:0,shipments:[]});
  assert.equal(army.landSupplyPlan,undefined);
});

function overloaded(men) {
  const state = newGame('caesar'), place = state.regions.find(r => r.id === 'cisalpine');
  place.supply = 1;
  Object.assign(legion(state), {men, region: place.id, move:null});
  return state;
}

test('a tiny detachment takes only its ration and leaves all other surplus for the next buyer', () => {
  const state = overloaded(2000), village = localEntity(state, 'ravenna-farms').village;
  const {treasury, food} = state.factions.caesar;
  const quote = armyExpeditionSupply(state, legion(state));
  assert.deepEqual([quote.food, quote.required, quote.treasury], [1,1,2]);
  advanceExpeditionSupply(state);
  assert.equal(village.storedFood, 6);
  assert.equal(state.factions.caesar.food, food);
  assert.equal(state.factions.caesar.treasury, treasury - 2);
  assert.equal(villageFoodQuote(state,'ravenna-farms','caesar',{fieldDemand:-1}).ok,false);
});

test('a small village cannot feed an oversized army with its last saleable grain', () => {
  const state = overloaded(20000), village = localEntity(state, 'ravenna-farms').village;
  const army = legion(state), {treasury,food} = state.factions.caesar;
  assert.equal(armyExpeditionSupply(state, army).shortfall, 2);
  advanceExpeditionSupply(state);
  assert.equal(army.expeditionSupply.status, 'partial');
  state.month++;
  advanceExpeditionSupply(state);
  assert.equal(army.expeditionSupply.strainMonths, 2);
  assert.equal(army.men, 19940, 'three missing rations out of four cause 75% of normal partial attrition');
  assert.equal(village.storedFood, 4);
  assert.equal(state.factions.caesar.food, food);
  assert.equal(state.factions.caesar.treasury, treasury - 6);
});

test('combine actual village surpluses in price order without breaking the budget or civilian reserves', () => {
  for (const [budget, paid, received] of [[5,4,3],[6,6,4]]) {
    const state = overloaded(20000), place = state.regions.find(r => r.id === 'cisalpine');
    const second = structuredClone(localEntity(state,'ravenna-farms'));
    second.id = 'second-farm'; second.village.market = 1;
    place.localEntities.push(second);
    state.factions.caesar.treasury = budget;
    const quote = armyExpeditionSupply(state, legion(state));
    assert.equal(quote.orders[0].id, second.id);
    assert.equal(quote.food, received);
    advanceExpeditionSupply(state);
    assert.equal(second.village.storedFood, 5);
    assert.equal(state.factions.caesar.treasury, budget - paid);
    assert.equal(legion(state).expeditionSupply.status, received === 4 ? 'village_support' : 'partial');
  }
});
