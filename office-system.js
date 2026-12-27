import {initializeWorld,CHARACTER_CATALOG,ageRange} from './characters.js?v=world-main-merge-1';
import {recordLifeEvent,isKnownAdult} from './dynasties.js?v=world-main-merge-1';
import {rememberPersonalEvent} from './political-memory.js?v=world-main-merge-1';

// These are simulated administrative assignments, not historical magistracies.
export const OFFICE_TYPES=['finance','supply','administration'];
const officeZh={finance:'财务',supply:'粮秣',administration:'行政'};
const administrated=faction=>['caesar','senate','han'].includes(faction);
export function initializeOffices(s){initializeWorld(s);s.world.offices||={};s.world.localGovernors||={};s.world.localAdministrators||={};for(const faction of ['caesar','senate',...(s.factions.han?['han']:[])])s.world.offices[faction]||={};return s.world.offices}
export function officeOf(s,faction,id){const national=Object.entries(initializeOffices(s)[faction]||{}).find(([,person])=>person===id)?.[0];if(national)return national;const local=Object.entries(s.world.localGovernors).find(([,post])=>post.faction===faction&&post.person===id);if(local)return 'theater:'+local[0];const settlement=Object.entries(s.world.localAdministrators).find(([,post])=>post.faction===faction&&post.person===id);return settlement?'settlement:'+settlement[0]:null}
export function canHoldOffice(s,faction,id){
 initializeOffices(s);const c=s.world.characters[id],catalog=s.world.dynasties?.catalog?.[id]||CHARACTER_CATALOG[id],age=catalog?.fictional?(Number.isInteger(c?.birthYear)?s.year-c.birthYear:null):ageRange(id,s.year)?.[0];
 return !!(Number.isFinite(age)&&age>=25&&administrated(faction)&&catalog&&s.regions.some(r=>r.owner===faction)&&c?.faction===faction&&c.alive&&!c.missing&&!c.travel&&c.loyalty>=40&&!['seriously_ill','dying','deceased'].includes(c.health)&&!(s.world.leadership[faction]||[]).includes(id)&&!s.armies.some(a=>a.characterId===id));
}
export function officeCandidates(s,faction,office){
 initializeOffices(s);if(!OFFICE_TYPES.includes(office))return [];
 return Object.keys(s.world.characters).filter(id=>canHoldOffice(s,faction,id)&&(!officeOf(s,faction,id)||officeOf(s,faction,id)===office));
}
function record(s,en,zh){s.log.unshift({year:s.year,month:s.month,en,zh});s.log=s.log.slice(0,80)}
export function appointOffice(s,office,id,actor=s.player){
 const offices=initializeOffices(s);if(!administrated(actor)||!OFFICE_TYPES.includes(office)||!s.regions.some(r=>r.owner===actor)||!officeCandidates(s,actor,office).includes(id))return {ok:false,reason:'unavailable'};
 if(offices[actor][office]===id)return {ok:false,reason:'already'};
 const decision=s.world.cursus?.applicationDecisions?.[actor+':'+id];
 if(decision?.status==='rejected'&&decision.year===s.year)return {ok:false,reason:'rejected'};
 if(decision?.status==='postponed'&&s.year*12+s.month<decision.until)return {ok:false,reason:'postponed'};
 if(s.factions[actor].treasury<5)return {ok:false,reason:'treasury'};
 const previous=offices[actor][office];if(previous&&previous!==id)rememberPersonalEvent(s,previous,actor,'dismissal',-8);
 s.factions[actor].treasury-=5;offices[actor][office]=id;rememberPersonalEvent(s,id,actor,'appointment',4);
 recordLifeEvent(s,id,`Appointed to the simulated ${office} assignment.`,`获任模拟的${officeZh[office]}职务。`);
 if(actor===s.player)record(s,`${CHARACTER_CATALOG[id].name[0]} received a simulated administrative assignment.`,`${CHARACTER_CATALOG[id].name[1]}获得游戏中的行政任命。`);
 return {ok:true,cost:5};
}
export function dismissOffice(s,office){
 const offices=initializeOffices(s),faction=s.player,id=offices[faction]?.[office];if(!OFFICE_TYPES.includes(office)||!id)return {ok:false,reason:'unavailable'};
 delete offices[faction][office];rememberPersonalEvent(s,id,faction,'dismissal',-8);recordLifeEvent(s,id,`Left the simulated ${office} assignment.`,`卸下模拟的${officeZh[office]}职务。`);record(s,`${CHARACTER_CATALOG[id]?.name[0]||'An official'} left an administrative assignment.`,`${CHARACTER_CATALOG[id]?.name[1]||'一名官员'}卸下行政职务。`);return {ok:true};
}
// A theater assignment is a game abstraction and does not assert a historical governorship.
export function localGovernor(s,theater){
 initializeOffices(s);const post=s.world.localGovernors[theater],r=s.regions.find(x=>x.id===theater),c=s.world.characters[post?.person];
 return post&&r?.owner===post.faction&&c?.location===theater&&canHoldOffice(s,post.faction,post.person)?post.person:null;
}
export function governorCandidates(s,theater,actor=s.player){
 initializeOffices(s);if(!administrated(actor)||!s.regions.some(r=>r.id===theater&&r.owner===actor))return [];
 return Object.keys(s.world.characters).filter(id=>s.world.characters[id].location===theater&&canHoldOffice(s,actor,id)&&(!officeOf(s,actor,id)||officeOf(s,actor,id)==='theater:'+theater));
}
function appointGovernorFor(s,theater,id,faction){
 initializeOffices(s);if(!governorCandidates(s,theater,faction).includes(id))return {ok:false,reason:'unavailable'};
 if(localGovernor(s,theater)===id)return {ok:false,reason:'already'};if(s.factions[faction].treasury<5)return {ok:false,reason:'treasury'};
 const previous=s.world.localGovernors[theater]?.person;if(previous&&previous!==id)rememberPersonalEvent(s,previous,faction,'dismissal',-8);
 s.factions[faction].treasury-=5;s.world.localGovernors[theater]={faction,person:id};rememberPersonalEvent(s,id,faction,'appointment',4);if(faction===s.player)record(s,`${CHARACTER_CATALOG[id].name[0]} received a simulated theater assignment.`,`${CHARACTER_CATALOG[id].name[1]}获得游戏中的战区行政任命。`);return {ok:true,cost:5};
}
export function appointGovernor(s,theater,id){return appointGovernorFor(s,theater,id,s.player)}
export function dismissGovernor(s,theater){
 initializeOffices(s);const post=s.world.localGovernors[theater];if(!post||post.faction!==s.player)return {ok:false,reason:'unavailable'};
 delete s.world.localGovernors[theater];rememberPersonalEvent(s,post.person,s.player,'dismissal',-8);record(s,`${CHARACTER_CATALOG[post.person]?.name[0]||'An official'} left a simulated theater assignment.`,`${CHARACTER_CATALOG[post.person]?.name[1]||'一名官员'}卸下游戏中的战区行政职务。`);return {ok:true};
}
export function governorLoyaltyEffect(s,theater){return s.month%3===0&&localGovernor(s,theater)?1:0}
const localSite=(s,id)=>s.regions.flatMap(region=>region.localEntities||[]).find(entity=>entity.id===id);
const administrativeSite=entity=>!!entity&&!['nomadic','wilderness'].includes(entity.type);
function cityVillagePostReady(s,entity,actor){
 if(!entity?.proceduralCityVillage||entity.sponsor!==actor||entity.legalSovereign!==actor||!entity.village)return false;
 const city=localSite(s,actor),v=entity.village;
 return !!(city?.type==='city_state'&&city.controller===actor&&city.theater===entity.theater&&v.population>=900&&v.market>0&&v.road>0);
}
function cityVillageOfficer(s,entity,actor,id){
 if(!cityVillagePostReady(s,entity,actor))return false;
 const city=localSite(s,actor),person=s.world.characters[id];
 return !!(person?.localOrigin===actor&&['steward','captain'].some(role=>city.civicOfficers?.[role]?.personId===id&&city.civicOfficers[role].active!==false&&person.localOffice===role));
}
function eligibleSettlementOfficial(s,entity,actor,id){
 const c=s.world.characters[id];
 const cityOfficer=cityVillageOfficer(s,entity,actor,id);
 const villageReady=entity?.type!=='village'||!!(entity.village&&(s.regions.find(region=>region.id===entity.theater)?.owner===actor&&entity.foothold?.owner===actor&&entity.foothold.level>=1||cityOfficer));
 return !!(administrativeSite(entity)&&villageReady&&entity.controller===actor&&s.factions[actor]&&(CHARACTER_CATALOG[id]||cityOfficer&&s.world.dynasties?.catalog?.[id])&&c?.faction===actor&&c.location===entity.theater&&c.alive&&!c.missing&&!c.travel&&c.loyalty>=40&&!['seriously_ill','dying','deceased'].includes(c.health)&&isKnownAdult(s,id)&&!(s.world.leadership[actor]||[]).includes(id)&&!s.armies.some(army=>army.characterId===id));
}
export function localAdministrator(s,entityId){
 const post=s.world?.localAdministrators?.[entityId];if(!post)return null;
 const entity=localSite(s,entityId);
 return post&&eligibleSettlementOfficial(s,entity,post.faction,post.person)?post.person:null;
}
export function localAdministratorCandidates(s,entityId,actor=s.player){
 initializeOffices(s);const entity=localSite(s,entityId);
 if(!administrativeSite(entity)||entity.controller!==actor)return [];
 return Object.keys(s.world.characters).filter(id=>eligibleSettlementOfficial(s,entity,actor,id)&&(!officeOf(s,actor,id)||officeOf(s,actor,id)==='settlement:'+entityId));
}
export function appointLocalAdministrator(s,entityId,id,actor=s.player){
 initializeOffices(s);const entity=localSite(s,entityId);
 if(!localAdministratorCandidates(s,entityId,actor).includes(id))return {ok:false,reason:'unavailable'};
 if(localAdministrator(s,entityId)===id)return {ok:false,reason:'already'};
 if(s.factions[actor].treasury<5)return {ok:false,reason:'treasury'};
 const previous=s.world.localAdministrators[entityId];
 if(previous?.faction===actor&&previous.person!==id)rememberPersonalEvent(s,previous.person,actor,'dismissal',-8);
 s.factions[actor].treasury-=5;s.world.localAdministrators[entityId]={faction:actor,person:id};rememberPersonalEvent(s,id,actor,'appointment',4);
 recordLifeEvent(s,id,`Appointed to the simulated administration of ${entity.name[0]}.`,`获任${entity.name[1]}的模拟地方行政官。`);
 const name=CHARACTER_CATALOG[id]?.name||s.world.dynasties?.catalog?.[id]?.name||[id,id];
 if(actor===s.player)record(s,`${name[0]} took a paid local administrative post in ${entity.name[0]}.`,`${name[1]}在${entity.name[1]}担任有薪地方行政职务。`);
 return {ok:true,cost:5};
}
export function dismissLocalAdministrator(s,entityId){
 initializeOffices(s);const post=s.world.localAdministrators[entityId];if(!post||post.faction!==s.player)return {ok:false,reason:'unavailable'};
 delete s.world.localAdministrators[entityId];rememberPersonalEvent(s,post.person,s.player,'dismissal',-8);
 recordLifeEvent(s,post.person,`Left a simulated local administrative post.`,`卸下模拟的地方行政职务。`);
 return {ok:true};
}
export function advanceOffices(s,{autoplayPlayer=false}={}){
 const offices=initializeOffices(s);
 for(const [theater,post] of Object.entries(s.world.localGovernors)){if(!localGovernor(s,theater)){delete s.world.localGovernors[theater];if(post.faction===s.player)record(s,'A simulated theater assignment ended because its conditions changed.','因条件变化，一项游戏中的战区行政任命结束。')}}
 for(const [entityId,post] of Object.entries(s.world.localAdministrators)){if(!localAdministrator(s,entityId)){delete s.world.localAdministrators[entityId];if(post.faction===s.player)record(s,'A local administrative post ended because its conditions changed.','因条件变化，一项地方行政任命结束。')}}
 for(const faction of ['caesar','senate',...(s.factions.han?['han']:[])]){
  for(const office of OFFICE_TYPES){const id=offices[faction][office];if(id&&!canHoldOffice(s,faction,id)){delete offices[faction][office];if(faction===s.player)record(s,`${CHARACTER_CATALOG[id]?.name[0]||'An official'} can no longer hold the assignment.`,`${CHARACTER_CATALOG[id]?.name[1]||'一名官员'}无法继续履行行政职务。`)}}
  // AI uses only its own personnel, and fills at most one vacancy per half-year.
  if((faction!==s.player||autoplayPlayer)&&(s.month===1||s.month===7)&&s.factions[faction]?.treasury>=(faction==='han'?120:5)&&s.regions.some(r=>r.owner===faction)){
   // A last province with collapsing loyalty cannot finance a new post
   // at the expense of the last field army's payroll.
   if(s.front&&faction!=='han'&&['hard','expert'].includes(s.difficulty)&&s.factions[faction].treasury<20&&
      s.regions.filter(r=>r.owner===faction).length===1&&s.regions.some(r=>r.owner===faction&&r.loyalty<40))continue;
   const vacancy=OFFICE_TYPES.find(office=>!offices[faction][office]&&officeCandidates(s,faction,office).length);
   const site=s.regions.flatMap(region=>region.localEntities||[]).filter(entity=>entity.controller===faction&&['occupied','administered'].includes(entity.administrativeStatus)&&(entity.resistance||0)>=45&&!localAdministrator(s,entity.id)&&localAdministratorCandidates(s,entity.id,faction).length).sort((a,b)=>(b.resistance||0)-(a.resistance||0)||a.id.localeCompare(b.id))[0];
   const village=s.regions.flatMap(region=>region.localEntities||[]).filter(entity=>entity.type==='village'&&entity.controller===faction&&entity.foothold?.owner===faction&&entity.foothold.level>=1&&(entity.village?.localIssue==='occupation'||Math.min(entity.village?.security??100,entity.village?.satisfaction??100)<60)&&!localAdministrator(s,entity.id)&&localAdministratorCandidates(s,entity.id,faction).length).sort((a,b)=>Math.min(a.village?.security??100,a.village?.satisfaction??100)-Math.min(b.village?.security??100,b.village?.satisfaction??100)||a.id.localeCompare(b.id))[0];
   // Choose from the faction's own present people and theaters only. A weak
   // theater takes priority; otherwise establish a local post after one central
   // office. Both branches spend the same five treasury and fill at most one.
   const theater=s.regions.filter(r=>r.owner===faction&&!localGovernor(s,r.id)&&governorCandidates(s,r.id,faction).length).sort((a,b)=>a.loyalty-b.loyalty||a.id.localeCompare(b.id))[0];
   const centralCount=OFFICE_TYPES.filter(office=>offices[faction][office]).length,existingLocal=Object.values(s.world.localGovernors).some(post=>post.faction===faction);
   if(faction==='han'&&vacancy){const id=officeCandidates(s,faction,vacancy).sort((a,b)=>s.world.characters[b].loyalty-s.world.characters[a].loyalty||a.localeCompare(b))[0];appointOffice(s,vacancy,id,faction)}
   else if(site){const id=localAdministratorCandidates(s,site.id,faction).sort((a,b)=>s.world.characters[b].loyalty-s.world.characters[a].loyalty||a.localeCompare(b))[0];appointLocalAdministrator(s,site.id,id,faction)}
   else if(village){const id=localAdministratorCandidates(s,village.id,faction).sort((a,b)=>s.world.characters[b].loyalty-s.world.characters[a].loyalty||a.localeCompare(b))[0];appointLocalAdministrator(s,village.id,id,faction)}
   else if(theater&&(!vacancy||theater.loyalty<=60||centralCount>0&&!existingLocal)){
    const id=governorCandidates(s,theater.id,faction).sort((a,b)=>s.world.characters[b].loyalty-s.world.characters[a].loyalty||a.localeCompare(b))[0];appointGovernorFor(s,theater.id,id,faction);
   }else if(vacancy){const id=officeCandidates(s,faction,vacancy).sort((a,b)=>s.world.characters[b].loyalty-s.world.characters[a].loyalty)[0];appointOffice(s,vacancy,id,faction)}
  }
 }
}
export function officeEffects(s,faction){
 const posts=initializeOffices(s)[faction]||{},active=office=>posts[office]&&canHoldOffice(s,faction,posts[office]);
 return {treasury:active('finance')?2:0,food:active('supply')?2:0,stability:active('administration')&&s.month%3===0?1:0};
}
