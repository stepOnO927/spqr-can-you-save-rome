import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame, tick, upgradeSave} from '../engine.js';
import {advanceTerritories, chooseAiOccupationWithdrawal, transferTerritory} from '../territory.js';
import {supplyNetwork} from '../expedition-supply.js';
import {validPlayableCampaign} from '../local-campaign-save.js';
import {inspectState} from '../inspector-diagnostics.js';

function isolatedOccupation(player = 'senate') {
  const state = newGame(player);
  state.wars = [];
  const territory = state.regions.find(region => region.id === 'syria');
  assert.equal(transferTerritory(state, territory.id, 'caesar').ok, true);
  territory.loyalty = 38;
  assert.equal(supplyNetwork(state, 'caesar').has(territory.id), false);
  return {state, territory};
}

test('AI waits six unguarded months and keeps an occupation with supply, relief or local institutions', () => {
  const {state, territory} = isolatedOccupation();
  for (let months = 1; months <= 6; months++) {
    advanceTerritories(state);
    assert.equal(territory.ungarrisonedMonths, months);
    assert.equal(chooseAiOccupationWithdrawal(state, 'caesar')?.id, months === 6 ? territory.id : undefined);
  }
  assert.equal(territory.loyalty, 32);
  assert.equal(state.regions.find(region => region.id === 'anatolia').owner, 'senate');

  const relief = state.armies.find(army => army.id === 'xiii');
  relief.move = {to: territory.id};
  assert.equal(chooseAiOccupationWithdrawal(state, 'caesar'), null);
  relief.move = null;
  relief.region = territory.id;
  assert.equal(chooseAiOccupationWithdrawal(state, 'caesar'), null);
  advanceTerritories(state);
  assert.equal(territory.ungarrisonedMonths, 0);
  relief.region = 'cisalpine';

  territory.ungarrisonedMonths = 6;
  state.regions.find(region => region.id === 'anatolia').owner = 'caesar';
  assert.equal(supplyNetwork(state, 'caesar').has(territory.id), true);
  assert.equal(chooseAiOccupationWithdrawal(state, 'caesar'), null);
  state.regions.find(region => region.id === 'anatolia').owner = 'senate';
  territory.localEntities[0].controller = 'caesar';
  assert.equal(chooseAiOccupationWithdrawal(state, 'caesar'), null);
  territory.localEntities[0].controller = 'commagene';
  assert.equal(chooseAiOccupationWithdrawal(state, 'caesar')?.id, territory.id);
});

test('a normal AI turn restores an isolated occupation to its living legal sovereign and saves the event', () => {
  const {state, territory} = isolatedOccupation();
  territory.ungarrisonedMonths = 5;
  territory.loyalty = 33;
  tick(state);
  assert.equal(territory.owner, 'senate');
  assert.equal(territory.legalSovereign, 'senate');
  assert.equal(territory.militaryOccupier, null);
  assert.equal(territory.administrativeStatus, 'integrated');
  assert.equal(territory.ungarrisonedMonths, 0);
  assert.ok(state.chronicle.entries.some(entry => entry.faction === 'senate' && entry.en?.includes('Syria returned')));
  assert.equal(validPlayableCampaign(state), true);
  const loaded = upgradeSave(structuredClone(state));
  assert.equal(loaded.regions.find(region => region.id === territory.id).owner, 'senate');
  assert.equal(inspectState(loaded).some(finding => finding.code === 'invalid-occupation-absence'), false);

  const forged = structuredClone(state);
  forged.regions.find(region => region.id === territory.id).ungarrisonedMonths = 99;
  assert.equal(validPlayableCampaign(forged), false);
  assert.ok(inspectState(forged).some(finding => finding.code === 'invalid-occupation-absence'));
});

test('the AI never decides to relinquish the human player’s occupation', () => {
  const {state, territory} = isolatedOccupation('caesar');
  territory.ungarrisonedMonths = 5;
  territory.loyalty = 33;
  tick(state);
  assert.equal(territory.owner, 'caesar');
  assert.equal(territory.legalSovereign, 'senate');
  assert.equal(territory.administrativeStatus, 'occupied');
  assert.equal(territory.ungarrisonedMonths, 6);
});
