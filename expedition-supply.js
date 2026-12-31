import {diplomaticFunds} from './diplomatic-budget.js';
import {ROUTES} from './data.js?v=world-main-merge-1';
import {militaryAccessStatus} from './border-access.js?v=world-main-merge-1';
import {reportedControl} from './control-intelligence.js?v=world-main-merge-1';
import {footholdSupplyRoute} from './foothold.js';
import {villageFoodQuote, takeVillageFood} from './local-villages.js';
import {passClosed, convoyCalendar, convoyDate} from './march-geography.js';

const neighbors = new Map(), seaNeighbors = new Map();
for (const [from, to, kind] of ROUTES) {
  const graph = kind === 'sea' ? seaNeighbors : neighbors;
  if (!graph.has(from)) graph.set(from, []);
  if (!graph.has(to)) graph.set(to, []);
  graph.get(from).push(to);
  graph.get(to).push(from);
}

// Cargo in transit belongs to the paying command. An agreed merger passes
// it to the successor without changing its route. A defector takes only
// provisions already on hand and cannot order more on the old budget.
export function transferFieldCommand(army, owner, {defection = false} = {}) {
  for (const mode of ['land', 'sea']) {
    const cargo = army[mode + 'SupplyCargo'];
    if (defection) {
      delete army[mode + 'SupplyPlan'];
      if (cargo) cargo.shipments = [];
    } else {
      for (const shipment of cargo?.shipments || []) {
        if (shipment.owner === army.owner) shipment.owner = owner;
      }
    }
  }
  if (army.owner !== owner && army.expedition) {
    delete army.expedition.southernPost;
    delete army.expedition.forwardPost;
    delete army.expedition.surveyPost;
    delete army.expedition.postSource;
  }
  army.owner = owner;
}

export function supplyNetwork(state, owner) {
  const places = new Map(state.regions.map(region => [region.id, region]));
  const connected = new Set(state.regions.filter(region => region.owner === owner && region.administrativeStatus === 'integrated').map(region => region.id));
  const queue = [...connected];
  for (let index = 0; index < queue.length; index++) {
    for (const id of neighbors.get(queue[index]) || []) {
      if (connected.has(id) || passClosed(state.month, queue[index], id)) continue;
      const region = places.get(id);
      if (!region) continue;
      const access = militaryAccessStatus(state, owner, id, region.owner);
      // A wilderness outpost charter admits a militia to one site, not a
      // theater-wide corridor for field supply or onward military passage.
      if (!access.allowed || ['war', 'unconfirmed', 'outpost_charter'].includes(access.basis)) continue;
      connected.add(id);
      queue.push(id);
    }
  }
  return connected;
}

// Passage makes a land route possible; it does not fill a field army's
// ration bags. Find the shortest legal path to a real integrated home before
// quoting the food and handling cost of each monthly dispatch.
function landSupplyRoute(state, owner, destination) {
  const places = new Map(state.regions.map(region => [region.id, region]));
  const homes = new Set(state.regions.filter(region => region.owner === owner && region.administrativeStatus === 'integrated').map(region => region.id));
  const queue = [[destination]], seen = new Set([destination]);
  for (let index = 0; index < queue.length; index++) {
    const path = queue[index], here = path[0];
    if (homes.has(here)) return path;
    for (const id of neighbors.get(here) || []) {
      if (seen.has(id) || passClosed(state.month, here, id)) continue;
      seen.add(id);
      const region = places.get(id);
      if (!region) continue;
      const access = militaryAccessStatus(state, owner, id, region.owner);
      if (!access.allowed || ['war', 'unconfirmed', 'outpost_charter'].includes(access.basis)) continue;
      queue.push([id, ...path]);
    }
  }
  return null;
}

// Trace each sea leg back to a connected departure coast. Every intermediate
// port must be held, able to carry its own garrison and guarded by a stationary
// force. A shortest valid chain is chosen; missing guards cannot be bypassed
// by treating a distant sea edge as a land connection.
function maritimeSupplyRoute(state, army, connected) {
  const places = new Map(state.regions.map(region => [region.id, region]));
  const queue = [[army.region]], seen = new Set([army.region]);
  for (let index = 0; index < queue.length; index++) {
    const path = queue[index], here = path[0];
    for (const id of seaNeighbors.get(here) || []) {
      if (connected.has(id)) return [id, ...path];
      if (seen.has(id)) continue;
      seen.add(id);
      if (!stagingPortOpen(state, army.owner, id, places)) continue;
      queue.push([id, ...path]);
    }
  }
  return null;
}

