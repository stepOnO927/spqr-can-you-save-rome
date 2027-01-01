import {ROUTES} from './data.js?v=world-main-merge-1';
import {localEntity} from './local-polities.js';
import {militaryAccessStatus, activeWildernessCharter} from './border-access.js?v=world-main-merge-1';
import {quoteTrade} from './trade-markets.js?v=world-main-merge-1';
import {MARCH_CONFIG, passClosed, convoyCalendar, convoyDate} from './march-geography.js';

const costs = Object.freeze({
  1: {treasury: 8, food: 3, months: 1, garrison: 1000},
  2: {treasury: 16, food: 6, months: 2, garrison: 1000, materials: {timber: 2, stone: 1}},
  3: {treasury: 26, food: 10, months: 3, garrison: 1500, materials: {timber: 3, stone: 2, iron: 1}},
  4: {treasury: 40, food: 16, months: 4, garrison: 2000, materials: {timber: 4, stone: 4, iron: 2, weapons: 1}}
});
export const footholdMaterialCost = level => ({...(costs[level]?.materials || {})});
// The construction detail is an ordinary detachment under a local march
// order. Its strategic objective is a theater, never an access credential.
export function validForwardPost(state, unit) {
  const order = unit?.expedition;
  if (order?.forwardPost === undefined && order?.surveyPost === undefined) return order?.postSource === undefined;
  if (order.surveyPost !== undefined && (order.forwardPost !== undefined || !order.postSource ||
      !ROUTES.some(([a,b,mode]) => mode !== 'sea' && (a === order.destination && b === order.surveyPost || b === order.destination && a === order.surveyPost)))) return false;
  const objective = order.surveyPost ?? order.forwardPost;
  // Early post orders did not record the donor. A donor can later disband.
  if (order.postSource !== undefined && (typeof order.postSource !== 'string' || !order.postSource || order.postSource === unit.id)) return false;
  if (unit.detachment !== true || order.southernPost !== undefined || typeof objective !== 'string' ||
      typeof order.localObjectiveId !== 'string' || !Array.isArray(order.nodes) || order.nodes.length !== 2 ||
      order.nodes[1] !== order.destination || order.nodes.includes(objective) ||
      !state.regions.some(r => r?.id === objective)) return false;
  const [home, stop] = order.nodes, site = state.regions.find(r => r?.id === stop);
  return state.regions.some(r => r?.id === home) && Array.isArray(site?.localEntities) &&
    site.localEntities.some(e => e?.id === order.localObjectiveId && ['city_state','tribe','microstate','strongman'].includes(e.type)) &&
    ROUTES.some(([a,b,mode]) => mode !== 'sea' && (home === a && stop === b || home === b && stop === a));
}

export function validFootholdProjectMaterials(project) {
  if (project?.materials === undefined) return true; // Projects from older saves did not record their inputs.
  const expected = footholdMaterialCost(project.targetLevel), actual = project.materials;
  return Number.isInteger(project.targetLevel) && project.targetLevel >= 1 && project.targetLevel <= 4
    && actual && typeof actual === 'object' && !Array.isArray(actual)
    && Object.keys(actual).length === Object.keys(expected).length
    && Object.entries(expected).every(([good, amount]) => actual[good] === amount);
}
const now = state => state.year * 12 + state.month;
export const maxFootholdLevel = entity => entity.maxFootholdLevel ?? (({city_state: 4, microstate: 3, strongman: 2, village: 2, tribe: 1, wilderness: 1, nomadic: 1})[entity.type] || 0);
const host = (state, entity) => state.regions.find(region => region.id === entity.theater);
const garrison = (state, entity, actor, minimum) => state.armies.some(army => army.owner === actor && army.region === entity.theater && army.men >= minimum && !army.move);
export function footholdStorageCapacity(entity) {
  const level = entity?.foothold?.level || 0;
  if (!level) return 0;
  const ordinary = level * 12;
  if (entity.type !== 'village') return ordinary;
  const village = entity.village || {};
  const population = Number.isFinite(village.population) ? Math.max(0, village.population) : 0;
  const granary = Number.isFinite(village.granary) ? Math.max(0, village.granary) : 0;
  const local = Math.max(4, Math.floor(population / 150) * 2 + granary * 2);
  return Math.min(ordinary, local);
}
export const hasLocalRight = (state, entity, actor) => {
  if (entity.grainCompact?.phase==='active') return false;
  const sponsor = entity.type === 'village' && entity.sponsor ? localEntity(state, entity.sponsor) : null;
  const sponsoredVillage = sponsor && sponsor.theater === entity.theater && entity.controller === sponsor.id
    && sponsor.controller === sponsor.id && (sponsor.overlord === actor || sponsor.access?.[actor] > now(state));
  return entity.controller === actor
    || entity.controller === entity.id && (entity.overlord === actor || entity.access?.[actor] > now(state))
    || sponsoredVillage
    || entity.proceduralWilderness && entity.wilderness?.surveyedBy?.[actor]
      && (host(state, entity)?.owner === actor && entity.access?.[actor] > now(state) || activeWildernessCharter(state, entity, actor));
};
const cityHome = (state, actor) => state.localCampaign?.id === actor && state.regions.find(region => region.localEntities?.some(entity => entity.id === actor && entity.type === 'city_state' && entity.controller === actor))?.id;
const shipmentHome = (state, region, actor) => region?.owner === actor && region.administrativeStatus === 'integrated' || region?.id === cityHome(state, actor);
const supplyPassable = (state, actor, region) => {
  const access = militaryAccessStatus(state, actor, region.id, region.owner);
  return access.allowed && !['war', 'unconfirmed'].includes(access.basis);
};
const supplyLegPassable = (state, actor, region, destination) => supplyPassable(state, actor, region)
  && (region.id === destination || militaryAccessStatus(state, actor, region.id, region.owner).basis !== 'outpost_charter');
