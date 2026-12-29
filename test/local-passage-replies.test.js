import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectState} from '../inspector-diagnostics.js?v=world-main-merge-1';
import {newGame,upgradeSave,tick} from '../engine.js';
import {configureStartingDifficulty} from '../difficulty.js';
import {advanceMail,replyToLetter,receivedMail} from '../epistulae.js';
import {localEntity,localRightsMonths,localOfferChance,besiegeLocalEntity,advanceLocalEntities,localContactQuote,offerLocalContact,answerLocalRefusal} from '../local-polities.js';
import {validPlayableCampaign} from '../local-campaign-save.js';
import {startLocalCampaign} from '../local-campaign.js';
const city=(s,id='massilia')=>localEntity(s,id);
const advance=s=>{if(++s.month===13){s.year++;s.month=1}advanceLocalEntities(s)};
function refused(id='massilia'){
 const s=configureStartingDifficulty(newGame('caesar'),'expert',false,{localSeed:1});
 s.wars=[];const e=city(s,id);e.seed=1600;
 const offer=offerLocalContact(s,id);if(!offer.ok)throw Error(offer.reason);
 advance(s);e.seed=1600;advance(s);
 const m=receivedMail(s).find(x=>x.id===e.lastOutcome.mailId);
 return {s,e,m};
}
const answer=(s,m,choice)=>replyToLetter(s,m.id,choice,{answerLocalRefusal});

const reload=s=>upgradeSave(JSON.parse(JSON.stringify(s)));

test('BCE map rights require an actual dated grant for this court',()=>{
 const {s,e}=refused(),now=s.year*12+s.month;
 assert.deepEqual(localRightsMonths(s,e,'caesar'),{access:0,trade:0});
 e.tradeRights={senate:now+9,caesar:now+1};e.access.caesar=now+2;
 assert.deepEqual(localRightsMonths(s,e,'caesar'),{access:2,trade:1});
 advance(s);
 assert.deepEqual(localRightsMonths(s,e,'caesar'),{access:1,trade:0});
 assert.deepEqual(localRightsMonths(s,e,'senate'),{access:0,trade:8});
});

test('a refusal opens the route planner without spending the one counteroffer',()=>{
 const {s,e,m}=refused();
 assert.deepEqual(m.options,['local_explanation','local_compensate','local_trade_instead','war_council','local_abandon','acknowledge']);
 assert.equal(answer(s,m,'war_council').open,'military');
 assert.equal(m.responses.length,0);
 assert.equal(localContactQuote(s,e.id).reason,'cooldown');
 s.factions.caesar.treasury=11;
 assert.equal(answer(s,m,'local_compensate').reason,'resources');
 assert.equal(s.factions.caesar.treasury,11);
 assert.equal(m.responses.length,0);
 assert.ok(answer(s,m,'local_abandon').ok);
 assert.equal(answer(s,m,'local_explanation').ok,false);
 for(let i=0;i<5;i++)advance(s);
 assert.equal(localContactQuote(s,e.id).reason,'cooldown');
 advance(s);assert.ok(localContactQuote(s,e.id).ok);
});

test('both historical and generated councils take compensation only after a second vote',()=>{
 for(const id of ['massilia','generated:narbo']){
  let {s,e,m}=refused(id);
  const budget=s.factions.caesar.treasury,host=s.regions.find(r=>r.id===e.theater),owner=host.owner;
  assert.ok(answer(s,m,'local_compensate').ok);
  assert.equal(answer(s,m,'local_compensate').ok,false);
  assert.equal(s.factions.caesar.treasury,budget-2);
  advanceLocalEntities(s);
  assert.equal(e.pending.remaining,2);
  advance(s);advanceLocalEntities(s);
  assert.equal(e.pending.remaining,1);
  assert.equal(e.access.caesar,undefined);
  assert.ok(validPlayableCampaign(s));
  s=reload(s);e=city(s,id);
  const funds=e.treasury;
  e.seed=650;
  const roll=((Math.imul(e.seed,1664525)+1013904223)>>>0)/4294967296;
  const normal=localOfferChance(s,e,'caesar','access');
  assert.ok(roll>=normal&&roll<normal+.15);
  advance(s);
  assert.ok(e.lastOutcome.accepted);
  assert.equal(e.treasury,funds+10);
  assert.equal(s.factions.caesar.treasury,budget-12);
  assert.equal(e.legalSovereign,id);
  assert.equal(s.regions.find(r=>r.id===e.theater).owner,owner);
  assert.deepEqual(localRightsMonths(s,e,'caesar'),{access:24,trade:0});
  const result=receivedMail(s).find(r=>r.id===e.lastOutcome.mailId);
  assert.equal(result.threadId,m.threadId);
  assert.deepEqual(result.options,['acknowledge']);
  assert.match(result.body[0],/24 months/);
  assert.ok(validPlayableCampaign(reload(s)));
 }
});

test('a refusal, empty purse, change of ruler, war or occupation costs only the second courier',()=>{
 for(const mode of ['refuse','poor','ruler','war','occupied']){
  const {s,e,m}=refused();
  assert.ok(answer(s,m,'local_compensate').ok);
  advance(s);
  if(mode==='poor')s.factions.caesar.treasury=9;
  if(mode==='ruler')s.world.localRulers[e.ruler.id].alive=false;
  if(mode==='occupied')e.controller='senate';
  if(mode==='war')s.wars.push(['caesar',e.id]);
  const before=s.factions.caesar.treasury;
  e.seed=mode==='refuse'?1600:1;
  advance(s);
  assert.equal(e.lastOutcome.accepted,false,mode);
  assert.equal(e.lastOutcome.payment,0);
  assert.equal(e.access.caesar,undefined);
  assert.equal(s.factions.caesar.treasury,before);
  assert.deepEqual(receivedMail(s).find(r=>r.id===e.lastOutcome.mailId).options,['acknowledge']);
 }
});