function stagingPortOpen(state, owner, id, places = new Map(state.regions.map(region => [region.id, region]))) {
  const coast = places.get(id);
  if (!coast || coast.owner !== owner || !['occupied', 'integrated'].includes(coast.administrativeStatus)) return false;
  const forces = state.armies.filter(unit => unit.owner === owner && unit.region === id && unit.men > 0);
  return forces.reduce((sum, unit) => sum + unit.men, 0) <= Math.max(0, coast.supply || 0) * 1000
    && forces.some(unit => unit.men >= 1000 && !unit.move);
}

function seaCargoLegOpen(state, army, shipment, connected) {
  const route = shipment?.route, leg = shipment?.leg;
  if (shipment?.owner !== army.owner || army.move || !Array.isArray(route) || !Number.isInteger(leg) || leg < 0 || leg >= route.length - 1) return false;
  const from = route[leg], to = route[leg + 1];
  if (!seaNeighbors.get(from)?.includes(to) || route.at(-1) !== army.region) return false;
  if (leg === 0 && !connected.has(from)) return false;
  if (leg > 0 && !stagingPortOpen(state, army.owner, from)) return false;
  if (leg < route.length - 2) return stagingPortOpen(state, army.owner, to);
  const landing = state.regions.find(place => place.id === to);
  if (!landing) return false;
  const access = militaryAccessStatus(state, army.owner, to, landing.owner);
  const load = state.armies.filter(unit => unit.owner === army.owner && unit.region === to && unit.men > 0).reduce((sum, unit) => sum + unit.men, 0);
  return access.allowed && !['war', 'unconfirmed'].includes(access.basis) && load <= Math.max(0, landing.supply || 0) * 1000;
}

function validSupplyPlan(plan) {
  return plan === undefined || !!plan && !Array.isArray(plan) &&
    Number.isInteger(plan.reserveMonths) && plan.reserveMonths >= 1 && plan.reserveMonths <= 3 &&
    typeof plan.paused === 'boolean';
}
export const validSeaSupplyPlan = army => validSupplyPlan(army?.seaSupplyPlan);
export const validLandSupplyPlan = army => validSupplyPlan(army?.landSupplyPlan);

// This is a standing order for future monthly dispatches, not an immediate
// purchase. In-flight cargo keeps travelling when the player pauses dispatch.
function setSupplyPlan(key, state, armyId, reserveMonths, paused = false) {
  const army = state.armies.find(unit => unit.id === armyId && unit.owner === state.player && unit.men > 0);
  if (state.dlc || !army || !Number.isInteger(reserveMonths) || reserveMonths < 1 || reserveMonths > 3 || typeof paused !== 'boolean') return {ok: false, reason: 'unavailable'};
  army[key] = {reserveMonths, paused};
  return {ok: true, plan: army[key]};
}
export const setSeaSupplyPlan = setSupplyPlan.bind(null, 'seaSupplyPlan');
export const setLandSupplyPlan = setSupplyPlan.bind(null, 'landSupplyPlan');

