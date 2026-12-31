import {ROUTES} from './data.js?v=world-main-merge-1';
import {nonMilitaryAccessStatus} from './border-access.js?v=world-main-merge-1';
import {reportedControl} from './control-intelligence.js?v=world-main-merge-1';
import {localDiscoveryLevel,recordLocalDiscovery} from './local-discovery.js?v=world-main-merge-1';

import {footholdConnected} from './foothold.js';
import {passClosed} from './march-geography.js';
import {requestNeighborIntroduction} from './neighbor-introductions.js';
import {diplomaticFunds} from './diplomatic-budget.js';

const connected=(a,b)=>ROUTES.some(([from,to,kind])=>kind!=='sea'&&((from===a&&to===b)||(from===b&&to===a)));
const sourceSite=(s,id)=>s.regions.flatMap(region=>region.localEntities||[]).find(site=>site.id===id);
const log=(s,en,zh)=>{s.log.unshift({year:s.year,month:s.month,en,zh});s.log=s.log.slice(0,80)};
export const localGuideMonths=target=>['hills','desert'].includes(target?.terrain)?3:2;
const discoveryLimit=site=>site.type==='village'?2:1;

const settled=['roman_town','provincial_town','city_state','village','tribe','microstate'];
const controlled=(site,origin,actor)=>origin?.owner===actor&&site.controller===actor&&settled.includes(site.type);
export function localGuideSource(s,site,actor=s.player){
 if(!site||localDiscoveryLevel(s,actor,site.id)<3)return null;
 const origin=s.regions.find(r=>r.id===site.theater);
 if(controlled(site,origin,actor))return 'home';
 if(origin&&origin.owner!==actor&&site.foothold?.owner===actor&&site.foothold.level>=1&&
    (settled.includes(site.type)||site.type==='strongman'))return 'post';
 return null;
}
function postReady(s,site,destination,actor,arrival=false){
 if(localGuideSource(s,site,actor)!=='post'||site.siege||!footholdConnected(s,site.id,actor))return 'route_cut';
 if(!s.armies.some(a=>a.owner===actor&&a.region===site.theater&&a.men>=1000&&!a.move&&!a.siege&&!a.battle))return 'guard';
 const owner=arrival?s.regions.find(r=>r.id===site.theater).owner:reportedControl(s,actor,site.theater)?.owner??null;
 if(!nonMilitaryAccessStatus(s,actor,site.theater,owner,'civilian').allowed)return 'access';
 if(passClosed(s.month,site.theater,destination))return 'snow';
 return null;
}

export function quoteLocalGuide(s,sourceId,destination,actor=s.player){
 const site=sourceSite(s,sourceId),origin=s.regions.find(region=>region.id===site?.theater),target=s.regions.find(region=>region.id===destination);
 const mode=localGuideSource(s,site,actor);
 if(!s.factions?.[actor]||!mode||!target)return {ok:false,reason:'source'};
 if(origin.id===destination||!connected(origin.id,destination))return {ok:false,reason:'route'};
 if(mode==='post'){
  const reason=postReady(s,site,destination,actor);
  if(reason)return {ok:false,reason};
  if(!(site.foothold.stockFood>=1))return {ok:false,reason:'rations'};
 }
 const access=nonMilitaryAccessStatus(s,actor,destination,reportedControl(s,actor,destination)?.owner??null,'civilian');
 if(!access.allowed)return {ok:false,reason:'access'};
 const pending=(s.world?.localGuideMissions||[]).filter(mission=>mission.actor===actor&&mission.status==='pending');
 if(pending.some(mission=>mission.source===sourceId&&mission.destination===destination))return {ok:false,reason:'pending'};
 if(pending.length>=2)return {ok:false,reason:'capacity'};
 const months=localGuideMonths(target),cost=months===3?5:4;
 if(s.factions[actor].treasury<cost)return {ok:false,reason:'treasury',cost,months};
 return {ok:true,origin:origin.id,destination,cost,months,...(mode==='post'?{postFood:1}:{}),uncertain:access.basis==='unconfirmed'};
}

