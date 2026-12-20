// A playable city is a diplomatic party even though its site sits inside a
// different state's theater. This does not make the theater city-owned.
export function diplomaticCitySite(state, actor) {
  if (state.localCampaign?.id !== actor || state.player !== actor) return null;
  return state.regions.flatMap(region => region.localEntities || []).find(entity =>
    entity.id === actor && entity.type === 'city_state' && entity.controller === actor) || null;
}

export function hasDiplomaticSeat(state, actor) {
  return !!state.factions?.[actor] && (state.regions.some(region => region.owner === actor)
    || !!diplomaticCitySite(state, actor));
}
