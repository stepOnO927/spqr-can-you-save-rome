import {REGIONS,ROUTES} from './data.js?v=world-main-merge-1';
import {discoverFrontierLocalities,discoverLocalEntitiesInTheater,localDiscoveryLevel,recordLocalDiscovery} from './local-discovery.js?v=world-main-merge-1';
import {isDeliveredReport} from './person-knowledge.js?v=world-main-merge-1';
import {passClosed} from './march-geography.js';
import {nonMilitaryAccessStatus} from './border-access.js?v=world-main-merge-1';

// Opening control is common campaign knowledge, not a reconstruction of the
// current world in an old save. Later observations belong to each faction.
export function initializeControlKnowledge(s){
 s.controlKnowledge||={};
 for(const viewer of Object.keys(s.factions)){
  if(!s.controlKnowledge[viewer])s.controlKnowledge[viewer]=Object.fromEntries(REGIONS.map(r=>[r.id,{owner:r.owner,year:-49,month:1}]));
 }
 return s;
}

// Fortifications are separate dated observations, not the current hidden
// world state. A band is a rough field report, not proof of an exact level.
export function observeFortification(s,viewer,id,source='frontier'){
 const r=s.regions.find(x=>x.id===id);if(!r||!s.factions[viewer]||!Number.isFinite(r.fort))return;
 const band=r.fort<=0?[0,0]:r.fort<=2?[1,2]:[3,5];s.fortKnowledge||={};s.fortKnowledge[viewer]||={};
 s.fortKnowledge[viewer][id]={band,year:s.year,month:s.month,source};
}
export function reportedFortification(s,viewer,id){
 const region=s.regions.find(x=>x.id===id);if(!region)return null;
 if(region.owner===viewer&&Number.isFinite(region.fort))return {band:[region.fort,region.fort],year:s.year,month:s.month,source:'own',stale:false};
 const report=s.fortKnowledge?.[viewer]?.[id],age=(s.year-report?.year)*12+s.month-report?.month;
 if(!report||!Array.isArray(report.band)||report.band.length!==2||!report.band.every(Number.isFinite)||!Number.isFinite(age)||age<0)return null;
 return {band:[...report.band],year:report.year,month:report.month,source:report.source||'unknown',stale:age>24};
}

export function observeControl(s){
 initializeControlKnowledge(s);
 for(const [viewer,reports] of Object.entries(s.controlKnowledge)){
  if(!s.factions[viewer])continue;
  const owned=new Set(s.regions.filter(r=>r.owner===viewer).map(r=>r.id)),observed=new Set(owned);
  for(const [a,b] of ROUTES){if(owned.has(a))observed.add(b);if(owned.has(b))observed.add(a)}
  // A lost friendly theater is known to have changed hands even when the last
  // neighboring friendly theater is lost in the same monthly resolution.
  for(const r of s.regions)if(observed.has(r.id)||(isDeliveredReport(s,reports[r.id])&&reports[r.id]?.owner===viewer)){reports[r.id]={owner:r.owner,year:s.year,month:s.month};if(observed.has(r.id))observeFortification(s,viewer,r.id)}
  discoverFrontierLocalities(s,viewer);
 }
}

export function reportedControl(s,viewer,id){
 initializeControlKnowledge(s);
 const r=s.regions.find(x=>x.id===id);if(!r)return null;
 if(r.owner===viewer)return {owner:viewer,year:s.year,month:s.month,own:true};
 const report=s.controlKnowledge[viewer]?.[id];
 return isDeliveredReport(s,report)?report:null;
}

// A returned local court scout or envoy carries a dated observation for that
// court alone. It does not refresh faction or player reports.
export function observeLocalCourtControl(s,city,theater,source){
 const region=s.regions.find(item=>item.id===theater);
 if(!city?.id||!region)return false;
 s.controlKnowledge||={};s.controlKnowledge[city.id]||={};
 s.controlKnowledge[city.id][theater]={owner:region.owner,year:s.year,month:s.month,source};
 return true;
}

// The force arriving at a theater can observe its controller, even when the
// location is outside the observer's normal monthly frontier observation.
export function observeArrival(s,viewer,id){
 initializeControlKnowledge(s);const r=s.regions.find(x=>x.id===id);
 if(r&&s.controlKnowledge[viewer]){s.controlKnowledge[viewer][id]={owner:r.owner,year:s.year,month:s.month,source:'arrival'};observeFortification(s,viewer,id,'arrival');discoverLocalEntitiesInTheater(s,viewer,id,4,'arrival')}
}

