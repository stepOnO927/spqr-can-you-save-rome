import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame, tick} from '../engine.js';
import {observeControl} from '../control-intelligence.js';
import {advanceAgreementProposals,answerAgreementProposal} from '../agreement-negotiations.js';
import {militaryAccessStatus} from '../border-access.js';
import {receivedMail,replyToLetter} from '../epistulae.js';

function blockedWarRoute(difficulty,player='senate') {
  const state = newGame(player);
  state.world.imperium = {enabled: false};
  state.difficulty = difficulty;
  state.factions.caesar.treasury = 500;
  state.factions.caesar.food = 200;
  for (const army of state.armies.filter(unit => unit.owner === 'caesar')) army.men = 15000;
  for (const army of state.armies.filter(unit => unit.owner === 'senate')) army.men = 500;
  for (const id of ['italiaN', 'hispaniaN']) state.regions.find(region => region.id === id).owner = 'galatia';
  observeControl(state);
  return state;
}

test('an offensive expert AI requests scoped passage before risking a reported closed border', () => {
  const state = blockedWarRoute('expert');
  tick(state);
  const legion = state.armies.find(army => army.id === 'xiii');
  assert.equal(state.world.strategicPlans.caesar.goal, 'campaign');
  const request=state.world.agreementLetters.find(letter=>letter.actor==='caesar'&&letter.target==='galatia'&&letter.type==='military_access');
  assert.ok(request,'the known neutral owner receives a real treaty courier');
  assert.deepEqual(request.access,{permittedParty:'caesar',permittedTerritories:['italiaN']});
  assert.equal(request.status,'pending');
  assert.notEqual(legion.move?.intent,'unauthorized_entry');
  assert.equal(state.world.lastUnauthorizedAttempt?.caesar,undefined);
  tick(state);
  assert.equal(state.world.agreementLetters.filter(letter=>letter.actor==='caesar'&&letter.target==='galatia'&&letter.type==='military_access').length,1,'a pending answer creates no duplicate proposal');
  assert.notEqual(legion.move?.intent,'unauthorized_entry','the army waits for the courier');
  for(let i=0;i<8&&request.status==='pending';i++)tick(state);
  assert.equal(request.status,'refused','the neutral court rejects this low-relation request');
  for(let i=0;i<8&&!state.borderIncidents.some(item=>item.attacker==='caesar'&&item.defender==='galatia');i++)tick(state);
  const incident = state.borderIncidents.find(item => item.attacker === 'caesar' && item.defender === 'galatia');
  assert.equal(incident?.outcome, 'crossed');
  assert.equal(incident?.scope, 'local');
  assert.ok(Number.isInteger(state.world.lastUnauthorizedAttempt.caesar));
  assert.equal(state.wars.some(war => war.includes('caesar') && war.includes('galatia')), false);
});

test('standard AI does not initiate the deliberate border breach', () => {
  const state = blockedWarRoute('standard');
  tick(state);
  assert.equal(state.armies.find(army => army.id === 'xiii').move?.intent, undefined);
  assert.equal(state.world.lastUnauthorizedAttempt?.caesar, undefined);
  assert.equal(state.world.agreementLetters.some(letter=>letter.actor==='caesar'&&letter.target==='galatia'&&letter.type==='military_access'),false);
});

test('an accepted scoped passage request opens only the named neutral theater',()=>{
 const state=blockedWarRoute('expert');tick(state);
 const request=state.world.agreementLetters.find(letter=>letter.actor==='caesar'&&letter.target==='galatia'&&letter.type==='military_access');
 assert.ok(request);
 state.relations['caesar:galatia']=85;
 for(let i=0;i<4&&request.status==='pending';i++)advanceAgreementProposals(state);
 assert.equal(request.status,'accepted');
 assert.equal(militaryAccessStatus(state,'caesar','italiaN','galatia').allowed,true);
 assert.equal(militaryAccessStatus(state,'caesar','hispaniaN','galatia').allowed,false);
 tick(state);
 assert.notEqual(state.armies.find(army=>army.id==='xiii').move?.intent,'unauthorized_entry');
 assert.equal(state.borderIncidents.some(item=>item.attacker==='caesar'&&item.defender==='galatia'),false);
});

test('a player border owner sees the named scope and keeps the right to refuse',()=>{
 const state=blockedWarRoute('expert','galatia');tick(state);
 const request=state.world.agreementLetters.find(letter=>letter.actor==='caesar'&&letter.target==='galatia'&&letter.type==='military_access');
 assert.ok(request);
 for(let i=0;i<3&&request.phase!=='awaiting_player';i++)tick(state);
 assert.equal(request.phase,'awaiting_player');
 const letter=receivedMail(state).find(mail=>mail.context?.kind==='agreement_offer'&&mail.context.proposalId===request.id);
 assert.ok(letter);
 assert.match(letter.body[0],/Caesarian command.*Northern Italy.*only; no passage elsewhere/);
 assert.match(letter.body[1],/凯撒派军队.*意大利北部.*不授予其他战区通行权/);
 assert.equal(state.agreements.some(agreement=>agreement.type==='military_access'),false);
 assert.equal(replyToLetter(state,letter.id,'refuse',{answerAgreementProposal}).ok,true);
 assert.equal(request.playerDecision,'refused');
 assert.notEqual(state.armies.find(army=>army.id==='xiii').move?.intent,'unauthorized_entry');
});