export function validSeaSupplyCargo(state, army) {
  const cargo = army?.seaSupplyCargo;
  if (cargo === undefined) return true; // Older saves predate field-army sea shipments.
  if (!cargo || typeof cargo !== 'object' || Array.isArray(cargo) || !Number.isInteger(cargo.stockFood) || cargo.stockFood < 0 || cargo.stockFood > 100 || !Array.isArray(cargo.shipments) || cargo.shipments.length > 12) return false;
  const ids = new Set(), regions = new Set(state.regions?.map(place => place.id));
  for (const shipment of cargo.shipments) {
    const route = shipment?.route;
    // A newly moved army can leave paid cargo bound for its former port until
    // the next supply tick records the loss. That interim state must be savable.
    if (!shipment || typeof shipment.id !== 'string' || shipment.id.length > 120 || !shipment.id.startsWith(`sea-cargo:${army.id}:`) || ids.has(shipment.id) || shipment.owner !== army.owner || !Number.isInteger(shipment.food) || shipment.food < 1 || shipment.food > 100 || !Array.isArray(route) || route.length < 2 || route.length > state.regions.length || new Set(route).size !== route.length || route.some(id => !regions.has(id)) || route.some((id, index) => index > 0 && !seaNeighbors.get(route[index - 1])?.includes(id)) || !Number.isInteger(shipment.leg) || shipment.leg < 0 || shipment.leg >= route.length - 1 || !Number.isInteger(shipment.blockedMonths) || shipment.blockedMonths < 0 || shipment.blockedMonths > 2 || !Number.isInteger(shipment.sent?.year) || !Number.isInteger(shipment.sent?.month) || shipment.sent.month < 1 || shipment.sent.month > 12 || shipment.sent.year * 12 + shipment.sent.month > state.year * 12 + state.month) return false;
    ids.add(shipment.id);
  }
  if (cargo.stockFood + cargo.shipments.reduce((sum, shipment) => sum + shipment.food, 0) > 100) return false;
  const loss = cargo.lastLoss;
  return loss === undefined || !!loss && ['army_moved', 'route_cut'].includes(loss.reason) && Number.isInteger(loss.food) && loss.food >= 1 && loss.food <= 100 && Number.isInteger(loss.year) && Number.isInteger(loss.month) && loss.month >= 1 && loss.month <= 12 && loss.year * 12 + loss.month <= state.year * 12 + state.month;
}

export function validLandSupplyCargo(state, army) {
  const cargo = army?.landSupplyCargo;
  if (cargo === undefined) return true;
  if (!cargo || typeof cargo !== 'object' || Array.isArray(cargo) || !Number.isInteger(cargo.stockFood) || cargo.stockFood < 0 || cargo.stockFood > 100 || !Array.isArray(cargo.shipments) || cargo.shipments.length > 12) return false;
  const ids = new Set(), regions = new Set(state.regions?.map(place => place.id));
  for (const shipment of cargo.shipments) {
    const route = shipment?.route;
    if (!shipment || typeof shipment.id !== 'string' || shipment.id.length > 120 || !shipment.id.startsWith(`land-cargo:${army.id}:`) || ids.has(shipment.id) || shipment.owner !== army.owner || !Number.isInteger(shipment.food) || shipment.food < 1 || shipment.food > 100 || !Array.isArray(route) || route.length < 2 || route.length > state.regions.length || new Set(route).size !== route.length || route.at(-1) !== shipment.destination || route.some(id => !regions.has(id)) || route.some((id, index) => index > 0 && !neighbors.get(route[index - 1])?.includes(id)) || !Number.isInteger(shipment.leg) || shipment.leg < 0 || shipment.leg >= route.length - 1 || !Number.isInteger(shipment.blockedMonths) || shipment.blockedMonths < 0 || shipment.blockedMonths > 2 || !Number.isInteger(shipment.sent?.year) || !Number.isInteger(shipment.sent?.month) || shipment.sent.month < 1 || shipment.sent.month > 12 || shipment.sent.year * 12 + shipment.sent.month > state.year * 12 + state.month) return false;
    ids.add(shipment.id);
  }
  if (cargo.stockFood + cargo.shipments.reduce((sum, shipment) => sum + shipment.food, 0) > 100) return false;
  const loss = cargo.lastLoss;
  return loss === undefined || !!loss && ['army_moved', 'route_cut'].includes(loss.reason) && Number.isInteger(loss.food) && loss.food >= 1 && loss.food <= 100 && Number.isInteger(loss.year) && Number.isInteger(loss.month) && loss.month >= 1 && loss.month <= 12 && loss.year * 12 + loss.month <= state.year * 12 + state.month;
}

// A route may be legal now but lose access before the column can cross.
function permitsCoverTrip(state, army, route, leg, first) {
  const plan = convoyCalendar(state.month, route, leg, undefined, first);
  return plan.legs.every(({elapsed}, i) =>
    landCargoLegOpen(convoyDate(state, elapsed), army, {route, leg: leg + i}));
}

