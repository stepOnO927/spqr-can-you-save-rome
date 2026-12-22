import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame, estimatedStrength, upgradeSave} from '../engine.js';
import {initializeCursus} from '../cursus-honorum.js';
import {organizationContactBias, organizationReplyChance} from '../organization-social-influence.js';
import {sendCoalitionInvitation, advanceCoalitionInvitations} from '../coalition-negotiations.js';
import {formCoalition} from '../coalitions.js';
import {sendCoalitionAdmission, advanceCoalitionAdmissions} from '../coalition-admissions.js';

function contact(state, actor, target, relationship, status = 'open') {
  const id = target === 'caesar' ? 'caesar' : 'cleopatra';
  initializeCursus(state).contacts.push({actor, target, id, status, trust:35, relationship,
    nameSnapshot:target === 'caesar' ? ['Caesar', '凯撒'] : ['Cleopatra', '克娄巴特拉']});
}

function invitationState() {
  const state = newGame('caesar');
  state.relations['caesar:egypt'] = 40;
  state.relations['caesar:numidia'] = 40;
  state.relations['egypt:senate'] = -30;
  state.relations['numidia:senate'] = -30;
  state.world.diplomaticKnowledge.caesar = {
    egypt:{id:'egypt', status:'active', parties:['caesar','egypt']},
    numidia:{id:'numidia', status:'active', parties:['caesar','numidia']},
  };
  return state;
}

function sendAndReceive(state, random = () => .5) {
  assert.equal(sendCoalitionInvitation(state, 'caesar', ['egypt','numidia'], 'senate').ok, true);
  for (let i = 0; i < 4; i++) {
    state.month++;
    advanceCoalitionInvitations(state, estimatedStrength, random);
  }
  return state.world.coalitionInvitations[0].status;
}

test('only a recipient-owned, open contact with a living sender official affects replies', () => {
  const state = newGame('caesar');
  assert.equal(organizationContactBias(state, 'egypt', 'caesar'), 0);
  contact(state, 'caesar', 'egypt', {diplomaticSympathy:100});
  assert.equal(organizationContactBias(state, 'egypt', 'caesar'), 0, 'sender experience is not recipient knowledge');
  contact(state, 'egypt', 'caesar', {diplomaticSympathy:24}, 'closed');
  assert.equal(organizationContactBias(state, 'egypt', 'caesar'), 0);
  contact(state, 'egypt', 'caesar', {diplomaticSympathy:24, familyObligation:4, grievances:4});
  assert.equal(organizationContactBias(state, 'egypt', 'caesar'), 6);
  assert.ok(Math.abs(organizationReplyChance(state, 'egypt', 'caesar', .8) - .86) < 1e-9);
  state.world.characters.caesar.alive = false;
  assert.equal(organizationContactBias(state, 'egypt', 'caesar'), 0);
});

test('a private warm contact can change a delivered coalition invitation without previewing the reply', () => {
  const baseline = invitationState();
  const warm = invitationState();
  contact(warm, 'egypt', 'caesar', {diplomaticSympathy:24});
  assert.equal(sendAndReceive(baseline, (_, actor, salt) => actor === 'egypt' && salt >= 50 && salt < 70 ? .83 : .5), 'refused');
  assert.equal(sendAndReceive(upgradeSave(structuredClone(warm)), (_, actor, salt) => actor === 'egypt' && salt >= 50 && salt < 70 ? .83 : .5), 'accepted');
  const strained = invitationState();
  contact(strained, 'egypt', 'caesar', {grievances:24});
  assert.equal(sendAndReceive(strained, (_, actor, salt) => actor === 'egypt' && salt >= 50 && salt < 70 ? .77 : .5), 'refused');
  assert.equal(sendAndReceive(invitationState(), (_, actor, salt) => actor === 'egypt' && salt >= 50 && salt < 70 ? .77 : .5), 'accepted');
});

test('a warm contact cannot waive coalition funds or a later admission resource gate', () => {
  const insolvent = invitationState();
  contact(insolvent, 'egypt', 'caesar', {diplomaticSympathy:100, familyObligation:100});
  insolvent.factions.egypt.treasury = 0;
  assert.equal(sendAndReceive(insolvent), 'refused');

  const setupAdmission = () => {
    const state = invitationState();
    const founded = formCoalition(state, 'caesar', ['egypt','numidia'], 'senate', estimatedStrength);
    assert.equal(founded.ok, true);
    state.relations['armenia:caesar'] = 40;
    state.wars.push(['armenia','senate']);
    state.world.diplomaticKnowledge.caesar.armenia = {id:'armenia', kind:'agreement', status:'active', parties:['caesar','armenia']};
    return {state, league:founded.coalition};
  };
  const resolve = ({state, league}) => {
    assert.equal(sendCoalitionAdmission(state, league.id, 'caesar', 'armenia').ok, true);
    for (let i = 0; i < 4; i++) advanceCoalitionAdmissions(state, estimatedStrength, () => .83);
    return state.world.coalitionAdmissions[0].status;
  };
  assert.equal(resolve(setupAdmission()), 'refused');
  const warm = setupAdmission();
  contact(warm.state, 'armenia', 'caesar', {diplomaticSympathy:28});
  assert.equal(resolve(warm), 'accepted');
  const insolventInvitee = setupAdmission();
  contact(insolventInvitee.state, 'armenia', 'caesar', {diplomaticSympathy:100});
  insolventInvitee.state.factions.armenia.treasury = 0;
  assert.equal(resolve(insolventInvitee), 'refused');
});
