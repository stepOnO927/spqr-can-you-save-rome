import {REGIONS, ROUTES} from './data.js?v=world-main-merge-1';
import {reportedControl} from './control-intelligence.js?v=world-main-merge-1';
import {knownRelation, knownTreatyDocuments} from './treaty-observation.js?v=treaty-observation-1';
import {AGREEMENT_TYPES} from './agreements.js?v=world-main-merge-1';
import {diplomaticFunds} from './diplomatic-budget.js';
import {hasLocalRight} from './foothold.js';
import {sendAgreementProposal, COURIER_COST} from './agreement-negotiations.js?v=world-main-merge-1';
import {convoyCalendar, convoyDate, passClosed} from './march-geography.js';

const roads = new Map();
for (const [a, b, mode] of ROUTES) {
  if (mode === 'sea') continue;
  for (const [from, to] of [[a,b],[b,a]]) {
    if (!roads.has(from)) roads.set(from, []);
    roads.get(from).push(to);
  }
}
const capacity = new Map(REGIONS.map(r => [r.id, r.supply * 1000]));
const maxReliefLegs = 7;
const limits = {standard: 1, hard: 2, expert: 3};
const access = AGREEMENT_TYPES.military_access;
const date = s => s.year * 12 + s.month;
const passageOffer = standing => Math.max(0, Math.ceil((access.threshold - standing) / 0.8));

// A courier needs two months each way. Supply resolves before the reply
// in the monthly tick. A player may wait longer, so replan after each reply.
function forecast(state, route, requests, papers, ration) {
  let delay = 4 * requests.length + 1;
  // Do not dispatch from home while even a later crossing is snowed in.
  for (let i = 0; i < 3; i++) {
    const {month} = convoyDate(state, delay);
    if (!route.some((id,j) => j && passClosed(month, route[j-1], id))) break;
    delay++;
  }
  const calendar = convoyCalendar(convoyDate(state, delay).month, route, 0, undefined, 0);
  for (const {from, to, elapsed} of calendar.legs) {
    for (const id of [from,to]) {
      const paper = papers.get(id);
      if (paper && paper.expiresAt <= date(state) + delay + elapsed) return null;
    }
  }
  // Allow for an optional witness as well as postage and ratification.
  const diplomacy = requests.reduce((cost, req) => cost + COURIER_COST + 1 + access.cost + req.compensation, 0);
  const freight = 2 * (route.length - 1) + ration;
  return {months: delay + calendar.months - 1, diplomacy, freight};
}

// Only the actor's copies can justify transit. A stale document can be
// mistaken. Actual dispatch and each crossing retain their live checks.
function passage(actor, owner, id, documents) {
  if (owner === actor) return 'own';
  const held = documents.filter(d => d.parties.includes(owner));
  const subject = held.find(d => d.terms?.subject?.suzerain === actor &&
    d.terms.subject.militaryAccess === 'suzerain_into_subject');
  if (subject) return subject;
  const paper = held.find(d => d.type === 'military_access');
  if (!paper) return null;
  const scope = paper.terms?.access;
  if (paper.passageRefusal || scope?.permittedParty && !['both', actor].includes(scope.permittedParty)
    || scope?.permittedTerritories && !scope.permittedTerritories.includes(id)) return 'excluded';
  return paper;
}

