import {FACTIONS,ROUTES} from './data.js?v=world-main-merge-1';
import {nonMilitaryAccessStatus} from './border-access.js?v=world-main-merge-1';
import {localDiscoveryLevel,recordLocalDiscovery} from './local-discovery.js?v=world-main-merge-1';
import {autonomousCourtCanPlan} from './local-polities.js';
import {observeLocalCourtControl} from './control-intelligence.js?v=world-main-merge-1';

const now=s=>s.year*12+s.month;
const court=(s,id)=>s.regions.flatMap(region=>region.localEntities||[]).find(site=>site.id===id);
const neighbors=id=>[...new Set(ROUTES.filter(([a,b,kind])=>kind!=='sea'&&(a===id||b===id)).map(([a,b])=>a===id?b:a))].sort();
const costFor=region=>['hills','desert'].includes(region.terrain)?4:3;
const monthsFor=region=>['hills','desert'].includes(region.terrain)?3:2;
const leadLevel=site=>site.type==='wilderness'?1:site.type==='village'?2:3;
const autonomous=(s,site)=>autonomousCourtCanPlan(site)&&site.id!==s.player&&site.id!==s.localCampaign?.id&&site.controller===site.id&&!site.siege&&!site.pending;

export function quoteAutonomousLocalScout(s,id,destination){
 const site=court(s,id),target=s.regions.find(region=>region.id===destination);
 if(!site||!autonomous(s,site)||site.strategy<3)return {ok:false,reason:'court'};
 if(!target||!neighbors(site.theater).includes(destination))return {ok:false,reason:'route'};
 if(!nonMilitaryAccessStatus(s,id,destination,target.owner,'civilian').allowed)return {ok:false,reason:'access'};
 if(site.npcScout)return {ok:false,reason:'pending'};
 if(now(s)-(site.lastNpcScoutAt??-Infinity)<12)return {ok:false,reason:'cooldown'};
 const cost=costFor(target),months=monthsFor(target);
 if(site.treasury<cost+4)return {ok:false,reason:'treasury',cost,months};
 return {ok:true,cost,months};
}

export function sendAutonomousLocalScout(s,id,destination){
 const quote=quoteAutonomousLocalScout(s,id,destination);
 if(!quote.ok)return quote;
 const site=court(s,id);
 site.treasury-=quote.cost;
 site.lastNpcScoutAt=now(s);
 site.npcScout={destination,remaining:quote.months,months:quote.months,cost:quote.cost,lastAdvancedAt:now(s)};
 // A court knows its own seat; this does not grant its knowledge to the player.
 recordLocalDiscovery(s,id,id,5,'own_court');
 return quote;
}

export function advanceAutonomousLocalScouts(s){
 for(const site of s.regions.flatMap(region=>region.localEntities||[])){
  const mission=site.npcScout;
  if(mission&&mission.lastAdvancedAt<now(s)){
   mission.lastAdvancedAt=now(s);
   if(--mission.remaining===0){
    const target=s.regions.find(region=>region.id===mission.destination);
    // A diplomatic offer in flight does not erase an already dispatched scout.
    const arrived=autonomousCourtCanPlan(site)&&site.controller===site.id&&!site.siege&&target&&nonMilitaryAccessStatus(s,site.id,target.id,target.owner,'civilian').allowed;
    let status=arrived?'no_finding':'no_reply',found=null;
    if(arrived){
     observeLocalCourtControl(s,site,target.id,'local_court_scout');
     const candidates=(target.localEntities||[]).filter(other=>other.id!==site.id&&other.type!=='nomadic'&&localDiscoveryLevel(s,site.id,other.id)<leadLevel(other));
     if(candidates.length){
      let hash=2166136261;
      for(const char of `${site.id}:${site.lastNpcScoutAt}:${target.id}`)hash=Math.imul(hash^char.charCodeAt(0),16777619)>>>0;
      const chosen=candidates[hash%candidates.length];
      if(recordLocalDiscovery(s,site.id,chosen.id,leadLevel(chosen),'local_court_scout')){status='complete';found=chosen.id}
     }
    }
    site.lastNpcScoutOutcome={destination:mission.destination,status,year:s.year,month:s.month,...(found?{found}:{})};
    site.npcScout=null;
   }
  }
  if(!autonomous(s,site)||site.npcScout||site.strategy<3||site.treasury<8)continue;
  // Court and calendar decide the patrol, without inspecting hidden target sites.
  let hash=2166136261;for(const char of site.id)hash=Math.imul(hash^char.charCodeAt(0),16777619)>>>0;
  if(s.month!==hash%12+1)continue;
  const options=neighbors(site.theater);
  if(!options.length)continue;
  const first=(s.year+hash)%options.length;
  for(let i=0;i<options.length;i++)if(sendAutonomousLocalScout(s,site.id,options[(first+i)%options.length]).ok)break;
 }
}

export function validAutonomousLocalScouts(s){
 const current=now(s);
 const sites=s.regions?.flatMap(region=>region.localEntities||[])||[],byId=new Map(sites.map(site=>[site.id,site]));
 for(const [viewer,records] of Object.entries(s.localDiscovery||{})){
  // A dissolved catalog faction may retain its old intelligence in a save.
  if(s.factions?.[viewer]||Object.hasOwn(FACTIONS,viewer))continue;
  if(!byId.has(viewer)||!autonomousCourtCanPlan(byId.get(viewer))||!records||typeof records!=='object'||Array.isArray(records))return false;
  for(const [id,row] of Object.entries(records)){
   const date=row?.year*12+row?.month;
   if(!byId.has(id)||!Number.isInteger(row?.level)||row.level<1||row.level>5||!Number.isInteger(row.year)||!Number.isInteger(row.month)||row.month<1||row.month>12||date>current||typeof row.source!=='string'||!row.source)return false;
  }
 }
 for(const site of sites){
  const mission=site?.npcScout,outcome=site?.lastNpcScoutOutcome;
  if(mission==null&&outcome==null&&site?.lastNpcScoutAt===undefined)continue;
  if(!autonomousCourtCanPlan(site)||!Number.isInteger(site.lastNpcScoutAt)||site.lastNpcScoutAt>current)return false;
  if(mission!=null){
   const target=s.regions.find(region=>region.id===mission.destination);
   if(!target||!neighbors(site.theater).includes(target.id)||mission.cost!==costFor(target)||mission.months!==monthsFor(target)||!Number.isInteger(mission.remaining)||mission.remaining<1||mission.remaining>mission.months||!Number.isInteger(mission.lastAdvancedAt)||mission.lastAdvancedAt<site.lastNpcScoutAt||mission.lastAdvancedAt>current||mission.lastAdvancedAt-site.lastNpcScoutAt>=mission.months)return false;
  }
  if(outcome!=null){
   const resolved=outcome.year*12+outcome.month,target=s.regions.find(region=>region.id===outcome.destination);
   if(!target||!neighbors(site.theater).includes(target.id)||!['complete','no_reply','no_finding'].includes(outcome.status)||!Number.isInteger(outcome.year)||!Number.isInteger(outcome.month)||outcome.month<1||outcome.month>12||resolved>current||outcome.found!==undefined&&(outcome.status!=='complete'||!target.localEntities?.some(other=>other.id===outcome.found))||outcome.status==='complete'&&!outcome.found)return false;
  }
 }
 return true;
}