function shipmentLegMonths(state, route, leg) {
  if (route.length === 1) return 1;
  const from = state.regions.find(region => region.id === route[leg]);
  const edge = ROUTES.find(([a, b]) => a === route[leg] && b === route[leg + 1] || b === route[leg] && a === route[leg + 1]);
  return edge && from ? (edge[2] === 'sea' ? 3 : 1) + Number(['hills', 'desert'].includes(from.terrain)) : 0;
}

// A new camp cannot stock its first convoy until the column arrives and
// level one is built. Plan the adjacent pass using the same working months
// and dispatch lag as actual cargo. This reads no foreign stores or troops.
export function firstCampDelivery(state, from, to, marchMonths) {
  const dispatch = convoyDate(state, marchMonths + costs[1].months);
  const route = [from, to];
  if (passClosed(dispatch.month, from, to)) return null;
  const schedule = convoyCalendar(dispatch.month, route, 0, i => shipmentLegMonths(state, route, i));
  return schedule && {...schedule, arrivalAfter: marchMonths + costs[1].months + schedule.months};
}

export function footholdSupplyRoute(state, entityId, actor, {ignoreSnow = false} = {}) {
  const entity = localEntity(state, entityId), start = entity && host(state, entity);
  if (!start || !hasLocalRight(state, entity, actor) || !supplyPassable(state, actor, start)) return null;
  const homes = new Set(state.regions.filter(region => region.owner === actor && region.administrativeStatus === 'integrated').map(region => region.id));
  const localHome = cityHome(state, actor);
  if (localHome) homes.add(localHome);
  if (homes.has(start.id)) return {nodes: [start.id], months: 1, treasury: 2, seaLegs: 0};
  const queue = [{id: start.id, nodes: [start.id], months: 0, seaLegs: 0}], seen = new Set();
  while (queue.length) {
    queue.sort((a, b) => a.months - b.months || a.nodes.length - b.nodes.length || a.id.localeCompare(b.id));
    const current = queue.shift();
    if (seen.has(current.id)) continue;
    seen.add(current.id);
    if (homes.has(current.id)) return {nodes: [...current.nodes].reverse(), months: Math.max(1, current.months), treasury: 2 + (current.nodes.length - 1) * 2 + current.seaLegs * 6, seaLegs: current.seaLegs};
    for (const [from, to, kind] of ROUTES) {
      const next = from === current.id ? to : to === current.id ? from : null;
      if (!next || seen.has(next) || (!ignoreSnow && passClosed(state.month, next, current.id))) continue;
      const region = state.regions.find(item => item.id === next);
      if (!region || !supplyLegPassable(state, actor, region, start.id)) continue;
      queue.push({id: next, nodes: [...current.nodes, next], months: current.months + (kind === 'sea' ? 3 : 1) + (['hills', 'desert'].includes(region.terrain) ? 1 : 0), seaLegs: current.seaLegs + Number(kind === 'sea')});
    }
  }
  return null;
}
export const footholdConnected = (state, entityId, actor) => !!footholdSupplyRoute(state, entityId, actor);

