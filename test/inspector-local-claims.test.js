import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame} from '../engine.js';
import {configureStartingDifficulty} from '../difficulty.js';
import {inspectState} from '../inspector-diagnostics.js';
import {startLocalAdministration} from '../local-polities.js';
import {maxFootholdLevel} from '../foothold.js';

function opening() {
  const state = configureStartingDifficulty(newGame('caesar'), 'expert', false, {localSeed: 137});
  const sites = state.regions.flatMap(region => region.localEntities || []);
  const city = sites.find(site => site.procedural && site.type === 'city_state');
  const village = sites.find(site => site.proceduralCityVillage);
  const host = state.regions.find(region => region.id === village.theater);
  const land = sites.find(site => site.type === 'wilderness');
  assert.ok(city && village && host && land);
  return {state, city, village, host, land};
}

function inspect(state) {
  const before = JSON.stringify(state);
  const results = inspectState(state);
  assert.equal(JSON.stringify(state) === before, true, 'inspection changed the saved state');
  return results;
}

const corruptions = [
  ['missing ID', 'duplicate-local-entity', ({city}) => {city.id = ''}],
  ['unknown controller', 'invalid-local-controller', ({city}) => {city.controller = 'not-a-faction'}],
  ['duplicate village', 'duplicate-local-entity', ({village, host}) => {host.localEntities.push(structuredClone(village))}],
  ['invalid point', 'invalid-local-geography', ({city}) => {city.coordinates = [null, 0]}],
  ['longitude out of range', 'invalid-local-geography', ({city}) => {city.coordinates = [-181, 40]}],
  ['latitude out of range', 'invalid-local-geography', ({city}) => {city.coordinates = [12, 91]}],
  ['missing ruler', 'invalid-generated-polity', ({city}) => {delete city.ruler}],
  ['negative population', 'invalid-generated-polity', ({city}) => {city.population = -1}],
  ['unrelated local title', 'invalid-local-sovereign', ({city, land}) => {city.legalSovereign = land.id}],
  ['missing legal faction', 'invalid-local-sovereign', ({city}) => {city.legalSovereign = 'missing'}],
  ['missing host', 'invalid-local-geography', ({village}) => {village.theater = 'missing'}],
  ['impossible levy', 'invalid-generated-polity', ({city}) => {city.militia = city.population}],
  ['mountain camp', 'invalid-foothold', ({land}) => {
    Object.assign(land.wilderness, {passability: 'impassable', settlement: 'none'});
    land.maxFootholdLevel = 0;
    land.foothold = {level: 1, owner: 'caesar', stockFood: 0};
  }],
  ['upgrade beyond local limit', 'invalid-foothold-project', ({village}) => {
    const level = maxFootholdLevel(village);
    village.foothold = {level, owner: 'caesar', stockFood: 0, project: {targetLevel: level + 1, actor: 'caesar', remaining: 1}};
  }],
  ['broken administration', 'invalid-local-administration-project', ({city}) => {
    city.administrationProject = {actor: 'missing', remaining: -2};
  }],
  ['unknown land classification', 'invalid-generated-wilderness', ({land}) => {land.wilderness.kind = 'unknown'}],
];

for (const [label, code, corrupt] of corruptions) {
  test('Inspector flags ' + label + ' without rewriting the campaign', () => {
    const fixture = opening();
    corrupt(fixture);
    assert.ok(inspect(fixture.state).some(item => item.code === code && item.path.includes('localEntities')), code);
  });
}

test('a local sponsor, occupied town and paid project paused without its garrison are valid', () => {
  const {state, village} = opening();
  assert.equal(village.legalSovereign, village.sponsor);
  assert.deepEqual(inspect(state), []);
  const region = state.regions.find(r => r.id === 'italiaN');
  const town = region.localEntities.find(t => t.id === 'ariminum');
  assert.equal(town.legalSovereign, 'senate');
  region.owner = 'caesar';
  Object.assign(town, {controller: 'caesar', militaryOccupier: 'caesar', administrativeStatus: 'occupied'});
  const legion = state.armies.find(a => a.owner === 'caesar' && a.men >= 1000);
  const previous = legion.region;
  legion.region = region.id;
  assert.equal(startLocalAdministration(state, town.id).ok, true);
  legion.region = previous;
  const issues = () => inspect(state).filter(x => x.path.includes('localEntities'));
  assert.deepEqual(issues(), []);
  town.administrationProject.remaining = 0;
  assert.ok(issues().some(x => x.code === 'invalid-local-administration-project'));
  town.administrationProject = {actor: 'senate', remaining: 1};
  assert.ok(issues().some(x => x.code === 'invalid-local-administration-project'));
});
