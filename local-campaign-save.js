import {FACTIONS,ROUTES} from './data.js?v=world-main-merge-1';
import {validGrainCompacts} from './local-polities.js';
import {validLocalProtection} from './local-protection.js';
import {validLocalCounteroffers} from './local-court-visits.js';
import {validDistantCampaign} from './distant-campaign.js';
import {validSouthernPost} from './southern-route.js';
import {validFootholdProjectMaterials,validForwardPost} from './foothold.js';
import {validVillageProjectMaterials,validEstateBudget} from './local-villages.js';
import {validPublicWorksTeams} from './cursus-honorum.js?v=world-main-merge-1';
import {validCampPurchase,validLandSupplyCargo,validSeaSupplyCargo,validSeaSupplyPlan,validLandSupplyPlan} from './expedition-supply.js';
import {validControlScoutRoutes} from './control-intelligence.js?v=world-main-merge-1';
import {validScholarlyJourneys} from './personal-diplomacy.js?v=world-main-merge-1';
import {validLocalGuideMissions} from './local-guides.js';
import {validAutonomousLocalScouts} from './autonomous-local-scouts.js';
import {validNeighborIntroductions} from './neighbor-introductions.js';
import {COMMERCIAL_CARGO_GOODS,COMMERCIAL_IMPORT_FOCI} from './commercial-league-goods.js';
import {validLocalCityMarket} from './local-city-markets.js';
import {TRADITIONS} from './religious-demographics.js';
import {validMunicipalAccords} from './municipal-accord.js';
import {validateRelief} from './town-relief.js';
import {validateLiving} from './living.js';
import {validRestitutionConferences} from './three-court-settlement.js';
import {validLocalLeagues} from './local-leagues.js';
import {validLocalLeagueGovernance} from './local-league-governance.js';