// An isolated depot may still be viable in spring. Only classify a closure
// as seasonal when removing snow alone reconnects a permitted home route.
export function footholdSnowbound(state, entityId, actor) {
  return [12,1,2].includes(state.month) && !footholdConnected(state, entityId, actor)
    && !!footholdSupplyRoute(state, entityId, actor, {ignoreSnow:true});
}

export function depotCargoCalendar(state, shipment) {
  if (!Number.isInteger(shipment.leg) || shipment.route.length < 2) return null;
  return convoyCalendar(state.month, shipment.route, shipment.leg, i =>
    i === shipment.leg ? shipment.legRemaining : shipmentLegMonths(state, shipment.route, i));
}

function rightsThroughArrival(state, entity, actor, schedule) {
  const future = elapsed => convoyDate(state, elapsed);
  if (!hasLocalRight(future(Math.max(1, schedule.months)), entity, actor)) return false;
  return schedule.legs.every(({from,to,elapsed}) => {
    const arrival = future(elapsed);
    return [from,to].every(id => supplyLegPassable(arrival,actor,state.regions.find(r=>r.id===id),entity.theater));
  });
}

export function footholdShipmentQuote(state, entityId, actor = state.player, food = 4) {
  const entity = localEntity(state, entityId), foothold = entity?.foothold, faction = state.factions[actor];
  if (!foothold || foothold.owner !== actor || foothold.level < 1 || !faction || !Number.isInteger(food) || food < 1) return {ok: false, reason: 'unavailable'};
  const route = footholdSupplyRoute(state, entityId, actor);
  if (!route) return {ok: false, reason: footholdSnowbound(state,entityId,actor) ? 'snow' : 'route_cut'};
  const schedule = convoyCalendar(state.month,route.nodes,0,i => shipmentLegMonths(state,route.nodes,i));
  if (!schedule || !rightsThroughArrival(state,entity,actor,schedule)) return {ok:false,reason:'expiring'};
  if (schedule.winterWait) {
    route.workMonths = route.months;
    route.months = schedule.months;
    route.winterWait = schedule.winterWait;
  }
  const committed = (Array.isArray(foothold.shipments) ? foothold.shipments : []).reduce((total, shipment) => total + shipment.food, 0);
  if (foothold.stockFood + committed + food > footholdStorageCapacity(entity)) return {ok: false, reason: 'capacity'};
  if (faction.food < food || faction.treasury < route.treasury) return {ok: false, reason: 'resources'};
  return {ok: true, food, route};
}

export function depotPassClosed(state,shipment) {
  // Older shipments have a whole-route clock and no known position.
  if (!Number.isInteger(shipment.leg)) return shipment.route.some((id,i) =>
    i > 0 && passClosed(state.month,shipment.route[i-1],id));
  return passClosed(state.month,shipment.route[shipment.leg],shipment.route[shipment.leg+1]);
}

export function footholdShipmentRouteOpen(state, entityId, shipment) {
  return shipmentHasPassage(state,entityId,shipment) && !depotPassClosed(state,shipment);
}

export function shipmentHasPassage(state, entityId, shipment) {
  const entity = localEntity(state, entityId), route = shipment?.route;
  if (!entity || !Array.isArray(route) || !route.length || route.at(-1) !== entity.theater || !hasLocalRight(state, entity, shipment.owner)) return false;
  if (Number.isInteger(shipment.leg)) {
    const leg = shipment.leg;
    if (leg < 0 || leg >= route.length || route.length > 1 && leg >= route.length - 1) return false;
    const from = state.regions.find(region => region.id === route[leg]);
    const to = route.length === 1 ? from : state.regions.find(region => region.id === route[leg + 1]);
    if (leg === 0 && !shipmentHome(state, from, shipment.owner)) return false;
    return !!from && !!to && supplyLegPassable(state, shipment.owner, from, entity.theater) && supplyLegPassable(state, shipment.owner, to, entity.theater)
      && (route.length === 1 || shipmentLegMonths(state, route, leg) > 0);
  }
  const first = state.regions.find(region => region.id === route[0]);
  if (!shipmentHome(state, first, shipment.owner)) return false;
  for (let i = 0; i < route.length; i++) {
    const region = state.regions.find(place => place.id === route[i]);
    if (!region || !supplyLegPassable(state, shipment.owner, region, entity.theater)) return false;
    if (i && !ROUTES.some(([a, b]) => a === route[i - 1] && b === route[i] || b === route[i - 1] && a === route[i])) return false;
  }
  return true;
}

