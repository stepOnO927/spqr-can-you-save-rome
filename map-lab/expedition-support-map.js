import {convoyCalendar, passClosed} from '../march-geography.js';
import {footholdSupplyRoute, footholdSnowbound, depotCargoCalendar, depotPassClosed, shipmentHasPassage} from '../foothold.js';
import {accessMapEntries} from './access-map.js?v=world-main-merge-1';
import {armyExpeditionSupply} from '../expedition-supply.js';

// Forecast only paid work. Never add a second timer to the save.
export function cargoTiming(state, shipment, depotId) {
  if (shipment.blockedMonths || (depotId && !shipmentHasPassage(state, depotId, shipment))) return {blocked: true};
  const {route, leg} = shipment;
  const calendar = depotId ? depotCargoCalendar(state, shipment) : convoyCalendar(state.month, route, leg);
  const snow = depotId ? depotPassClosed(state, shipment) : passClosed(state.month, route[leg], route[leg+1]);
  if (!calendar) return {snow, work: shipment.remaining};
  return {snow, months: calendar.months, wait: calendar.winterWait};
}

export function timingLabel(timing, zh) {
  if (timing.blocked) return zh ? '当前路段中断，货物滞留' : 'current leg cut and cargo delayed';
  const parts = [];
  if (timing.snow) parts.push(zh ? '葱岭积雪封路，三月恢复' : 'Pamir pass closed until March');
  if (timing.months) parts.push(zh ? `预计 ${timing.months} 个月后送达` : `${timing.months} month${timing.months === 1 ? '' : 's'} remaining`);
  else parts.push(zh ? `还需行进 ${timing.work} 个月` : `${timing.work} travel months left`);
  if (timing.wait) parts.push(zh ? `含等雪融 ${timing.wait} 个月` : `includes ${timing.wait} month${timing.wait === 1 ? '' : 's'} waiting for thaw`);
  return parts.join(' · ');
}

const point = coordinates => Array.isArray(coordinates) && coordinates.length === 2 && coordinates.every(Number.isFinite) ? coordinates : null;
const feature = (kind, coordinates, name, extra = {}) => ({
  type: 'Feature', properties: {kind, name, ...extra}, geometry: {type: 'Point', coordinates}
});
const line = (kind, coordinates, name, extra = {}) => ({
  type: 'Feature', properties: {kind, name, ...extra}, geometry: {type: 'LineString', coordinates}
});