function landCargoLegOpen(state, army, shipment) {
  const {route, leg} = shipment;
  if (army.move || route.at(-1) !== army.region || !neighbors.get(route[leg])?.includes(route[leg + 1])) return false;
  for (const id of [route[leg], route[leg + 1]]) {
    const place = state.regions.find(region => region.id === id);
    if (!place) return false;
    const access = militaryAccessStatus(state, army.owner, id, place.owner);
    if (!access.allowed || ['war', 'unconfirmed', 'outpost_charter'].includes(access.basis)) return false;
  }
  return leg !== 0 || state.regions.some(place => place.id === route[0] && place.owner === army.owner && place.administrativeStatus === 'integrated');
}

// The convoy has reported a blocked leg. Only use delivered control reports
// to quote a detour. Never restart at home or backtrack over paid legs.
export function landDetourQuote(state, armyId, shipmentId, owner = state.player) {
  const army = state.armies.find(unit => unit.id === armyId && unit.owner === owner && unit.men > 0);
  const shipment = army?.landSupplyCargo?.shipments?.find(item => item.id === shipmentId);
  if (state.dlc || !shipment || !state.factions[owner] || army.move || !shipment.blockedMonths ||
      shipment.destination !== army.region || !validLandSupplyCargo(state, army)) return {ok: false, reason: 'unavailable'};
  const {route, leg} = shipment;
  const allowed = id => {
    const controller = reportedControl(state, owner, id)?.owner;
    if (!controller || controller === 'shared') return false;
    const access = militaryAccessStatus(state, owner, id, controller);
    return access.allowed && !['war', 'unconfirmed', 'outpost_charter', 'local_home'].includes(access.basis);
  };
  const current = route[leg];
  if (!allowed(current)) return {ok: false, reason: 'no_route'};
  const seen = new Set([...route.slice(0, leg + 1), route[leg + 1]]);
  const queue = [[current]];
  for (let i = 0; i < queue.length; i++) {
    const path = queue[i];
    for (const next of neighbors.get(path.at(-1)) || []) {
      if (seen.has(next) || !allowed(next) || passClosed(state.month, path.at(-1), next)) continue;
      seen.add(next);
      const remaining = [...path, next];
      if (next === army.region) {
        // Two coins for reloading, plus the normal two per additional leg.
        const treasury = 2 + 2 * Math.max(0, remaining.length - (route.length - leg));
        const affordable = state.factions[owner].treasury >= treasury;
        return {ok: affordable, ...(!affordable ? {reason: 'resources'} : {}),
          remaining, treasury, food: shipment.food, months: convoyCalendar(state.month, remaining).months};
      }
      queue.push(remaining);
    }
  }
  return {ok: false, reason: 'no_route'};
}

export function rerouteLandCargo(state, armyId, shipmentId, owner = state.player) {
  const quote = landDetourQuote(state, armyId, shipmentId, owner);
  if (!quote.ok) return quote;
  const army = state.armies.find(unit => unit.id === armyId && unit.owner === owner);
  const shipment = army.landSupplyCargo.shipments.find(item => item.id === shipmentId);
  const route = [...shipment.route.slice(0, shipment.leg), ...quote.remaining];
  // Recheck every remaining edge against actual transit rights. A refusal
  // does not identify the hidden controller or spend the cargo owner's gold.
  if (!permitsCoverTrip(state, army, route, shipment.leg, 1)) return {ok: false, reason: 'closed'};
  state.factions[owner].treasury -= quote.treasury;
  shipment.route = route;
  shipment.blockedMonths = 0;
  return quote;
}

function divertAIConvoy(state, army) {
  if (army.owner === state.player || !['hard','expert'].includes(state.difficulty)) return;
  for (const shipment of army.landSupplyCargo?.shipments || []) {
    if (!shipment.blockedMonths || landCargoLegOpen(state, army, shipment)) continue;
    const quote = landDetourQuote(state, army.id, shipment.id, army.owner);
    if (quote.ok && state.factions[army.owner].treasury >= quote.treasury + 10 &&
        rerouteLandCargo(state, army.id, shipment.id, army.owner).ok) break;
  }
}

function recordCargoLoss(state, cargo, shipment, reason) {
  const prior = cargo.lastLoss;
  if (prior?.year === state.year && prior.month === state.month && prior.reason === reason) prior.food += shipment.food;
  else cargo.lastLoss = {food: shipment.food, reason, year: state.year, month: state.month};
}

