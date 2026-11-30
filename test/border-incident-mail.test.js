import test from 'node:test';
import assert from 'node:assert/strict';
import {answerBorderIncident,issueMilitaryOrder,newGame,replyToLetter,tick,upgradeSave} from '../engine.js';
import {receivedMail} from '../epistulae.js';

function crossing(player,attacker='numidia'){
  const state=newGame(player),army=state.armies.find(unit=>unit.owner===attacker);
  assert.equal(issueMilitaryOrder(state,army.id,'unauthorized_entry','mauretania',attacker).ok,true);
  army.move.remaining=1;
  tick(state);
  tick(state);
  const incident=state.borderIncidents.find(item=>item.armyId===army.id);
  const letter=receivedMail(state).find(item=>item.context?.kind==='border_incident'&&item.context.incidentId===incident.id);
  assert.ok(letter);
  return {state,army,incident,letter};
}

test('attacker receives a dated local incident letter and can pay compensation through it',()=>{
  const {state,incident,letter}=crossing('numidia');
  assert.equal(letter.context.role,'attacker');
  assert.ok(letter.options.includes('border_compensate'));
  assert.equal(letter.options.includes('border_escalate'),false);
  assert.match(letter.body[0],/foreign losses are unconfirmed/);
  assert.equal(letter.body[0].includes(String(incident.defenderLoss)),false);
  const before=state.factions.numidia.treasury;
  assert.equal(replyToLetter(state,letter.id,'border_compensate',{answerBorderIncident}).ok,true);
  assert.equal(state.factions.numidia.treasury,before-10);
  assert.equal(incident.status,'resolved');
  assert.equal(incident.resolution,'compensation_and_withdrawal');
  assert.equal(replyToLetter(state,letter.id,'border_compensate',{answerBorderIncident}).ok,false);
  assert.equal(upgradeSave(structuredClone(state)).mail.messages.find(item=>item.id===letter.id).responses[0].choice,'border_compensate');
});

test('defender sees distinct protest and escalation choices; a protest stays local',()=>{
  const {state,incident,letter}=crossing('mauretania');
  assert.equal(letter.context.role,'defender');
  assert.ok(letter.options.includes('border_protest'));
  assert.ok(letter.options.includes('border_escalate'));
  assert.equal(letter.options.includes('border_compensate'),false);
  assert.equal(replyToLetter(state,letter.id,'border_protest',{answerBorderIncident}).ok,true);
  assert.equal(incident.status,'protested');
  assert.equal(state.wars.some(war=>war.includes('numidia')&&war.includes('mauretania')),false);
});

test('a delayed incident letter can still be acknowledged after separate settlement',()=>{
  const {state,incident,letter}=crossing('numidia');
  assert.equal(answerBorderIncident(state,incident.id,'numidia','withdraw').ok,true);
  assert.equal(replyToLetter(state,letter.id,'border_compensate',{answerBorderIncident}).reason,'changed_state');
  assert.equal(replyToLetter(state,letter.id,'acknowledge',{answerBorderIncident}).ok,true);
});
