import {campaignMonthIndex,campaignMonthsBetween,intelligenceAge,observationIndex} from './campaign-calendar.js';
import {sellReserveGrain} from './reserve-grain.js?v=20261226h';
import {fundCivicRelief,emergencyReleasePlan,emergencyRelease} from './civic-relief.js?v=20261226j';
import {moraleAfterLoss,DESERTION_MONTH,DESERTION_PERCENT} from './morale.js';
import {advancePersonalDiplomacy,personalDiplomaticCredit} from './personal-diplomacy.js?v=20261213';
import {initializeGovernments,advanceGovernments,deriveGovernment} from './governance.js?v=20261213';
import {REGIONS, ROUTES, FACTIONS, INITIAL_ARMIES} from './data.js?v=20261213';
import {initializeWorld,OPENING_LEADERS,CHARACTER_CATALOG} from './characters.js?v=20261213';
import {queueMission,advanceOperations,advanceAgentRequests,advanceCharacters,advanceMissingCommanders,advanceDisputes,battlefieldWound,commandFactor,linkCommanders,relieveIncapacitatedCommanders,publicLeaderClaim,addReport,observeArmies,reportedClaimants,supportClaimant,refreshReportConfidence} from './character-system.js?v=20261213';
import {advanceOffices,officeEffects,governorLoyaltyEffect} from './office-system.js?v=20261213';
import {advanceConspiracies} from './conspiracies.js?v=20261213';
import {recruitmentQuote,replacementLevy} from './recruitment.js?v=20261224n';
export {recruitmentQuote};
import {IDEAS,MATERIALS,BUILDINGS,PUBLIC_WORKS_BUILDINGS,restoreIdeaSlots,initializeDevelopment,advanceDevelopment,activeEffects,localBuildingEffects,citizenRegistrationSite,merchantPatronagePorts,settleGranaryReserves,isolatedGrainDemands,consumeIsolatedGrain,migrateGranaryReserves,knowledgeTrade,sellKnowledge,proposeKnowledgeSale,proposeKnowledgePurchase,acceptKnowledgePurchase,declineKnowledgePurchase,acceptKnowledgeOffer,declineKnowledgeOffer,exchangeKnowledge,proposeKnowledgeExchange,acceptKnowledgeExchange,declineKnowledgeExchange,knowledgeAgreementCheck,proposeKnowledgeAgreement,negotiateKnowledgeAgreement,acceptKnowledgeAgreement,declineKnowledgeAgreement,cancelKnowledgeAgreement,scholarVisitCheck,inviteForeignScholars,acceptScholarVisit,declineScholarVisit,researchInnovation,researchTerms,adoptIdea,ideaAdoptionPlan,ideaCompatibility,ideaSlotExpansionCheck,removeIdea,cancelIdeaAdoption,expandIdeaSlot,startConstruction,constructionCheck,purchaseMaterials} from './development.js?v=20261228h';
import {initializeReports,recordEvent,recordControl,recordBattle,recordSiege,recordMovement,recordDiplomacy,recordRebellion,updateObjectives,beginBriefing,finishBriefing} from './campaign-reports.js?v=20261215a';
import {advanceRecon,assessment,marchAssessment,intelAtContact,sendScouts,probePositions,reconReports,latestRecon,requestReinforcements} from './reconnaissance.js?v=20261228k';
import {grandRegionsFrom,GRAND_ROUTES,migrateEasternSites} from './grand-map-data.js?v=20261231';
import {grandAdjacent,grandRoute,embarkationBlock,edgeMonths,armySupply,supplyNetwork,advanceOperationalState,encircled,flankFactor,canEmbark,supplyBottlenecks,strategicRetreat} from './grand-operations.js?v=20261213';
import {HOME_CULTURE,initializeLocalSociety,faithSatisfaction,advanceDemography,advanceReligion,setReligiousPolicy,productiveEstateRegion,provincialRitesCredit,foodShortageTier} from './local-society.js?v=20261217c';
import {initializeFigures,advanceFigures} from './great-figures.js?v=20261225i';
import {extractionReserve,coastalExtraction,mobilizeFleet,fleetReturnMonths,fleetUpkeepDue,reliefSquadron,orderFleet,initializeNaval,advanceNaval,landingCover,commitArmyTransport,cancelArmyTransport,finishArmyTransport,reconcileActiveTransports,reportedTransportDanger} from './naval.js?v=20261228p';
import {initializeAchievements,evaluateAchievements,endCampaign} from './achievement-system.js?v=20261227i';
import {militaryResult,settlementEligible,settlementAge,publicSettlementTerms,setCampaignOutcome} from './campaign-outcome.js?v=20261226l';
import {nationalBudget,WORKSHOP_FULL_RETURN_LIMIT} from './national-budget.js?v=20261224i';
export {nationalBudget} from './national-budget.js?v=20261224i';
export {endCampaign,revealedAchievements} from './achievement-system.js?v=20261227i';
export {SEA_ZONES,SHIPS,NAVAL_JOBS,NAVAL_TACTICS,portZone,seaRoute,fleet,queueShip,cancelShipConstruction,mergeFleets,appointFleet,dismissFleetCommander,appointNavalJob,dismissNavalJob,orderFleet,reserveFleet,mobilizeFleet,setFleetTactic,ransomFleetCommander,reportedHostileFleets,reportedNonHostileFleets,supportPirates,dispatchWagonSupply,settleMerchantDispute} from './naval.js?v=20261228p';
export {recruitFigure,figureStatus,figureActive} from './great-figures.js?v=20261225i';
export {holdPosition,strategicRetreat,armySupply,encircled,supplyNetwork,navalCapacity,availableNavalLift,supplyBottlenecks} from './grand-operations.js?v=20261213';
export {knowledgeTrade,sellKnowledge,proposeKnowledgeSale,proposeKnowledgePurchase,acceptKnowledgePurchase,declineKnowledgePurchase,acceptKnowledgeOffer,declineKnowledgeOffer,exchangeKnowledge,proposeKnowledgeExchange,acceptKnowledgeExchange,declineKnowledgeExchange,knowledgeAgreementCheck,proposeKnowledgeAgreement,negotiateKnowledgeAgreement,acceptKnowledgeAgreement,declineKnowledgeAgreement,cancelKnowledgeAgreement,inviteForeignScholars,acceptScholarVisit,declineScholarVisit,researchInnovation,adoptIdea,removeIdea,cancelIdeaAdoption,expandIdeaSlot,startConstruction,constructionCheck,purchaseMaterials};
export {setReligiousPolicy,provincialRitesCredit};
export {queueMission};
export {personalDiplomaticCredit};

const clone = value => JSON.parse(JSON.stringify(value));
export const region = (s,id) => s.regions.find(r=>r.id===id);
export const army = (s,id) => s.armies.find(a=>a.id===id);
export const adjacent = (id,s) => s?.grandMap?grandAdjacent(id):ROUTES.filter(r=>r[0]===id||r[1]===id).map(r=>({to:r[0]===id?r[1]:r[0],sea:r[2]==='sea'}));
const rnd = s => {s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296};
const log = (s,en,zh) => {s.log.unshift({month:s.month,year:s.year,en,zh});s.log=s.log.slice(0,80)};
export const isWar = (s,a,b) => a!==b && s.wars.some(w=>w.includes(a)&&w.includes(b));
export const PLAYABLE = ['caesar','senate','egypt','numidia','mauretania','armenia','parthia','galatia','bosporus'];
const pair = (a,b) => [a,b].sort().join(':');
const romanCivilResult = s => [s.civilWarOutcome,s.campaignOutcome].find(result=>['caesar','senate'].includes(result?.winner)&&result.loser===(result.winner==='caesar'?'senate':'caesar'));
export const relation = (s,a,b) => s.relations[pair(a,b)] ?? 0;
export const isAllied = (s,a,b) => s.alliances.some(p=>p.includes(a)&&p.includes(b));
const strength = (s,id) => s.armies.filter(a=>a.owner===id).reduce((v,a)=>v+a.men,0);

export function newGame(player='caesar'){
  if(!PLAYABLE.includes(player))throw new Error('Invalid playable faction');
  const s=initializeWorld({version:3,seed:49049,year:-49,month:1,mode:'historical',player,relations:{'caesar:numidia':-30,'caesar:mauretania':20,'caesar:parthia':-10,'numidia:senate':25,'galatia:senate':25},alliances:[],
    regions:clone(REGIONS),armies:clone(INITIAL_ARMIES).map(a=>({...a,move:null,siege:null})),
    factions:{
      caesar:{treasury:90,food:65,manpower:22000,stability:58,legitimacy:49,tax:'normal',research:0,navalLift:1},
      senate:{treasury:135,food:100,manpower:34000,stability:57,legitimacy:68,tax:'normal',research:0,navalLift:2},
      egypt:{treasury:85,food:90,manpower:9000,stability:64,legitimacy:60,tax:'normal',research:0,navalLift:2},
      ...Object.fromEntries(['numidia','mauretania','armenia','parthia','galatia','bosporus'].map(id=>[id,{treasury:60,food:60,manpower:9000,stability:65,legitimacy:60,tax:'normal',research:0,navalLift:['numidia','mauretania','bosporus'].includes(id)?1:0}])),
      rebels:{treasury:10,food:15,manpower:0,stability:50,legitimacy:0,tax:'normal',research:0}
    },wars:[['caesar','senate']],log:[],victory:false,nextArmy:1});
  s.legacyRunId=globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random().toString(36).slice(2)}`;
  s.startYear=s.year;s.startMonth=s.month;
  // A new campaign starts with frontier observations, not every foreign army's
  // exact opening location. Existing saves keep their accumulated sightings.
  for(const targets of Object.values(s.knowledge))for(const knowledge of Object.values(targets))knowledge.sightings={};
  linkCommanders(s);observeArmies(s);initializeReports(s);updateObjectives(s,true);initializeFigures(initializeDevelopment(initializeGovernments(s)));initializeAchievements(s);s.briefingBaseline=beginBriefing(s);return s;
}
export function convertToGrandMap(s){
 if(s.grandMap)return s;
 const pending=s.armies.filter(a=>a.move).map(a=>({army:a,destination:a.move.to}));
 s.regions=grandRegionsFrom(s.regions);s.grandMap=true;s.mapVersion=2;initializeLocalSociety(s);
 for(const {army:unit,destination} of pending){const plan=grandRoute(s,unit,destination,isWar);if(!plan?.path.length){unit.move=null;unit.attackIntel=null;continue}const [first,...rest]=plan.path;unit.move={to:first.id,remaining:first.months,sea:first.sea,path:rest,final:destination};unit.attackIntel=null}
 initializeNaval(s);s.briefingBaseline=beginBriefing(s);return s;
}
export function newGrandGame(player='caesar'){
 const state=convertToGrandMap(newGame(player));initializeNaval(state);
 // Give a human facing the two-front opening three levy costs in reserve.
 // The AI already lays up its fleet and uses its existing war budget.
 state.factions.caesar.treasury=player==='caesar'?252:180;
 state.startYear=state.year;state.startMonth=state.month;return state;
}

function importedRunId(s){const source=JSON.stringify(s);let a=2166136261,b=0x9e3779b9;for(let i=0;i<source.length;i++){const code=source.charCodeAt(i);a=Math.imul(a^code,16777619);b=Math.imul(b^code,2246822519)}return `legacy-import-${(a>>>0).toString(16)}-${(b>>>0).toString(16)}`}

// Add newly modeled courts to older campaigns without resetting existing people or territory.
function migrateRegionalPowers(s){
 initializeWorld(s);const added=[];for(const id of ['galatia','bosporus']){if(s.factions[id])continue;added.push(id);s.factions[id]={treasury:60,food:60,manpower:9000,stability:65,legitimacy:60,tax:'normal',research:0};if(!s.regions.some(r=>r.id===id))s.regions.push(clone(REGIONS.find(r=>r.id===id)));if(!s.armies.some(a=>a.id===id+'army'))s.armies.push({...clone(INITIAL_ARMIES.find(a=>a.id===id+'army')),move:null,siege:null});const leader=OPENING_LEADERS[id][0],person=s.world.characters[leader];s.world.leadership[id]=person?.alive?[leader]:[];if(person&&person.faction==null){person.faction=id;if(person.location==null&&!person.missing)person.location=id}}
 if(added.length){for(const actor of Object.keys(s.factions)){s.knowledge[actor]||={};for(const target of Object.keys(s.factions)){if(!s.knowledge[actor][target])s.knowledge[actor][target]={reportedLeaders:clone(OPENING_LEADERS[target]||[]),reports:[],sightings:{}}}}if(added.includes('galatia')&&s.relations['galatia:senate']===undefined)s.relations['galatia:senate']=25}
}
// Earlier grand-campaign saves assigned the Cyrenaica outline to Leptis Magna.
// Keep their current ownership and economy while adding the newly mapped city.
function migrateCyrene(s){
 if(!s.grandMap||s.regions.some(r=>r.id==='t121'))return;
 const leptis=s.regions.find(r=>r.id==='t104');
 if(!leptis)return;
 const cyrene=grandRegionsFrom(REGIONS).find(r=>r.id==='t121');
 for(const key of ['tax','food']){
  const share=leptis[key]*.35;
  leptis[key]-=share;cyrene[key]=share;
 }
 const people=Math.floor(leptis.population*.35);
 leptis.population-=people;cyrene.population=people;
 cyrene.owner=leptis.owner;cyrene.loyalty=leptis.loyalty;
 cyrene.civicSatisfaction=leptis.civicSatisfaction;
 cyrene.integration=leptis.integration;
 s.regions.push(cyrene);
}
function migrateTolosa(s){
 if(!s.grandMap)return;
 const tolosa=s.regions.find(r=>r.id==='t041'&&r.city==='Tolosa');
 if(tolosa?.macro==='gaul')tolosa.macro='narbo';
}
export function upgradeSave(s){
 if(!s.legacyRunId)s.legacyRunId=importedRunId(s);
 // Older battle results could leave the current army morale above its
 // percentage ceiling. Keep past reports intact, but normalize live armies.
 for(const unit of s.armies||[])if(unit.morale>100)unit.morale=100;
 if(s.year===0)s.year=1;
 if(s.version===2){const old=s.relations||{},oldAllies=s.alliances||[];s.relations=Object.fromEntries(Object.entries(old).map(([id,value])=>[pair('caesar',id),value]));s.alliances=oldAllies.map(id=>['caesar',id]);s.version=3}
 if(s.version!==3)throw new Error('Unsupported save');
 for(const [owner,d] of Object.entries(s.development||{})){
  if(!d||typeof d!=='object'||!s.factions[owner])continue;
  if(restoreIdeaSlots(d)&&owner===s.player){
   s.log??=[];
   log(s,'Save recovery removed invalid national idea slots or orders. Review National Ideas before advancing.','读档时已清理无效的理念栏位或指令，请在推进月份前检查国家理念。');
  }
 }
 if(!['caesar','senate'].includes(s.player)&&['caesar','senate'].includes(s.campaignOutcome?.winner)&&['caesar','senate'].includes(s.campaignOutcome?.loser)){
  s.civilWarOutcome ||= s.campaignOutcome;delete s.campaignOutcome;s.victory=false;
  const completed=s.achievementState;
  if(completed?.finalized&&completed.result==='retired'&&completed.summary?.winner===s.civilWarOutcome.winner){completed.summary.civilWarOutcome=s.civilWarOutcome;completed.summary.winner=null;completed.summary.method=null}
 }
 if(s.victory&&!s.campaignOutcome)s.campaignOutcome={kind:'military',winner:s.player,loser:s.player==='caesar'?'senate':'caesar',year:s.year,month:s.month,legacy:true};
 // Older saves could record an earlier civil-war victory as the winner of a
 // later terminal defeat. Retain that historical result while correcting the
 // final summary; never rerun achievement evaluation or reward claims here.
 if(s.achievementState?.finalized&&s.achievementState.result==='defeat'&&s.campaignOutcome?.winner===s.player&&s.achievementState.summary?.winner===s.player){
  const summary=s.achievementState.summary;
  summary.civilWarOutcome ||= s.campaignOutcome;
  summary.winner=null;summary.method='post-victory-collapse';
 }
 if(romanCivilResult(s)&&isWar(s,'caesar','senate'))concludePeace(s,'caesar','senate');
 migrateRegionalPowers(s);migrateCyrene(s);migrateTolosa(s);migrateEasternSites(s);endExtinctRebelWars(s);initializeReports(s);updateObjectives(s,true);initializeFigures(initializeDevelopment(refreshReportConfidence(initializeGovernments(s))));initializeLocalSociety(s);initializeNaval(s);reconcileActiveTransports(s);retireExtinctCivilWarLoser(s);migrateGranaryReserves(s,(state,owner)=>nationalBudget(state,owner).foodCapacity);initializeAchievements(s);s.briefingBaseline ||= beginBriefing(s);return s;
}

// A suppressed uprising cannot keep its former owner in a permanent war.
// Future uprisings explicitly declare a new war when they form.
function endExtinctRebelWars(s){
 if(!s.wars?.some(war=>war.includes('rebels')))return;
 if(s.regions.some(site=>site.owner==='rebels')||s.armies.some(unit=>unit.owner==='rebels'&&unit.men>0))return;
 s.wars=s.wars.filter(war=>!war.includes('rebels'));
}

// A civil-war loser with no territory or land troops has no port or army from
// which its stranded ships can return. This also applies if a negotiated loser
// is extinguished later. Keep the recorded result and historical reports.
function retireExtinctCivilWarLoser(s){
 const result=romanCivilResult(s),loser=result?.loser;
 if(!loser||s.regions.some(site=>site.owner===loser)||s.armies.some(unit=>unit.owner===loser&&unit.men>0))return;
 if(s.naval){
  s.naval.fleets=s.naval.fleets.filter(fleet=>fleet.owner!==loser);
  s.naval.voyages=s.naval.voyages.filter(voyage=>voyage.vesselOwner!==loser);
  s.naval.queues=s.naval.queues.filter(queue=>queue.owner!==loser);
  s.naval.jobs=s.naval.jobs.filter(job=>job.owner!==loser);
 }
 s.wars=s.wars.filter(war=>!war.includes(loser));
}

export function previewMarch(s,armyId,destination){
  const a=army(s,armyId); const target=region(s,destination);
  if(!a||!target||a.men<=0||a.move||a.siege||a.reconPending||a.trainingRemaining)return {ok:false,reason:'unavailable'};
  if(s.grandMap){const plan=grandRoute(s,a,destination,isWar);if(!plan)return embarkationBlock(s,a,destination,isWar)||{ok:false,reason:'route'};return {ok:true,...plan,terrain:target.terrain,hostile:plan.hostile,food:s.factions[a.owner].food,supply:target.supply}}
  const link=adjacent(a.region).find(e=>e.to===destination);
  if(!link)return {ok:false,reason:'adjacent'};
  if(target.owner!==a.owner&&!isWar(s,a.owner,target.owner))return {ok:false,reason:'peace'};
  const faction=s.factions[a.owner];
  if(link.sea&&faction.treasury<8)return {ok:false,reason:'transport'};
  const start=localBuildingEffects(region(s,a.region)),end=localBuildingEffects(target);
  const months=Math.max(1,(link.sea?3:1)+(target.terrain==='hills'?1:0)+(target.terrain==='desert'?1:0)-(link.sea?Math.min(1,(start.seaSpeed||0)+(end.seaSpeed||0)):Math.min(1,(start.march||0)+(end.march||0)+(activeEffects(s,a.owner).march||0))));
  return {ok:true,months,sea:!!link.sea,terrain:target.terrain,hostile:target.owner!==a.owner,food:faction.food,supply:target.supply};
}

export function moveArmy(s,armyId,destination){
  const estimate=previewMarch(s,armyId,destination);
  if(!estimate.ok)return estimate;
  if(s.grandMap){
    const a=army(s,armyId),first=estimate.path[0];
    const briefing=a.owner===s.player?marchAssessment(s,armyId,destination,estimate):null;
    let transport=null;
    if(first.sea){
      transport=commitArmyTransport(s,a,region(s,a.region),region(s,first.id));
      if(!transport.ok)return transport;
      s.factions[a.owner].treasury-=8;
    }
    a.coordinated=false;a.stance=null;a.prepared=0;
    a.move={to:first.id,remaining:first.months,sea:first.sea,path:estimate.path.slice(1),final:destination,...(transport?{transportFleetId:transport.fleetId,transportReady:false}:{})};
    a.attackIntel=briefing?.regionId===first.id?briefing:null;
    if(briefing&&!a.attackIntel)a.move.routeBriefing=briefing;
    if(a.owner===s.player)log(s,`${a.name[0]} began a ${estimate.path.length}-territory march toward ${region(s,destination).name[0]}.`,`${a.name[1]}开始向${region(s,destination).name[1]}行军，途经${estimate.path.length}个战区。`);
    return {ok:true,path:estimate.path.map(x=>x.id),months:estimate.months};
  }
  const a=army(s,armyId),target=region(s,destination),link=adjacent(a.region).find(e=>e.to===destination);
  const briefing=a.owner===s.player?marchAssessment(s,armyId,destination,estimate):null;
  if(link.sea)s.factions[a.owner].treasury-=8;
  const months=estimate.months;
  a.coordinated=false;a.move={to:destination,remaining:months,sea:link.sea};
  a.attackIntel=briefing;
  if(a.owner===s.player)log(s,`${a.name[0]} marched toward ${target.name[0]} (${months} month${months>1?'s':''}).`,`${a.name[1]}向${target.name[1]}行军（${months}个月）。`);
  return {ok:true};
}

export function cancelMarch(s,armyId){
 const unit=army(s,armyId);
 if(!unit?.move)return {ok:false,reason:'order'};
 const transport=cancelArmyTransport(s,unit);
 if(!transport.ok)return transport;
 unit.move=null;unit.attackIntel=null;
 if(unit.owner===s.player)log(s,`${unit.name[0]}'s march was cancelled.`,`${unit.name[1]}的行军已取消。`);
 return {ok:true};
}

export function recruit(s,regionId,owner=s.player){
  const quote=recruitmentQuote(s,regionId,owner);
  if(!quote.ok)return false;
  const r=region(s,regionId),f=s.factions[owner];
  f.treasury-=quote.cost;f.manpower-=quote.manpower;f.food-=quote.food;
  const id=`levy${s.nextArmy++}`;
  const roman=owner==='caesar'||owner==='senate';
  s.armies.push({id,name:roman?['Newly raised legion','新编军团']:['Newly raised forces','新征召军队'],owner,region:regionId,men:quote.men,morale:quote.morale,skill:1,experience:0,commander:['Unnamed officer','未具名军官'],move:null,siege:null});
  r.loyalty-=quote.loyalty;
  if(owner===s.player){log(s,`New forces were raised in ${r.name[0]}.`,`在${r.name[1]}征召了新军队。`);recordEvent(s,{type:'recruitment',category:'military',severity:'routine',factionId:owner,regionId:r.id,armyId:id})}
  if(owner===s.player)updateObjectives(s);
  return true;
}