// A closed border permits a sighting of its controller, not an interior survey.
export function observeBorderControl(s,viewer,id){
 initializeControlKnowledge(s);const r=s.regions.find(region=>region.id===id);
 if(r&&s.controlKnowledge[viewer])s.controlKnowledge[viewer][id]={owner:r.owner,year:s.year,month:s.month,source:'border'};
}

// Personal journeys and traveler reports return one local lead. A fixed
// administrative seat remains discoverable after other communities. Looking
// up the sole remaining seat must not advance unrelated character rolls.
function chooseLocalLead(state,candidates){
 const communities=candidates.filter(({entity})=>entity.type!=='provincial_town');
 return communities.length?communities[Math.floor(random(state)*communities.length)]:candidates[0];
}

export function observePersonalArrival(s,viewer,id,scholarly=false){
 observeBorderControl(s,viewer,id);
 const r=s.regions.find(region=>region.id===id);
 if(!r||!s.factions?.[viewer])return null;
 const candidates=(r.localEntities||[]).map(entity=>({entity,level:scholarly?4:entity.type==='wilderness'?1:entity.type==='village'?2:3}))
  .filter(({entity,level})=>localDiscoveryLevel(s,viewer,entity.id)<level);
 if(!candidates.length)return null;
 const chosen=chooseLocalLead(s,candidates);
 recordLocalDiscovery(s,viewer,chosen.entity.id,chosen.level,scholarly?'scholar_journey':'personal_travel');
 return chosen.entity.id;
}

const random=s=>{s.world.intelSeed=(Math.imul(s.world.intelSeed,1664525)+1013904223)>>>0;return s.world.intelSeed/4294967296};
const log=(s,en,zh)=>{s.log.unshift({year:s.year,month:s.month,en,zh});s.log=s.log.slice(0,80)};

// Only the disconnected Han scenario has the abstract eight-month caravan.
// In Eurasia, traders must traverse each intermediate court instead.
const caravanRoutes=[...ROUTES,['media','shanshanOasis','caravan']];
const scoutRoads=s=>!s.eurasia&&s.regions.some(r=>r.id==='shanshanOasis')?caravanRoutes:ROUTES;
const scoutMonths=(kind,region)=>kind==='caravan'?8:(kind==='sea'?3:1)+(['hills','desert'].includes(region?.terrain)?1:0);

// A stationary column abroad can hire a local traveler for one land crossing.
// Only the courier travels. This confers no right to march or draw supplies.
function fieldStation(s,actor,armyId){
 const army=s.armies.find(a=>a.id===armyId&&a.owner===actor&&a.men>0);
 if(!army||army.move||army.siege||army.reorg)return null;
 return army.region;
}
function fieldRoad(from,to){
 return ROUTES.find(([a,b,kind])=>kind!=='sea'&&((from===a&&to===b)||(from===b&&to===a)));
}
function fieldReport(s,destination,actor,fieldArmyId){
 const origin=fieldStation(s,actor,fieldArmyId),road=origin&&fieldRoad(origin,destination);
 if(!road||reportedControl(s,actor,origin)?.owner===actor||!s.regions.some(r=>r.id===origin))return {ok:false,reason:'origin'};
 for(const id of [origin,destination]){
  const host=reportedControl(s,actor,id)?.owner??null;
  if(!nonMilitaryAccessStatus(s,actor,id,host,'commercial').allowed)return {ok:false,reason:'route'};
 }
 const months=scoutMonths(road[2],s.regions.find(r=>r.id===destination));
 // Do not sell a round trip the traveler cannot complete in the
 // advertised window. The two preparation months are spent at rest.
 const closed=delay=>passClosed((s.month-1+delay)%12+1,origin,destination);
 if(closed(0))return {ok:false,reason:'snow'};
 for(let leg=1;leg<=months;leg++){
  if(closed(leg)||closed(months+2+leg))return {ok:false,reason:'snow'};
 }
 return {ok:true,fieldArmyId,origin,route:[origin,destination],legMonths:[months],months:months*2+2,cost:3+months*2};
}

