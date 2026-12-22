// A court's own open, named foreign contact may color an invitation reply.
// This is the recipient's private experience, not the sender's intelligence.
// The small bounded adjustment never bypasses resources, legal conflicts,
// state relations or a court's strategic interest in the proposal.
const bounded = value => Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 0;

export function organizationContactBias(state, recipient, sender) {
  const contact = state.world?.cursus?.contacts?.findLast(row =>
    row.actor === recipient && row.target === sender && row.status === 'open' &&
    state.world.characters?.[row.id]?.alive && state.world.characters[row.id].faction === sender);
  if (!contact) return 0;
  const relationship = contact.relationship || {};
  const experience = bounded(relationship.diplomaticSympathy) + bounded(relationship.familyObligation) - bounded(relationship.grievances);
  return Math.max(-8, Math.min(8, Math.round(experience / 4)));
}

export function organizationReplyChance(state, recipient, sender, baseline) {
  return Math.max(0, Math.min(.9, baseline + organizationContactBias(state, recipient, sender) * .01));
}
