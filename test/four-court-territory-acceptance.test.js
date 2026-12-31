import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame, tick, upgradeSave} from '../engine.js?v=world-main-merge-1';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {inspectState} from '../inspector-diagnostics.js';

const date = state => state.year * 12 + state.month;
const territory = (state, id) => state.regions.find(region => region.id === id);

function contestedFourCourtCampaign() {
  const state = configureStartingDifficulty(newGame('caesar'), 'expert', false, {localSeed: 137});
  state.seed = 137;
  // Caesar and the Senate already fight in the opening scenario. Give two
  // eastern courts an actual second war and enough supplies to attempt a
  // sustained occupation. No orders, transfers or battles are scripted.
  state.wars.push(['armenia', 'parthia']);
  const army = state.armies.find(unit => unit.id === 'armeniaarmy');
  assert.ok(army);
  army.men = 16000;
  army.provisions = 30;
  Object.assign(state.factions.armenia, {treasury: 1000, food: 500, stability: 80});
  return state;
}

test('four autonomous courts fight, occupy, administer and defend actual theaters across a save', () => {
  let state = contestedFourCourtCampaign();
  const openingRegionIds = state.regions.map(region => region.id).sort();
  const openingPolityIds = state.regions.flatMap(region => region.localEntities || [])
    .filter(entity => entity.procedural).map(entity => entity.id).sort();
  const reviews = new Set();
  const ownership = new Map(state.regions.map(region => [region.id, region.owner]));
  const changes = [];
  let occupation = null;
  let project = null;
  let administered = null;
  let garrisoned = null;

  for (let month = 1; month <= 24; month++) {
    const before = date(state);
    tick(state, {autoplayPlayer: true});
    assert.equal(date(state), before + 1, `month ${month} stalled`);
    assert.deepEqual(state.regions.map(region => region.id).sort(), openingRegionIds);
    assert.deepEqual(state.regions.flatMap(region => region.localEntities || [])
      .filter(entity => entity.procedural).map(entity => entity.id).sort(), openingPolityIds);
    for (const actor of Object.keys(state.world.multipolarPlans || {})) reviews.add(actor);
    for (const region of state.regions) {
      const previous = ownership.get(region.id);
      if (previous !== region.owner) changes.push({month, id: region.id, previous, owner: region.owner});
      ownership.set(region.id, region.owner);
      assert.ok(state.factions[region.owner], `${region.id} has no controlling court`);
    }
    const east = territory(state, 'parthia');
    if (!occupation && east.owner === 'armenia') {
      occupation = month;
      assert.equal(east.legalSovereign, 'parthia');
      assert.equal(east.militaryOccupier, 'armenia');
      assert.equal(east.administrativeStatus, 'occupied');
    }
    if (!project && east.administrationProject?.owner === 'armenia') project = month;
    if (east.administrationProject?.owner === 'armenia') {
      const guards = state.armies.filter(army => army.owner === 'armenia' && army.region === 'parthia'
        && army.men >= 1000 && !army.move && army.order?.kind === 'guard');
      assert.equal(guards.length, 1, 'the paid district should retain one guard');
    }
    if (!administered && east.administrativeStatus === 'administered') administered = month;
    if (east.owner === 'armenia' && state.armies.some(army => army.owner === 'armenia' && army.region === 'parthia' && army.men >= 1000 && !army.move)) garrisoned = month;
    if (month === 12) state = upgradeSave(structuredClone(state));
  }

  for (const court of ['caesar', 'senate', 'armenia', 'parthia'])
    assert.ok(reviews.has(court), `${court} did not independently review the war`);
  assert.ok(changes.some(change => change.owner === 'senate' && ['narbo', 'cisalpine', 'gaul'].includes(change.id)), 'the Roman front did not move');
  assert.ok(changes.some(change => change.id === 'parthia' && change.previous === 'parthia' && change.owner === 'armenia'), 'the eastern conquest did not resolve');
  assert.ok(state.battles.some(battle => battle.region === 'parthia' && battle.attacker.owner === 'armenia' && battle.defender.owner === 'parthia'), 'the conquest lacks a field battle');
  assert.ok(state.battles.some(battle => ['caesar', 'senate'].includes(battle.attacker.owner) && ['caesar', 'senate'].includes(battle.defender.owner)), 'the Roman courts did not fight');
  assert.ok(occupation && project && administered && garrisoned, `missing occupation chain: ${JSON.stringify({occupation, project, administered, garrisoned})}`);
  assert.ok(occupation <= project && project < administered);
  const east = territory(state, 'parthia');
  assert.equal(east.owner, 'armenia');
  assert.equal(east.legalSovereign, 'parthia', 'administration must not silently rewrite legal title');
  assert.equal(east.militaryOccupier, 'armenia');
  assert.equal(east.administrativeStatus, 'administered');
  assert.equal(east.administrationProject, null);
  assert.deepEqual(inspectState(state).filter(item => item.severity === 'fatal'), []);
});