function releaseOldDestination(state, army, cargo) {
  if (!cargo?.shipments.length) return;
  cargo.shipments = cargo.shipments.filter(shipment => {
    if (shipment.route.at(-1) === army.region) return true;
    recordCargoLoss(state, cargo, shipment, 'army_moved');
    return false;
  });
}

function advanceFieldCargo(state, army, cargo, legOpen, connected) {
  if (!cargo?.shipments.length) return;
  cargo.shipments = cargo.shipments.filter(shipment => {
    if (!legOpen(state, army, shipment, connected)) {
      shipment.blockedMonths++;
      if (shipment.blockedMonths < 3) return true;
      recordCargoLoss(state, cargo, shipment, 'route_cut');
      return false;
    }
    shipment.blockedMonths = 0;
    // Legal checks stay first. A revoked permit can strand a column even
    // while it waits for the thaw. Snow alone never spoils paid freight.
    if (passClosed(state.month, shipment.route[shipment.leg], shipment.route[shipment.leg + 1])) return true;
    shipment.leg++;
    if (shipment.leg < shipment.route.length - 1) return true;
    cargo.stockFood += shipment.food;
    return false;
  });
}

export function armyExpeditionSupply(state, army, connected = supplyNetwork(state, army?.owner)) {
  const region = state.regions.find(place => place.id === army?.region), faction = state.factions[army?.owner];
  if (!region || !faction || !army?.men || state.dlc) return {status: 'unavailable'};
  const localLoad = army.men + state.armies.filter(unit => unit.id !== army.id && unit.owner === army.owner && unit.region === region.id && unit.men > 0).reduce((sum, unit) => sum + unit.men, 0);
  const home=state.localCampaign?.id===army.owner&&region.localEntities?.find(entity=>entity.id===army.owner&&entity.controller===army.owner);
  if(home&&localLoad<=Math.max(100,Math.floor(home.population*.15))&&home.food>=2)return {status:'full',basis:'local_home'};
  const capacity = Math.max(0, region.supply || 0) * 1000;
  if (region.owner === army.owner && region.administrativeStatus === 'integrated' && localLoad <= capacity) return {status: 'full'};
  const depot = (region.localEntities || []).find(entity => entity.foothold?.owner === army.owner && entity.foothold.level >= 1 && entity.foothold.stockFood >= Math.max(1, Math.ceil(army.men / 5000)) && footholdSupplyRoute(state, entity.id, army.owner, {ignoreSnow: true}));
  const fieldRation = Math.max(1, Math.ceil(army.men / 5000));
  // Use an expedition's own delivered objective stock before ordering
  // another paid field convoy. Incoming supplies are not edible yet.
  if (depot && !army.move && army.expedition?.localObjectiveId === depot.id &&
      army.expedition.status === 'completed' && !army.landSupplyCargo?.stockFood)
    return {status: 'depot', entityId: depot.id, food: fieldRation};
  if (connected.has(region.id)) {
    // A controlled theater within its own carrying capacity can feed its
    // garrison locally. A foreign passage treaty supplies no such food.
    if (region.owner === army.owner && localLoad <= capacity) return {status: 'full'};
    let expiring = false;
    if (localLoad <= capacity) {
      const route = landSupplyRoute(state, army.owner, region.id);
      const food = fieldRation;
      const treasury = route ? Math.max(1, route.length - 1) * 2 + food : 0;
      if (route && faction.food >= food && faction.treasury >= treasury) {
        expiring = !army.move && !permitsCoverTrip(state, army, route, 0, 0);
        if (!expiring) return {status: 'land_supply', route, food, treasury};
      }
    }
    if (army.landSupplyCargo?.stockFood >= fieldRation) return {status: 'land_supply', route: [region.id], food: fieldRation, treasury: 0, basis: 'stock'};
    if (depot) return {status: 'depot', entityId: depot.id, food: Math.max(1, Math.ceil(army.men / 5000))};
    const sellers = (region.localEntities || []).filter(entity => entity.type === 'village' && entity.controller === army.owner)
      .map(({id}) => ({id, ...villageFoodQuote(state, id, army.owner, {fieldDemand: fieldRation})}))
      .filter(offer => offer.ok)
      .sort((a, b) => a.treasury / a.food - b.treasury / b.food || b.food - a.food || a.id.localeCompare(b.id));
    const orders = [];
    let needed = fieldRation, treasury = 0;
    for (const seller of sellers) {
      const price = seller.treasury / seller.food;
      const food = Math.min(needed, seller.food, Math.floor((faction.treasury - treasury) / price));
      if (!food) break;
      orders.push({id: seller.id, food});
      treasury += food * price;
      needed -= food;
      if (!needed) break;
    }
    if (orders.length) return {status: 'village_support', entityId: orders[0].id, orders,
      food: fieldRation - needed, required: fieldRation, treasury, shortfall: needed};
    return expiring ? {status: 'partial', reason: 'expiring'} : {status: 'partial'};
  }
  if (army.landSupplyCargo?.stockFood >= fieldRation) return {status: 'land_supply', route: [region.id], food: fieldRation, treasury: 0, basis: 'stock'};
  // A sea edge is not a free continuation of the land supply network. A
  // coastal expedition must fund a fresh shipment each month; an already
  // stocked local depot can instead feed the army from its finite reserve.
  if (depot) return {status: 'depot', entityId: depot.id, food: Math.max(1, Math.ceil(army.men / 5000))};
  const seaRoute = maritimeSupplyRoute(state, army, connected);
  const landing = militaryAccessStatus(state, army.owner, region.id, region.owner);
  if (seaRoute && landing.allowed && !['war', 'unconfirmed'].includes(landing.basis) && localLoad <= capacity) {
    const food = Math.max(1, Math.ceil(army.men / 5000));
    const seaLegTreasury = 6, foodHandlingTreasury = food * 2;
    const treasury = (seaRoute.length - 1) * seaLegTreasury + foodHandlingTreasury;
    if (faction.food >= food && faction.treasury >= treasury) return {status: 'maritime_supply', food, treasury, seaRoute, seaLegTreasury, foodHandlingTreasury, ...(seaRoute.length > 2 ? {staging: seaRoute.at(-2)} : {})};
  }
  if (seaRoute && landing.allowed && !['war', 'unconfirmed'].includes(landing.basis) && localLoad > capacity) return {status: 'partial'};
  // Frontier merchants can sell only the field rations actually stocked in
  // this theater. Other armies and civilian market orders share that stock.
  const rations = Math.max(1, Math.ceil(army.men / 5000));
  if ((neighbors.get(region.id) || []).some(id => connected.has(id) && !passClosed(state.month, id, region.id)) && localLoad <= capacity && faction.treasury >= 3 && (state.markets?.regions?.[region.id]?.goods?.provisions?.stock || 0) >= rations) return {status: 'local_purchase', treasury: 3, food: rations};
  return {status: 'cut_off'};
}