export function footholdQuote(state, entityId, actor = state.player) {
  const entity = localEntity(state, entityId), faction = state.factions[actor];
  if (!entity || !faction) return {ok: false, reason: 'unavailable'};
  if (entity.foothold && entity.foothold.owner !== actor) return {ok: false, reason: 'foreign_foothold'};
  const level = entity.foothold?.owner === actor ? entity.foothold.level : 0, next = level + 1;
  if (next > maxFootholdLevel(entity)) return {ok: false, reason: 'maximum'};
  if (entity.foothold?.project) return {ok: false, reason: 'in_progress'};
  if (!hasLocalRight(state, entity, actor)) return {ok: false, reason: 'no_rights'};
  if (next >= 2 && entity.controller !== actor) return {ok: false, reason: 'control'};
  if (next >= 2 && host(state, entity)?.owner !== actor) return {ok: false, reason: 'host_control'};
  if (next === 4 && entity.administrativeStatus !== 'administered') return {ok: false, reason: 'administration'};
  if (!footholdConnected(state, entityId, actor)) return {ok: false, reason: 'route_cut'};
  const cost = costs[next];
  if (!garrison(state, entity, actor, cost.garrison)) return {ok: false, reason: 'garrison'};
  if (faction.treasury < cost.treasury || faction.food < cost.food) return {ok: false, reason: 'resources'};
  const stock = state.markets?.regions?.[entity.theater]?.goods;
  const missingMaterials = Object.entries(footholdMaterialCost(next)).filter(([good,amount]) => !Number.isFinite(stock?.[good]?.stock) || stock[good].stock < amount);
  if (missingMaterials.length) return {ok: false, reason: 'materials', level: next, materials: footholdMaterialCost(next), missingMaterials: missingMaterials.map(([good]) => good)};
  return {ok: true, level: next, ...cost};
}

// The proposing court knows the terms it sent, never the sealed answers.
// Only a named town closes its depot on ratification. Current guards and
// paid shipments continue to use their normal rules until ownership changes.
export function pendingTownReturn(state, actor, id) {
  return !!id && !!state.world?.restitutionConferences?.some(c =>
    c.proposer === actor && c.status === 'pending' &&
    (c.town === id || c.extraTerms?.some(term => term.town === id)));
}

// Keep an established home granary available for civilian relief. Reserve
// extra construction there for a local threat or a new occupation.
function needsMilitaryPost(state, entity, actor) {
  if (pendingTownReturn(state, actor, entity.id)) return false;
  return entity.type!=='provincial_town'||entity.initialController!==actor||entity.foothold?.owner===actor||
    state.armies.some(a=>a.region===entity.theater&&a.owner!==actor&&a.men>0&&
      state.wars.some(war=>war.includes(actor)&&war.includes(a.owner)));
}

// Every court weighs actual demand and route cost. Advanced opponents put
// more weight on a strained field army and a recently surveyed opportunity.
export function chooseAiFoothold(state, actor, reserve = 0) {
  const candidates = state.regions.flatMap(region => region.localEntities || [])
    .filter(entity=>needsMilitaryPost(state,entity,actor))
    .map(entity => ({entity, quote: footholdQuote(state, entity.id, actor)}))
    .filter(candidate => candidate.quote.ok && state.factions[actor].treasury - candidate.quote.treasury >= reserve);
  if (!candidates.length) return null;
  const strategic = ['hard', 'expert'].includes(state.difficulty);
  const rank = ({entity, quote}) => {
    const units = state.armies.filter(army => army.owner === actor && army.region === entity.theater && !army.move && army.men > 0);
    const strained = units.reduce((total, army) => total + Math.max(0, 75 - (army.morale ?? 75)) * Math.min(2, army.men / 1000), 0);
    const route = footholdSupplyRoute(state, entity.id, actor);
    const existing = entity.foothold?.owner === actor ? entity.foothold.level : 0;
    const survey = !existing && entity.proceduralWilderness ? entity.wilderness?.surveyedBy?.[actor] : null;
    const surveyAge = survey ? now(state) - (survey.year * 12 + survey.month) : Infinity;
    const surveyedWindow = surveyAge >= 0 && surveyAge < 18 ? 20 - surveyAge : 0;
    return (existing ? 12 : 36) + surveyedWindow * (strategic ? 1 : 0.5) + strained * (strategic ? 1 : 0.45)
      + Math.min(12, units.reduce((total, army) => total + army.men, 0) / 1000) * (strategic ? 1 : 0.5)
      - Math.max(0, (route?.months || 1) - 1) * (strategic ? 3 : 4) - quote.treasury / (strategic ? 3 : 2);
  };
  return candidates.sort((a, b) => rank(b) - rank(a) || a.entity.id.localeCompare(b.entity.id))[0].entity;
}

