import {MARCH_CONFIG} from './march-geography.js';
import {FACTIONS,ROUTES} from './data.js?v=world-main-merge-1';
import {signLocalProtection,releaseLocalProtection} from './local-protection.js';
import {localEntity,localTradeOpen} from './local-polities.js';
import {initializeControlKnowledge,reportedControl} from './control-intelligence.js?v=world-main-merge-1';
import {initializeLocalDiscovery,localDiscoveryLevel,LOCAL_DISCOVERY_LEVELS,recordLocalDiscovery} from './local-discovery.js?v=world-main-merge-1';
import {sendLetter} from './epistulae.js?v=world-main-merge-1';
import {nonMilitaryAccessStatus,militaryAccessStatus} from './border-access.js?v=world-main-merge-1';
import {createFictionalPerson,assignFictionalFieldCommander} from './dynasties.js?v=world-main-merge-1';
import {localRulerCulture} from './local-generation.js?v=world-main-merge-1';
import {generateFictionalName} from './fictional-names.js?v=world-main-merge-1';

const date=state=>state.year*12+state.month;
const relation=(state,a,b)=>state.relations[[a,b].sort().join(':')]??0;
const hostOf=(state,city)=>state.regions.find(region=>region.id===city.theater)?.owner;
export const localCampaignCity=state=>state.localCampaign?.id===state.player?localEntity(state,state.player):null;
export const playableLocalCities=state=>state.regions.flatMap(region=>region.localEntities||[]).filter(entity=>entity.type==='city_state'&&entity.controller===entity.id&&(entity.procedural||entity.id==='massilia'&&entity.historical&&entity.ruler?.fictional));
export function localTradePartners(state,city=localCampaignCity(state)){
 if(!city)return [];
 const neighbors=ROUTES.filter(([a,b])=>a===city.theater||b===city.theater).map(([a,b])=>a===city.theater?b:a);
 const known=[hostOf(state,city),...neighbors.map(id=>reportedControl(state,city.id,id)?.owner)];
 return [...new Set(known)].filter(actor=>actor&&actor!==city.id&&actor!=='rebels'&&FACTIONS[actor]&&!state.wars.some(war=>war.includes(city.id)&&war.includes(actor)));
}

const adjacentTheaters=(a,b)=>a===b||ROUTES.some(([from,to])=>from===a&&to===b||from===b&&to===a);
export function localPeerCities(state,city=localCampaignCity(state)){
 if(!city)return [];
 return state.regions.flatMap(region=>region.localEntities||[]).filter(peer=>peer.id!==city.id&&peer.type==='city_state'&&adjacentTheaters(city.theater,peer.theater)&&localDiscoveryLevel(state,city.id,peer.id)>=LOCAL_DISCOVERY_LEVELS.identified);
}
const peerRouteOpen=(state,city,peer)=>{
 if(!adjacentTheaters(city.theater,peer.theater))return false;
 if(city.theater===peer.theater)return true;
 // A land or sea route needs commercial access through both actual theaters.
 return [city.theater,peer.theater].every(theaterId=>nonMilitaryAccessStatus(state,city.id,theaterId,undefined,'commercial').allowed);
};
const localEnvoyBusy=campaign=>!!(campaign.tradeOffer||campaign.peerTradeOffer||campaign.peerAidOffer||campaign.peerGiftOffer||campaign.peerDefenseOffer||campaign.peerFactionOffer||campaign.protectionOffer||campaign.independenceOffer);

export function registerLocalCampaign(state){
 const city=localCampaignCity(state);
 if(!city||!state.factions?.[city.id])return false;
 const alive=state.world?.localRulers?.[city.ruler?.id]?.alive!==false;
 FACTIONS[city.id]={name:[...city.name],short:[...city.name],color:'#d3ad67',ruler:alive?[...city.ruler.name]:['City council','城邦议会']};
 return true;
}

export function ensureLocalCampaignRulerCharacter(state){
 const city=localCampaignCity(state);if(!city||!city.ruler?.fictional)return null;
 if(city.rulerPersonId&&state.world?.characters?.[city.rulerPersonId])return city.rulerPersonId;
 const id=createFictionalPerson(state,{name:[...city.ruler.name],faction:city.id,birthYear:city.ruler.birthYear,
  location:city.theater,homeland:city.theater,culture:localRulerCulture(city.theater),
  role:['Fictional local council leader','本局虚构的地方议会领袖'],origin:'institution_recruit',personalitySeed:city.seed});
 const person=state.world.characters[id];person.localOrigin=city.id;person.localRulerId=city.ruler.id;
 person.influence=Math.min(90,40+city.strategy*8);person.loyalty=70;
 city.rulerPersonId=id;state.world.leadership[city.id]=[id];
 state.world.dynasties.rulingHouses||={};state.world.dynasties.rulingHouses[city.id]=person.familyId;
 registerLocalCampaign(state);
 return id;
}

