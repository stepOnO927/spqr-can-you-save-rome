import {ROUTES,REGIONS} from './data.js?v=world-main-merge-1';
import {reportedControl} from './control-intelligence.js?v=world-main-merge-1';
import {militaryAccessStatus,charterExitAllowed} from './border-access.js?v=world-main-merge-1';
import {armyExpeditionSupply} from './expedition-supply.js';
import {footholdConnected} from './foothold.js';
import {estimateMarchEdge,marchEdge,MARCH_CONFIG,projectMarchRations} from './march-geography.js';
import {reportedArmies} from './character-system.js?v=world-main-merge-1';
import {activeModifiers as inventionModifiers,buildingModifiers} from './inventions.js?v=world-main-merge-1';
import {focusModifiers} from './national-focus.js?v=world-main-merge-1';
import {formationMarchDelta} from './legion-designer.js?v=world-main-merge-1';

// Completed national focuses add to the same modifier table as policies.
export function activeModifiers(s,id){
 const out={...inventionModifiers(s,id)};
 for(const [k,v] of Object.entries(focusModifiers(s,id)))out[k]=(out[k]||0)+v;
 return out;
}
// The live march and both route comparisons must quote the same tariffs.
export function marchBudget(state,actor){
 const modifiers=activeModifiers(state,actor);
 return {seaCost:Math.max(2,8+(modifiers.seaCost||0)),frontierCost:{food:8,treasury:6},doctrine:modifiers.march||0};
}

export function departureDelay(state,army,{forecast=false}={}){
 const supply=army.expeditionSupply;
 if(supply?.year===state.year&&supply?.month===state.month){
  return supply.status==='cut_off'?2:supply.status==='partial'?1:0;
 }
 // An estimate outside friendly territory may use a delivered supply
 // report, but cannot discover the condition of a foreign depot.
 if(forecast&&!state.regions.some(r=>r.id===army.region&&r.owner===army.owner))return 0;
 const {status}=armyExpeditionSupply(state,army);
 return status==='cut_off'?2:status==='partial'?1:0;
}

// Re-evaluate access using the same reported owner, with the calendar
// advanced but no new intelligence. Another grant may outlast this one.
export function arrivalAccess(state,actor,id,owner,elapsed,terminal){
 const offset=state.month-1+elapsed;
 const month=offset%12+1,year=state.year+Math.floor(offset/12);
 const access=militaryAccessStatus({...state,month,year},actor,id,owner??null);
 return {month,year,allowed:access.allowed&&(terminal||access.basis!=='outpost_charter')};
}

const graph = new Map();
for (const [from, to, type] of ROUTES) {
  for (const [a, b] of [[from, to], [to, from]]) {
    if (!graph.has(a)) graph.set(a, []);
    graph.get(a).push({to: b, sea: type === 'sea', frontier:type==='frontier'});
  }
}

const rank = {legal: 0, treaty: 1, supply_risk: 2, unconfirmed: 3, requires_transport: 4, requires_stores: 4, expiring: 5, requires_permission: 6, blocked: 7};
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
 const field={carried:army.fieldRations??0,remaining:army.fieldRations??0};
 let provisions=carried,factionFood=Math.max(0,Math.floor(state.factions[actor].food)-(route.frontierCost?.food||0)),depotLoaded=0,homeLoaded=0,shortfall=0,firstShortage=null;
 for(let index=0;index<legs.length;index++){
  const leg=legs[index],source=state.regions.find(region=>region.id===route.nodes[index]);
  if(source?.owner===actor&&provisions<capacity&&factionFood>0){
   const load=Math.min(capacity-provisions,factionFood,Math.max(1,source.supply||1));
   leg.homeLoad=load;
   provisions+=load;factionFood-=load;homeLoaded+=load;
  }
  if(leg.food==null)return {status:'uncertain',shortfall,firstShortage,depotLoaded,homeLoaded,field};
  const balance=projectMarchRations(army.men,provisions,field.remaining,leg.food,leg.months);
  leg.fieldUsed=field.remaining-balance.fieldRations;
  field.remaining=balance.fieldRations;
  provisions=balance.provisions;
  if(balance.shortfall){shortfall+=balance.shortfall;firstShortage??=leg.theater}
  const stock=depots.get(leg.theater)||0;
  if(stock>0){const load=Math.min(capacity-provisions,stock);provisions+=load;depotLoaded+=load}
 }
 return {status:shortfall?'strained':'covered',shortfall,firstShortage,depotLoaded,homeLoaded,remaining:provisions,field};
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
    from: fromId, to: theaterId, sea: edge.sea, frontier:edge.frontier, months,
    reportedOwner: knownOwner, status: !access.allowed || charterBoundary ? 'requires_permission' :
      access.basis === 'unconfirmed' ? 'unconfirmed' :
      ['treaty', 'limited_treaty','suzerainty','outpost_charter'].includes(access.basis) ? 'treaty' : 'legal',
    supplyRisk, supportUnconfirmed:knownOwner!==actor
  };
}