function dispatchFieldCargo(state, army, quote) {
  // Both carriers deliver only to a stationary army. A march must not
  // authorize a new shipment to the garrison it is leaving.
  if (army.move || !quote.treasury) return;
  const sea = quote.status === 'maritime_supply';
  if (!sea && quote.status !== 'land_supply') return;
  const route = sea ? quote.seaRoute : quote.route;
  if (!route || route.length < 2) return;
  const mode = sea ? 'sea' : 'land', key = mode + 'SupplyPlan';
  const faction = state.factions[army.owner];
  if (army.owner !== state.player && !army[key]) {
    const wealthy = faction.treasury >= quote.treasury * 4 && faction.food >= quote.food * 4;
    const reserveMonths = route.length > 2 && wealthy ? state.difficulty === 'expert' ? 3 : state.difficulty === 'hard' ? 2 : 1 : 1;
    army[key] = {reserveMonths, paused: false};
  }
  // A short border delivery can precede a long land corridor. Reprice
  // the AI's reserve at each remote staging stop rather than retaining
  // the initial one-month order throughout a multi-year campaign.
  if (!sea && army.owner !== state.player && army.expedition?.advance && !army[key]?.paused && route.length > 2) {
    const target = state.difficulty === 'expert' ? 3 : state.difficulty === 'hard' ? 2 : 1;
    const funds = diplomaticFunds(state, army.owner);
    if (funds < quote.treasury) return;
    const affordable = Math.min(Math.floor((funds - 40) / quote.treasury), Math.floor((faction.food - 20) / quote.food));
    army[key].reserveMonths = Math.max(1, Math.min(target, affordable));
  }
  const plan = army[key] || {reserveMonths: 1, paused: false};
  if (plan.paused) return;
  const cargo = army[mode + 'SupplyCargo'] ||= {stockFood: 0, shipments: []};
  // Cover the legs before first delivery plus the selected ration target.
  const capacity = Math.min(100, quote.food * (route.length - 2 + plan.reserveMonths));
  let committed = cargo.stockFood + cargo.shipments.reduce((sum, item) => sum + item.food, 0);
  for (let batch = 0; batch < plan.reserveMonths && cargo.shipments.length < 12; batch++) {
    if (committed + quote.food > capacity || faction.food < quote.food || faction.treasury < quote.treasury) break;
    faction.food -= quote.food;
    faction.treasury -= quote.treasury;
    committed += quote.food;
    cargo.shipments.push({
      id: `${mode}-cargo:${army.id}:${state.year}:${state.month}:${batch}`, owner: army.owner,
      ...(sea ? {} : {destination: army.region}), food: quote.food, route: [...route],
      leg: 0, blockedMonths: 0, sent: {year: state.year, month: state.month}
    });
  }
}

