import {ROUTES} from './data.js?v=world-main-merge-1';
import {nonMilitaryAccessStatus} from './border-access.js?v=world-main-merge-1';
import {reportedControl} from './control-intelligence.js?v=world-main-merge-1';
import {localDiscoveryLevel,recordLocalDiscovery} from './local-discovery.js?v=world-main-merge-1';

import {councilIntroduction,honorsIntroduction} from './local-court-visits.js';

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

const hasReferral=(s,eventId)=>s.world?.neighborIntroductions?.some(m=>m.councilEvent===eventId);
const introductionMonths=2;
const eligible=(type,role)=>role==='steward'?['village','city_state','microstate','roman_town','provincial_town'].includes(type):
 role==='captain'?['tribe','strongman','city_state','microstate'].includes(type):!['wilderness','nomadic'].includes(type);

export function quoteNeighborIntroduction(s,sourceId,destination,actor=s.player,councilEvent=null){
 const source=site(s,sourceId),origin=s.regions.find(region=>region.id===source?.theater),target=s.regions.find(region=>region.id===destination);
 const referral=councilEvent===null?null:councilIntroduction(s,councilEvent,actor);
 if(councilEvent!==null){
  if(!referral||referral.source!==sourceId||referral.origin!==origin?.id)return {ok:false,reason:'contact'};
  if(hasReferral(s,councilEvent))return {ok:false,reason:'used'};
  if(month(s)+introductionMonths>=referral.expires)return {ok:false,reason:'expired'};
 }
 if(!s.factions?.[actor]||!source||!origin||!['city_state','microstate','tribe','strongman'].includes(source.type)||localDiscoveryLevel(s,actor,sourceId)<3||!referral&&!contact(s,source,actor))return {ok:false,reason:'contact'};
 if(!target||!landNeighbors(origin.id).includes(destination))return {ok:false,reason:'route'};
 for(const theater of [origin.id,destination]){
  const owner=reportedControl(s,actor,theater)?.owner??null;
  if(!nonMilitaryAccessStatus(s,actor,theater,owner,'civilian').allowed)return {ok:false,reason:'access'};
 }
 const pending=(s.world?.neighborIntroductions||[]).filter(mission=>mission.actor===actor&&mission.status==='pending');
 if(pending.some(mission=>mission.source===sourceId&&mission.destination===destination))return {ok:false,reason:'pending'};
 if(pending.length>=2)return {ok:false,reason:'capacity'};
 const cost=5,months=introductionMonths;
 if(s.factions[actor].treasury<cost)return {ok:false,reason:'treasury',cost,months};
 return {ok:true,origin:origin.id,destination,cost,months,...(guideLead(s,actor,sourceId,destination)?{guided:true}:{})};
}

export function requestNeighborIntroduction(s,sourceId,destination,actor=s.player,councilEvent=null){
 const quote=quoteNeighborIntroduction(s,sourceId,destination,actor,councilEvent);if(!quote.ok)return quote;
 s.world.neighborIntroductions||=[];
 // Keep active journeys and one-use receipts until the letter can no longer
 // be presented. An unrelated court cannot evict a mission in flight.
 const history=s.world.neighborIntroductions;
 if(history.length>=100){
  const index=history.findLastIndex(m=>m.status!=='pending'&&(!m.councilEvent||month(s)-(m.year*12+m.month)>=12));
  if(index<0)return {ok:false,reason:'capacity'};
  history.splice(index,1);
 }
 s.factions[actor].treasury-=quote.cost;
 history.unshift({actor,...(councilEvent?{councilEvent}:{}),source:sourceId,origin:quote.origin,destination,status:'pending',remaining:quote.months,months:quote.months,cost:quote.cost,year:s.year,month:s.month});
 if(actor===s.player)note(s,'A known local court was asked to introduce a neighboring community.','已请有联系的地方宫廷引荐邻近社群。');
 return quote;
}

