import test from 'node:test';
import assert from 'node:assert/strict';
import {visibleSocialLinks} from '../map-lab/social-network.js';
import {validPlayableCampaign} from '../local-campaign-save.js';
import {recordBrokenVisit,refugeFavor} from '../social-obligations.js';
import {newGame,upgradeSave,personalDiplomaticCredit} from '../engine.js?v=world-main-merge-1';
import {createFictionalPerson,requestClaimantAsylum,advanceDynasties} from '../dynasties.js?v=world-main-merge-1';
import {addReport} from '../character-system.js?v=world-main-merge-1';
import {requestPersonalMeeting,advancePersonalDiplomacy} from '../personal-diplomacy.js?v=world-main-merge-1';
import {advanceMailReports} from '../mail-reports.js?v=world-main-merge-1';
import {syncAsylumReplies,receivedMail} from '../epistulae.js?v=world-main-merge-1';
import {genealogyMeetingContacts} from '../genealogy-personal-actions.js';
import {reportedPersonalContact} from '../person-knowledge.js?v=world-main-merge-1';
function opening(beforeArrival=()=>{}){
 const s=newGame('caesar');s.wars=[];
 const id=createFictionalPerson(s,{name:['Guest','受庇护者'],faction:'egypt',birthYear:-75,location:'egyptUpper'});
 s.world.claimants.egypt=[id];s.world.disputes.egypt={months:0,support:{}};
 addReport(s,'caesar','egypt',{kind:'claimants',leaders:[id],source:'spy'});
 const r=requestClaimantAsylum(s,id,'egypt').request;
 beforeArrival(s,r);
 for(const month of [2,3,4]){s.month=month;if(month===4)s.world.dynasties.seed=0;advanceDynasties(s)}
 syncAsylumReplies(s);
 return {s,id,r};
}
function visit(s,id,seed,who='caesar'){
 s.world.characters[who].location=s.world.characters[id].location;
 if(!requestPersonalMeeting(s,who,id,'egypt').ok)throw Error('no meeting request');
 s.world.intelSeed=seed;
 for(const month of [5,6]){s.month=month;advancePersonalDiplomacy(s);advanceMailReports(s)}
 return s.meetings[0];
}

const reload=s=>{const raw=JSON.parse(JSON.stringify(s));assert.ok(validPlayableCampaign(raw));return upgradeSave(raw)};
const replies=s=>receivedMail(s).filter(m=>m.context?.kind==='personal_audience_result');

test('a protected claimant remembers the original signer in a private audience across reloads',()=>{
 const {s,id,r}=opening();
 assert.equal(r.signer,'caesar');assert.equal(r.status,'accepted');
 assert.equal(r.reception,s.world.characters[id].location);
 const reply=receivedMail(s).find(m=>m.context?.kind==='asylum_result');
 assert.match(reply.body[1],/山南高卢.*凯撒.*三年/);
 const note=()=>genealogyMeetingContacts(s,true).find(x=>x.id===id).label;
 const prior=note();assert.match(prior,/私人会面.*山南高卢.*凯撒/);
 s.world.characters[id].location='egypt';
 assert.equal(note(),prior);
 s.world.characters[id].location=r.reception;
 const before=s.relations['caesar:egypt'],oldReports=structuredClone(s.knowledge.egypt.caesar);
 const copy=reload(s);
 const met=visit(copy,id,425);
 assert.equal(met.status,'met');assert.equal(met.protectionRemembered,r.id);
 assert.equal(met.contactCredit,0);assert.equal(copy.relations['caesar:egypt'],before);
 assert.deepEqual(copy.knowledge.egypt.caesar,oldReports);
 assert.equal(personalDiplomaticCredit(copy,'caesar','egypt'),0);
 assert.equal(personalDiplomaticCredit(copy,'egypt','caesar'),0);
 const restored=reload(copy);advanceMailReports(restored);
 assert.equal(replies(restored).length,1);
 assert.match(replies(restored)[0].body[1],/私人会面.*签署庇护信/);
 assert.equal(reportedPersonalContact(restored,'egypt',id,'caesar'),null);
 const link=visibleSocialLinks(restored).find(l=>l.to===id);
 assert.ok(link.privateAsylum&&link.protectionRemembered);
 assert.equal(link.credit,0);
 assert.equal(restored.world.personalRelations[['caesar',id].sort().join(':')].trust,5);
 assert.equal(visit(s,id,425,'fictional:1').status,'declined');
 assert.equal(replies(s)[0].senderFaction,'caesar');
 assert.doesNotMatch(replies(s)[0].body[1],/签署庇护信/);
});

test('refuge goodwill expires and cannot be inherited or retroactively assigned in a legacy save',()=>{
 const {s,id,r}=opening();
 assert.equal(refugeFavor(s,r,'fictional:1'),0);
 assert.equal(refugeFavor(s,r,'caesar'),.08);
 s.year+=3;
 assert.equal(refugeFavor(s,r,'caesar'),0);
 assert.equal(visit(s,id,425).status,'declined');
 const old=opening();
 delete old.r.signer;delete old.r.signerName;delete old.r.reception;
 const loaded=reload(old.s);
 assert.equal(visit(loaded,old.id,425).status,'declined');
 assert.ok(loaded.meetings[0].privateAsylum);
});

test('the asylum courier falls back to a controlled reception without following a moving signer',()=>{
 const {s,id,r}=opening((state,request)=>{
  assert.equal(request.offeredVenue,'cisalpine');
  state.regions.find(x=>x.id==='cisalpine').owner='senate';
  state.world.characters.caesar.location='egypt';
 });
 assert.equal(r.status,'accepted');
 assert.equal(s.world.characters[id].location,r.reception);
 assert.equal(s.regions.find(x=>x.id===r.reception).owner,'caesar');
 assert.notEqual(r.reception,'cisalpine');
 assert.notEqual(r.reception,'egypt');
 assert.equal(r.signer,'caesar');
});

test('asylum cannot overcome silence, absence, war or a broken promise',()=>{
 for(const [reason,status] of [['silence','no_reply'],['away','no_contact'],['war','no_contact'],['grievance','declined'],['ill','declined']]){
  const {s,id,r}=opening();
  s.world.characters.caesar.location=r.reception;
  const cash=s.factions.caesar.treasury;
  assert.ok(requestPersonalMeeting(s,'caesar',id,'egypt').ok);
  assert.equal(s.factions.caesar.treasury,cash-3);
  s.month++;advancePersonalDiplomacy(s);
  assert.equal(s.meetings[0].status,'pending');
  const state=reload(s);
  if(reason==='away')state.world.characters[id].location='egypt';
  if(reason==='war')state.wars.push(['caesar','egypt']);
  if(reason==='grievance')recordBrokenVisit(state,id,'caesar');
  if(reason==='ill')state.world.characters[id].health='seriously_ill';
  state.world.intelSeed=reason==='silence'?1972:425;
  state.month++;advancePersonalDiplomacy(state);advanceMailReports(state);
  assert.equal(state.meetings[0].status,status,reason);
  assert.equal(replies(state).length,status==='declined'?1:0);
 }
});

test('old grievance-only records retain a finite meeting count and personal trust',()=>{
 const {s,id}=opening(),key=['caesar',id].sort().join(':');
 s.world.personalRelations[key]={grievancesBy:{[id]:8}};
 assert.equal(visit(s,id,1000).status,'met');
 const bond=reload(s).world.personalRelations[key];
 assert.equal(bond.meetings,1);assert.equal(bond.trust,5);assert.equal(bond.grievancesBy[id],8);
});
