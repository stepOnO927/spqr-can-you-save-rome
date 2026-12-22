import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame, tick, region, upgradeSave} from '../engine.js';
import {transferTerritory} from '../territory.js';
import {localEntity, localEntityRevenue, localSubmissionQuote, offerLocalSubmission, advanceLocalEntities, localSiegeQuote, besiegeLocalEntity, startLocalAdministration} from '../local-polities.js';
import {startupDiagnostics} from '../inspector-diagnostics.js';
import {configureStartingDifficulty} from '../difficulty.js';

test('ten sourced Italian towns retain local control in their functional theaters', () => {
  const state = newGame('caesar');
  for (const id of ['ariminum', 'iguvium', 'auximum', 'cingulum', 'asculum', 'firmum', 'corfinium', 'sulmo', 'capua', 'brundisium']) {
    const town = localEntity(state, id);
    assert.equal(town.type, 'roman_town');
    assert.equal(town.controller, 'senate');
    assert.equal(town.legalSovereign, 'senate');
    assert.ok(town.source.includes('/Caesar/Civil_Wars/1A'));
    assert.ok(Array.isArray(town.coordinates));
  }
  assert.equal(localEntity(state,'iguvium').coordinateSource,'https://pleiades.stoa.org/places/413174');
  assert.equal(localEntity(state,'auximum').coordinateSource,'https://pleiades.stoa.org/places/413045');
  assert.equal(localEntity(state,'cingulum').coordinateSource,'https://pleiades.stoa.org/places/413082');
  assert.equal(localEntity(state,'asculum').coordinateSource,'https://pleiades.stoa.org/places/413036');
  assert.equal(localEntity(state,'firmum').coordinateSource,'https://imperium.ahlfeldt.se/places/15297.html');
  assert.equal(localEntity(state,'corfinium').coordinateSource,'https://pleiades.stoa.org/places/413105');
  assert.equal(localEntity(state,'sulmo').coordinateSource,'https://imperium.ahlfeldt.se/places/16755.html');
  assert.match(localEntity(state,'sulmo').description[0],/Civil Wars I\.18/);
  assert.equal(localEntity(state,'iguvium').theater,'italiaN');
  assert.equal(localEntity(state,'auximum').theater,'picenum');
  assert.equal(localEntity(state,'cingulum').theater,'picenum');
  assert.equal(localEntity(state,'asculum').theater,'picenum');
  assert.equal(localEntity(state,'firmum').theater,'picenum');
  assert.equal(localEntity(state,'corfinium').theater,'italiaS');
  assert.equal(localEntity(state,'sulmo').theater,'italiaS');
  assert.equal(state.regions.length, 25);
  assert.equal(startupDiagnostics(state).fatal.length, 0);
});

test('Narbo Martius is an active sourced Roman colony while Massilia remains separate', () => {
  const state = newGame('caesar'), town = localEntity(state, 'narbo-martius');
  assert.equal(town.type, 'roman_town');
  assert.equal(town.historical, true);
  assert.equal(town.theater, 'narbo');
  assert.equal(town.controller, 'caesar');
  assert.equal(town.legalSovereign, 'caesar');
  assert.equal(town.administrativeStatus, 'integrated');
  assert.equal(town.source, 'https://academic.oup.com/edited-volume/61673/chapter-abstract/549685337');
  assert.equal(town.coordinateSource, 'https://imperium.ahlfeldt.se/places/156.html');
  assert.match(town.description[0], /militia, stores and outpost capacity are game estimates/);
  assert.equal(region(state, 'narbo').owner, 'caesar');
  assert.equal(localEntity(state, 'massilia').controller, 'massilia');
  const income = localEntityRevenue(state, 'caesar');
  const old = structuredClone(state);
  region(old, 'narbo').localEntities = region(old, 'narbo').localEntities.filter(entity => entity.id !== town.id);
  assert.equal(localEntityRevenue(old, 'caesar'), income, 'the theater tax already includes the colony');
  assert.equal(localEntity(upgradeSave(old), town.id), null, 'older saves keep their actual modeled towns');
  assert.deepEqual(localEntity(upgradeSave(structuredClone(state)), town.id), town);
  assert.equal(startupDiagnostics(state).fatal.length, 0);
});