// Withdraw one empty base only after three monthly supply failures. A force
// here or marching here, stored food, or a pending delivery keeps it useful.
export function chooseAiFootholdAbandon(state, actor) {
  return state.regions.flatMap(region => region.localEntities || [])
    .filter(entity => {
      const base = entity.foothold;
      return base?.owner === actor && base.level >= 1 && !base.project
        && base.isolationMonths >= 3 && base.stockFood === 0
        && !(base.shipments || []).length && hasLocalRight(state, entity, actor)
        && !footholdConnected(state, entity.id, actor) && !footholdSnowbound(state,entity.id,actor)
        && !state.armies.some(army => army.owner === actor && army.men > 0
          && (army.region === entity.theater || army.move?.to === entity.theater));
    })
    .sort((a, b) => a.id.localeCompare(b.id))[0] || null;
}

// Advanced courts can move a missing construction batch from an owned market.
// The normal market order still prepays, reserves finite stock and travels the
// actual route; the base is built only after the batch reaches its destination.
export function chooseAiFootholdMaterialOrder(state, actor) {
  if (!['hard', 'expert'].includes(state.difficulty) || state.factions[actor]?.treasury < 70) return null;
  const candidates = [];
  for (const entity of state.regions.flatMap(region => region.localEntities || [])) {
    if (!needsMilitaryPost(state,entity,actor)) continue;
    const need = footholdQuote(state, entity.id, actor);
    if (need.reason !== 'materials') continue;
    const destination = state.markets?.regions?.[entity.theater], armyMen = state.armies.filter(army => army.owner === actor && army.region === entity.theater && army.men > 0 && !army.move).reduce((sum, army) => sum + army.men, 0);
    for (const good of need.missingMaterials) {
      const local = destination?.goods?.[good], short = need.materials[good] - (local?.stock || 0);
      if (short < 1 || short <= Math.max(0, (local?.production || 0) - (local?.consumption || 0)) * 3) continue;
      if (state.markets?.shipments?.some(shipment => shipment.buyer === actor && shipment.destination === entity.theater && shipment.commodity === good && ['traveling', 'blocked'].includes(shipment.status))) continue;
      for (const source of state.regions.filter(region => region.owner === actor && region.id !== entity.theater)) {
        if ((state.markets?.regions?.[source.id]?.goods?.[good]?.stock || 0) < short + 1) continue;
        const request = {seller: actor, buyer: actor, origin: source.id, destination: entity.theater, commodity: good, quantity: short};
        const quote = quoteTrade(state, request);
        if (quote.ok && state.factions[actor].treasury - quote.total >= (costs[need.level]?.treasury || 0) + 25)
          candidates.push({request, score: armyMen / 1000 + (entity.foothold?.level || 0) * 2 - quote.months - quote.total / 5});
      }
    }
  }
  candidates.sort((a, b) => b.score - a.score || a.request.destination.localeCompare(b.request.destination) || a.request.commodity.localeCompare(b.request.commodity) || a.request.origin.localeCompare(b.request.origin));
  return candidates[0]?.request || null;
}

