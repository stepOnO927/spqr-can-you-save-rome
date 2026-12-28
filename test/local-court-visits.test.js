import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,upgradeSave,tick} from '../engine.js';
import {configureStartingDifficulty} from '../difficulty.js';
import {advanceMail,replyToLetter,gatheringPlan} from '../epistulae.js';
import {localEntity,localOfferChance,localContactQuote,offerLocalContact} from '../local-polities.js';
import {advancePersonalDiplomacy} from '../personal-diplomacy.js';
import {visibleGatherings} from '../map-lab/social-network.js';
import {councilRecommendation,isCouncilInvite} from '../local-court-visits.js';
import {inspectState} from '../inspector-diagnostics.js?v=world-main-merge-1';

const now=s=>s.year*12+s.month;
const at=(s,n)=>{s.year=Math.floor((n-1)/12);s.month=n-s.year*12};
const city=s=>localEntity(s,'massilia');
const save=s=>upgradeSave(JSON.parse(JSON.stringify(s)));
const supper=s=>s.mail.events.find(e=>e.gatheringKind==='council_visit');
const send=s=>replyToLetter(s,s.mail.messages.find(isCouncilInvite).id,'representative',{},{representativeId:'lepidus'});
function start(){
 const s=configureStartingDifficulty(newGame('caesar'),'expert',false,{localSeed:137});
 s.month=9;city(s).access.caesar=now(s)+24;
 return s;
}
function delivered(){
 const s=start();advanceMail(s);
 const m=s.mail.messages.find(isCouncilInvite);
 assert.ok(m);assert.equal(m.delivery,'traveling');assert.equal(visibleGatherings(s).length,0);
 at(s,m.arrival);advanceMail(s);assert.equal(m.delivery,'received');
 return {s,m};
}
function attend(s){
 const e=supper(s);
 while(now(s)<e.date){at(s,now(s)+1);advancePersonalDiplomacy(s);advanceMail(s)}
 return e;
}

test('ordinary campaign turns take a paid local agreement through travel, supper, recommendation and a dated letter',()=>{
 let s=configureStartingDifficulty(newGame('caesar'),'standard',false,{localSeed:1});
 s.wars=[];s.month=6;
 const before=s.factions.caesar.treasury;
 assert.ok(offerLocalContact(s,'massilia','caesar','access').ok);
 assert.equal(s.factions.caesar.treasury,before-8);
 for(let i=0;i<4;i++)tick(s);
 assert.ok(city(s).access.caesar>now(s));
 const m=s.mail.messages.find(isCouncilInvite);
 assert.equal(m.delivery,'received');assert.equal(m.context.rulerId,city(s).ruler.id);
 assert.deepEqual(m.senderName,city(s).ruler.name);
 assert.ok(m.context.courtGuests.every(p=>m.body[0].includes(p.name[0])&&m.body[1].includes(p.name[1])));
 const plan=gatheringPlan(s,m),budget=s.factions.caesar.treasury;
 assert.ok(plan.delegateTrips.lepidus.cost>0);
 assert.ok(send(s).ok);assert.equal(send(s).ok,false);
 assert.equal(s.factions.caesar.treasury,budget-plan.delegateTrips.lepidus.cost);
 assert.equal(s.world.characters.lepidus.travel.destination,'narbo');
 const calendar=visibleGatherings(save(s)).find(r=>r.id===supper(s).id);
 assert.deepEqual(calendar.coordinates,city(s).coordinates);
 assert.deepEqual(calendar.localHost,m.senderName);
 for(let i=now(s);i<m.context.date;i++){tick(s);s=save(s)}
 const e=supper(s),host=city(s);
 assert.equal(e.status,'held');assert.equal(e.attendedCourtGuests.length,2);
 const chance=kind=>localOfferChance(s,host,'caesar',kind);
 const trade=chance('trade'),gate=chance('access');
 assert.ok(replyToLetter(s,e.sceneId,'market_talk',{}).ok);
 assert.equal(replyToLetter(s,e.sceneId,'gate_talk',{}).ok,false);
 assert.ok(Math.abs(chance('trade')-trade-.08)<1e-9);assert.equal(chance('access'),gate);
 assert.equal(host.tradeRights?.caesar,undefined);
 const follow=s.mail.messages.find(m=>m.context?.kind==='council_visit_result');
 assert.equal(follow.delivery,'traveling');assert.equal(follow.threadId,m.threadId);
 follow.courierRisk=0;
 for(let i=now(s);i<follow.arrival;i++)tick(s);
 assert.equal(follow.delivery,'received');assert.match(follow.body[1],/尚未签署协定/);
 s=save(s);
 assert.equal(councilRecommendation(s,city(s),'caesar','trade'),.08);
 assert.equal(councilRecommendation(s,city(s),'senate','trade'),0);
 city(s).food=0;assert.equal(localContactQuote(s,'massilia','caesar','trade').reason,'no_surplus');
 at(s,e.date+12);assert.equal(councilRecommendation(s,city(s),'caesar','trade'),0);
});