test('Dyrrhachium is a sourced Adriatic port without a second Epirus tax', () => {
  const state = newGame('caesar'), port = localEntity(state, 'dyrrhachium');
  assert.equal(port.type, 'roman_town');
  assert.equal(port.theater, 'epirus');
  assert.equal(port.controller, 'senate');
  assert.equal(port.legalSovereign, 'senate');
  assert.equal(port.administrativeStatus, 'integrated');
  assert.equal(port.source, 'https://academic.oup.com/edited-volume/61673/chapter-abstract/548753572');
  assert.equal(port.coordinateSource, 'https://imperium.ahlfeldt.se/places/16902.html');
  assert.match(port.description[0], /Pompey made it his main base in 48 BCE/);
  assert.equal(region(state, 'epirus').owner, 'senate');
  const income = localEntityRevenue(state, 'senate'), old = structuredClone(state);
  region(old, 'epirus').localEntities = region(old, 'epirus').localEntities.filter(entity => entity.id !== port.id);
  assert.equal(localEntityRevenue(old, 'senate'), income);
  assert.equal(localEntity(upgradeSave(old), port.id), null);
  assert.deepEqual(localEntity(upgradeSave(structuredClone(state)), port.id), port);
  assert.equal(startupDiagnostics(state).fatal.length, 0);
});

test('Salona is a separate Illyrian port objective with bounded local control', () => {
  const state = newGame('caesar'), port = localEntity(state, 'salona');
  assert.equal(port.type, 'roman_town');
  assert.equal(port.theater, 'illyricum');
  assert.equal(port.controller, 'senate');
  assert.equal(port.legalSovereign, 'senate');
  assert.equal(port.sourceLabel[0], 'Caesar, Civil Wars III.9');
  assert.equal(port.coordinateSource, 'https://imperium.ahlfeldt.se/places/10939.html');
  assert.match(port.description[0], /49 BCE opening allegiance.*game estimates/);
  assert.match(port.description[0], /not.*Roman colony/);
  const income = localEntityRevenue(state, 'senate'), old = structuredClone(state);
  region(old, 'illyricum').localEntities = region(old, 'illyricum').localEntities.filter(entity => entity.id !== port.id);
  assert.equal(localEntityRevenue(old, 'senate'), income);
  assert.equal(localEntity(upgradeSave(old), port.id), null);
  assert.deepEqual(localEntity(upgradeSave(structuredClone(state)), port.id), port);
  const army = state.armies.find(unit => unit.id === 'xiii');
  army.region = 'illyricum';
  assert.equal(localSiegeQuote(state, port.id, army.id).ok, true);
  assert.equal(besiegeLocalEntity(state, port.id, army.id).ok, true);
  for (let month = 0; month < 3; month++) advanceLocalEntities(state);
  assert.equal(port.controller, 'caesar');
  assert.equal(port.legalSovereign, 'senate');
  assert.equal(region(state, 'illyricum').owner, 'senate');
  assert.equal(startupDiagnostics(state).fatal.length, 0);
});

test('Aquileia is a sourced Cisalpine town without extra theater tax or old-save backfill', () => {
  const state = newGame('caesar'), town = localEntity(state, 'aquileia');
  assert.equal(town.type, 'roman_town');
  assert.equal(town.theater, 'cisalpine');
  assert.equal(town.controller, 'caesar');
  assert.equal(town.legalSovereign, 'caesar');
  assert.equal(town.sourceLabel[0], 'Caesar, Gallic War I.10');
  assert.equal(town.coordinateSource, 'https://imperium.ahlfeldt.se/places/1468.html');
  assert.match(town.description[0], /49 BCE opening allegiance.*gameplay estimates/);
  const income = localEntityRevenue(state, 'caesar'), old = structuredClone(state);
  region(old, 'cisalpine').localEntities = region(old, 'cisalpine').localEntities.filter(entity => entity.id !== town.id);
  assert.equal(localEntityRevenue(old, 'caesar'), income);
  assert.equal(localEntity(upgradeSave(old), town.id), null);
  assert.deepEqual(localEntity(upgradeSave(structuredClone(state)), town.id), town);
  const senateArmy = state.armies.find(unit => unit.owner === 'senate' && unit.men > 0);
  senateArmy.region = 'cisalpine';
  assert.equal(localSiegeQuote(state, town.id, senateArmy.id, 'senate').ok, true);
  assert.equal(besiegeLocalEntity(state, town.id, senateArmy.id, 'senate').ok, true);
  for (let month = 0; month < 3; month++) advanceLocalEntities(state);
  assert.equal(town.controller, 'senate');
  assert.equal(town.legalSovereign, 'caesar');
  assert.equal(region(state, 'cisalpine').owner, 'caesar');
  assert.equal(startupDiagnostics(state).fatal.length, 0);
});