export function chooseAiFootholdShipment(state, actor) {
  const faction = state.factions[actor];
  if (!faction || faction.food < 12 || faction.treasury < 20) return null;
  const strategic = ['hard', 'expert'].includes(state.difficulty);
  const candidates = [];
  for (const entity of state.regions.flatMap(region => region.localEntities || [])) {
    const base = entity.foothold;
    if (base?.owner !== actor || base.level < 1 || pendingTownReturn(state, actor, entity.id)) continue;
    const capacity = footholdStorageCapacity(entity);
    const committed = (base.shipments || []).reduce((sum, shipment) => sum + shipment.food, 0);
    const available = base.stockFood + committed;
    const armies = state.armies.filter(army => army.owner === actor && army.region === entity.theater && army.men > 0 && !army.move);
    // An already ordered AI expedition may need this depot before its army
    // arrives. Count only future, automatic stops on a live saved route; a
    // cancelled or interrupted plan must not keep drawing advance shipments.
    const incoming = state.armies.filter(army => {
      const order = army.expedition, index = order?.nodes?.indexOf(entity.theater) ?? -1;
      return army.owner === actor && army.men > 0 && army.region !== entity.theater
        && order?.status === 'active' && Array.isArray(order.stagingAutoLoad)
        && order.stagingAutoLoad.includes(entity.theater) && index >= order.nextIndex;
    });
    const demand = Math.min(capacity, Math.max(4, [...armies, ...incoming].reduce((sum, army) => sum + Math.max(2, Math.ceil(army.men / 2000) * 2), 0)));
    const food = Math.min(4, demand - available, capacity - available, faction.food - 8);
    if (food < 1) continue;
    const quote = footholdShipmentQuote(state, entity.id, actor, food);
    if (!quote.ok) continue;
    if (armies.some(a=>a.expedition?.surveyPost&&a.expedition.localObjectiveId===entity.id)
        && entity.access?.[actor] <= now(state)+quote.route.months+5) continue;
    const strain = armies.reduce((sum, army) => sum + Math.max(0, 85 - (army.morale ?? 75)) * Math.min(2, army.men / 1000), 0);
    const score = strain + (demand - available) * 5 + [...armies, ...incoming].reduce((sum, army) => sum + army.men, 0) / 1000
      + (incoming.length ? 12 : 0) - quote.route.months * 2 - quote.route.treasury / 3;
    candidates.push({id: entity.id, food, score});
  }
  if (!candidates.length) return null;
  if (strategic) candidates.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
  return candidates[0];
}

export function resupplyAiAtFoothold(state, actor) {
  const choices = state.regions.flatMap(region => region.localEntities || []).flatMap(entity => {
    if (entity.foothold?.owner !== actor || entity.foothold.level < 1 || entity.foothold.stockFood < 2 || !hasLocalRight(state, entity, actor)) return [];
    const present = state.armies.filter(army => army.owner === actor && army.region === entity.theater && !army.move && army.men > 0);
    if (!present.length) return [];
    if (present.some(a=>a.expedition?.surveyPost&&a.expedition.localObjectiveId===entity.id) &&
        entity.foothold.stockFood < 3 + 3 * present.reduce((sum,a)=>sum+Math.ceil(a.men/5000),0)) return [];
    // Today's ration has already been consumed. Keep enough for the next
    // three possible snow months before spending two on a morale boost.
    const road = footholdSupplyRoute(state, entity.id, actor, {ignoreSnow:true})?.nodes;
    if (road && road.length > 1) {
      const closed = [1,2,3].filter(delay => road.some((id,i) => i &&
        passClosed(convoyDate(state,delay).month, road[i-1], id))).length;
      const ration = present.reduce((total,army) => total + Math.ceil(army.men / 5000), 0);
      // An autumn detachment may already be using the same stock before
      // snow begins. Protect the approach months as well as the closure.
      const horizon = present.some(a=>a.expedition?.southernPost) && [9,10].includes(state.month) &&
        road.some((id,i)=>i && passClosed(12,road[i-1],id)) ? 14-state.month : closed;
      if (entity.foothold.stockFood < 2 + horizon * ration) return [];
    }
    return present.filter(army => army.morale < 85).map(army => ({entity, army}));
  });
  choices.sort((a, b) => a.army.morale - b.army.morale || b.army.men - a.army.men || a.army.id.localeCompare(b.army.id));
  const chosen = choices[0];
  return chosen ? resupplyAtFoothold(state, chosen.entity.id, chosen.army.id, actor) : {ok: false, reason: 'unavailable'};
}

