import {observeBorderControl} from '../control-intelligence.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,upgradeSave} from '../engine.js';
import {sendAgreementProposal,advanceAgreementProposals,answerAgreementProposal} from '../agreement-negotiations.js';
import {militaryAccessStatus} from '../border-access.js';
import {receivedMail,replyToLetter,syncAgreementLetters} from '../epistulae.js';
import {mailboxHtml} from '../mail-ui.js';

const scope={permittedParty:'caesar',permittedTerritories:['italiaN']};
function refusedPassage(){
 const state=newGame('caesar');
 state.seed=6000018;
 state.relations['caesar:galatia']=15;
 state.factions.caesar.treasury=100;
 state.regions.find(region=>region.id==='italiaN').owner='galatia';
 observeBorderControl(state,'caesar','italiaN');
 const sent=sendAgreementProposal(state,'caesar','galatia','military_access',{access:scope});
 assert.equal(sent.ok,true);
 for(let i=0;i<4;i++)advanceAgreementProposals(state);
 assert.equal(state.world.agreementLetters[0].status,'refused');
 syncAgreementLetters(state);
 const mail=receivedMail(state).find(letter=>letter.context?.kind==='agreement_result'&&letter.context.proposalId===sent.id);
 assert.ok(mail);
 return {state,mail};
}

test('a refused passage letter offers a funded, scoped compensation counteroffer',()=>{
 let {state,mail}=refusedPassage();
 assert.deepEqual(mail.options,['request_border_explanation','offer_passage_compensation','propose_border_nonaggression','war_council','abandon_passage_request']);
 assert.match(mailboxHtml(state,{lang:'zh',selected:mail.id}),/若签署限区通行则付10国库/);
 assert.equal(replyToLetter(state,mail.id,'war_council',{}).open,'military');
 assert.equal(mail.responses.length,0,'viewing the route does not consume the counteroffer');
 assert.equal(replyToLetter(state,mail.id,'offer_passage_compensation',{}).ok,true);
 const counter=state.world.agreementLetters.at(-1);
 assert.deepEqual(counter.access,scope);
 assert.equal(counter.compensation,10);
 assert.equal(counter.status,'pending');
 assert.equal(state.factions.caesar.treasury,96,'only the two courier fees have been paid');
 assert.equal(state.factions.galatia.treasury,60,'the recipient receives nothing before signing');
 assert.equal(mail.responses[0].choice,'offer_passage_compensation');
 assert.equal(replyToLetter(state,mail.id,'offer_passage_compensation',{}).ok,false);
 for(let i=0;i<4;i++)advanceAgreementProposals(state);
 assert.equal(counter.status,'accepted');
 assert.equal(state.factions.caesar.treasury,81,'the treaty fee and compensation are paid once at ratification');
 assert.equal(state.factions.galatia.treasury,60,'the recipient learns and receives nothing before the signed copy arrives');
 const treaty=state.agreements.find(item=>item.id===counter.agreement);
 assert.deepEqual(treaty.terms.compensation,{from:'caesar',to:'galatia',treasury:10});
 assert.equal(militaryAccessStatus(state,'caesar','italiaN','galatia').allowed,true);
 assert.equal(militaryAccessStatus(state,'caesar','galatia','galatia').allowed,false);
 for(let i=0;i<2;i++)advanceAgreementProposals(state);
 assert.equal(counter.signedCopy.status,'received');
 assert.equal(state.factions.galatia.treasury,70);
 advanceAgreementProposals(state);
 assert.equal(state.factions.galatia.treasury,70,'a received copy never pays twice');
 state=upgradeSave(structuredClone(state));
 assert.deepEqual(state.agreements.find(item=>item.id===counter.agreement).terms.compensation,treaty.terms.compensation);
});

test('an alternative non-aggression pact uses a real courier and grants no passage',()=>{
 const {state,mail}=refusedPassage(),before=state.factions.caesar.treasury;
 assert.equal(replyToLetter(state,mail.id,'propose_border_nonaggression',{}).ok,true);
 const original=state.world.agreementLetters[0],alternative=state.world.agreementLetters.at(-1);
 assert.equal(original.alternativeProposalId,alternative.id);
 assert.equal(alternative.type,'non_aggression');assert.equal(alternative.status,'pending');
 assert.equal(state.factions.caesar.treasury,before-2,'only the courier is paid at dispatch');
 assert.equal(militaryAccessStatus(state,'caesar','italiaN','galatia').allowed,false);
 assert.equal(state.agreements.some(x=>x.type==='non_aggression'),false);
 for(let i=0;i<4;i++)advanceAgreementProposals(state);
 assert.equal(alternative.status,'accepted');
 assert.equal(state.factions.caesar.treasury,before-6,'the pact cost is paid at ratification');
 assert.equal(state.agreements.some(x=>x.type==='non_aggression'),true);
 assert.equal(militaryAccessStatus(state,'caesar','italiaN','galatia').allowed,false,'security promise is not military access');
 assert.equal(mail.responses[0].choice,'propose_border_nonaggression');
});

