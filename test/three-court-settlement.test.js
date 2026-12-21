import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,diplomacy,isWar,upgradeSave,tick} from '../engine.js?v=world-main-merge-1';
import {restitutionOptions,proposeRestitution,answerRestitution,advanceRestitutions,syncRestitutionLetters,proposeRestitutionsAI,validRestitutionConferences} from '../three-court-settlement.js';
import {receivedMail,replyToLetter} from '../epistulae.js?v=world-main-merge-1';

const settle=(s,a,b)=>diplomacy(s,a,b,'peace',{acceptedTerms:true});
function romanCase(){
 const s=newGame('caesar');s.seed=1000003;s.regions.find(r=>r.id==='narbo').legalSovereign='mauretania';
 return s;
}
function assent(c){for(const id of [c.opponent,c.claimant])c.responses[id]={phase:'return',remaining:1,sealed:'accept',answered:{year:-49,month:1}}}

test('three independent courts must assent before peace restores legal control',()=>{
 const s=romanCase(),r=s.regions.find(x=>x.id==='narbo'),treasury=s.factions.caesar.treasury;
 assert.deepEqual(restitutionOptions(s,'caesar','senate').map(x=>x.id),['narbo']);
 const offer=proposeRestitution(s,'caesar','senate','narbo');assert.equal(offer.ok,true);
 const c=offer.conference;assert.equal(s.factions.caesar.treasury,treasury-4);assert.equal(r.owner,'caesar');assert.ok(isWar(s,'caesar','senate'));
 assert.equal(proposeRestitution(s,'caesar','senate','narbo').reason,'pending');
 assent(c);advanceRestitutions(s,{settlePeace:settle});
 assert.equal(c.status,'concluded');assert.equal(r.owner,'mauretania');assert.equal(r.legalSovereign,'mauretania');assert.equal(r.administrativeStatus,'integrated');assert.equal(isWar(s,'caesar','senate'),false);
 assert.deepEqual(s.world.territorialSettlements.at(-1).signatories,['caesar','senate','mauretania']);
 assert.equal(validRestitutionConferences(s),true);
 const loaded=upgradeSave(structuredClone(s));assert.equal(loaded.world.restitutionConferences[0].status,'concluded');
});

test('refusal, lost reply and changed control cannot transfer land or end war',()=>{
 for(const change of [c=>{c.responses[c.opponent]={phase:'done',decision:'refuse'};c.responses[c.claimant]={phase:'done',decision:'accept'}},c=>{c.responses[c.opponent]={phase:'done',decision:'no_reply'};c.responses[c.claimant]={phase:'done',decision:'accept'}},(c,s)=>{assent(c);s.regions.find(r=>r.id==='narbo').owner='senate'},(c,s)=>{assent(c);s.world.dynasticGenerations||={};s.world.dynasticGenerations.mauretania=1}]){
  const s=romanCase(),c=proposeRestitution(s,'caesar','senate','narbo').conference;change(c,s);advanceRestitutions(s,{settlePeace:settle});
  assert.notEqual(c.status,'concluded');assert.ok(isWar(s,'caesar','senate'));assert.notEqual(s.regions.find(r=>r.id==='narbo').owner,'mauretania');
 }
});

test('a player claimant receives a dated proposal and answers without immediate settlement',()=>{
 const s=newGame('caesar');s.seed=12345678;s.wars.push(['egypt','parthia']);const r=s.regions.find(x=>x.id==='syria');r.owner='egypt';r.legalSovereign='caesar';
 assert.deepEqual(restitutionOptions(s,'egypt','parthia').map(x=>x.id),['syria']);
 const c=proposeRestitution(s,'egypt','parthia','syria').conference;
 assert.equal(answerRestitution(s,c.id,'caesar','accept').reason,'unavailable');
 c.responses.caesar.remaining=1;
 let arrived=false;
 for(let seed=1;seed<100&&!arrived;seed++){
  const copy=structuredClone(s);copy.seed=seed;advanceRestitutions(copy,{settlePeace:settle});
  if(copy.world.restitutionConferences[0].responses.caesar.phase==='awaiting_decision'){
   arrived=true;const after=upgradeSave(copy),offer=after.world.restitutionConferences[0];
   assert.equal(answerRestitution(after,offer.id,'caesar','accept').ok,true);
   assert.equal(offer.responses.caesar.phase,'return');assert.equal(r.owner,'egypt');assert.ok(isWar(after,'egypt','parthia'));
  }
 }
 assert.ok(arrived);
});

test('save validator rejects forged party and courier state',()=>{
 const s=romanCase(),c=proposeRestitution(s,'caesar','senate','narbo').conference;
 assert.equal(validRestitutionConferences(s),true);
 c.responses.senate.remaining=999;assert.equal(validRestitutionConferences(s),false);
 c.responses.senate.remaining=2;c.claimant='missing';assert.equal(validRestitutionConferences(s),false);
});

test('normal engine turn keeps an unresolved conference and the existing war',()=>{
 const s=romanCase(),c=proposeRestitution(s,'caesar','senate','narbo').conference;tick(s);
 assert.equal(c.status,'pending');assert.ok(isWar(s,'caesar','senate'));assert.equal(s.regions.find(r=>r.id==='narbo').owner,'caesar');
});

test('player claimant receives a dated mailbox letter and its reply remains in transit',()=>{
 const s=newGame('caesar');s.wars.push(['egypt','parthia']);const r=s.regions.find(x=>x.id==='syria');r.owner='egypt';r.legalSovereign='caesar';
 const c=proposeRestitution(s,'egypt','parthia','syria').conference;c.responses.caesar={phase:'awaiting_decision',remaining:6};
 syncRestitutionLetters(s);const mail=receivedMail(s).find(m=>m.id===c.responses.caesar.mailId);
 assert.ok(mail);assert.deepEqual(mail.created,c.sent);assert.match(mail.body[1],/叙利亚/);
 assert.equal(replyToLetter(s,mail.id,'accept',{answerRestitution}).ok,true);
 assert.equal(c.responses.caesar.phase,'return');assert.equal(c.responses.caesar.sealed,'accept');assert.equal(mail.responses.length,1);
 assert.equal(r.owner,'egypt');assert.ok(isWar(s,'egypt','parthia'));
 const loaded=upgradeSave(structuredClone(s));assert.equal(loaded.world.restitutionConferences[0].responses.caesar.mailId,mail.id);
});

test('an endangered AI may send the three-court proposal without a player order',()=>{
 const s=newGame('senate');s.regions.find(r=>r.id==='narbo').legalSovereign='mauretania';s.factions.caesar.stability=40;s.month=3;
 proposeRestitutionsAI(s,{strategicRoll:()=>0});
 const c=s.world.restitutionConferences?.[0];assert.ok(c);assert.equal(c.proposer,'caesar');assert.equal(c.opponent,'senate');assert.equal(c.claimant,'mauretania');assert.equal(c.status,'pending');
});