export function startFoothold(state, entityId, actor = state.player) {
  const quote = footholdQuote(state, entityId, actor);
  if (!quote.ok) return quote;
  const entity = localEntity(state, entityId), faction = state.factions[actor];
  for (const [good, amount] of Object.entries(footholdMaterialCost(quote.level))) {
    const item = state.markets.regions[entity.theater].goods[good];
    item.stock -= amount;
    item.usedForConstruction = (item.usedForConstruction || 0) + amount;
  }
  faction.treasury -= quote.treasury; faction.food -= quote.food;
  entity.foothold ||= {owner: actor, level: 0, stockFood: 0, project: null, isolationMonths: 0};
  entity.foothold.project = {actor, targetLevel: quote.level, remaining: quote.months, materials: footholdMaterialCost(quote.level), started: {year: state.year, month: state.month}};
  return {ok: true, ...quote};
}

export function abandonFoothold(state, entityId, actor = state.player) {
  const entity = localEntity(state, entityId), foothold = entity?.foothold;
  if (!foothold || foothold.owner !== actor) return {ok: false, reason: 'unavailable'};
  entity.lastFootholdLoss = {owner: actor, level: foothold.level, stockFood: foothold.stockFood, shipmentFood: (foothold.shipments || []).reduce((sum, item) => sum + item.food, 0), year: state.year, month: state.month, reason: 'abandoned'};
  entity.foothold = null;
  if (entity.type === 'village' && state.world?.localAdministrators) delete state.world.localAdministrators[entityId];
  return {ok: true};
}

export function stockFoothold(state, entityId, actor = state.player, food = 1) {
  const quote = footholdShipmentQuote(state, entityId, actor, food);
  if (!quote.ok) return quote;
  const foothold = localEntity(state, entityId).foothold;
  state.factions[actor].food -= food;
  state.factions[actor].treasury -= quote.route.treasury;
  if (!Array.isArray(foothold.shipments)) foothold.shipments = [];
  const shipment = {id: `foothold-shipment:${state.nextFootholdShipmentId || 1}`, owner: actor, food, route: [...quote.route.nodes], leg: 0, legRemaining: shipmentLegMonths(state, quote.route.nodes, 0), remaining: quote.route.workMonths ?? quote.route.months, transportCost: quote.route.treasury, blockedMonths: 0, sent: {year: state.year, month: state.month}};
  state.nextFootholdShipmentId = (state.nextFootholdShipmentId || 1) + 1;
  foothold.shipments.push(shipment);
  return {ok: true, shipment};
}

export function resupplyAtFoothold(state, entityId, armyId, actor = state.player) {
  const entity = localEntity(state, entityId), foothold = entity?.foothold, army = state.armies.find(unit => unit.id === armyId);
  if (!foothold || foothold.owner !== actor || foothold.level < 1 || foothold.stockFood < 2 || !hasLocalRight(state, entity, actor) || !army || army.owner !== actor || army.region !== entity.theater || army.move || army.morale >= 100) return {ok: false, reason: 'unavailable'};
  foothold.stockFood -= 2;
  army.morale = Math.min(100, army.morale + Math.min(8, foothold.level * 2 + 2));
  return {ok: true, morale: army.morale, stockFood: foothold.stockFood};
}

export function footholdRationLoadQuote(state, entityId, armyId, actor = state.player) {
  const entity = localEntity(state, entityId), foothold = entity?.foothold;
  const army = state.armies.find(unit => unit.id === armyId);
  if (!army || army.owner !== actor || army.men <= 0 || army.move || army.siege
      || army.region !== entity?.theater
      || !foothold || foothold.owner !== actor || foothold.level < 1 || !hasLocalRight(state, entity, actor)) {
    return {ok: false, reason: 'unavailable'};
  }
  const capacity = Math.ceil(army.men / 1000 * MARCH_CONFIG.provisionCapacityPerThousand);
  const carried = Math.max(0, Number.isFinite(army.provisions) ? Math.floor(army.provisions) : capacity);
  const stockFood = Math.max(0, Math.floor(foothold.stockFood || 0));
  const max = Math.max(0, Math.min(capacity - carried, stockFood));
  return {ok: max > 0, reason: max > 0 ? null : 'no_space_or_food', max, capacity, carried, stockFood};
}

export function loadArmyAtFoothold(state, entityId, armyId, amount, actor = state.player) {
  const quote = footholdRationLoadQuote(state, entityId, armyId, actor);
  if (!quote.ok) return quote;
  if (!Number.isSafeInteger(amount) || amount < 1 || amount > quote.max) return {ok: false, reason: 'invalid_amount'};
  const foothold = localEntity(state, entityId).foothold;
  const army = state.armies.find(unit => unit.id === armyId);
  foothold.stockFood -= amount;
  army.provisions = quote.carried + amount;
  return {ok: true, loaded: amount, stockFood: foothold.stockFood, provisions: army.provisions};
}

