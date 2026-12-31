import {ROUTES} from './data.js?v=world-main-merge-1';
import historical from './historical-territories.js?v=world-main-merge-1';
import {supplyNetwork} from './expedition-supply.js';

// A local siege has a second record on its target. Clear only the
// matching army's investment so a treaty cannot detach the two clocks.
export function liftSiege(state,army){
  const siege=army.siege;
  if(!siege)return;
  if(siege.localEntityId){
    const district=state.regions.find(r=>r.id===siege.region);
    const site=district?.localEntities?.find(e=>e.id===siege.localEntityId);
    if(site?.siege?.armyId===army.id)site.siege=null;
  }
  army.siege=null;
  army.order=null;
}

// state.regions remains the only mutable territory registry. This module
// enriches those records without maintaining a second ownership table.
const polygonIds = new Map();
for (const feature of historical.features) for (const id of feature.properties.regions || []) {
  if (!polygonIds.has(id)) polygonIds.set(id, []);
  polygonIds.get(id).push(feature.properties.id);
}

export function initializeTerritories(state) {
  for (const territory of state.regions) {
    territory.legalSovereign ??= territory.owner;
    territory.militaryOccupier ??= null;
    territory.administrativeStatus ??= territory.militaryOccupier ? 'occupied' : 'integrated';
    territory.controlSince ??= {year: state.year, month: state.month};
  }
  return state;
}

export function territoryRecord(state, id) {
  const territory = state.regions.find(region => region.id === id);
  if (!territory) return null;
  const neighbors = ROUTES.filter(([a, b]) => a === id || b === id).map(([a, b, mode]) => ({id: a === id ? b : a, mode: mode || 'land'}));
  return {
    ...territory,
    spatialReference: polygonIds.has(id) && id !== 'picenum'
      ? {kind: 'historical_polygon', accuracy: 'approximate_realm_outline', featureIds: [...polygonIds.get(id)]}
      : {kind: 'theater_anchor', accuracy: 'boundary_unmapped', x: territory.x, y: territory.y},
    labelAnchor: {x: territory.x, y: territory.y},
    neighbors,
    maritimeConnections: neighbors.filter(link => link.mode === 'sea').map(link => link.id),
    supplyAccess: supplyNetwork(state, territory.owner).has(id),
    integrationEligible: territory.administrativeStatus === 'occupied',
    principalSettlement: territory.city,
    recruitmentAccess: territory.owner === state.player
  };
}

// Open Eurasia uses theater ownership. Local courts live off their own
// settlements, and the Roman contest has its own exile and debt rules.
export function territorialEconomy(state, id) {
  if (!state.eurasia || state.paths || state.localCampaign?.id === id ||
      state.world?.localPolityObjectives?.[id]) return 'normal';
  const fieldArmy = state.armies.some(a => a.owner === id && a.men > 0);
  if (!state.regions.some(r => r.owner === id)) return fieldArmy ? 'displaced' : 'inactive';
  // A functioning army with a tax base still owes its normal upkeep.
  // A contested succession alone does not displace a civilian economy.
  if (!fieldArmy && state.regions.some(r => r.legalSovereign === id && r.owner !== id && r.militaryOccupier))
    return 'displaced';
  return 'normal';
}

// Unmet demand has already incurred this month's famine penalties. It
// cannot be moved to the remaining granaries or charged again in exile.
export function settleDisplacedFood(state, id, status = territorialEconomy(state, id)) {
  const f = state.factions[id];
  if (status !== 'normal' && f?.food < 0) f.food = 0;
}

export function transferTerritory(state, id, newController, method = 'military') {
  const territory = state.regions.find(region => region.id === id);
  if (!territory || !state.factions[newController] || !['military', 'secession', 'peaceful', 'restoration', 'command_merger'].includes(method)) return {ok: false, reason: 'invalid'};
  initializeTerritories(state);
  if (territory.owner === newController) return {ok: false, reason: 'already_controlled'};
  const previous = territory.owner;
  const previousStatus = territory.administrativeStatus;
  // A transfer followed by a recapture in the same month must invalidate
  // any prior offer, even if owner and calendar date look unchanged.
  territory.controlRevision = (territory.controlRevision || 0) + 1;
  territory.owner = newController;
  territory.controlSince = {year: state.year, month: state.month};
  territory.ungarrisonedMonths = 0;
  if (method === 'command_merger' && territory.administrationProject?.owner === previous) territory.administrationProject.owner = newController;
  else territory.administrationProject = null;
  if (method === 'command_merger') {
    if (territory.legalSovereign === previous) territory.legalSovereign = newController;
    if (territory.militaryOccupier === previous) territory.militaryOccupier = newController;
    territory.administrativeStatus = territory.legalSovereign === newController ? 'integrated' : territory.militaryOccupier === newController ? previousStatus === 'administered' ? 'administered' : 'occupied' : 'disputed';
    if (territory.administrativeStatus === 'integrated') territory.militaryOccupier = null;
  } else if (method === 'peaceful' || method === 'restoration' || territory.legalSovereign === newController) {
    territory.legalSovereign = newController;
    territory.militaryOccupier = null;
    territory.administrativeStatus = 'integrated';
  } else if (method === 'military') {
    territory.militaryOccupier = newController;
    territory.administrativeStatus = 'occupied';
  } else {
    territory.militaryOccupier = null;
    territory.administrativeStatus = 'disputed';
  }
  settleDisplacedFood(state, previous);
  return {ok: true, previous, current: newController, legalSovereign: territory.legalSovereign, status: territory.administrativeStatus};
}