export function trainArmy(s,armyId){
 const unit=army(s,armyId),home=unit&&region(s,unit.region),f=unit&&s.factions[unit.owner];
 if(!unit||unit.owner!==s.player||!home||home.owner!==unit.owner||unit.move||unit.siege||unit.reconPending||unit.trainingRemaining||unit.men<500||unit.experience>=5&&unit.morale>=100)return {ok:false,reason:'unavailable'};
 const veteran=unit.experience>=5;
 if(veteran&&armySupply(s,unit)<.5)return {ok:false,reason:'supply'};
 if(f.treasury<8||f.food<2)return {ok:false,reason:'resources'};
 f.treasury-=8;f.food-=2;unit.trainingRemaining=1;unit.morale=Math.min(100,unit.morale+2);
 log(s,veteran?`${unit.name[0]} began a month of rest and drill at a cost of 8 treasury and 2 food.`:`${unit.name[0]} began a month of training at a cost of 8 treasury and 2 food.`,veteran?`${unit.name[1]}开始一个月休整训练，消耗8国库与2粮食。`:`${unit.name[1]}开始一个月训练，消耗8国库与2粮食。`);
 return {ok:true,cost:8,food:2,months:1,morale:6,experience:veteran?0:1};
}

// Retiring levies lowers ongoing pay but leaves a smaller field force. Most
// men return to the levy pool; remobilizing still costs time, food and cash.
export function levyReleaseQuote(s,armyId,owner=s.player){
 const unit=army(s,armyId),home=unit&&region(s,unit.region),f=s.factions[owner];
 if(!s.grandMap||!unit||unit.owner!==owner||!home||home.owner!==owner||!f||s.wars.some(w=>w.includes(owner))||unit.move||unit.siege||unit.reconPending||unit.trainingRemaining||unit.men<=1500)return {ok:false,reason:'unavailable'};
 const released=Math.min(3000,unit.men-1500);
 return {ok:true,released,remaining:unit.men-released,returned:Math.floor(released*.75)};
}
export function releaseLevies(s,armyId,owner=s.player){
 const quote=levyReleaseQuote(s,armyId,owner);
 if(!quote.ok)return quote;
 const {released}=quote,unit=army(s,armyId);
 unit.men=quote.remaining;
 s.factions[owner].manpower+=quote.returned;
 if(owner===s.player)log(s,`${released.toLocaleString('en-US')} men retired from ${unit.name[0]}; remobilization will require a new levy.`,`${released.toLocaleString('en-US')}名士兵从${unit.name[1]}退役；重新动员仍须征召。`);
 return quote;
}

export function setTax(s,owner,level){
  if(!['low','normal','high'].includes(level)||!s.factions[owner])return false;
  delete s.factions[owner].aiPeaceRelief;
  delete s.factions[owner].aiWarTax;
  s.factions[owner].tax=level;
  log(s,`${FACTIONS[owner].short[0]} set ${level} taxation.`,`${FACTIONS[owner].short[1]}实行${{low:'低',normal:'标准',high:'高'}[level]}税率。`);
  return true;
}

// Legacy fiscal timestamps encode December 1 BCE as zero and January 1 CE as 13.
function fiscalAge(s,stamp){
 return s.year*12+s.month-stamp-(stamp<=0&&s.year>0?12:0);
}

// Caesar alleges that municipal contributions were demanded during the opening
// mobilization (Civil War 1.6.8). The amount, loyalty cost and cooldown here
// are game balance values. Only established, willing taxpayers can contribute.
export function warContributionPlan(s,owner){
 const f=s.factions?.[owner],last=s.lastWarContribution?.[owner];
 if(s.achievementState?.finalized)return {ok:false,reason:'campaign'};
 if(!s.grandMap||!f||owner==='rebels'||!s.wars.some(pair=>pair.includes(owner)&&pair.some(id=>id!==owner&&id!=='rebels')))return {ok:false,reason:'war'};
 if(Number.isFinite(last)&&fiscalAge(s,last)<12)return {ok:false,reason:'cooldown',remaining:12-fiscalAge(s,last)};
 if(f.stability<40)return {ok:false,reason:'stability'};
 const candidates=s.regions.filter(r=>r.owner===owner&&r.loyalty>=65&&(r.civicSatisfaction??r.loyalty)>=55&&r.tax>0).sort((a,b)=>b.tax-a.tax||a.id.localeCompare(b.id));
 const sites=[];let taxable=0;
 for(const site of candidates){if(taxable*3>=40)break;sites.push(site);taxable+=site.tax}
 const income=Math.min(40,Math.round(taxable*3));
 if(income<8)return {ok:false,reason:'support'};
 return {ok:true,income,regions:sites.length,regionIds:sites.map(r=>r.id),loyaltyLoss:5,satisfactionLoss:4,stabilityLoss:2};
}
export function collectWarContributions(s,owner){
 const plan=warContributionPlan(s,owner);if(!plan.ok)return plan;
 const f=s.factions[owner];f.treasury+=plan.income;f.stability=Math.max(0,f.stability-plan.stabilityLoss);
 for(const id of plan.regionIds){const site=region(s,id),satisfaction=site.civicSatisfaction??site.loyalty;site.loyalty=Math.max(0,site.loyalty-plan.loyaltyLoss);site.civicSatisfaction=Math.max(0,satisfaction-plan.satisfactionLoss)}
 (s.lastWarContribution||={})[owner]=s.year*12+s.month;
 (s.warContributions||=[]).push({owner,year:s.year,month:s.month,income:plan.income,regionIds:[...plan.regionIds],loyaltyLoss:plan.loyaltyLoss,satisfactionLoss:plan.satisfactionLoss,stabilityLoss:plan.stabilityLoss});
 if(owner===s.player){log(s,`War contributions raised ${plan.income} treasury from ${plan.regions} established communities; loyalty and satisfaction fell.`,`战时筹款从${plan.regions}个稳定城镇取得${plan.income}国库；地方忠诚与满意度下降。`);recordEvent(s,{type:'warContribution',category:'economy',severity:'significant',factionId:owner,income:plan.income,regions:plan.regions})}
 return {ok:true,income:plan.income,regions:plan.regions};
}

// Caesar reports drawing emergency provisions from friendly communities during
// the Ilerda shortage (Civil Wars 1.52). Stored food, local strain and timing
// below are bounded game values, not quantities reported in that passage.
export function emergencyProvisionsPlan(s,owner){
 const f=s.factions?.[owner],last=s.lastEmergencyProvisions?.[owner];
 if(s.achievementState?.finalized)return {ok:false,reason:'campaign'};
 if(!s.grandMap||!f||owner==='rebels'||!s.wars.some(w=>w.includes(owner)&&w.some(id=>id!==owner&&id!=='rebels')))return {ok:false,reason:'war'};
 if(Number.isFinite(last)&&fiscalAge(s,last)<12)return {ok:false,reason:'cooldown',remaining:12-fiscalAge(s,last)};
 if(f.stability<40)return {ok:false,reason:'stability'};
 const candidates=s.regions.filter(r=>r.owner===owner&&r.food>=.5&&r.loyalty>=60&&(r.civicSatisfaction??r.loyalty)>=55&&!(r.foodRequisitionRemaining>0)).sort((a,b)=>b.food-a.food||a.id.localeCompare(b.id)).slice(0,4);
 const capacity=Math.max(0,nationalBudget(s,owner).foodCapacity-f.food);
 const food=Math.max(0,Math.min(24,Math.round(candidates.reduce((sum,r)=>sum+r.food*6,0)),capacity));
 if(food<6)return {ok:false,reason:capacity<6?'storage':'support'};
 return {ok:true,food,regions:candidates.length,regionIds:candidates.map(r=>r.id),loyaltyLoss:4,satisfactionLoss:5,stabilityLoss:2,harvestMonths:3};
}
export function collectEmergencyProvisions(s,owner){
 const plan=emergencyProvisionsPlan(s,owner);if(!plan.ok)return plan;
 const f=s.factions[owner];f.food+=plan.food;f.stability=Math.max(0,f.stability-plan.stabilityLoss);
 for(const id of plan.regionIds){const site=region(s,id),satisfaction=site.civicSatisfaction??site.loyalty;site.loyalty=Math.max(0,site.loyalty-plan.loyaltyLoss);site.civicSatisfaction=Math.max(0,satisfaction-plan.satisfactionLoss);site.foodRequisitionRemaining=plan.harvestMonths;site.foodRequisitionLoss=Math.min(.5,site.food*.4)}
 (s.lastEmergencyProvisions||={})[owner]=s.year*12+s.month;
 (s.emergencyProvisions||=[]).push({owner,year:s.year,month:s.month,food:plan.food,regionIds:[...plan.regionIds],loyaltyLoss:plan.loyaltyLoss,satisfactionLoss:plan.satisfactionLoss,stabilityLoss:plan.stabilityLoss,harvestMonths:plan.harvestMonths});
 if(owner===s.player){log(s,`Emergency provisions gathered ${plan.food} food from ${plan.regions} friendly communities; their next three harvests and local support will suffer.`,`紧急征集粮食：从${plan.regions}处己方城镇取得${plan.food}粮食；当地接下来三个月的产量与民心将受损。`);recordEvent(s,{type:'emergencyProvisions',category:'economy',severity:'significant',factionId:owner,food:plan.food,regions:plan.regions})}
 return {ok:true,food:plan.food,regions:plan.regions};
}

// Appian, Civil Wars 2.41, describes Caesar taking Rome's public reserve after
// opposition from the tribune Metellus. The treasury amount and civic costs
// below are bounded campaign values, not quantities asserted by Appian.
export function aerariumPlan(s,owner){
 if(s.achievementState?.finalized)return {ok:false,reason:'campaign'};
 if(owner!=='caesar'||!s.grandMap||!s.factions?.[owner])return {ok:false,reason:'faction'};
 if(s.aerariumSeizure)return {ok:false,reason:'claimed'};
 if(region(s,'roma')?.owner!==owner)return {ok:false,reason:'rome'};
 if(!isWar(s,owner,'senate'))return {ok:false,reason:'war'};
 return {ok:true,income:85,legitimacyLoss:8,loyaltyLoss:6,satisfactionLoss:6};
}
export function seizeAerarium(s,owner){
 const plan=aerariumPlan(s,owner);if(!plan.ok)return plan;
 const f=s.factions[owner],rome=region(s,'roma'),satisfaction=rome.civicSatisfaction??rome.loyalty;
 f.treasury+=plan.income;f.legitimacy=Math.max(0,f.legitimacy-plan.legitimacyLoss);
 rome.loyalty=Math.max(0,rome.loyalty-plan.loyaltyLoss);
 rome.civicSatisfaction=Math.max(0,satisfaction-plan.satisfactionLoss);
 s.aerariumSeizure={owner,year:s.year,month:s.month,income:plan.income,legitimacyLoss:plan.legitimacyLoss,loyaltyLoss:plan.loyaltyLoss,satisfactionLoss:plan.satisfactionLoss};
 if(owner===s.player){
  log(s,`Rome's public reserve supplied ${plan.income} treasury; legitimacy and support in Rome fell.`,`罗马公共金库提供${plan.income}国库；合法性与罗马民心下降。`);
  recordEvent(s,{type:'aerariumSeizure',category:'economy',severity:'significant',factionId:owner,regionId:'roma',income:plan.income});
 }
 return {ok:true,income:plan.income};
}

function concludePeace(s,actor,target){
 s.wars=s.wars.filter(w=>!(w.includes(actor)&&w.includes(target)));
 s.relations[pair(actor,target)]=-20;
 for(const a of s.armies.filter(a=>a.owner===actor||a.owner===target)){
   const other=a.owner===actor?target:actor;
   const destination=a.move&&region(s,a.move.to);
   if(a.move?.transportFleetId){
    // A command at sea still carries its port of departure as its region.
    // A concession there cannot relocate the embarked army over land.
    if(a.move.returning||destination?.owner!==other)continue;
    if(region(s,a.region)?.owner!==a.owner||!cancelArmyTransport(s,a).ok){
     abortLanding(s,a,destination);
     continue;
    }
   }
   if(destination?.owner===other){a.move=null;a.attackIntel=null;a.coordinated=false}
   if(a.siege&&region(s,a.siege.region)?.owner===other)a.siege=null;
   if(region(s,a.region)?.owner===other){const here=region(s,a.region),destination=s.regions.filter(r=>r.owner===a.owner).sort((x,y)=>Math.hypot(x.x-here.x,x.y-here.y)-Math.hypot(y.x-here.x,y.y-here.y))[0];if(destination){a.region=destination.id;a.move=null;a.siege=null;a.attackIntel=null}}
 }
}

const royalCourts=new Set(['egypt','numidia','mauretania','armenia','parthia','galatia','bosporus']);
export function royalCourtCredit(s,actor,target){return royalCourts.has(target)?activeEffects(s,actor).royalCourtCredit||0:0}

const civilConcession=(s,actor,target)=>s.regions.find(r=>r.owner===target&&adjacent(r.id,s).some(link=>region(s,link.to)?.owner===actor));
function concludeCivilSettlement(s,actor,target,playerAccepted=false,concession=civilConcession(s,actor,target)){
 if(concession){const previousOwner=concession.owner;concession.owner=actor;concession.loyalty=Math.max(35,concession.loyalty);recordControl(s,concession,previousOwner,'settlement',{attacker:actor,defender:target})}
 concludePeace(s,actor,target);
 s.factions[actor].legitimacy=Math.min(100,s.factions[actor].legitimacy+8);
 s.factions[actor].stability=Math.min(100,s.factions[actor].stability+3);
 s.relations[pair(actor,target)]=0;
 s.civilSettlement={winner:actor,loser:target,year:s.year,month:s.month,territory:concession?.id||null};
 s.world.governments[actor]=deriveGovernment(s,actor);s.world.governments[target]=deriveGovernment(s,target);
 setCampaignOutcome(s,{kind:'settlement',winner:actor,loser:target,year:s.year,month:s.month,territory:concession?.id||null,playerAccepted});
 log(s,`${FACTIONS[target].short[0]} accepted a civil settlement. The war ended and ${FACTIONS[actor].short[0]} gained political legitimacy.`,`${FACTIONS[target].short[1]}接受内战和议。战争结束，${FACTIONS[actor].short[1]}获得政治合法性。`);
 recordDiplomacy(s,actor,target,'settlement');evaluateAchievements(s);
}

export function respondCivilSettlement(s,accept){
 const offer=s.pendingCivilSettlement;
 if(!offer||offer.target!==s.player)return {ok:false,reason:'offer'};
 delete s.pendingCivilSettlement;
 if(!accept){(s.lastSettlementDecline||={})[pair(offer.actor,offer.target)]=s.year*12+s.month;log(s,'You rejected the civil settlement. The war continues.','你拒绝了内战和议，战争继续。');return {ok:true,accepted:false}}
 if(s.campaignOutcome||!settlementEligible(s,offer.actor,offer.target))return {ok:false,reason:'terms-changed'};
 // A save upgrade or a changed border must never substitute a different
 // province for the one shown in the offer. No named concession means none.
 const promised=offer.territory==null?null:region(s,offer.territory);
 if(offer.territory!=null&&(promised?.owner!==offer.target||
    !adjacent(promised.id,s).some(edge=>region(s,edge.to)?.owner===offer.actor)))
   return {ok:false,reason:'terms-changed'};
 concludeCivilSettlement(s,offer.actor,offer.target,true,promised);
 endCampaign(s,'defeat');
 return {ok:true,accepted:true};
}

export function diplomacy(s, actor, target, action){
  if(actor===target || !s.factions[actor] || !s.factions[target] || actor==='rebels' || target==='rebels'&&action!=='war' || !s.regions.some(r=>r.owner===actor) || !s.regions.some(r=>r.owner===target))return false;
  const key=pair(actor,target);
  const resolvedRomanPair=key===pair('caesar','senate')&&romanCivilResult(s);
  if(action==='settlement'&&['caesar','senate'].includes(actor)&&target===(actor==='caesar'?'senate':'caesar')&&isWar(s,actor,target)){
    if(resolvedRomanPair)return false;
    if(s.pendingCivilSettlement)return false;
    const offerKey=pair(actor,target),now=s.year*12+s.month,last=s.lastSettlementOffer?.[offerKey]??-Infinity,declined=s.lastSettlementDecline?.[offerKey];
    if(s.factions[actor].treasury<4||settlementAge(s,last)<3||target===s.player&&settlementAge(s,declined)<24)return false;
    s.factions[actor].treasury-=4;(s.lastSettlementOffer||={})[offerKey]=now;
    if(!settlementEligible(s,actor,target)){
      if(actor===s.player)log(s,`${FACTIONS[target].short[0]} rejected the civil settlement proposal. The diplomatic mission cost 4 treasury.`,`${FACTIONS[target].short[1]}拒绝内战和议。外交使团消耗4国库。`);
      return false;
    }
    if(target===s.player){s.pendingCivilSettlement={actor,target,year:s.year,month:s.month,territory:civilConcession(s,actor,target)?.id||null};log(s,`${FACTIONS[actor].short[0]} offered a civil settlement. You must accept or decline before the war can end.`,`${FACTIONS[actor].short[1]}提出内战和议。是否结束战争由你决定。`);return true}
    concludeCivilSettlement(s,actor,target);
    return true;
  }
  if(action==='improve' && !isWar(s,actor,target) && s.factions[actor].treasury>=10){s.factions[actor].treasury-=10;s.relations[key]=Math.min(100,relation(s,actor,target)+15+(activeEffects(s,actor).diplomacy||0));log(s,`${FACTIONS[actor].short[0]} improved relations with ${FACTIONS[target].short[0]}.`,`${FACTIONS[actor].short[1]}改善了与${FACTIONS[target].short[1]}的关系。`);recordDiplomacy(s,actor,target,action);return true}
  if(action==='alliance' && !isWar(s,actor,target) && relation(s,actor,target)+personalDiplomaticCredit(s,actor,target)+royalCourtCredit(s,actor,target)+provincialRitesCredit(s,actor,target)>=30 && !isAllied(s,actor,target) && !s.wars.some(w=>(w.includes(actor)&&isAllied(s,target,w.find(x=>x!==actor)))||(w.includes(target)&&isAllied(s,actor,w.find(x=>x!==target))))){s.alliances.push([actor,target]);log(s,`${FACTIONS[actor].short[0]} allied with ${FACTIONS[target].short[0]}.`,`${FACTIONS[actor].short[1]}与${FACTIONS[target].short[1]}结盟。`);recordDiplomacy(s,actor,target,action);return true}
  if(action==='break' && isAllied(s,actor,target)){s.alliances=s.alliances.filter(p=>!(p.includes(actor)&&p.includes(target)));s.relations[key]=relation(s,actor,target)-20;log(s,`${FACTIONS[actor].short[0]} broke its alliance with ${FACTIONS[target].short[0]}.`,`${FACTIONS[actor].short[1]}解除了与${FACTIONS[target].short[1]}的同盟。`);recordDiplomacy(s,actor,target,action);return true}
  if(action==='war' && !isWar(s,actor,target)){
    if(resolvedRomanPair)return false;
    if(isAllied(s,actor,target))return false;
    s.wars.push([actor,target]);const firstNewWar=s.wars.length;
    if(target!=='rebels'){
      for(const p of s.alliances.filter(p=>p.includes(target))){const ally=p.find(x=>x!==target);if(ally!==actor&&!isWar(s,ally,actor)&&!isAllied(s,ally,actor))s.wars.push([ally,actor])}
      for(const p of s.alliances.filter(p=>p.includes(actor))){const ally=p.find(x=>x!==actor);if(ally!==target&&!isWar(s,ally,target)&&!isAllied(s,ally,target))s.wars.push([ally,target])}
    }
    s.relations[key]=-60;
    if(target!=='rebels')s.factions[actor].legitimacy=Math.max(0,s.factions[actor].legitimacy-5);
    log(s,`${FACTIONS[actor].short[0]} declared war on ${FACTIONS[target].short[0]}.`,`${FACTIONS[actor].short[1]}向${FACTIONS[target].short[1]}宣战。`);
    recordDiplomacy(s,actor,target,action);
    for(const [ally,enemy] of s.wars.slice(firstNewWar))if([ally,enemy].includes(s.player)&&![actor,target].includes(s.player)){recordDiplomacy(s,ally,enemy,'war');log(s,`An alliance drew ${FACTIONS[s.player].short[0]} into war with ${FACTIONS[enemy===s.player?ally:enemy].short[0]}.`,`同盟使${FACTIONS[s.player].short[1]}与${FACTIONS[enemy===s.player?ally:enemy].short[1]}交战。`)}
    return true;
  }
  if(action==='peace' && isWar(s,actor,target)){
    // The Roman civil war has its own negotiated conclusion. Ordinary peace
    // used to stop the war without recording any campaign result.
    if(['caesar','senate'].includes(actor)&&target===(actor==='caesar'?'senate':'caesar'))return false;
    // The responding government knows its own forces, but judges the sender by its reports.
    if(estimatedStrength(s,target,actor)*(1+(activeEffects(s,actor).diplomacyPressure||0)/100)<strength(s,target)*.6 && s.factions[target].stability>35)return false;
    concludePeace(s,actor,target);
    log(s,`${FACTIONS[actor].short[0]} and ${FACTIONS[target].short[0]} made peace; current control remains.`,`${FACTIONS[actor].short[1]}与${FACTIONS[target].short[1]}议和，维持现有控制。`);
    recordDiplomacy(s,actor,target,action);
    return true;
  }
  return false;
}

