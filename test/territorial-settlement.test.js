import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame, tick, forecastEconomy, projectTaxPath, upgradeSave} from '../engine.js?v=world-main-merge-1';
import {transferTerritory} from '../territory.js';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {validPlayableCampaign} from '../local-campaign-save.js?v=world-main-merge-1';

function campaign(seed = 3) {
  const s = configureStartingDifficulty(newGame('egypt', {eurasia: true, seed}), 'expert', false, {localSeed: seed});
  s.wars = [];
  return s;
}

function reload(s) {
  const raw = JSON.parse(JSON.stringify(s));
  assert.ok(validPlayableCampaign(raw));
  return upgradeSave(raw);
}

const balances = f => [f.food, f.treasury, f.manpower, f.stability];

test('loss of the last theater settles the shortage immediately without transferring it to the victor', () => {
  const s = campaign();
  const f = s.factions.puli;
  const victor = balances(s.factions.senate);
  f.food = -1;
  const [, gold, manpower, stability] = balances(f);
  assert.ok(transferTerritory(s, 'puli', 'senate').ok);
  assert.deepEqual(balances(f), [0, gold, manpower, stability]);
  assert.deepEqual(balances(s.factions.senate), victor);
  assert.equal(s.regions.find(r => r.id === 'puli').legalSovereign, 'puli');
});

test('a saved court without land or troops stops paying for a past shortage and resumes on restoration', () => {
  let s = campaign();
  s.armies = s.armies.filter(a => a.owner !== 'puli');
  assert.ok(transferTerritory(s, 'puli', 'senate').ok);
  Object.assign(s.factions.puli, {food: -1, treasury: 1, manpower: 1700, stability: 62});
  s = reload(s);
  const expected = [0, 1, 1700, 62];
  assert.deepEqual(balances(s.factions.puli), expected);
  assert.deepEqual(forecastEconomy(s, 'puli'), {food: 0, treasury: 0, manpower: 0});
  for (const row of projectTaxPath(s, 'puli'))
    assert.deepEqual([row.food, row.treasury, row.manpower], [0, 0, 0]);
  tick(s);
  assert.deepEqual(balances(reload(s).factions.puli), expected);
  assert.ok(transferTerritory(s, 'puli', 'puli', 'restoration').ok);
  const forecast = forecastEconomy(s, 'puli');
  assert.ok(forecast.food > 0 && forecast.manpower > 0);
  tick(s);
  assert.equal(s.factions.puli.food, forecast.food);
  assert.equal(s.factions.puli.manpower, expected[2] + forecast.manpower);
});

test('a surviving field army consumes real reserves, takes losses and cannot carry negative grain', () => {
  const s = campaign();
  const f = s.factions.puli, guard = s.armies.find(a => a.owner === 'puli');
  Object.assign(f, {food: 1, treasury: 12});
  guard.men = 2400;
  assert.ok(transferTerritory(s, 'puli', 'senate', 'peaceful').ok);
  const before = balances(f);
  const quote = forecastEconomy(s, 'puli');
  assert.deepEqual([quote.food, quote.treasury, quote.manpower], [-1, -2, -170]);
  const rows = projectTaxPath(s, 'puli', 'normal', 2);
  assert.deepEqual(rows.map(r => [r.food, r.treasury, r.manpower]), [[-1, -2, -170], [0, -2, -170]]);
  assert.deepEqual(balances(f), before);
  tick(s);
  assert.deepEqual(balances(f), [0, 10, before[2] - 170, before[3] - 3]);
  assert.ok(guard.men > 0 && guard.men < 2400);
  assert.equal(reload(s).factions.puli.food, 0);
});

test('losing the last province preserves real reserves and pauses administrative expenses', () => {
  const s = campaign();
  const f = s.factions.puli;
  const before = balances(f);
  const slots = s.inventions.puli.slots;
  slots[Object.keys(slots)[0]] = 2;
  s.armies = s.armies.filter(a => a.owner !== 'puli');
  assert.ok(transferTerritory(s, 'puli', 'senate', 'peaceful').ok);
  assert.deepEqual(balances(f), before);
  assert.equal(forecastEconomy(s, 'puli').treasury, 0);
  tick(s);
  assert.deepEqual(balances(f), before);
});

test('an occupied province no longer supplies the old owner, but the remaining provinces still settle', () => {
  const s = campaign();
  const f = s.factions.parthia;
  s.armies = s.armies.filter(a => a.owner !== 'parthia');
  f.food = -18;
  assert.ok(transferTerritory(s, 'parthia', 'han').ok);
  assert.equal(f.food, 0);
  const quote = forecastEconomy(s, 'parthia');
  assert.ok(quote.manpower > 0);
  const before = f.manpower;
  tick(s);
  assert.equal(f.manpower, before + quote.manpower);
  assert.ok(f.food >= 0);
});

test('a realm that still controls its territories keeps its existing famine and debt rules', () => {
  const s = campaign();
  Object.assign(s.factions.shanshan, {food: -12, treasury: -5});
  assert.deepEqual(balances(reload(s).factions.shanshan), balances(s.factions.shanshan));
  assert.ok(forecastEconomy(s, 'shanshan').manpower < 0);
});

test('a fighting court with a remaining tax base cannot cancel army upkeep by losing one province', () => {
  const s = campaign();
  const f = s.factions.parthia;
  f.food = -6;
  assert.ok(transferTerritory(s, 'merv', 'han').ok);
  assert.ok(s.armies.some(a => a.owner === 'parthia' && a.men > 0));
  assert.equal(f.food, -6);
  assert.ok(forecastEconomy(s, 'parthia').manpower < 0);
  assert.equal(reload(s).factions.parthia.food, -6);
});

test('a succession dispute alone does not cancel the parent court’s deficit', () => {
  const s = campaign();
  s.armies = s.armies.filter(a => a.owner !== 'parthia');
  s.factions.parthia.food = -6;
  assert.ok(transferTerritory(s, 'media', 'rebels', 'secession').ok);
  assert.equal(s.factions.parthia.food, -6);
  assert.ok(forecastEconomy(s, 'parthia').manpower < 0);
});

test('expert expedition replays settle Puli on capture and stay settled across annual saves', () => {
  for (const seed of [3, 4]) {
    let s = campaign(seed);
    s.wars = [['senate', 'puli']];
    let lost, monthsWithoutLand = 0;
    for (let m = 1; m <= 120; m++) {
      tick(s);
      if (!s.regions.some(r => r.owner === 'puli')) {
        monthsWithoutLand++;
        assert.ok(!s.armies.some(a => a.owner === 'puli' && a.men > 0));
        const f = s.factions.puli;
        assert.equal(f.food, 0, `seed ${seed}, month ${m}, before reload`);
        lost ??= [f.manpower, f.stability];
        assert.deepEqual([f.manpower, f.stability], lost);
      }
      if (m % 12 === 0) {
        s = reload(s);
        if (lost) assert.equal(s.factions.puli.food, 0);
      }
    }
    assert.ok(monthsWithoutLand >= 12, `seed ${seed} did not cover a full year after capture`);
  }
});