export function reconcileLocalCampaignRuler(state){
 const city=localCampaignCity(state);if(!city?.rulerPersonId)return state;
 const prior=state.world.characters[city.rulerPersonId],registry=state.world.localRulers?.[city.ruler.id];
 state.world.leadership[city.id]=(state.world.leadership[city.id]||[]).filter(id=>state.world.characters[id]?.alive&&state.world.characters[id]?.faction===city.id);
 if(prior?.alive===false&&registry?.alive!==false){
  registry.alive=false;city.lastRulerDeathAt={year:prior.deathYear??state.year,month:prior.deathMonth??state.month};
 }
 let nextId=(state.world.leadership[city.id]||[]).find(id=>state.world.characters[id]?.alive&&state.world.characters[id]?.faction===city.id);
 if(!nextId&&prior?.alive===false){
  const heir=(prior.children||[]).map(id=>state.world.characters[id]).filter(child=>
   child?.alive&&!child.missing&&!child.travel&&!['seriously_ill','dying','deceased'].includes(child.health)&&
   child.parents?.includes(prior.id)&&Number.isInteger(child.birthYear)&&state.year-child.birthYear>=18&&
   child.faction===city.id&&child.location===city.theater&&
   Array.isArray(state.world.dynasties?.catalog?.[child.id]?.name)&&state.world.dynasties.catalog[child.id].name.length===2
  ).sort((a,b)=>a.birthYear-b.birthYear||a.id.localeCompare(b.id))[0];
  if(heir){nextId=heir.id;state.world.leadership[city.id]=[nextId]}
 }
 if(nextId&&nextId!==city.rulerPersonId){
  const next=state.world.characters[nextId],profile=state.world.dynasties?.catalog?.[nextId];
  if(!profile?.fictional||!Array.isArray(profile.name)||profile.name.length!==2)return state;
  const predecessor={id:city.ruler.id,name:[...city.ruler.name],...(prior?.alive===false?city.lastRulerDeathAt||{}:{})};
  city.ruler={id:`${city.ruler.id}:heir:${nextId}`,name:[...profile.name],birthYear:next.birthYear,personality:'pragmatic',fictional:true};
  city.rulerPersonId=nextId;next.localOrigin=city.id;next.localRulerId=city.ruler.id;
  state.world.localRulers[city.ruler.id]={...city.ruler,polityId:city.id,alive:true,source:null};
  city.lastSuccession={kind:prior?.alive===false?'adult_child':'council_choice',predecessor,successorId:city.ruler.id,successorPersonId:nextId,year:state.year,month:state.month};
  state.world.dynasties.rulingHouses||={};state.world.dynasties.rulingHouses[city.id]=next.familyId;
  delete city.lastRulerDeathAt;
 }
 registerLocalCampaign(state);return state;
}

const civicRole={steward:['Fictional city steward','本局虚构的城邦财务官'],captain:['Fictional city guard captain','本局虚构的城邦守备官']};
export function localOfficerActive(state,office,city=localCampaignCity(state)){
 if(!city||!office||office.active===false)return false;
 if(!office.personId)return false;
 const person=state.world?.characters?.[office.personId];
 return !!person?.alive&&!person.missing&&!person.travel&&!['seriously_ill','dying','deceased'].includes(person.health)&&person.faction===city.id&&person.location===city.theater;
}
export function ensureLocalCampaignOfficers(state){
 const city=localCampaignCity(state);if(!city?.civicOfficers)return state;
 for(const role of ['steward','captain']){
  const office=city.civicOfficers[role];if(!office?.fictional||office.active===false||office.personId&&state.world?.characters?.[office.personId])continue;
  const salt=role==='steward'?11:23,seed=(city.seed??0)>>>0;
  const id=createFictionalPerson(state,{name:[...office.name],faction:city.id,birthYear:state.year-28-((seed+salt)%31),
   location:city.theater,homeland:city.theater,culture:localRulerCulture(city.theater),role:civicRole[role],
   origin:'institution_recruit',personalitySeed:(seed^salt)>>>0});
  const person=state.world.characters[id];person.localOrigin=city.id;person.localOffice=role;person.loyalty=55+Math.min(35,office.skill*6);
  office.personId=id;office.active=true;
 }
 return state;
}
export function reconcileLocalCampaignOfficers(state){
 const city=localCampaignCity(state);if(!city?.civicOfficers)return state;
 for(const role of ['steward','captain']){
  const office=city.civicOfficers[role];if(!office?.personId||office.active===false||localOfficerActive(state,office,city))continue;
  office.active=false;office.endedAt={year:state.year,month:state.month};
  const person=state.world.characters[office.personId];if(person)person.localOffice=null;
  city.civicOfficeHistory||=[];city.civicOfficeHistory.push({role,personId:office.personId,name:[...office.name],appointedAt:office.appointedAt||null,endedAt:office.endedAt});
  state.log.unshift({year:state.year,month:state.month,en:`${office.name[0]} no longer holds the city ${role} office.`,zh:`${office.name[1]}已不再担任城邦${role==='steward'?'财务官':'守备官'}。`});
 }
 state.log=state.log.slice(0,80);
 return state;
}
export function hireLocalOfficer(state,role){
 if(!['steward','captain'].includes(role))return false;
 const city=localCampaignCity(state),f=state.factions?.[state.player],office=city?.civicOfficers?.[role];
 reconcileLocalCampaignOfficers(state);
 if(!office||office.active!==false||city.controller!==city.id||!f||f.treasury<8)return false;
 const identity=generateFictionalName(state,{originFaction:city.id,location:city.theater});
 const seed=((city.seed??0)^(date(state)*2654435761)^(role==='steward'?0x13f4:0x71c2))>>>0;
 const skill=Math.min(5,1+seed%Math.max(2,Math.min(5,city.strategy+1)));
 const id=createFictionalPerson(state,{name:identity.name,faction:city.id,birthYear:state.year-28-seed%29,
  location:city.theater,homeland:city.theater,culture:localRulerCulture(city.theater),role:civicRole[role],
  origin:'institution_recruit',personalitySeed:seed});
 const person=state.world.characters[id];person.localOrigin=city.id;person.localOffice=role;person.loyalty=55+Math.min(35,skill*6);
 city.civicOfficers[role]={id:`local-officer:${city.id}:${role}:${id}`,name:[...identity.name],skill,fictional:true,personId:id,active:true,appointedAt:{year:state.year,month:state.month}};
 f.treasury-=8;city.treasury=f.treasury;
 state.log.unshift({year:state.year,month:state.month,en:`${identity.name[0]} joined the city council as ${role} for eight treasury.`,zh:`${identity.name[1]}出任城邦${role==='steward'?'财务官':'守备官'}，支出八国库。`});state.log=state.log.slice(0,80);
 return true;
}