// Before committing a field army, seek a narrow road to real stores.
// A post on a closed road can justify a letter, never a movement order.
// Recompute from papers and dated reports after each reply (also on reload).
export function assessExpeditionRoad(state, army, route) {
  if (!route || !army || army.men <= 0 || army.move || army.siege || army.reorg) return null;
  const actor = army.owner, now = date(state), brief = route.brief;
  if (!['hard','expert'].includes(state.difficulty) || state.dlc || actor === 'rebels' ||
      !['legal','treaty','supply_risk','requires_permission'].includes(route.status) || !brief?.homeBase || route.nodes[0] !== army.region ||
      route.legs.length < 2 || route.legs.length > 5 || route.legs.some(leg => leg.sea) ||
      brief.marchSupply.uncertainFood ||
      state.factions[actor].food < 12 + route.frontierCost.food) return null;
  const hostile = owner => state.wars.some(w => w.includes(actor) && w.includes(owner) && actor !== owner);
  const destination = route.legs.at(-1);
  if (!hostile(destination.reportedOwner) || destination.status !== 'legal' ||
      route.legs.some(leg => reportedControl(state, actor, leg.to)?.owner !== leg.reportedOwner)) return null;

  const letters = (state.world.agreementLetters || []).filter(l => l.actor === actor);
  const documents = knownTreatyDocuments(state, actor, 'agreement');
  const requests = [], crossings = [];
  let elapsed = 0;
  for (const leg of route.legs.slice(0,-1)) {
    const host = leg.reportedOwner, id = leg.to;
    elapsed += leg.months;
    if (!host || !state.factions[host] || ['rebels','shared'].includes(host) || hostile(host) ||
        !['legal','treaty','requires_permission'].includes(leg.status)) return null;
    const grant = passage(actor, host, id, documents);
    // Do not extend a narrower treaty, or rely on a treaty the court has yet to receive.
    if (grant === 'excluded' || Boolean(grant) !== (leg.status !== 'requires_permission')) return null;
    crossings.push({id, elapsed, grant});
    if (grant) continue;
    const request = requests.find(r => r.target === host);
    if (request) { request.territories.push(id); continue; }
    if (requests.length >= (state.difficulty === 'expert' ? 2 : 1)) return null;
    const standing = knownRelation(state, actor, host);
    if (standing < access.threshold - 10) return null;
    requests.push({target:host, territories:[id], compensation:passageOffer(standing)});
  }
  if (requests.some(req => letters.some(l => l.target === req.target &&
      l.type === 'military_access' && l.status !== 'pending' && (now - date(l.sent) < 12 || l.abandonedUntil > now)))) return null;
  const cost = requests.reduce((total, req) => total + COURIER_COST + 1 + access.cost + req.compensation, 0);
  return {requests, crossings, cost};
}

export function planExpeditionPassage(state, army, route, reserve = 0) {
  if (route?.status !== 'requires_permission') return null;
  const road = assessExpeditionRoad(state, army, route);
  if (!road?.requests.length) return null;
  const {requests, crossings} = road, actor = army.owner, now = date(state), brief = route.brief;
  const letters = (state.world.agreementLetters || []).filter(l => l.actor === actor);

  // Two months each way, replanned when a dated answer reaches the sender.
  const delay = 4 * requests.length;
  let stocked = false;
  for (const {id, elapsed, grant} of crossings) {
    const arrival = now + delay + elapsed;
    if (grant?.expiresAt <= arrival || !grant && delay + elapsed >= access.duration) return null;
    const region = state.regions.find(r => r.id === id);
    if (region?.localEntities?.some(site => site.foothold?.owner === actor &&
        site.foothold.level >= 1 && site.foothold.stockFood >= brief.monthlyDepotFood &&
        hasLocalRight(convoyDate(state, delay + elapsed), site, actor))) stocked = true;
  }
  // A real engineering detachment may open talks with the next court
  // during construction. No projected stock is added to the march brief.
  const departure = brief.marchSupply.legs[0];
  const needsLoad = departure.food > (army.provisions || 0);
  if (!stocked || needsLoad) {
    const first = route.legs[0];
    if (needsLoad && (departure.food > (army.provisions || 0) + (departure.homeLoad || 0) ||
        state.factions[actor].food - route.frontierCost.food - departure.homeLoad < 12)) return null;
    if (first.status !== 'treaty' || !state.armies.some(unit => {
      const order = unit.expedition;
      if (unit.owner !== actor || !unit.detachment || unit.men < 1000 ||
          order?.forwardPost !== route.nodes.at(-1) || order.nodes[0] !== army.region ||
          (needsLoad && order.postSource !== army.id) ||
          order.destination !== first.to || !['active','completed'].includes(order.status) ||
          (unit.move ? unit.move.to !== first.to : unit.region !== first.to)) return false;
      const site = state.regions.find(r => r.id === first.to)?.localEntities?.find(e => e.id === order.localObjectiveId);
      return site && (!site.foothold || site.foothold.owner === actor) &&
        hasLocalRight(convoyDate(state, delay + first.months + 1), site, actor);
    })) return null;
  }
  const {cost} = road;
  let waiting = false;
  for (const req of requests) {
    const history = letters.filter(l => l.target === req.target);
    const pending = history.find(l => l.status === 'pending');
    if (pending) {
      if (pending.type !== 'military_access' || pending.access?.permittedParty !== actor || !req.territories.every(id => pending.access?.permittedTerritories?.includes(id))) return null;
      waiting = true;
    }
  }
  if (!waiting && (letters.some(l => l.type === 'military_access' && (l.status === 'pending' || date(l.sent) === now)) ||
      diplomaticFunds(state, actor) < Math.max(reserve,20) + route.frontierCost.treasury + cost)) return null;
  return {requests, waiting, score:route.score + cost + delay};
}