test('a generated neighbor in Narbo hosts its own guests and legacy staff IDs migrate only in Massilia',()=>{
 let s=configureStartingDifficulty(newGame('caesar'),'expert',false,{localSeed:1});
 s.month=9;
 const other=localEntity(s,'generated:narbo'),saved=structuredClone(city(s).civicOfficers);
 for(const role of ['steward','captain']){
  const id=other.civicOfficers[role].id;
  assert.notEqual(saved[role].id,id);
  city(s).civicOfficers[role].id=id;
 }
 assert.ok(inspectState(s).some(f=>f.code==='invalid-local-civic-officers'));
 s=save(save(s));assert.deepEqual(city(s).civicOfficers,saved);
 assert.deepEqual(localEntity(s,other.id).civicOfficers,other.civicOfficers);
 assert.ok(!inspectState(s).some(f=>f.code==='invalid-local-civic-officers'));
 const seat=localEntity(s,other.id);
 seat.tradeRights={caesar:now(s)+24};
 advanceMail(s);
 const m=s.mail.messages.find(isCouncilInvite);
 assert.equal(m.senderFaction,other.id);assert.equal(m.context.rulerId,other.ruler.id);
 m.courierRisk=0;at(s,m.arrival);advanceMail(s);assert.ok(send(s).ok);
 const e=attend(s);
 assert.ok(replyToLetter(s,e.sceneId,'gate_talk',{}).ok);
 assert.equal(councilRecommendation(s,seat,'caesar','access'),.08);
 assert.equal(councilRecommendation(s,city(s),'caesar','access'),0);
 assert.equal(supper(save(s)).endorserId,other.civicOfficers.captain.id);
});

test('an unknown, occupied, unfunded or unconnected local court cannot invite a player',()=>{
 for(const change of [s=>delete s.localDiscovery.caesar.massilia,s=>city(s).controller='senate',
  s=>city(s).treasury=0,s=>delete city(s).access.caesar,s=>s.world.localRulers[city(s).ruler.id].alive=false]){
  const s=start();change(s);advanceMail(s);
  assert.ok(!s.mail.messages.some(isCouncilInvite));
 }
});

test('a declined invitation affects repeat invitations only if the reply reached the council',()=>{
 for(const lost of [false,true]){
  const {s,m}=delivered();assert.ok(replyToLetter(s,m.id,'decline',{}).ok);
  const r=s.mail.messages.find(x=>x.context?.replyTo===m.id);
  r.courierRisk=lost?1:0;at(s,r.arrival);advanceMail(s);
  assert.equal(r.delivery,lost?'lost':'received');
  assert.ok(!supper(s));
  at(s,m.created.year*12+9+24);city(s).access.caesar=now(s)+24;
  advanceMail(s);advanceMail(s);
  assert.equal(s.mail.messages.filter(isCouncilInvite).length,lost?2:1);
 }
});

test('the sealed invitation stays fixed and an unavailable delegate cannot spend or schedule',()=>{
 const {s,m}=delivered(),plan=gatheringPlan(s,m);
 city(s).controller='senate';assert.deepEqual(gatheringPlan(s,m),plan);
 s.factions.caesar.treasury=0;assert.equal(send(s).ok,false);assert.ok(!supper(s));
 s.factions.caesar.treasury=100;s.world.characters.lepidus.health='seriously_ill';
 assert.equal(send(s).ok,false);assert.equal(s.factions.caesar.treasury,100);
});

test('the council spends once only on a held meeting, and officers cannot be replaced silently',()=>{
 for(const reason of ['normal','changed','poor','ill','siege','war','dead']){
  const {s}=delivered();assert.ok(send(s).ok);
  const host=city(s);
  if(reason==='poor')host.food=0;
  if(reason==='ill')s.world.characters.lepidus.health='dying';
  if(reason==='siege')host.siege={};
  if(reason==='dead')s.world.localRulers[host.ruler.id].alive=false;
  if(reason==='war')s.wars.push(['caesar',host.id]);
  if(reason==='changed')host.civicOfficers.steward.id='successor';
  const funds=host.treasury,food=host.food;
  const event=attend(s);advanceMail(s);
  const held=['normal','changed'].includes(reason);
  assert.equal(event.status,held?'held':'missed',reason);
  assert.equal(host.treasury,funds-(held?2:0));assert.equal(host.food,food-(held?1:0));
  if(!held){assert.ok(!event.sceneId);assert.ok(s.mail.messages.some(m=>m.context?.kind==='council_visit_report'));continue}
  if(reason==='changed')assert.equal(replyToLetter(s,event.sceneId,'market_talk',{}).ok,false);
  assert.ok(replyToLetter(s,event.sceneId,'gate_talk',{}).ok);
  assert.equal(councilRecommendation(s,host,'caesar','access'),.08);
  assert.equal(councilRecommendation(s,host,'caesar','trade'),0);
  host.civicOfficers.captain.active=false;
  assert.equal(councilRecommendation(s,host,'caesar','access'),0);
 }
});

test('unanswered scenes expire, and forged attendance, delegate or endorsement records cannot load',()=>{
 const {s}=delivered();assert.ok(send(s).ok);
 const e=attend(s);
 const stale=save(s);at(stale,e.date+1);advanceMail(stale);
 assert.equal(supper(save(stale)).councilChoice,'no_reply');
 assert.equal(replyToLetter(stale,e.sceneId,'market_talk',{}).ok,false);
 assert.ok(replyToLetter(s,e.sceneId,'market_talk',{}).ok);
 for(const mutate of [e=>e.participantId='caesar',e=>e.hostFaction='bibracte',e=>e.endorserId='invented',e=>e.attendedCourtGuests=[],e=>e.councilChoice='gate_talk',e=>e.date++]){
  const copy=structuredClone(s);mutate(supper(copy));assert.throws(()=>save(copy),/Invalid local council visit/);
 }
});
