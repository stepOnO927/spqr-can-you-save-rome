import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,tick,army,region,upgradeSave} from '../engine.js';
import {fleet,advanceNaval} from '../naval.js';
import {easternRelay as setup} from '../tools/relay-journey.mjs';
const ship=s=>fleet(s,'senate-adriatic');
test('an AI convoy collects a disconnected field army, relays it and evacuates a repulsed landing after reload',()=>{
 let s=setup();
 const legs=new Set();
 let returned=false;
 for(let m=1;m<=13;m++){
  tick(s);
  s=upgradeSave(JSON.parse(JSON.stringify(s)));
  const f=ship(s),a=army(s,'italy');
  if(m===1)assert.equal(f.order.targetPort,'italiaS');
  if(a.move?.sea){
   assert.equal(a.move.transportFleetId,f.id);
   assert.equal(f.order.armyId,a.id);
   if(a.move.returning)returned=true;
   else legs.add(a.move.to);
  }
 }
 assert.deepEqual([...legs],['t082','t087']);
 assert.ok(returned);
 assert.equal(army(s,'italy').move,null);
 assert.equal(ship(s).port,'t082');
 assert.equal(army(s,'italy').region,ship(s).port);
});

test('a distant pickup requires an available field army, a funded route and no credible naval overmatch',()=>{
 for(const [name,change] of [
  ['war ended',s=>s.wars=[]],
  ['crew',s=>ship(s).sailors=1],
  ['garrison',s=>army(s,'italy').aiGarrisonRegion='italiaS'],
  ['land front',s=>region(s,'roma').owner='egypt'],
  ['second leg not funded',s=>s.factions.senate.treasury=35],
  ['reported enemy',s=>s.naval.intel.senate={enemy:{owner:'egypt',zone:'adriatic',year:s.year,month:s.month,source:'recon',range:[7,11],confidence:'high'}}],
  ['another convoy en route',s=>s.naval.fleets.push({...structuredClone(ship(s)),id:'relief',order:{kind:'return',targetPort:'italiaS',target:'italiaS',path:['ionian','adriatic']},port:null})]
 ]){
  const s=setup();change(s);
  advanceNaval(s);
  assert.notEqual(ship(s).order?.targetPort,'italiaS',name);
 }
});

test('a local transport without enough sailors does not prevent dispatch of a seaworthy relief ship',()=>{
 const s=setup();
 s.naval.fleets.push({...structuredClone(ship(s)),id:'stranded',port:'italiaS',zone:'adriatic',sailors:1});
 advanceNaval(s);
 assert.equal(ship(s).order?.targetPort,'italiaS');
});

test('a short Gallic land approach does not pull the Adriatic patrol across four zones, but a local convoy can stage',()=>{
 for(const distant of [true,false]){
  const s=newGrandGame('parthia'),f=ship(s);
  Object.assign(army(s,'spain'),{region:'t060',men:5200});
  if(!distant){
   region(s,'narbo').owner='senate';
   Object.assign(f,{port:'narbo',zone:'western'});
  }
  advanceNaval(s);
  if(distant)assert.equal(f.order?.kind,'patrol');
  else assert.equal(f.order?.targetPort,'t060');
 }
});
test('the patrol left on station can fight the displaced reserve before it sails for Massilia',()=>{
 const s=newGrandGame('parthia');s.seed=503;
 for(let i=0;i<7;i++)tick(s);
 const f=fleet(s,'caesar-adriatic');
 const contact=s.naval.reports.find(r=>r.kind==='battle'&&r.participants.includes(f.id)&&r.participants.includes(ship(s).id));
 assert.ok(contact);
 assert.equal(contact.zone,'adriatic');
 assert.equal(f.hull,92-contact.damage[f.id]);
 assert.ok(contact.damage[f.id]>0);
 assert.equal(f.order.kind,'return');
 assert.equal(f.order.targetPort,'t044');
});