// Official letters are simulated per sender and persist in compatible saves.
const courtReports={
 caesar:['Julius Caesar, military and political leader','尤利乌斯·凯撒，政治与军事领袖'],
 senate:['Pompey, commander aligned with the Senate','庞培，元老院方面军事统帅'],
 egypt:['Cleopatra VII and Ptolemy XIII, joint rulers','克娄巴特拉七世与托勒密十三世，共同统治者'],
 numidia:['Juba I, king','朱巴一世，国王'],mauretania:['Bocchus II and Bogud, rulers of separate kingdoms','博库斯二世与博古德，各自统治不同王国'],
 armenia:['Artavasdes II, king','阿尔塔瓦兹德二世，国王'],parthia:['Orodes II, king','奥罗德二世，国王'],galatia:['Deiotarus, Galatian king','代奥塔鲁斯，加拉太国王'],bosporus:['Pharnaces II, king','法尔纳刻斯二世，国王']
};
const letterMonths={senate:2,caesar:2,egypt:4,numidia:3,mauretania:4,armenia:5,parthia:5,galatia:4,bosporus:5};
export function sendInquiry(s,actor,target,subject='leaders'){
 if(!['leaders','successor','availability','representative'].includes(subject))return {ok:false,reason:'subject'};
 if(actor===target||!s.factions[actor]||!courtReports[target]||!s.regions.some(r=>r.owner===actor)||!s.regions.some(r=>r.owner===target))return {ok:false,reason:'unavailable'};
 if(s.factions[actor].treasury<3)return {ok:false,reason:'treasury'};
 if((s.inquiries||[]).some(x=>x.actor===actor&&x.target===target&&x.status==='pending'))return {ok:false,reason:'pending'};
 const duration=letterMonths[target]||4;s.factions[actor].treasury-=3;
 (s.inquiries||=[]).unshift({actor,target,sentYear:s.year,sentMonth:s.month,remaining:duration,duration,subject,status:'pending',source:'official court',confidence:'unverified'});
 if(actor===s.player)log(s,`A letter was sent to ${FACTIONS[target].short[0]}; a reply may take ${duration} months.`,`已向${FACTIONS[target].short[1]}寄信；等待回信约需${duration}个月。`);
 return {ok:true,duration};
}
function resolveInquiries(s){
 for(const letter of s.inquiries||[]){
  if(letter.status!=='pending')continue;
  letter.remaining=Math.max(0,letter.remaining-1);
  // The response is composed roughly halfway through the round trip. Its sealed
  // contents are simulation state and do not enter the sender's knowledge until
  // delivery; old pending saves already past this point are prepared on the next tick.
  if(!letter.sealed&&letter.remaining<=Math.floor((letter.duration||2)/2)){
   const roll=rnd(s),hostile=isWar(s,letter.actor,letter.target),rel=relation(s,letter.actor,letter.target);
   const sealed={status:'answered',year:s.year,month:s.month};
   if(roll<.18||!s.regions.some(r=>r.owner===letter.target))sealed.status='no_reply';
   else if(roll<(hostile?.65:rel<0?.46:.34))sealed.status='refused';
   else{
   const current=s.world.leadership[letter.target]||[],opening=OPENING_LEADERS[letter.target]||[],claimants=s.world.claimants[letter.target]||[],subject=letter.subject||'leaders';
   const stated=hostile&&opening.some(id=>!current.includes(id))?opening:current;
   const plan=s.world.successionPlans?.[letter.target],candidate=s.world.characters[plan];
   const disclose=subject==='successor'&&!hostile&&rel>=30&&roll>=.75&&!claimants.length&&candidate?.alive&&!candidate.missing&&candidate.faction===letter.target&&!current.includes(plan)&&CHARACTER_CATALOG[plan];
   if(subject==='successor'){
    sealed.claim=disclose?[`The court names ${CHARACTER_CATALOG[plan].name[0]} as a possible successor.`,`宫廷称${CHARACTER_CATALOG[plan].name[1]}为可能的继任人选。`]:['The reply did not name a successor.','回信没有指明继任人选。'];
    sealed.report={kind:'succession',value:disclose?plan:'unknown'};
   }else if(subject==='availability')sealed.claim=['The court has made no binding commitment to a meeting.','宫廷尚未就会面作出承诺。'];
   else if(subject==='representative'){
    // A cooperative court may name people who currently exercise authority.
    // A guarded or contested court gives no names; silence proves nothing.
    const government=deriveGovernment(s,letter.target),actors=government.acting.filter(id=>CHARACTER_CATALOG[id]);
    const reveal=!hostile&&!claimants.length&&rel>=0&&roll>=.65&&actors.length>0;
    if(reveal){const en=actors.map(id=>CHARACTER_CATALOG[id].name[0]).join(', '),zh=actors.map(id=>CHARACTER_CATALOG[id].name[1]).join('、');
     sealed.claim=[`The court names ${en} as exercising authority; negotiating powers remain unconfirmed.`,`宫廷称${zh}行使政务；谈判权限尚未确认。`];
     sealed.report={kind:'authority',value:{kind:government.kind,actors:[...actors]}};
    }else{sealed.claim=['An unnamed official may represent the court; no individual was named.','一名未具名官员可代表宫廷；回信没有指明具体人物。'];sealed.report={kind:'authority',value:'unknown'}}
   }
   else{sealed.claim=stated.length?[stated.map(id=>CHARACTER_CATALOG[id].name[0]).join(', '),stated.map(id=>CHARACTER_CATALOG[id].name[1]).join('、')]:['Authority uncertain','执政者不明'];sealed.report={kind:'leaders',leaders:[...stated],exhaustive:true}}
   }
   letter.sealed=sealed;
  }
  if(letter.remaining>0)continue;
  // A reply can be lost on its return journey, even if the court answered or
  // refused. The sender sees only silence, never the sealed contents. War at
  // delivery makes the return route riskier. Previously saved pending letters
  // use the same rule without changing their already-composed response.
  let reply=letter.sealed;
  if(reply.status!=='no_reply'&&rnd(s)<(isWar(s,letter.actor,letter.target) ? 0.18 : 0.08))reply={status:'no_reply'};
  letter.status=reply.status;delete letter.sealed;
  if(reply.status==='no_reply'){if(letter.actor===s.player)log(s,`No reply has arrived from ${FACTIONS[letter.target].short[0]}; the letter or answer may have been lost.`,`来自${FACTIONS[letter.target].short[1]}的回信尚未到达；书信或回信可能遗失。`)}
  else if(reply.status==='refused'){if(letter.actor===s.player)log(s,`A reply from ${FACTIONS[letter.target].short[0]} declined to answer.`,`${FACTIONS[letter.target].short[1]}回信表示不愿回答。`)}
  else{letter.claim=reply.claim;letter.responseYear=reply.year;letter.responseMonth=reply.month;letter.reportYear=s.year;letter.reportMonth=s.month;
   if(reply.report)addReport(s,letter.actor,letter.target,{...reply.report,source:'official',confidence:'unverified',reliability:'unknown',observationYear:reply.year,observationMonth:reply.month});
   if(letter.actor===s.player)log(s,`An unverified official response arrived from ${FACTIONS[letter.target].short[0]}.`,`收到${FACTIONS[letter.target].short[1]}的官方答复，内容尚未经独立核实。`);
  }
 }
}

function divideBattleLosses(units,total){
 const strength=units.reduce((sum,unit)=>sum+unit.men,0);
 const shares=units.map(unit=>total*unit.men/strength),losses=shares.map(Math.floor);
 for(let left=total-losses.reduce((sum,n)=>sum+n,0);left>0;left--){
  const index=shares.map((share,i)=>({i,fraction:share-losses[i]})).sort((a,b)=>b.fraction-a.fraction||a.i-b.i)[0].i;
  losses[index]++;
 }
 return losses;
}

// Each land leg starts with zero elapsed months, including a leg in an old
// save without timing data. Check the distance both columns cover by month end.
function contactFraction(a,b){
 const x=a.move,y=b.move;
 if(!x||!y||x.sea||y.sea||a.region!==y.to||b.region!==x.to)return null;
 const elapsed=m=>Number.isSafeInteger(m.elapsed)&&m.elapsed>0?m.elapsed:0;
 const i=elapsed(x),j=elapsed(y);
 const totalA=i+x.remaining,totalB=j+y.remaining;
 // The meeting point is the shared position at equal time along the leg.
 if((i+1)*totalB+(j+1)*totalA<totalA*totalB)return null;
 return (i+y.remaining)/(totalA+totalB);
}

export function resolveBattle(s,attacker,defender,target,options={}){
  const meeting=options.meeting===true,battleFort=meeting||target.owner!==defender.owner?0:target.fort;
  // Opposing land columns meet before arrival. Every army marching alongside
  // either lead unit is already committed to that crossing and fights in the
  // same encounter; resolving only the two lead units stranded their peers.
  const marchingColumn=(lead,opponent)=>[lead,...s.armies.filter(unit=>unit!==lead&&unit.owner===lead.owner&&unit.region===lead.region&&unit.men>0&&contactFraction(unit,opponent)!=null)];
  const attackers=meeting?marchingColumn(attacker,defender):attacker.move?.to!==target.id?[attacker]:[attacker,...s.armies.filter(unit=>unit!==attacker&&unit.owner===attacker.owner&&unit.men>0&&unit.move?.to===target.id&&(options.dueMoves?options.dueMoves.has(unit.move):unit.move.remaining<=1)&&(!unit.move.transportFleetId||unit.move.transportReady))];
  const defenders=meeting?marchingColumn(defender,attacker):[defender,...s.armies.filter(unit=>unit!==attacker&&unit!==defender&&unit.owner===defender.owner&&unit.region===target.id&&unit.men>0&&!unit.move)];
  const attackingMen=attackers.reduce((sum,unit)=>sum+unit.men,0);
  const defendingMen=defenders.reduce((sum,unit)=>sum+unit.men,0);
  const terrain=meeting?1:{plain:1,hills:1.2,forest:1.12,urban:1.25,desert:1.06}[target.terrain];
  linkCommanders(s);relieveIncapacitatedCommanders(s);
  const attackerStats=attackers.map(unit=>{
   const supply=Math.min(1,Math.max(.65,s.factions[unit.owner].food/20))*(s.grandMap?armySupply(s,unit):1);
   const command=commandFactor(s,unit);
   const amphibious=!!unit.move?.sea&&target.owner!==unit.owner;
   const covered=amphibious&&landingCover(s,unit,target);
   const landing=amphibious?Math.max(.65,.88-target.fort*.03)+(covered ? .05 : 0):1;
   return {unit,supply,command,landing,amphibious,covered};
  });
  const defenderStats=defenders.map(unit=>({unit,supply:Math.min(1,Math.max(.65,s.factions[unit.owner].food/20))*(s.grandMap?armySupply(s,unit):1),command:commandFactor(s,unit)}));
  const weighted=(stats,men,value)=>stats.reduce((sum,entry)=>sum+entry.unit.men*value(entry),0)/men;
  const supplyA=weighted(attackerStats,attackingMen,entry=>entry.supply),commandA=weighted(attackerStats,attackingMen,entry=>entry.command),landingFactor=weighted(attackerStats,attackingMen,entry=>entry.landing);
  const supplyD=weighted(defenderStats,defendingMen,entry=>entry.supply),commandD=weighted(defenderStats,defendingMen,entry=>entry.command);
  const doctrineAttack=activeEffects(s,attacker.owner).combatAttack||0;
  const doctrineDefense=activeEffects(s,defender.owner).combatDefense||0;
  const powerA=attackerStats.reduce((sum,{unit,supply,command,landing})=>sum+unit.men*(.65+unit.morale/200+unit.skill*.055+unit.experience*.025)*supply*command*flankFactor(s,unit,target)*landing*(1+doctrineAttack),0);
  const arrowTrainFactor=!meeting&&target.owner===defender.owner&&target.culture==='parthia'&&target.terrain==='plain'&&supplyD>=.8?activeEffects(s,defender.owner).parthianArrowTrains||0:0;
  const fieldReserveFactor=!meeting&&target.owner===defender.owner&&defenders.length>1&&supplyD>=.65?activeEffects(s,defender.owner).combinedDefense||0:0;
  const preparation=unit=>meeting?0:(unit.prepared||0)*.06;
  const powerD=defenderStats.reduce((sum,{unit,supply,command})=>sum+unit.men*(.65+unit.morale/200+unit.skill*.055+unit.experience*.025)*terrain*(1+battleFort*.12)*supply*command*(1+preparation(unit))*(1+doctrineDefense)*(1+arrowTrainFactor)*(1+fieldReserveFactor),0);
  const roll=.85+rnd(s)*.3;
  const attackerWins=powerA*roll>powerD;
  // A route on the sea graph requires an embarked army and a transport.
  const exits=meeting?[]:adjacent(target.id,s).filter(e=>!e.sea).map(e=>region(s,e.to));
  const defenderRetreat=attackerWins&&!meeting?exits.find(r=>r.owner===defender.owner)?.id:null;
  const lossA=Math.min(attackingMen,Math.round(defendingMen*(attackerWins?.19:.31)*(powerD/powerA)**.25));
  // Forces cut off from friendly land are lost in the rout, so reports must
  // include those losses rather than showing survivors who vanish afterward.
  const combatLossD=Math.min(defendingMen,Math.round(attackingMen*(attackerWins?.34:.19)*(powerA/powerD)**.25));
  const lossD=attackerWins&&!meeting&&!defenderRetreat?defendingMen:combatLossD;
  const attackerLosses=divideBattleLosses(attackers,lossA);
  const defenderLosses=divideBattleLosses(defenders,lossD);
  const snapshot=(units,losses)=>units.length>1?units.map((unit,i)=>({id:unit.id,name:[...unit.name],commander:[...unit.commander],men:unit.men,casualties:losses[i],remaining:unit.men-losses[i]})):undefined;
  const attackFormations=snapshot(attackers,attackerLosses),defenseFormations=snapshot(defenders,defenderLosses);
  const report={year:s.year,month:s.month,region:target.id,meeting,meetingFrom:meeting?options.from:null,...(meeting?{meetingFraction:contactFraction(attacker,defender)}:{}),preBattleIntel:intelAtContact(s,attacker),defenderPreBattleIntel:meeting?intelAtContact(s,defender):null,landingFactor,arrowTrainFactor,fieldReserveFactor,attacker:{name:attackFormations?[`Joint assault (${attackers.length} armies)`,`联合进攻（${attackers.length}支部队）`]:[...attacker.name],commander:attackFormations?['Joint command','联合指挥']:[...attacker.commander],owner:attacker.owner,men:attackingMen,morale:Math.round(weighted(attackerStats,attackingMen,entry=>entry.unit.morale)),experience:weighted(attackerStats,attackingMen,entry=>entry.unit.experience),supply:supplyA,commandFactor:commandA,food:s.factions[attacker.owner].food,power:Math.round(powerA),doctrineModifier:doctrineAttack,...(attackFormations?{formations:attackFormations}:{})},defender:{name:defenseFormations?[`Combined defense (${defenders.length} armies)`,`联合防御（${defenders.length}支部队）`]:[...defender.name],commander:defenseFormations?['Joint command','联合指挥']:[...defender.commander],owner:defender.owner,men:defendingMen,morale:Math.round(weighted(defenderStats,defendingMen,entry=>entry.unit.morale)),experience:weighted(defenderStats,defendingMen,entry=>entry.unit.experience),supply:supplyD,commandFactor:commandD,food:s.factions[defender.owner].food,power:Math.round(powerD),doctrineModifier:doctrineDefense,...(defenseFormations?{formations:defenseFormations}:{})},terrain:meeting?'plain':target.terrain,fort:battleFort,roll,attackerWins,lossA,lossD};
  const landings=attackerStats.filter(x=>x.amphibious);
  if(landings.length)report.landingSupport={total:landings.length,covered:landings.filter(x=>x.covered).length};
  if(lossD>combatLossD)report.defender.cutOffInRout=true;
  if(!meeting&&defenders.some(preparation))report.defender.preparationPercent=defenders.map(unit=>Math.round(100*preparation(unit)));
  report.combatEstimate={attacker:[Math.max(0,Math.floor(attackingMen*.7/500)*500),Math.ceil(attackingMen*1.3/500)*500],defender:[Math.max(0,Math.floor(defendingMen*.7/500)*500),Math.ceil(defendingMen*1.3/500)*500]};
  report.attacker.remaining=Math.max(0,attackingMen-lossA);report.defender.remaining=Math.max(0,defendingMen-lossD);
  report.id=`battle-${initializeReports(s).nextBattle++}`;
  (s.battles ||= []).unshift(report);
  for(const observer of [...attackers,...defenders]){const [min,max]=report.combatEstimate[observer.owner===attacker.owner?'defender':'attacker'];(s.militaryRecon||=[]).unshift({owner:observer.owner,armyId:observer.id,regionId:meeting&&observer.owner===defender.owner?options.from:target.id,year:s.year,month:s.month,observationYear:s.year,observationMonth:s.month,arrivalYear:s.year,arrivalMonth:s.month,source:'battle',min,max,confidence:'confirmed',reliability:'high',positions:meeting?'opposing march':'battlefield contact',defensive:{fort:battleFort},misinformationRisk:'low'});s.militaryRecon.length=Math.min(80,s.militaryRecon.length)}
  recordBattle(s,report,attacker,defender);
  const previousOwner=target.owner;
  for(let i=0;i<attackers.length;i++)attackers[i].men-=attackerLosses[i];for(let i=0;i<defenders.length;i++)defenders[i].men-=defenderLosses[i];for(const unit of [...attackers,...defenders]){const person=s.world.characters[unit.characterId];if(person?.alive)person.battlesCommanded=(Number.isFinite(person.battlesCommanded)?person.battlesCommanded:0)+1;battlefieldWound(s,unit)}
  for(const unit of attackers)unit.morale=attackerWins?Math.min(100,unit.morale+7):moraleAfterLoss(unit.morale,16,20);
  for(const unit of defenders)unit.morale=attackerWins?moraleAfterLoss(unit.morale,16,20):Math.min(100,unit.morale+7);
  if(meeting){
    // The armies met while marching in opposite directions. Both return to
    // their starting theaters; neither receives a free occupation.
    for(const unit of [...attackers,...defenders]){unit.move=null;unit.attackIntel=null}
  } else if(attackerWins){
    for(const unit of defenders){
      unit.siege=null;
      unit.stance=null;
      unit.prepared=0;
      unit.region=defenderRetreat||target.id;
    }
    const defenderIds=new Set(defenders.map(unit=>unit.id));
    const remaining=s.armies.some(other=>other.id!==attacker.id&&!defenderIds.has(other.id)&&other.men>0&&other.region===target.id&&!other.move&&isWar(s,attacker.owner,other.owner));
    if(!remaining){for(const unit of attackers)unit.region=target.id;target.owner=attacker.owner;target.loyalty=38;recordControl(s,target,previousOwner,'battle',{armyId:attacker.id,battleId:report.id,attacker:attacker.owner,defender:defender.owner})}
  } else {
    const fallback=exits.find(r=>r.owner===attacker.owner);
    for(const unit of attackers){
      unit.siege=null;
      // A lone force can rally in the usual friendly land sector. Joint
      // columns must not merge there for free after attacking on separate roads.
      const ownApproach=attackers.length>1&&exits.some(r=>r.id===unit.region&&r.owner===unit.owner);
      if(!unit.move?.sea&&fallback&&!ownApproach)unit.region=fallback.id;
    }
  }
  for(const unit of attackers){finishArmyTransport(s,unit,{defeated:!meeting&&!attackerWins});if(!unit.move?.returning)unit.move=null;unit.coordinated=false;unit.experience=Math.min(5,unit.experience+1);unit.attackIntel=null}
  for(const unit of defenders)unit.coordinated=false;
  for(const unit of defenders)unit.experience=Math.min(5,unit.experience+1);
  if(attacker.owner===s.player||defender.owner===s.player){const playerAttacks=attacker.owner===s.player,ownLoss=playerAttacks?lossA:lossD,playerPrevailed=playerAttacks?attackerWins:!attackerWins,location=meeting?'opposing marches':target.name[0],locationZh=meeting?'反向行军途中':target.name[1];log(s,`${FACTIONS[s.player].short[0]} ${playerPrevailed?'prevailed':'was repulsed'} at ${location}. Casualties: own ${ownLoss.toLocaleString()}; enemy unknown.`,`${FACTIONS[s.player].short[1]}在${locationZh}${playerPrevailed?'占优':'失利'}。己方伤亡：${ownLoss.toLocaleString()}；敌方伤亡未知。`)}
  report.ownerAfter=target.owner;
  for(const lost of s.armies.filter(a=>a.men<=0&&a.characterId)){
    const person=s.world.characters[lost.characterId];if(!person||!person.alive)continue;person.location=null;person.missing={origin:target.id,remaining:3,year:s.year,month:s.month};
    if(lost.owner===s.player)log(s,`${CHARACTER_CATALOG[person.id].name[0]}'s location is unknown after the army was destroyed.`,`${CHARACTER_CATALOG[person.id].name[1]}的军队覆灭后，其位置不明。`);
  }
  for(const lost of s.armies.filter(a=>a.men<=0&&a.owner===s.player))recordEvent(s,{type:'armyDestroyed',category:'military',severity:'critical',factionId:lost.owner,regionId:target.id,armyId:lost.id,armyName:[...lost.name],battleId:report.id});
  s.armies=s.armies.filter(a=>a.men>0);
  return attackerWins;
}

function abortLanding(s,a,target){
  const aboard=!!a.move?.transportFleetId;
  finishArmyTransport(s,a,{defeated:true});
  if(!a.move?.returning)a.move=null;
  else if(aboard&&a.owner===s.player)log(s,
    `${a.name[0]} cannot land at ${target.name[0]}. Troops remain aboard until the convoy reaches a friendly harbor.`,
    `${a.name[1]}无法在${target.name[1]}登陆。部队须随船返回己方港口后才能下船。`);
  a.attackIntel=null;
  a.coordinated=false;
}
function arrive(s,a,dueMoves){
  if(a.move.transportFleetId&&!a.move.transportReady){a.move.remaining=0;return}
  const target=region(s,a.move.to);
  const remainingPath=a.move.path||[];
  if(target.owner!==a.owner&&!isWar(s,a.owner,target.owner)){abortLanding(s,a,target);return}
  const enemy=s.armies.find(other=>other.id!==a.id&&other.region===target.id&&other.owner!==a.owner&&isWar(s,a.owner,other.owner)&&!other.move);
  if(enemy){resolveBattle(s,a,enemy,target,{dueMoves});return}
  if(target.owner!==a.owner&&a.men<500){abortLanding(s,a,target);if(a.owner===s.player)log(s,`${a.name[0]} lacks the force to occupy ${target.name[0]}.`,`${a.name[1]}兵力不足，无法占领${target.name[1]}。`);return}
  const siegeReduction=localBuildingEffects(region(s,a.region)).siegeReduction||0;
  const from=a.region,movement=a.move;a.region=target.id;a.move=null;a.coordinated=false;a.attackIntel=null;recordMovement(s,a,from);
  if(target.owner!==a.owner){
    if(target.fort>0){a.siege={region:target.id,remaining:Math.max(1,target.fort*2-siegeReduction)};recordSiege(s,target,a,'begun');if(a.owner===s.player||target.owner===s.player)log(s,`${a.name[0]} began a siege at ${target.name[0]}.`,`${a.name[1]}开始围攻${target.name[1]}。`)}
    else {const previousOwner=target.owner,witnessed=a.owner===s.player||target.owner===s.player;target.owner=a.owner;target.loyalty=38;recordControl(s,target,previousOwner,'occupation',{armyId:a.id,attacker:a.owner});if(witnessed)log(s,`${FACTIONS[a.owner].short[0]} occupied ${target.name[0]}.`,`${FACTIONS[a.owner].short[1]}占领了${target.name[1]}。`)}
  }
  finishArmyTransport(s,{...a,move:movement});
  if(s.grandMap&&remainingPath.length&&!a.siege){
    const [next,...rest]=remainingPath,destination=region(s,next.id);
    if(destination&&(destination.owner===a.owner||isWar(s,a.owner,destination.owner))&&(!next.sea||canEmbark(s,a,region(s,a.region),destination))){
      let transport=null;
      if(next.sea){transport=commitArmyTransport(s,a,region(s,a.region),destination);if(!transport.ok)return;s.factions[a.owner].treasury-=8}
      const briefing=movement.routeBriefing;
      if(destination.owner!==a.owner&&a.owner===s.player){
        // Older saves and later hostile steps have no recorded order briefing.
        a.attackIntel=briefing?.regionId===next.id?briefing:{
          ...assessment(s,a.id,next.id,{months:next.months,sea:next.sea}),automaticLeg:true
        };
      }
      a.move={to:next.id,remaining:next.months,sea:next.sea,path:rest,final:rest.length?rest.at(-1).id:next.id,...(transport?{transportFleetId:transport.fleetId,transportReady:false}:{})};
      if(briefing&&rest.some(step=>step.id===briefing.regionId))a.move.routeBriefing=briefing;
    }
  }
}