export function validCampPurchase(state, army) {
  if (army?.move?.selfSupply !== undefined && (army.move.selfSupply !== true || army.move.caravan)) return false;
  const date = army?.campPurchaseMonth;
  return date === undefined || (Number.isSafeInteger(date) &&
    date <= state.year * 12 + state.month && Number.isSafeInteger(army.fieldRations) && army.fieldRations >= 0);
}

// One soldier-month is one person's food for one month. No negative
// balances or partial debits when a whole allocation cannot be covered.
export function spendFieldRations(army, count) {
  if (!Number.isSafeInteger(count) || count <= 0 || !Number.isSafeInteger(army.fieldRations) ||
      army.fieldRations < count) return false;
  army.fieldRations -= count;
  army.provisionsUsed = (army.provisionsUsed || 0) + count;
  return true;
}

export function advanceExpeditionSupply(state, fedOnMarch = new Map()) {
  if (state.dlc) return [];
  const networks = new Map(), events = [];
  for (const army of state.armies) {
    if (!army.men || !state.factions[army.owner]) continue;
    if (!networks.has(army.owner)) networks.set(army.owner, supplyNetwork(state, army.owner));
    const connected = networks.get(army.owner);
    const assessment = armyExpeditionSupply(state, army, connected);
    if (assessment.status === 'unavailable') continue;
    if (army.expeditionSupply?.year === state.year && army.expeditionSupply?.month === state.month) continue;
    // Old destinations cannot reserve capacity at a newly reached station.
    releaseOldDestination(state, army, army.landSupplyCargo);
    releaseOldDestination(state, army, army.seaSupplyCargo);
    divertAIConvoy(state, army);
    const receipt = fedOnMarch.get(army);
    const independent = receipt?.independent === true && receipt.men >= army.men;
    if (!independent) dispatchFieldCargo(state, army, assessment);
    advanceFieldCargo(state, army, army.landSupplyCargo, landCargoLegOpen, connected);
    advanceFieldCargo(state, army, army.seaSupplyCargo, seaCargoLegOpen, connected);
    const ration = Math.max(1, Math.ceil(army.men / 5000));
    // An army that already ate on the road may receive shipments at its
    // destination but must not buy, draw or eat a second meal on arrival.
    if (typeof receipt === 'number' && receipt >= army.men) {
      army.expeditionSupply = {status: 'full', strainMonths: 0, year: state.year, month: state.month};
      continue;
    }
    if (independent) {
      // Today's packed food does not repair a broken route. Keep the
      // logistics signal for onward orders without buying another meal
      // or applying hunger losses. Cargo in transit is still outstanding.
      const available = (army.landSupplyCargo?.stockFood || 0) >= ration ||
        (army.seaSupplyCargo?.stockFood || 0) >= ration;
      const line = assessment.status;
      const status = available ? 'full' : line === 'cut_off' ? 'cut_off' :
        ['partial','land_supply','maritime_supply'].includes(line) ? 'partial' : 'full';
      const strainMonths = status === 'full' ? 0 : (army.expeditionSupply?.strainMonths || 0) + 1;
      army.expeditionSupply = {status, strainMonths, marchFed: true, year: state.year, month: state.month};
      continue;
    }
    const seaFed = army.seaSupplyCargo?.stockFood >= ration && !['full', 'depot', 'village_support'].includes(assessment.status);
    if (seaFed) army.seaSupplyCargo.stockFood -= ration;
    const landFed = !seaFed && army.landSupplyCargo?.stockFood >= ration && !['full', 'depot', 'village_support', 'local_purchase'].includes(assessment.status);
    if (landFed) army.landSupplyCargo.stockFood -= ration;
    let status = seaFed ? 'maritime_supply' : landFed ? 'land_supply' : ['maritime_supply', 'land_supply'].includes(assessment.status) ? 'partial' : assessment.status;
    let unmetShare = 1;
    if (status === 'village_support') {
      let received = 0;
      for (const order of assessment.orders) {
        const result = takeVillageFood(state, order.id, army.owner, {fieldDemand: order.food});
        if (result.ok) received += result.food;
      }
      if (received < ration) {
        status = 'partial';
        unmetShare = (ration - received) / ration;
      }
    }
    // Fill only the unmet share after village purchases. A depleted
    // convoy corridor can be partial even when no food reached the army.
    // A marching column already had its chance to draw from its portable
    // reserve this tick. Keep assessing the supply line, but only draw
    // for garrison upkeep at a halt, on arrival or on a caravan journey.
    if ((!army.move || army.move.paused || army.move.caravan) &&
        (status === 'partial' || status === 'cut_off') &&
        spendFieldRations(army, Math.ceil(army.men * unmetShare))) status = 'full';
    const previous = army.expeditionSupply?.status;
    const strain = ['partial', 'cut_off'].includes(status);
    const months = strain ? (army.expeditionSupply?.strainMonths || 0) + 1 : 0;
    // A severed corridor can last longer than the food shortage. Count
    // unfed months separately, including after reload. Legacy records
    // predate march receipts and use the original strain counter.
    const prior = army.expeditionSupply;
    const unpaid = prior?.marchFed === true ? 0 : prior?.unfedMonths ?? prior?.strainMonths;
    const unfedMonths = strain ? 1 + (Number.isSafeInteger(unpaid) && unpaid > 0 ? Math.min(unpaid, months - 1) : 0) : 0;
    army.expeditionSupply = {status, strainMonths: months, ...(unfedMonths !== months ? {unfedMonths} : {}), year: state.year, month: state.month};
    if (status === 'depot') {
      const depot = state.regions.flatMap(region => region.localEntities || []).find(entity => entity.id === assessment.entityId);
      depot.foothold.stockFood -= assessment.food;
    } else if (status === 'local_purchase') {
      state.factions[army.owner].treasury -= assessment.treasury;
      const rations = state.markets.regions[army.region].goods.provisions;
      rations.stock -= assessment.food;
      rations.usedForMilitary = (rations.usedForMilitary || 0) + assessment.food;
    } else if (status === 'partial' || status === 'cut_off') {
      army.morale = Math.max(20, army.morale - (status === 'cut_off' ? 4 : Math.ceil(2 * unmetShare)));
      const awaitingSeaCargo = status === 'partial' && assessment.status === 'maritime_supply' && army.seaSupplyCargo?.shipments.length;
      const awaitingLandCargo = status === 'partial' && army.landSupplyCargo?.shipments.length && army.landSupplyCargo.shipments.some(shipment => shipment.blockedMonths === 0);
      const inTransit = awaitingSeaCargo && unfedMonths <= assessment.seaRoute.length - 1 || awaitingLandCargo && unfedMonths <= Math.max(...army.landSupplyCargo.shipments.map(shipment => shipment.route.length - 1));
      if (unfedMonths >= 2 && !inTransit) army.men = Math.max(1, army.men - Math.max(1, Math.ceil(army.men * (status === 'cut_off' ? .01 : .004 * unmetShare))));
    }
    if (previous !== status && [state.player, 'caesar', 'senate'].includes(army.owner)) events.push({armyId: army.id, owner: army.owner, status});
  }
  return events;
}