// This is a player's logistics ledger. Foreign control is read only through
// delivered control reports in accessMapEntries; own cargo and orders are known.
export function expeditionSupportMap(state, coordinatesByTheater) {
  const viewer = state.player;
  const points = [];
  const lines = [];
  const entries = [];
  const theaterPoint = id => point(coordinatesByTheater[id]);
  const path = nodes => {
    if (!Array.isArray(nodes)) return [];
    const coordinates = nodes.map(theaterPoint);
    return coordinates.every(Boolean) ? coordinates : [];
  };
  const addPath = (kind, nodes, name, extra) => {
    const coordinates = path(nodes);
    if (coordinates.length > 1) lines.push(line(kind, coordinates, name, extra));
  };

  for (const theater of state.regions || []) {
    for (const entity of theater.localEntities || []) {
      const depot = entity.foothold;
      if (depot?.owner !== viewer || depot.level < 1) continue;
      const coordinates = point(entity.coordinates) || theaterPoint(theater.id);
      const route = footholdSupplyRoute(state, entity.id, viewer);
      const kind = route ? 'depot' : 'isolated';
      const name = entity.name?.en || entity.name || entity.id;
      entries.push({kind, id: entity.id, theaterId: theater.id, name, level: depot.level, food: depot.stockFood || 0, snowbound: !route && footholdSnowbound(state, entity.id, viewer)});
      if (coordinates) points.push(feature(kind, coordinates, name, {id: entity.id}));
      if (route) addPath('supply', route.nodes, name, {id: entity.id});
      for (const shipment of depot.shipments || []) {
        if (shipment.owner !== viewer || !Array.isArray(shipment.route) || !shipment.route.length) continue;
        const remaining = shipment.route.slice(shipment.leg || 0);
        const current = Number.isInteger(shipment.leg) ? remaining[0] : null;
        entries.push({kind: 'shipment', id: entity.id, theaterId: theater.id, name, shipmentId: shipment.id,
          food: shipment.food, current, destination: theater.id, blockedMonths: shipment.blockedMonths || 0,
          timing: cargoTiming(state, shipment, entity.id)});
        addPath('shipment', remaining, name, {id: entity.id, shipmentId: shipment.id});
      }
    }
  }

  for (const access of accessMapEntries(state, viewer)) {
    if (!['military', 'limited'].includes(access.kind)) continue;
    const coordinates = theaterPoint(access.theaterId);
    if (!coordinates) continue;
    entries.push({kind: 'access', theaterId: access.theaterId, name: access.name, report: access.report});
    points.push(feature('access', coordinates, access.name?.en || access.name || access.theaterId, {theaterId: access.theaterId}));
  }

  for (const cargo of state.tradeCargo || []) {
    if (cargo.from !== viewer || cargo.status !== 'transit') continue;
    addPath('trade', cargo.path, cargo.id, {id: cargo.id});
    entries.push({kind: 'trade', id: cargo.id, to: cargo.to, dispatched: cargo.dispatched});
  }

  for (const army of state.armies || []) {
    if (army.owner === viewer && army.men > 0) {
      const name = army.name?.en || army.name || army.id;
      const supply = armyExpeditionSupply(state, army);
      if (supply.status === 'land_supply' && supply.route?.length > 1) {
        addPath('land_supply', supply.route, name, {id: army.id, treasury: supply.treasury});
        entries.push({kind: 'land_supply', id: army.id, theaterId: army.region, name, route: supply.route, food: supply.food, treasury: supply.treasury});
      }
      for (const shipment of army.landSupplyCargo?.shipments || []) {
        if (shipment.owner !== viewer || !Array.isArray(shipment.route)) continue;
        addPath('land_cargo', shipment.route.slice(shipment.leg), name, {id: army.id, shipmentId: shipment.id, food: shipment.food});
        entries.push({kind: 'land_cargo', timing: cargoTiming(state, shipment), id: army.id, theaterId: army.region, name, shipmentId: shipment.id, food: shipment.food, current: shipment.route[shipment.leg], destination: shipment.destination, blockedMonths: shipment.blockedMonths});
      }
      if (supply.status === 'maritime_supply' && supply.seaRoute?.length > 1) {
        addPath('sea_supply', supply.seaRoute, name, {id: army.id, treasury: supply.treasury});
        entries.push({kind: 'sea_supply', id: army.id, theaterId: army.region, name, route: supply.seaRoute, food: supply.food, treasury: supply.treasury, seaLegTreasury: supply.seaLegTreasury, foodHandlingTreasury: supply.foodHandlingTreasury});
      }
      for (const shipment of army.seaSupplyCargo?.shipments || []) {
        if (shipment.owner !== viewer || !Array.isArray(shipment.route)) continue;
        const remaining = shipment.route.slice(shipment.leg);
        addPath('sea_cargo', remaining, name, {id: army.id, shipmentId: shipment.id, food: shipment.food});
        entries.push({kind: 'sea_cargo', id: army.id, theaterId: army.region, name, shipmentId: shipment.id, food: shipment.food, current: shipment.route[shipment.leg], destination: shipment.route.at(-1), blockedMonths: shipment.blockedMonths});
      }
    }
    const order = army.expedition;
    if (army.owner !== viewer || !['active', 'paused', 'completed'].includes(order?.status)) continue;
    if (order.status !== 'completed' && Array.isArray(order.nodes) && Array.isArray(order.stagingStops)) {
      for (const theaterId of order.stagingStops) {
        const index = order.nodes.indexOf(theaterId);
        const arrived = order.reason === 'staging' && army.region === theaterId;
        if (index < 1 || index >= order.nodes.length - 1 || index < order.nextIndex && !arrived) continue;
        const coordinates = theaterPoint(theaterId), theater = state.regions.find(region => region.id === theaterId);
        if (!coordinates || !theater) continue;
        const status = arrived ? 'arrived' : 'planned';
        entries.push({kind: 'staging', id: army.id, theaterId, name: theater.name, armyName: army.name, status});
        points.push(feature('staging', coordinates, theater.name?.en || theater.name || theaterId, {id: army.id, theaterId, status}));
      }
    }
    const localGoal = order.localObjectiveId && state.regions.flatMap(region => region.localEntities || [])
      .find(entity => entity.id === order.localObjectiveId && entity.theater === order.destination);
    // Arrival leaves the town decision open. Completed generic routes and secured towns are no longer objectives.
    if (order.status === 'completed' && (!localGoal || army.region !== order.destination || localGoal.controller === viewer)) continue;
    const destination = point(localGoal?.coordinates) || theaterPoint(order.destination);
    const name = army.name?.en || army.name || army.id;
    if (destination) points.push(feature('objective', destination, localGoal?.name || name, {id: army.id, ...(localGoal ? {localObjectiveId: localGoal.id} : {})}));
    addPath('expedition', [army.region, ...(order.nodes || []).slice(order.nextIndex || 0)], name, {id: army.id});
    entries.push({kind: 'objective', id: army.id, name, theaterId: order.destination, status: order.status, ...(localGoal ? {localObjectiveId: localGoal.id, localGoalName: localGoal.name} : {})});
  }

  return {points: {type: 'FeatureCollection', features: points}, lines: {type: 'FeatureCollection', features: lines}, entries};
}