export function startLocalCampaign(state,id){
 const city=playableLocalCities(state).find(entity=>entity.id===id);
 if(!city||state.localCampaign)throw Error('Invalid city-state start');
 const field=Math.min(Math.floor(city.militia*.4),Math.floor(city.population*.08));
 city.militia-=field;
 state.player=id;
 state.scenario='local_city';
 state.localCampaign={id,startedAt:date(state),survived:0,tradeOffer:null,peerTradeOffer:null,peerAidOffer:null,peerGiftOffer:null,peerDefenseOffer:null,peerFactionOffer:null,peerAidCooldown:{},peerGiftCooldown:{},peerContacts:{},protectionOffer:null,independenceOffer:null,tradeCompleted:0};
 state.factions[id]={treasury:city.treasury,food:city.food,manpower:Math.floor(city.population*.05),stability:65,legitimacy:60,tax:'normal',research:0};
 state.armies.push({id:`local-field:${id}`,name:['City militia','城邦民兵'],owner:id,region:city.theater,men:field,provisions:Math.ceil(field/1000*MARCH_CONFIG.provisionCapacityPerThousand),morale:62,skill:Math.max(1,Math.floor(city.strategy/2)),experience:0,commander:[...city.civicOfficers?.captain?.name||city.ruler.name],move:null,siege:null});
 state.world.leadership[id]=[];
 ensureLocalCampaignRulerCharacter(state);
 ensureLocalCampaignOfficers(state);
 const fieldArmy=state.armies.at(-1),commanderId=assignFictionalFieldCommander(state,fieldArmy);
 if(commanderId)fieldArmy.commander=[...state.world.dynasties.catalog[commanderId].name];
 state.knowledge[id]=Object.fromEntries(Object.keys(state.factions).map(target=>[target,{reportedLeaders:[],reports:[],sightings:{}}]));
 for(const targets of Object.values(state.knowledge))targets[id]||={reportedLeaders:[],reports:[],sightings:{}};
 initializeControlKnowledge(state);initializeLocalDiscovery(state);
 for(const peer of state.regions.flatMap(region=>region.localEntities||[]))if(peer.id!==city.id&&peer.type==='city_state'&&adjacentTheaters(city.theater,peer.theater))recordLocalDiscovery(state,id,peer.id,LOCAL_DISCOVERY_LEVELS.identified,'local_council_contact');
 registerLocalCampaign(state);
 return state;
}

export function localRecruit(state){
 const city=localCampaignCity(state),f=state.factions[state.player];
 if(!city||city.controller!==city.id||!f||f.treasury<8||f.food<3||f.manpower<100||city.population<1200)return false;
 f.treasury-=8;f.food-=3;f.manpower-=100;city.population-=100;
 const field=state.armies.find(army=>army.owner===state.player&&army.region===city.theater&&!army.move&&!army.siege&&army.men>0);
 if(field)field.men+=100;
 else {const army={id:`local-field:${state.nextArmy++}`,name:['City militia','城邦民兵'],owner:state.player,region:city.theater,men:100,provisions:1,morale:55,skill:1,experience:0,commander:['Field captain','野战指挥官'],move:null,siege:null};state.armies.push(army);const commanderId=assignFictionalFieldCommander(state,army);if(commanderId)army.commander=[...state.world.dynasties.catalog[commanderId].name]}
 city.treasury=f.treasury;city.food=f.food;
 return true;
}

export function incorporatedMusterQuote(state,id){
 const city=localCampaignCity(state),site=localEntity(state,id),actor=state.player,f=state.factions[actor];
 if(!city||city.controller!==actor||!site||site.id===actor||!['city_state','microstate','tribe'].includes(site.type)||site.controller!==actor||site.legalSovereign!==actor||site.administrativeStatus!=='integrated'||site.incorporatedAt?.actor!==actor)return {ok:false,reason:'authority'};
 if(!militaryAccessStatus(state,actor,site.theater).allowed)return {ok:false,reason:'military_route_closed'};
 if(site.siege||site.militia<300||site.food<Math.max(4,Math.ceil(site.population/3000))+2)return {ok:false,reason:'local_reserve'};
 if(!f||f.treasury<4)return {ok:false,reason:'treasury'};
 return {ok:true,treasury:4,localFood:2,soldiers:100};
}

export function musterIncorporatedGuard(state,id){
 const quote=incorporatedMusterQuote(state,id);if(!quote.ok)return quote;
 const site=localEntity(state,id),city=localCampaignCity(state),actor=state.player,f=state.factions[actor];
 site.militia-=100;site.food-=2;f.treasury-=4;city.treasury=f.treasury;
 const field=state.armies.find(army=>army.owner===actor&&army.region===site.theater&&!army.move&&!army.siege&&army.men>0);
 if(field)field.men+=100;
 else{
  const army={id:`local-field:${state.nextArmy++}`,name:['Local militia detachment','地方民兵分队'],owner:actor,region:site.theater,men:100,provisions:1,morale:55,skill:Math.max(1,Math.floor(site.strategy/2)),experience:0,commander:['Field captain','野战指挥官'],move:null,siege:null};
  state.armies.push(army);
  const commanderId=assignFictionalFieldCommander(state,army);if(commanderId)army.commander=[...state.world.dynasties.catalog[commanderId].name];
 }
 state.log.unshift({year:state.year,month:state.month,en:`${site.name[0]} equipped 100 of its existing militia for field service. Its local guard and food reserve fell; the surrounding theater's title did not change.`,zh:`${site.name[1]}从现有民兵中装备100人出征；当地守军与存粮相应减少，周围战区法理归属未变。`});
 state.log=state.log.slice(0,80);
 return {ok:true,soldiers:100};
}

export function localTradeOffer(state,partnerId=null){
 const city=localCampaignCity(state),f=state.factions[state.player],host=partnerId||(city&&hostOf(state,city));
 if(!city||city.controller!==city.id||!f||!host||!localTradePartners(state,city).includes(host)||f.treasury<3||localEnvoyBusy(state.localCampaign)||city.tradeRights?.[host]>date(state))return false;
 f.treasury-=3;city.treasury=f.treasury;
 state.localCampaign.tradeOffer={host,remaining:2};
 return true;
}

export function localPeerTradeOffer(state,peerId){
 const city=localCampaignCity(state),f=state.factions[state.player],peer=localPeerCities(state,city).find(item=>item.id===peerId);
 if(!city||city.controller!==city.id||!f||!peer||f.treasury<3||localEnvoyBusy(state.localCampaign)||city.peerTradeRights?.[peerId]>date(state)||state.wars.some(war=>war.includes(city.id)&&war.includes(peerId)))return false;
 f.treasury-=3;city.treasury=f.treasury;
 state.localCampaign.peerTradeOffer={host:peerId,remaining:2};
 return true;
}

