import {ROUTES,REGIONS} from './data.js?v=world-main-merge-1';
import {reportedControl} from './control-intelligence.js?v=world-main-merge-1';
import {militaryAccessStatus,charterExitAllowed} from './border-access.js?v=world-main-merge-1';
import {armyExpeditionSupply} from './expedition-supply.js';
import {footholdConnected} from './foothold.js';
import {estimateMarchEdge,marchEdge,MARCH_CONFIG} from './march-geography.js';
import {reportedArmies} from './character-system.js?v=world-main-merge-1';

const graph = new Map();
for (const [from, to, type] of ROUTES) {
  for (const [a, b] of [[from, to], [to, from]]) {
    if (!graph.has(a)) graph.set(a, []);
    graph.get(a).push({to: b, sea: type === 'sea'});
  }
}

const rank = {legal: 0, treaty: 1, supply_risk: 2, unconfirmed: 3, requires_transport: 4, requires_permission: 5};
const openingSupply=new Map(REGIONS.map(region=>[region.id,region.supply]));

// Route warnings use the observer's delivered, dated army sightings. A report
// is evidence of an earlier position, not a lookup of the foreign live army.
function knownRouteForces(state,actor,nodes){
 const along=new Set(nodes.slice(1)),now=state.year*12+state.month;
 return reportedArmies(state,actor).filter(report=>along.has(report.region)&&typeof report.owner==='string'&&Array.isArray(report.name)&&report.name.length===2&&Number.isInteger(report.year)&&Number.isInteger(report.month)&&report.month>=1&&report.month<=12&&now>=report.year*12+report.month).map(report=>{
  const age=now-(report.year*12+report.month);
  return {id:report.id,theater:report.region,owner:report.owner,name:[...report.name],year:report.year,month:report.month,age,
   strengthBand:Array.isArray(report.strengthBand)&&report.strengthBand.length===2&&report.strengthBand.every(Number.isFinite)?[...report.strengthBand]:null,
   hostile:(state.wars||[]).some(war=>war.includes(actor)&&war.includes(report.owner))};
 }).sort((a,b)=>nodes.indexOf(a.theater)-nodes.indexOf(b.theater)||a.age-b.age||String(a.id).localeCompare(String(b.id)));
}

// A snapshot of the best ration cover available from the army's own current
// food and stocked, usable depots. Future production, convoys and foraging are
// deliberately excluded; this is a planning estimate, not a movement gate.
function knownRationProjection(state,army,route,staging,legs,carried,capacity){
 const actor=army.owner,interior=new Set(route.nodes.slice(1,-1));
 const depots=new Map(staging.filter(point=>interior.has(point.theater)&&point.depotId).map(point=>[point.theater,point.storedFood]));
 let provisions=carried,factionFood=Math.max(0,Math.floor(state.factions[actor].food)),depotLoaded=0,homeLoaded=0,shortfall=0,firstShortage=null;
 for(let index=0;index<legs.length;index++){
  const leg=legs[index],source=state.regions.find(region=>region.id===route.nodes[index]);
  if(source?.owner===actor&&provisions<capacity&&factionFood>0){
   const load=Math.min(capacity-provisions,factionFood,Math.max(1,source.supply||1));
   provisions+=load;factionFood-=load;homeLoaded+=load;
  }
  if(leg.food==null)return {status:'uncertain',shortfall,firstShortage,depotLoaded,homeLoaded};
  if(provisions<leg.food){shortfall+=leg.food-provisions;firstShortage??=leg.theater;provisions=0}
  else provisions-=leg.food;
  const stock=depots.get(leg.theater)||0;
  if(stock>0){const load=Math.min(capacity-provisions,stock);provisions+=load;depotLoaded+=load}
 }
 return {status:shortfall?'strained':'covered',shortfall,firstShortage,depotLoaded,homeLoaded,remaining:provisions};
}

