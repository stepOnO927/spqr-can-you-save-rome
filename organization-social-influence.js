// A court's own open, named foreign contact may color an invitation reply.
// This is the recipient's private experience, not the sender's intelligence.
// The small bounded adjustment never bypasses resources, legal conflicts,
// state relations or a court's strategic interest in the proposal.
const bounded = value => Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 0;

// Without an open channel, use only the most recent firsthand occasion.
// A meeting belongs to both parties. An abandoned promise belongs to its
// host alone. Neither reaches a third court or stacks across invitations.
function recentVisitBias(state, recipient, sender) {
  if (recipient === state.player || sender === state.player) return 0;
  const now = state.year * 12 + state.month;
  let latest = -Infinity, bias = 0;
  for (const event of state.world?.aiSocialGatherings || []) {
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