// Naval payroll and maintenance settle after the land budget. Check debt
// once after both, before supply attrition, training and land combat.
function settleArrears(s){
  for(const [id,f] of Object.entries(s.factions)){
    const prior=Number.isSafeInteger(f.unpaidMonths)&&f.unpaidMonths>0?f.unpaidMonths:0;
    // A temporary overdraft or a balanced budget does not sustain a pay crisis.
    const crisis=f.treasury<=-100&&nationalBudget(s,id).projectedNet<0;
    const months=crisis?prior+1:0;
    if(months)f.unpaidMonths=months;else delete f.unpaidMonths;
    let departed=0;
    if(f.treasury<0){
      f.stability=Math.max(0,f.stability-3);
      for(const unit of s.armies)if(unit.owner===id&&unit.men>0){
        unit.morale=moraleAfterLoss(unit.morale,4,20);
        if(months>=DESERTION_MONTH){
          const loss=Math.floor(unit.men*DESERTION_PERCENT/100);
          unit.men-=loss;
          departed+=loss;
        }
      }
    }
    if(id===s.player&&(months===1||departed||(!months&&prior))){
      const major=months===1||months===DESERTION_MONTH;
      recordEvent(s,{type:'armyArrears',category:'economy',severity:major?'major':'routine',
        factionId:id,months,departed,prior,treasury:f.treasury});
    }
  }
}

function economy(s,openingDate){
  for(const [id,f] of Object.entries(s.factions)){
    const owned=s.regions.filter(r=>r.owner===id),effects=id==='rebels'?{}:activeEffects(s,id);
    const buildings=owned.map(r=>({r,e:localBuildingEffects(r)}));
    const budget=nationalBudget(s,id,openingDate);
    const taxFarmingContracts=new Set(budget.taxFarmingRegionIds);
    const patronagePorts=effects.merchantPatronageStrain?merchantPatronagePorts(s,id):new Set();
    f.treasury+=budget.landNet;
    f.food+=budget.foodNet;
    settleGranaryReserves(s,id);
    const shortage=foodShortageTier(f.food);
    if(shortage)f.lastFoodShortage={year:s.year,month:s.month,deficit:-f.food,tier:shortage};else delete f.lastFoodShortage;
    f.stability=Math.max(0,Math.min(100,f.stability+budget.stability+(budget.peace&&f.food>=0&&f.treasury>=0&&f.stability<60&&f.tax!=='high'?1:0)));
    f.legitimacy=Math.max(0,Math.min(100,f.legitimacy+budget.legitimacy));
    f.manpower+=budget.manpowerNet;
    if(shortage){f.stability=Math.max(0,f.stability-shortage);s.armies.filter(a=>a.owner===id&&a.men>0).forEach(a=>a.men=Math.max(0,a.men-Math.max(1,Math.round(a.men*(shortage===3?.04:shortage===2?.02:.01)))))}
    f.treasury=Math.max(-100,Math.round(f.treasury));
    f.foodCapacity=budget.foodCapacity;
    f.food=Math.max(-100,Math.min(f.foodCapacity,Math.round(f.food)));
    owned.forEach(r=>{
      const governor=governorLoyaltyEffect(s,r.id),works=localBuildingEffects(r),rural=productiveEstateRegion(r)&&s.month%3===0;
      const estateStrain=effects.estateLabor&&rural?1:0,tenantSupport=effects.tenantShares&&rural?1:0;
      const taxReview=s.grandMap&&f.tax==='high'&&effects.taxReview&&(r.integration??60)>=65?1:0;
      const recovery=budget.peace&&f.tax!=='high'&&f.treasury>=0;
      const taxPressure=({low:2,normal:0,high:-2}[f.tax])+taxReview+(recovery&&r.civicSatisfaction<60?2:0);
      const taxFarmingStrain=taxFarmingContracts.has(r.id)&&(s.month%3===0||f.tax==='high')?1:0;
      const publicWorksSupport=effects.publicWorksLoyalty&&s.month%3===0&&(r.buildings||[]).some(building=>PUBLIC_WORKS_BUILDINGS.has(building))?effects.publicWorksLoyalty:0;
      const centralStrain=effects.centralStrain&&s.month===12&&HOME_CULTURE[id]&&r.culture!==HOME_CULTURE[id]?effects.centralStrain:0;
      const consultationSupport=effects.consultationSupport&&s.month===12&&r.culture==='roman-local'&&(r.civicSatisfaction??r.loyalty)>=55&&r.loyalty<80?effects.consultationSupport:0;
      if(s.grandMap){
        const council=effects.hellenicCouncil&&s.month%3===0&&r.culture==='hellenic'&&(r.integration??60)>=45?1:0;
        const homeCulture=HOME_CULTURE[id];
        const culturalAccommodation=effects.culturalAccommodation&&s.month%3===0&&homeCulture&&r.culture!==homeCulture&&(r.integration??60)>=45?1:0;
        r.civicSatisfaction=Math.max(0,Math.min(100,(r.civicSatisfaction??r.loyalty)+taxPressure-shortage+(works.loyalty||0)+faithSatisfaction(s,r)-estateStrain+tenantSupport+council+culturalAccommodation-taxFarmingStrain));
        r.integration=Math.max(0,Math.min(100,(r.integration??60)+(governor>0?1:0)+Math.min(1,works.integration||0)+(effects.egyptianDecrees&&r.culture==='egypt'?1:0)));
      }
      r.loyalty=Math.max(0,Math.min(100,r.loyalty+(recovery&&r.loyalty<60?1:0)+({low:1,normal:0,high:-2}[f.tax])+taxReview-Math.max(0,shortage-1)+governor+(s.month%3===0?((effects.loyalty||0)+(effects.citizenRegistration&&citizenRegistrationSite(r,id)?effects.citizenRegistration:0)):0)+publicWorksSupport+consultationSupport-centralStrain+(works.loyalty||0)+(s.grandMap?(r.civicSatisfaction<30?-1:r.civicSatisfaction>75?1:0)+(r.integration<35?-1:0):0)-estateStrain+tenantSupport-taxFarmingStrain-(s.month%3===0&&patronagePorts.has(r.id)?effects.merchantPatronageStrain||0:0)));
    });
  }
  for(const site of s.regions)if(site.foodRequisitionRemaining>0){site.foodRequisitionRemaining--;if(!site.foodRequisitionRemaining)delete site.foodRequisitionLoss}
  advanceDemography(s);
}

function removeDepletedArmies(s,cause){
 const lost=s.armies.filter(a=>a.men<=0);
 if(!lost.length)return;
 for(const unit of lost){
  const person=s.world?.characters?.[unit.characterId];
  if(person?.alive&&!person.missing){
   person.location=null;person.missing={origin:unit.region,remaining:3,year:s.year,month:s.month};
   if(unit.owner===s.player){const name=CHARACTER_CATALOG[person.id]?.name||person.name||[person.id,person.id];log(s,`${name[0]}'s location is unknown after the army dissolved.`,`${name[1]}的军队溃散后，其位置不明。`)}
  }
  if(unit.owner===s.player){
   recordEvent(s,{type:'armyDestroyed',category:'military',severity:'critical',factionId:unit.owner,regionId:unit.region,armyId:unit.id,armyName:[...unit.name],cause});
   log(s,cause==='food'?`${unit.name[0]} dissolved after prolonged food shortages.`:`${unit.name[0]} dissolved after prolonged supply failure.`,cause==='food'?`${unit.name[1]}因长期缺粮而溃散。`:`${unit.name[1]}因长期补给中断而溃散。`);
  }
 }
 s.armies=s.armies.filter(a=>a.men>0);
}

function seasonalWaterStress(s){
  if(s.month!==7)return;
  for(const r of s.regions){
    if(!['plain','desert'].includes(r.terrain)||r.owner==='rebels')continue;
    const marker=[...r.id].reduce((n,c)=>n+c.charCodeAt(0),0)+Math.abs(s.year)*7;
    if(marker%9!==0)continue;
    const protection=localBuildingEffects(r).dryProtection||0;
    // A dry month can erase at most two months of this theater's own harvest.
    // The old fixed eight-food loss could exceed a small site's entire annual
    // output and turn one July event into a multi-year national famine.
    const exposedHarvest=Math.min(8,Math.ceil(Math.max(0,r.food)*2));
    const loss=Math.ceil(exposedHarvest*Math.max(0,8-protection)/8);
    s.factions[r.owner].food=Math.max(-100,s.factions[r.owner].food-loss);
    if(r.owner===s.player)log(s,`Water stress in ${r.name[0]} cost ${loss} food after local works.`,`水源紧张使${r.name[1]}损失${loss}粮食（水利工程已计入）。`);
  }
}

function rebellion(s){
  // A few starving stragglers cannot police a province indefinitely. Compare
  // the local force's morale-adjusted strength with half the uprising levy.
  const localDefenders=r=>s.armies.filter(a=>a.region===r.id&&a.owner===r.owner&&a.men>0&&!a.move);
  const localOrderStrength=r=>localDefenders(r).reduce((total,a)=>total+a.men*Math.max(0,Math.min(100,a.morale??50))/100,0);
  const candidate=s.regions.find(r=>r.owner!=='rebels'&&r.loyalty<25&&s.factions[r.owner].stability<60&&localOrderStrength(r)<1200);
  if(!candidate)return;
  const previousOwner=candidate.owner;
  const defenders=localDefenders(candidate);
  const uprising={id:`rebel${s.nextArmy++}`,name:['Provincial uprising','行省起义军'],owner:'rebels',region:candidate.id,men:2400,morale:59,skill:1,experience:0,commander:['Local leaders','地方首领'],move:null,siege:null};
  s.armies.push(uprising);
  if(!isWar(s,'rebels',previousOwner))s.wars.push(['rebels',previousOwner]);
  if(defenders.length){
    const succeeded=resolveBattle(s,uprising,defenders[0],candidate);
    const battleId=s.battles[0].id;
    if(!succeeded){
      // A repelled cell disperses unless it can withdraw into rebel territory.
      if(uprising.region===candidate.id)s.armies=s.armies.filter(a=>a.id!==uprising.id);
      candidate.loyalty=Math.max(candidate.loyalty,30);
    }
    recordRebellion(s,candidate,previousOwner,uprising.id,succeeded?'succeeded':'repelled',battleId);
    if(previousOwner===s.player)log(s,succeeded?`${candidate.name[0]} rose in rebellion and defeated the local garrison.`:`The local garrison repelled an uprising in ${candidate.name[0]}.`,succeeded?`${candidate.name[1]}爆发叛乱，击败当地驻军。`:`当地驻军击退了${candidate.name[1]}的叛乱。`);
  }else{
    candidate.owner='rebels';candidate.loyalty=45;
    recordRebellion(s,candidate,previousOwner,uprising.id);
    recordControl(s,candidate,previousOwner,'rebellion',{armyId:uprising.id});
    if(previousOwner===s.player)log(s,`${candidate.name[0]} has risen in rebellion and formed an armed faction.`,`${candidate.name[1]}爆发叛乱，形成了武装派系。`);
  }
}

function shortestStep(s,start,goal,owner,unit){
  // A fleet hired for a first friendly landing will dock with the army there.
  // Plan a later crossing with that same convoy, then recheck real availability
  // on arrival. Land travel leaves the convoy behind at its last harbor.
  // Keep cheaper arrivals at a junction even if they take more steps.
  // Each crossing costs 8. Only the leg actually ordered is charged.
  const funds=s.factions[owner]?.treasury??0;
  const queue=[[start,null,false,0]],spent=new Map([[`${start}|0`,0]]);
  while(queue.length){const [id,first,convoyHere,cost]=queue.shift();if(id===goal)return first;
    const here=region(s,id);
    for(const e of adjacent(id,s)){
      const r=region(s,e.to);if(!r||r.owner!==owner&&!isWar(s,owner,r.owner))continue;
      const nextCost=cost+(e.sea&&s.grandMap?8:0);
      if(e.sea&&s.grandMap&&nextCost>funds)continue;
      if(e.sea&&s.grandMap&&!canEmbark(s,unit,here,r)&&!(convoyHere&&here?.owner===owner&&here.port&&r.port))continue;
      const convoyNext=!!(e.sea&&r.owner===owner),key=`${e.to}|${Number(convoyNext)}`;
      if((spent.get(key)??Infinity)<=nextCost)continue;
      spent.set(key,nextCost);queue.push([e.to,first||e.to,convoyNext,nextCost]);
    }}
  return null;
}

// A field army consolidating a secondary theater can investigate another
// road before committing to the closest inland target. Port status and
// road connections are public. A longer coastal march must leave stores
// for the first follow-up levy and a further three months of operations.
function frontierAlternative(s,unit){
 if(!s.grandMap||unit.men<5000||unit.morale<65||unit.reconPending)return;
 const home=region(s,unit.region);
 if(!home?.port||home.owner!==unit.owner||region(s,'roma')?.owner!==unit.owner||['roma','italiaN','cisalpine'].includes(home.macro)||armySupply(s,unit)<.65)return;
 const borders=adjacent(home.id,s).filter(e=>!e.sea&&isWar(s,unit.owner,region(s,e.to)?.owner));
 if(borders.length<3||!borders.some(e=>!region(s,e.to).port))return;
 const roads=borders.filter(e=>e.road).map(e=>({site:region(s,e.to),distance:e.distance,plan:previewMarch(s,unit.id,e.to)}))
   .filter(x=>x.plan.ok&&x.plan.path.length===1&&!x.plan.sea&&x.plan.months<=3)
   .sort((a,b)=>a.plan.months-b.plan.months||a.distance-b.distance);
 if(roads.length<2)return;
 const budget=nationalBudget(s,unit.owner);
 const coastal=roads.slice(1).find(x=>x.site.port&&x.site.supply>=5&&
   s.factions[unit.owner].food>=20+(x.plan.months+3)*Math.max(0,-budget.foodNet));
 if(coastal)return coastal.site;
 // A road of equal duration can cut behind a frontier position. Only
 // investigate it if it continues into hostile territory beyond the fork.
 return roads.slice(1).find(x=>x.plan.months===roads[0].plan.months&&
   adjacent(x.site.id,s).some(e=>!e.sea&&e.road&&!borders.some(b=>b.to===e.to)&&
     isWar(s,unit.owner,region(s,e.to)?.owner)))?.site;
}

// A column already in central Italy can contest Rome one leg at a time.
// Use the march planner's terrain and river costs, then reassess after arrival.
function romanApproach(s,unit){
  const owner=unit.owner;
  if(!s.grandMap||!['senate','caesar'].includes(owner)||unit.men<3000||unit.morale<50)return;
  const capital=region(s,'roma'),home=region(s,unit.region);
  if(!capital||!isWar(s,owner,capital.owner)||home?.owner!==owner||
     !['italiaN','roma'].includes(home.macro)||armySupply(s,unit)<.6)return;
  const route=grandRoute(s,unit,capital.id,isWar);
  if(!route?.path.length||route.path.some(step=>step.sea))return;
  const first=route.path[0];
  if(first.months>1&&s.factions[owner].food<6)return;
  return first.id;
}

function peaceForceFloor(owned){
  return Math.max(6000,Math.min(12000,owned.length*220));
}

// Review only friendly positions and public land control. A new levy must
// have a local supply base, and a theater already defended can wait.
function peacefulMusterSite(s,owner,owned,mode='general'){
  const prepare=mode==='prepare';
  const field=s.armies.filter(a=>a.owner===owner&&a.men>0);
  if(field.reduce((n,a)=>n+a.men,0)>=peaceForceFloor(owned))return null;
  const guarded=new Set(field.filter(a=>a.men>=1200).map(a=>region(s,a.region)?.macro));
  const established=prepare?supplyNetwork(s,owner,true):null;
  const candidates=owned.filter(r=>(r.terrain==='urban'||r.port)&&r.loyalty>=55&&!guarded.has(r.macro)&&
    !field.some(a=>a.region===r.id)&&
    (mode!=='guard'||r.port&&r.grainReserve>0&&r.buildings.some(id=>id==='granary'||id==='supply-depot'))&&
    (prepare?r.port&&!established.has(r.id)&&armySupply(s,{owner,region:r.id})>=.68&&
      constructionCheck(s,owner,r.id,'granary').ok:armySupply(s,{owner,region:r.id})>=.8));
  const score=r=>owned.filter(other=>other.macro===r.macro).length+
    (r.terrain==='urban'?3:0)+adjacent(r.id,s).filter(e=>!e.sea&&region(s,e.to)?.owner!==owner).length;
  return candidates.sort((a,b)=>score(b)-score(a))[0];
}

// A national army total can mask an empty war theater when neutral land or
// water separates it from the court's other holdings. Inspect owned land
// components; do not use concealed enemy troop counts to choose a frontier.
function uncoveredLandWarFront(s,owner,owned){
 const byId=new Map(owned.map(site=>[site.id,site]));
 const field=new Set(s.armies.filter(a=>a.owner===owner&&a.men>=1200).map(a=>a.region));
 const seen=new Set();
 for(const site of owned){
  if(seen.has(site.id))continue;
  const component=[site.id];seen.add(site.id);
  for(let i=0;i<component.length;i++)for(const edge of adjacent(component[i],s)){
   if(edge.sea||seen.has(edge.to)||!byId.has(edge.to))continue;
   seen.add(edge.to);component.push(edge.to);
  }
  if(component.some(id=>field.has(id)))continue;
  const front=component.map(id=>byId.get(id)).filter(r=>adjacent(r.id,s).some(edge=>!edge.sea&&isWar(s,owner,region(s,edge.to)?.owner))).sort((a,b)=>b.supply-a.supply)[0];
  if(front)return front;
 }
 return null;
}

// A rebellion can sever a land route in an existing war. Only a command with
// a real field army and an otherwise unreachable enemy may open that front.
function rebelsBlockWarFront(s,owner,unit){
  const reachesEnemy=allowRebels=>{
    const queue=[unit.region],seen=new Set(queue);
    for(let i=0;i<queue.length;i++){
      const id=queue[i];
      for(const edge of adjacent(id,s)){
        if(edge.sea||seen.has(edge.to))continue;
        const next=region(s,edge.to),enemy=next.owner!==owner&&next.owner!=='rebels'&&isWar(s,owner,next.owner);
        if(enemy)return true;
        if(next.owner!==owner&&!isWar(s,owner,next.owner)&&!(allowRebels&&next.owner==='rebels'))continue;
        seen.add(edge.to);queue.push(edge.to);
      }
    }
    return false;
  };
  return !reachesEnemy(false)&&reachesEnemy(true);
}

// AI uses its own reports and approximate sightings, never the real enemy roster.
// After two years, a numerical report fades gradually toward an uncertain prior.
export function estimatedStrength(s,observer,target){
 const k=s.knowledge?.[observer]?.[target],age=x=>intelligenceAge(s,x)??NaN;
 const sightings=Object.values(k?.sightings||{}).filter(x=>age(x)>=0&&age(x)<=24).length,prior=4000+Math.min(5,sightings)*1000;
 const latest=(k?.reports||[]).filter(x=>x.kind==='strength'&&Number.isFinite(x.value)&&age(x)>=0).sort((a,b)=>age(a)-age(b))[0];
 if(!latest)return prior;const weight=Math.max(0,Math.min(1,1-(age(latest)-24)/24));return Math.round(prior+(latest.value-prior)*weight);
}
const INDEPENDENT_COMMANDS=new Set(['egypt','numidia','mauretania','armenia','parthia','galatia','bosporus']);
function freshForeignStrength(s,observer,target){
 return (s.knowledge?.[observer]?.[target]?.reports||[]).filter(report=>{
  const age=intelligenceAge(s,report);
  return report.kind==='strength'&&Number.isFinite(report.value)&&report.confidence!=='rumor'&&report.confidence!=='disputed'&&['envoy','spy'].includes(report.source)&&age!=null&&age<=12;
 }).sort((a,b)=>observationIndex(b)-observationIndex(a))[0]||null;
}
function independentNeighbors(s,owner,owned){
 const ids=new Set();
 for(const site of owned)for(const edge of adjacent(site.id,s)){
  if(edge.sea)continue;
  const target=region(s,edge.to)?.owner;
  if(target&&target!==owner&&target!=='rebels')ids.add(target);
 }
 return [...ids];
}
function independentPosture(s,owner,owned){
 const f=s.factions[owner],neighbors=independentNeighbors(s,owner,owned),atWar=s.wars.some(w=>w.includes(owner)),now=s.year*12+s.month;
 const rival=target=>relation(s,owner,target)<0||relation(s,owner,target)<=0&&s.alliances.some(pair=>pair.includes(owner)&&isWar(s,pair.find(id=>id!==owner),target));
 if(s.month===6&&!atWar&&f.treasury>=40&&f.food>=12){
  const target=neighbors.filter(id=>!isAllied(s,owner,id)&&rival(id)&&!freshForeignStrength(s,owner,id)).sort((a,b)=>relation(s,owner,a)-relation(s,owner,b))[0];
  if(target)queueMission(s,owner,target,'envoy','strength');
 }
 if(s.month!==12)return;
 if(!atWar&&f.treasury>=48&&f.food>=12&&f.stability>=40&&now-(s.aiWarCooldowns?.[owner]??-Infinity)>=18){
  const candidate=neighbors.filter(id=>!isAllied(s,owner,id)&&rival(id)).map(id=>({id,report:freshForeignStrength(s,owner,id)})).filter(x=>x.report).sort((a,b)=>relation(s,owner,a.id)-relation(s,owner,b.id))[0];
  if(candidate){
   const realm=s.regions.filter(r=>r.owner===candidate.id).length,reported=Math.max(2000,candidate.report.value),publicScale=Math.max(1,Math.sqrt(realm/Math.max(1,owned.length)));
   const ready=strength(s,owner)>=Math.max(4000,reported*1.25*publicScale)&&s.armies.some(a=>a.owner===owner&&a.men>=2000&&armySupply(s,a)>=.6);
   const chance=Math.min(.3,.1+Math.max(0,-relation(s,owner,candidate.id))*.003+(s.wars.some(w=>w.includes(candidate.id))?.06:0));
   if(ready&&rnd(s)<chance&&diplomacy(s,owner,candidate.id,'war')){(s.aiWarCooldowns||={})[owner]=now;return}
  }
 }
 const partner=neighbors.filter(id=>id!==s.player&&!isWar(s,owner,id)&&!isAllied(s,owner,id)&&relation(s,owner,id)>=20).sort((a,b)=>relation(s,owner,b)-relation(s,owner,a))[0];
 if(partner){if(relation(s,owner,partner)>=30)diplomacy(s,owner,partner,'alliance');else if(f.treasury>=34)diplomacy(s,owner,partner,'improve');return}
 if(!atWar&&f.treasury>35){const neighbor=neighbors.find(id=>relation(s,owner,id)>=0&&!isAllied(s,owner,id));if(neighbor&&rnd(s)<.2)diplomacy(s,owner,neighbor,'improve')}
}
// Use friendly readiness and known territorial control only. A deficit does
// not justify uncovering a border or abandoning a supply junction.
export function aiEmergencyRelease(s,owner){
  const f=s.factions[owner];
  if(!s.grandMap||!f||owner===s.player||owner==='rebels'||f.treasury>=0||f.stability>=45)return;
  const elapsed=e=>campaignMonthsBetween(e.year,e.month,s.year,s.month);
  const last=f.lastEmergencyRelease;
  if(last&&elapsed(last)<3)return;
  const net=nationalBudget(s,owner).projectedNet;
  if(net>0)return;
  const choices=emergencyReleasePlan(s,owner)?.options;
  if(!choices?.length)return;
  const field=s.armies.filter(a=>a.owner===owner&&a.men>0);
  if(field.length===1){
    // Keep the last army intact unless desertion is imminent and a smaller
    // discharge can remove its recurring cause before the next settlement.
    if(net>=0||f.treasury> -100||!Number.isSafeInteger(f.unpaidMonths)||f.unpaidMonths<DESERTION_MONTH-1)return;
    const a=field[0];
    if(a.aiGarrisonRegion||a.aiCoastalGuard||a.aiCoastalRelief||a.stance==='hold'||
       s.battles?.some(b=>b.region===a.region&&b.year===s.year&&b.month===s.month))return;
    const cut=emergencyReleasePlan(s,owner,true)?.options.find(o=>o.id===a.id);
    if(cut?.net>=0&&cut.saving>0)return emergencyRelease(s,a.id,owner,true);
    return;
  }
  if(field.length<2)return;
  const total=field.reduce((n,a)=>n+a.men,0);
  const minimum=Math.max(6000,Math.min(12000,s.regions.filter(r=>r.owner===owner).length*220));
  const junctions=supplyBottlenecks(s,owner);
  const current=event=>event?.year===s.year&&event?.month===s.month;
  const eligible=choices.filter(choice=>{
    if(choice.saving<=0||total-choice.released<minimum)return false;
    const a=field.find(unit=>unit.id===choice.id),r=region(s,a.region);
    if(a.aiGarrisonRegion||a.stance==='hold'||a.characterId||current(a.lastStrategicRetreat)||current(a.lastSiegeCapture))return false;
    if(['roma','cisalpine',owner].includes(r.id)||r.loyalty<45||junctions.has(r.id))return false;
    if(s.militaryAlerts?.some(e=>e.owner===owner&&e.regionId===r.id&&(intelligenceAge(s,e)??Infinity)<=1))return false;
    if(s.battles?.some(b=>current(b)&&b.region===r.id))return false;
    return !adjacent(r.id,s).some(edge=>isWar(s,owner,region(s,edge.to)?.owner));
  });
  // Prefer a small cut that actually returns the budget to surplus.
  const best=eligible.sort((a,b)=>Number(b.net>0)-Number(a.net>0)||
    (a.net>0?a.released-b.released:b.saving-a.saving)||b.remaining-a.remaining)[0];
  if(best)return emergencyRelease(s,best.id,owner);
}

