import {localEntity} from './local-polities.js';
import {recordLocalDiscovery} from './local-discovery.js?v=world-main-merge-1';
import {ROUTES} from './data.js?v=world-main-merge-1';

const now=state=>state.year*12+state.month;
const sites=state=>state.regions.flatMap(region=>region.localEntities||[]).filter(entity=>entity.type==='wilderness'&&entity.proceduralWilderness);

// A city can rent a frontier site from its actual theater sovereign.
// The charter grants limited passage; a field survey must establish whether
// a level-one camp is possible before construction begins.
// it never transfers the site's title or the surrounding theater.
export function wildernessCharterQuote(state,id,actor=state.player){
 const city=state.localCampaign?.id===actor&&localEntity(state,actor),entity=localEntity(state,id),w=entity?.wilderness;
 const region=state.regions.find(place=>place.id===entity?.theater),host=region?.owner,faction=state.factions?.[actor];
 if(!city||city.type!=='city_state'||city.controller!==actor||!w||!entity.proceduralWilderness||w.passability==='impassable'||!host||host===actor||!state.factions?.[host])return {ok:false,reason:'unavailable'};
 if(city.theater!==entity.theater&&!ROUTES.some(([a,b])=>a===city.theater&&b===entity.theater||b===city.theater&&a===entity.theater))return {ok:false,reason:'distance'};
 if(state.wars?.some(war=>war.includes(actor)&&war.includes(host)))return {ok:false,reason:'war'};
 if(w.charter?.host===host&&w.charter.until>now(state)&&w.charter.actor!==actor)return {ok:false,reason:'reserved'};
 if(w.charter?.host===host&&w.charter.actor===actor&&w.charter.until>now(state)+6)return {ok:false,reason:'active'};
 if(w.surveyedBy?.[actor]&&entity.maxFootholdLevel<1)return {ok:false,reason:'unavailable'};
 if(faction.treasury<6)return {ok:false,reason:'resources'};
 return {ok:true,host,treasury:6,months:24};
}

export function requestWildernessCharter(state,id,actor=state.player){
 const quote=wildernessCharterQuote(state,id,actor);if(!quote.ok)return quote;
 const city=localEntity(state,actor),entity=localEntity(state,id),host=quote.host;
 const trust=state.relations?.[[actor,host].sort().join(':')]??0;
 const needed=({travel:-25,easy:-20,normal:-15,hard:0,expert:10})[state.difficulty]??-15;
 const accepted=trust>=needed-(city.overlord===host?12:0);
 const fee=accepted?6:2;
 state.factions[actor].treasury-=fee;city.treasury=state.factions[actor].treasury;
 if(accepted){
  state.factions[host].treasury+=4;
  entity.wilderness.charter={actor,host,until:now(state)+24};
 }
 state.log?.unshift({year:state.year,month:state.month,
  en:accepted?`${city.name[0]} paid ${host} for a two-year frontier outpost charter at ${entity.name[0]}; local title remains with the host.`:`${host} refused ${city.name[0]}'s frontier outpost request at ${entity.name[0]}; the two-treasury courier fee was spent.`,
  zh:accepted?`${city.name[1]}向${host}支付费用，取得${entity.name[1]}为期两年的前沿据点许可；当地法理归属仍属东道主。`:`${host}拒绝${city.name[1]}在${entity.name[1]}建立前沿据点的请求；已支付2国库使者费用。`});
 return {ok:true,accepted,host,fee,until:accepted?entity.wilderness.charter.until:null};
}

export function wildernessSurveyQuote(state,id,actor=state.player){
 const entity=localEntity(state,id),w=entity?.wilderness,faction=state.factions?.[actor];
 if(!w||entity.type!=='wilderness'||!faction||w.passability==='impassable')return {ok:false,reason:'unavailable'};
 if(w.surveyedBy?.[actor])return {ok:false,reason:'already_surveyed'};
 if(w.surveyProject)return {ok:false,reason:'busy'};
 if(!state.armies.some(army=>army.owner===actor&&army.region===entity.theater&&army.men>=100&&!army.move))return {ok:false,reason:'field_party'};
 if(faction.treasury<4||faction.food<1)return {ok:false,reason:'resources'};
 return {ok:true,treasury:4,food:1,months:2};
}

export function startWildernessSurvey(state,id,actor=state.player){
 const quote=wildernessSurveyQuote(state,id,actor);if(!quote.ok)return quote;
 state.factions[actor].treasury-=quote.treasury;state.factions[actor].food-=quote.food;
 localEntity(state,id).wilderness.surveyProject={actor,remaining:quote.months,lastAdvanced:null};
 return quote;
}

// A capable nonplayer court explores a pocket only where it already holds the
// theater and can keep a field party supplied. It pays the player quote; the
// survey grants knowledge and temporary local access, never sovereignty.
export function chooseAiWildernessSurvey(state,actor){
 const faction=state.factions?.[actor];
 if(state.dlc||!['hard','expert'].includes(state.difficulty)||!faction||faction.treasury<45||faction.food<10)return null;
 if(sites(state).some(entity=>entity.wilderness.surveyProject?.actor===actor))return null;
 const candidates=[];
 for(const entity of sites(state)){
  const region=state.regions.find(place=>place.id===entity.theater);
  if(!region||region.owner!==actor||region.administrativeStatus!=='integrated'||entity.maxFootholdLevel<1||!wildernessSurveyQuote(state,entity.id,actor).ok)continue;
  const units=state.armies.filter(army=>army.owner===actor&&army.region===region.id&&army.men>=1000&&!army.move&&!army.siege);
  const load=state.armies.filter(army=>army.owner===actor&&army.region===region.id&&army.men>0).reduce((sum,army)=>sum+army.men,0);
  if(!units.length||load>Math.max(0,region.supply||0)*1000)continue;
  candidates.push({entity,force:units.reduce((largest,army)=>Math.max(largest,army.men),0)});
 }
 candidates.sort((a,b)=>b.force-a.force||a.entity.id.localeCompare(b.entity.id));
 return candidates[0]?.entity||null;
}

export function advanceWildernessSurveys(state){
 if(state.dlc)return [];
 const completed=[];
 for(const entity of sites(state)){
  const project=entity.wilderness.surveyProject;if(!project)continue;
  if(project.lastAdvanced?.year===state.year&&project.lastAdvanced?.month===state.month)continue;
  if(!state.armies.some(army=>army.owner===project.actor&&army.region===entity.theater&&army.men>=100&&!army.move))continue;
  project.lastAdvanced={year:state.year,month:state.month};
  if(--project.remaining>0)continue;
  entity.wilderness.surveyProject=null;
  entity.wilderness.surveyedBy[project.actor]={year:state.year,month:state.month};
  recordLocalDiscovery(state,project.actor,entity.id,4,'field_survey');
  if(state.regions.find(region=>region.id===entity.theater)?.owner===project.actor&&entity.maxFootholdLevel>0)entity.access[project.actor]=now(state)+18;
  completed.push({id:entity.id,actor:project.actor,theater:entity.theater});
 }
 return completed;
}
