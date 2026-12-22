import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,region,upgradeSave} from '../engine.js';
import {localEntity,localEntityRevenue,localSiegeQuote,besiegeLocalEntity,advanceLocalEntities} from '../local-polities.js';
import {startupDiagnostics} from '../inspector-diagnostics.js';

test('Utica is a sourced African city objective without a second theater levy or retrospective save backfill',()=>{
 const state=newGame('caesar'),city=localEntity(state,'utica');
 assert.equal(city.type,'roman_town');
 assert.equal(city.theater,'africa');
 assert.equal(city.controller,'senate');
 assert.equal(city.legalSovereign,'senate');
 assert.equal(city.administrativeStatus,'integrated');
 assert.equal(city.spatialAccuracy,'approximate_site_point');
 assert.equal(city.coordinateSource,'https://pleiades.stoa.org/places/315248');
 assert.match(city.description[0],/Punic-origin.*49 BCE.*gameplay estimates.*not.*Roman colony/);
 assert.equal(region(state,'africa').owner,'senate');
 const income=localEntityRevenue(state,'senate'),old=structuredClone(state);
 region(old,'africa').localEntities=region(old,'africa').localEntities.filter(entity=>entity.id!=='utica');
 assert.equal(localEntityRevenue(old,'senate'),income);
 assert.equal(localEntity(upgradeSave(old),'utica'),null);
 assert.deepEqual(localEntity(upgradeSave(structuredClone(state)),'utica'),city);
 assert.equal(startupDiagnostics(state).fatal.length,0);
});

test('a field army can take Utica while Africa and its legal title remain separate',()=>{
 const state=newGame('caesar'),city=localEntity(state,'utica');
 const army=state.armies.find(unit=>unit.id==='xiii');
 army.region='africa';
 assert.equal(localSiegeQuote(state,city.id,army.id).ok,true);
 assert.equal(besiegeLocalEntity(state,city.id,army.id).ok,true);
 for(let month=0;month<8&&city.controller!=='caesar';month++)advanceLocalEntities(state);
 assert.equal(city.controller,'caesar');
 assert.equal(city.legalSovereign,'senate');
 assert.equal(region(state,'africa').owner,'senate');
 assert.equal(city.militaryOccupier,'caesar');
 assert.deepEqual(localEntity(upgradeSave(structuredClone(state)),'utica'),city);
 assert.equal(startupDiagnostics(state).fatal.length,0);
});