// Every item in this brief is either the player's own state, a dated control
// report, or the public route graph. It is recomputed from the same route that
// startExpedition validates and orders, so the preview cannot invent a depot.
export function expeditionBrief(state,armyId,route,budget=null,firstDelay=null){
 const army=state.armies.find(unit=>unit.id===armyId),actor=army?.owner;
 if(!army||!state.factions[actor]||!route?.nodes?.length||route.nodes[0]!==army.region)return null;
 budget??=marchBudget(state,actor);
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
 const marchLegs=(route.legs||[]).map((leg,index)=>{
  const month=(state.month-1+elapsed)%12+1;
  const source=own(leg.from),target=state.regions.find(r=>r.id===leg.to);
  // The unit's own dated supply report can delay departure. Never look up
  // unreported stocks in future hosts to guess their delays.
  const delay=index===0?(firstDelay??departureDelay(state,army,{forecast:true})):0;
  const estimate=estimateMarchEdge({month},army,leg.from,leg.to,{delay,
   roadBonus:source?buildingModifiers(source).march||0:0,doctrine:budget.doctrine,
   formation:formationMarchDelta(state,army,leg,target?.terrain)
  });
  const geography=marchEdge(leg.from,leg.to);
  const months=estimate?.months??(leg.months+delay);
  elapsed+=months;
  const food=estimate?.food??null;
  if(food)projectedFood+=food;
  else uncertainFood=true;
  // Agreements expire before arrivals are resolved. Recheck all possible
  // rights at that date, including overlapping subject and transit rights.
  if(leg.status==='treaty'){
   const atArrival=arrivalAccess(state,actor,leg.to,leg.reportedOwner,elapsed,leg.to===route.nodes.at(-1));
   if(!atArrival.allowed){
    risk.push({theater:leg.to,kind:'expiring',arrivalMonth:atArrival.month,arrivalYear:atArrival.year});
   }
  }
  return {theater:leg.to,months,food,winterWait:estimate?.winterWait||0,km:estimate?.km??null,weather:estimate?.season?.warning||null,blocked:estimate?.blocked||null,
   road:geography?.road||null,river:geography?.river||null,bridge:!!geography?.bridge,riverCorridor:!!geography?.riverCorridor,pass:geography?.pass||null,sea:!!geography?.sea};
 });
 const carryingCapacity=Math.ceil(army.men/1000*MARCH_CONFIG.provisionCapacityPerThousand);
 const carriedProvisions=Math.max(0,Math.min(carryingCapacity,Math.floor(Number.isFinite(army.provisions)?army.provisions:carryingCapacity)));
 const firstLegFood=marchLegs[0]?.food??null;
 const marchSupply={carriedProvisions,carryingCapacity,projectedFood,uncertainFood,projectedMonths:elapsed,legs:marchLegs,
  knownRations:knownRationProjection(state,army,route,staging,marchLegs,carriedProvisions,carryingCapacity)};
 if(firstLegFood!==null&&projectMarchRations(army.men,carriedProvisions,army.fieldRations??0,firstLegFood,marchLegs[0].months).shortfall)risk.push({theater:marchLegs[0].theater,kind:'carried_provisions'});
 for(const leg of marchLegs)if(leg.blocked)risk.push({theater:leg.theater,kind:'season_blocked'});
 for(const leg of route.legs||[]){
  if(leg.status==='requires_permission'||leg.status==='unconfirmed')risk.push({theater:leg.to,kind:leg.status});
  if(leg.supplyRisk)risk.push({theater:leg.to,kind:'supply'});
  if(leg.supportUnconfirmed)risk.push({theater:leg.to,kind:'support_unconfirmed'});
  if(leg.sea)risk.push({theater:leg.to,kind:'sea'});
 }
 if(route.seaCost+(route.frontierCost?.treasury||0)>state.factions[actor].treasury)risk.push({theater:null,kind:'transport'});
 if((route.frontierCost?.food||0)>state.factions[actor].food)risk.push({theater:null,kind:'requires_stores'});
 const objective=route.nodes.at(-1);
 const destinationSupply=own(objective)?armyExpeditionSupply(state,{...army,region:objective}):null;
 if(['partial','cut_off'].includes(destinationSupply?.status))risk.push({theater:objective,kind:'destination_supply'});
 return {objective:route.nodes.at(-1),homeBase:home,staging,outposts,administration,
  stops:(route.legs||[]).map((leg,i)=>({theater:leg.to,months:marchLegs[i].months,sea:leg.sea,reportedOwner:reported(leg.to),baselineSupply:(openingSupply.get(leg.to)||0)*1000})),
  monthlyDepotFood:Math.max(1,Math.ceil(army.men/5000)),armyMen:army.men,marchSupply,
  factionFood:state.factions[actor].food,seaCost:route.seaCost,destinationSupply,
  politicalAccess:(route.legs||[]).map(leg=>({theater:leg.to,reportedOwner:reported(leg.to),status:risk.some(r=>r.kind==='expiring'&&r.theater===leg.to)?'expiring':leg.status})),
  knownForces,risk};
}