// Count only formations able to join the same land attack on the same
// month. A national strength estimate cannot tell us who can cross a river.
function reportedFrontReserve(s,owner){
  const ready=s.armies.filter(a=>a.owner===owner&&a.men>=1200&&!a.move&&!a.siege&&!a.trainingRemaining&&!a.reconPending&&!a.aiGarrisonRegion);
  const fronts=[];
  for(const unit of ready){
    const home=region(s,unit.region);
    if(home?.owner!==owner||home.loyalty<55||unit.men>6000)continue;
    for(const edge of adjacent(home.id,s)){
      const target=region(s,edge.to);
      if(edge.sea||!target||!isWar(s,owner,target.owner))continue;
      const report=latestRecon(s,owner,target.id);
      if(!report||report.age>3||report.disputed||!Number.isFinite(report.min)||!Number.isFinite(report.max)||report.min<=0)continue;
      const estimate=(report.min+report.max)/2;
      if(unit.men>=estimate||armySupply(s,unit)<.6)continue;
      const march=previewMarch(s,unit.id,target.id);
      if(!march.ok||march.path.length!==1||march.path[0].sea)continue;
      const partner=ready.filter(other=>{
        if(other===unit||other.men<=1200||!adjacent(other.region,s).some(e=>!e.sea&&e.to===target.id))return false;
        const plan=previewMarch(s,other.id,target.id);
        return plan.ok&&plan.path.length===1&&!plan.path[0].sea&&plan.months===march.months&&armySupply(s,other)>=.5;
      }).sort((a,b)=>b.men-a.men)[0];
      const local=unit.men+(partner?.men||0);
      if(local>=estimate||local>=9000)continue;
      if(s.armies.some(a=>a.owner===owner&&(a.move?.to===target.id||a.reconPending?.kind==='reinforce'&&a.region===home.id)))continue;
      fronts.push({unit,shortfall:estimate-local});
    }
  }
  return fronts.sort((a,b)=>b.shortfall-a.shortfall)[0]?.unit;
}

// Both sides earn preparation only during monthly operational settlement.
function orderHold(unit){
  if(unit.stance==='hold')return;
  unit.stance='hold';
  unit.prepared=0;
}

// A defeated army can request replacements before the next regular levy.
// Use its own dated contact, never an enemy unit's current position.
function reinforceRetreat(s,owner){
 const losses=(s.battles||[]).filter(b=>b.year===s.year&&b.month===s.month&&!b.meeting&&
  b.attackerWins&&b.defender?.owner===owner&&b.lossD>=b.defender.men/2&&isWar(s,owner,region(s,b.region)?.owner));
 if(!losses.length)return;
 const f=s.factions[owner],budget=nationalBudget(s,owner);
 if(f.manpower<6000||f.treasury<48+6*Math.max(0,3-budget.projectedNet)||
    f.food<18+6*Math.max(0,3-budget.foodNet))return;
 const field=s.armies.filter(a=>a.owner===owner&&a.men>0);
 if(field.some(a=>a.reconPending?.kind==='reinforce'))return;
 for(const battle of losses){
  const report=latestRecon(s,owner,battle.region);
  if(report?.source!=='battle'||report.age!==0||report.disputed||!Number.isFinite(report.min))continue;
  const unit=field.find(a=>a.id===report.armyId);
  if(!unit||unit.men<1200||unit.men>=6000||unit.move||unit.siege||unit.reconPending||unit.trainingRemaining)continue;
  const home=region(s,unit.region);
  if(home?.owner!==owner||(!home.port&&home.terrain!=='urban')||home.loyalty<55||armySupply(s,unit)<.6)continue;
  if(!adjacent(home.id,s).some(edge=>!edge.sea&&edge.to===battle.region))continue;
  const defenders=field.filter(a=>(a.region===home.id&&!a.move)||(a.move?.to===home.id&&a.move.remaining<=1));
  if(defenders.reduce((n,a)=>n+a.men,0)>=report.min)continue;
  if(requestReinforcements(s,unit.id,owner).ok){
   unit.aiRally={year:s.year,month:s.month,home:home.id,front:battle.region};
   orderHold(unit);
   return;
  }
 }
}