export function expeditionStagingLoadQuote(state, entityId, armyId, actor = state.player) {
  const army = state.armies.find(unit => unit.id === armyId);
  if (army?.expedition?.status !== 'paused' || army.expedition.reason !== 'staging'
      || !army.expedition.stagingStops?.includes(army.region)) return {ok: false, reason: 'unavailable'};
  return footholdRationLoadQuote(state, entityId, armyId, actor);
}

export function loadExpeditionAtFoothold(state, entityId, armyId, amount, actor = state.player) {
  const quote = expeditionStagingLoadQuote(state, entityId, armyId, actor);
  return quote.ok ? loadArmyAtFoothold(state, entityId, armyId, amount, actor) : quote;
}

// An army can cover several local projects in the same theater. Use
// the highest actual requirement, matching the monthly construction tick.
export function footholdCrewRequired(state, region, actor) {
  let minimum = 0;
  for (const entity of region.localEntities || []) {
    const post = entity.foothold, project = post?.project;
    if (post?.owner !== actor || !project || !hasLocalRight(state, entity, actor)
        || !footholdConnected(state, entity.id, actor)) continue;
    minimum = Math.max(minimum, costs[project.targetLevel]?.garrison || 0);
  }
  return minimum;
}

export function advanceFootholds(state) {
  for (const region of state.regions) for (const entity of region.localEntities || []) {
    const foothold = entity.foothold;
    if (!foothold) continue;
    const actor = foothold.owner;
    if (!hasLocalRight(state, entity, actor)) { entity.lastFootholdLoss = {owner: actor, level: foothold.level, stockFood: foothold.stockFood, shipmentFood: (Array.isArray(foothold.shipments) ? foothold.shipments : []).reduce((sum, item) => sum + item.food, 0), year: state.year, month: state.month}; entity.foothold = null; if (entity.type === 'village' && state.world?.localAdministrators) delete state.world.localAdministrators[entity.id]; continue; }
    foothold.isolationMonths = footholdSupplyRoute(state, entity.id, actor, {ignoreSnow: true}) ? 0 : Math.min(3, (foothold.isolationMonths || 0) + 1);
    const capacity = footholdStorageCapacity(entity);
    if (foothold.stockFood > capacity) { entity.lastFootholdSpillage = {food: foothold.stockFood - capacity, year: state.year, month: state.month}; foothold.stockFood = capacity; }
    if (!Array.isArray(foothold.shipments)) foothold.shipments = [];
    for (const shipment of [...(foothold.shipments || [])]) {
      if (!shipmentHasPassage(state, entity.id, shipment)) {
        shipment.blockedMonths = (shipment.blockedMonths || 0) + 1;
        if (shipment.blockedMonths < 3) continue;
        entity.lastShipmentLoss = {id: shipment.id, owner: actor, food: shipment.food, year: state.year, month: state.month, reason: 'route_cut'};
      } else {
        shipment.blockedMonths = 0;
        if (depotPassClosed(state,shipment)) continue;
        shipment.remaining--;
        if (Number.isInteger(shipment.leg) && --shipment.legRemaining === 0 && shipment.route.length > 1) {
          shipment.leg++;
          if (shipment.leg < shipment.route.length - 1) shipment.legRemaining = shipmentLegMonths(state, shipment.route, shipment.leg);
        }
        if (shipment.remaining > 0) continue;
        const delivered = Math.min(shipment.food, Math.max(0, footholdStorageCapacity(entity) - foothold.stockFood));
        foothold.stockFood += delivered;
        if (delivered < shipment.food) entity.lastShipmentLoss = {id: shipment.id, owner: actor, food: shipment.food - delivered, year: state.year, month: state.month, reason: 'capacity'};
      }
      foothold.shipments.splice(foothold.shipments.indexOf(shipment), 1);
    }
    const project = foothold.project;
    if (!project) continue;
    const cost = costs[project.targetLevel];
    if (!cost || !footholdConnected(state, entity.id, actor) || !garrison(state, entity, actor, cost.garrison)) continue;
    if (--project.remaining <= 0) { foothold.level = project.targetLevel; foothold.project = null; }
  }
  return state;
}