test('commercial counteroffers require a market surplus at dispatch and at settlement and grant no military rights',()=>{
 for(const shortage of [false,true]){
  const {s,e,m}=refused(),budget=s.factions.caesar.treasury;
  e.food=0;assert.equal(answer(s,m,'local_trade_instead').reason,'no_surplus');
  e.food=50;assert.ok(answer(s,m,'local_trade_instead').ok);
  assert.equal(s.factions.caesar.treasury,budget-10);
  advance(s);if(shortage)e.food=0;e.seed=1;advance(s);
  assert.equal(e.lastOutcome.accepted,!shortage);
  assert.deepEqual(localRightsMonths(s,e,'caesar'),{access:0,trade:shortage?0:24});
 }
});

test('an envoy explanation takes a round trip and may be lost without opening the gates',()=>{
 for(const lost of [false,true]){
  const {s,e,m}=refused(),budget=s.factions.caesar.treasury;
  assert.ok(answer(s,m,'local_explanation').ok);
  const report=s.mail.messages.find(r=>r.context?.kind==='local_refusal_explanation');
  assert.equal(report.threadId,m.threadId);
  assert.equal(report.senderFaction,e.id);assert.deepEqual(report.senderName,e.ruler.name);
  assert.ok(report.arrival>=s.year*12+s.month+2);
  assert.equal(report.delivery,'traveling');
  assert.equal(s.factions.caesar.treasury,budget-2);
  report.courierRisk=lost?1:0;
  while(s.year*12+s.month<report.arrival){advance(s);advanceMail(s)}
  assert.equal(report.delivery,lost?'lost':'received');
  assert.equal(e.access.caesar,undefined);
 }
});

test('expired, superseded and occupied sites cannot spend through a stale refusal',()=>{
 for(const change of [({s})=>s.month+=4,({e})=>e.lastOutcome.mailId='another',({e})=>e.controller='senate',({e})=>e.siege={},({e})=>e.overlord='senate']){
  const row=refused(),{s,e,m}=row,before=s.factions.caesar.treasury;
  change(row);
  assert.equal(answer(s,m,'local_compensate').ok,false);
  assert.equal(s.factions.caesar.treasury,before);assert.ok(!e.pending);assert.equal(m.responses.length,0);
 }
});

test('a pending counteroffer retains its source and terms across turns and rejects altered saves',()=>{
 const {s,m}=refused();assert.ok(answer(s,m,'local_compensate').ok);
 tick(s);assert.ok(validPlayableCampaign(reload(s)));
 for(const change of [p=>p.remaining=2,p=>p.actor='senate',p=>p.proposal='trade',p=>p.localReplyTo='missing',p=>p.escrow=10,
  (p,m)=>m.responses=[],(p,m)=>m.context.accepted=true,(p,m)=>m.context.polityId='generated:narbo']){
  const copy=structuredClone(s);
  change(city(copy).pending,copy.mail.messages.find(x=>x.id===m.id));
  assert.equal(validPlayableCampaign(copy),false);
  assert.ok(inspectState(copy).some(x=>x.code==='invalid-local-counteroffer'));
  assert.throws(()=>reload(copy),/Invalid local counteroffer/);
 }
});

test('a third-party siege refunds the petitioning city and synchronizes both treasury records',()=>{
 const s=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:273});
 startLocalCampaign(s,'massilia');
 const target=city(s,'generated:narbo'),budget=city(s).treasury;
 assert.ok(offerLocalContact(s,target.id,s.player,'incorporation').ok);
 assert.equal(city(s).treasury,budget-18);
 s.armies.push({id:'attacker',region:target.theater,owner:'senate',men:15000});
 const opponent=s.factions.senate.treasury;
 assert.ok(besiegeLocalEntity(s,target.id,'attacker','senate').ok);
 assert.equal(target.lastOutcome.refunded,15);
 assert.equal(city(s).treasury,budget-3);
 assert.equal(s.factions.massilia.treasury,budget-3);
 assert.equal(s.factions.senate.treasury,opponent);
});

test('a siege returns reserved supply funds exactly once and closes counteroffers without charging compensation',()=>{
 for(const supply of [false,true]){
  const s=supply?newGame('caesar'):refused().s,e=city(s),before=s.factions.caesar.treasury;
  if(supply){
   s.factions.caesar.food=10;
   assert.ok(offerLocalContact(s,e.id,s.player,'supplies').ok);
   assert.equal(s.factions.caesar.treasury,before-12);
  }else assert.ok(answer(s,receivedMail(s).find(m=>m.id===e.lastOutcome.mailId),'local_compensate').ok);
  assert.ok(besiegeLocalEntity(s,e.id,'viii').ok);
  assert.equal(e.lastOutcome.refunded,supply?10:0);
  assert.match(receivedMail(s).find(m=>m.id===e.lastOutcome.mailId).body[0],/siege/);
  assert.ok(!e.pending);
  assert.equal(besiegeLocalEntity(s,e.id,'viii').ok,false);
  assert.equal(s.factions.caesar.treasury,before-2);
 }
});