export function advanceNeighborIntroductions(s){
 for(const mission of s.world?.neighborIntroductions||[]){
  if(mission.status!=='pending')continue;
  // The same referral cannot advance twice during one council month.
  if(mission.councilEvent){
   mission.remaining=Math.max(0,mission.year*12+mission.month+mission.months-month(s));
  }else mission.remaining--;
  if(mission.remaining>0)continue;
  const source=site(s,mission.source),origin=s.regions.find(region=>region.id===mission.origin),target=s.regions.find(region=>region.id===mission.destination);
  const access=origin&&target&&[origin,target].every(region=>nonMilitaryAccessStatus(s,mission.actor,region.id,region.owner,'civilian').allowed);
  const referral=mission.councilEvent&&councilIntroduction(s,mission.councilEvent,mission.actor,mission.year*12+mission.month);
  if(!source||source.theater!==mission.origin||source.controller!==source.id||source.siege||!access||
    (mission.councilEvent?!referral||!honorsIntroduction(s,source,mission.actor,referral):!contact(s,source,mission.actor))){
   mission.status='no_reply';
   if(mission.actor===s.player)note(s,'No usable introduction arrived; local authority or passage may have changed.','未收到可用引荐；地方权力或通行情况可能已变化。');
  }else{
   const candidates=(target.localEntities||[]).filter(entity=>eligible(entity.type,referral?.role)&&localDiscoveryLevel(s,mission.actor,entity.id)<3);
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

// Only the particular polity named by a successful introduction may receive
// one petition. The courier must be back before the original pledge lapses.
function dispatchRecord(s,entity,actor,eventId,sent){
 const trip=s.world?.neighborIntroductions?.find(t=>t.councilEvent===eventId&&t.actor===actor);
 if(!trip||trip.status!=='complete'||trip.found!==entity.id||trip.destination!==entity.theater||
    !(trip.resolvedYear*12+trip.resolvedMonth<=sent))return null;
 const proof=councilIntroduction(s,eventId,actor,trip.year*12+trip.month);
 if(!proof||proof.source!==trip.source||proof.origin!==trip.origin||sent+2>=proof.expires)return null;
 return proof;
}

export function introducedPassage(s,entity,actor,eventId,pending=null){
 if(!entity||!eventId||!['city_state','tribe','microstate'].includes(entity.type)||
    localDiscoveryLevel(s,actor,entity.id)<3)return false;
 const sent=pending?pending.sentYear*12+pending.sentMonth:month(s);
 const proof=dispatchRecord(s,entity,actor,eventId,sent);
 if(!proof)return false;
 const trip=s.world.neighborIntroductions.find(t=>t.councilEvent===eventId);
 if(!pending&&entity.lastOfferAt?.[actor]>=trip.resolvedYear*12+trip.resolvedMonth)return false;
 for(const id of [trip.origin,trip.destination]){
  const owner=pending?s.regions.find(r=>r.id===id)?.owner:reportedControl(s,actor,id)?.owner??null;
  if(!nonMilitaryAccessStatus(s,actor,id,owner,'diplomatic').allowed)return false;
 }
 if(!pending)return true;
 const source=site(s,proof.source);
 return !!source&&honorsIntroduction(s,source,actor,proof);
}

function validPetitions(s){
 for(const region of s.regions||[])for(const e of Array.isArray(region?.localEntities)?region.localEntities:[]){
  const p=e?.pending;
  if(p?.introduction===undefined)continue;
  const sent=p.sentYear*12+p.sentMonth;
  if(typeof p.introduction!=='string'||p.proposal!=='access'||p.localReplyTo!==undefined||p.escrow!==undefined||
     !Number.isInteger(p.sentYear)||!Number.isInteger(p.sentMonth)||p.sentMonth<1||p.sentMonth>12||
     p.actor!==s.player||!['city_state','tribe','microstate'].includes(e.type)||e.theater!==region.id||
     ![1,2].includes(p.remaining)||p.lastAdvancedAt!==sent+2-p.remaining||p.lastAdvancedAt!==month(s)||
     e.lastOfferAt?.[p.actor]!==sent||!dispatchRecord(s,e,p.actor,p.introduction,sent))return false;
 }
 return true;
}

export function validNeighborIntroductions(s){
 const missions=s.world?.neighborIntroductions;if(missions===undefined)return validPetitions(s);
 if(!Array.isArray(missions)||missions.length>100)return false;
 const regions=new Map(s.regions?.map(region=>[region.id,region])),pending=new Map(),used=new Set();
 for(const mission of missions){
  const launched=mission?.year*12+mission?.month,resolved=mission?.resolvedYear*12+mission?.resolvedMonth;
  if(!mission||typeof mission!=='object'||Array.isArray(mission)||!s.factions?.[mission.actor]||typeof mission.source!=='string'||!mission.source||mission.source.length>120||!regions.has(mission.origin)||!regions.has(mission.destination)||!landNeighbors(mission.origin).includes(mission.destination)||!['pending','complete','no_reply','no_finding'].includes(mission.status)||mission.months!==2||mission.cost!==5||!Number.isInteger(mission.remaining)||mission.remaining<0||mission.remaining>2||mission.status==='pending'&&mission.remaining<1||mission.status!=='pending'&&mission.remaining!==0||!Number.isInteger(mission.year)||!Number.isInteger(mission.month)||mission.month<1||mission.month>12||launched>month(s)||mission.status==='pending'&&(mission.resolvedYear!==undefined||mission.resolvedMonth!==undefined)||mission.status!=='pending'&&(!Number.isInteger(mission.resolvedYear)||!Number.isInteger(mission.resolvedMonth)||mission.resolvedMonth<1||mission.resolvedMonth>12||resolved<launched||resolved>month(s))||mission.status==='complete'&&!regions.get(mission.destination).localEntities?.some(entity=>entity.id===mission.found&&!['wilderness','nomadic'].includes(entity.type))||mission.status!=='complete'&&mission.found!==undefined)return false;
  if(mission.councilEvent!==undefined){
   const proof=councilIntroduction(s,mission.councilEvent,mission.actor,launched);
   if(!proof||proof.source!==mission.source||proof.origin!==mission.origin||launched+mission.months>=proof.expires||
      used.has(mission.councilEvent)||mission.status==='complete'&&resolved>=proof.expires||
      (mission.status==='pending'?mission.remaining!==launched+mission.months-month(s):resolved<launched+mission.months))return false;
   used.add(mission.councilEvent);
  }
  if(mission.status==='pending'){
   const rows=pending.get(mission.actor)||[];rows.push(mission);pending.set(mission.actor,rows);
   if(rows.length>2||rows.some(other=>other!==mission&&other.source===mission.source&&other.destination===mission.destination))return false;
  }
 }
 return validPetitions(s);
}
