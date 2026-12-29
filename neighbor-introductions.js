import {ROUTES} from './data.js?v=world-main-merge-1';
import {nonMilitaryAccessStatus} from './border-access.js?v=world-main-merge-1';
import {reportedControl} from './control-intelligence.js?v=world-main-merge-1';
import {localDiscoveryLevel,recordLocalDiscovery} from './local-discovery.js?v=world-main-merge-1';

const month=s=>s.year*12+s.month;
const landNeighbors=id=>ROUTES.flatMap(([a,b,kind])=>kind==='sea'?[]:a===id?[b]:b===id?[a]:[]);
const site=(s,id)=>s.regions.flatMap(region=>region.localEntities||[]).find(entity=>entity.id===id);
const contact=(s,source,actor)=>source?.access?.[actor]>month(s)||source?.tradeRights?.[actor]>month(s)||source?.overlord===actor||source?.allegiance===actor||source?.id===actor;
const note=(s,en,zh)=>{s.log.unshift({year:s.year,month:s.month,en,zh});s.log=s.log.slice(0,80)};

export function neighborIntroductionDestinations(s,sourceId){
 const source=site(s,sourceId);
 return source?landNeighbors(source.theater):[];
}

// A report already delivered by this post can direct its court's introduction.
// Match the sender and the dispatch date, without consulting hidden residents.
function guideLead(s,actor,source,destination,by=month(s)){
 return s.world?.localGuideMissions?.find(m=>{
  if(m.actor!==actor||m.source!==source||m.destination!==destination||m.postFood!==1||m.status!=='complete')return false;
  const age=by-(m.resolvedYear*12+m.resolvedMonth),level=localDiscoveryLevel(s,actor,m.found);
  return age>=0&&age<12&&level>0&&level<3;
 })?.found;
}

export function quoteNeighborIntroduction(s,sourceId,destination,actor=s.player){
 const source=site(s,sourceId),origin=s.regions.find(region=>region.id===source?.theater),target=s.regions.find(region=>region.id===destination);
 if(!s.factions?.[actor]||!source||!origin||!['city_state','microstate','tribe','strongman'].includes(source.type)||localDiscoveryLevel(s,actor,sourceId)<3||!contact(s,source,actor))return {ok:false,reason:'contact'};
 if(!target||!landNeighbors(origin.id).includes(destination))return {ok:false,reason:'route'};
 for(const theater of [origin.id,destination]){
  const owner=reportedControl(s,actor,theater)?.owner??null;
  if(!nonMilitaryAccessStatus(s,actor,theater,owner,'civilian').allowed)return {ok:false,reason:'access'};
 }
 const pending=(s.world?.neighborIntroductions||[]).filter(mission=>mission.actor===actor&&mission.status==='pending');
 if(pending.some(mission=>mission.source===sourceId&&mission.destination===destination))return {ok:false,reason:'pending'};
 if(pending.length>=2)return {ok:false,reason:'capacity'};
 const cost=5,months=2;
 if(s.factions[actor].treasury<cost)return {ok:false,reason:'treasury',cost,months};
 return {ok:true,origin:origin.id,destination,cost,months,...(guideLead(s,actor,sourceId,destination)?{guided:true}:{})};
}

export function requestNeighborIntroduction(s,sourceId,destination,actor=s.player){
 const quote=quoteNeighborIntroduction(s,sourceId,destination,actor);if(!quote.ok)return quote;
 s.factions[actor].treasury-=quote.cost;
 s.world.neighborIntroductions||=[];
 s.world.neighborIntroductions.unshift({actor,source:sourceId,origin:quote.origin,destination,status:'pending',remaining:quote.months,months:quote.months,cost:quote.cost,year:s.year,month:s.month});
 s.world.neighborIntroductions=s.world.neighborIntroductions.slice(0,100);
 if(actor===s.player)note(s,'A known local court was asked to introduce a neighboring community.','已请有联系的地方宫廷引荐邻近社群。');
 return quote;
}

