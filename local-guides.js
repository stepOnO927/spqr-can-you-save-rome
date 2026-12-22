import {ROUTES} from './data.js?v=world-main-merge-1';
import {nonMilitaryAccessStatus} from './border-access.js?v=world-main-merge-1';
import {reportedControl} from './control-intelligence.js?v=world-main-merge-1';
import {localDiscoveryLevel,recordLocalDiscovery} from './local-discovery.js?v=world-main-merge-1';

const connected=(a,b)=>ROUTES.some(([from,to,kind])=>kind!=='sea'&&((from===a&&to===b)||(from===b&&to===a)));
const sourceSite=(s,id)=>s.regions.flatMap(region=>region.localEntities||[]).find(site=>site.id===id);
const log=(s,en,zh)=>{s.log.unshift({year:s.year,month:s.month,en,zh});s.log=s.log.slice(0,80)};
const discoveryLimit=site=>site.type==='village'?2:1;

export function quoteLocalGuide(s,sourceId,destination,actor=s.player){
 const site=sourceSite(s,sourceId),origin=s.regions.find(region=>region.id===site?.theater),target=s.regions.find(region=>region.id===destination);
 if(!s.factions?.[actor]||!site||!origin||!target||!['roman_town','city_state','village','tribe','microstate'].includes(site.type)||origin.owner!==actor||site.controller!==actor||localDiscoveryLevel(s,actor,sourceId)<3)return {ok:false,reason:'source'};
 if(origin.id===destination||!connected(origin.id,destination))return {ok:false,reason:'route'};
 const access=nonMilitaryAccessStatus(s,actor,destination,reportedControl(s,actor,destination)?.owner??null,'civilian');
 if(!access.allowed)return {ok:false,reason:'access'};
 const pending=(s.world?.localGuideMissions||[]).filter(mission=>mission.actor===actor&&mission.status==='pending');
 if(pending.some(mission=>mission.source===sourceId&&mission.destination===destination))return {ok:false,reason:'pending'};
 if(pending.length>=2)return {ok:false,reason:'capacity'};
 const difficult=['hills','desert'].includes(target.terrain),cost=difficult?5:4,months=difficult?3:2;
 if(s.factions[actor].treasury<cost)return {ok:false,reason:'treasury',cost,months};
 return {ok:true,origin:origin.id,destination,cost,months,uncertain:access.basis==='unconfirmed'};
}

export function requestLocalGuide(s,sourceId,destination,actor=s.player){
 const quote=quoteLocalGuide(s,sourceId,destination,actor);if(!quote.ok)return quote;
 s.factions[actor].treasury-=quote.cost;s.world.localGuideMissions||=[];
 s.world.localGuideMissions.unshift({actor,source:sourceId,origin:quote.origin,destination,status:'pending',remaining:quote.months,months:quote.months,cost:quote.cost,year:s.year,month:s.month});
 s.world.localGuideMissions=s.world.localGuideMissions.slice(0,100);
 if(actor===s.player)log(s,'A local guide has been hired for a neighboring land theater.','已雇用地方向导前往相邻陆路战区。');
 return quote;
}

export function advanceLocalGuides(s){
 for(const mission of s.world?.localGuideMissions||[]){
  if(mission.status!=='pending')continue;
  if(--mission.remaining>0)continue;
  const site=sourceSite(s,mission.source),origin=s.regions.find(region=>region.id===mission.origin),target=s.regions.find(region=>region.id===mission.destination);
  const access=target&&nonMilitaryAccessStatus(s,mission.actor,mission.destination,target.owner,'civilian');
  if(!site||site.controller!==mission.actor||origin?.owner!==mission.actor||!access?.allowed){
   mission.status='no_reply';
   if(mission.actor===s.player)log(s,'The local guide returned without a usable report; control or access changed.','地方向导未带回可用报告；控制或通行情况已变化。');
  }else{
   const candidates=(target.localEntities||[]).filter(entity=>localDiscoveryLevel(s,mission.actor,entity.id)<discoveryLimit(entity));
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

export function validLocalGuideMissions(s){
 const missions=s.world?.localGuideMissions;if(missions===undefined)return true;
 if(!Array.isArray(missions)||missions.length>100)return false;
 const regions=new Map(s.regions?.map(region=>[region.id,region]));
 for(const mission of missions){
  const target=regions.get(mission?.destination),difficult=['hills','desert'].includes(target?.terrain),months=difficult?3:2,cost=difficult?5:4;
  const launched=mission?.year*12+mission?.month,resolved=mission?.resolvedYear*12+mission?.resolvedMonth,current=s.year*12+s.month;
  if(!mission||typeof mission!=='object'||Array.isArray(mission)||!s.factions?.[mission.actor]||typeof mission.source!=='string'||!mission.source||mission.source.length>120||!regions.has(mission.origin)||!target||!connected(mission.origin,mission.destination)||!['pending','complete','no_reply','no_finding'].includes(mission.status)||mission.months!==months||mission.cost!==cost||!Number.isInteger(mission.remaining)||mission.remaining<0||mission.remaining>months||mission.status==='pending'&&mission.remaining<1||mission.status!=='pending'&&mission.remaining!==0||!Number.isInteger(mission.year)||!Number.isInteger(mission.month)||mission.month<1||mission.month>12||launched>current||mission.status==='pending'&&(mission.resolvedYear!==undefined||mission.resolvedMonth!==undefined)||mission.status!=='pending'&&(!Number.isInteger(mission.resolvedYear)||!Number.isInteger(mission.resolvedMonth)||mission.resolvedMonth<1||mission.resolvedMonth>12||resolved<launched||resolved>current)||mission.found!==undefined&&(typeof mission.found!=='string'||mission.found.length>120)||mission.status==='complete'&&!target.localEntities?.some(site=>site.id===mission.found)||mission.status!=='complete'&&mission.found)return false;
 }
 return true;
}