// For planning only. Keep each report intact for the historical record.
// Budget for the largest credible estimate when same-month sources disagree.
function planningRecon(s,owner,regionId){
 const reports=reconReports(s,owner,regionId),latest=reports[0];
 if(!latest)return null;
 const current=reports.filter(r=>r.age===latest.age&&Number.isFinite(r.min)&&Number.isFinite(r.max));
 if(!current.some(r=>r.disputed))return latest;
 const largest=current.reduce((a,b)=>a.min+a.max>=b.min+b.max?a:b);
 return {...latest,min:largest.min,max:largest.max,disputed:true,upperBound:Math.max(...current.map(r=>r.max))};
}
// Let prosperous courts return a sustained peace dividend to households.
// Use the actual reduced-rate forecast, including suspended tax contracts.
// Separate entry and exit thresholds keep one purchase from flipping policy.
function reviewPeaceTaxes(s,owner){
 if(!s.grandMap||owner===s.player||owner==='rebels')return;
 const f=s.factions[owner],war=s.wars.some(w=>w.includes(owner));
 if(f.aiPeaceRelief){
  if(f.tax==='low'&&!war&&f.treasury>=300&&nationalBudget(s,owner).projectedNet>=3)return;
  if(f.tax==='low')f.tax='normal';
  delete f.aiPeaceRelief;
  return;
 }
 if(war||s.month!==1||f.tax!=='normal'||f.treasury<600)return;
 const forecast={...s,factions:{...s.factions,[owner]:{...f,tax:'low'}}};
 if(nationalBudget(forecast,owner).projectedNet>=10){
  f.tax='low';
  f.aiPeaceRelief=true;
 }
}
// A court that already called on its towns can cover a payroll crisis
// for one quarter. High taxation uses the ordinary civic and loyalty costs.
function reviewWarTaxes(s,owner,owned){
 if(!s.grandMap||owner===s.player||owner==='rebels')return;
 const f=s.factions[owner],active=f.aiWarTax===true;
 if(active&&f.tax!=='high'){delete f.aiWarTax;return}
 const now=campaignMonthIndex(s.year,s.month),last=s.aiWarTaxDates?.[owner];
 if(!active){
  // Contributions use the original save's year*12+month clock.
  const stamp=s.lastWarContribution?.[owner];
  const sinceCall=fiscalAge(s,stamp);
  if(f.tax!=='normal'||f.treasury>0||!Number.isFinite(sinceCall)||sinceCall<0||sinceCall>=12||
     Number.isFinite(last)&&now-last<12)return;
 }
 const rateBudget=tax=>nationalBudget({...s,factions:{...s.factions,[owner]:{...f,tax}}},owner);
 const normal=rateBudget('normal');
 const supported=s.wars.some(w=>w.includes(owner)&&!w.includes('rebels'))&&
   f.stability>=45&&f.food>=12&&f.treasury<24&&normal.projectedNet<0&&
   owned.every(r=>r.loyalty>=30&&(r.civicSatisfaction??r.loyalty)>=30)&&
   owned.filter(r=>r.loyalty>=55&&(r.civicSatisfaction??r.loyalty)>=50).length>=owned.length*.75;
 if(active){
  if(!supported||!Number.isFinite(last)||now-last>=3||now<last){
   f.tax='normal';delete f.aiWarTax;
  }
 }else if(supported&&rateBudget('high').projectedNet>normal.projectedNet){
  f.tax='high';f.aiWarTax=true;
  (s.aiWarTaxDates??={})[owner]=now;
 }
}
export function aiTurn(s,owner){
  const f=s.factions[owner],owned=s.regions.filter(r=>r.owner===owner);
  if(!owned.length)return;
  reviewPeaceTaxes(s,owner);
  reviewWarTaxes(s,owner,owned);
  // Hold each alerted position once. Budget checks run again after each
  // response so a second alarm cannot spend the first garrison's resources.
  const alerted=new Set((s.militaryAlerts||[]).filter(a=>a.owner===owner&&
    (intelligenceAge(s,a)??Infinity)<=1&&region(s,a.regionId)?.owner===owner).map(a=>a.regionId));
  const willingToRisk=(report,men)=>['scouts','probe'].includes(report?.source)&&report.age<=3&&report.min==null&&f.treasury<30&&men>=5000;
  const newlyRecruited=new Set(),recruitHere=(regionId,garrison=false)=>{if(garrison&&f.food+6*(nationalBudget(s,owner).foodNet-3)<12)return false;const before=s.armies.length;if(!recruit(s,regionId,owner))return false;const unit=s.armies[before];newlyRecruited.add(unit.id);if(garrison)unit.aiGarrisonRegion=regionId;return true};
  // Spare a recently occupied port the loyalty cost of another levy.
  // Eligibility is checked again at embarkation, after a naval phase.
  const reliefTargets=new Set(),standby=new Set();
  const exposedPort=id=>adjacent(id,s).some(e=>!e.sea&&isWar(s,owner,region(s,e.to)?.owner));
  if(s.grandMap&&owner!==s.player&&s.naval)for(const a of s.armies){
    if(a.owner!==owner)continue;
    if(a.aiCoastalGuard){
      const port=a.aiCoastalGuard;
      const exposed=region(s,port)?.owner===owner&&exposedPort(port);
      if(!exposed||a.move?.returning||(!a.move&&a.region!==port)){
        if(a.aiGarrisonRegion===port)delete a.aiGarrisonRegion;
        delete a.aiCoastalGuard;
      }else if(a.move)reliefTargets.add(port);
    }
    const plan=a.aiCoastalRelief;
    if(!plan)continue;
    delete a.aiCoastalRelief;
    // A failed pickup must not become an immediate assault on a lost port.
    standby.add(a.id);
    const target=region(s,plan.to),origin=region(s,a.region);
    if(!target?.port||target.owner!==owner||!origin?.port||origin.owner!==owner||
       a.region!==plan.from||intelligenceAge(s,plan)!==1||!exposedPort(target.id)||
       a.move||a.siege||a.reconPending||a.trainingRemaining||f.treasury<8)continue;
    const order=previewMarch(s,a.id,target.id);
    if(!order.ok||order.path.length!==1||!order.path[0].sea||reportedTransportDanger(s,a,target))continue;
    if(moveArmy(s,a.id,target.id).ok){
      a.aiGarrisonRegion=a.aiCoastalGuard=target.id;
      reliefTargets.add(target.id);
    }
  }
  const raiseAcrossWater=(target,front)=>{
    if(!s.grandMap||!s.naval||owner===s.player||!target?.port||target.owner!==owner||
       target.loyalty>=40||front.men<3000||front.morale<45||front.trainingRemaining||
       f.treasury<56||f.food<24||!exposedPort(target.id))return false;
    const budget=nationalBudget(s,owner);
    if(budget.projectedNet<3||budget.foodNet<3)return false;
    for(const edge of adjacent(target.id,s)){
      if(!edge.sea)continue;
      const origin=region(s,edge.to);
      if(!origin?.port||origin.owner!==owner||origin.loyalty<60||
         adjacent(origin.id,s).some(e=>!e.sea&&(e.to===target.id||isWar(s,owner,region(s,e.to)?.owner))))continue;
      const quote=recruitmentQuote(s,origin.id,owner);
      if(!quote.ok||quote.cost+8+24>f.treasury)continue;
      const squadron=reliefSquadron(s,owner,origin.id,target.id,quote.men);
      if(!squadron||!recruitHere(origin.id))continue;
      const levy=s.armies.at(-1);
      levy.aiCoastalRelief={from:origin.id,to:target.id,fleetId:squadron.id,year:s.year,month:s.month};
      if(squadron.port!==origin.id)orderFleet(s,owner,squadron.id,'return',origin.id);
      reliefTargets.add(target.id);
      orderHold(front);
      standby.add(front.id);
      return true;
    }
    return false;
  };
  // Upkeep is paid before docking, even in the destination sea zone.
  // Count each already paid reinforcement once when forecasting pay.
  const canCoverMuster=months=>{
    if(!months)return true;
    const pending=s.armies.filter(a=>a.owner===owner&&a.reconPending?.kind==='reinforce').length;
    const forecast=nationalBudget({...s,armies:[...s.armies,{owner,men:3000*(pending+1)}]},owner);
    return f.treasury-24+months*forecast.projectedNet>=0;
  };
  const raiseAt=(regionId,routine=false)=>{
    if(reliefTargets.has(regionId))return false;
    if(s.armies.some(a=>a.owner===owner&&a.region===regionId&&a.reconPending?.kind==='reinforce'))return false;
    const stationed=s.grandMap?s.armies.filter(a=>a.owner===owner&&a.region===regionId&&a.men>0&&!a.move&&!a.siege&&!a.reconPending):[];
    if(stationed.some(a=>a.men>=6000))return false;
    const front=stationed.sort((a,b)=>b.men-a.men)[0];
    if(front?.men>=3000){
      // Reserve payroll through docking on multi-month returns. A squadron
      // already in port waters leaves the immediate relief decision alone.
      const months=fleetReturnMonths(s,owner);
      // A staffed post without a current alarm can wait a quarter.
      // Do not let a routine order spend the payroll reserved for a return.
      const cover=s.grandMap&&routine&&!alerted.has(regionId)?Math.max(3,months):months;
      if(cover>1&&!canCoverMuster(cover))return false;
    }
    if(front&&raiseAcrossWater(region(s,regionId),front))return true;
    return front&&requestReinforcements(s,front.id,owner).ok||recruitHere(regionId);
  };
  for(const site of alerted){
    if(f.treasury<40||f.food<6||f.manpower<3000)break;
    raiseAt(site);
  }
  const outnumbered=s.wars.some(w=>w.includes(owner)&&s.regions.filter(r=>r.owner===w.find(id=>id!==owner)).length>owned.length*1.5);
  // Once Rome is held, the public reserve can fund a real field decision.
  // Waiting for deep debt made this one-time, costly option irrelevant to the
  // garrison and reinforcement decisions for which the player can use it.
  if(owner==='caesar'&&f.treasury<24&&nationalBudget(s,owner).projectedNet<0)seizeAerarium(s,owner);
  if(owner!=='rebels'&&f.treasury<30&&nationalBudget(s,owner).projectedNet<0)collectWarContributions(s,owner);
  // A displaced squadron draws full pay until it reaches a friendly harbor.
  // Use abundant, replenishing stores before repeated arrears break morale.
  if(owner!==s.player&&f.treasury<0&&(f.stability<45||
     f.food>=90&&s.naval?.fleets.some(v=>v.owner===owner&&!v.port&&v.order?.kind==='return'&&v.order.targetPort)&&
     nationalBudget(s,owner).foodNet>=0))sellReserveGrain(s,owner);
  aiEmergencyRelease(s,owner);
  if(s.grandMap&&owner!==s.player&&owner!=='rebels'&&!newlyRecruited.size)reinforceRetreat(s,owner);
  const peaceful=s.grandMap&&owner!=='rebels'&&!s.wars.some(w=>w.includes(owner));
  if(peaceful){
    const now=s.year*12+s.month,last=s.aiLevyReleaseDates?.[owner]??-Infinity;
    // Older saves store a raw year * 12 + month stamp. Skip year zero.
    const elapsed=fiscalAge(s,last);
    if(owner!==s.player&&elapsed>=3){
      const field=s.armies.filter(a=>a.owner===owner&&a.men>0);
      const eligible=field.filter(a=>!a.aiGarrisonRegion&&a.men>1500&&!a.move&&!a.siege&&!a.reconPending&&!a.trainingRemaining&&region(s,a.region)?.owner===owner).sort((a,b)=>b.men-a.men);
      // Save part of a stranded levy before attrition destroys it. A unit
      // with a functioning port or stocked local store is not isolated.
      const stranded=eligible.find(a=>encircled(s,a)&&armySupply(s,a)<.5);
      const surplus=field.reduce((n,a)=>n+a.men,0)>peaceForceFloor(owned)+1500;
      // After defeat a reduced tax base may no longer support the ordinary
      // peacetime force. Keep a field detachment, and only make a paid-down
      // levy decision when the next quarter cannot cover the current deficit.
      const defeated=s.civilWarOutcome?.loser===owner;
      const budget=(surplus||defeated)&&(f.treasury<80||f.food<24)?nationalBudget(s,owner):null;
      const net=f.treasury<80&&budget?budget.projectedNet:0;
      // A balanced month cannot repay an existing debt.
      const retreatBudget=defeated&&((net<0&&f.treasury+3*net<=0)||(net===0&&f.treasury<0));
      // A defeated court can balance the payroll and still run out of food.
      // Keep the last command and all garrisons. Retire the smallest levy
      // that actually improves the rounded ration balance before starvation.
      const rationRisk=budget&&field.length>1&&f.food<24&&
        (budget.foodNet<0&&f.food+3*budget.foodNet<=6||budget.foodNet===0&&f.food<0);
      const relief=rationRisk&&eligible.slice().reverse().find(a=>{
        if(a.aiCoastalGuard||a.aiCoastalRelief||a.characterId)return false;
        const quote=levyReleaseQuote(s,a.id,owner);
        if(!quote.ok)return false;
        const armies=s.armies.map(b=>b===a?{...b,men:quote.remaining}:b);
        return nationalBudget({...s,armies},owner).foodNet>budget.foodNet;
      });
      const candidate=stranded||relief||((surplus&&net<0||retreatBudget)&&eligible.find(a=>a.men>3000));
      if(candidate&&releaseLevies(s,candidate.id,owner).ok){
        s.aiLevyReleaseDates??={};
        s.aiLevyReleaseDates[owner]=now;
      }
    }
  }
  // Protect a stocked port before discretionary December purchases. Budget
  // for one levy, two further levy costs and a year of rounded upkeep.
  if(peaceful&&s.month===12&&!newlyRecruited.size&&f.treasury>=24+48+36&&
     f.food>=60&&f.manpower>=6000&&f.stability>=45){
    const guardBudget=nationalBudget(s,owner);
    if(guardBudget.foodNet>=4&&guardBudget.projectedNet>=6){
      const base=peacefulMusterSite(s,owner,owned,'guard');
      if(base)recruitHere(base.id);
    }
  }
  const emergencyProvisionsUsed=owner!=='rebels'&&f.food<24&&nationalBudget(s,owner).foodNet<0&&collectEmergencyProvisions(s,owner).ok;
  const civilianReserve=outnumbered?24+3*Math.max(0,-nationalBudget(s,owner).projectedNet):0;
  const reconFoodReserve=outnumbered?9+3*Math.max(0,-nationalBudget(s,owner).foodNet):0;
  const canFundScouts=(cost,foodCost=2)=>!emergencyProvisionsUsed&&f.treasury>=cost+civilianReserve&&f.food>=foodCost+reconFoodReserve;
  const canFundProbe=()=>!emergencyProvisionsUsed&&f.food>=3+reconFoodReserve;
  if(s.grandMap&&outnumbered&&f.treasury>=24&&f.food>=6&&f.manpower>=3000){
    const exposedWin=(s.battles||[]).find(b=>b.year===s.year&&b.month===s.month&&b.attacker?.owner===owner&&b.attackerWins&&region(s,b.region)?.owner===owner&&adjacent(b.region,s).some(e=>isWar(s,owner,region(s,e.to)?.owner)));
    if(exposedWin)raiseAt(exposedWin.region);
    else{
      const siegeWin=s.armies.find(a=>a.owner===owner&&a.lastSiegeCapture?.year===s.year&&a.lastSiegeCapture.month===s.month&&a.lastSiegeCapture.regionId===a.region&&region(s,a.region)?.owner===owner&&region(s,a.region)?.terrain==='urban');
      // A new urban garrison can wait for a fleet's final pay period.
      if(siegeWin&&canCoverMuster(fleetReturnMonths(s,owner))){
        const garrison=s.armies.some(a=>a!==siegeWin&&a.owner===owner&&a.region===siegeWin.region&&a.men>0);
        if(siegeWin.men>=6000&&!garrison)recruitHere(siegeWin.region,true);
        else raiseAt(siegeWin.region);
      }
    }
  }
  if(owner!=='rebels'){
    const d=s.development[owner];
    const learningKnowledge=(recipient,branch,id)=>recipient.research?.branch===branch&&recipient.research.id===id||recipient.trade.some(t=>t.branch===branch&&t.id===id);
    const localLoyaltyRisk=()=>{const effects=activeEffects(s,owner);return (effects.loyalty||0)-(effects.centralStrain&&owned.some(r=>r.culture!==HOME_CULTURE[owner]&&(r.loyalty??70)<=65)?effects.centralStrain:0)};
    const budget=nationalBudget(s,owner),atWar=s.wars.some(w=>w.includes(owner)),loyaltyEffect=localLoyaltyRisk();
    const taxFarmingSites=projected=>projected.taxFarmingRegionIds.map(id=>owned.find(r=>r.id===id)).filter(Boolean);
    const unsafeNewTaxFarming=projected=>taxFarmingSites(projected).length>taxFarmingSites(budget).length&&(budget.projectedNet>=0||taxFarmingSites(projected).some(r=>(r.loyalty??70)<65||(r.civicSatisfaction??r.loyalty??70)<65));
    const restoreStability=f.stability<=55&&budget.stability<0;
    const restoreLoyalty=owned.some(r=>(r.loyalty??70)<=55)&&loyaltyEffect<0;
    const restoreTaxFarming=taxFarmingSites(budget).some(r=>(r.loyalty??70)<=55||(r.civicSatisfaction??r.loyalty??70)<=55);
    const restoreDebt=f.treasury<5&&budget.projectedNet<0;
    // A retreat can leave public works without a single beneficiary.
    // In debt there is no cash for another build. Retire the idle subsidy
    // through the ordinary transition, including its legitimacy cost.
    const worksSlot=d.slots.economy.indexOf('public-works');
    if(s.grandMap&&atWar&&owner!==s.player&&!d.adoption&&worksSlot>=0&&
       f.treasury<0&&budget.projectedNet<0&&
       !owned.some(r=>r.construction||r.buildings?.some(id=>PUBLIC_WORKS_BUILDINGS.has(id)))){
      // A return voyage can cause a short overdraft. Avoid spending
      // legitimacy when laying up at the destination will balance the books.
      const relief=(s.naval?.fleets||[]).reduce((sum,v)=>{
        const port=v.order?.targetPort;
        if(v.owner!==owner||v.port||v.order?.kind!=='return'||!port||
           !owned.some(r=>r.id===port&&r.port))return sum;
        return sum+fleetUpkeepDue(v)-fleetUpkeepDue({...v,port,reserve:true});
      },0);
      if(budget.projectedNet+relief<0)removeIdea(s,owner,'economy',worksSlot);
    }
    if(!atWar&&!d.adoption&&(restoreStability||restoreLoyalty||restoreTaxFarming||restoreDebt)){
      const removable=Object.entries(d.slots).flatMap(([category,slots])=>slots.map((id,slot)=>({category,slot,id})).filter(entry=>entry.id)).map(entry=>{
        d.slots[entry.category][entry.slot]=null;
        let after,afterLoyalty;
        try{after=nationalBudget(s,owner);afterLoyalty=localLoyaltyRisk()}
        finally{d.slots[entry.category][entry.slot]=entry.id}
        return {...entry,after,afterLoyalty};
      }).filter(entry=>{
        const repairs=restoreStability&&entry.after.stability>budget.stability||restoreLoyalty&&entry.afterLoyalty>loyaltyEffect||restoreTaxFarming&&taxFarmingSites(entry.after).length<taxFarmingSites(budget).length||restoreDebt&&entry.after.projectedNet>=0&&entry.after.projectedNet>budget.projectedNet;
        // A cash reserve can fund a temporary deficit while a damaging policy
        // is withdrawn; keeping it until local support collapses costs revenue too.
        const runway=entry.after.projectedNet>=0||f.treasury-(f.treasury>=5?5:0)+12*entry.after.projectedNet>=12;
        return repairs&&runway&&entry.after.stability>=budget.stability&&entry.afterLoyalty>=loyaltyEffect;
      })
        .sort((a,b)=>(b.after.stability-budget.stability)*12+b.afterLoyalty-((a.after.stability-budget.stability)*12+a.afterLoyalty)||taxFarmingSites(a.after).length-taxFarmingSites(b.after).length||b.after.projectedNet-a.after.projectedNet);
      if(removable.length)removeIdea(s,owner,removable[0].category,removable[0].slot);
    }
    const foodPressure=f.food<60&&budget.foodNet<=4;
    const unsettled=f.stability<60||owned.some(r=>(r.loyalty??70)<55);
    const categoryNeed={military:atWar?9:3,government:unsettled?9:5,diplomacy:atWar?5:7,economy:budget.projectedNet<0?11:6,culture:unsettled?6:5};
    const unworkable=new Set(['cultural-base','local-support','priesthood','building','conflict','prerequisite']);
    const categoryScore=category=>{
      const slots=d.slots[category],empty=slots.indexOf(null);
      const usableKnown=d.knownIdeas.filter(id=>{
        const idea=IDEAS.find(item=>item.id===id);
        if(idea?.category!==category)return false;
        if(empty<0||slots.includes(id))return true;
        const plan=ideaAdoptionPlan(s,owner,id,empty);
        // Blocked knowledge cannot satisfy demand for an empty slot.
        return !unworkable.has(plan.reason)&&(!plan.ok||canFundIdea(idea,empty,plan));
      }).length;
      return categoryNeed[category]+(empty>=0?8:0)-5*usableKnown;
    };
    const institutions=Object.values(d.slots).flat().filter(Boolean);
    const administration=institutions.some(id=>['senatorial-consultation','central-administration','maritime-administration'].includes(id))||owned.some(r=>r.buildings?.includes('administration'));
    const education=institutions.some(id=>['rhetorical-education','civic-education','naval-engineering-education'].includes(id))||owned.some(r=>r.buildings?.includes('library'));
    const hasProductiveEstate=owned.some(productiveEstateRegion);
    const commutableHarvest=owned.filter(r=>r.food>=.5&&r.tax>0&&r.loyalty>=55&&(r.civicSatisfaction??r.loyalty)>=55).reduce((sum,r)=>sum+r.food,0);
    const commutationReady=f.food>=35&&budget.foodNet>0&&Math.floor(commutableHarvest)>0;
    const locallyUseful=i=>i.id==='citizen-registration'?owned.some(r=>citizenRegistrationSite(r,owner)):i.id==='reserve-mobilization'?atWar||f.manpower<3000:i.id==='grain-dues-commutation'?commutationReady:i.id==='cultural-accommodation'?owned.some(r=>r.culture!==HOME_CULTURE[owner]&&(r.integration??60)>=45):hasProductiveEstate||!['estate-labor-control','negotiated-crop-shares','seasonal-labor-contracts'].includes(i.id);
    const categoryHasRoom=category=>{
      const slots=d.slots[category],known=d.knownIdeas.filter(id=>IDEAS.find(i=>i.id===id)?.category===category).length;
      if(slots.some(v=>!v)){
        const empty=slots.indexOf(null);
        return !d.knownIdeas.some(id=>{
          const idea=IDEAS.find(i=>i.id===id);
          if(idea?.category!==category||slots.includes(id)||!locallyUseful(idea))return false;
          // A learned policy whose required building, community or compatible
          // institution is gone cannot fill this slot in the present state.
          const plan=ideaAdoptionPlan(s,owner,id,empty);
          return !unworkable.has(plan.reason)&&(!plan.ok||canFundIdea(idea,empty,plan));
        });
      }
      return slots.length<3&&known===slots.length&&(slots.length===1?administration||education:administration&&education&&f.stability>=55);
    };
    const ideaScore=i=>{
      let score=categoryScore(i.category);
      if(i.id==='legion-training'&&atWar||i.id==='frontier-defense'&&!atWar)score+=3;
      if(i.id==='senatorial-consultation'&&owner==='senate'||i.id==='public-legal-reference'&&unsettled)score+=3;
      if(i.id==='central-administration'&&budget.projectedNet<0&&f.stability>=65)score+=2;
      if(i.id==='provincial-tax-review'&&f.tax==='high')score+=3;
      if(i.id==='diplomatic-accommodation'&&!atWar||i.id==='hardline-diplomacy'&&atWar)score+=3;
      if(i.id==='tax-farming'&&budget.projectedNet<0&&!unsettled||i.id==='public-works'&&unsettled)score+=3;
      if(i.id==='grain-dues-commutation'&&budget.projectedNet<0&&commutationReady)score+=3;
      if(i.id==='cultural-accommodation'&&unsettled||i.id==='rhetorical-education'&&!unsettled)score+=3;
      if(i.id==='provincial-rites-charter'&&s.religion?.[owner]?.policy==='local-rites')score+=3;
      if(i.originCulture&&owner!==i.origin&&HOME_CULTURE[owner]===i.originCulture&&atWar&&owned.some(r=>r.culture===i.originCulture&&(r.civicSatisfaction??r.loyalty??0)>=45))score+=6;
      if((i.effects.navalPower||i.effects.navalTrade||i.effects.navalIntel||i.effects.navalRepair)&&!s.naval?.fleets.some(fleet=>fleet.owner===owner))score-=8;
      return score;
    };
    const budgetWithIdea=(idea,slot,state=s)=>{
      const slots=d.slots[idea.category],previous=slots[slot];
      slots[slot]=idea.id;
      let candidateBudget,candidateLoyalty;
      try{candidateBudget=nationalBudget(state,owner);candidateLoyalty=localLoyaltyRisk()}
      finally{slots[slot]=previous}
      return {...candidateBudget,loyaltyEffect:candidateLoyalty};
    };
    const canFundIdea=(idea,slot,plan)=>{
      if(atWar){
        // An approved reinforcement has already cost 24. Its monthly pay
        // starts on arrival. Hold one levy and a year of any worsened deficit.
        const pending=s.armies.filter(a=>a.owner===owner&&a.reconPending?.kind==='reinforce').length;
        const committed=pending?{...s,armies:[...s.armies,{owner,men:3000*pending}]}:s;
        const before=pending?nationalBudget(committed,owner):budget;
        const after=budgetWithIdea(idea,slot,committed);
        if(after.projectedNet>=before.projectedNet||after.projectedNet>=0)return true;
        return f.treasury-plan.cost+12*after.projectedNet>=24;
      }
      const candidateBudget=budgetWithIdea(idea,slot);
      if(candidateBudget.stability<0&&candidateBudget.stability<budget.stability)return false;
      if(candidateBudget.loyaltyEffect<0&&candidateBudget.loyaltyEffect<loyaltyEffect)return false;
      if(idea.id==='tax-farming'&&unsafeNewTaxFarming(candidateBudget))return false;
      const monthlyNet=candidateBudget.projectedNet;
      // A peacetime court needs room for future civil investment. An idea
      // that consumes its last monthly surplus requires a substantial reserve.
      return monthlyNet>=1||f.treasury-plan.cost>=80-120*monthlyNet;
    };
    // Keep investing between emergency funding and the general construction
    // threshold. A recovering court retains the ordinary buffer plus one
    // replacement project, and waits for the current workshop to finish.
    const workshopType=BUILDINGS.find(b=>b.id==='workshop');
    const slowRecovery=budget.projectedNet*workshopType.months<workshopType.cost;
    const workshopReserve=24+(slowRecovery?0:workshopType.cost);
    const workshopGap=s.grandMap&&!atWar&&f.treasury<=120&&d.materials.timber>=workshopType.materials.timber&&budget.foodNet>=0&&f.food>=35&&
      !owned.some(r=>r.construction?.buildingId==='workshop')&&owned.some(r=>!r.construction&&!r.buildings.includes('workshop')&&workshopType.terrain.includes(r.terrain));
    // A court left without infrastructure can afford specific rebuilding
    // research before it can afford the general research programme.
    if(s.month%4===0&&!d.research&&workshopGap&&slowRecovery&&budget.projectedNet>0&&
       !foodPressure&&f.stability>=45&&f.treasury<=55&&!d.knownMaterial.includes('craft-workshops')&&
       !owned.some(r=>r.buildings.length||r.construction)&&
       f.treasury>=24+researchTerms(s,owner,'material','craft-workshops').cost){
      researchInnovation(s,owner,'material','craft-workshops');
    }
    const fundedFirstIdea=s.grandMap&&!atWar&&d.knownIdeas.length===0&&d.knownMaterial.length>=8&&budget.projectedNet>=2&&f.treasury>40+civilianReserve;
    if(!d.research&&(f.treasury>55+civilianReserve||fundedFirstIdea)&&s.month%4===0){
      const ideaTurn=s.month%8===4;
      const ideas=IDEAS.filter(i=>{
        const slots=d.slots[i.category],empty=slots.indexOf(null);
        if(d.knownIdeas.includes(i.id)||!locallyUseful(i)||i.id==='senatorial-consultation'&&!['senate','caesar'].includes(owner))return false;
        if(!i.prerequisites.every(id=>d.knownIdeas.includes(id))||!categoryHasRoom(i.category))return false;
        if(i.origin&&owner!==i.origin&&!s.regions.some(r=>r.owner===owner&&(r.culture===(i.originCulture||i.origin)||!s.grandMap&&r.id===i.origin)&&(r.civicSatisfaction??r.loyalty??0)>=45))return false;
        if(i.requiresBuilding&&!s.regions.some(r=>r.owner===owner&&r.buildings.includes(i.requiresBuilding)))return false;
        if(empty<0&&f.treasury<=100+civilianReserve+i.cost+(slots.length===1?35:60))return false;
        if(!atWar&&empty>=0){const projected=budgetWithIdea(i,empty);if(projected.stability<0&&projected.stability<budget.stability||projected.loyaltyEffect<0&&projected.loyaltyEffect<loyaltyEffect||i.id==='tax-farming'&&unsafeNewTaxFarming(projected))return false}
        return f.treasury>=i.cost&&ideaCompatibility(s,owner,i.id,empty>=0?empty:undefined).ok;
      }).sort((a,b)=>ideaScore(b)-ideaScore(a));
      const materials=MATERIALS.filter(i=>!d.knownMaterial.includes(i.id)&&i.prerequisites.every(id=>d.knownMaterial.includes(id))&&f.treasury>=researchTerms(s,owner,'material',i.id).cost).sort((a,b)=>Number(!!researchTerms(s,owner,'material',b.id).merchant)-Number(!!researchTerms(s,owner,'material',a.id).merchant));
      const foodMaterial=foodPressure?materials.find(item=>{
        if(item.id==='water-control')return owned.some(site=>['plain','desert'].includes(site.terrain)&&!site.buildings?.includes('irrigation'));
        if(item.id==='grain-processing')return owned.some(site=>site.food>0&&['plain','hills','urban'].includes(site.terrain)&&!site.buildings?.includes('grain-mill'));
        return false;
      }):null;
      const visitor=d.visitingScholars.find(v=>v.travelRemaining===0&&v.remaining>0&&(v.branch==='material'?materials:ideas).some(item=>item.id===v.id));
      if(visitor)researchInnovation(s,owner,visitor.branch,visitor.id);
      else if(foodMaterial&&f.treasury>=researchTerms(s,owner,'material',foodMaterial.id).cost+22+civilianReserve)researchInnovation(s,owner,'material',foodMaterial.id);
      else if(!atWar&&budget.projectedNet<=1&&materials.some(item=>item.id==='craft-workshops')&&f.treasury>=researchTerms(s,owner,'material','craft-workshops').cost+20)researchInnovation(s,owner,'material','craft-workshops');
      // Once engineering has a substantial base, one institution deserves a
      // funded research turn even when merchant leads keep arriving.
      else if(s.grandMap&&ideas.length&&!d.knownIdeas.length&&d.knownMaterial.length>=8)researchInnovation(s,owner,'idea',ideas[0].id);
      else if(materials.length&&researchTerms(s,owner,'material',materials[0].id).merchant)researchInnovation(s,owner,'material',materials[0].id);
      else if(ideaTurn&&ideas.length)researchInnovation(s,owner,'idea',ideas[0].id);
      else if(materials.length)researchInnovation(s,owner,'material',materials[0].id);
      else if(ideas.length)researchInnovation(s,owner,'idea',ideas[0].id);
    }
    if(!d.expansion&&f.treasury>100+civilianReserve){
      const expandable=Object.keys(d.slots).filter(category=>d.knownIdeas.filter(id=>IDEAS.find(i=>i.id===id)?.category===category).length>d.slots[category].length&&ideaSlotExpansionCheck(s,owner,category).ok)
        .sort((a,b)=>categoryScore(b)-categoryScore(a));
      if(expandable.length)expandIdeaSlot(s,owner,expandable[0]);
    }
    if(!d.adoption&&f.treasury>30+civilianReserve){
      const available=IDEAS.filter(i=>d.knownIdeas.includes(i.id)&&locallyUseful(i)&&!d.slots[i.category].includes(i.id))
        .map(i=>({idea:i,slot:d.slots[i.category].indexOf(null)})).filter(x=>{
          if(x.slot<0)return false;
          const plan=ideaAdoptionPlan(s,owner,x.idea.id,x.slot);
          return plan.ok&&canFundIdea(x.idea,x.slot,plan);
        })
        .sort((a,b)=>ideaScore(b.idea)-ideaScore(a.idea));
      if(available.length)adoptIdea(s,owner,available[0].idea.id,available[0].slot);
    }
    if(!atWar&&s.month===2&&f.treasury>140+civilianReserve&&budget.projectedNet>=0&&!d.research){
      const partners=Object.keys(s.development).filter(id=>id!==owner&&id!=='rebels').sort((a,b)=>relation(s,owner,b)-relation(s,owner,a));
      for(const partner of partners){
        const plan=scholarVisitCheck(s,owner,partner);if(!plan.ok)continue;
        const result=inviteForeignScholars(s,owner,partner,plan.branch,plan.id);if(!result.ok)continue;
        if(result.pending){const name=(plan.branch==='material'?MATERIALS:IDEAS).find(x=>x.id===plan.id)?.name||[plan.id,plan.id];log(s,`${FACTIONS[owner].short[0]} asks to send civilian specialists to teach ${name[0]}. Open Development to accept or decline.`,`${FACTIONS[owner].short[1]}请求派遣民间技术人员传授${name[1]}。请在“发展”界面接受或拒绝。`)}
        break;
      }
    }
    // A smaller wartime command must fund its army through a projected deficit
    // before purchasing optional materials or starting another building.
    const infrastructureReserve=atWar&&outnumbered?Math.max(civilianReserve,24+12*Math.max(0,-budget.projectedNet)):civilianReserve;
    const workshopSlots=owned.filter(site=>site.buildings.includes('workshop')||site.construction?.buildingId==='workshop').length;
    const foodWorkPending=owned.some(site=>['irrigation','grain-mill'].includes(site.construction?.buildingId));
    const foodProjects=budget.foodNet<0&&f.food<50&&!foodWorkPending?owned.flatMap(site=>['irrigation','grain-mill'].map(id=>({site,b:BUILDINGS.find(b=>b.id===id)})))
      .map(project=>({...project,check:constructionCheck(s,owner,project.site.id,project.b.id)}))
      .filter(project=>project.check.ok)
      .sort((a,b)=>(b.b.effects.food||0)-(a.b.effects.food||0)||adjacent(b.site.id,s).filter(link=>region(s,link.to)?.owner===owner).length-adjacent(a.site.id,s).filter(link=>region(s,link.to)?.owner===owner).length):[];
    const foodProject=foodProjects.find(project=>f.treasury>=project.check.cost+(atWar?Math.max(24,6*Math.max(0,-budget.projectedNet)):12));
    const workshop=!atWar&&(budget.projectedNet<=1||workshopGap)&&workshopSlots<WORKSHOP_FULL_RETURN_LIMIT&&d.knownMaterial.includes('craft-workshops')&&f.treasury>=42
      ?owned.map(site=>({site,check:constructionCheck(s,owner,site.id,'workshop')})).find(project=>project.check.ok&&f.treasury>=project.check.cost+workshopReserve):null;
    // A full national stockpile does not supply a remote coastal theater.
    // Buy one local store only when the normal December muster lacks a base.
    let store=null;
    if(peaceful&&f.stability>=45&&f.food>=60&&f.manpower>=6000&&f.treasury>=66&&
       budget.projectedNet>=7&&budget.foodNet>=4&&d.knownMaterial.includes('grain-storage')&&
       !owned.some(r=>r.construction?.buildingId==='granary'||r.construction?.buildingId==='supply-depot')&&
       !peacefulMusterSite(s,owner,owned)){
      store=peacefulMusterSite(s,owner,owned,'prepare');
    }
    if(foodProject)startConstruction(s,owner,foodProject.site.id,foodProject.b.id);
    else if(store)startConstruction(s,owner,store.id,'granary');
    else if(workshop)startConstruction(s,owner,workshop.site.id,'workshop');
    else if(!foodProjects.length&&!(foodPressure&&['water-control','grain-processing'].includes(d.research?.id))&&f.treasury>120+infrastructureReserve){
      for(const kind of ['stone','timber','metal'])if(d.materials[kind]<5)purchaseMaterials(s,owner,kind,5);
      const constructionBudget=nationalBudget(s,owner),constructionNet=constructionBudget.projectedNet;
      // A peaceful court needs roughly a year of grain storage for its current
      // mouths. More empty capacity alone is not a reason to maintain a store
      // in every province; wartime frontline depots retain their own priority.
      const storageNeeded=constructionBudget.foodCapacity<Math.ceil(12*constructionBudget.foodConsumption)&&f.food>=.75*constructionBudget.foodCapacity;
      const foodWorkNeeded=constructionBudget.foodNet<Math.max(2,constructionBudget.foodConsumption*.25)||f.food<.5*constructionBudget.foodCapacity;
      const frontSite=site=>adjacent(site.id,s).some(link=>isWar(s,owner,region(s,link.to)?.owner));
      const usefulPeaceProject=(site,b)=>{
        if((b.effects.treasury||0)>=b.upkeep)return true;
        if(['granary','warehouse','supply-depot'].includes(b.id))return storageNeeded;
        if(['irrigation','grain-mill','dam','reservoir'].includes(b.id))return foodWorkNeeded;
        if(b.id==='quarry'||b.id==='mine')return d.materials[b.id==='quarry'?'stone':'metal']<5&&!owned.some(r=>r.buildings.includes(b.id)||r.construction?.buildingId===b.id);
        if(b.id==='shipyard')return !owned.some(r=>r.buildings.includes('shipyard')||r.construction?.buildingId==='shipyard');
        if(b.id==='naval-depot')return s.naval?.fleets.some(fleet=>fleet.owner===owner&&fleet.port===site.id&&['light','trireme','quadrireme','quinquereme'].some(type=>fleet.ships?.[type]>0));
        if(b.id==='monument')return f.legitimacy<45&&site.loyalty>=70&&!owned.some(r=>r.buildings.includes('monument')||r.construction?.buildingId==='monument');
        if((b.effects.loyalty||0)>0)return site.loyalty<55||(site.civicSatisfaction??site.loyalty)<55;
        if((b.effects.stability||0)>0)return f.stability<55;
        if((b.effects.researchDiscount||0)>0)return !!d.research&&!owned.some(r=>r.buildings.includes(b.id)||r.construction?.buildingId===b.id);
        if((b.effects.constructionDiscount||0)>0)return owned.length>=8&&!owned.some(r=>r.buildings.includes(b.id)||r.construction?.buildingId===b.id);
        return false;
      };
      const candidates=owned.flatMap(site=>BUILDINGS.map(b=>({site,b,net:constructionNet+(b.effects.treasury||0)-b.upkeep})))
        .filter(({site,b,net})=>{
          const financedWarWork=atWar&&f.treasury>=Math.max(300+infrastructureReserve,120+infrastructureReserve+b.cost+12*Math.max(0,-net));
          // Road markers help a treasury in need, but buying one in every
          // province after a court is already comfortably solvent compounds
          // passive income without adding a new strategic choice.
          return (b.id!=='milestone'||constructionNet<25)&&(b.id!=='workshop'||workshopSlots<WORKSHOP_FULL_RETURN_LIMIT)&&(atWar||usefulPeaceProject(site,b))&&constructionCheck(s,owner,site.id,b.id).ok&&(net>=(atWar?3:1)||financedWarWork)&&(!atWar||(b.effects.treasury||0)>=b.upkeep||frontSite(site)&&['fort','supply-depot','coastal-fort'].includes(b.id));
        })
        .sort((a,b)=>{
          // In a wealthy peacetime realm, real local discontent should not
          // sit behind every neutral-return port and administrative project.
          const civicPriority=project=>!atWar&&f.treasury>=600&&constructionNet>=10&&(project.site.civicSatisfaction??project.site.loyalty)<55?Math.max(0,project.b.effects.loyalty||0):0;
          return civicPriority(b)-civicPriority(a)||b.net-a.net||a.b.cost-b.b.cost||a.site.id.localeCompare(b.site.id);
        });
      if(candidates.length)startConstruction(s,owner,candidates[0].site.id,candidates[0].b.id);
    }
    if(s.month%12===0&&f.treasury>75+civilianReserve){for(const seller of Object.keys(s.development)){
      if(seller===owner||isWar(s,owner,seller)||relation(s,owner,seller)<0)continue;
      const item=s.development[seller].knownMaterial.find(k=>!d.knownMaterial.includes(k)&&!learningKnowledge(d,'material',k));if(!item)continue;
      const result=seller===s.player?proposeKnowledgePurchase(s,owner,seller,'material',item):knowledgeTrade(s,owner,seller,'material',item);
      if(result.ok){if(seller===s.player){const title=MATERIALS.find(x=>x.id===item)?.name||[item,item];log(s,`${FACTIONS[owner].short[0]} requests ${title[0]} knowledge for ${result.price} treasury. Open Development to accept or decline.`,`${FACTIONS[owner].short[1]}请求以${result.price}国库购买${title[1]}知识。请在“发展”界面接受或拒绝。`)}break}
    }}
    // Review arrears at the start of a quarter. The ordinary September
    // market and player-facing offers keep their own schedule.
    const debtSale=s.grandMap&&owner!==s.player&&atWar&&f.treasury<0&&f.stability<50&&
      budget.projectedNet<0&&s.month%3===1&&
      !(f.lastDebtSale?.year===s.year&&f.lastDebtSale.month===s.month);
    if(s.month%12===9||debtSale){
      // Keep the knowledge for the normal market unless payment clears
      // arrears and covers the next projected settlement.
      const minimumPrice=debtSale?-f.treasury-budget.projectedNet:0;
      let sold=false;
      for(const buyer of Object.keys(s.development)){
        if(buyer===owner||buyer===s.player||buyer==='rebels'||isWar(s,owner,buyer)||relation(s,owner,buyer)<15||s.factions[buyer].treasury<12)continue;
        const recipient=s.development[buyer];
        const offers=[...d.knownMaterial.filter(id=>!recipient.knownMaterial.includes(id)&&!learningKnowledge(recipient,'material',id)).map(id=>['material',id]),...d.knownIdeas.filter(id=>!recipient.knownIdeas.includes(id)&&!learningKnowledge(recipient,'idea',id)).map(id=>['idea',id])];
        const protectedCash=s.naval?.fleets.some(v=>v.owner===buyer&&v.mobilizing)?extractionReserve(s,buyer):0;
        for(const [branch,id] of offers)if(sellKnowledge(s,owner,buyer,branch,id,minimumPrice,protectedCash).ok){sold=true;break}
        if(sold){
          if(debtSale)f.lastDebtSale={year:s.year,month:s.month};
          break;
        }
      }
    }
    if(s.month%12===9&&s.player!=='rebels'){
      const candidates=[...d.knownMaterial.map(id=>['material',id]),...d.knownIdeas.map(id=>['idea',id])];
      for(const [branch,id] of candidates){
        const result=proposeKnowledgeSale(s,owner,s.player,branch,id);
        if(result.ok){const name=(branch==='material'?MATERIALS:IDEAS).find(x=>x.id===id)?.name||[id,id];log(s,`${FACTIONS[owner].short[0]} offers ${name[0]} knowledge for ${result.price} treasury. Open Development to accept or decline.`,`${FACTIONS[owner].short[1]}提出以${result.price}国库传授${name[1]}。请在“发展”界面接受或拒绝。`);break}
      }
    }
    if(s.year>=-48&&s.month===6&&f.treasury>30){for(const partner of [s.player,...Object.keys(s.development)].filter((id,index,ids)=>ids.indexOf(id)===index&&id!==owner)){
      if(isWar(s,owner,partner)||relation(s,owner,partner)<20)continue;
      const other=s.development[partner];if(!other)continue;
      const offer=d.knownIdeas.find(k=>!other.knownIdeas.includes(k)&&!learningKnowledge(other,'idea',k));
      const want=other.knownIdeas.find(k=>!d.knownIdeas.includes(k)&&!learningKnowledge(d,'idea',k));if(!offer||!want)continue;
      const result=partner===s.player?proposeKnowledgeExchange(s,owner,partner,'idea',offer,'idea',want):exchangeKnowledge(s,owner,partner,'idea',offer,'idea',want);
      if(result.ok){if(partner===s.player){const give=IDEAS.find(x=>x.id===want)?.name||[want,want],receive=IDEAS.find(x=>x.id===offer)?.name||[offer,offer];log(s,`${FACTIONS[owner].short[0]} proposes an exchange: ${receive[0]} for ${give[0]}. Open Development to accept or decline.`,`${FACTIONS[owner].short[1]}提议用${receive[1]}交换${give[1]}。请在“发展”界面接受或拒绝。`)}break}
    }}
    if(owner!==s.player&&s.year>=-48&&s.month===3&&f.treasury>=70+civilianReserve&&!s.knowledgeAgreements.some(a=>a.a===owner||a.b===owner)){
      const partners=Object.keys(s.development).filter(id=>id!==owner&&id!=='rebels').sort((a,b)=>relation(s,owner,b)-relation(s,owner,a));
      for(const partner of partners){
        const result=partner===s.player?proposeKnowledgeAgreement(s,owner,partner):negotiateKnowledgeAgreement(s,owner,partner);
        if(!result.ok)continue;
        if(partner===s.player)log(s,`${FACTIONS[owner].short[0]} proposes a twelve-month knowledge-sharing agreement. Each side would pay 20 treasury. Open Development to accept or decline.`,`${FACTIONS[owner].short[1]}提议签订十二个月知识共享协定，双方各付20国库。请在“发展”界面接受或拒绝。`);
        break;
      }
    }
  }
  if(owner!=='rebels'&&!isWar(s,owner,'rebels')&&f.food>=5&&strength(s,owner)>=2000&&s.armies.some(a=>a.owner===owner&&a.men>=1500&&!a.move&&!a.siege&&rebelsBlockWarFront(s,owner,a)))diplomacy(s,owner,'rebels','war');
  const enemies=s.regions.filter(r=>isWar(s,owner,r.owner));
  const fieldStrength=strength(s,owner),emergency=fieldStrength<1500&&enemies.length>0;
  // A smaller command can lose its field army while remaining below the
  // peacetime cash threshold. Replace losses at the ordinary player cost;
  // political control and its own current force are enough to judge pressure.
  const warBudget=nationalBudget(s,owner);
  // When more than a full levy remains, do not spend the last
  // payroll on another 3,000 men. Emergency musters remain available.
  const inContact=(s.battles||[]).some(b=>b.year===s.year&&b.month===s.month&&(b.attacker?.owner===owner||b.defender?.owner===owner));
  const fundedMuster=f.treasury>65||fieldStrength<=3000||inContact||f.treasury>=24+6*Math.max(0,3-warBudget.projectedNet);
  const stretched=s.grandMap&&outnumbered&&enemies.length>0&&fieldStrength<Math.max(6000,owned.length*350)&&fundedMuster;
  const reportedThreat=Math.max(0,...s.wars.filter(w=>w.includes(owner)).map(w=>estimatedStrength(s,owner,w.find(id=>id!==owner))));
  const routineForceNeed=enemies.length>0&&fieldStrength<Math.max(6000,reportedThreat*1.25);
  if(peaceful&&s.month===12&&!newlyRecruited.size&&f.treasury>=300&&f.manpower>=6000&&
     f.food>=60&&warBudget.foodNet>=4&&warBudget.projectedNet>=6&&f.stability>=45){
    const base=peacefulMusterSite(s,owner,owned);
    if(base)recruitHere(base.id);
  }
  const actionableReportedThreat=Math.max(0,...s.wars.filter(w=>w.includes(owner)).map(w=>{
    const enemy=w.find(id=>id!==owner);
    const latest=(s.knowledge?.[owner]?.[enemy]?.reports||[]).filter(report=>report.kind==='strength'&&Number.isFinite(report.value)&&intelligenceAge(s,report)!=null)
     .sort((a,b)=>observationIndex(b)-observationIndex(a))[0];
    return latest&&latest.confidence!=='rumor'&&latest.confidence!=='disputed'&&['spy','envoy','official','exchange'].includes(latest.source)&&intelligenceAge(s,latest)<=24?estimatedStrength(s,owner,enemy):0;
  }));
  const sustainableReplacement=actionableReportedThreat>0&&fieldStrength<Math.min(18000,actionableReportedThreat*.7)&&warBudget.projectedNet>=0&&f.food+6*(warBudget.foodNet-3)>=12;
  const uncoveredFront=s.grandMap&&s.month%4===0&&f.treasury>65&&warBudget.projectedNet>=3&&f.food+6*(warBudget.foodNet-3)>=12?uncoveredLandWarFront(s,owner,owned):null;
  if((emergency||s.month%4===0&&f.manpower>5500&&(f.treasury>65&&routineForceNeed||stretched||sustainableReplacement||uncoveredFront))&&(emergency||f.treasury>=24)&&f.manpower>=3000&&f.food>=6){
    const landFrontier=owned.filter(r=>adjacent(r.id,s).some(e=>!e.sea&&isWar(s,owner,region(s,e.to).owner)));
    const frontier=landFrontier.length?landFrontier:owned.filter(r=>adjacent(r.id,s).some(e=>isWar(s,owner,region(s,e.to).owner)));
    // When a smaller command has troops on one front but none on another,
    // raise the next paid levy at the exposed front instead of always using
    // the first map cell in data order.
    const coverage=new Map();
    if(stretched||sustainableReplacement)for(const unit of s.armies){
      const here=region(s,unit.region);
      if(unit.owner===owner&&unit.men>0&&!unit.move&&!unit.siege&&here?.owner===owner)coverage.set(here.macro,(coverage.get(here.macro)||0)+unit.men);
    }
    const border=uncoveredFront||(stretched||sustainableReplacement?frontier.map(r=>({r,coverage:coverage.get(r.macro)||0,pressure:adjacent(r.id,s).filter(e=>!e.sea&&isWar(s,owner,region(s,e.to).owner)).length})).sort((a,b)=>a.coverage-b.coverage||b.pressure-a.pressure||b.r.supply-a.r.supply)[0]?.r:frontier[0]);
    const rally=emergency?owned.find(r=>r.port||r.terrain==='urban')||border||owned[0]:border;
    if(emergency&&!recruitmentQuote(s,rally.id,owner).ok){
      const levy=replacementLevy(s,owner);
      if(levy?.ok)recruitHere(levy.regionId);
    }else if(rally)raiseAt(rally.id,!emergency);
  }
  // National strength can hide an under-manned approach to occupied Rome.
  // Use only the Senate's dated local report and its own nearby troops when
  // deciding whether a solvent court can pay for a recapture reserve.
  if(owner==='senate'&&s.grandMap&&s.month%4===0&&isWar(s,owner,'caesar')&&region(s,'roma')?.owner==='caesar'&&f.treasury>=90&&f.food>=24&&f.manpower>=3000&&warBudget.projectedNet>=3&&f.food+6*(warBudget.foodNet-3)>=12){
    const report=planningRecon(s,owner,'roma');
    if(Number.isFinite(report?.min)&&Number.isFinite(report?.max)&&report.age<=5){
      const approaches=adjacent('roma',s).filter(edge=>!edge.sea&&region(s,edge.to)?.owner===owner)
        .map(edge=>({id:edge.to,units:s.armies.filter(a=>a.owner===owner&&a.region===edge.to&&a.men>=1200&&!a.move&&!a.siege&&!a.aiGarrisonRegion)}))
        .filter(front=>front.units.length).sort((a,b)=>b.units.reduce((n,unit)=>n+unit.men,0)-a.units.reduce((n,unit)=>n+unit.men,0));
      const front=approaches[0],local=front?.units.reduce((n,unit)=>n+unit.men,0)||0;
      if(front&&local<Math.min(12000,(report.min+report.max)*.55))raiseAt(front.id);
    }
  }
  // Fund at most one local reinforcement after regular national musters.
  if(s.grandMap&&enemies.length&&s.month%4===0&&!newlyRecruited.size&&f.treasury>=150&&
     f.manpower>=6000&&f.food>=40&&warBudget.foodNet>=3&&warBudget.projectedNet>=6&&
     !s.armies.some(a=>a.owner===owner&&a.reconPending?.kind==='reinforce')){
    const unit=reportedFrontReserve(s,owner);
    if(unit)requestReinforcements(s,unit.id,owner);
  }
  // Check before assigning relief or support, even if this unit has not acted yet.
  const consolidating=a=>s.grandMap&&((s.battles||[]).some(b=>b.year===s.year&&b.month===s.month&&b.attacker?.owner===owner&&b.attackerWins&&b.region===a.region)||(a.lastSiegeCapture?.regionId===a.region&&a.lastSiegeCapture.year===s.year&&a.lastSiegeCapture.month===s.month));
  // Holding a political center matters after territorial parity, too. A
  // successful advance must not disable its own garrison decision.
  const strategicCity=s.grandMap&&['caesar','senate'].includes(owner)?region(s,owner==='caesar'?'roma':'cisalpine'):null;
  if(strategicCity?.owner===owner&&isWar(s,owner,owner==='caesar'?'senate':'caesar')){
    const defenders=s.armies.filter(a=>a.owner===owner&&a.region===strategicCity.id&&a.men>0&&!a.move);
    if(defenders.length===1&&defenders[0].men>=3000&&defenders[0].aiGarrisonRegion!==strategicCity.id){
      const due=s.armies.filter(a=>a.owner===owner&&a.reconPending?.kind==='reinforce').length;
      const supportBudget=nationalBudget({...s,armies:[...s.armies,{owner,men:3000*(1+due)}]},owner);
      const funded=f.treasury>=24+6*Math.max(0,-supportBudget.projectedNet)&&
        f.food>=18+6*Math.max(0,-supportBudget.foodNet);
      if(!funded||!recruitHere(strategicCity.id,true)){
        const relief=s.armies.filter(a=>a.owner===owner&&a.id!==defenders[0].id&&!consolidating(a)&&a.men>=1500&&!a.move&&!a.siege&&!a.reconPending&&!newlyRecruited.has(a.id)&&!a.aiGarrisonRegion).map(a=>({unit:a,route:grandRoute(s,a,strategicCity.id,isWar)})).filter(x=>x.route?.months<=3&&x.route.path.every(step=>!step.sea&&region(s,step.id)?.owner===owner)).sort((a,b)=>a.route.months-b.route.months||b.unit.men-a.unit.men)[0];
        if(relief&&moveArmy(s,relief.unit.id,strategicCity.id).ok)relief.unit.aiGarrisonRegion=strategicCity.id;
      }
    }
    // A relief column still marching cannot defend the city this turn.
    // Stay while the treasury and grain recover enough to post a garrison.
    if(defenders.length===1&&defenders[0].men>=3000&&armySupply(s,defenders[0])>=.6&&
       f.food>=12&&adjacent(strategicCity.id,s).some(e=>!e.sea&&region(s,e.to)?.owner===(owner==='caesar'?'senate':'caesar'))&&
       !s.armies.some(a=>a!==defenders[0]&&a.owner===owner&&a.region===strategicCity.id&&!a.move&&a.men>0)){
      orderHold(defenders[0]);
      standby.add(defenders[0].id);
    }
  }
  const available=s.armies.filter(a=>a.owner===owner&&!newlyRecruited.has(a.id)&&!standby.has(a.id)&&!a.move&&!a.siege&&!a.reconPending&&a.men>0&&!alerted.has(a.region)).sort((a,b)=>b.men-a.men);
  // After losing a defended position, shattered formations can secure their
  // retreat together. Use their own contact reports, never current enemy orders.
  const regroup=new Set();
  if(s.grandMap)for(const b of s.battles||[]){
    if(b.year!==s.year||b.month!==s.month||b.meeting||!b.attackerWins||b.defender?.owner!==owner||
       b.lossD<b.defender.men*.35||!isWar(s,owner,region(s,b.region)?.owner))continue;
    const reports=(s.militaryRecon||[]).filter(r=>r.owner===owner&&r.regionId===b.region&&r.source==='battle'&&intelligenceAge(s,r)===0);
    for(const r of reports){
      const unit=available.find(a=>a.id===r.armyId);
      if(!unit||unit.morale>45||unit.aiRally||unit.trainingRemaining||unit.men<500||
         region(s,unit.region)?.owner!==owner||armySupply(s,unit)<.6)continue;
      if(b.defender.formations&&!b.defender.formations.some(x=>x.id===unit.id))continue;
      if(!adjacent(unit.region,s).some(e=>!e.sea&&e.to===b.region))continue;
      const strength=available.filter(a=>a.region===unit.region).reduce((n,a)=>n+a.men,0);
      if(Number.isFinite(r.min)&&r.min>strength){regroup.add(unit.id);orderHold(unit)}
    }
  }
  const protectedJunctions=s.grandMap?supplyBottlenecks(s,owner):new Set(),reservedSupport=new Set();
  for(const a of available){
    if(regroup.has(a.id)||reservedSupport.has(a.id))continue;
    if(a.aiRally){
      const rally=a.aiRally,age=intelligenceAge(s,rally);
      // Hold for the arrival turn. Keep the last defender on station
      // through a counterattack and one more month to secure the base.
      const repelled=age>1&&(s.battles||[]).some(b=>!b.meeting&&!b.attackerWins&&
        b.defender?.owner===owner&&b.region===rally.home&&(intelligenceAge(s,b)??Infinity)<=1);
      const alone=!s.armies.some(x=>x!==a&&x.owner===owner&&x.region===a.region&&!x.move&&x.men>=1200);
      if((age===1||repelled&&alone)&&a.region===rally.home&&region(s,a.region)?.owner===owner&&
         isWar(s,owner,region(s,rally.front)?.owner)&&armySupply(s,a)>=.6){
        orderHold(a);
        continue;
      }
      delete a.aiRally;
    }
    if(consolidating(a)){
      orderHold(a);
      // Hold a contested port on the road to Rome through the next land
      // phase. Only use friendly logistics, public control and past contact.
      const port=region(s,a.region);
      if(port?.port&&a.men<8000&&romanApproach(s,a)&&
         adjacent(port.id,s).filter(e=>!e.sea&&isWar(s,owner,region(s,e.to)?.owner)).length>=2&&
         !s.armies.some(b=>b!==a&&b.owner===owner&&b.men>0&&(b.move?b.move.to===port.id:b.region===port.id))&&
         f.manpower>=6000&&port.loyalty>=35){
        // Price every incoming levy before dispatching another. Require six
        // months of cover, then scale willingness up to a full year's cover.
        const pending=s.armies.filter(b=>b.owner===owner&&b.reconPending?.kind==='reinforce').length;
        const forecast=nationalBudget({...s,armies:[...s.armies,{owner,men:3000*(1+pending)}]},owner);
        const cash=f.treasury-24-24,grain=f.food-6-12;
        const cover=Math.min(forecast.projectedNet<0?cash/-forecast.projectedNet:Infinity,
                             forecast.foodNet<0?grain/-forecast.foodNet:Infinity);
        // Draw from a separate decision stream so weighing an order cannot
        // change the next combat roll. Mix in the date for repeated decisions.
        const roll=(Math.imul(s.seed^campaignMonthIndex(s.year,s.month),0x9e3779b1)>>>0)/4294967296;
        if(cash>=0&&grain>=0&&cover>=6&&(cover>=12||roll<(cover-6)/6))
          requestReinforcements(s,a.id,owner);
      }
      const alternative=frontierAlternative(s,a);
      if(alternative&&!a.reconPending&&canFundScouts(4)&&f.treasury>=28&&
         f.food>=14+4*Math.max(0,-warBudget.foodNet)){
        const report=planningRecon(s,owner,alternative.id);
        if(!report||report.age>5)sendScouts(s,a.id,alternative.id,owner);
      }
      continue;
    }
    if(s.grandMap&&a.aiGarrisonRegion===a.region&&region(s,a.region)?.owner===owner&&s.wars.some(w=>w.includes(owner))&&armySupply(s,a)>=.45){
      orderHold(a);continue;
    }
    const extraction=coastalExtraction(s,a);
    if(extraction){
      const {fleet,to,refit,pickup}=extraction;
      if(fleet.mobilizing||refit&&mobilizeFleet(s,owner,fleet.id).ok||
         !refit&&pickup&&orderFleet(s,owner,fleet.id,'return',a.region).ok){
        orderHold(a);continue;
      }
      const plan=!pickup&&!fleet.reserve&&previewMarch(s,a.id,to);
      if(plan?.ok&&plan.path.length===1&&plan.path[0].sea&&plan.months<=2&&
         !reportedTransportDanger(s,a,region(s,to))&&moveArmy(s,a.id,to).ok)continue;
    }
    if(a.men<1200){
      if(s.grandMap){
        const threat=id=>adjacent(id,s).filter(e=>!e.sea&&isWar(s,owner,region(s,e.to)?.owner)).length;
        const here=threat(a.region),supply=armySupply(s,a);
        const routes=adjacent(a.region,s).filter(e=>!e.sea&&region(s,e.to)?.owner===owner)
          .map(e=>({id:e.to,risk:threat(e.to),supply:armySupply(s,{...a,region:e.to})}))
          .sort((x,y)=>x.risk-y.risk||y.supply-x.supply);
        // A treaty can transfer the ground beneath a remnant. In peace,
        // both threat counts are zero even while the unit loses men.
        if(supply<.5&&region(s,a.region)?.owner!==owner){
          const home=routes.find(e=>e.risk<=here&&e.supply>=.5);
          if(home&&strategicRetreat(s,a.id,home.id,owner).ok)continue;
        }
        const retreat=routes.find(e=>e.risk<here&&e.supply>=supply-.1);
        if(retreat)moveArmy(s,a.id,retreat.id);
      }
      continue;
    }
    if(s.grandMap){
      const local=region(s,a.region);
      if(armySupply(s,a)<.55){
        const escape=adjacent(a.region,s).filter(e=>!e.sea&&region(s,e.to).owner===owner).map(e=>({to:e.to,supply:armySupply(s,{...a,region:e.to})})).sort((x,y)=>y.supply-x.supply)[0];
        if(escape?.supply>armySupply(s,a)+.15&&strategicRetreat(s,a.id,escape.to,owner).ok)continue;
      }
      // Army scouts and probes cannot cross an open-water edge without a
      // transport operation. Naval threat response is handled by the fleets.
      const borders=adjacent(a.region,s).filter(e=>!e.sea&&isWar(s,owner,region(s,e.to)?.owner));
      if((local.port||local.terrain==='urban'||protectedJunctions.has(local.id))&&borders.length){
        orderHold(a);
        const opponent=s.wars.find(w=>w.includes(owner))?.find(id=>id!==owner);
        if(a.men<estimatedStrength(s,owner,opponent)*.75){
          const safe=borders.some(e=>{const report=planningRecon(s,owner,e.to);return (report?.min!=null&&report.age<=5&&(report.upperBound??report.max)<=a.men*1.15)||willingToRisk(report,a.men)});
          if(!safe){
            const scout=borders.find(e=>{const report=latestRecon(s,owner,e.to);return !report||report.age>5||report.min==null&&report.age>=4});
            if(scout&&canFundScouts(4))sendScouts(s,a.id,scout.to,owner);
            else if(scout&&f.treasury<4+civilianReserve&&canFundProbe())probePositions(s,a.id,scout.to,owner);
            continue;
          }
        }
      }
    }
    // Do not uncover a recently attacked harbor for a friendly detour
    // when two months of emergency sailing would exhaust the treasury.
    const harbor=s.grandMap&&region(s,a.region);
    const laidUp=harbor?.port&&harbor.owner===owner&&s.naval?.fleets.filter(v=>v.owner===owner&&v.port===a.region&&v.reserve);
    const guardReserve=laidUp?.length&&
      !s.armies.some(b=>b!==a&&b.owner===owner&&b.region===a.region&&!b.move&&b.men>=1200)&&
      adjacent(a.region,s).some(e=>!e.sea&&isWar(s,owner,region(s,e.to)?.owner))&&
      (s.militaryRecon||[]).some(r=>r.owner===owner&&r.regionId===a.region&&r.source==='battle'&&(intelligenceAge(s,r)??Infinity)<=3)&&
      f.treasury+2*(nationalBudget(s,owner).projectedNet-laidUp.reduce((n,v)=>n+fleetUpkeepDue({...v,reserve:false})-fleetUpkeepDue(v),0))<=0;
    const targets=enemies.map(r=>({r,d:Math.hypot(r.x-region(s,a.region).x,r.y-region(s,a.region).y)-(s.grandMap?(r.port?12:0)+(r.terrain==='urban'?15:0)+(r.road?4:0):0)})).sort((x,y)=>x.d-y.d);
    const alternative=frontierAlternative(s,a);
    if(alternative){
      const intel=planningRecon(s,owner,alternative.id);
      if(intel?.age<=1&&!intel.disputed&&Number.isFinite(intel.max)&&intel.max<=a.men*.5)
        targets.unshift({r:alternative});
    }
    // A rapid bypass can leave a hostile pocket behind the column.
    // Close it while it is one march away, before lengthening the supply line.
    if(s.grandMap&&a.men>=5000&&a.morale>=65&&region(s,'roma')?.owner===owner&&
       region(s,a.region).owner===owner&&!region(s,a.region).port&&armySupply(s,a)>=.65&&
       (s.militaryRecon||[]).some(r=>r.owner===owner&&r.armyId===a.id&&r.source==='scouts'&&
         r.regionId===a.region&&(intelligenceAge(s,r)??Infinity)<=4)){
      const pocket=adjacent(a.region,s).filter(e=>!e.sea&&e.road&&isWar(s,owner,region(s,e.to)?.owner))
       .map(e=>region(s,e.to)).find(site=>{
         if(site.port||!site.road)return false;
         const exits=adjacent(site.id,s).filter(e=>!e.sea);
         if(exits.length<3||!exits.every(e=>region(s,e.to)?.owner===owner))return false;
         const plan=previewMarch(s,a.id,site.id);
         return plan.ok&&plan.path.length===1&&plan.months===1;
       });
      if(pocket)targets.unshift({r:pocket});
    }
    const approach=romanApproach(s,a);
    if(approach)targets.unshift({r:region(s,approach)});
    for(const {r} of targets){const step=shortestStep(s,a.region,r.id,owner,a);if(step&&step!==a.region){const destination=region(s,step),defenderOwner=destination.owner,report=destination.owner!==owner?planningRecon(s,owner,step):null;
      if(s.grandMap&&adjacent(a.region,s).some(edge=>edge.to===step&&edge.sea)&&reportedTransportDanger(s,a,destination))continue;
      // Allow an immediate change of plan, but do not order a third
      // consecutive crossing of the same friendly road. Retreat, relief
      // and direct assaults are resolved independently of this preference.
      const last=a.aiRoad,elapsed=last&&intelligenceAge(s,last);
      const friendlyRoad=s.grandMap&&destination.owner===owner&&adjacent(a.region,s).some(e=>!e.sea&&e.to===step);
      const reversal=friendlyRoad&&last?.owner===owner&&last.to===a.region&&last.from===step&&
        elapsed>0&&elapsed<=last.months+(last.reversed?3:0);
      if(friendlyRoad&&guardReserve){orderHold(a);continue}
      if(reversal&&last.reversed){orderHold(a);continue}
      // Once a shaken column has dug in after a counter-march, a stale or
      // inconclusive contact is not a reason to repeat the same rearward loop.
      // Keep considering direct attacks and alternate roads. Genuine supply
      // withdrawals and relief orders have already been considered above.
      if(friendlyRoad&&last?.reversed&&last.owner===owner&&last.to===a.region&&last.from===step&&
         elapsed>0&&elapsed<=last.months+6&&a.stance==='hold'&&a.prepared>=2&&a.morale<=45&&
         armySupply(s,a)>=.6&&adjacent(a.region,s).some(e=>!e.sea&&isWar(s,owner,region(s,e.to)?.owner))&&
         !adjacent(step,s).some(e=>!e.sea&&isWar(s,owner,region(s,e.to)?.owner)))continue;
      const heavyLoss=s.grandMap&&report?.source==='battle'&&report.age===0&&report.armyId===a.id&&
        (s.battles||[]).some(b=>b.year===s.year&&b.month===s.month&&b.region===step&&
          !b.meeting&&!b.attackerWins&&b.attacker?.owner===owner&&b.lossA>=b.attacker.men*.2);
      // A shaken column cannot safely assume the midpoint of its own
      // contact estimate. Regroup early if the upper estimate outnumbers it.
      const exposed=heavyLoss&&a.morale<=55&&(report.upperBound??report.max)>a.men;
      const repulse=heavyLoss&&
        (s.militaryRecon||[]).some(r=>r.owner===owner&&r.armyId===a.id&&r.regionId===step&&
          r.source==='battle'&&intelligenceAge(s,r)===1)&&
        (s.battles||[]).some(b=>b.region===step&&!b.meeting&&!b.attackerWins&&
          b.attacker?.owner===owner&&intelligenceAge(s,b)===1);
      const reconWindow=s.year>=-48&&s.month%3===0,investigate=((s.seed+owner.length+a.id.length+s.month)%5)!==0;
      const prior=isWar(s,owner,defenderOwner)?estimatedStrength(s,owner,defenderOwner)/(s.grandMap?1:Math.max(1,s.regions.filter(x=>x.owner===defenderOwner).length)):0;
      if(destination.owner!==owner&&(!report||report.age>5)&&reconWindow&&investigate){
        if(canFundScouts(8,4)&&sendScouts(s,a.id,step,owner).ok)break;
        if(f.treasury<8+civilianReserve&&canFundProbe()&&probePositions(s,a.id,step,owner).ok)break;
      }
      const defenders=report?.min!=null&&report.age<=5?Math.round((report.min+report.max)/2):willingToRisk(report,a.men)?a.men:prior;
      const leadPlan=s.grandMap&&destination.owner!==owner?previewMarch(s,a.id,step):null;
      const support=leadPlan?.ok&&leadPlan.path?.length===1&&!leadPlan.path[0].sea?available.find(other=>{
        if(other.id===a.id||regroup.has(other.id)||consolidating(other)||other.aiRally||reservedSupport.has(other.id)||other.move||other.men<=1200||other.aiGarrisonRegion===other.region||protectedJunctions.has(other.region)||armySupply(s,other)<.5)return false;
        const plan=previewMarch(s,other.id,step);
        return plan.ok&&plan.path?.length===1&&!plan.path[0].sea&&plan.months===leadPlan.months;
      }):null;
      if((exposed||repulse)&&!support){
        const home=region(s,a.region);
        const refuge=(exposed||a.morale<45)&&!home.port&&home.terrain!=='urban'&&adjacent(home.id,s)
          .filter(e=>!e.sea).map(e=>region(s,e.to))
          .find(r=>r?.owner===owner&&(r.port||r.terrain==='urban')&&armySupply(s,{...a,region:r.id})>=.6);
        if(!refuge||!moveArmy(s,a.id,refuge.id).ok)orderHold(a);
        break;
      }
      // Before abandoning the last approach, allow one follow-up to a blind contact.
      if(step===approach&&step==='roma'&&defenders>(a.men+(support?.men||0))*1.35&&
         report?.age<=1&&report.min==null&&['probe','scouts'].includes(report.source)){
        const recent=s.militaryRecon.filter(r=>r.owner===owner&&r.regionId===step&&
          ['probe','scouts'].includes(r.source)&&(intelligenceAge(s,r)??Infinity)<=3);
        if(recent.length<2){
          if(canFundScouts(4)&&sendScouts(s,a.id,step,owner).ok)break;
          if(canFundProbe()&&probePositions(s,a.id,step,owner).ok)break;
        }
      }
      if(defenders>(a.men+(support?.men||0))*1.35||f.food<0||s.grandMap&&destination.owner===owner&&armySupply(s,{...a,region:step})<.45)continue;
      const ordered=moveArmy(s,a.id,step);if(ordered.ok){
        if(friendlyRoad&&!a.move.sea)a.aiRoad={owner,from:a.region,to:step,year:s.year,month:s.month,months:a.move.remaining,reversed:!!reversal};
        else delete a.aiRoad;
        a.coordinated=false;
        if(support&&moveArmy(s,support.id,step).ok){reservedSupport.add(support.id);a.coordinated=true;support.coordinated=true}
        break;
      }
    }}
  }
  if(f.stability<45&&f.treasury>25)fundCivicRelief(s,owner);
  if(owner!=='rebels' && s.month===8 && f.treasury>=25 && f.treasury-12>=extractionReserve(s,owner)){const enemy=s.wars.find(w=>w.includes(owner))?.find(x=>x!==owner);if(enemy&&enemy!=='rebels')queueMission(s,owner,enemy,'spy','strength')}
  // Rival Roman commands investigate and act on their own reports, not on the
  // concealed state of the Egyptian court. An old report may lead nowhere.
  if(['caesar','senate'].includes(owner)&&s.month===6&&f.treasury>45)queueMission(s,owner,'egypt','spy','claimants');
  if(['caesar','senate'].includes(owner)&&s.month===9&&f.treasury>45&&f.treasury-12>=extractionReserve(s,owner))queueMission(s,owner,'parthia','spy','claimants');
  if(['caesar','senate'].includes(owner)&&s.month===12){for(const court of ['egypt','parthia']){if(f.treasury<=35)break;const claimant=reportedClaimants(s,owner,court)[0];if(claimant)supportClaimant(s,owner,court,claimant)}}
  // A costly campaign can make a battlefield victory a useful opening
  // for negotiations. Never inspect the rival's private acceptance test.
  // Record the opening of this diplomacy phase. Signing peace should not
  // also trigger a fresh peacetime diplomatic action on the same turn.
  const decemberEnemy=s.month===12?s.wars.find(w=>w.includes(owner))?.find(x=>x!==owner):null;
  const rival=owner==='caesar'?'senate':owner==='senate'?'caesar':null;
  if(rival&&isWar(s,owner,rival)&&!s.pendingCivilSettlement){
    const urgent=(f.treasury<24||f.food<12)&&
      (s.battles||[]).some(b=>b.year===s.year&&b.month===s.month&&
        (b.attackerWins?b.attacker?.owner:b.defender?.owner)===owner&&
        (b.attackerWins?b.defender?.owner:b.attacker?.owner)===rival);
    if(s.month===12||urgent){
      const terms=publicSettlementTerms(s,owner,rival);
      if(terms?.strategicReady&&!terms.waitMonths&&terms.initial-terms.held>=terms.requiredLosses&&
         f.treasury>=4&&f.stability>=30&&f.legitimacy>=35&&strength(s,owner)>=estimatedStrength(s,owner,rival)*1.4)
        diplomacy(s,owner,rival,'settlement');
    }
  }
  if(owner!=='rebels' && s.month===12){
    const enemy=decemberEnemy;
    if(enemy&&enemy!==rival && (f.food<0||f.treasury<0||f.stability<35) && strength(s,owner)>=estimatedStrength(s,owner,enemy)*.6)diplomacy(s,owner,enemy,'peace');
    if(!INDEPENDENT_COMMANDS.has(owner)&&!enemy && f.treasury>35){const neighbor=owned.flatMap(r=>adjacent(r.id,s).map(e=>region(s,e.to))).find(r=>r.owner!==owner&&r.owner!=='rebels'&&relation(s,owner,r.owner)>=0&&!isAllied(s,owner,r.owner));if(neighbor && rnd(s)<.2)diplomacy(s,owner,neighbor.owner,'improve')}
  }
  if(INDEPENDENT_COMMANDS.has(owner))independentPosture(s,owner,owned);
  else if(owner!=='rebels' && !s.wars.some(w=>w.includes(owner)) && s.month%6===0 && f.treasury>40 && f.food>10 && strength(s,owner)>2000){
    const border=owned.flatMap(r=>adjacent(r.id,s).map(e=>region(s,e.to))).find(r=>r.owner!==owner&&r.owner!=='rebels'&&!isWar(s,owner,r.owner)&&!isAllied(s,owner,r.owner)&&strength(s,owner)>estimatedStrength(s,owner,r.owner)*1.5&&relation(s,owner,r.owner)<0);
    if(border&&rnd(s)<.18)diplomacy(s,owner,border.owner,'war');
  }
}