export function advanceNeighborIntroductions(s){
 for(const mission of s.world?.neighborIntroductions||[]){
  if(mission.status!=='pending')continue;
  if(--mission.remaining>0)continue;
  const source=site(s,mission.source),origin=s.regions.find(region=>region.id===mission.origin),target=s.regions.find(region=>region.id===mission.destination);
  const access=origin&&target&&[origin,target].every(region=>nonMilitaryAccessStatus(s,mission.actor,region.id,region.owner,'civilian').allowed);
  if(!source||source.theater!==mission.origin||source.controller!==source.id||source.siege||!contact(s,source,mission.actor)||!access){
   mission.status='no_reply';
   if(mission.actor===s.player)note(s,'No usable introduction arrived; local authority or passage may have changed.','未收到可用引荐；地方权力或通行情况可能已变化。');
  }else{
   const candidates=(target.localEntities||[]).filter(entity=>!['wilderness','nomadic'].includes(entity.type)&&localDiscoveryLevel(s,mission.actor,entity.id)<3);
   if(candidates.length){
    s.world.intelSeed=(Math.imul(s.world.intelSeed,1664525)+1013904223)>>>0;
    const lead=guideLead(s,mission.actor,mission.source,mission.destination,mission.year*12+mission.month);
    const entity=candidates.find(e=>e.id===lead)||candidates[Math.floor(s.world.intelSeed/4294967296*candidates.length)];
    recordLocalDiscovery(s,mission.actor,entity.id,3,'neighbor_introduction');
    mission.status='complete';mission.found=entity.id;
    if(mission.actor===s.player)note(s,'A local court introduced one neighboring community; this is not a survey of the whole theater.','地方宫廷引荐了一个邻近社群；这并非对整个战区的调查。');
   }else{
    mission.status='no_finding';
    if(mission.actor===s.player)note(s,'The court returned no new neighboring introduction.','该宫廷没有带来新的邻近引荐。');
   }
  }
  mission.resolvedYear=s.year;mission.resolvedMonth=s.month;
 }
}

export function validNeighborIntroductions(s){
 const missions=s.world?.neighborIntroductions;if(missions===undefined)return true;
 if(!Array.isArray(missions)||missions.length>100)return false;
 const regions=new Map(s.regions?.map(region=>[region.id,region])),pending=new Map();
 for(const mission of missions){
  const launched=mission?.year*12+mission?.month,resolved=mission?.resolvedYear*12+mission?.resolvedMonth;
  if(!mission||typeof mission!=='object'||Array.isArray(mission)||!s.factions?.[mission.actor]||typeof mission.source!=='string'||!mission.source||mission.source.length>120||!regions.has(mission.origin)||!regions.has(mission.destination)||!landNeighbors(mission.origin).includes(mission.destination)||!['pending','complete','no_reply','no_finding'].includes(mission.status)||mission.months!==2||mission.cost!==5||!Number.isInteger(mission.remaining)||mission.remaining<0||mission.remaining>2||mission.status==='pending'&&mission.remaining<1||mission.status!=='pending'&&mission.remaining!==0||!Number.isInteger(mission.year)||!Number.isInteger(mission.month)||mission.month<1||mission.month>12||launched>month(s)||mission.status==='pending'&&(mission.resolvedYear!==undefined||mission.resolvedMonth!==undefined)||mission.status!=='pending'&&(!Number.isInteger(mission.resolvedYear)||!Number.isInteger(mission.resolvedMonth)||mission.resolvedMonth<1||mission.resolvedMonth>12||resolved<launched||resolved>month(s))||mission.status==='complete'&&!regions.get(mission.destination).localEntities?.some(entity=>entity.id===mission.found&&!['wilderness','nomadic'].includes(entity.type))||mission.status!=='complete'&&mission.found!==undefined)return false;
  if(mission.status==='pending'){
   const rows=pending.get(mission.actor)||[];rows.push(mission);pending.set(mission.actor,rows);
   if(rows.length>2||rows.some(other=>other!==mission&&other.source===mission.source&&other.destination===mission.destination))return false;
  }
 }
 return true;
}