export function requestLocalGuide(s,sourceId,destination,actor=s.player){
 const quote=quoteLocalGuide(s,sourceId,destination,actor);if(!quote.ok)return quote;
 if(quote.postFood)sourceSite(s,sourceId).foothold.stockFood-=quote.postFood;
 s.factions[actor].treasury-=quote.cost;s.world.localGuideMissions||=[];
 s.world.localGuideMissions.unshift({actor,source:sourceId,origin:quote.origin,destination,status:'pending',remaining:quote.months,months:quote.months,cost:quote.cost,...(quote.postFood?{postFood:quote.postFood}:{}),year:s.year,month:s.month});
 s.world.localGuideMissions=s.world.localGuideMissions.slice(0,100);
 if(actor===s.player)log(s,'A local guide has been hired for a neighboring land theater.','已雇用地方向导前往相邻陆路战区。');
 return quote;
}

export function advanceLocalGuides(s){
 for(const mission of s.world?.localGuideMissions||[]){
  if(mission.status!=='pending')continue;
  const site=sourceSite(s,mission.source),origin=s.regions.find(region=>region.id===mission.origin),target=s.regions.find(region=>region.id===mission.destination);
  const post=mission.postFood===1;
  if(post&&(site?.theater!==mission.origin||postReady(s,site,mission.destination,mission.actor,true)))mission.interrupted=true;
  if(--mission.remaining>0)continue;
  const access=target&&nonMilitaryAccessStatus(s,mission.actor,mission.destination,target.owner,'civilian');
  if(!site||site.theater!==mission.origin||!access?.allowed||(post?mission.interrupted:!controlled(site,origin,mission.actor))){
   mission.status='no_reply';
   if(mission.actor===s.player)log(s,'The local guide returned without a usable report; control, guard or passage changed.','地方向导未带回可用报告，控制、驻军或通行情况已变化。');
  }else{
   const candidates=(target.localEntities||[]).filter(entity=>(!post||settled.includes(entity.type)||entity.type==='strongman')&&localDiscoveryLevel(s,mission.actor,entity.id)<discoveryLimit(entity));
   if(candidates.length){
    s.world.intelSeed=(Math.imul(s.world.intelSeed,1664525)+1013904223)>>>0;
    const entity=candidates[Math.floor(s.world.intelSeed/4294967296*candidates.length)];
    recordLocalDiscovery(s,mission.actor,entity.id,discoveryLimit(entity),'local_guide');
    mission.status='complete';mission.found=entity.id;
    if(mission.actor===s.player)log(s,'The local guide returned with one limited local lead.','地方向导带回一条有限的地方线索。');
   }else{
    mission.status='no_finding';
    if(mission.actor===s.player)log(s,'The local guide returned without a new local lead.','地方向导归来，但没有新的地方线索。');
   }
  }
  mission.resolvedYear=s.year;mission.resolvedMonth=s.month;
 }
}

