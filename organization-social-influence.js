// A court's own open, named foreign contact may color an invitation reply.
// This is the recipient's private experience, not the sender's intelligence.
// The small bounded adjustment never bypasses resources, legal conflicts,
// state relations or a court's strategic interest in the proposal.
const bounded = value => Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 0;

// The court receiving a player proposal can remember a visit it hosted.
// Do not borrow the player's private contact scores, invitations still in
// transit, the opinion of another guest, or a predecessor's experience.
function hostedVisitBias(state, recipient) {
  const now = state.year * 12 + state.month;
  let latest = -Infinity, bias = 0;
  for (const event of state.mail?.events || []) {
    if (event.hostFaction !== recipient || event.id !== 'invitation:' + event.letterId ||
        !Number.isInteger(event.date) || event.date > now || now - event.date >= 12 || event.date < latest) continue;
    const host = state.world.characters?.[event.hostId], guest = state.world.characters?.[event.participantId];
    if (!host?.alive || host.missing || host.faction !== recipient ||
        !guest?.alive || guest.missing || guest.faction !== state.player) continue;
    const invitation = state.mail.messages.find(m => m.id === event.letterId && m.delivery === 'received' &&
      m.senderFaction === recipient && m.senderId === host.id && m.recipient === state.player &&
      m.context?.foreign === true && m.context.date === event.date && m.context.region === event.venue);
    if (!invitation) continue;
    const answer = invitation.responses?.[0];
    if (!['accept','private_meeting','representative'].includes(answer?.choice) ||
        (answer.choice === 'representative' ? answer.representativeId : invitation.context.leader) !== guest.id) continue;
    const key = [host.id, guest.id].sort().join(':');
    const bond = state.world.personalRelations?.[key];
    const attended = event.status === 'held' && bond?.meetings > 0 && state.meetings?.some(m =>
      m.source === 'gathering' && m.sourceEvent === event.id && m.actor === state.player &&
      m.person === guest.id && m.targetFaction === recipient && m.target === host.id &&
      m.status === 'met' && m.location === event.venue && m.resolvedYear * 12 + m.resolvedMonth === event.date);
    const abandoned = event.status === 'missed' && event.noShow === 'guest' && !event.journeyInterrupted &&
      bounded(bond?.grievancesBy?.[host.id]) > 0 && state.mail.messages.some(m =>
        m.context?.replyTo === invitation.id && m.senderFaction === state.player && m.recipient === recipient &&
        m.delivery === 'received' && Number.isInteger(m.arrival) && m.arrival <= event.date);
    if (!attended && !abandoned) continue;
    if (event.date > latest || abandoned) bias = abandoned ? -2 : 2;
    latest = event.date;
  }
  return bias;
}

// Without an open channel, use only the most recent firsthand occasion.
// A meeting belongs to both parties. An abandoned promise belongs to its
// host alone. Neither reaches a third court or stacks across invitations.
function recentVisitBias(state, recipient, sender) {
  if (recipient === state.player) return 0;
  if (sender === state.player) return hostedVisitBias(state, recipient);
  const now = state.year * 12 + state.month;
  let latest = -Infinity, bias = 0;
  for (const event of state.world?.aiSocialGatherings || []) {
    if (event.retiredCourts) continue;
    if (!(event.actor === recipient && event.target === sender ||
          event.actor === sender && event.target === recipient)) continue;
    const when = event.resolved?.year * 12 + event.resolved?.month;
    if (!Number.isInteger(when) || !Number.isInteger(event.resolved.month) ||
        event.resolved.month < 1 || event.resolved.month > 12 ||
        when !== event.date || when > now || now - when >= 12 || when < latest) continue;
    const host = state.world.characters?.[event.hostId], guest = state.world.characters?.[event.guestId];
    if (!host?.alive || host.missing || host.faction !== event.target ||
        !guest?.alive || guest.missing || guest.faction !== event.actor) continue;
    const key = [event.hostId, event.guestId].sort().join(':');
    const bond = state.world.personalRelations?.[key];
    const attended = event.status === 'held' && event.completedActivities?.includes('personal_audience') && bond?.meetings > 0;
    const abandoned = event.status === 'missed' && event.noShow === 'guest' && event.target === recipient &&
      event.invitationCost > 0 && event.travelCost > 0 && bounded(bond?.grievancesBy?.[event.hostId]) > 0;
    if (!attended && !abandoned) continue;
    // A same-month breach prevails regardless of the order of saved records.
    if (when > latest || abandoned) bias = abandoned ? -2 : 2;
    latest = when;
  }
  return bias;
}

export function organizationContactBias(state, recipient, sender) {
  const contact = state.world?.cursus?.contacts?.findLast(row =>
    row.actor === recipient && row.target === sender && row.status === 'open' &&
    state.world.characters?.[row.id]?.alive && !state.world.characters[row.id].missing &&
    state.world.characters[row.id].faction === sender);
  // An existing channel (including grievances) takes precedence. Visits do not stack.
  if (!contact) return recentVisitBias(state, recipient, sender);
  const relationship = contact.relationship || {};
  const experience = bounded(relationship.diplomaticSympathy) + bounded(relationship.familyObligation) - bounded(relationship.grievances);
  return Math.max(-8, Math.min(8, Math.round(experience / 4)));
}

export function organizationReplyChance(state, recipient, sender, baseline) {
  return Math.max(0, Math.min(.9, baseline + organizationContactBias(state, recipient, sender) * .01));
}
