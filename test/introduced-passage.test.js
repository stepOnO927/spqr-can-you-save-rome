import test from 'node:test';
import assert from 'node:assert/strict';
import {tick,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {localEntity,localContactQuote,offerLocalContact} from '../local-polities.js';
import {localDiscoveryLevel} from '../local-discovery.js?v=world-main-merge-1';
import {validPlayableCampaign} from '../local-campaign-save.js';
import {inspectState} from '../inspector-diagnostics.js?v=world-main-merge-1';
import {chalcisIntroduction} from '../tools/chalcis-introduction-scenario.mjs';

const actor='galatia',seat=s=>localEntity(s,'chalcis');
const event=s=>s.world.neighborIntroductions.find(t=>t.found==='chalcis').councilEvent;
const file=s=>offerLocalContact(s,'chalcis',actor,'access',event(s));
const level=s=>localDiscoveryLevel(s,actor,'chalcis');
function reload(s){
 const raw=JSON.parse(JSON.stringify(s));
 assert.ok(validPlayableCampaign(raw));
 const copy=upgradeSave(raw);
 assert.ok(validPlayableCampaign(copy));
 return copy;
}

for(const seed of [5,29])test('an introduced petition reaches an independent vote in Chalcis, seed '+seed,()=>{
 let s=chalcisIntroduction(seed);
 const before=s.factions.galatia.treasury,syrian=state=>state.regions.find(r=>r.id==='syria');
 const rights=structuredClone(s.agreements.filter(a=>a.type==='military_access'&&a.parties.includes(actor)));
 assert.equal(localContactQuote(s,'chalcis',actor,'access').reason,'no_contact');
 assert.ok(!localContactQuote(s,'chalcis',actor,'trade',event(s)).ok);
 assert.ok(!localContactQuote(s,'chalcis',actor,'protectorate',event(s)).ok);
 assert.ok(!localContactQuote(s,'chalcis',actor,'access','wrong').ok);
 assert.equal(s.factions.galatia.treasury,before);
 assert.ok(file(s).ok);assert.ok(!file(s).ok);
 assert.equal(s.factions.galatia.treasury,before-8);
 s=reload(s);
 assert.equal(level(s),3);
 tick(s);s=reload(s);
 assert.equal(seat(s).pending.remaining,1);
 assert.equal(level(s),3);assert.equal(seat(s).access[actor],undefined);
 tick(s);s=reload(s);
 const vote=seat(s).lastOutcome,accepted=seed===29;
 assert.equal(vote.accepted,accepted);assert.ok(!vote.interrupted);
 assert.equal(vote.introduction,event(s));
 assert.equal(seat(s).access[actor],accepted?s.year*12+s.month+24:undefined);
 assert.equal(level(s),accepted?4:3);
 assert.equal(syrian(s).owner,'senate');
 assert.deepEqual([seat(s).controller,seat(s).legalSovereign],['chalcis','chalcis']);
 assert.deepEqual(s.agreements.filter(a=>a.type==='military_access'&&a.parties.includes(actor)),rights);
 const message=s.mail.messages.find(m=>m.id===vote.mailId);
 assert.equal(message.delivery,'received');assert.equal(message.context.introduction,event(s));
 assert.deepEqual(message.options,['acknowledge']);
 assert.ok(!file(s).ok);
});

test('losing the introducing officer prevents a favorable vote and does not reveal a survey',()=>{
 const s=chalcisIntroduction();
 assert.ok(file(s).ok);tick(s);
 localEntity(s,'generated:anatolia').civicOfficers.steward.active=false;
 tick(s);
 assert.equal(seat(s).lastOutcome.interrupted,true);
 assert.equal(seat(s).lastOutcome.accepted,false);
 assert.equal(seat(s).access[actor],undefined);
 const letter=s.mail.messages.find(m=>m.id===seat(s).lastOutcome.mailId);
 assert.match(letter.body[0],/could not be confirmed/);
 assert.equal(letter.context.rulerName,undefined);
 assert.equal(level(reload(s)),3);
});

test('a pending introduction petition needs its own completed mission, correct site and dated payment',()=>{
 const s=chalcisIntroduction();assert.ok(file(s).ok);
 for(const mutate of [
  (s,p)=>p.introduction='missing',
  (s,p)=>p.actor='senate',
  (s,p)=>p.proposal='protectorate',
  (s,p)=>p.remaining=1,
  (s,p)=>p.sentMonth--,
  (s,p)=>p.localReplyTo='invented',
  s=>delete s.world.neighborIntroductions
 ]){
  const bad=structuredClone(s);mutate(bad,seat(bad).pending);
  assert.equal(validPlayableCampaign(bad),false);
  assert.ok(inspectState(bad).some(item=>item.code==='invalid-neighbor-introduction'));
  assert.throws(()=>upgradeSave(bad),/Invalid (neighbor introduction|local counteroffer)/);
 }
});