test('a Roman town can submit after host conquest without surrendering legal title', () => {
  const state = newGame('caesar'), town = localEntity(state, 'ariminum');
  transferTerritory(state, 'italiaN', 'caesar');
  state.armies.find(army => army.id === 'xiii').region = 'italiaN';
  town.seed = 0;
  assert.equal(localSubmissionQuote(state, town.id).ok, true);
  const treasury = state.factions.caesar.treasury;
  assert.equal(offerLocalSubmission(state, town.id).ok, true);
  assert.equal(state.factions.caesar.treasury, treasury - 6);
  advanceLocalEntities(state); advanceLocalEntities(state);
  assert.equal(town.controller, 'caesar');
  assert.equal(town.legalSovereign, 'senate');
  assert.equal(town.administrativeStatus, 'occupied');
  assert.equal(region(state, 'italiaN').owner, 'caesar');
  assert.equal(startLocalAdministration(state, town.id).ok, true);
});

test('Picene civic sympathy improves, but does not guarantee, a delayed Caesarian submission', () => {
  const decide = (id, seed) => {
    const state = newGame('caesar'), town = localEntity(state, id);
    transferTerritory(state, town.theater, 'caesar');
    state.armies.find(army => army.id === 'xiii').region = town.theater;
    town.seed = seed;
    assert.equal(offerLocalSubmission(state, id).ok, true);
    advanceLocalEntities(state); advanceLocalEntities(state);
    return {controller: town.controller, legalSovereign: town.legalSovereign};
  };
  assert.equal(decide('ariminum', 1100).controller, 'senate');
  assert.deepEqual(decide('auximum', 1100), {controller: 'caesar', legalSovereign: 'senate'});
  assert.equal(decide('auximum', 1700).controller, 'senate');
  assert.deepEqual(decide('cingulum', 1100), {controller: 'caesar', legalSovereign: 'senate'});
  assert.equal(decide('cingulum', 1700).controller, 'senate');
  assert.deepEqual(decide('asculum', 1100), {controller: 'caesar', legalSovereign: 'senate'});
  assert.equal(decide('asculum', 1700).controller, 'senate');
  assert.deepEqual(decide('sulmo', 1100), {controller: 'caesar', legalSovereign: 'senate'});
});

test('Roman town decisions receive a campaign seed and retain it through save loading', () => {
  const first = configureStartingDifficulty(newGame('caesar'), 'standard', false, {localSeed: 15});
  const second = configureStartingDifficulty(newGame('caesar'), 'standard', false, {localSeed: 16});
  const seed = localEntity(first, 'auximum').seed;
  assert.notEqual(seed, localEntity(second, 'auximum').seed);
  assert.equal(localEntity(upgradeSave(JSON.parse(JSON.stringify(first))), 'auximum').seed, seed);
});

test('Picene local objectives do not count their theater tax twice', () => {
  const state = newGame('caesar'), withTown = localEntityRevenue(state, 'senate');
  const picenum = region(state, 'picenum');
  picenum.localEntities = picenum.localEntities.filter(entity => !['auximum','cingulum','asculum','firmum'].includes(entity.id));
  assert.equal(localEntityRevenue(state, 'senate'), withTown);
});

test('a real army can besiege a hostile port town without annexing the host theater', () => {
  const state = newGame('caesar'), town = localEntity(state, 'brundisium'), army = state.armies.find(unit => unit.id === 'xiii');
  army.region = 'italiaS';
  const men = army.men;
  assert.equal(localSiegeQuote(state, town.id, army.id).ok, true);
  assert.equal(besiegeLocalEntity(state, town.id, army.id).ok, true);
  for (let month = 0; month < 3; month++) advanceLocalEntities(state);
  assert.equal(town.controller, 'caesar');
  assert.equal(town.legalSovereign, 'senate');
  assert.equal(region(state, 'italiaS').owner, 'senate');
  assert.ok(army.men < men);
});

test('AI may seek local submission through the same delayed offer', () => {
  const state = newGame('senate'), town = localEntity(state, 'ariminum');
  transferTerritory(state, 'italiaN', 'caesar');
  state.armies.find(army => army.id === 'xiii').region = 'italiaN';
  state.month = 2;
  tick(state);
  assert.equal(town.pending?.proposal, 'submission');
  assert.equal(town.pending?.actor, 'caesar');
});