function classify(legs, brief) {
  const risks=new Set(brief.risk.map(r=>r.kind));
  if (risks.has('season_blocked')) return 'blocked';
  if (legs.some(leg => leg.status === 'requires_permission')) return 'requires_permission';
  if (risks.has('expiring')) return 'expiring';
  if (risks.has('transport')) return 'requires_transport';
  if (risks.has('requires_stores')) return 'requires_stores';
  if (legs.some(leg => leg.status === 'unconfirmed')) return 'unconfirmed';
  if (legs.some(leg => leg.supplyRisk)||risks.has('destination_supply')) return 'supply_risk';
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
  const budget=marchBudget(state,army.owner),firstDelay=departureDelay(state,army,{forecast:true});
  const ordered = found.map(path => {
    const crossings=path.legs.filter(leg=>leg.frontier).length;
    const frontierCost={food:crossings*budget.frontierCost.food,treasury:crossings*budget.frontierCost.treasury};
    const route={nodes: path.nodes, legs: path.legs, frontierCost, seaCost: path.legs.filter(leg => leg.sea).length * budget.seaCost, firstStep: path.nodes[1], score: path.score};
    route.brief=expeditionBrief(state,armyId,route,budget,firstDelay);
    route.months=route.brief.marchSupply.projectedMonths;
    route.legs=path.legs.map((leg,i)=>({...leg,months:route.brief.stops[i].months,status:route.brief.politicalAccess[i].status}));
    route.score+=route.months-path.legs.reduce((sum,leg)=>sum+leg.months,0);
    route.status=classify(path.legs,route.brief);
    return route;
  }).sort((a, b) => rank[a.status] - rank[b.status] || a.score - b.score || a.nodes.join('|').localeCompare(b.nodes.join('|')));
  const alternatives = [];
  for (const path of ordered) if (!alternatives.some(other => other.firstStep === path.firstStep)) alternatives.push(path);
  for (const path of ordered) if (alternatives.length < limit && !alternatives.includes(path)) alternatives.push(path);
  return {ok: true, routes: alternatives.slice(0, limit), recommended: alternatives[0]};
}
