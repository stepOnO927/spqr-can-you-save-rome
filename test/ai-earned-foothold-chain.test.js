import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame, tick, upgradeSave} from '../engine.js';
import {advanceFootholds} from '../foothold.js';
import {localDiscoveryLevel} from '../local-discovery.js';
import {generateOpeningLocalPolities, localEntity} from '../local-polities.js';
import {validPlayableCampaign} from '../local-campaign-save.js';
import {inspectState} from '../inspector-diagnostics.js?v=world-main-merge-1';

test('an AI court earns a generated chief’s village depot and uses only delivered food', () => {
  const state = newGame('senate');
  state.wars = [];
  state.simPeace = true; // Keep the army at its depot during this logistics scenario.
  state.difficulty = 'expert';
  generateOpeningLocalPolities(state, 'expert', 3);
  state.factions.caesar.treasury = 700;
  state.factions.caesar.food = 300;

  const chief = localEntity(state, 'generated:gaul');
  const village = localEntity(state, 'generated-village:gaul');
  chief.seed = 0;
  const army = state.armies.find(unit => unit.id === 'xiii');
  army.region = 'gaul';
  army.move = null;
  assert.equal(chief.access.caesar, undefined);
  assert.equal(village.foothold, undefined);

  const seen = {lease: false, project: false, camp: false, convoy: false, stock: false};
  let delivered = 0;
  for (let month = 0; month < 26; month++) {
    const arriving = village.foothold?.shipments?.reduce((sum, c) => sum + c.food, 0) || 0;
    tick(state);
    if (!village.foothold?.shipments?.length) delivered += arriving;
    seen.lease ||= chief.access.caesar > state.year * 12 + state.month;
    seen.project ||= village.foothold?.project?.targetLevel === 1;
    seen.camp ||= village.foothold?.level >= 1;
    seen.convoy ||= (village.foothold?.shipments || []).some(shipment => shipment.food > 0);
    seen.stock ||= village.foothold?.stockFood > 0;
  }
  assert.deepEqual(seen, {lease: true, project: true, camp: true, convoy: true, stock: true});
  assert.equal(chief.controller, chief.id);
  assert.equal(village.controller, chief.id);
  assert.equal(village.foothold.owner, 'caesar');
  assert.equal(delivered, 8);
  assert.equal(village.foothold.stockFood, delivered);
  assert.equal(localDiscoveryLevel(state, 'senate', village.id), 0, 'the opponent does not inherit Caesar’s local intelligence');
  assert.equal(validPlayableCampaign(state), true);

  // A different Gaulish lease closes, so the next AI resupply has exactly
  // one legal depot. Its food was paid for and actually arrived above.
  const competing = localEntity(state, 'bibracte');
  assert.equal(competing.foothold?.owner, 'caesar');
  competing.access.caesar = state.year * 12 + state.month;
  advanceFootholds(state);
  assert.equal(competing.foothold, null);
  const stockBefore = village.foothold.stockFood;
  army.morale = 50;
  tick(state);
  assert.equal(village.foothold.stockFood, stockBefore - 2);
  assert.ok(army.morale > 50);
  assert.equal(validPlayableCampaign(state), true);
  assert.equal(inspectState(state).filter(finding => finding.severity === 'fatal').length, 0);
  assert.equal(localEntity(upgradeSave(structuredClone(state)), village.id).foothold.stockFood, stockBefore - 2);
});
