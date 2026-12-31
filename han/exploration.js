// Civilian frontier journeys bring back dated reports. They confer no army
// passage right, do not change a region's real owner, and never read a foreign
// court's private economy into the player's report.
import {neighbours,routeBetween} from './military.js';
import {civilianAccess,atWar,relation} from './frontier.js';
import {regionExplorationKnowledge,regionPoliticalKnowledge} from './region-knowledge.js';
import {monthIndex} from './util.js';

export const ENVOY_STAGES=['unknown','geographic','contacted','identified','surveyed','well_documented'];
const validTable=value=>value&&typeof value==='object'&&!Array.isArray(value)?value:{};
export function ensureExploration(s){
 s.discovery=validTable(s.discovery);
 s.discovery.geography=validTable(s.discovery.geography);
 s.discovery.political=validTable(s.discovery.political);
 s.discovery.missions=Array.isArray(s.discovery.missions)?s.discovery.missions.filter(m=>m&&s.factions?.[m.viewer]&&s.regions?.some(r=>r.id===m.from)&&s.regions?.some(r=>r.id===m.to)&&routeBetween(m.from,m.to)&&Number.isInteger(m.remaining)&&m.remaining>0&&m.remaining<=12&&Number.isInteger(m.stage)&&m.stage>=1&&m.stage<ENVOY_STAGES.length&&Number.isInteger(m.sent)&&m.sent<=monthIndex(s)&&Number.isInteger(m.cost)&&m.cost>=0):[];
 return s.discovery;
}
const reportTable=(s,key,viewer)=>{const table=ensureExploration(s)[key];return table[viewer]=validTable(table[viewer])};
const validRoute=(s,viewer,from,to)=>{
 const origin=s.regions.find(r=>r.id===from);
 return !!origin&&!!routeBetween(from,to)&&(!origin.owner||origin.owner===viewer||civilianAccess(s,viewer,origin.owner));
};

// Only the player's own or reported, lawfully reachable neighbor can serve as
// a starting point. The order itself rechecks real access without exposing a
// hidden change of controller through the button's enabled state.
export function frontierEnvoyOrigin(s,to,viewer=s.player){
 if(!viewer||!s.regions.some(r=>r.id===to))return null;
 const candidates=neighbours(to).map(id=>s.regions.find(r=>r.id===id)).filter(Boolean);
 const reachable=candidates.filter(region=>{
  const report=regionPoliticalKnowledge(s,region,viewer);
  return report.known&&(report.owner===viewer||report.owner&&civilianAccess(s,viewer,report.owner));
 });
 return reachable.sort((a,b)=>Number(b.owner===viewer)-Number(a.owner===viewer)||a.id.localeCompare(b.id))[0]||null;
}

export function frontierEnvoyQuote(s,to,viewer=s.player){
 if(!viewer||s.finalized||!s.factions?.[viewer])return {ok:false,reason:'unavailable'};
 const target=s.regions.find(r=>r.id===to),origin=frontierEnvoyOrigin(s,to,viewer);
 if(!target||!origin)return {ok:false,reason:'no_route'};
 if(ensureExploration(s).missions.some(m=>m.viewer===viewer&&m.to===to))return {ok:false,reason:'already_sent'};
 const level=regionExplorationKnowledge(s,target,viewer).level;
 if(level==='well_documented')return {ok:false,reason:'documented'};
 const stage=Math.max(1,ENVOY_STAGES.indexOf(level)+1);
 const cost=8+stage*4,months=Math.max(2,(routeBetween(origin.id,to)?.months||1)+1);
 if(s.factions[viewer].treasury<cost)return {ok:false,reason:'treasury',cost,months,from:origin.id};
 return {ok:true,cost,months,from:origin.id,to,stage:ENVOY_STAGES[stage]};
}

export function sendFrontierEnvoy(s,to,{viewer=s.player}={}){
 const quote=frontierEnvoyQuote(s,to,viewer);
 if(!quote.ok)return quote;
 if(!validRoute(s,viewer,quote.from,to))return {ok:false,reason:'route_unavailable'};
 s.factions[viewer].treasury-=quote.cost;
 ensureExploration(s).missions.push({viewer,from:quote.from,to,remaining:quote.months,sent:monthIndex(s),cost:quote.cost,stage:ENVOY_STAGES.indexOf(quote.stage)});
 return quote;
}

const rulerSnapshot=(s,owner)=>{const ruler=s.rulers?.[owner];return ruler?{personId:ruler.personId,name:[...ruler.name],title:[...ruler.title],record:ruler.record,portraitSeed:ruler.portraitSeed}:null};
const populationBand=pop=>pop>=60?'large':pop>=20?'medium':'small';
const defenseBand=fort=>fort>=4?'strong':fort>=2?'moderate':'light';

export function advanceExploration(s){
 const state=ensureExploration(s),waiting=[];
 for(const mission of state.missions){
  if(!s.factions?.[mission.viewer]||!s.regions.some(r=>r.id===mission.to)||!validRoute(s,mission.viewer,mission.from,mission.to))continue;
  mission.remaining--;
  if(mission.remaining>0){waiting.push(mission);continue}
  const target=s.regions.find(r=>r.id===mission.to),viewer=mission.viewer,now=monthIndex(s);
  const geography=reportTable(s,'geography',viewer),political=reportTable(s,'political',viewer);
  const oldGeo=geography[target.id]?.level||0;
  geography[target.id]={level:Math.max(1,oldGeo),month:now,source:'envoy'};
  // A hostile or unwelcoming court may let a traveler see the route without
  // allowing a political interview. This never grants passage to an army.
  if(mission.stage<2||!target.owner||atWar(s,viewer,target.owner)||relation(s,viewer,target.owner)<-30)continue;
  const oldLevel=political[target.id]?.level||0;
  const level=Math.max(oldLevel,mission.stage>=5?3:mission.stage>=3?2:1);
  if(mission.stage>=4)geography[target.id].level=2;
  political[target.id]={level,month:now,source:'envoy',owner:level>=2?target.owner:null,
   leader:level>=2&&target.id===target.owner?rulerSnapshot(s,target.owner):null,
   ...(mission.stage>=4?{kind:target.kind,terrain:target.terrain}:{}),
   ...(mission.stage>=5?{populationBand:populationBand(target.pop),defenseBand:defenseBand(target.fort)}:{})};
 }
 state.missions=waiting;
}