export function localPeerAidOffer(state,peerId){
 const city=localCampaignCity(state),f=state.factions[state.player],campaign=state.localCampaign,peer=localPeerCities(state,city).find(item=>item.id===peerId);
 if(!city||city.controller!==city.id||!f||!peer||city.food>8||f.treasury<2||localEnvoyBusy(campaign)||campaign.peerAidCooldown?.[peerId]>date(state)||state.wars.some(war=>war.includes(city.id)&&war.includes(peerId)))return false;
 f.treasury-=2;city.treasury=f.treasury;
 campaign.peerAidOffer={host:peerId,remaining:2};
 campaign.peerAidCooldown||={};campaign.peerAidCooldown[peerId]=date(state)+12;
 return true;
}

export function localPeerGiftOffer(state,peerId){
 const city=localCampaignCity(state),f=state.factions?.[state.player],campaign=state.localCampaign,peer=localPeerCities(state,city).find(item=>item.id===peerId);
 if(!city||city.controller!==city.id||!f||!peer||f.treasury<5||localEnvoyBusy(campaign)||campaign.peerGiftCooldown?.[peerId]>date(state)||state.wars.some(war=>war.includes(city.id)&&war.includes(peerId)))return false;
 f.treasury-=5;city.treasury=f.treasury;
 campaign.peerGiftOffer={host:peerId,remaining:2,escrow:4};
 campaign.peerGiftCooldown||={};campaign.peerGiftCooldown[peerId]=date(state)+12;
 return true;
}

export function localPeerDefenseOffer(state,peerId){
 const city=localCampaignCity(state),f=state.factions?.[state.player],campaign=state.localCampaign,peer=localPeerCities(state,city).find(item=>item.id===peerId);
 const activePact=city?.peerDefenseRights?.[peerId]>date(state)&&peer?.peerDefenseRights?.[city.id]>date(state)&&peer?.controller===peer?.id;
 if(!city||city.controller!==city.id||!f||!peer||f.treasury<5||localEnvoyBusy(campaign)||activePact||state.wars.some(war=>war.includes(city.id)&&war.includes(peerId)))return false;
 f.treasury-=5;city.treasury=f.treasury;
 campaign.peerDefenseOffer={host:peerId,remaining:2};
 return true;
}

// Sponsor one of a neighboring city's two council factions. The courier fee
// is spent at dispatch; four treasury is held until the local council responds.
export function localPeerFactionOffer(state,peerId,kind='merchants'){
 const city=localCampaignCity(state),f=state.factions?.[state.player],campaign=state.localCampaign,peer=localPeerCities(state,city).find(item=>item.id===peerId);
 if(!['merchants','guards'].includes(kind)||!city||city.controller!==city.id||!f||!peer||f.treasury<6||localEnvoyBusy(campaign)||peer.civicCouncil?.support?.until>date(state)||state.wars.some(war=>war.includes(city.id)&&war.includes(peer.id)))return false;
 f.treasury-=6;city.treasury=f.treasury;
 campaign.peerFactionOffer={host:peerId,remaining:2,escrow:4,kind};
 return true;
}

// A city's simulated ruler is a political actor, rather than a cosmetic name.
// This changes the trust required to accept a compact without adding a random
// roll or disclosing the peer's current reserves when the envoy is dispatched.
const PEER_TRADE_PERSONALITY={cautious:12,pragmatic:-6,bold:-4,ambitious:6};
export function peerTradeTrustNeeded(peer,actor=null,state=null){
 const support=peer.civicCouncil?.support;
 const merchantVoice=actor&&state&&support?.from===actor&&support.until>date(state)&&(support.kind??'merchants')==='merchants'?Math.min(8,Math.max(0,Math.floor((peer.civicCouncil.merchants||50)/8))):0;
 return -25+Math.min(15,Math.max(0,peer.strategy||0))+(PEER_TRADE_PERSONALITY[peer.ruler?.personality]||0)-merchantVoice;
}

export function peerDefenseTrustNeeded(peer,actor=null,state=null){
 const support=peer.civicCouncil?.support;
 const guardVoice=actor&&state&&support?.from===actor&&support.until>date(state)&&support.kind==='guards'?Math.min(8,Math.max(0,Math.floor((peer.civicCouncil.guards||50)/8))):0;
 return peerTradeTrustNeeded(peer)+20-guardVoice;
}

export function localProtectionOffer(state,plan='ordinary'){
 if(!['ordinary','grain'].includes(plan))return false;
 const city=localCampaignCity(state),f=state.factions[state.player],host=city&&hostOf(state,city);
 if(!city||city.controller!==city.id||city.siege||!f||!host||host===city.id||!state.factions[host]||city.overlord||f.treasury<6||localEnvoyBusy(state.localCampaign)||state.wars.some(war=>war.includes(city.id)&&war.includes(host)))return false;
 f.treasury-=6;city.treasury=f.treasury;
 state.localCampaign.protectionOffer={host,remaining:3,plan};
 return true;
}

export function localIndependenceOffer(state){
 const city=localCampaignCity(state),f=state.factions[state.player],host=city?.overlord;
 if(!city||city.controller!==city.id||!f||!host||!state.factions[host]||f.treasury<4||localEnvoyBusy(state.localCampaign)||state.wars.some(war=>war.includes(city.id)&&war.includes(host)))return false;
 f.treasury-=4;city.treasury=f.treasury;
 state.localCampaign.independenceOffer={host,remaining:2};
 return true;
}