function arrivalSchedule(s){
  // Freeze this month's arrivals before decrementing any travel clocks.
  // A longer march or a newly started second leg cannot join an assault yet.
  const dueMoves=new Set(s.armies.map(a=>a.move).filter(m=>m&&m.remaining<=1&&(!m.transportFleetId||m.transportReady)));
  const arrivals=new Map();
  for(const unit of s.armies){
    const m=unit.move;
    if(!dueMoves.has(m))continue;
    if(!arrivals.has(m.to))arrivals.set(m.to,[]);
    arrivals.get(m.to).push(unit);
  }
  const schedule=new Set();
  for(const unit of s.armies){
    const group=dueMoves.has(unit.move)&&arrivals.get(unit.move.to);
    if(!group||group.length<2||group.some(a=>a.move.sea)||!group.some(other=>isWar(s,unit.owner,other.owner))){
      schedule.add(unit);continue;
    }
    const target=region(s,unit.move.to);
    // Relief joins an existing defense. At an open, empty destination,
    // compare route distance per travel month to break simultaneous arrivals.
    // Keep formations together so an intervening enemy cannot split a column.
    const defended=target.fort>0||s.armies.some(a=>a.region===target.id&&!a.move&&a.men>0);
    const rank=a=>{
      if(a.owner===target.owner&&defended)return -1;
      const road=adjacent(a.region,s).find(e=>e.to===target.id&&!e.sea);
      return (road?.distance||0)/(1+(a.move.elapsed||0));
    };
    const ranks=new Map(group.map(a=>[a,rank(a)]));
    group.sort((a,b)=>ranks.get(a)-ranks.get(b)||Number(b.owner===target.owner)-Number(a.owner===target.owner)||(a.id<b.id?-1:a.id>b.id?1:0));
    for(const owner of new Set(group.map(a=>a.owner))){
      for(const a of group)if(a.owner===owner)schedule.add(a);
    }
    arrivals.delete(target.id);
  }
  return {schedule,dueMoves};
}