// Ordinary merchants leave from an actual owned theater. The court plans
// with dated control reports; each leg checks real control when reached.
export function quoteControlReport(s,destination,actor=s.player,{fieldArmyId}={}){
 initializeControlKnowledge(s);
 if(!s.factions?.[actor]||!s.regions.some(region=>region.id===destination&&region.owner!==actor))return {ok:false,reason:'unavailable'};
 const origins=s.regions.filter(region=>region.owner===actor).map(region=>region.id).sort();
 if(!origins.length)return {ok:false,reason:'origin'};
 if(fieldArmyId!==undefined)return fieldReport(s,destination,actor,fieldArmyId);
 const best=new Map(origins.map(id=>[id,{months:0,route:[id],legMonths:[],seaLegs:0}])),pending=new Set(s.regions.map(region=>region.id));
 const roads=scoutRoads(s);
 while(pending.size){
  const here=[...pending].filter(id=>best.has(id)).sort((a,b)=>best.get(a).months-best.get(b).months||a.localeCompare(b))[0];
  if(!here)break;
  pending.delete(here);
  if(here===destination)break;
  for(const [from,to,kind] of roads){
   const next=from===here?to:to===here?from:null;
   if(!next||!pending.has(next))continue;
   const region=s.regions.find(item=>item.id===next);
   if(!region)continue;
   const access=nonMilitaryAccessStatus(s,actor,next,reportedControl(s,actor,next)?.owner??null,'commercial');
   // Wartime traders can attempt a risky covert journey; a peacetime closed
   // border without a trade right is not an open civilian route.
   if(!access.allowed&&access.reason!=='war')continue;
   const months=scoutMonths(kind,region),previous=best.get(here),total=previous.months+months;
   if(!best.has(next)||total<best.get(next).months)best.set(next,{months:total,route:[...previous.route,next],legMonths:[...previous.legMonths,months],seaLegs:previous.seaLegs+(kind==='sea'?1:0)});
  }
 }
 const route=best.get(destination);
 if(!route)return {ok:false,reason:'route'};
 return {ok:true,origin:route.route[0],route:route.route,legMonths:route.legMonths,months:route.months*2+2,cost:3+route.months*2+route.seaLegs*6};
}

const maxControlScouts=100;

// The last step counts down to zero before delivery or an interrupted
// border crossing. A live journey must still have time left on its leg.
function validScoutProgress(op){
 const returned=op.phase==='returned',outbound=op.phase==='outbound';
 if(returned){
  if(op.status==='pending'||op.legIndex!==0||op.remaining!==0||op.preparation!==0)return false;
 }else{
  if(op.status==='complete'||(outbound?op.legIndex>=op.route.length-1:op.legIndex===0))return false;
  if(op.preparation&&(outbound||op.legIndex!==op.route.length-1))return false;
 }
 if(op.status!=='pending'){
  if(op.legRemaining!==0||op.preparation!==0||op.sealed!==undefined||
     !Number.isInteger(op.resolvedYear)||!Number.isInteger(op.resolvedMonth)||op.resolvedMonth<1||op.resolvedMonth>12)return false;
  if(returned)return true;
 }
 const index=outbound?op.legIndex:op.legIndex-1;
 if(op.status==='pending'&&(op.legRemaining<1||op.legRemaining>op.legMonths[index]))return false;
 const sum=legs=>legs.reduce((n,m)=>n+m,0);
 const later=outbound?sum(op.legMonths.slice(index+1))+2+sum(op.legMonths):sum(op.legMonths.slice(0,index))+op.preparation;
 return op.remaining===op.legRemaining+later;
}

