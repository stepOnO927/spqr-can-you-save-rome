import {observeBorderControl} from '../control-intelligence.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,sendInquiry,inquiryCost,answerOfficialInquiry,tick,upgradeSave} from '../engine.js';
import {sendAgreementProposal,advanceAgreementProposals,answerAgreementProposal} from '../agreement-negotiations.js';
import {receivedMail,replyToLetter,syncAgreementLetters,syncOfficialInquiryLetters} from '../epistulae.js';
import {mailboxHtml} from '../mail-ui.js';

const scope={permittedParty:'caesar',permittedTerritories:['italiaN']};
const explanationMail=s=>receivedMail(s).filter(m=>m.context?.kind==='border_explanation_result');

function refusedPassage(){
 const s=newGame('caesar');s.seed=6000018;s.relations['caesar:galatia']=15;s.factions.caesar.treasury=100;
 s.regions.find(r=>r.id==='italiaN').owner='galatia';
 observeBorderControl(s,'caesar','italiaN');
 const sent=sendAgreementProposal(s,'caesar','galatia','military_access',{access:scope});assert.equal(sent.ok,true);
 for(let i=0;i<4;i++)advanceAgreementProposals(s);
 assert.equal(s.world.agreementLetters[0].status,'refused');syncAgreementLetters(s);
 const mail=receivedMail(s).find(m=>m.context?.kind==='agreement_result'&&m.context.proposalId===sent.id);assert.ok(mail);
 return {s,mail,proposalId:sent.id};
}

test('a refused scoped passage creates one paid, dated inquiry without early disclosure',()=>{
 const {s,mail,proposalId}=refusedPassage(),cost=inquiryCost(s,'caesar'),before=s.factions.caesar.treasury;
 assert.equal(sendInquiry(s,'caesar','galatia','border_access_reason',{proposalId:'unknown'}).reason,'terms');
 assert.equal(replyToLetter(s,mail.id,'request_border_explanation',{sendInquiry}).ok,true);
 const request=s.inquiries[0];assert.equal(request.proposalId,proposalId);assert.equal(request.theaterId,'italiaN');
 assert.equal(request.sourceMailId,mail.id);assert.equal(request.status,'pending');assert.equal(s.factions.caesar.treasury,before-cost);
 assert.equal(explanationMail(s).length,0);assert.equal(request.claim,undefined);
 assert.equal(sendInquiry(s,'caesar','galatia','border_access_reason',{proposalId}).reason,'terms');
 assert.equal(replyToLetter(s,mail.id,'request_border_explanation',{sendInquiry}).ok,false);
 assert.match(mailboxHtml(s,{lang:'zh',selected:mail.id}),/已回复/);
});

test('a delivered border answer becomes one unverified mail in the refusal thread, and survives save/load',()=>{
 const {s,mail}=refusedPassage();assert.equal(replyToLetter(s,mail.id,'request_border_explanation',{sendInquiry}).ok,true);
 const request=s.inquiries[0];request.remaining=1;request.sealed={status:'answered',year:s.year,month:s.month,claim:['Our court cites insufficient trust for foreign troop passage through Northern Italy.','本朝称双方互信不足，拒绝外国军队通行意大利北部。']};
 assert.equal(explanationMail(s).length,0);
 let arrived=null;for(let seed=1;seed<=30&&!arrived;seed++){
  const next=upgradeSave(structuredClone(s));next.seed=(seed*7000013)>>>0;tick(next);
  if(next.inquiries.find(x=>x.proposalId===request.proposalId)?.status==='answered')arrived=next;
 }
 assert.ok(arrived,'a return courier reaches the requester');
 const letter=explanationMail(arrived)[0];assert.ok(letter);assert.equal(explanationMail(arrived).length,1);
 assert.equal(letter.threadId,mail.threadId);assert.match(letter.body[0],/insufficient trust.*Northern Italy/);
 assert.match(letter.body[1],/并非对现状的独立证实/);assert.equal(letter.confidence,'unverified');
 assert.deepEqual(letter.created,{year:s.year,month:s.month});
 assert.equal(arrived.agreements.some(x=>x.type==='military_access'),false);
 const reloaded=upgradeSave(structuredClone(arrived));syncOfficialInquiryLetters(reloaded);assert.equal(explanationMail(reloaded).length,1);
});

