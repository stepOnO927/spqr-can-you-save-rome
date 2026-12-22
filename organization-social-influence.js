// A court's own open, named foreign contact may color an invitation reply.
// This is the recipient's private experience, not the sender's intelligence.
// The small bounded adjustment never bypasses resources, legal conflicts,
// state relations or a court's strategic interest in the proposal.
const bounded = value => Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 0;

// An attended audience is shared experience, not an open correspondence
// channel. It can briefly matter to either participant, never to a third court.
function recentAudience(state, recipient, sender) {
  if (recipient === state.player || sender === state.player) return false;
  const now = state.year * 12 + state.month;
  return state.world?.aiSocialGatherings?.some(event => {
    if (event.status !== 'held' || !event.completedActivities?.includes('personal_audience')) return false;
    if (!(event.actor === recipient && event.target === sender ||
          event.actor === sender && event.target === recipient)) return false;
    const held = event.resolved?.year * 12 + event.resolved?.month;
    if (!Number.isInteger(held) || !Number.isInteger(event.resolved.month) ||
        event.resolved.month < 1 || event.resolved.month > 12 ||
        held !== event.date || held > now || now - held >= 12) return false;
    const host = state.world.characters?.[event.hostId], guest = state.world.characters?.[event.guestId];
    const key = [event.hostId, event.guestId].sort().join(':');
    return host?.alive && !host.missing && host.faction === event.target &&
      guest?.alive && !guest.missing && guest.faction === event.actor &&
      state.world.personalRelations?.[key]?.meetings > 0;
  });
}

export function organizationContactBias(state, recipient, sender) {
  const contact = state.world?.cursus?.contacts?.findLast(row =>
    row.actor === recipient && row.target === sender && row.status === 'open' &&
    state.world.characters?.[row.id]?.alive && state.world.characters[row.id].faction === sender);
  // An existing channel (including grievances) takes precedence. Visits do not stack.
  if (!contact) return recentAudience(state, recipient, sender) ? 2 : 0;
  const relationship = contact.relationship || {};
  const experience = bounded(relationship.diplomaticSympathy) + bounded(relationship.familyObligation) - bounded(relationship.grievances);
  return Math.max(-8, Math.min(8, Math.round(experience / 4)));
}

export function organizationReplyChance(state, recipient, sender, baseline) {
  return Math.max(0, Math.min(.9, baseline + organizationContactBias(state, recipient, sender) * .01));
}