export function tick(s){
  if(initializeAchievements(s).finalized)return s;
  initializeWorld(s);initializeDevelopment(s);initializeFigures(s);linkCommanders(s);relieveIncapacitatedCommanders(s);
  retireExtinctCivilWarLoser(s);
  const before=s.briefingBaseline||beginBriefing(s);
  const openingDate={year:s.year,month:s.month};
  s.month++;if(s.month>12){s.month=1;s.year++;if(s.year===0)s.year=1}
  refreshReportConfidence(s);
  advanceRecon(s);advanceFigures(s,(en,zh)=>log(s,en,zh));
  advanceOffices(s);advanceDevelopment(s,(en,zh)=>log(s,en,zh),(regionId,buildingId)=>recordEvent(s,{type:'construction',category:'economy',severity:'routine',factionId:s.player,regionId,buildingId}));advanceReligion(s);economy(s,openingDate);removeDepletedArmies(s,'food');advanceNaval(s,log);settleArrears(s);seasonalWaterStress(s);advanceOperationalState(s);removeDepletedArmies(s,'supply');
  const grainDemands=isolatedGrainDemands(s);
  for(const unit of s.armies.filter(a=>a.trainingRemaining>0)){unit.trainingRemaining--;if(unit.trainingRemaining===0&&unit.men>0){const veteran=unit.experience>=5;unit.experience=Math.min(5,unit.experience+1);unit.morale=Math.min(100,unit.morale+4);if(unit.owner===s.player)log(s,veteran?`${unit.name[0]} completed rest and drill.`:`${unit.name[0]} completed field training.`,veteran?`${unit.name[1]}完成休整训练。`:`${unit.name[1]}完成野战训练。`)}}
  const intercepted=new Set();
  for(const a of [...s.armies]){
    if(!a.move||a.move.sea||intercepted.has(a.id))continue;
    const b=s.armies.find(other=>other.id!==a.id&&!intercepted.has(other.id)&&other.owner!==a.owner&&isWar(s,a.owner,other.owner)&&contactFraction(a,other)!=null);
    if(!b||region(s,a.region)?.owner!==a.owner||region(s,b.region)?.owner!==b.owner)continue;
    intercepted.add(a.id);intercepted.add(b.id);
    resolveBattle(s,a,b,region(s,b.region),{meeting:true,from:a.region});
  }
  const {schedule,dueMoves}=arrivalSchedule(s);
  for(const a of schedule){
    if(!s.armies.includes(a))continue;
    if(a.move){a.move.remaining--;if(a.move.remaining<=0)arrive(s,a,dueMoves);else if(!a.move.sea)a.move.elapsed=(a.move.elapsed||0)+1}
    else if(a.siege){const siegeRegion=region(s,a.siege.region);if(!siegeRegion||a.region!==siegeRegion.id||a.men<500||!isWar(s,a.owner,siegeRegion.owner)){a.siege=null;continue}a.siege.remaining--;if(a.siege.remaining<=0){const r=siegeRegion,previousOwner=r.owner,witnessed=a.owner===s.player||r.owner===s.player;r.owner=a.owner;r.loyalty=36;a.siege=null;a.lastSiegeCapture={regionId:r.id,year:s.year,month:s.month};recordSiege(s,r,a,'completed');recordControl(s,r,previousOwner,'siege',{armyId:a.id,attacker:a.owner});if(witnessed)log(s,`${r.name[0]} surrendered after a siege.`,`${r.name[1]}在围攻后投降。`)}}
  }
  rebellion(s);
  resolveInquiries(s);advanceOperations(s);advanceAgentRequests(s);advanceCharacters(s);relieveIncapacitatedCommanders(s);advanceMissingCommanders(s);advanceDisputes(s);advanceConspiracies(s);advanceGovernments(s);linkCommanders(s);advancePersonalDiplomacy(s);
  endExtinctRebelWars(s);
  observeArmies(s);
  for(const owner of Object.keys(s.factions).filter(id=>id!==s.player))aiTurn(s,owner);
  s.militaryAlerts=(s.militaryAlerts||[]).filter(a=>intelligenceAge(s,a)===0);
  if(!s.campaignOutcome&&!s.civilWarOutcome&&isWar(s,'caesar','senate'))for(const faction of ['caesar','senate'].includes(s.player)?[s.player,s.player==='caesar'?'senate':'caesar']:['caesar','senate']){
    const outcome=militaryResult(s,faction);if(outcome&&setCampaignOutcome(s,outcome)){
      concludePeace(s,'caesar','senate');
      log(s,`${FACTIONS[outcome.winner].short[0]} prevailed in the civil war.`,`${FACTIONS[outcome.winner].short[1]}在内战中获胜。`);break;
    }
  }
  retireExtinctCivilWarLoser(s);
  consumeIsolatedGrain(s,grainDemands);
  updateObjectives(s);finishBriefing(s,before);s.briefingBaseline=beginBriefing(s);evaluateAchievements(s);
  const noCommand=!s.regions.some(r=>r.owner===s.player)&&!s.armies.some(a=>a.owner===s.player&&a.men>0);
  if(s.terminalResult==='defeat'||noCommand){s.terminalResult='defeat';endCampaign(s,'defeat')}
  return s;
}