// Trace an army back through its own held land, excluding planned future
// stops. A foreign corridor may feed the army under a treaty, but its hidden
// current ownership cannot be used to name a home base in the preview.
function connectedHomeBase(state,actor,nodes){
 const places=new Map(state.regions.map(region=>[region.id,region]));
 const start=nodes[0],future=new Set(nodes.slice(1));
 if(places.get(start)?.owner!==actor)return null;
 const queue=[start],seen=new Set(queue);
 for(let index=0;index<queue.length;index++){
  const id=queue[index],region=places.get(id);
  if(region.administrativeStatus==='integrated')return id;
  for(const edge of graph.get(id)||[]){
   const next=edge.to;
   if(edge.sea||seen.has(next)||future.has(next)||places.get(next)?.owner!==actor)continue;
   seen.add(next);queue.push(next);
  }
 }
 return null;
}

function legFor(state, actor, army, fromId, theaterId, destination, edge) {
  const theater = state.regions.find(region => region.id === theaterId);
  const report = reportedControl(state, actor, theaterId);
  const knownOwner = report?.owner ?? null;
  const access = militaryAccessStatus(state, actor, theaterId, knownOwner);
  const charterBoundary = !charterExitAllowed(state, actor, fromId, theaterId)
    || access.basis === 'outpost_charter' && theaterId !== destination;
  // Only the published scenario capacity is usable for a distant estimate.
  // A foreign theater's current improvements and stores may be undiscovered.
  const supplyRisk = state.factions[actor].food < 10 || army.men > (openingSupply.get(theaterId) || 0) * 1000;
  const months = (edge.sea ? 3 : 1) + (['hills', 'desert'].includes(theater.terrain) ? 1 : 0);
  return {
    from: fromId, to: theaterId, sea: edge.sea, months,
    reportedOwner: knownOwner, status: !access.allowed || charterBoundary ? 'requires_permission' :
      access.basis === 'unconfirmed' ? 'unconfirmed' :
      ['treaty', 'limited_treaty'].includes(access.basis) ? 'treaty' : 'legal',
    supplyRisk, supportUnconfirmed:knownOwner!==actor
  };
}

