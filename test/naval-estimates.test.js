import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,upgradeSave} from '../engine.js';
import {orderFleet,advanceNaval,reportedHostileFleets} from '../naval.js';

function sighting(count,trained){
 const s=newGrandGame('senate');
 const scout=s.naval.fleets.find(f=>f.id==='senate-adriatic');
 const enemy=s.naval.fleets.find(f=>f.id==='caesar-adriatic');
 scout.ships={light:3};scout.sailors=240;
 enemy.port=null;enemy.ships={trireme:count};enemy.sailors=count*180;
 s.seed=1;
 if(trained)s.development.senate.slots.diplomacy[0]='maritime-intelligence';
 assert.ok(orderFleet(s,'senate',scout.id,'recon','adriatic').ok);
 advanceNaval(s);
 const report=reportedHostileFleets(s,'senate').find(r=>r.id===enemy.id);
 assert.equal(report?.source,'recon');
 assert.deepEqual(upgradeSave(JSON.parse(JSON.stringify(s))).naval.intel.senate[enemy.id],s.naval.intel.senate[enemy.id]);
 return report;
}

test('distinct hostile forces can yield identical total and warship observations, including trained scouts',()=>{
 for(const trained of [false,true]){
  const first=sighting(4,trained);
  for(const count of [5,6])assert.deepEqual(sighting(count,trained),first);
  assert.deepEqual(first.range,trained?[4,6]:[1,6]);
  assert.deepEqual(first.warshipRange,trained?[4,6]:[0,6]);
 }
});

test('cross-checking ordinary and trained sightings never narrows a trained ship band',()=>{
 for(let count=1;count<=18;count++){
  const plain=sighting(count,false),trained=sighting(count,true);
  for(const key of ['range','warshipRange']){
   const [min,max]=trained[key];
   assert.ok(min<=count&&count<=max&&max-min>=2);
   assert.ok(plain[key][0]<=min&&plain[key][1]>=max);
  }
 }
});