export function requestExpeditionPassage(state, army, routes, reserve = 0) {
  const plans = routes.map(route => planExpeditionPassage(state, army, route, reserve)).filter(Boolean);
  const plan = plans.sort((a,b) => Number(b.waiting) - Number(a.waiting) || a.score - b.score)[0];
  if (!plan || plan.waiting) return !!plan;
  const next = plan.requests[0];
  return sendAgreementProposal(state, army.owner, next.target, 'military_access', {
    access:{permittedParty:army.owner, permittedTerritories:next.territories}, compensation:next.compensation
  }).ok;
}

function corridor(state, army, limit, reserve, letters) {
  const actor = army.owner, f = state.factions[actor];
  const home = new Set(state.regions.filter(r => r.owner === actor && r.administrativeStatus === 'integrated').map(r => r.id));
  if (!home.size || home.has(army.region)) return null;
  const stationed = state.armies.filter(a => a.owner === actor && a.region === army.region && a.men > 0);
  const place = state.regions.find(r => r.id === army.region);
  const ceiling = place?.owner === actor ? place.supply * 1000 : capacity.get(army.region);
  if (!ceiling || stationed.reduce((sum,a) => sum + a.men, 0) > ceiling) return null;
  const ration = Math.ceil(army.men / 5000);
  if (f.food < 12 + ration) return null;

  const documents = knownTreatyDocuments(state, actor, 'agreement');
  const queue = [{route: [army.region], requests: [], papers: new Map()}];
  let best = null;
  for (let i = 0; i < queue.length && i < 256; i++) {
    const {route, requests, papers} = queue[i], id = route[0];
    if (home.has(id)) {
      // The problem may be snow alone. No foreign court can remove it.
      if (!requests.length) return null;
      const cost = forecast(state, route, requests, papers, ration);
      if (!cost || f.treasury < reserve + cost.diplomacy + cost.freight) continue;
      const score = cost.diplomacy + cost.freight + cost.months * 2;
      if (!best || score < best.score) best = {armyId: army.id, route, requests, ...cost, score};
      continue;
    }
    if (route.length > maxReliefLegs) continue;
    const owner = reportedControl(state, actor, id)?.owner;
    if (!owner || owner === 'rebels' || owner === 'shared' || !state.factions[owner] ||
        state.wars.some(w => w.includes(owner) && w.includes(actor) && actor !== owner)) continue;
    const grant = passage(actor, owner, id, documents);
    if (grant === 'excluded') continue;
    if (!grant) {
      // No invitation to trespass. The force must already have a lawful
      // station. Ask only for the intervening districts on the chosen road.
      if (id === army.region) continue;
      const standing = knownRelation(state, actor, owner);
      if (standing < access.threshold - 10 || letters.some(l => l.target === owner &&
          (l.status === 'pending' || l.type === 'military_access' && date(state) - date(l.sent) < 12))) continue;
      const req = requests.find(r => r.target === owner);
      if (req) req.territories.unshift(id);
      else {
        if (requests.length >= limit) continue;
        requests.push({target: owner, territories: [id], compensation: passageOffer(standing)});
      }
    } else if (grant !== 'own') papers.set(id, grant);
    for (const next of roads.get(id) || []) {
      if (route.includes(next)) continue;
      queue.push({route:[next, ...route], requests:structuredClone(requests), papers:new Map(papers)});
    }
  }
  return best;
}