// Every item in this brief is either the player's own state, a dated control
// report, or the public route graph. It is recomputed from the same route that
// startExpedition validates and orders, so the preview cannot invent a depot.
export function expeditionBrief(state,armyId,route){
 const army=state.armies.find(unit=>unit.id===armyId),actor=army?.owner;
 if(!army||!state.factions[actor]||!route?.nodes?.length||route.nodes[0]!==army.region)return null;
 const own=id=>state.regions.find(region=>region.id===id&&region.owner===actor);
 const reported=id=>reportedControl(state,actor,id)?.owner||null;
 const home=connectedHomeBase(state,actor,route.nodes);
 const staging=[];
 const outposts=[];
 const administration=[];
 for(const id of route.nodes){
  const theater=state.regions.find(region=>region.id===id),region=own(id);
  if(!theater)continue;
  for(const entity of theater.localEntities||[]){
   const post=entity.foothold;
   if(post?.owner===actor&&post.level>=1)outposts.push({theater:id,entityId:entity.id,level:post.level,storedFood:post.stockFood||0});
  }
  if(region&&region.administrativeStatus!=='integrated')administration.push({theater:id,status:region.administrativeStatus||'unadministered'});
  const access=militaryAccessStatus(state,actor,id,reported(id));
  const depots=access.allowed&&!['war','unconfirmed','outpost_charter'].includes(access.basis)?
   (theater.localEntities||[]).filter(entity=>entity.foothold?.owner===actor&&entity.foothold.level>=1&&entity.foothold.stockFood>0&&footholdConnected(state,entity.id,actor)):[];
  const usableDepot=depots[0]||null;
  if(region?.administrativeStatus==='integrated'||usableDepot){
   // An owned depot in a foreign theater is a real staging asset under a
   // separate passage right. Its stock is known, but host supply capacity is
   // not; do not reveal the foreign theater's private logistics figures.
   const supply=region?armyExpeditionSupply(state,{...army,region:id,move:null}):null;
   const projectedLoad=army.men+state.armies.filter(unit=>unit.id!==army.id&&unit.owner===actor&&unit.region===id&&unit.men>0).reduce((sum,unit)=>sum+unit.men,0);
   staging.push({theater:id,kind:usableDepot?'depot':'integrated',depotId:usableDepot?.id||null,storedFood:depots.reduce((sum,entity)=>sum+entity.foothold.stockFood,0),
    currentSupply:supply?.status||'depot_stock',currentCapacity:region?Math.max(0,region.supply||0)*1000:null,projectedLoad});
  }
 }
 const risk=[];
 const knownForces=knownRouteForces(state,actor,route.nodes);
 for(const force of knownForces)if(force.hostile&&force.age<=6)risk.push({theater:force.theater,kind:'reported_hostile_force'});
 // Project the ordinary march on the published route graph. Later weather,
 // battles and road improvements can change this estimate; no foreign stores
 // or hidden control are inspected. The army's carried food is saved state.
 let elapsed=0,projectedFood=0,uncertainFood=false;
 const marchLegs=(route.legs||[]).map(leg=>{
  const month=(state.month-1+elapsed)%12+1;
  const estimate=estimateMarchEdge({...state,month},army,leg.from,leg.to);
  const geography=marchEdge(leg.from,leg.to);
  const months=estimate?.months??leg.months;
  elapsed+=months;
  if(estimate?.food)projectedFood+=estimate.food;
  else uncertainFood=true;
  return {theater:leg.to,months,food:estimate?.food??null,km:estimate?.km??null,weather:estimate?.season?.warning||null,blocked:estimate?.blocked||null,
   road:geography?.road||null,river:geography?.river||null,bridge:!!geography?.bridge,riverCorridor:!!geography?.riverCorridor,pass:geography?.pass||null,sea:!!geography?.sea};
 });
 const carryingCapacity=Math.ceil(army.men/1000*MARCH_CONFIG.provisionCapacityPerThousand);
 const carriedProvisions=Math.max(0,Math.min(carryingCapacity,Math.floor(Number.isFinite(army.provisions)?army.provisions:carryingCapacity)));
 const firstLegFood=marchLegs[0]?.food??null;
 const marchSupply={carriedProvisions,carryingCapacity,projectedFood,uncertainFood,projectedMonths:elapsed,legs:marchLegs,
  knownRations:knownRationProjection(state,army,route,staging,marchLegs,carriedProvisions,carryingCapacity)};
 if(firstLegFood!==null&&carriedProvisions<firstLegFood)risk.push({theater:marchLegs[0].theater,kind:'carried_provisions'});
 for(const leg of marchLegs)if(leg.blocked)risk.push({theater:leg.theater,kind:'season_blocked'});
 for(const leg of route.legs||[]){
  if(leg.status==='requires_permission'||leg.status==='unconfirmed')risk.push({theater:leg.to,kind:leg.status});
  if(leg.supplyRisk)risk.push({theater:leg.to,kind:'supply'});
  if(leg.supportUnconfirmed)risk.push({theater:leg.to,kind:'support_unconfirmed'});
  if(leg.sea)risk.push({theater:leg.to,kind:'sea'});
 }
 if(route.seaCost>state.factions[actor].treasury)risk.push({theater:null,kind:'transport'});
 const objective=route.nodes.at(-1);
 const destinationSupply=own(objective)?armyExpeditionSupply(state,{...army,region:objective}):null;
 if(['partial','cut_off'].includes(destinationSupply?.status))risk.push({theater:objective,kind:'destination_supply'});
 return {objective:route.nodes.at(-1),homeBase:home,staging,outposts,administration,
  stops:(route.legs||[]).map(leg=>({theater:leg.to,months:leg.months,sea:leg.sea,reportedOwner:reported(leg.to),baselineSupply:(openingSupply.get(leg.to)||0)*1000})),
  monthlyDepotFood:Math.max(1,Math.ceil(army.men/5000)),armyMen:army.men,marchSupply,
  factionFood:state.factions[actor].food,seaCost:route.seaCost,destinationSupply,
  politicalAccess:(route.legs||[]).map(leg=>({theater:leg.to,reportedOwner:reported(leg.to),status:leg.status})),
  knownForces,risk};
}