function reportOffer(state,city,host,proposal,accepted){
 if(!state.factions[host])return;
 const trade=proposal==='trade',subject=trade?['Reply to the city trade proposal','城邦贸易提议答复']:['Reply to the protection request','城邦庇护请求答复'];
 const body=trade?[accepted?`${FACTIONS[host]?.name[0]||host} accepts a two-year food compact. Each completed exchange moves 2 food from the city for 3 treasury, subject to the real route and reserves.`:`${FACTIONS[host]?.name[0]||host} declines the food compact. No goods or treaty rights were created.`,accepted?`${FACTIONS[host]?.name[1]||host}接受为期两年的粮食贸易协定。每次实际交易从城邦交付2粮食并获得3国库，仍须满足路线与储备条件。`:`${FACTIONS[host]?.name[1]||host}拒绝粮食贸易提议；未转移物资或授予协定权利。`]:[accepted?`${FACTIONS[host]?.name[0]||host} accepts a protective relationship. The city keeps its ruler, resources and self-government; it owes one treasury each year while protected.`:`${FACTIONS[host]?.name[0]||host} declines to protect the city. Its local government remains independent.`,accepted?`${FACTIONS[host]?.name[1]||host}接受庇护关系。城邦保留领袖、资源和自治；庇护期间每年缴纳1国库。`:`${FACTIONS[host]?.name[1]||host}拒绝庇护城邦；地方政府继续独立。`];
 if(proposal==='protection'&&accepted&&city.protection?.plan==='grain'){
  body[0]='The council accepted the grain charter. Each December we owe 1 treasury and pay 1 more only on receipt of 2 food. The city keeps its own army and government.';
  body[1]='已签订援粮庇护协定。每年十二月缴纳1国库，收到2粮后另付1国库。城邦仍保有军队和自治权。';
 }
 if(proposal==='independence'){
  subject.splice(0,2,'Reply to the independence petition','城邦独立请愿答复');
  body.splice(0,2,
   accepted?`${FACTIONS[host]?.name[0]||host} releases the city from protection. Annual tribute ends; the city keeps its local government and legal site title.`:`${FACTIONS[host]?.name[0]||host} declines the petition. Protection and annual tribute continue.`,
   accepted?`${FACTIONS[host]?.name[1]||host}同意结束庇护关系。年度贡金停止；城邦保留地方政府与当地法理归属。`:`${FACTIONS[host]?.name[1]||host}拒绝请愿；庇护与年度贡金继续。`);
 }
 const sent=sendLetter(state,{senderInstitution:host,senderFaction:host,recipient:city.id,category:'government',priority:'important',source:city.theater,destination:city.theater,subject,body,options:['acknowledge'],context:{kind:'local_city_offer_result',polityId:city.id,host,proposal,accepted}});
 if(sent.ok){sent.letter.arrival=date(state);sent.letter.delivery='received';sent.letter.senderName=[...(FACTIONS[host]?.name||[host,host])]}
}