export function validPlayableCampaign(data){
 if(!data||typeof data.player!=='string'||!data.player||!Array.isArray(data.regions)||!data.regions.length||!Array.isArray(data.armies)||!data.factions||!Object.hasOwn(data.factions,data.player))return false;
 if(data.armies.some(army=>!validCampPurchase(data,army)||!validLandSupplyCargo(data,army)||!validSeaSupplyCargo(data,army)||!validSeaSupplyPlan(army)||!validLandSupplyPlan(army)))return false;
 if(!validGrainCompacts(data)||!validLocalProtection(data)||!validLocalCounteroffers(data)||!validControlScoutRoutes(data)||!validScholarlyJourneys(data)||!validLocalGuideMissions(data)||!validAutonomousLocalScouts(data)||!validNeighborIntroductions(data))return false;
 if(data.armies.some(army=>{
  if(!validDistantCampaign(data,army)||!validSouthernPost(data,army)||!validForwardPost(data,army))return true;
  const order=army?.expedition,loads=order?.stagingAutoLoad;
  if(order?.homeRoadTarget!==undefined&&(typeof order.homeRoadTarget!=='string'||
    !Object.hasOwn(data.factions,order.homeRoadTarget)||!Array.isArray(order.nodes)||
    order.nodes.length<3||order.nodes.at(-1)!==order.destination))return true;
  return loads!==undefined&&(!Array.isArray(loads)||!Array.isArray(order.nodes)||!Array.isArray(order.stagingStops)
   ||loads.length>data.regions.length||new Set(loads).size!==loads.length
   ||loads.some(id=>typeof id!=='string'||!order.stagingStops.includes(id)||!order.nodes.slice(1,-1).includes(id)));
 }))return false;
 try{validateLiving(data);if(!validateRelief(data)||!validMunicipalAccords(data))return false}catch{return false}
 if(!validRestitutionConferences(data)||!validLocalLeagues(data)||!validLocalLeagueGovernance(data)||!validPublicWorksTeams(data))return false;
 if(data.regions.some(region=>region?.ungarrisonedMonths!==undefined&&(!Number.isInteger(region.ungarrisonedMonths)||region.ungarrisonedMonths<0||region.ungarrisonedMonths>6)))return false;
 const sites=data.regions.flatMap(region=>Array.isArray(region?.localEntities)?region.localEntities:[]),siteIds=new Set(sites.filter(site=>site?.type==='city_state'&&typeof site.id==='string').map(site=>site.id));
 const tradeSiteIds=new Set(sites.filter(site=>typeof site?.id==='string'&&(site.type==='city_state'||['microstate','tribe'].includes(site.type)&&(site.procedural||site.historical)&&Number.isInteger(site.population)&&Number.isInteger(site.strategy))).map(site=>site.id));
 const current=data.year*12+data.month;
 const validActingCoordinator=league=>league.actingLeader===undefined&&league.actingSince===undefined||league.actingLeader===true&&Number.isInteger(league.actingSince?.year)&&Number.isInteger(league.actingSince?.month)&&league.actingSince.month>=1&&league.actingSince.month<=12&&league.actingSince.year*12+league.actingSince.month<=current&&(league.status!=='active'||league.parties?.includes(league.leader));
 if(sites.some(site=>site?.marketGoods!==undefined&&(site.type!=='city_state'||!validLocalCityMarket(site.marketGoods,current))))return false;
 if(sites.some(site=>{
  return [[site?.npcPeerDefenseOffer,tradeSiteIds],[site?.npcPeerTradeOffer,tradeSiteIds],[site?.npcPeerFactionOffer,siteIds]].some(([npc,allowed])=>npc!=null&&(!allowed.has(site.id)||Array.isArray(npc)||typeof npc!=='object'||typeof npc.host!=='string'||npc.host===site.id||!allowed.has(npc.host)||!Number.isInteger(npc.remaining)||npc.remaining<1||npc.remaining>2||!Number.isInteger(npc.lastAdvancedAt)||!Number.isInteger(data.year)||!Number.isInteger(data.month)||data.month<1||data.month>12||npc.lastAdvancedAt<current-2||npc.lastAdvancedAt>current||npc===site.npcPeerFactionOffer&&(!['merchants','guards'].includes(npc.kind)||npc.escrow!==4)));
 }))return false;
 if(sites.some(site=>{const rights=site?.peerDefenseRights;return rights!=null&&(!tradeSiteIds.has(site.id)||Array.isArray(rights)||typeof rights!=='object'||Object.entries(rights).length>30||Object.entries(rights).some(([id,until])=>id===site.id||!tradeSiteIds.has(id)||!Number.isInteger(until)||until>current+24))}))return false;
 if(sites.some(site=>{const aid=site?.siege?.defenseAidFrom;return aid!=null&&(!Array.isArray(aid)||aid.length>30||new Set(aid).size!==aid.length||aid.some(id=>typeof id!=='string'||!tradeSiteIds.has(id)))}))return false;
 if(sites.some(site=>{const recent=site?.lastDefenseAid;return recent!=null&&(Array.isArray(recent)||typeof recent!=='object'||!tradeSiteIds.has(recent.peerId)||recent.peerId===site.id||recent.food!==2||!Number.isInteger(recent.soldiers)||recent.soldiers<0||recent.soldiers>200||!Number.isInteger(recent.year)||!Number.isInteger(recent.month)||recent.month<1||recent.month>12||recent.year*12+recent.month>current)}))return false;
 if(sites.some(site=>site?.npcPeerFactionOffer&&[site.npcPeerDefenseOffer,site.npcPeerTradeOffer].some(Boolean)))return false;
 if(sites.some(site=>site?.lastNpcFactionAt!==undefined&&(site.type!=='city_state'||!Number.isInteger(site.lastNpcFactionAt)||site.lastNpcFactionAt>current)))return false;
 if(sites.some(site=>{const outcome=site?.lastNpcFactionOutcome;return outcome!==undefined&&(site.type!=='city_state'||!outcome||!siteIds.has(outcome.host)||outcome.host===site.id||!['merchants','guards'].includes(outcome.kind)||typeof outcome.accepted!=='boolean'||outcome.amount!==(outcome.accepted?4:0)||!Number.isInteger(outcome.year)||!Number.isInteger(outcome.month)||outcome.month<1||outcome.month>12||outcome.year*12+outcome.month>current)}))return false;
 if(sites.filter(site=>site?.type==='city_state').some(site=>{const council=site.civicCouncil;if(council==null)return false;const support=council.support;return Array.isArray(council)||!Number.isInteger(council.merchants)||council.merchants<0||council.merchants>100||council.guards!==100-council.merchants||support!=null&&(Array.isArray(support)||typeof support!=='object'||!siteIds.has(support.from)||support.from===site.id||support.amount!==4||!['merchants','guards'].includes(support.kind??'merchants')||!Number.isInteger(support.until)||support.until>current+12)}))return false;
 const regionIds=new Set(data.regions.map(region=>region?.id));
 for(const site of sites){
  const charter=site?.wilderness?.charter;
  if(charter!==undefined&&(!site.proceduralWilderness||!charter||Array.isArray(charter)||!siteIds.has(charter.actor)||!Object.hasOwn(data.factions,charter.host)||charter.host===charter.actor||!Number.isInteger(charter.until)||charter.until>current+24))return false;
  if(site?.foothold?.project && !validFootholdProjectMaterials(site.foothold.project))return false;
  if(site?.foothold?.isolationMonths!==undefined&&(!Number.isInteger(site.foothold.isolationMonths)||site.foothold.isolationMonths<0||site.foothold.isolationMonths>3))return false;
  if(!validEstateBudget(site))return false;
  if(site?.village?.project && !validVillageProjectMaterials(site.village.project))return false;
  const shipments=site?.foothold?.shipments;
  if(shipments===undefined)continue;
  if(!Array.isArray(shipments))return false;
  for(const shipment of shipments){
   if(shipment?.leg===undefined&&shipment?.legRemaining===undefined)continue;
   const route=shipment?.route;
   if(!Array.isArray(route)||!route.length||route.length>data.regions.length||route.at(-1)!==site.theater||route.some(id=>!regionIds.has(id))||route.some((id,i)=>i>0&&!ROUTES.some(([a,b])=>a===id&&b===route[i-1]||b===id&&a===route[i-1]))||shipment.owner!==site.foothold.owner||!Number.isInteger(shipment.food)||shipment.food<1||shipment.food>48||!Number.isInteger(shipment.remaining)||shipment.remaining<1||!Number.isInteger(shipment.blockedMonths)||shipment.blockedMonths<0||shipment.blockedMonths>2||!Number.isInteger(shipment.leg)||shipment.leg<0||shipment.leg>=route.length||route.length>1&&shipment.leg>=route.length-1||!Number.isInteger(shipment.legRemaining)||shipment.legRemaining<1||shipment.legRemaining>5)return false;
  }
 }
 if(Array.isArray(data.coalitions)&&data.coalitions.some(c=>c?.kind==='confederal'&&c.charter?.quarterlyDues!==undefined&&(!Number.isInteger(c.charter.quarterlyDues)||c.charter.quarterlyDues<0||c.charter.quarterlyDues>3)))return false;
 if(Array.isArray(data.world?.coalitionMotions)&&data.world.coalitionMotions.some(m=>m?.kind==='dues'&&(!Number.isInteger(m.quarterlyDues)||m.quarterlyDues<0||m.quarterlyDues>3||!Number.isInteger(m.previousQuarterlyDues)||m.previousQuarterlyDues<0||m.previousQuarterlyDues>3)))return false;
 if(data.world?.commercialLeagues!==undefined){
  if(!Array.isArray(data.world.commercialLeagues))return false;
  for(const league of data.world.commercialLeagues){
   if(!league||!validActingCoordinator(league))return false;
   if(league?.charter?.quarterlyDues!==undefined&&(!Number.isInteger(league.charter.quarterlyDues)||league.charter.quarterlyDues<0||league.charter.quarterlyDues>3))return false;
   if(league?.duesArrears!==undefined&&(typeof league.duesArrears!=='object'||league.duesArrears===null||Array.isArray(league.duesArrears)||Object.entries(league.duesArrears).some(([id,amount])=>!league.parties?.includes(id)||!Number.isInteger(amount)||amount<0||amount>24)))return false;
   if(league?.importFocus!==undefined&&(typeof league.importFocus!=='object'||league.importFocus===null||Array.isArray(league.importFocus)||Object.entries(league.importFocus).some(([member,focus])=>!league.parties?.includes(member)||!COMMERCIAL_IMPORT_FOCI.includes(focus))))return false;
   if(league?.transfers==null)continue;
   if(!Array.isArray(league.transfers)||league.transfers.length>80)return false;
   for(const cargo of league.transfers){
    const material=COMMERCIAL_CARGO_GOODS.includes(cargo?.commodity);
    if(!cargo||typeof cargo!=='object'||Array.isArray(cargo)||!Object.hasOwn(data.factions,cargo.from)||!Object.hasOwn(data.factions,cargo.to)||cargo.from===cargo.to||!(material?Array.isArray(cargo.route)&&cargo.quantity===1&&cargo.food===undefined&&cargo.origin===cargo.route[0]&&cargo.destination===cargo.route.at(-1)&&Number.isInteger(cargo.price)&&cargo.price>=1&&cargo.price<=30:cargo.commodity===undefined&&cargo.food===3&&cargo.price===2)||!Number.isInteger(cargo.year)||!Number.isInteger(cargo.month)||cargo.month<1||cargo.month>12)return false;
    if(cargo.status===undefined){if(material||cargo.transport!==1)return false;continue} // Earlier releases stored completed transfers without a status.
    const path=cargo.route;
    if(!['transit','delivered','lost'].includes(cargo.status)||!Number.isInteger(cargo.transport)||cargo.transport<1||cargo.transport>30||!Number.isInteger(cargo.remaining)||cargo.remaining<0||cargo.remaining>72||cargo.status==='transit'&&cargo.remaining<1||!Number.isInteger(cargo.blockedMonths)||cargo.blockedMonths<0||cargo.blockedMonths>3||!Number.isInteger(cargo.lastAdvancedAt)||cargo.lastAdvancedAt>current||!Array.isArray(path)||path.length<2||path.length>data.regions.length||new Set(path).size!==path.length||path.some(id=>!regionIds.has(id))||path.some((id,i)=>i>0&&!ROUTES.some(([a,b])=>a===id&&b===path[i-1]||b===id&&a===path[i-1])))return false;
    if(cargo.leg!==undefined||cargo.legRemaining!==undefined){
     if(!Number.isInteger(cargo.leg)||cargo.leg<0||cargo.leg>=path.length||!Number.isInteger(cargo.legRemaining)||cargo.legRemaining<0||cargo.legRemaining>4||cargo.status==='transit'&&(cargo.leg>=path.length-1||cargo.legRemaining<1)||cargo.status==='delivered'&&(cargo.leg!==path.length-1||cargo.legRemaining!==0))return false;
    }
   }
  }
 }
 if(data.world?.commercialLeagueMotions!==undefined){
  if(!Array.isArray(data.world.commercialLeagueMotions)||data.world.commercialLeagueMotions.length>80)return false;
  for(const m of data.world.commercialLeagueMotions)if(!m||!Number.isInteger(m.id)||typeof m.leagueId!=='string'||!['admission','leadership','expulsion','dissolution','dues'].includes(m.kind)||!['voting','passed','rejected','lapsed'].includes(m.status)||!Object.hasOwn(data.factions,m.sponsor)||!Object.hasOwn(data.factions,m.target)||!Array.isArray(m.electorate)||m.electorate.length<3||m.electorate.length>5||new Set(m.electorate).size!==m.electorate.length||m.electorate.some(id=>!Object.hasOwn(data.factions,id))||!Number.isInteger(m.noticeAt)||!Number.isInteger(m.closesAt)||m.closesAt!==m.noticeAt+3||m.kind==='dues'&&(m.target!==m.sponsor||!Number.isInteger(m.quarterlyDues)||m.quarterlyDues<0||m.quarterlyDues>3||!Number.isInteger(m.previousQuarterlyDues)||m.previousQuarterlyDues<0||m.previousQuarterlyDues>3))return false;
 }
 if(data.world?.culturalLeagues!==undefined){
  if(!Array.isArray(data.world.culturalLeagues)||data.world.culturalLeagues.length>100)return false;
  for(const c of data.world.culturalLeagues){
   if(!c||!validActingCoordinator(c))return false;
   if(!c||typeof c.id!=='string'||!c.id.startsWith('cultural:')||typeof c.name!=='string'||c.name.length>48||!Object.hasOwn(TRADITIONS,c.tradition)||!Array.isArray(c.parties)||c.parties.length<2||c.parties.length>5||new Set(c.parties).size!==c.parties.length||c.parties.some(id=>!Object.hasOwn(data.factions,id))||!Number.isInteger(c.reserve)||c.reserve<0||c.reserve>1000||!Number.isInteger(c.cohesion)||c.cohesion<0||c.cohesion>100||!['active','dissolved'].includes(c.status))return false;
   for(const [key,max] of [['motions',30],['admissions',100],['departures',100],['disagreements',100],['exchanges',24]])if(c[key]!==undefined&&(!Array.isArray(c[key])||c[key].length>max))return false;
   if(c.financialCommitments!==undefined&&(typeof c.financialCommitments!=='object'||c.financialCommitments===null||Array.isArray(c.financialCommitments)||Object.entries(c.financialCommitments).some(([id,amount])=>!c.parties.includes(id)||!Number.isInteger(amount)||amount<0||amount>100)))return false;
   if(c.duesArrears!==undefined&&(typeof c.duesArrears!=='object'||c.duesArrears===null||Array.isArray(c.duesArrears)||Object.entries(c.duesArrears).some(([id,amount])=>!c.parties.includes(id)||!Number.isInteger(amount)||amount<0||amount>24)))return false;
   if(c.charter?.dues!==undefined&&(!Number.isInteger(c.charter.dues)||c.charter.dues<0||c.charter.dues>3))return false;
  }
 }
 if(data.world?.culturalLeagueOffers!==undefined){
  if(!Array.isArray(data.world.culturalLeagueOffers)||data.world.culturalLeagueOffers.length>100)return false;
  for(const o of data.world.culturalLeagueOffers)if(!o||!Number.isInteger(o.id)||!Object.hasOwn(data.factions,o.leader)||!Array.isArray(o.members)||o.members.length!==2||o.members.some(id=>!Object.hasOwn(data.factions,id))||!Object.hasOwn(TRADITIONS,o.tradition)||!Number.isInteger(o.remaining)||o.remaining<0||o.remaining>6||!['pending','accepted','refused','no_reply','lapsed'].includes(o.status))return false;
 }
 if(data.world?.culturalLeagueMotions!==undefined){
  if(!Array.isArray(data.world.culturalLeagueMotions)||data.world.culturalLeagueMotions.length>80)return false;
  for(const m of data.world.culturalLeagueMotions)if(!m||!Number.isInteger(m.id)||typeof m.leagueId!=='string'||!['admission','leadership','expulsion','dissolution','dues'].includes(m.kind)||!['voting','passed','rejected','lapsed'].includes(m.status)||!Object.hasOwn(data.factions,m.sponsor)||!Object.hasOwn(data.factions,m.target)||!Array.isArray(m.electorate)||m.electorate.length<3||m.electorate.length>5||new Set(m.electorate).size!==m.electorate.length||m.electorate.some(id=>!Object.hasOwn(data.factions,id))||!Number.isInteger(m.noticeAt)||!Number.isInteger(m.closesAt)||m.closesAt!==m.noticeAt+3||m.kind==='dues'&&(m.target!==m.sponsor||!Number.isInteger(m.dues)||m.dues<0||m.dues>3||!Number.isInteger(m.previousDues)||m.previousDues<0||m.previousDues>3))return false;
 }
 if(data.world?.culturalLeagueAdmissions!==undefined){
  if(!Array.isArray(data.world.culturalLeagueAdmissions)||data.world.culturalLeagueAdmissions.length>100)return false;
  for(const x of data.world.culturalLeagueAdmissions)if(!x||!Number.isInteger(x.id)||typeof x.leagueId!=='string'||!Object.hasOwn(data.factions,x.leader)||!Object.hasOwn(data.factions,x.target)||!['pending','accepted','refused','no_reply','lapsed'].includes(x.status)||!Number.isInteger(x.remaining)||x.remaining<0||x.remaining>6||!Number.isInteger(x.sent?.year)||!Number.isInteger(x.sent?.month)||x.sent.month<1||x.sent.month>12)return false;
 }
 // Main now allows several established court starts. Keep those saves valid;
 // only a generated local-city campaign needs the extra site and envoy checks.
 if(data.scenario!=='local_city')return true;
 if(data.localCampaign?.id!==data.player||data.scenario!=='local_city'||!data.regions.some(region=>region.localEntities?.some(entity=>entity.id===data.player&&entity.type==='city_state'&&(entity.procedural||entity.id==='massilia'&&entity.historical&&entity.ruler?.fictional))))return false;
 // A court can dissolve while an already-paid envoy is travelling. Its
 // historical recipient remains valid in the save even without a live court.
 const validOffer=(offer,max)=>offer==null||!Array.isArray(offer)&&typeof offer==='object'&&typeof offer.host==='string'&&offer.host!==data.player&&Object.hasOwn(FACTIONS,offer.host)&&Number.isInteger(offer.remaining)&&offer.remaining>=1&&offer.remaining<=max;
 const peerOffer=data.localCampaign.peerTradeOffer;
 const validPeer=peerOffer==null||!Array.isArray(peerOffer)&&typeof peerOffer==='object'&&typeof peerOffer.host==='string'&&peerOffer.host!==data.player&&data.regions.some(region=>region.localEntities?.some(entity=>entity.id===peerOffer.host&&entity.type==='city_state'))&&Number.isInteger(peerOffer.remaining)&&peerOffer.remaining>=1&&peerOffer.remaining<=2;
 const aidOffer=data.localCampaign.peerAidOffer;
 const validAid=aidOffer==null||!Array.isArray(aidOffer)&&typeof aidOffer==='object'&&typeof aidOffer.host==='string'&&aidOffer.host!==data.player&&data.regions.some(region=>region.localEntities?.some(entity=>entity.id===aidOffer.host&&entity.type==='city_state'))&&Number.isInteger(aidOffer.remaining)&&aidOffer.remaining>=1&&aidOffer.remaining<=2;
 const giftOffer=data.localCampaign.peerGiftOffer;
 const validGift=giftOffer==null||!Array.isArray(giftOffer)&&typeof giftOffer==='object'&&typeof giftOffer.host==='string'&&giftOffer.host!==data.player&&data.regions.some(region=>region.localEntities?.some(entity=>entity.id===giftOffer.host&&entity.type==='city_state'))&&Number.isInteger(giftOffer.remaining)&&giftOffer.remaining>=1&&giftOffer.remaining<=2&&giftOffer.escrow===4;
 const defenseOffer=data.localCampaign.peerDefenseOffer;
 const validDefense=defenseOffer==null||!Array.isArray(defenseOffer)&&typeof defenseOffer==='object'&&typeof defenseOffer.host==='string'&&defenseOffer.host!==data.player&&data.regions.some(region=>region.localEntities?.some(entity=>entity.id===defenseOffer.host&&entity.type==='city_state'))&&Number.isInteger(defenseOffer.remaining)&&defenseOffer.remaining>=1&&defenseOffer.remaining<=2;
 const factionOffer=data.localCampaign.peerFactionOffer;
 const validFaction=factionOffer==null||!Array.isArray(factionOffer)&&typeof factionOffer==='object'&&typeof factionOffer.host==='string'&&factionOffer.host!==data.player&&data.regions.some(region=>region.localEntities?.some(entity=>entity.id===factionOffer.host&&entity.type==='city_state'))&&Number.isInteger(factionOffer.remaining)&&factionOffer.remaining>=1&&factionOffer.remaining<=2&&factionOffer.escrow===4&&(factionOffer.kind===undefined||['merchants','guards'].includes(factionOffer.kind));
 const cooldown=data.localCampaign.peerAidCooldown;
 const validCooldown=cooldown==null||!Array.isArray(cooldown)&&typeof cooldown==='object'&&Object.entries(cooldown).length<=30&&Object.entries(cooldown).every(([id,until])=>data.regions.some(region=>region.localEntities?.some(entity=>entity.id===id&&entity.type==='city_state'))&&Number.isInteger(until)&&until>=data.localCampaign.startedAt&&until<=data.year*12+data.month+12);
 const giftCooldown=data.localCampaign.peerGiftCooldown;
 const validGiftCooldown=giftCooldown==null||!Array.isArray(giftCooldown)&&typeof giftCooldown==='object'&&Object.entries(giftCooldown).length<=30&&Object.entries(giftCooldown).every(([id,until])=>data.regions.some(region=>region.localEntities?.some(entity=>entity.id===id&&entity.type==='city_state'))&&Number.isInteger(until)&&until>=data.localCampaign.startedAt&&until<=data.year*12+data.month+12);
 const contacts=data.localCampaign.peerContacts;
 const validContacts=contacts==null||!Array.isArray(contacts)&&typeof contacts==='object'&&Object.entries(contacts).length<=30&&Object.entries(contacts).every(([id,record])=>{
  const peer=data.regions.flatMap(region=>region.localEntities||[]).find(entity=>entity.id===id&&entity.type==='city_state');
  return peer&&record&&!Array.isArray(record)&&typeof record.rulerId==='string'&&data.world?.localRulers?.[record.rulerId]?.polityId===id&&Array.isArray(record.name)&&record.name.length===2&&record.name.every(value=>typeof value==='string'&&value.length>0&&value.length<=80)&&Number.isInteger(record.year)&&Number.isInteger(record.month)&&record.month>=1&&record.month<=12&&record.year*12+record.month<=data.year*12+data.month&&typeof record.accepted==='boolean'&&(record.purpose===undefined||['aid','gift','defense','faction'].includes(record.purpose))&&(record.faction===undefined||record.purpose==='faction'&&['merchants','guards'].includes(record.faction));
 });
 const validRights=sites.every(site=>{
  const rights=site.peerDefenseRights;
  if(rights!=null&&(Array.isArray(rights)||typeof rights!=='object'||Object.entries(rights).length>30||Object.entries(rights).some(([id,until])=>id===site.id||!tradeSiteIds.has(id)||!Number.isInteger(until)||until>data.year*12+data.month+24)))return false;
  const aid=site.siege?.defenseAidFrom;
  if(aid!=null&&(!Array.isArray(aid)||aid.length>30||new Set(aid).size!==aid.length||aid.some(id=>typeof id!=='string'||!tradeSiteIds.has(id))))return false;
  const recent=site.lastDefenseAid;
  return recent==null||!Array.isArray(recent)&&typeof recent==='object'&&tradeSiteIds.has(recent.peerId)&&recent.peerId!==site.id&&recent.food===2&&Number.isInteger(recent.soldiers)&&recent.soldiers>=0&&recent.soldiers<=200&&Number.isInteger(recent.year)&&Number.isInteger(recent.month)&&recent.month>=1&&recent.month<=12&&recent.year*12+recent.month<=data.year*12+data.month;
 });
 const offers=[data.localCampaign.tradeOffer,peerOffer,aidOffer,giftOffer,defenseOffer,factionOffer,data.localCampaign.protectionOffer,data.localCampaign.independenceOffer];
 return validOffer(offers[0],2)&&validPeer&&validAid&&validGift&&validDefense&&validFaction&&validCooldown&&validGiftCooldown&&validContacts&&validRights&&validOffer(offers[6],3)&&validOffer(offers[7],2)&&offers.filter(Boolean).length<=1;
}