function classify(legs, treasury) {
  if (legs.some(leg => leg.status === 'requires_permission')) return 'requires_permission';
  if (legs.filter(leg => leg.sea).length * 8 > treasury) return 'requires_transport';
  if (legs.some(leg => leg.status === 'unconfirmed')) return 'unconfirmed';
  if (legs.some(leg => leg.supplyRisk)) return 'supply_risk';
  if (legs.some(leg => leg.status === 'treaty')) return 'treaty';
  return 'legal';
}

// A bounded search of the existing route graph. It never reads foreign actual
// ownership, armies or defenses; all political labels use the actor's reports.
export function planRoutes(state, armyId, destination, {maxSteps = 24, limit = 3} = {}) {
  const army = state.armies.find(unit => unit.id === armyId && unit.men > 0);
  const knownIds = new Set(state.regions.map(region => region.id));
  if (!army || !state.factions[army.owner]) return {ok: false, reason: 'unavailable', routes: []};
  if (!knownIds.has(destination)) return {ok: false, reason: 'outside_scenario', routes: []};
  if (army.region === destination) return {ok: false, reason: 'already_here', routes: []};
  const recentHostileTheaters=new Set(knownRouteForces(state,army.owner,[army.region,...knownIds]).filter(force=>force.hostile&&force.age<=6).map(force=>force.theater));
  const queue = [{nodes: [army.region], legs: [], score: 0}];
  const found = [];
  let expanded = 0;
  while (queue.length && expanded++ < 5000 && found.length < 40) {
    queue.sort((a, b) => a.score - b.score || a.nodes.length - b.nodes.length || a.nodes.join('|').localeCompare(b.nodes.join('|')));
    const path = queue.shift(), current = path.nodes.at(-1);
    if (current === destination) { found.push(path); continue; }
    if (path.legs.length >= maxSteps) continue;
    for (const edge of graph.get(current) || []) {
      if (!knownIds.has(edge.to) || path.nodes.includes(edge.to)) continue;
      const leg = legFor(state, army.owner, army, current, edge.to, destination, edge);
      const penalty = leg.status === 'requires_permission' ? 15 : leg.status === 'unconfirmed' ? 8 : leg.sea ? 2 : 0;
      queue.push({nodes: [...path.nodes, edge.to], legs: [...path.legs, leg], score: path.score + leg.months + penalty + (leg.supplyRisk ? 4 : 0) + (recentHostileTheaters.has(edge.to)?4:0)});
    }
  }
  if (!found.length) return {ok: false, reason: 'no_route', routes: []};
  const ordered = found.map(path => {
    const status = classify(path.legs, state.factions[army.owner].treasury);
    const route={nodes: path.nodes, legs: path.legs, status, months: path.legs.reduce((sum, leg) => sum + leg.months, 0), seaCost: path.legs.filter(leg => leg.sea).length * 8, firstStep: path.nodes[1], score: path.score};
    route.brief=expeditionBrief(state,armyId,route);
    if (['legal','treaty'].includes(route.status) && route.brief?.risk.some(item => item.kind === 'destination_supply')) route.status='supply_risk';
    return route;
  }).sort((a, b) => rank[a.status] - rank[b.status] || a.score - b.score || a.nodes.join('|').localeCompare(b.nodes.join('|')));
  const alternatives = [];
  for (const path of ordered) if (!alternatives.some(other => other.firstStep === path.firstStep)) alternatives.push(path);
  for (const path of ordered) if (alternatives.length < limit && !alternatives.includes(path)) alternatives.push(path);
  return {ok: true, routes: alternatives.slice(0, limit), recommended: alternatives[0]};
}
