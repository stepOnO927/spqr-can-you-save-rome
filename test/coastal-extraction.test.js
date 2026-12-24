import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,army,region,tick,upgradeSave,knowledgeTrade} from '../engine.js';
import {coastalExtraction,fleet} from '../naval.js';
import {ancona} from '../tools/ancona.mjs';

const base=ancona();
function trade(){
 const s=structuredClone(base);
 assert.equal(knowledgeTrade(s,'parthia','caesar','material','port-facilities').price,42);
 return s;
}
test('an isolated field command needs a funded open route and credible naval cover',()=>{
 const plan=s=>coastalExtraction(s,army(s,'xiii'));
 assert.equal(plan(base),undefined,'refit, fare and active pay exceed the treasury');
 const s=trade();
 assert.equal(plan(s).to,'cisalpine');
 for(const reason of ['escort','garrison','large','road','block','crew','stores','player','busy','reinforced']){
  const run=structuredClone(s),unit=army(run,'xiii'),ship=fleet(run,'caesar-adriatic');
  if(reason==='escort')run.naval.intel.caesar={foe:{owner:'senate',zone:'adriatic',year:run.year,month:run.month,source:'recon',range:[10,12],confidence:'high'}};
  if(reason==='garrison')unit.aiGarrisonRegion=unit.region;
  if(reason==='large')unit.men=4000;
  if(reason==='road')region(run,'italiaN').owner='caesar';
  if(reason==='block')region(run,'cisalpine').owner='senate';
  if(reason==='crew')ship.sailors=1;
  if(reason==='stores')ship.supply=20;
  if(reason==='player')run.player='caesar';
  if(reason==='busy')ship.order={kind:'supply',cargo:5};
  if(reason==='reinforced')Object.assign(army(run,'viii'),{region:'t013',move:null,men:3000});
  assert.equal(plan(run),undefined,reason);
 }
});

test('a negotiated sale pays for a real refit, pickup and crossing without a scripted order',()=>{
 let s=trade();
 for(const [i,cash] of [63,61,59,36,27,18].entries()){
  tick(s);
  const unit=army(s,'xiii'),ship=fleet(s,'caesar-adriatic');
  assert.equal(s.factions.caesar.treasury,cash);
  if(i<2)assert.equal(ship.mobilizing,2-i);
  if(i===2)assert.equal(ship.order.targetPort,'t013');
  if(i===3||i===4){
   assert.equal(unit.move.transportFleetId,ship.id);
   assert.equal(ship.order.armyId,unit.id);
   assert.equal(unit.men,2986);
  }
  if(i===5){
   assert.equal(unit.region,'cisalpine');
   assert.equal(ship.port,unit.region);
   assert.equal(unit.men+unit.reconPending.loss,2986);
  }
  s=upgradeSave(structuredClone(s));
 }
});

test('a threatened port keeps enough for extraction without player purchases',()=>{
 let s=newGrandGame('parthia');s.seed=12345;
 for(let month=1;month<=15;month++){
  tick(s);
  const a=army(s,'xiii'),f=fleet(s,'caesar-adriatic');
  assert.ok(s.factions.caesar.treasury>=0);
  if(month===7)assert.equal(a.region,'t013');
  if(month===8)assert.equal(f.mobilizing,2);
  if(month===10)assert.equal(f.order.targetPort,a.region);
  if(month===11||month===12){
   assert.equal(a.move.transportFleetId,f.id);
   assert.equal(f.order.armyId,a.id);
   assert.equal(a.men,2986);
  }
  if(month===13){
   assert.equal(a.region,'cisalpine');
   assert.equal(f.port,a.region);
   assert.ok(f.reserve);
  }
  if(month%6===0||month===8||month===11)s=upgradeSave(JSON.parse(JSON.stringify(s)));
 }
});