test('a failed alternative keeps the refused letter actionable',()=>{
 const {state,mail}=refusedPassage();state.factions.caesar.treasury=2;
 assert.equal(replyToLetter(state,mail.id,'propose_border_nonaggression',{}).reason,'treasury');
 assert.equal(mail.responses.length,0);assert.equal(state.world.agreementLetters.length,1);
});

test('abandonment pauses only the disputed theater, costs nothing, and survives save/load',()=>{
 const {state,mail}=refusedPassage(),before=state.factions.caesar.treasury;
 assert.equal(replyToLetter(state,mail.id,'abandon_passage_request',{}).ok,true);
 const original=state.world.agreementLetters[0];assert.deepEqual(original.abandonedAt,{year:state.year,month:state.month});
 assert.equal(original.abandonedUntil,state.year*12+state.month+3);assert.equal(state.factions.caesar.treasury,before);
 assert.equal(state.world.agreementLetters.length,1);assert.equal(state.agreements.length,0);
 assert.equal(militaryAccessStatus(state,'caesar','italiaN','galatia').allowed,false);
 const reloaded=upgradeSave(structuredClone(state));
 assert.equal(sendAgreementProposal(reloaded,'caesar','galatia','military_access',{access:scope}).reason,'abandoned');
 assert.equal(sendAgreementProposal(reloaded,'caesar','galatia','military_access',{access:null}).reason,'abandoned','unrestricted passage overlaps the theater');
 assert.equal(reloaded.factions.caesar.treasury,before);
 const other={permittedParty:'caesar',permittedTerritories:['galatia']};
 assert.equal(sendAgreementProposal(reloaded,'caesar','galatia','military_access',{access:other}).ok,true,'a different theater remains negotiable');
 const later=upgradeSave(structuredClone(state));later.month+=3;
 assert.equal(sendAgreementProposal(later,'caesar','galatia','military_access',{access:scope}).ok,true,'the pause expires after three months');
 assert.equal(mail.responses[0].choice,'abandon_passage_request');
});

test('a counteroffer cannot overpromise treasury or pay when ratification lapses',()=>{
 const first=refusedPassage();
 first.state.factions.caesar.treasury=16;
 assert.equal(replyToLetter(first.state,first.mail.id,'offer_passage_compensation',{}).reason,'treasury');
 assert.equal(first.mail.responses.length,0);
 assert.equal(first.state.world.agreementLetters.length,1);
 const second=refusedPassage();
 assert.equal(replyToLetter(second.state,second.mail.id,'offer_passage_compensation',{}).ok,true);
 second.state.factions.caesar.treasury=10;
 for(let i=0;i<4;i++)advanceAgreementProposals(second.state);
 assert.equal(second.state.world.agreementLetters.at(-1).status,'lapsed');
 assert.equal(second.state.factions.galatia.treasury,60);
 assert.equal(second.state.agreements.some(item=>item.type==='military_access'),false);
 assert.equal(second.state.factions.caesar.treasury,10);
});

test('a player recipient sees the compensation terms and may still refuse',()=>{
 const state=newGame('galatia');
 state.factions.caesar.treasury=100;
 state.regions.find(region=>region.id==='italiaN').owner='galatia';
 observeBorderControl(state,'caesar','italiaN');
 const sent=sendAgreementProposal(state,'caesar','galatia','military_access',{access:scope,compensation:10});
 assert.equal(sent.ok,true);
 for(let i=0;i<2;i++)advanceAgreementProposals(state);
 syncAgreementLetters(state);
 const mail=receivedMail(state).find(letter=>letter.context?.kind==='agreement_offer'&&letter.context.proposalId===sent.id);
 assert.ok(mail);
 assert.match(mail.body[0],/Northern Italy.*10 treasury.*only if the treaty is signed/);
 assert.match(mail.body[1],/意大利北部.*10国库补偿/);
 assert.equal(state.factions.galatia.treasury,60);
 assert.equal(replyToLetter(state,mail.id,'refuse',{answerAgreementProposal}).ok,true);
 for(let i=0;i<2;i++)advanceAgreementProposals(state);
 assert.equal(state.world.agreementLetters[0].status,'refused');
 assert.equal(state.factions.galatia.treasury,60);
 assert.equal(state.agreements.some(item=>item.type==='military_access'),false);
});

test('a lost signed copy cannot credit the distant recipient early',()=>{
 const {state,mail}=refusedPassage();
 assert.equal(replyToLetter(state,mail.id,'offer_passage_compensation',{}).ok,true);
 for(let i=0;i<4;i++)advanceAgreementProposals(state);
 const counter=state.world.agreementLetters.at(-1);
 assert.equal(counter.status,'accepted');
 counter.seed=1;
 counter.signedCopy.remaining=1;
 advanceAgreementProposals(state);
 assert.equal(counter.signedCopy.status,'lost');
 assert.equal(state.factions.caesar.treasury,81);
 assert.equal(state.factions.galatia.treasury,60);
 assert.equal(counter.signedCopy.compensationDelivered,undefined);
});