export function validControlScoutRoutes(s){
 const regions=new Set(s.regions?.map(region=>region.id));
 if(s.controlScouts!==undefined&&(!Array.isArray(s.controlScouts)||s.controlScouts.length>maxControlScouts))return false;
 for(const op of s.controlScouts||[]){
  if(!op||typeof op!=='object'||Array.isArray(op))return false;
  if(op.fieldArmyId!==undefined&&(
     typeof op.fieldArmyId!=='string'||!op.fieldArmyId||op.fieldArmyId.length>160||
     !Array.isArray(op.route)||op.route.length!==2||!fieldRoad(op.origin,op.region)))return false;
  if(op.route===undefined)continue; // Historical saves had four-month reports.
  const nodes=op.route,legs=op.legMonths,roads=scoutRoads(s);
  if(!Array.isArray(nodes)||nodes.length<2||nodes.length>regions.size||new Set(nodes).size!==nodes.length||nodes[0]!==op.origin||nodes.at(-1)!==op.region||nodes.some(id=>!regions.has(id))||!Array.isArray(legs)||legs.length!==nodes.length-1||legs.some(months=>!Number.isInteger(months)||months<1||months>8)||nodes.some((id,index)=>index>0&&!roads.some(([a,b])=>a===id&&b===nodes[index-1]||b===id&&a===nodes[index-1]))||!s.factions?.[op.actor]||!['pending','complete','no_reply'].includes(op.status)||!['outbound','return','returned'].includes(op.phase)||!Number.isInteger(op.legIndex)||op.legIndex<0||op.legIndex>=nodes.length||!Number.isInteger(op.legRemaining)||op.legRemaining<0||op.legRemaining>8||!Number.isInteger(op.preparation)||op.preparation<0||op.preparation>2||!Number.isInteger(op.remaining)||op.remaining<0||op.remaining>200||!Number.isInteger(op.cost)||op.cost<5||op.cost>500||!Number.isInteger(op.year)||!Number.isInteger(op.month)||op.month<1||op.month>12||op.year*12+op.month>s.year*12+s.month)return false;
  if(!validScoutProgress(op))return false;
  if(op.status!=='pending'){
   const resolved=op.resolvedYear*12+op.resolvedMonth;
   if(resolved<op.year*12+op.month||resolved>s.year*12+s.month)return false;
  }
  let oneWay=0,seaLegs=0;
  for(let index=0;index<legs.length;index++){
   const edge=roads.find(([a,b])=>a===nodes[index]&&b===nodes[index+1]||b===nodes[index]&&a===nodes[index+1]);
   const expected=scoutMonths(edge[2],s.regions.find(region=>region.id===nodes[index+1]));
   if(legs[index]!==expected)return false;
   oneWay+=expected;if(edge[2]==='sea')seaLegs++;
  }
  if(op.cost!==3+oneWay*2+seaLegs*6||op.remaining>oneWay*2+2)return false;
 }
 return true;
}

// An unnamed traveler observes a specified theater halfway through a round trip.
// Its sealed observation stays private until the return journey succeeds.
export function requestControlReport(s,id,actor=s.player,options={}){
 initializeControlKnowledge(s);s.controlScouts||=[];
 const r=s.regions.find(x=>x.id===id),f=s.factions[actor];
 if(!r||!f||!s.regions.some(x=>x.owner===actor)||r.owner===actor)return {ok:false,reason:'unavailable'};
 if(s.controlScouts.some(x=>x.actor===actor&&x.region===id&&x.status==='pending'))return {ok:false,reason:'pending'};
 const quote=quoteControlReport(s,id,actor,options);
 if(!quote.ok)return quote;
 if(f.treasury<quote.cost)return {ok:false,reason:'treasury'};
 if(s.controlScouts.length>=maxControlScouts){
  const index=s.controlScouts.findLastIndex(item=>item.status==='complete'||item.status==='no_reply');
  if(index<0)return {ok:false,reason:'pending'};
  s.controlScouts.splice(index,1);
 }
 f.treasury-=quote.cost;
 s.controlScouts.unshift({actor,...(quote.fieldArmyId?{fieldArmyId:quote.fieldArmyId}:{}),region:id,status:'pending',remaining:quote.months,year:s.year,month:s.month,origin:quote.origin,route:quote.route,legMonths:quote.legMonths,legIndex:0,legRemaining:quote.legMonths[0],phase:'outbound',preparation:0,cost:quote.cost});
 if(actor===s.player)log(s,`Travelers set out on a ${quote.months}-month round trip to investigate a theater.`,`商旅已出发调查战区，预计往返${quote.months}个月。`);
 return {ok:true,cost:quote.cost,months:quote.months,route:quote.route};
}

