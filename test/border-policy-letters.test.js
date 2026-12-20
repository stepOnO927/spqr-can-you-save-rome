import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,upgradeSave} from '../engine.js';
import {setBorderPolicy,nonMilitaryAccessStatus,recordUnauthorizedCrossing,advanceAutomaticBorderPolicies} from '../border-access.js';
import {syncBorderPolicyLetters,receivedMail,advanceMail} from '../epistulae.js';

const notices=s=>s.mail.messages.filter(m=>m.context?.kind==='border_policy_notice');

test('a changed public policy sends dated notices to current neighbors, once',()=>{
 const s=newGame('numidia'),before=s.world.borderPolicyNotices?.length||0;
 const changed=setBorderPolicy(s,'numidia','commercial','closed');assert.equal(changed.ok,true);assert.equal(changed.changed,true);
 assert.equal(changed.notice.recipients.includes('mauretania'),true);
 assert.equal(changed.notice.recipients.includes('parthia'),false,'a distant court is not a border recipient');
 assert.equal(nonMilitaryAccessStatus(s,'mauretania','numidia','numidia','commercial').allowed,false,'the declaration takes effect now');
 assert.equal(notices(s).length,0,'no letter appears until the mail system processes the change');
 syncBorderPolicyLetters(s);const first=notices(s);assert.equal(first.length,changed.notice.recipients.length);
 assert.ok(first.every(m=>m.delivery==='traveling'&&m.created.year===s.year&&m.created.month===s.month));
 assert.equal(receivedMail(s,'mauretania').some(m=>m.context?.kind==='border_policy_notice'),false);
 assert.match(first[0].body[0],/may have changed before arrival/);
 syncBorderPolicyLetters(s);assert.equal(notices(s).length,first.length,'re-synchronizing cannot duplicate a notice');
 assert.equal(setBorderPolicy(s,'numidia','commercial','closed').changed,false);
 assert.equal(s.world.borderPolicyNotices.length,before+1);
 const restored=upgradeSave(structuredClone(s));assert.equal(notices(restored).length,first.length);
 assert.deepEqual(restored.world.borderPolicyNotices.at(-1).recipients,changed.notice.recipients);
});

test('courier delivery or loss changes mailbox knowledge, never the effective border rule',()=>{
 const original=newGame('numidia');setBorderPolicy(original,'numidia','civilian','closed');syncBorderPolicyLetters(original);
 const delivered=upgradeSave(structuredClone(original)),lost=upgradeSave(structuredClone(original));
 for(const [s,risk] of [[delivered,0],[lost,1]]){
  const letter=notices(s).find(m=>m.recipient==='mauretania');assert.ok(letter);
  letter.courierRisk=risk;letter.arrival=s.year*12+s.month+1;s.month++;advanceMail(s);
  assert.equal(nonMilitaryAccessStatus(s,'mauretania','numidia','numidia','civilian').allowed,false);
  assert.equal(letter.delivery,risk?'lost':'received');
 }
 assert.equal(receivedMail(delivered,'mauretania').filter(m=>m.context?.kind==='border_policy_notice').length,1);
 assert.equal(receivedMail(lost,'mauretania').filter(m=>m.context?.kind==='border_policy_notice').length,0);
});

test('an AI court closes civilian travel after an actual incursion, announces it, then reopens on time',()=>{
 const s=newGame('numidia'),unit=s.armies.find(a=>a.owner==='numidia');
 s.armies=s.armies.filter(a=>a.owner!=='mauretania');
 const incident=recordUnauthorizedCrossing(s,unit,s.regions.find(r=>r.id==='mauretania'));
 assert.equal(incident.outcome,'crossed');assert.equal(s.borderPolicies.mauretania.civilian,'closed');
 const deadline=s.world.automaticBorderReopen.mauretania;assert.equal(deadline,s.year*12+s.month+3);
 const close=s.world.borderPolicyNotices.at(-1);assert.equal(close.owner,'mauretania');assert.equal(close.mode,'closed');
 assert.ok(close.recipients.includes('numidia'));
 syncBorderPolicyLetters(s);const letter=notices(s).find(m=>m.senderFaction==='mauretania'&&m.recipient==='numidia');
 assert.ok(letter);assert.equal(receivedMail(s).includes(letter),false);
 letter.courierRisk=0;letter.arrival=s.year*12+s.month+1;s.month++;advanceMail(s);
 assert.equal(receivedMail(s).includes(letter),true);assert.equal(s.borderPolicies.mauretania.civilian,'closed');
 s.month+=2;advanceAutomaticBorderPolicies(s);assert.equal(s.borderPolicies.mauretania.civilian,'open');
 assert.equal(s.world.automaticBorderReopen.mauretania,undefined);
 syncBorderPolicyLetters(s);const reopening=notices(s).find(m=>m.senderFaction==='mauretania'&&m.recipient==='numidia'&&m.context.mode==='open');
 assert.ok(reopening);assert.equal(reopening.delivery,'traveling');
 const saved=upgradeSave(structuredClone(s));assert.equal(saved.borderPolicies.mauretania.civilian,'open');
 assert.equal(notices(saved).filter(m=>m.senderFaction==='mauretania'&&m.recipient==='numidia').length,2);
});

test('a repelled intrusion does not automatically close the AI civilian border',()=>{
 const s=newGame('numidia'),unit=s.armies.find(a=>a.owner==='numidia'),defender=s.armies.find(a=>a.owner==='mauretania');
 defender.region='mauretania';defender.move=null;defender.men=unit.men*3;
 assert.equal(recordUnauthorizedCrossing(s,unit,s.regions.find(r=>r.id==='mauretania')).outcome,'repelled');
 assert.equal(s.borderPolicies.mauretania.civilian,'open');
 assert.equal(s.world.automaticBorderReopen?.mauretania,undefined);
 assert.equal(!!s.world.borderPolicyNotices?.some(n=>n.owner==='mauretania'),false);
});
