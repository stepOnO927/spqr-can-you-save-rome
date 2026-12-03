import {localEntity} from './local-polities.js';
import {recordLocalDiscovery} from './local-discovery.js?v=world-main-merge-1';

const now=state=>state.year*12+state.month;
const sites=state=>state.regions.flatMap(region=>region.localEntities||[]).filter(entity=>entity.type==='wilderness'&&entity.proceduralWilderness);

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
