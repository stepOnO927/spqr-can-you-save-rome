import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,upgradeSave,diplomacy,isAllied,tick} from '../engine.js?v=world-main-merge-1';
import {initializeExperience} from '../experience.js?v=first-play-polish-4';
import {advanceCourts,answerCourt,councilState,tryInterdiction} from '../rival-courts.js';
import {join,order} from '../living.js';
const month=s=>{if(++s.month===13){s.year++;s.month=1}advanceCourts(s,diplomacy)};
const due=(s,kind)=>s.courtsAI.pending.find(v=>v.kind===kind)?.id;

test('both grain offers use existing stores, survive reload and settle just once',()=>{
 for(const [p,donor] of [['caesar','egypt'],['han','shanshan']]){
  const s=newGame(p);initializeExperience(s);tick(s);tick(s);
  const id=due(s,'aid'),f=s.factions[p],source=s.factions[donor],before=[source.food,f.food];
  assert.ok(answerCourt(s,id,'accept'));
  assert.deepEqual([source.food,f.food],[before[0]-18,before[1]+18]);
  assert.equal(answerCourt(s,id,'accept'),false);
  const copy=structuredClone(s);upgradeSave(copy);
  const a=copy.factions[p],b=copy.factions[donor],cash=[a.treasury,b.treasury];
  month(copy);month(copy);assert.ok(copy.courtsAI.loan);
  month(copy);advanceCourts(copy,diplomacy);
  assert.deepEqual([a.treasury,b.treasury],[cash[0]-8,cash[1]+8]);assert.equal(copy.courtsAI.loan,undefined);
 }
});
test('empty stores, default and peace do not mint supplies',()=>{
 const s=newGame('caesar');councilState(s);month(s);
 const id=due(s,'aid');s.factions.egypt.food=17;
 assert.equal(answerCourt(s,id,'accept'),false);
 s.factions.egypt.food=36;assert.ok(answerCourt(s,id,'accept'));s.factions.caesar.treasury=0;
 month(s);month(s);month(s);assert.equal(s.relations['caesar:egypt'],-12);
});
test('unreported routes cannot be raided; guards, patrol and failed defense settle differently',()=>{
 for(const scenario of ['guard','paid','lost','peace']){
  const s=newGame('caesar');councilState(s);month(s);month(s);
  const a=s.armies.find(a=>a.id==='italy'),to=s.regions.find(r=>r.id==='cisalpine');
  a.morale=80;
  const food=s.factions.senate.food,own=s.factions.caesar;
  assert.equal(tryInterdiction(s,a,[]),false);
  assert.ok(tryInterdiction(s,a,[to]));assert.equal(s.factions.senate.food,food-3);
  assert.equal(tryInterdiction(s,a,[to]),false);
  if(scenario!=='guard')s.armies.find(a=>a.id==='xiii').region='gaul';
  if(scenario==='paid')assert.ok(answerCourt(s,due(s,'raid'),'patrol'));
  if(scenario==='peace')s.wars=[];
  join(s);assert.ok(order(s,'escort',{i:1,g:0}));
  const before=own.food;month(s);
  assert.equal(own.food,before-(scenario==='lost'?9:0));
  assert.equal(s.living.convoy.health,scenario==='lost'?82:100);
 }
});
test('an unhappy ally warns before switching sides, a gift can prevent the breach',()=>{
 for(const pay of [true,false]){
  const s=newGame('caesar');s.relations['caesar:egypt']=55;
  assert.ok(diplomacy(s,'egypt','caesar','alliance'));
  s.relations['caesar:egypt']=0;s.relations['egypt:senate']=55;
  advanceCourts(s,diplomacy);
  assert.ok(due(s,'ally'));month(s);assert.ok(isAllied(s,'egypt','caesar'));
  if(pay)assert.ok(answerCourt(s,due(s,'ally'),'repair'));
  month(s);assert.equal(isAllied(s,'egypt','caesar'),pay);
  if(!pay){
   assert.ok(s.mail.events.some(e=>e.type==='treaty_notice'));
   assert.ok(isAllied(s,'egypt','senate'));
  }
 }
});
test('a neglected officer gets a warning, a finite commission or a real loyalty penalty',()=>{
 for(const appoint of [true,false]){
  const s=newGame('caesar');advanceCourts(s,diplomacy);month(s);month(s);month(s);
  const q=s.courtsAI.pending.find(i=>i.kind==='officer'),person=s.world.characters[q.actor];
  assert.ok(!s.armies.some(a=>a.characterId===q.actor));
  const loyalty=person.loyalty,food=s.factions.caesar.food;
  if(appoint)assert.ok(answerCourt(s,q.id,'appoint'));
  for(let i=0;i<4;i++)month(s);
  assert.equal(person.loyalty,loyalty+(appoint?15:-20));
  assert.equal(s.factions.caesar.food,food+(appoint?9:0));
  assert.equal(s.courtsAI.steward,undefined);
 }
});
test('corrupt pending events cannot survive a save upgrade',()=>{
 const s=newGame('caesar');councilState(s);month(s);
 s.courtsAI.pending[0].actor='no such country';assert.throws(()=>upgradeSave(s),/court events/);
});

test('an ignored disloyal officer can really defect, but a field command protects him',()=>{
 for(const assigned of [true,false]){
  const s=newGame('caesar');s.world.characters.antony.loyalty=30;
  advanceCourts(s,diplomacy);month(s);month(s);month(s);
  assert.equal(s.courtsAI.pending.find(q=>q.kind==='officer').actor,'antony');
  if(assigned)s.armies.find(a=>a.id==='viii').characterId='antony';
  s.world.intelSeed=2100;
  month(s);
  assert.equal(s.world.characters.antony.faction,assigned?'caesar':'senate');
  if(!assigned)assert.equal(s.world.defections[0].id,'antony');
 }
});
