import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {localEntity,localContactQuote,offerLocalContact,localSiegeQuote,besiegeLocalEntity,advanceLocalEntities} from '../local-polities.js';
import {inspectState} from '../inspector-diagnostics.js?v=world-main-merge-1';

test('Ituraean Chalcis is a separate historical local court with an uncertain regional anchor',()=>{
 const state=newGame('senate'),court=localEntity(state,'chalcis');
 assert.equal(court.type,'microstate');
 assert.equal(court.controller,'chalcis');
 assert.equal(court.legalSovereign,'chalcis');
 assert.equal(court.ruler.id,'chalcis-ptolemy-mennaeus');
 assert.equal(court.spatialAccuracy,'uncertain_regional_anchor');
 assert.match(court.description[0],/unlocated|not been securely located/);
 assert.equal(state.regions.find(region=>region.id==='syria').owner,'senate');
 assert.equal(state.regions.some(region=>region.id==='chalcis'),false);
 assert.equal(inspectState(state).filter(item=>item.code.startsWith('invalid-local')).length,0);
 assert.deepEqual(localEntity(upgradeSave(structuredClone(state)),'chalcis'),court);
 const oldSave=structuredClone(state);oldSave.regions.find(region=>region.id==='syria').localEntities=oldSave.regions.find(region=>region.id==='syria').localEntities.filter(entity=>entity.id!=='chalcis');
 assert.equal(localEntity(upgradeSave(oldSave),'chalcis'),null);
});

test('Chalcis varies its bounded campaign strength by difficulty while keeping its identity',()=>{
 const keys=['population','militia','treasury','food','fort','strategy'];
 let previous=null;
 for(const difficulty of ['travel','beginner','standard','hard','expert']){
  const state=configureStartingDifficulty(newGame('senate'),difficulty,false,{localSeed:147});
  const court=localEntity(state,'chalcis');
  assert.equal(court.ruler.id,'chalcis-ptolemy-mennaeus');
  for(const key of keys)assert.ok(Number.isInteger(court[key])&&court[key]>=0,`${difficulty} ${key}`);
  if(previous)for(const key of keys)assert.ok(court[key]>=previous[key],`${difficulty} ${key}`);
  assert.deepEqual(localEntity(upgradeSave(structuredClone(state)),'chalcis'),court);
  previous=court;
 }
});

test('Chalcis accepts a delayed access request or a local siege without annexing Syria',()=>{
 const state=newGame('senate'),court=localEntity(state,'chalcis');
 assert.equal(localContactQuote(state,court.id,'senate','access').ok,true);
 assert.equal(offerLocalContact(state,court.id,'senate','access').ok,true);
 assert.equal(court.pending?.remaining,2);
 court.pending=null;
 const army=state.armies.find(unit=>unit.owner==='senate');army.region='syria';army.move=null;
 assert.equal(localSiegeQuote(state,court.id,army.id,'senate').ok,true);
 assert.equal(besiegeLocalEntity(state,court.id,army.id,'senate').ok,true);
 for(let i=0;i<4&&court.controller==='chalcis';i++){state.month++;advanceLocalEntities(state)}
 assert.equal(court.controller,'senate');
 assert.equal(court.legalSovereign,'chalcis');
 assert.equal(state.regions.find(region=>region.id==='syria').owner,'senate');
});