export function advanceLocalCampaign(state){
 const city=localCampaignCity(state);if(!city)return state;
 const campaign=state.localCampaign,f=state.factions[state.player];
 if(city.controller!==city.id){state.defeat=true;return state}
 campaign.survived++;
 if(campaign.tradeOffer&&--campaign.tradeOffer.remaining<=0){
  const host=campaign.tradeOffer.host,accepted=localTradeOpen(state,city,host)&&state.factions[host]?.treasury>=6&&city.food>=6&&relation(state,city.id,host)>=-35&&!state.wars.some(war=>war.includes(city.id)&&war.includes(host));
  if(accepted){city.tradeRights||={};city.tradeRights[host]=date(state)+24;state.log.unshift({year:state.year,month:state.month,en:`${city.name[0]} concluded a two-year food compact with ${FACTIONS[host]?.short[0]||host}.`,zh:`${city.name[1]}与${FACTIONS[host]?.short[1]||host}订立两年粮食贸易协定。`})}
  else state.log.unshift({year:state.year,month:state.month,en:state.factions[host]?'The city trade proposal was declined.':'The city trade envoy found no surviving court to answer.',zh:state.factions[host]?'城邦贸易提议未能达成。':'城邦贸易使者抵达时，受信政权已不存在。'});
  reportOffer(state,city,host,'trade',accepted);
  campaign.tradeOffer=null;
 }
 if(campaign.peerTradeOffer&&--campaign.peerTradeOffer.remaining<=0){
  const peer=localEntity(state,campaign.peerTradeOffer.host),reserve=peer&&Math.max(4,Math.ceil((peer.population||3000)/3000));
  const routeOpen=!!peer&&peerRouteOpen(state,city,peer);
  const accepted=!!(peer&&peer.type==='city_state'&&peer.controller===peer.id&&!peer.siege&&peer.food>=reserve+4&&routeOpen&&relation(state,city.id,peer.id)>=peerTradeTrustNeeded(peer,city.id,state)&&!state.wars.some(war=>war.includes(city.id)&&war.includes(peer.id)));
  if(accepted){city.peerTradeRights||={};city.peerTradeRights[peer.id]=date(state)+24}
  const name=peer?.name||[campaign.peerTradeOffer.host,campaign.peerTradeOffer.host];
  const speaker=peer?.type==='city_state'&&peer.controller===peer.id&&!peer.siege&&routeOpen&&peer.ruler?.name&&state.world?.localRulers?.[peer.ruler.id]?.alive!==false?peer.ruler:null;
  if(speaker){campaign.peerContacts||={};campaign.peerContacts[peer.id]={rulerId:speaker.id,name:[...speaker.name],year:state.year,month:state.month,accepted}}
  state.log.unshift({year:state.year,month:state.month,en:`${name[0]} ${accepted?'accepted':'declined'} the city-to-city food compact.`,zh:`${name[1]}${accepted?'接受':'拒绝'}了城邦间粮食贸易协定。`});
  const speakerEn=speaker?.name[0]||name[0],speakerZh=speaker?.name[1]||name[1];
  const sent=sendLetter(state,{senderInstitution:city.id,senderFaction:city.id,recipient:city.id,category:'government',priority:'important',source:peer?.theater||city.theater,destination:city.theater,subject:['City envoy returned','城邦使者回报'],body:[`${speakerEn} ${accepted?'accepted a two-year food compact; actual quarterly shipments still require food, treasury and an open route.':'declined the proposal; no goods or rights were transferred.'}`,`${speakerZh}${accepted?'接受为期两年的粮食协定；每季度实际交易仍须有粮食、国库与通商路线。':'拒绝提议；未转移物资或授予贸易权。'}`],options:['acknowledge'],context:{kind:'local_peer_trade_result',polityId:city.id,host:peer?.id||campaign.peerTradeOffer.host,accepted,...(speaker?{rulerId:speaker.id,rulerName:[...speaker.name]}:{})}});
  if(sent.ok){sent.letter.arrival=date(state);sent.letter.delivery='received';sent.letter.senderName=speaker?[...speaker.name]:['City envoys','城邦使者']}
  campaign.peerTradeOffer=null;
 }
 if(campaign.peerAidOffer&&--campaign.peerAidOffer.remaining<=0){
  const peer=localEntity(state,campaign.peerAidOffer.host),reserve=peer&&Math.max(4,Math.ceil((peer.population||3000)/3000));
  const routeOpen=!!peer&&peerRouteOpen(state,city,peer);
  const accepted=!!(peer&&peer.type==='city_state'&&peer.controller===peer.id&&!peer.siege&&city.food<=8&&peer.food-3>=reserve&&routeOpen&&relation(state,city.id,peer.id)>=peerTradeTrustNeeded(peer)+10&&!state.wars.some(war=>war.includes(city.id)&&war.includes(peer.id)));
  if(accepted){peer.food-=3;city.food+=3}
  const name=peer?.name||[campaign.peerAidOffer.host,campaign.peerAidOffer.host];
  const speaker=peer?.type==='city_state'&&peer.controller===peer.id&&!peer.siege&&routeOpen&&peer.ruler?.name&&state.world?.localRulers?.[peer.ruler.id]?.alive!==false?peer.ruler:null;
  if(speaker){campaign.peerContacts||={};campaign.peerContacts[peer.id]={rulerId:speaker.id,name:[...speaker.name],year:state.year,month:state.month,accepted,purpose:'aid'}}
  state.log.unshift({year:state.year,month:state.month,en:accepted?`${name[0]} sent 3 emergency food to ${city.name[0]}.`:`${name[0]} did not send emergency food to ${city.name[0]}.`,zh:accepted?`${name[1]}向${city.name[1]}送来3粮食紧急援助。`:`${name[1]}未向${city.name[1]}提供紧急粮援。`});
  const sent=sendLetter(state,{senderInstitution:city.id,senderFaction:city.id,recipient:city.id,category:'government',priority:'important',source:peer?.theater||city.theater,destination:city.theater,subject:['Emergency grain envoy returned','紧急粮援使者回报'],body:[accepted?`${speaker?.name?.[0]||name[0]} sent 3 food from the city reserve. The grant creates no trade right or military access.`:`${speaker?.name?.[0]||name[0]} did not send grain. Local control, reserve, route and diplomatic trust were checked on arrival.`,accepted?`${speaker?.name?.[1]||name[1]}从城邦储粮中送来3粮食。援助不产生贸易权或军事通行权。`:`${speaker?.name?.[1]||name[1]}未送来粮食。抵达时已核实当地控制、储粮、路线与外交信任。`],options:['acknowledge'],context:{kind:'local_peer_aid_result',polityId:city.id,host:peer?.id||campaign.peerAidOffer.host,accepted,...(speaker?{rulerId:speaker.id,rulerName:[...speaker.name]}:{})}});
  if(sent.ok){sent.letter.arrival=date(state);sent.letter.delivery='received';sent.letter.senderName=speaker?[...speaker.name]:['City envoys','城邦使者']}
  campaign.peerAidOffer=null;
 }
 if(campaign.peerGiftOffer&&--campaign.peerGiftOffer.remaining<=0){
  const offer=campaign.peerGiftOffer,peer=localEntity(state,offer.host),routeOpen=!!peer&&peerRouteOpen(state,city,peer);
  const disposition={cautious:-20,pragmatic:-45,bold:-50,ambitious:-35}[peer?.ruler?.personality]??-35;
  const accepted=!!(peer&&peer.type==='city_state'&&peer.controller===peer.id&&!peer.siege&&routeOpen&&relation(state,city.id,peer.id)>=disposition&&!state.wars.some(war=>war.includes(city.id)&&war.includes(peer.id)));
  if(accepted){peer.treasury+=offer.escrow;const key=[city.id,peer.id].sort().join(':');state.relations[key]=Math.min(100,relation(state,city.id,peer.id)+8)}
  else city.treasury+=offer.escrow;
  const speaker=peer?.type==='city_state'&&peer.controller===peer.id&&!peer.siege&&routeOpen&&peer.ruler?.name&&state.world?.localRulers?.[peer.ruler.id]?.alive!==false?peer.ruler:null;
  if(speaker){campaign.peerContacts||={};campaign.peerContacts[peer.id]={rulerId:speaker.id,name:[...speaker.name],year:state.year,month:state.month,accepted,purpose:'gift'}}
  const name=speaker?.name||['City envoys','城邦使者'];
  state.log.unshift({year:state.year,month:state.month,en:accepted?`${peer.name[0]} received four treasury from ${city.name[0]}; diplomatic trust rose.`:'The city gift was not accepted; four treasury returned to the city.',zh:accepted?`${peer.name[1]}收到${city.name[1]}赠送的四国库，双方信任有所改善。`:'城邦赠礼未获接受，四国库退回本城。'});
  const sent=sendLetter(state,{senderInstitution:city.id,senderFaction:city.id,recipient:city.id,category:'government',priority:'important',source:peer?.theater||city.theater,destination:city.theater,subject:['City gift envoy returned','城邦赠礼使者回报'],body:[accepted?`${name[0]} accepted four treasury. Relations improved; trade and aid still require their own agreements and open routes.`:'The four-treasury gift was not accepted and has returned. The one-treasury courier fee was spent.',accepted?`${name[1]}接受了四国库赠礼，关系改善；贸易和粮援仍须分别达成协议且路线畅通。`:'四国库赠礼未获接受并已退回，一国库使者费用仍已支出。'],options:['acknowledge'],context:{kind:'local_peer_gift_result',polityId:city.id,host:offer.host,accepted,amount:accepted?offer.escrow:0,...(speaker?{rulerId:speaker.id,rulerName:[...speaker.name]}:{})}});
  if(sent.ok){sent.letter.arrival=date(state);sent.letter.delivery='received';sent.letter.senderName=speaker?[...speaker.name]:['City envoys','城邦使者']}
  campaign.peerGiftOffer=null;
 }
 if(campaign.peerFactionOffer&&--campaign.peerFactionOffer.remaining<=0){
  const offer=campaign.peerFactionOffer,peer=localEntity(state,offer.host),routeOpen=!!peer&&peerRouteOpen(state,city,peer);
  const kind=offer.kind||'merchants',cautious=peer?.ruler?.personality==='cautious';
  const accepted=!!(peer&&peer.type==='city_state'&&peer.controller===peer.id&&!peer.siege&&routeOpen&&!(peer.civicCouncil?.support?.until>date(state))&&(peer.civicCouncil?.[kind]??50)>=25&&relation(state,city.id,peer.id)>=(cautious?10:-35)&&!state.wars.some(war=>war.includes(city.id)&&war.includes(peer.id)));
  if(accepted){
   peer.civicCouncil||={merchants:50,guards:50};
   peer.civicCouncil.support={from:city.id,until:date(state)+12,amount:offer.escrow,kind};
   const key=[city.id,peer.id].sort().join(':');state.relations[key]=Math.max(-100,relation(state,city.id,peer.id)-4);
  }else city.treasury+=offer.escrow;
  const speaker=peer?.type==='city_state'&&peer.controller===peer.id&&!peer.siege&&routeOpen&&peer.ruler?.name&&state.world?.localRulers?.[peer.ruler.id]?.alive!==false?peer.ruler:null;
  if(speaker){campaign.peerContacts||={};campaign.peerContacts[peer.id]={rulerId:speaker.id,name:[...speaker.name],year:state.year,month:state.month,accepted,purpose:'faction',faction:kind}}
  const label=kind==='guards'?['guard council','卫队议事派']:['merchant council','商人议事派'];
  state.log.unshift({year:state.year,month:state.month,en:accepted?`${city.name[0]} funded the ${label[0]} in ${peer.name[0]}; its ruler's trust fell.`:`The ${label[0]} mission failed; four treasury returned.`,zh:accepted?`${city.name[1]}资助${peer.name[1]}的${label[1]}，邻邦领袖的信任下降。`:`${label[1]}资助未成，四国库退回。`});
  const influence=kind==='guards'?['defense compact','防卫协约']:['trade proposal','贸易提议'];
  const sent=sendLetter(state,{senderInstitution:city.id,senderFaction:city.id,recipient:city.id,category:'government',priority:'important',source:peer?.theater||city.theater,destination:city.theater,subject:[`${kind==='guards'?'Guard':'Merchant'} council mission returned`,`${label[1]}使者回报`],body:[accepted?`The ${label[0]} used four treasury to advocate a ${influence[0]} for twelve months. Its voice may ease a proposal, but the ruler resents foreign influence and diplomatic trust fell by four. The two-treasury courier fee was spent.`:`The ${label[0]} did not accept support. Four treasury returned; the two-treasury courier fee was spent. No political influence or treaty right was created.`,accepted?`${label[1]}使用四国库，在十二个月内推动${influence[1]}。其影响可能使提议较易获准，但领袖反感外来干预，双方关系下降四点。两国库使者费用已支出。`:`${label[1]}未接受资助。四国库退回、两国库使者费用已支出；未获得政治影响或协约权。`],options:['acknowledge'],context:{kind:'local_peer_faction_result',polityId:city.id,host:offer.host,accepted,faction:kind,amount:accepted?offer.escrow:0,...(speaker?{rulerId:speaker.id,rulerName:[...speaker.name]}:{})}});
  if(sent.ok){sent.letter.arrival=date(state);sent.letter.delivery='received';sent.letter.senderName=speaker?[...speaker.name]:['City envoys','城邦使者']}
  campaign.peerFactionOffer=null;
 }
 if(campaign.peerDefenseOffer&&--campaign.peerDefenseOffer.remaining<=0){
  const peer=localEntity(state,campaign.peerDefenseOffer.host),routeOpen=!!peer&&peerRouteOpen(state,city,peer);
  const needed=peer?peerDefenseTrustNeeded(peer,city.id,state):0;
  const accepted=!!(peer&&peer.type==='city_state'&&peer.controller===peer.id&&!peer.siege&&city.militia>=200&&peer.militia>=300&&peer.food>=6&&routeOpen&&relation(state,city.id,peer.id)>=needed&&!state.wars.some(war=>war.includes(city.id)&&war.includes(peer.id)));
  if(accepted){const expiry=date(state)+24;city.peerDefenseRights||={};peer.peerDefenseRights||={};city.peerDefenseRights[peer.id]=expiry;peer.peerDefenseRights[city.id]=expiry}
  const speaker=peer?.type==='city_state'&&peer.controller===peer.id&&!peer.siege&&routeOpen&&peer.ruler?.name&&state.world?.localRulers?.[peer.ruler.id]?.alive!==false?peer.ruler:null;
  if(speaker){campaign.peerContacts||={};campaign.peerContacts[peer.id]={rulerId:speaker.id,name:[...speaker.name],year:state.year,month:state.month,accepted,purpose:'defense'}}
  state.log.unshift({year:state.year,month:state.month,en:accepted?`${city.name[0]} and ${peer.name[0]} agreed to a two-year local defense compact.`:'The neighboring city did not conclude a local defense compact.',zh:accepted?`${city.name[1]}与${peer.name[1]}订立两年地方防卫协约。`:'邻近城邦未订立地方防卫协约。'});
  const sent=sendLetter(state,{senderInstitution:city.id,senderFaction:city.id,recipient:city.id,category:'government',priority:'important',source:peer?.theater||city.theater,destination:city.theater,subject:['City defense envoy returned','城邦防卫使者回报'],body:[accepted?`${speaker?.name?.[0]||peer.name[0]} accepted a two-year local defense compact. A free allied city may send finite food and, where military passage is lawful, militia to a city under siege. The pact grants no theater title or general military access.`:'The neighboring city did not accept the defense compact. The five-treasury envoy cost was spent; no protection right was created.',accepted?`${speaker?.name?.[1]||peer.name[1]}接受两年地方防卫协约。自由的盟友城邦可向被围城邦提供有限粮食，并在军事通行合法时派遣民兵。协约不授予战区法理权或一般军事通行权。`:'邻近城邦未接受防卫协约。五国库使者费用已支出，未产生庇护权。'],options:['acknowledge'],context:{kind:'local_peer_defense_result',polityId:city.id,host:campaign.peerDefenseOffer.host,accepted,...(speaker?{rulerId:speaker.id,rulerName:[...speaker.name]}:{})}});
  if(sent.ok){sent.letter.arrival=date(state);sent.letter.delivery='received';sent.letter.senderName=speaker?[...speaker.name]:['City envoys','城邦使者']}
  campaign.peerDefenseOffer=null;
 }
 if(campaign.protectionOffer&&--campaign.protectionOffer.remaining<=0){
  const host=campaign.protectionOffer.host,capacity=state.armies.filter(army=>army.owner===host&&army.men>0).reduce((sum,army)=>sum+army.men,0);
  const plan=campaign.protectionOffer.plan??'ordinary';
  const provisioned=plan==='ordinary'||plan==='grain'&&state.factions[host]?.food>=10&&localTradeOpen(state,city,host);
  const accepted=provisioned&&!city.siege&&hostOf(state,city)===host&&city.controller===city.id&&!city.overlord&&state.factions[host]?.treasury>=10&&state.factions[host]?.stability>=45&&capacity>=city.militia*2&&relation(state,city.id,host)>=-35&&!state.wars.some(war=>war.includes(city.id)&&war.includes(host));
  if(accepted){signLocalProtection(state,city,host,'city_petition',plan);state.log.unshift({year:state.year,month:state.month,en:`${FACTIONS[host]?.short[0]||host} accepted protection of ${city.name[0]}; the city retains self-government.`,zh:`${FACTIONS[host]?.short[1]||host}接受庇护${city.name[1]}；城邦继续自治。`})}
  else state.log.unshift({year:state.year,month:state.month,en:'The city protection request was declined.',zh:'城邦庇护请求被拒绝。'});
  reportOffer(state,city,host,'protection',accepted);
  campaign.protectionOffer=null;
 }
 if(campaign.independenceOffer&&--campaign.independenceOffer.remaining<=0){
  const host=campaign.independenceOffer.host,hostForce=state.armies.filter(army=>army.owner===host&&army.region===city.theater&&army.men>0).reduce((sum,army)=>sum+army.men,0);
  const cityForce=city.militia+state.armies.filter(army=>army.owner===city.id&&army.region===city.theater&&army.men>0).reduce((sum,army)=>sum+army.men,0);
  const trustNeeded={travel:10,beginner:15,standard:25,hard:35,expert:45}[state.difficulty]??25;
  // After a failed delivery the city can cite the unmet obligation.
  const grievance=city.protection?.lastSettlement?.status==='undelivered'?5:0;
  const consent=relation(state,city.id,host)>=trustNeeded-grievance&&f.stability>=55;
  const cannotEnforce=hostOf(state,city)!==host&&hostForce<cityForce*.6;
  const accepted=city.controller===city.id&&city.overlord===host&&!!state.factions[host]&&!state.wars.some(war=>war.includes(city.id)&&war.includes(host))&&(consent||cannotEnforce);
  if(accepted){releaseLocalProtection(state,city,'release');state.log.unshift({year:state.year,month:state.month,en:`${city.name[0]} gained independence by agreement with ${FACTIONS[host]?.short[0]||host}; annual tribute ended.`,zh:`${city.name[1]}经${FACTIONS[host]?.short[1]||host}同意恢复独立；年度贡金停止。`})}
  else {const key=[city.id,host].sort().join(':');state.relations[key]=Math.max(-100,relation(state,city.id,host)-3);state.log.unshift({year:state.year,month:state.month,en:'The city independence petition was declined.',zh:'城邦独立请愿遭拒。'})}
  reportOffer(state,city,host,'independence',accepted);
  campaign.independenceOffer=null;
 }
 if(city.lastTrade?.year===state.year&&city.lastTrade?.month===state.month)campaign.tradeCompleted+=city.lastTrade.count||1;
 if(state.month%3===0)for(const [peerId,until] of Object.entries(city.peerTradeRights||{})){
  const peer=localEntity(state,peerId),reserve=peer&&Math.max(4,Math.ceil((peer.population||3000)/3000));
  if(!peer||until<=date(state)||peer.controller!==peer.id||peer.siege||peer.food-2<reserve||city.treasury<3||!peerRouteOpen(state,city,peer)||state.wars.some(war=>war.includes(city.id)&&war.includes(peer.id)))continue;
  peer.food-=2;peer.treasury+=3;city.treasury-=3;city.food+=2;
  campaign.tradeCompleted++;
  state.log.unshift({year:state.year,month:state.month,en:`${city.name[0]} bought 2 food from ${peer.name[0]} for 3 treasury.`,zh:`${city.name[1]}向${peer.name[1]}支付3国库，购得2粮食。`});
 }
 f.treasury=city.treasury;f.food=city.food;
 f.manpower=Math.min(Math.floor(city.population*.12),f.manpower+Math.max(5,Math.floor(city.population/800)));
 if(campaign.survived>=24&&campaign.tradeCompleted>0&&f.treasury>=0&&f.food>=4&&f.stability>=45&&!state.victory){state.victory=true;state.log.unshift({year:state.year,month:state.month,en:'The city council secured two years of autonomy and a working trade compact. The campaign may continue.',zh:'城邦议会维持两年自治，并建立有效贸易协定；战役仍可继续。'})}
 state.log=state.log.slice(0,80);
 return state;
}
