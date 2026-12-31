import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame} from '../engine.js';
import {advanceExpeditionSupply,armyExpeditionSupply,validSeaSupplyCargo} from '../expedition-supply.js';

function landing(){
  const s=newGame('senate'), a=s.armies.find(x=>x.id==='pompey');
  a.region='sicilia';
  const coast=s.regions.find(x=>x.id===a.region);
  coast.administrativeStatus='occupied';
  s.armies=[a];
  assert.equal(armyExpeditionSupply(s,a).status,'maritime_supply');
  return {s,a,coast,f:s.factions.senate};
}
test('no shipment is charged to an army marching off the island',()=>{
  const {s,a,f}=landing(),before=[f.food,f.treasury];
  a.move={to:'italiaS',remaining:2};
  a.fieldRations=a.men;
  advanceExpeditionSupply(s);
  assert.deepEqual([f.food,f.treasury],before);
  assert.equal(a.seaSupplyCargo?.shipments.length||0,0);
  assert.equal(a.fieldRations,0);
  assert.equal(a.expeditionSupply.basis,'field_rations');
  a.move=null;
  s.month++;
  advanceExpeditionSupply(s);
  assert.ok(f.food<before[0]&&f.treasury<before[1]);
  assert.ok(validSeaSupplyCargo(s,a));
});
test('partial local supply uses a finite store exactly once before strain resumes',()=>{
  const {s,a,coast}=landing();coast.supply=0;
  assert.equal(armyExpeditionSupply(s,a).status,'partial');
  a.fieldRations=a.men+57;
  advanceExpeditionSupply(s);
  assert.equal(a.expeditionSupply.status,'full');
  assert.equal(a.fieldRations,57);
  const snapshot=JSON.stringify(s);
  advanceExpeditionSupply(s);
  assert.equal(JSON.stringify(s),snapshot);
  s.month++;
  advanceExpeditionSupply(s);
  assert.equal(a.expeditionSupply.status,'partial');
  assert.equal(a.fieldRations,57);
});