// A temporary permit at the destination gives the supply planner time
// to reopen the intervening road. Strain recorded en route is not time
// spent waiting at this post. Use only documents held by this court.
export function canAwaitRelief(state, army, reserve = 0) {
  const actor = army.owner, f = state.factions[actor], post = army.region;
  if (army.landSupplyPlan?.paused || army.expedition?.destination !== post ||
      f.food < 12 + Math.ceil(army.men / 5000) || f.treasury < 20 + reserve) return false;
  const owner = reportedControl(state, actor, post)?.owner;
  if (!owner || owner === actor) return false;
  const permit = passage(actor, owner, post, knownTreatyDocuments(state, actor, 'agreement'));
  if (permit?.type !== 'military_access' || !(permit.expiresAt > date(state))) return false;
  const home = new Set(state.regions.filter(r => r.owner === actor && r.administrativeStatus === 'integrated').map(r => r.id));
  const seen = new Set([post]), queue = [{id:post, steps:0}];
  for (const {id, steps} of queue) {
    if (home.has(id)) return true;
    if (steps >= maxReliefLegs) continue;
    for (const next of roads.get(id) || []) {
      if (seen.has(next)) continue;
      const host = reportedControl(state, actor, next)?.owner;
      if (!host || !state.factions[host] || host === 'rebels' || host === 'shared' ||
          host !== actor && state.wars.some(w => w.includes(actor) && w.includes(host))) continue;
      seen.add(next);
      queue.push({id:next, steps:steps + 1});
    }
  }
  return false;
}

export function planSupplyPassage(state, actor, reserve = 0) {
  const limit = limits[state.difficulty], f = state.factions[actor];
  if (!limit || !f || state.dlc || actor === 'rebels' || f.treasury < 20 + reserve) return null;
  const stranded = state.armies.filter(a => a.owner === actor && a.men > 0 && !a.move && !a.siege &&
    !a.reorg && !a.landSupplyPlan?.paused && a.expeditionSupply?.status === 'cut_off' &&
    date(a.expeditionSupply) === date(state));
  if (!stranded.length) return null;
  const letters = (state.world.agreementLetters || []).filter(l => l.actor === actor);
  if (letters.some(l => l.type === 'military_access' && (l.status === 'pending' || date(l.sent) === date(state)))) return null;
  stranded.sort((a,b) => b.expeditionSupply.strainMonths - a.expeditionSupply.strainMonths ||
    b.men - a.men || a.id.localeCompare(b.id));
  for (const army of stranded) {
    const plan = corridor(state, army, limit, Math.max(12, reserve), letters);
    if (plan) return plan;
  }
  return null;
}

export function requestSupplyPassage(state, actor, reserve = 0) {
  const plan = planSupplyPassage(state, actor, reserve);
  if (!plan) return null;
  const [next] = plan.requests;
  return sendAgreementProposal(state, actor, next.target, 'military_access', {
    access:{permittedParty:actor, permittedTerritories:next.territories}, compensation:next.compensation
  });
}