test('a lost reply reveals no sealed border reason',()=>{
 const {s,mail}=refusedPassage();assert.equal(replyToLetter(s,mail.id,'request_border_explanation',{sendInquiry}).ok,true);
 const request=s.inquiries[0];request.remaining=1;request.sealed={status:'answered',year:s.year,month:s.month,claim:['Private reason','秘密原因']};
 let lost=null;for(let seed=1;seed<=100&&!lost;seed++){
  const next=upgradeSave(structuredClone(s));next.seed=(seed*7000013)>>>0;tick(next);
  if(next.inquiries.find(x=>x.proposalId===request.proposalId)?.status==='no_reply')lost=next;
 }
 assert.ok(lost,'a return courier can be lost');assert.equal(explanationMail(lost).length,0);
 assert.equal(lost.inquiries.find(x=>x.proposalId===request.proposalId).claim,undefined);
});

test('a delivered refusal is explicit and grants no passage or secret information',()=>{
 const {s,mail}=refusedPassage();assert.equal(replyToLetter(s,mail.id,'request_border_explanation',{sendInquiry}).ok,true);
 const request=s.inquiries[0];request.remaining=1;request.sealed={status:'refused',year:s.year,month:s.month};
 let arrived=null;for(let seed=1;seed<=30&&!arrived;seed++){
  const next=upgradeSave(structuredClone(s));next.seed=(seed*7000013)>>>0;tick(next);
  if(next.inquiries.find(x=>x.proposalId===request.proposalId)?.status==='refused')arrived=next;
 }
 assert.ok(arrived);const result=explanationMail(arrived)[0];assert.ok(result);
 assert.match(result.body[0],/declined to give a formal explanation/);
 assert.equal(arrived.inquiries.find(x=>x.proposalId===request.proposalId).claim,undefined);
 assert.equal(arrived.agreements.some(x=>x.type==='military_access'),false);
});

test('a player recipient may give a limited reason or refuse after actual arrival',()=>{
 const s=newGame('galatia');s.regions.find(r=>r.id==='italiaN').owner='galatia';
 observeBorderControl(s,'caesar','italiaN');s.factions.caesar.treasury=100;
 const sent=sendAgreementProposal(s,'caesar','galatia','military_access',{access:scope});assert.equal(sent.ok,true);
 for(let i=0;i<2;i++)advanceAgreementProposals(s);
 assert.equal(s.world.agreementLetters[0].phase,'awaiting_player');
 assert.equal(answerAgreementProposal(s,sent.id,'refuse').ok,true);
 for(let i=0;i<2;i++)advanceAgreementProposals(s);
 assert.equal(s.world.agreementLetters[0].status,'refused');
 assert.equal(sendInquiry(s,'caesar','galatia','border_access_reason',{proposalId:sent.id}).ok,true);
 const request=s.inquiries[0];assert.equal(answerOfficialInquiry(s,'caesar','border_access_reason','answer_limited').reason,'unavailable');
 let delivered=null;for(let seed=1;seed<=30&&!delivered;seed++){
  const next=upgradeSave(structuredClone(s));next.inquiries[0].remaining=2;next.seed=(seed*7000013)>>>0;tick(next);
  if(next.inquiries.find(x=>x.proposalId===sent.id)?.status==='awaiting_decision')delivered=next;
 }
 assert.ok(delivered,'the incoming inquiry reaches the player');
 const mail=receivedMail(delivered).find(m=>m.context?.kind==='official_inquiry'&&m.context.subject==='border_access_reason');assert.ok(mail);
 assert.match(mail.body[0],/Northern Italy/);assert.match(mailboxHtml(delivered,{lang:'zh',selected:mail.id}),/说明有限的边境安全理由/);
 const refusal=upgradeSave(structuredClone(delivered));assert.equal(replyToLetter(refusal,mail.id,'refuse',{answerOfficialInquiry}).ok,true);
 assert.equal(refusal.inquiries.find(x=>x.proposalId===sent.id).sealed.status,'refused');
 assert.equal(replyToLetter(delivered,mail.id,'answer_limited',{answerOfficialInquiry}).ok,true);
 const answered=delivered.inquiries.find(x=>x.proposalId===sent.id);assert.equal(answered.status,'pending');
 assert.match(answered.sealed.claim[0],/frontier security/);assert.equal(answered.claim,undefined);
 assert.equal(explanationMail(delivered).length,0);assert.equal(delivered.agreements.some(x=>x.type==='military_access'),false);
});