// Search by the road graph and the court's own correspondence. Never inspect
// the destination's hidden roster to decide whether to spend on a guide.
export function considerPostGuides(s,actor){
 if(!['hard','expert'].includes(s.difficulty)||!s.factions[actor]||s.factions[actor].food<10||s.factions[actor].treasury<20)return;
 const funds=diplomaticFunds(s,actor);
 const assigned=s.armies.find(a=>a.owner===actor&&a.expedition?.surveyPost&&a.expedition.status==='completed'&&
  a.region===a.expedition.destination&&!a.move&&a.men>=1000)?.expedition;
 const dedicated=(id,to)=>assigned?.localObjectiveId===id&&assigned.surveyPost===to&&
  !s.wars.some(w=>w.includes(actor))&&sourceSite(s,id)?.access?.[actor]>s.year*12+s.month+5;
 if(funds<45&&!assigned)return;
 const guides=(s.world.localGuideMissions||[]).filter(m=>m.actor===actor&&m.postFood===1);
 const letters=(s.world.neighborIntroductions||[]).filter(m=>m.actor===actor);
 if(guides.some(m=>m.status==='pending')||letters.some(m=>m.status==='pending'))return;
 const recent=m=>(s.year-m.year)*12+s.month-m.month<12;
 for(const m of guides){
  if(m.status!=='complete'||!recent(m)||localDiscoveryLevel(s,actor,m.found)>=3||
     letters.some(l=>l.source===m.source&&l.destination===m.destination&&recent(l)))continue;
  const site=sourceSite(s,m.source);
  if(funds<45&&(!dedicated(m.source,m.destination)||funds<20))continue;
  if(!postReady(s,site,m.destination,actor)&&requestNeighborIntroduction(s,m.source,m.destination,actor).ok)return 'introduction';
 }
 if(s.difficulty==='hard'&&s.month%3!==0)return;
 for(const r of s.regions){
  if(r.owner===actor)continue;
  for(const site of r.localEntities||[]){
   if(site.foothold?.owner!==actor||localGuideSource(s,site,actor)!=='post')continue;
   const units=s.armies.filter(a=>a.owner===actor&&a.men>0);
   if(units.some(a=>a.move?.to===r.id||a.expedition?.forwardPost&&a.expedition.nodes.includes(r.id)||['active','paused'].includes(a.expedition?.status)&&a.expedition.nodes?.includes(r.id)))continue;
   const survey=assigned?.localObjectiveId===site.id?assigned.surveyPost:null;
   // A committed survey already has a field budget. Keep ten for withdrawal,
   // five for another convoy and five for each of the two messages.
   if(survey&&(!dedicated(site.id,survey)||site.access[actor]<=s.year*12+s.month+8))continue;
   if(funds<(survey?25:45))continue;
   const consumption=units.filter(a=>a.region===r.id).reduce((n,a)=>n+Math.ceil(a.men/5000),0);
   if(site.foothold.stockFood<1+3*consumption)continue;
   for(const [a,b,kind] of ROUTES){
    const dest=a===r.id?b:b===r.id?a:null;
    if(!dest||kind==='sea'||survey&&dest!==survey||!s.regions.some(t=>t.id===dest&&t.owner!==actor)||
       s.regions.some(t=>t.owner===actor&&connected(t.id,dest))||
       guides.some(m=>m.destination===dest&&recent(m))||letters.some(m=>m.destination===dest&&recent(m)))continue;
    if(requestLocalGuide(s,site.id,dest,actor).ok)return 'guide';
   }
  }
 }
}

export function validLocalGuideMissions(s){
 const missions=s.world?.localGuideMissions;if(missions===undefined)return true;
 if(!Array.isArray(missions)||missions.length>100)return false;
 const regions=new Map(s.regions?.map(region=>[region.id,region]));
 for(const mission of missions){
  const target=regions.get(mission?.destination),months=localGuideMonths(target),cost=months===3?5:4;
  if(mission?.postFood!==undefined){
   if(mission.postFood!==1||!regions.get(mission.origin)?.localEntities?.some(e=>e.id===mission.source)||
      (mission.interrupted!==undefined&&(mission.interrupted!==true||!['pending','no_reply'].includes(mission.status))))return false;
  }else if(mission?.interrupted!==undefined)return false;
  const launched=mission?.year*12+mission?.month,resolved=mission?.resolvedYear*12+mission?.resolvedMonth,current=s.year*12+s.month;
  if(mission?.postFood===1&&(mission.status==='pending'?current-launched!==months-mission.remaining:resolved-launched!==months))return false;
  if(!mission||typeof mission!=='object'||Array.isArray(mission)||!s.factions?.[mission.actor]||typeof mission.source!=='string'||!mission.source||mission.source.length>120||!regions.has(mission.origin)||!target||!connected(mission.origin,mission.destination)||!['pending','complete','no_reply','no_finding'].includes(mission.status)||mission.months!==months||mission.cost!==cost||!Number.isInteger(mission.remaining)||mission.remaining<0||mission.remaining>months||mission.status==='pending'&&mission.remaining<1||mission.status!=='pending'&&mission.remaining!==0||!Number.isInteger(mission.year)||!Number.isInteger(mission.month)||mission.month<1||mission.month>12||launched>current||mission.status==='pending'&&(mission.resolvedYear!==undefined||mission.resolvedMonth!==undefined)||mission.status!=='pending'&&(!Number.isInteger(mission.resolvedYear)||!Number.isInteger(mission.resolvedMonth)||mission.resolvedMonth<1||mission.resolvedMonth>12||resolved<launched||resolved>current)||mission.found!==undefined&&(typeof mission.found!=='string'||mission.found.length>120)||mission.status==='complete'&&!target.localEntities?.some(site=>site.id===mission.found)||mission.status!=='complete'&&mission.found)return false;
 }
 return true;
}