function finishControlScout(s,op){
  const sealed=op.sealed,report=reportedControl(s,op.actor,op.region),r=s.regions.find(x=>x.id===op.region);
  const lost=!sealed||sealed.lost||random(s)<.15;
  if(lost){op.status='no_reply';if(op.actor===s.player)log(s,'No traveler report arrived; the journey or return message may have been lost.','没有收到商旅报告；行程或回信可能遗失。')}
  else{
   op.status='complete';
   // Do not overwrite more recent frontier intelligence or current own control.
   if(r?.owner!==op.actor&&(!report||sealed.year*12+sealed.month>=report.year*12+report.month))s.controlKnowledge[op.actor][op.region]=sealed;
   // A theater report carries one local sighting, not a full census of every
   // court, village and wilderness site in the area.
   const sightings=(r?.localEntities||[]).map(entity=>({entity,level:entity.type==='wilderness'?1:entity.type==='village'?(localDiscoveryLevel(s,op.actor,entity.id)<2?2:3):3})).filter(({entity,level})=>localDiscoveryLevel(s,op.actor,entity.id)<level);
   if(sightings.length){const {entity,level}=chooseLocalLead(s,sightings);recordLocalDiscovery(s,op.actor,entity.id,level,'travelers')}
   if(op.actor===s.player)log(s,'A traveler control report arrived; it is unverified and may be outdated.','收到一份商旅控制报告；未经核实，且可能过时。');
  }
  delete op.sealed;op.resolvedYear=s.year;op.resolvedMonth=s.month;
}

function advanceRoutedScout(s,op){
 op.remaining=Math.max(0,op.remaining-1);
 if(op.preparation>0){op.preparation--;return}
 if(--op.legRemaining>0)return;
 const next=op.phase==='outbound'?op.route[op.legIndex+1]:op.route[op.legIndex-1];
 const region=s.regions.find(item=>item.id===next);
 const access=region&&nonMilitaryAccessStatus(s,op.actor,next,region.owner,'commercial');
 // The traveler must find the dispatching army at the rendezvous on
 // return. Lost contact never publishes a sealed observation.
 const field=!!op.fieldArmyId;
 const missed=field&&op.phase==='return'&&fieldStation(s,op.actor,op.fieldArmyId)!==op.origin;
 const start=field&&op.phase==='outbound'&&s.regions.find(r=>r.id===op.origin);
 const closed=start&&!nonMilitaryAccessStatus(s,op.actor,start.id,start.owner,'commercial').allowed;
 if(missed||closed||(field&&passClosed(s.month,op.origin,op.region))||!access||(!access.allowed&&(field||access.reason!=='war'))){
  op.status='no_reply';delete op.sealed;op.resolvedYear=s.year;op.resolvedMonth=s.month;
  if(op.actor===s.player){
   if(missed)log(s,'The traveler missed the army at the agreed camp. No report arrived.','商旅未能在约定驻地与部队会合，报告未送达。');
   else log(s,'No traveler report arrived; a border or return route may have interrupted the journey.','没有收到商旅报告；边境或返程路线可能阻断了行程。');
  }
  return;
 }
 op.legIndex+=op.phase==='outbound'?1:-1;
 if(op.phase==='outbound'&&op.legIndex===op.route.length-1){
  const q=random(s),old=reportedControl(s,op.actor,op.region);
  op.sealed=q<.18?{lost:true}:{owner:q<.4&&old?old.owner:region.owner,year:s.year,month:s.month,source:'travelers'};
  op.phase='return';op.preparation=2;op.legRemaining=op.legMonths[op.legIndex-1];
 }else if(op.phase==='return'&&op.legIndex===0){op.phase='returned';finishControlScout(s,op)}
 else op.legRemaining=op.phase==='outbound'?op.legMonths[op.legIndex]:op.legMonths[op.legIndex-1];
}

export function advanceControlScouts(s){
 initializeControlKnowledge(s);s.controlScouts||=[];
 for(const op of s.controlScouts){
  if(op.status!=='pending')continue;
  if(Array.isArray(op.route)){advanceRoutedScout(s,op);continue}
  // Pre-migration missions keep their original four-month resolution.
  op.remaining--;
  if(op.remaining===2&&!op.sealed){
   const r=s.regions.find(x=>x.id===op.region),q=random(s),old=reportedControl(s,op.actor,op.region);
   op.sealed=!r||q<.18?{lost:true}:{owner:q<.4&&old?old.owner:r.owner,year:s.year,month:s.month,source:'travelers'};
  }
  if(op.remaining>0)continue;
  finishControlScout(s,op);
 }
}