export function territoryTaxFactor(territory) {
  return {integrated: 1, administered: 0.85, occupied: 0.65, disputed: 0.5}[territory.administrativeStatus] ?? 1;
}

export function administrationQuote(state, id, actor = state.player) {
  const territory = state.regions.find(region => region.id === id);
  if (!territory || territory.owner !== actor || !state.factions[actor]) return {ok: false, reason: 'not_controlled'};
  if (territory.administrativeStatus !== 'occupied') return {ok: false, reason: 'not_occupied'};
  if (territory.administrationProject) return {ok: false, reason: 'in_progress'};
  if (!state.armies.some(army => army.owner === actor && army.region === id && army.men >= 1000 && !army.move)) return {ok: false, reason: 'garrison'};
  if (territory.loyalty < 35) return {ok: false, reason: 'resistance'};
  if (state.factions[actor].treasury < 18 || state.factions[actor].food < 5) return {ok: false, reason: 'resources'};
  return {ok: true, treasury: 18, food: 5, months: 3};
}

export function startAdministration(state, id, actor = state.player) {
  const quote = administrationQuote(state, id, actor);
  if (!quote.ok) return quote;
  const territory = state.regions.find(region => region.id === id);
  state.factions[actor].treasury -= quote.treasury;
  state.factions[actor].food -= quote.food;
  territory.administrationProject = {owner: actor, remaining: quote.months};
  return {ok: true, remaining: quote.months};
}

// Abandon one isolated occupation only after a long, actually ungarrisoned
// spell. Lawful land access uses the same supply network as field armies;
// active local control or an incoming relief force preserves the position.
export function chooseAiOccupationWithdrawal(state, actor) {
  // A withdrawal needs somewhere to withdraw to. Surrender and loss of
  // the last capital must still go through combat or an actual treaty.
  if (state.regions.filter(r => r.owner === actor).length < 2) return null;
  const connected = supplyNetwork(state, actor);
  return state.regions.filter(territory => {
    const sovereign = territory.legalSovereign;
    return territory.owner === actor && territory.administrativeStatus === 'occupied'
      && territory.ungarrisonedMonths >= 6 && territory.loyalty <= 35
      && sovereign !== actor && !!state.factions[sovereign]
      && state.regions.some(other => other.id !== territory.id && other.owner === sovereign)
      && !connected.has(territory.id)
      && !(territory.localEntities || []).some(entity => entity.controller === actor || entity.foothold?.owner === actor)
      && !state.armies.some(army => army.owner === actor && army.men > 0
        && (army.region === territory.id || army.move?.to === territory.id || army.order?.target === territory.id));
  }).sort((a, b) => a.loyalty - b.loyalty || a.id.localeCompare(b.id))[0] || null;
}

export function advanceTerritories(state) {
  for (const territory of state.regions) {
    if (territory.administrativeStatus !== 'occupied') continue;
    const garrison = state.armies.some(army => army.owner === territory.owner && army.region === territory.id && army.men >= 1000 && !army.move);
    if (!garrison) {
      territory.ungarrisonedMonths = Math.min(6, (territory.ungarrisonedMonths || 0) + 1);
      territory.loyalty = Math.max(0, territory.loyalty - 1);
      continue;
    }
    territory.ungarrisonedMonths = 0;
    const project = territory.administrationProject;
    if (!project || project.owner !== territory.owner) continue;
    project.remaining--;
    if (project.remaining > 0) continue;
    territory.administrationProject = null;
    territory.administrativeStatus = 'administered';
    territory.loyalty = Math.min(100, territory.loyalty + 5);
  }
  return state;
}
