import {resolveWithPeaceRecords,notePeace,justSettled} from './turn-peace.js';
import {politics as fieldPolitics} from './civic-events.js';
import * as front from './front.js';
import {roman,createCouncil,advanceCouncil} from './mandates.js';
import {advanceMunicipalAccords,considerMunicipalAccord,validMunicipalAccords} from './municipal-accord.js';
import {considerRelief,validateRelief,localTruce,reconcileRelief} from './town-relief.js';
import {advanceCourts,validateCourts,tryInterdiction} from './rival-courts.js';
import {advanceLiving,validateLiving} from './living.js';
import {settleEstates} from './estates.js';
import {leadFirst,distributeLosses,detachForCourt,combineForAttack,staffLimit} from './field-forces.js';
import {validLocalProtection} from './local-protection.js';
import {validLocalCounteroffers,validCouncilVisits} from './local-court-visits.js';
import {isDeliveredReport} from './person-knowledge.js?v=world-main-merge-1';
import {advanceLegend} from './legend.js?v=world-main-merge-1';
import {advancePersonalDiplomacy,personalDiplomaticCredit} from './personal-diplomacy.js?v=world-main-merge-1';
import {initializeAiSocialGatherings,advanceAiSocialGatherings} from './ai-social-gatherings.js';
import {initializeMail,advanceMail,warLetters,replyToLetter,sendLetter,courierMonths,syncPeaceLetters,syncOfficialInquiryLetters,syncBorderPolicyLetters,syncStrategicOfferLetters,syncCoalitionLetters,syncCommercialLeagueLetters,syncLocalLeagueLetters,syncLocalLeagueAdmissionLetters,syncLocalLeagueMotionLetters,syncCoalitionDefenseLetters,syncCoalitionAdmissionLetters,syncCoalitionMotionLetters,syncCoalitionAidLetters,syncAgreementLetters,syncFamilyReplies,syncAgentReleaseLetters,strategicLetterSenderSnapshot,chronicleLetters} from './epistulae.js?v=world-main-merge-1';
import {advancePersonnel,reconcilePeacePersonnel} from './epistulae-personnel.js?v=world-main-merge-1';
import {initializeMailReports,advanceMailReports} from './mail-reports.js?v=world-main-merge-1';
import {initializeGovernments,advanceGovernments,deriveGovernment,validSuccessionPlan} from './governance.js?v=world-main-merge-1';
import {regionalManpower, REGIONS, ROUTES, FACTIONS, INITIAL_ARMIES} from './data.js?v=world-main-merge-1';
import {diplomaticFunds} from './diplomatic-budget.js';
import {initializeTreatyObservations,canInquireTreaty,knownAgreement as activeAgreement,knownAlliance,knownTreatyDocuments,knownRelation,rememberTreatyCopy,treatyDocument,announceTreatyChange,composeTreatyStatusReply,receiveTreatyStatusReply,observeOwnBilateralWar,receiveTreatyNotice} from './treaty-observation.js?v=treaty-observation-1';
import {enemyBattleLossEstimate} from './battle-estimate.js';
import {MARCH_CONFIG,estimateMarchEdge,findMarchPath,monthlyMarchRations,fieldRationCost,projectMarchRations,passClosed,convoyDate} from './march-geography.js';
import {localDiscoveryLevel} from './local-discovery.js?v=world-main-merge-1';
import {agriculturalProduction,grainProvisionFactor} from './war-economy.js?v=world-main-merge-1';
import {initializeWorld,OPENING_LEADERS,CHARACTER_CATALOG,snapshotFictionalCatalog,restoreFictionalCatalog} from './characters.js?v=world-main-merge-1';
import {queueMission,advanceOperations,advanceAgentRequests,requestAgentRelease,offerAgentHandover,advanceCharacters,advanceMissingCommanders,advanceDisputes,battlefieldWound,commandFactor,linkCommanders,relieveIncapacitatedCommanders,publicLeaderClaim,addReport,observeArmies,supportClaimant,refreshReportConfidence,reportedHealthSubjects,claimantRepresentatives,upgradeMissionIdentities,snapshotReportedPeople} from './character-system.js?v=world-main-merge-1';
import {advanceOffices,officeEffects,governorLoyaltyEffect} from './office-system.js?v=world-main-merge-1';
import {initializeCursus,advanceCursus,validPublicWorksTeams} from './cursus-honorum.js?v=world-main-merge-1';
import {advanceConspiracies} from './conspiracies.js?v=world-main-merge-1';
import {initializeControlKnowledge,observeControl,advanceControlScouts,requestControlReport,quoteControlReport,reportedControl,reportedFortification,observeArrival} from './control-intelligence.js?v=world-main-merge-1';
import {advanceLocalGuides,considerPostGuides,localGuideMonths} from './local-guides.js';
import {advanceAutonomousLocalScouts} from './autonomous-local-scouts.js';
import {advanceNeighborIntroductions,validNeighborIntroductions} from './neighbor-introductions.js';
import {resolveDynasticWars,canMediate,requestMediation,advanceMediations,reconcileRetiredCampTitles} from './civil-war.js?v=world-main-merge-1';
import {campaignCampLimit,canStaffCorridor,fieldStaffBudget,stagingRearGuard,validDistantCampaign} from './distant-campaign.js';
import {SOUTHERN_COURTS,southernFactions,seedSouthernCourts,southernSeat} from './southern-route.js';
import {createFictionalPerson,initializeDynasties,seedOpeningFictionalHouseholds,seedOpeningCommanders,seedHanCommanders,seedHanCourt,seedHanFrontierPeople,advanceDynasties,assignFictionalFieldCommander,createDisputedHeirScenario,recordLifeEvent} from './dynasties.js?v=world-main-merge-1';
import {initializeChronicle,captureCampaignState,recordCampaignTurn} from './chronicle.js?v=world-main-merge-1';
import {advanceHanWorld,upgradeHanWorld} from './han/world.js?v=world-main-merge-1';
import {evaluateStrategicPlan,assessAttack,strategicPersonality,observeAttackPattern} from './strategic-planning.js?v=world-main-merge-1';
import {advancePersonalPlans} from './personal-plans.js?v=world-main-merge-1';
import {initializeInventions,advanceInventions,aiInnovation,buildingModifiers} from './inventions.js?v=world-main-merge-1';
import {initializeCivilization,advanceCivilization,settleRecruitmentTravel,aiCivilization} from './civilization.js';
import {initializeFrontierMarket,initializeMarkets,advanceMarkets,advanceMarketAI,advanceMarketDiplomacy,placeTradeOrder} from './trade-markets.js?v=world-main-merge-1';
import {RATION_SOLDIER_MONTHS,recoverShipmentSequence} from './market-goods.js?v=world-main-merge-1';
import {advanceFocuses} from './national-focus.js?v=world-main-merge-1';
import {seedTemplates,formationCombatFactor,formationMarchDelta,formationSiegeReduction,formationUpkeepDelta,observeFormationRecon,advanceReorganizations,aiDesignFormations,aiRecruitFormation,aiReorganize,advanceCommandInfluence} from './legion-designer.js?v=world-main-merge-1';
import {advanceBattlePlans,aiBattlePlans,exposedFronts,planControlled} from './battle-plans.js?v=world-main-merge-1';
import {shareAiOperation} from './operation-intelligence.js?v=world-main-merge-1';
import {advanceJointOperations,proposeAiJointOperation,hasJointCommitment,jointReservedArmies,jointReservedObjectives} from './joint-operations.js?v=world-main-merge-1';
import {makePeaceTerms,peaceOfferRegions,peaceConcessionCredit,canSettlePeaceTerms,applyPeaceTransfer,peaceWarIsCurrent} from './peace-terms.js?v=world-main-merge-1';
import {advanceRestitutions,syncRestitutionLetters,proposeRestitutionsAI,validRestitutionConferences,lapseChangedRestitutions} from './three-court-settlement.js';
export {restitutionOptions,proposeRestitution,answerRestitution} from './three-court-settlement.js';
// IMPERIUM systems are on by default. A scenario or an isolated legacy test may set
// world.imperium.enabled=false to run the pre-expansion AI unchanged.
const imperiumOn=s=>s.world?.imperium?.enabled!==false;
import {AGREEMENT_TYPES,initializeAgreements,neutralityBlocksWar,neutralityBlocksAid,neutralityConflicts,advanceAgreements,proposeAgreement,terminateAgreement,fullAllianceTerms} from './agreements.js?v=world-main-merge-1';
import {initializeLocalDiscovery} from './local-discovery.js?v=world-main-merge-1';
import {SUBJECT_TYPES,subjectRelation} from './suzerainty.js?v=world-main-merge-1';
import {advanceAgreementProposals,sendAgreementProposal} from './agreement-negotiations.js?v=world-main-merge-1';
import {assessOpportunities,opportunityEvidenceSignature} from './multipolar.js?v=world-main-merge-1';
import {respondToFrontierReports} from './frontier-response.js?v=world-main-merge-1';
import {advanceStrategicWarnings} from './strategic-warnings.js?v=world-main-merge-1';
import {rememberPoliticalEvent,politicalMemoryAdjustment} from './political-memory.js?v=world-main-merge-1';
import {advanceCoalitions,coalitionInterest,coalitionOffensiveInterest,coalitionPoliticalInterest,coalitionMilitaryObjective,observeBalanceOfPower,initializeCoalitionCharters,recordCoalitionSeparatePeace,queueCoalitionDefenseCalls,queueCoalitionOffenseCalls} from './coalitions.js?v=world-main-merge-1';
import {sendCoalitionInvitation,advanceCoalitionInvitations} from './coalition-negotiations.js?v=world-main-merge-1';
import {initializeCommercialLeagues,advanceCommercialLeagueOffers,advanceCommercialLeagues,proposeCommercialLeaguesAI} from './commercial-leagues.js?v=city-league-2';
import {initializeCulturalLeagues,advanceCulturalLeagues,advanceCulturalLeagueOffers,proposeCulturalLeaguesAI} from './cultural-leagues.js';
import {initializeCulturalLeaguePolitics,advanceCulturalLeagueMotions,advanceCulturalLeagueAdmissions,proposeCulturalLeagueMotionsAI} from './cultural-league-politics.js';
import {syncCulturalLeagueLetters} from './cultural-league-mail.js';
import {initializeCommercialLeaguePolitics,advanceCommercialLeagueAdmissions,advanceCommercialLeagueMotions,proposeCommercialLeagueMotionsAI} from './commercial-league-politics.js?v=city-league-1';
import {syncCommercialLeagueAdmissionLetters,syncCommercialLeagueMotionLetters,syncCommercialLeagueCargoLetters} from './epistulae.js?v=world-main-merge-1';
import {initializeCoalitionAdmissions,advanceCoalitionAdmissions,proposeCoalitionAdmissionsAI} from './coalition-admissions.js?v=world-main-merge-1';
import {initializeCoalitionMotions,advanceCoalitionMotions,proposeCoalitionMotionsAI} from './coalition-motions.js?v=world-main-merge-1';
import {initializeCoalitionAssistance,advanceCoalitionAidRequests,proposeCoalitionAidAI} from './coalition-assistance.js?v=world-main-merge-1';
import {offerPoliticalContact,advancePoliticalContacts} from './political-contacts.js?v=world-main-merge-1';
import {initializeReligion,advanceReligion,populationFactor,religiousTaxCost,religiousPolicy} from './religion.js?v=world-main-merge-1';
import {initializeMovements,advanceMovements,reportedMovements,offerMovementSupport,recognizeMovement} from './movements.js?v=world-main-merge-1';
import {initializeDiplomaticKnowledge,observeDiplomacy,reportedDiplomacy} from './diplomatic-knowledge.js?v=world-main-merge-1';
import {initializeTerritories,transferTerritory,liftSiege,territoryTaxFactor,administrationQuote,startAdministration,advanceTerritories,chooseAiOccupationWithdrawal,territorialEconomy,settleDisplacedFood} from './territory.js';
import {isLocalTown,initializeLocalEntities,initializeLocalRulers,reconcileLocalCareers,advanceLocalCivicEconomy,advanceLocalEntities,localEntity,localEntityRevenue,strongmanFactionEconomy,localCareerQuote,inviteLocalCareer,localContactQuote,offerLocalContact,localSubmissionQuote,offerLocalSubmission,localSiegeQuote,besiegeLocalEntity,localAdministrationQuote,startLocalAdministration} from './local-polities.js';
import {advanceLocalLeagues,advanceLocalLeagueOffers,proposeLocalLeaguesAI,observeLocalLeagues} from './local-leagues.js';
import {advanceLocalLeagueMotions,advanceLocalLeagueAdmissions,proposeLocalLeagueMotionsAI} from './local-league-governance.js';
import {initializeWheels,advanceWheels} from './history-wheels.js?v=world-main-merge-1';
import {initializeBorderPolicies,advanceAutomaticBorderPolicies,militaryAccessStatus,nonMilitaryAccessStatus,charterExitAllowed,recordUnauthorizedCrossing,respondBorderIncident} from './border-access.js?v=world-main-merge-1';
import {pendingTownReturn,abandonFoothold,advanceFootholds,chooseAiFoothold,chooseAiFootholdAbandon,chooseAiFootholdMaterialOrder,chooseAiFootholdShipment,footholdCrewRequired,expeditionStagingLoadQuote,footholdRationLoadQuote,footholdShipmentQuote,firstCampDelivery,loadArmyAtFoothold,loadExpeditionAtFoothold,resupplyAiAtFoothold,startFoothold,stockFoothold} from './foothold.js';
import {canAwaitRelief,requestSupplyPassage,requestExpeditionPassage,assessExpeditionRoad} from './supply-diplomacy.js';
import {advanceExpeditionSupply,armyExpeditionSupply,validCampPurchase,spendFieldRations,validSeaSupplyCargo,validSeaSupplyPlan,validLandSupplyCargo,validLandSupplyPlan} from './expedition-supply.js';
import {relieveAIVillages,advanceVillages,advanceHouseholdEstates,advanceAICityHinterlands,migrateVillageRecords,chooseAIVillageProject,startVillageProject,reconcileCityHinterlands,villageFoodQuote,takeVillageFood} from './local-villages.js';
import {planRoutes,activeModifiers,marchBudget,arrivalAccess,departureDelay} from './route-planner.js';
import {titleAssetQuote,settleTitleByTreaty,titleBasis,recognitionDemand} from './peace-titles.js';
import {advanceLocalResistance} from './local-resistance.js';
import {advanceLocalCampaign,registerLocalCampaign,ensureLocalCampaignRulerCharacter,reconcileLocalCampaignRuler,ensureLocalCampaignOfficers,reconcileLocalCampaignOfficers,localCampaignCity} from './local-campaign.js?v=world-main-merge-1';
import {hasDiplomaticSeat,diplomaticCitySite} from './political-seat.js';
import {advanceNomadicCommunities} from './nomadic-communities.js';
import {advanceWildernessSurveys,chooseAiWildernessSurvey,startWildernessSurvey} from './frontier-wilderness.js';
export {queueMission};
export {personalDiplomaticCredit};
export {replyToLetter};
export {administrationQuote,startAdministration};
export function answerBorderIncident(state,id,actor,choice){
  if(choice!=='escalate'){
    const result=respondBorderIncident(state,id,actor,choice);
    if(result.ok&&choice==='protest'){
      const incident=result.incident,place=region(state,incident.territory),location=place?.name||[incident.territory,incident.territory];
      const mailed=sendLetter(state,{senderInstitution:actor,senderFaction:actor,recipient:incident.attacker,category:'diplomatic',priority:'important',source:incident.territory,
        subject:[`Formal protest at ${location[0]}`,`${location[1]}正式边境抗议`],
        body:[`Our guards observed your force ${incident.outcome==='crossed'?'enter':'attempt to enter'} ${location[0]} without military access. We formally protest and request withdrawal or a negotiated settlement. This dated demand may be outdated on arrival; it does not declare war.`,
          `我方守军发现贵方军队未经军事通行许可${incident.outcome==='crossed'?'进入':'试图进入'}${location[1]}。我方正式抗议，要求撤军或通过谈判解决。此信抵达时情况可能已有变化；此信不构成宣战。`],
        options:['border_withdraw','border_compensate','border_request_access','view_location','acknowledge'],
        context:{kind:'border_protest',incidentId:incident.id,region:incident.territory}});
      if(mailed.ok)incident.protestMailId=mailed.letter.id;
    }
    return result;
  }
  const incident=(state.borderIncidents||[]).find(item=>item.id===id);
  if(!incident||!['open','protested'].includes(incident.status)||actor!==incident.defender)return {ok:false,reason:'unavailable'};
  if(!diplomacy(state,actor,incident.attacker,'war'))return {ok:false,reason:'diplomacy'};
  for(const related of state.borderIncidents||[]){
    if(!['open','protested'].includes(related.status)||![incident.attacker,incident.defender].includes(related.attacker)||![incident.attacker,incident.defender].includes(related.defender))continue;
    related.status='resolved';related.resolution='war';related.resolved={year:state.year,month:state.month,actor};
  }
  return {ok:true,incident};
}
function advanceBorderIncidentAI(state,{autoplayPlayer=false}={}){
  for(const incident of state.borderIncidents||[]){
    if(!['open','protested'].includes(incident.status))continue;
    const age=(state.year-incident.start.year)*12+state.month-incident.start.month;
    if(age<1)continue;
    if(incident.status==='open'&&(autoplayPlayer||incident.defender!==state.player)){
      const nearby=new Set([incident.territory,...ROUTES.filter(([a,b,kind])=>kind!=='sea'&&(a===incident.territory||b===incident.territory)).map(([a,b])=>a===incident.territory?b:a)]);
      const defendingStrength=state.armies.filter(unit=>unit.owner===incident.defender&&unit.men>0&&!unit.move&&nearby.has(unit.region)).reduce((sum,unit)=>sum+unit.men,0);
      const intruder=state.armies.find(unit=>unit.id===incident.armyId&&unit.owner===incident.attacker);
      const mayEscalate=incident.escalation==='crisis'&&['hard','expert'].includes(state.difficulty)&&!!incident.defenderArmyId&&relation(state,incident.defender,incident.attacker)<=-45&&defendingStrength>=Math.max(2000,(intruder?.men||0)*.8);
      const choice=mayEscalate?'escalate':incident.outcome==='repelled'&&relation(state,incident.defender,incident.attacker)>20?'tolerate':'protest';
      const result=answerBorderIncident(state,incident.id,incident.defender,choice);
      if(!result.ok&&mayEscalate)answerBorderIncident(state,incident.id,incident.defender,'protest');
    }
    if(incident.status==='protested'&&(autoplayPlayer||incident.attacker!==state.player)){
      const protest=incident.protestMailId?state.mail?.messages.find(letter=>letter.id===incident.protestMailId):null;
      if(incident.protestMailId&&protest?.delivery!=='received'&&age<6)continue;
      const choice=(!incident.protestMailId||protest?.delivery==='received')&&state.factions[incident.attacker]?.treasury>=20&&relation(state,incident.attacker,incident.defender)>-40?'compensate':'withdraw';
      answerBorderIncident(state,incident.id,incident.attacker,choice);
    }
  }
}

const clone = value => JSON.parse(JSON.stringify(value));
export const region = (s,id) => s.regions.find(r=>r.id===id);
export const army = (s,id) => s.armies.find(a=>a.id===id);
export const adjacent = (id) => ROUTES.filter(r=>r[0]===id||r[1]===id).map(r=>({to:r[0]===id?r[1]:r[0],sea:r[2]==='sea',frontier:r[2]==='frontier'}));
const rnd = s => {s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296};
// Strategic deliberation gets a deterministic per-actor stream so considering
// an opportunity does not consume a courier, battle or disease random roll.
const strategicRoll=(s,actor,salt)=>{let h=(s.seed^(s.year*37+s.month*101)^salt)>>>0;for(const c of actor)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;h^=h>>>16;h=Math.imul(h,0x7feb352d)>>>0;h^=h>>>15;return (h>>>0)/4294967296};
const log = (s,en,zh,meta={}) => {s.log.unshift({month:s.month,year:s.year,en,zh,...meta});s.log=s.log.slice(0,80)};
export const isWar = (s,a,b) => a!==b && s.wars.some(w=>w.includes(a)&&w.includes(b));
export const PLAYABLE = ['caesar','senate','egypt','numidia','mauretania','armenia','parthia','galatia','bosporus','han'];
const pair = (a,b) => [a,b].sort().join(':');
export const relation = (s,a,b) => knownRelation(s,a,b);
export const isAllied = (s,a,b) => knownAlliance(s,a,b);
const strength = (s,id) => s.armies.filter(a=>a.owner===id).reduce((v,a)=>v+a.men,0);

import {initPaths,advancePaths,action as pathAction} from './paths.js';
import {advanceClock} from './campaign-clock.js';
export function newGame(player='caesar',{eurasia=false,seed,fourPaths=!eurasia}={}){
  const includeHan=eurasia||player==='han';
  const enabled=item=>item.eurasia?eurasia:includeHan||!['han','shanshan'].includes(item.owner);
  if(!PLAYABLE.includes(player))throw new Error('Invalid playable faction');
  const s=initializeWorld({...(eurasia?{eurasia:true}:{}),version:3,chronicleVisibilityVersion:1,seed:49049,year:-49,month:1,mode:'historical',player,relations:{'caesar:numidia':-30,'caesar:mauretania':20,'caesar:parthia':-10,'numidia:senate':25,'galatia:senate':25,...(includeHan?{'han:shanshan':35}:{})},alliances:[],
    regions:clone(REGIONS.filter(enabled)),armies:clone(INITIAL_ARMIES.filter(enabled)).map(a=>({...a,move:null,siege:null,provisions:Math.ceil(a.men/1000*MARCH_CONFIG.provisionCapacityPerThousand),fatigue:0,journeyHistory:[]})),
    factions:{
      caesar:{treasury:90,food:65,manpower:22000,stability:58,legitimacy:49,tax:'normal',research:0},
      senate:{treasury:135,food:100,manpower:34000,stability:57,legitimacy:68,tax:'normal',research:0},
      egypt:{treasury:85,food:90,manpower:9000,stability:64,legitimacy:60,tax:'normal',research:0},
      ...(eurasia?southernFactions():{}),
      ...(includeHan?{han:{treasury:260,food:180,manpower:48000,stability:67,legitimacy:76,tax:'normal',research:0},shanshan:{treasury:35,food:45,manpower:3000,stability:58,legitimacy:55,tax:'normal',research:0}}:{}),
      ...Object.fromEntries(['numidia','mauretania','armenia','parthia','galatia','bosporus'].map(id=>[id,{treasury:60,food:60,manpower:9000,stability:65,legitimacy:60,tax:'normal',research:0}])),
      rebels:{treasury:10,food:15,manpower:0,stability:50,legitimacy:0,tax:'normal',research:0}
    },wars:[['caesar','senate']],log:[],victory:false,nextArmy:1});
  // A new campaign starts with frontier observations, not every foreign army's
  // exact opening location. Existing saves keep their accumulated sightings.
  for(const targets of Object.values(s.knowledge))for(const knowledge of Object.values(targets))knowledge.sightings={};
  if(eurasia){
    initializeDynasties(s);
    seedSouthernCourts(s,seed??globalThis.crypto.getRandomValues(new Uint32Array(1))[0],createFictionalPerson,MARCH_CONFIG.provisionCapacityPerThousand);
  }
  initializeTerritories(s);initializeLocalEntities(s,{opening:true});initializeBorderPolicies(s);linkCommanders(s);observeControl(s);initializeLocalDiscovery(s);initializeDynasties(s);seedOpeningFictionalHouseholds(s);seedOpeningCommanders(s);seedHanCommanders(s);seedHanCourt(s);seedHanFrontierPeople(s);observeArmies(s);initializeReligion(s);initializeMovements(s);initializeDiplomaticKnowledge(s);initializeCommercialLeagues(s);initializeCulturalLeagues(s);initializeCulturalLeaguePolitics(s);initializeCommercialLeaguePolitics(s);initializeCoalitionAdmissions(s);initializeCoalitionMotions(s);initializeCoalitionAssistance(s);initializeChronicle(s);initializeAgreements(s);initializeTreatyObservations(s);initializeMarkets(s);initializeInventions(s);initializeCivilization(s);migrateImperium(s);initializeMail(s);initializeWheels(s);const created=initializeGovernments(s);advanceLegend(created);if(fourPaths)initPaths(created);return created;
}

export function newDynastyScenario(){const s=newGame('egypt');createDisputedHeirScenario(s);return s}

// Add newly modeled courts to older campaigns without resetting existing people or territory.
function migrateRegionalPowers(s){
 initializeWorld(s);const added=[];for(const id of ['galatia','bosporus']){if(s.factions[id])continue;added.push(id);s.factions[id]={treasury:60,food:60,manpower:9000,stability:65,legitimacy:60,tax:'normal',research:0};if(!s.regions.some(r=>r.id===id))s.regions.push(clone(REGIONS.find(r=>r.id===id)));if(!s.armies.some(a=>a.id===id+'army'))s.armies.push({...clone(INITIAL_ARMIES.find(a=>a.id===id+'army')),move:null,siege:null});const leader=OPENING_LEADERS[id][0],person=s.world.characters[leader];s.world.leadership[id]=person?.alive?[leader]:[];if(person&&person.faction==null){person.faction=id;if(person.location==null&&!person.missing)person.location=id}}
 if(added.length){for(const actor of Object.keys(s.factions)){s.knowledge[actor]||={};for(const target of Object.keys(s.factions)){if(!s.knowledge[actor][target])s.knowledge[actor][target]={reportedLeaders:clone(OPENING_LEADERS[target]||[]),reports:[],sightings:{}}}}if(added.includes('galatia')&&s.relations['galatia:senate']===undefined)s.relations['galatia:senate']=25}
}
// Add an independent neighboring court to existing Han saves without changing
// their four Han theaters, armies, treasury, wars or accumulated intelligence.
function migrateHanFrontier(s){
 if(s.player!=='han'||s.factions.shanshan)return;
 s.factions.shanshan={treasury:35,food:45,manpower:3000,stability:58,legitimacy:55,tax:'normal',research:0};
 if(!s.regions.some(r=>r.id==='shanshanOasis'))s.regions.push(clone(REGIONS.find(r=>r.id==='shanshanOasis')));
 if(!s.armies.some(a=>a.id==='shanshanGuard'))s.armies.push({...clone(INITIAL_ARMIES.find(a=>a.id==='shanshanGuard')),move:null,siege:null});
 if(s.relations['han:shanshan']===undefined)s.relations['han:shanshan']=35;
 initializeWorld(s);s.world.leadership.shanshan||=[];
 for(const actor of Object.keys(s.factions)){s.knowledge[actor]||={};for(const target of Object.keys(s.factions))s.knowledge[actor][target]||={reportedLeaders:[],reports:[],sightings:{}}}
}
// Earlier saves represented each realm as one theater. Split the existing
// economic potential and preserve its controller and reported control; do not
// invent a boundary or change the owner of a campaign already in progress.
function migrateEasternTheaters(s){
 for(const [parentId,newId] of [['egypt','egyptUpper'],['parthia','media']]){
  if(s.regions.some(r=>r.id===newId))continue;
  const parent=region(s,parentId),template=REGIONS.find(r=>r.id===newId);if(!parent||!template)continue;
  const next=clone(template);next.owner=parent.owner;next.legalSovereign=parent.legalSovereign??parent.owner;next.militaryOccupier=parent.militaryOccupier??null;next.administrativeStatus=parent.administrativeStatus??'integrated';next.controlSince=clone(parent.controlSince??{year:s.year,month:s.month});next.loyalty=parent.loyalty;
  for(const key of ['food','tax']){const total=Number.isFinite(parent[key])?parent[key]:0;next[key]=Math.max(0,Math.floor(total/3));parent[key]=total-next[key]}
  // If an earlier save already carries population, divide its existing
  // people between theaters rather than inventing a second population.
  if(Number.isFinite(parent.population)){next.population=Math.floor(parent.population/3);parent.population-=next.population}
  else if(parent.population&&Number.isFinite(parent.population.total)){next.population=clone(parent.population);next.population.total=Math.floor(parent.population.total/3);parent.population.total-=next.population.total;if(Number.isFinite(parent.population.baseline)){next.population.baseline=Math.floor(parent.population.baseline/3);parent.population.baseline-=next.population.baseline}}
  const parentTemplate=REGIONS.find(r=>r.id===parentId);if(parentTemplate)parent.name=clone(parentTemplate.name);
  s.regions.push(next);
  for(const reports of Object.values(s.controlKnowledge||{}))if(!reports[newId]&&reports[parentId])reports[newId]={...reports[parentId]};
 }
}
// The old Median command included the eastern corridor. Transfer people and
// reports, never forts, armies, treaty permissions, stock or construction.
// Each new district's two food cover its own two civilian upkeep.
function migrateKhorasan(s){
 const parent=region(s,'media');
 if(!parent)return;
 const missing=['hecatompylos','aria','merv'].filter(id=>!region(s,id));
 for(const [index,id] of missing.entries()){
  const next=clone(REGIONS.find(r=>r.id===id)),parts=missing.length+1-index;
  for(const key of ['owner','legalSovereign','militaryOccupier','administrativeStatus','controlSince','loyalty','ungarrisonedMonths','autonomy']){
   if(parent[key]!==undefined)next[key]=clone(parent[key]);
  }
  if(Number.isFinite(parent.population)){
   next.population=Math.floor(parent.population/parts);
   parent.population-=next.population;
  }else if(Number.isFinite(parent.population?.total)){
   next.population=clone(parent.population);
   for(const key of ['total','baseline','householdWealth']){
    if(!Number.isFinite(parent.population[key]))continue;
    next.population[key]=Math.floor(parent.population[key]/parts);
    parent.population[key]-=next.population[key];
   }
  }
  s.regions.push(next);
  for(const reports of Object.values(s.controlKnowledge||{})){
   if(!reports[id]&&reports.media)reports[id]=clone(reports.media);
  }
  if(s.markets?.regions&&!s.markets.regions[id])initializeFrontierMarket(s,next);
 }
}
// Picenum gains a separate game theater without asserting a surveyed border.
// Existing ownership, civic states, stores, and underway orders are retained.
function migratePicenumTheater(s){
 if(region(s,'picenum'))return;
 const parent=region(s,'italiaN'),template=REGIONS.find(r=>r.id==='picenum');
 if(!parent||!template)return;
 const next=clone(template);
 for(const key of ['owner','legalSovereign','militaryOccupier','administrativeStatus','controlSince','loyalty','ungarrisonedMonths'])if(parent[key]!==undefined)next[key]=clone(parent[key]);
 for(const key of ['food','tax','supply'])if(Number.isFinite(parent[key])){next[key]=Math.floor(parent[key]/(key==='tax'?6:3));parent[key]-=next[key]}
 if(Number.isFinite(parent.population)){next.population=Math.floor(parent.population/3);parent.population-=next.population}
 else if(parent.population&&Number.isFinite(parent.population.total)){
  next.population=clone(parent.population);
  for(const key of ['total','baseline','householdWealth'])if(Number.isFinite(parent.population[key])){next.population[key]=Math.floor(parent.population[key]/3);parent.population[key]-=next.population[key]}
 }
 const picene=new Set(['auximum','cingulum','asculum','firmum']);
 next.localEntities=[];
 parent.localEntities=(parent.localEntities||[]).filter(entity=>{
  if(!picene.has(entity.id))return true;
  entity.theater='picenum';next.localEntities.push(entity);return false;
 });
 s.regions.push(next);
 for(const reports of Object.values(s.controlKnowledge||{}))if(!reports.picenum&&reports.italiaN)reports.picenum=clone(reports.italiaN);
 for(const [id,objective] of Object.entries(s.world?.localPolityObjectives||{}))if(picene.has(id)&&objective.theater==='italiaN')objective.theater='picenum';
 const markets=s.markets?.regions,parentMarket=markets?.italiaN;
 if(parentMarket&&!markets.picenum){
  const newMarket={id:'picenum',goods:{},disruption:parentMarket.disruption||0};
  for(const [good,item] of Object.entries(parentMarket.goods||{})){
   const migrated=clone(item);
   for(const key of ['production','consumption','stock'])if(Number.isFinite(item[key])){migrated[key]=Math.floor(item[key]/3);item[key]-=migrated[key]}
   for(const key of ['produced','consumed','surplusDiscarded'])if(Number.isFinite(item[key]))migrated[key]=0;
   newMarket.goods[good]=migrated;
  }
  markets.picenum=newMarket;
 }
 for(const unit of s.armies||[]){
  if(picene.has(unit.siege?.localEntityId)&&unit.siege.region==='italiaN'&&unit.region==='italiaN'){
   unit.region='picenum';unit.siege.region='picenum';
  }
  const order=unit.expedition;
  if(!order||!['active','paused'].includes(order.status)||!picene.has(order.localObjectiveId)||order.destination!=='italiaN'||!Array.isArray(order.nodes))continue;
  order.nodes.push('picenum');order.destination='picenum';
 }
}
function migrateBattleIds(s){
 const reports=s.battles||[];let next=Math.max(s.nextBattle||1,...reports.map(b=>Number(String(b.id||'').split(':')[1])||0))+1;
 for(const report of [...reports].reverse())if(!report.id)report.id=`battle:${next++}`;
 for(const entry of s.chronicle?.entries||[]){if(!entry.battleId||String(entry.battleId).startsWith('battle:'))continue;const candidates=reports.filter(b=>b.year===entry.year&&b.month===entry.month&&b.region===entry.region&&b.attacker.id===String(entry.battleId).split(':').at(-1));const match=candidates.find(b=>{const loss=b.attacker.owner===s.player?b.lossA:b.lossD;return loss===entry.ownCasualties})||candidates[0];if(match)entry.battleId=match.id}
 for(const month of s.chronicle?.monthly||[])month.battles=month.entryIds.map(id=>s.chronicle.entries.find(e=>e.id===id&&e.kind==='battle')?.battleId).filter(Boolean);
 s.nextBattle=next;
}
// IMPERIUM save migration: adds empty focus/plan records and preset templates only.
function migrateImperium(s){s.world.nationalFocus||={};s.world.battlePlans||=[];s.world.nextBattlePlan||=1;for(const id of Object.keys(s.factions))if(id!=='rebels')seedTemplates(s,id);s.world.imperiumVersion=1}
export function upgradeSave(s){
 if(s.version===2&&s.world)delete s.world.treatyObservationVersion;
 const priorCatalog=snapshotFictionalCatalog();
 try{
 if(s.version===2){const old=s.relations||{},oldAllies=s.alliances||[];s.relations=Object.fromEntries(Object.entries(old).map(([id,value])=>[pair('caesar',id),value]));s.alliances=oldAllies.map(id=>['caesar',id]);s.version=3}
 if(s.version!==3)throw new Error('Unsupported save');
 front.validateFront(s);validateLiving(s);validateCourts(s);
 if(!validateRelief(s))throw new Error('Invalid municipal truce');
 // Older audience entries distinguished hidden absence from unanswered mail.
 for(const event of s.log||[])if(event.en==='Personal audience: no contact.'&&event.zh==='未能见到对方；对方可能不在、无法会面或局势有变。'){event.en='Personal audience: no reply.';event.zh='个人会面请求没有收到答复。'}
 if(!s.chronicleVisibilityVersion){for(const event of s.log||[])event.legacyUnverified=true;s.chronicleVisibilityVersion=1}
  migrateRegionalPowers(s);migrateEasternTheaters(s);migrateKhorasan(s);migratePicenumTheater(s);migrateHanFrontier(s);initializeTerritories(s);migrateVillageRecords(s);initializeLocalRulers(s);registerLocalCampaign(s);initializeBorderPolicies(s);initializeDynasties(s);ensureLocalCampaignRulerCharacter(s);reconcileLocalCampaignRuler(s);ensureLocalCampaignOfficers(s);reconcileLocalCampaignOfficers(s);seedOpeningCommanders(s);seedHanCommanders(s);seedHanCourt(s);seedHanFrontierPeople(s);initializeReligion(s);initializeMovements(s);initializeDiplomaticKnowledge(s);initializeControlKnowledge(s);initializeLocalDiscovery(s);initializeCoalitionCharters(s);initializeCommercialLeagues(s);initializeCulturalLeagues(s);initializeCulturalLeaguePolitics(s);initializeCommercialLeaguePolitics(s);initializeCoalitionAdmissions(s);initializeCoalitionMotions(s);initializeCoalitionAssistance(s);initializeChronicle(s);initializeAgreements(s);initializeTreatyObservations(s);initializeMarkets(s);initializeInventions(s);initializeCivilization(s);migrateImperium(s);migrateBattleIds(s);upgradeMissionIdentities(s);upgradeHanWorld(s);initializeMail(s);initializeWheels(s);syncBorderPolicyLetters(s);syncAgentReleaseLetters(s);syncPeaceLetters(s);syncRestitutionLetters(s);syncOfficialInquiryLetters(s);syncStrategicOfferLetters(s);syncCoalitionLetters(s);syncCommercialLeagueLetters(s);syncCommercialLeagueAdmissionLetters(s);syncCommercialLeagueMotionLetters(s);syncCulturalLeagueLetters(s);syncCoalitionDefenseLetters(s);syncCoalitionAdmissionLetters(s);syncCoalitionMotionLetters(s);syncCoalitionAidLetters(s);if(s.world?.cursus)initializeCursus(s);
  reconcileRetiredCampTitles(s);
  recoverShipmentSequence(s.markets,'shipment:');
  initializeAiSocialGatherings(s);
  if(!validLocalProtection(s))throw new Error('Invalid local protection terms');
  if(!validLocalCounteroffers(s))throw new Error('Invalid local counteroffer');
  if(!validCouncilVisits(s))throw new Error('Invalid local council visit');
  if(!validNeighborIntroductions(s))throw new Error('Invalid neighbor introduction');
  if(!validMunicipalAccords(s))throw new Error('Invalid municipal accord');
  if(!validRestitutionConferences(s))throw new Error('Invalid territorial conference');
  if(!validPublicWorksTeams(s))throw new Error('Invalid public works team');
  for(const a of s.armies){
    if(!validLandSupplyCargo(s,a))throw new Error('Invalid land supply cargo');
    if(!validDistantCampaign(s,a))throw new Error('Invalid distant campaign');
    if(!validCampPurchase(s,a))throw new Error('Invalid camp purchase');
    if(!validLandSupplyPlan(a))throw new Error('Invalid land supply plan');
    if(!validSeaSupplyCargo(s,a))throw new Error('Invalid sea supply cargo');
    if(!validSeaSupplyPlan(a))throw new Error('Invalid sea supply plan');
    a.provisions??=Math.ceil(a.men/1000*MARCH_CONFIG.provisionCapacityPerThousand);a.fatigue??=0;a.journeyHistory||=[];if(a.move){a.move.elapsed??=0;a.move.pace||='normal';a.move.totalMonths??=a.move.remaining+a.move.elapsed;a.move.provisionCost??=Math.max(1,Math.ceil(a.men/1000*MARCH_CONFIG.provisionPerThousand*a.move.totalMonths));a.move.progress??=a.move.elapsed/Math.max(1,a.move.totalMonths)}
  }
  for(const id of Object.keys(s.factions))settleDisplacedFood(s,id);
  const upgraded=refreshReportConfidence(initializeGovernments(s));advanceLegend(upgraded);if(!upgraded.eurasia||upgraded.paths)initPaths(upgraded);return upgraded;
 }catch(error){restoreFictionalCatalog(priorCatalog);throw error}
}

// This assessment uses friendly positions and reported control only.
export function vacatedTheaterRisk(s,armyId){
 const a=army(s,armyId),source=a&&region(s,a.region);
 if(!a||!source||source.owner!==a.owner)return null;
 if(s.armies.some(other=>other.id!==a.id&&other.owner===a.owner&&other.region===source.id&&other.men>0&&!other.move))return null;
 const hostileNearby=adjacent(source.id).some(link=>{const report=reportedControl(s,a.owner,link.to);return report?.owner&&isWar(s,a.owner,report.owner)});
 return {region:source.id,name:[...source.name],hostileNearby};
}

export function previewMarch(s,armyId,destination,{unauthorized=false,pace='normal'}={}){
  const a=army(s,armyId); const target=region(s,destination);
  if(!a||!target||a.men<=0||a.move||a.siege)return {ok:false,reason:'unavailable'};
  if(a.reorg)return {ok:false,reason:'reorganizing'};
  const link=adjacent(a.region).find(e=>e.to===destination);
  if(!link)return {ok:false,reason:'adjacent'};
  if(!charterExitAllowed(s,a.owner,a.region,destination))return {ok:false,reason:'peace'};
  const report=reportedControl(s,a.owner,destination),reportedOwner=report?.owner;
  const access=militaryAccessStatus(s,a.owner,destination,reportedOwner??null);
  if(!access.allowed&&!unauthorized)return {ok:false,reason:'peace'};
  if(unauthorized&&(access.allowed||!reportedOwner))return {ok:false,reason:'target'};
  const faction=s.factions[a.owner];
  const {seaCost,frontierCost:tariff,doctrine}=marchBudget(s,a.owner);
  if(link.sea&&faction.treasury<seaCost)return {ok:false,reason:'transport'};
  const frontierCost=link.frontier?tariff:{food:0,treasury:0};
  if(link.frontier&&faction.food<frontierCost.food)return {ok:false,reason:'supply'};
  if(frontierCost.treasury>0&&faction.treasury<frontierCost.treasury)return {ok:false,reason:'transport'};
  const routeWorks=buildingModifiers(region(s,a.region)).march||0;
  const supplyDelay=departureDelay(s,a);
   const estimate=estimateMarchEdge(s,a,a.region,destination,{pace,delay:supplyDelay,roadBonus:routeWorks,doctrine,formation:formationMarchDelta(s,a,link,target.terrain)});
   if(estimate?.blocked)return {ok:false,reason:estimate.blocked};
   if(!estimate)return {ok:false,reason:'adjacent'};
   const months=estimate.months;
   return {ok:true,months,...(estimate.winterWait?{winterWait:estimate.winterWait}:{}),km:estimate.km,provisionCost:estimate.food,risk:estimate.risk,season:estimate.season.warning,road:estimate.road,pass:estimate.pass,supplyDelay,seaCost,frontierCost,sea:!!link.sea,frontier:!!link.frontier,terrain:estimate.terrain,hostile:!!reportedOwner&&isWar(s,a.owner,reportedOwner),unauthorized:!access.allowed,reportedOwner:reportedOwner||null,controlReport:report,food:faction.food,supply:report?.own?target.supply:null,vacatedTheater:vacatedTheaterRisk(s,armyId)};
}

export function previewRoute(s,armyId,waypoints,{priority='balanced',pace='normal'}={}){
 const a=army(s,armyId),start=a?.move?.to||a?.region,stops=Array.isArray(waypoints)?waypoints:[waypoints];
 if(!a||a.men<=0||a.siege||a.reorg||!stops.length||stops.length>12||!['normal','forced','cautious'].includes(pace))return {ok:false,reason:'unavailable'};
 let at=start,elapsed=a.move?.remaining||0;
 const segments=[],{seaCost,frontierCost:tariff,doctrine}=marchBudget(s,a.owner);
 const reported=id=>reportedControl(s,a.owner,id)?.owner??null;
 const firstDelay=a.move?0:departureDelay(s,a,{forecast:true});
 for(const stop of stops){
  if(stop===at)continue;
  const path=findMarchPath(s,a,at,stop,{priority,pace,elapsed,
   canEnter:(id,edge)=>{
    const access=militaryAccessStatus(s,a.owner,id,reported(id));
    return charterExitAllowed(s,a.owner,edge.from,id)&&access.allowed&&(access.basis!=='outpost_charter'||id===stop)?true:'peace';
   },
   canArrive:(id,months)=>arrivalAccess(s,a.owner,id,reported(id),months,id===stop).allowed,
   estimateOptions:(from,edge)=>{
    const source=region(s,from);
    return {delay:!segments.length&&from===start?firstDelay:0,roadBonus:source.owner===a.owner?buildingModifiers(source).march||0:0,doctrine,formation:formationMarchDelta(s,a,edge,region(s,edge.to)?.terrain)};
   }
  });
  if(!path.ok)return {...path,invalidFrom:at,invalidTo:stop};
  segments.push(...path.segments);elapsed+=path.months;at=stop;
 }
 if(!segments.length)return {ok:false,reason:'no_route'};
 const crossings=segments.filter(e=>e.frontier).length;
 const cost=segments.filter(e=>e.sea).length*seaCost,frontierCost={treasury:crossings*tariff.treasury,food:crossings*tariff.food};
 if(cost+frontierCost.treasury>0&&s.factions[a.owner]?.treasury<cost+frontierCost.treasury)return {ok:false,reason:'transport'};
 if(frontierCost.food&&s.factions[a.owner]?.food<frontierCost.food)return {ok:false,reason:'supply'};
 return {ok:true,army:armyId,start,destination:at,segments,nodes:[start,...segments.map(e=>e.to)],km:segments.reduce((n,e)=>n+e.km,0),months:segments.reduce((n,e)=>n+e.months,0),provisionCost:segments.reduce((n,e)=>n+e.food,0),risk:Math.min(1,segments.reduce((n,e)=>n+e.risk,0)),seaCost:cost,frontierCost,priority,pace,waypoints:stops};
}

export function issueRouteOrder(s,armyId,waypoints,options={}){
 const plan=previewRoute(s,armyId,waypoints,options);if(!plan.ok)return plan;
 const a=army(s,armyId);if(a.move){a.move.pendingRoute={waypoints:plan.waypoints,priority:plan.priority,pace:plan.pace};return {ok:true,pending:true,plan}}
 const first=plan.segments[0],result=moveArmy(s,armyId,first.to,{pace:plan.pace});if(!result.ok)return result;
 a.move.route=plan.nodes;a.move.legIndex=0;a.move.priority=plan.priority;a.move.waypoints=plan.waypoints;a.order={kind:'route',target:plan.destination};return {ok:true,plan};
}

export function moveArmy(s,armyId,destination,{unauthorized=false,expedition=false,pace='normal'}={}){
   const estimate=previewMarch(s,armyId,destination,{unauthorized,pace});
  if(!estimate.ok)return estimate;
  const a=army(s,armyId),target=region(s,destination),link=adjacent(a.region).find(e=>e.to===destination);
  if(!expedition&&['active','paused'].includes(a.expedition?.status))cancelExpedition(s,armyId,a.owner);
  if(a.expedition?.advance)delete a.expedition.advance;
  if(link.sea)s.factions[a.owner].treasury-=estimate.seaCost;
  if(link.frontier){s.factions[a.owner].treasury-=estimate.frontierCost.treasury;s.factions[a.owner].food-=estimate.frontierCost.food}
  const months=estimate.months;
   a.provisions??=Math.ceil(a.men/1000*MARCH_CONFIG.provisionCapacityPerThousand);a.fatigue??=0;a.journeyHistory||=[];
   a.move={to:destination,...(estimate.winterWait?{winterWait:estimate.winterWait}:{}),remaining:months,totalMonths:months,elapsed:0,progress:0,sea:link.sea,frontier:link.frontier,pace,km:estimate.km,provisionCost:estimate.provisionCost,risk:estimate.risk,...(estimate.unauthorized?{intent:'unauthorized_entry'}:{})};
   a.journeyHistory.push({year:s.year,month:s.month,from:a.region,to:destination,kind:'departure',km:estimate.km,pace});a.journeyHistory=a.journeyHistory.slice(-80);
  a.order={kind:estimate.unauthorized?'unauthorized_entry':'move',target:destination};
  if(a.owner===s.player){log(s,`${a.name[0]} ${estimate.unauthorized?'was ordered to cross the border into':'marched toward'} ${target.name[0]} (${months} month${months>1?'s':''}).`,`${a.name[1]}${estimate.unauthorized?'接到非法越境命令，前往':'向'}${target.name[1]}${estimate.unauthorized?'':'行军'}（${months}个月）。`);if(estimate.vacatedTheater)log(s,`Warning: ${estimate.vacatedTheater.name[0]} may be retaken without a battle after its last field army leaves.`,`警告：最后一支野战军离开后，${estimate.vacatedTheater.name[1]}可能未经战斗就失守。`)}
  return {ok:true,warning:estimate.vacatedTheater};
}

// All player and AI field orders use the same state transition. Persistent
// stances are resolved during combat and monthly upkeep, including old saves
// whose armies have no order field.
export function reinforcementQuote(s,armyId,owner=s.player){
 const a=army(s,armyId),f=s.factions[owner],place=a&&region(s,a.region);
 if(!a||a.owner!==owner||a.men<=0||!f||!place||a.move||a.siege)return {ok:false,reason:'unavailable'};
 if(place.owner!==owner)return {ok:false,reason:'not_owned'};
 if(a.lastReinforcedAt===s.year*12+s.month)return {ok:false,reason:'monthly_limit'};
 if(a.men>=15000)return {ok:false,reason:'full_strength'};
 const men=Math.min(1000,15000-a.men),treasury=Math.ceil(men/1000*10),food=Math.ceil(men/1000*3),manpower=men;
 if(f.treasury<treasury)return {ok:false,reason:'treasury',men,treasury,food,manpower};
 if(f.food<food)return {ok:false,reason:'food',men,treasury,food,manpower};
 if(f.manpower<manpower)return {ok:false,reason:'manpower',men,treasury,food,manpower};
 return {ok:true,men,treasury,food,manpower};
}
export function issueMilitaryOrder(s,armyId,kind,targetId=null,owner=s.player,{expedition=false}={}){
  const a=army(s,armyId),f=s.factions[owner],place=a&&region(s,a.region);
  if(!a||a.owner!==owner||a.men<=0||!f||!place)return {ok:false,reason:'unavailable'};
  if(kind==='cancel'){
    if(!a.move&&!a.siege&&!a.order)return {ok:false,reason:'unavailable'};
    if(a.move?.elapsed>0){a.move.cancelAfterLeg=true;a.move.pendingRoute=null}
    else {if(a.siege?.localEntityId){const site=localEntity(s,a.siege.localEntityId);if(site?.siege?.armyId===a.id)site.siege=null}a.move=null;a.siege=null;a.order=null}
    if(!expedition&&['active','paused'].includes(a.expedition?.status))cancelExpedition(s,armyId,owner);
    if(owner===s.player)log(s,`${a.name[0]} cancelled its field order.`,`${a.name[1]}取消了野战命令。`);
    return {ok:true};
  }
  if(kind==='halt'||kind==='resume'){
    if(!a.move)return {ok:false,reason:'unavailable'};
    a.move.paused=kind==='halt';if(owner===s.player)log(s,`${a.name[0]} ${kind==='halt'?'halted':'resumed'} its march.`,`${a.name[1]}${kind==='halt'?'暂停':'恢复'}行军。`);return {ok:true};
  }
  if(['move','attack','unauthorized_entry','forced','cautious'].includes(kind)){
    if(a.move||a.siege)return {ok:false,reason:'unavailable'};
    const pace=kind==='forced'?'forced':kind==='cautious'?'cautious':'normal',plan=previewMarch(s,armyId,targetId,{unauthorized:kind==='unauthorized_entry',pace});
    if(!plan.ok)return plan;
    if(kind==='attack'&&!plan.hostile)return {ok:false,reason:'target'};
    if(kind==='unauthorized_entry'&&!plan.unauthorized)return {ok:false,reason:'target'};
    const result=moveArmy(s,armyId,targetId,{unauthorized:kind==='unauthorized_entry',expedition,pace});
    if(result.ok){a.move.intent=kind;a.order={kind,target:targetId}}
    return result;
  }
  if(kind==='retreat'){
    const link=adjacent(a.region).find(x=>x.to===targetId),dest=region(s,targetId);
    if(!link||!dest||dest.owner!==owner||a.move)return {ok:false,reason:'target'};
    const seaCost=Math.max(2,8+(activeModifiers(s,owner).seaCost||0));if(link.sea&&f.treasury<seaCost)return {ok:false,reason:'transport'};
    const estimate=estimateMarchEdge(s,a,a.region,targetId,{roadBonus:buildingModifiers(place).march||0,doctrine:activeModifiers(s,owner).march||0,formation:formationMarchDelta(s,a,link,dest.terrain)});if(!estimate||estimate.blocked)return {ok:false,reason:estimate?.blocked||'adjacent'};
    if(link.sea)f.treasury-=seaCost;
    if(!expedition&&['active','paused'].includes(a.expedition?.status))cancelExpedition(s,armyId,owner);
    a.siege=null;a.order={kind,target:targetId};a.move={to:targetId,...(estimate.winterWait?{winterWait:estimate.winterWait}:{}),remaining:estimate.months,totalMonths:estimate.months,elapsed:0,progress:0,sea:link.sea,intent:'retreat',pace:'normal',km:estimate.km,provisionCost:estimate.food,risk:estimate.risk};
    a.morale=Math.max(20,a.morale-3);
    if(owner===s.player)log(s,`${a.name[0]} withdrew toward ${dest.name[0]}.`,`${a.name[1]}向${dest.name[1]}撤退。`);
    return {ok:true};
  }
  if(a.move||a.siege)return {ok:false,reason:'unavailable'};
  if(['defend','hold','guard'].includes(kind)){
    if(kind==='guard'&&place.owner!==owner)return {ok:false,reason:'target'};
    if(!expedition&&['active','paused'].includes(a.expedition?.status))cancelExpedition(s,armyId,owner);
    a.order={kind,target:a.region};
    if(owner===s.player)log(s,`${a.name[0]} received a ${kind} order at ${place.name[0]}.`,`${a.name[1]}在${place.name[1]}接受了${{defend:'防御',hold:'坚守',guard:'守卫要地'}[kind]}命令。`);
    return {ok:true};
  }
  if(kind==='reinforce'){
    const quote=reinforcementQuote(s,armyId,owner);if(!quote.ok)return quote;
    f.treasury-=quote.treasury;f.food-=quote.food;f.manpower-=quote.manpower;if(s.front&&['senate','caesar'].includes(owner))a.experience=Math.round(100*a.experience*a.men/(a.men+quote.men))/100;a.men+=quote.men;a.lastReinforcedAt=s.year*12+s.month;
    if(owner===s.player)log(s,`${a.name[0]} received ${quote.men.toLocaleString()} reinforcements at ${place.name[0]} (cost ${quote.treasury} treasury, ${quote.food} food, ${quote.manpower} manpower).`,`${a.name[1]}在${place.name[1]}补充${quote.men}人（花费国库${quote.treasury}、粮食${quote.food}、兵源${quote.manpower}）。`);
    return {ok:true,quote};
  }
  if(kind==='rally'){
    if(f.treasury<5||f.food<2||a.morale>=90)return {ok:false,reason:'resources'};
    f.treasury-=5;f.food-=2;a.morale=Math.min(90,a.morale+10);
    if(owner===s.player)log(s,`${a.name[0]} rallied at ${place.name[0]}.`,`${a.name[1]}在${place.name[1]}重整士气。`);
    return {ok:true};
  }
  if(kind==='recruit')return recruit(s,a.region,owner)?{ok:true}:{ok:false,reason:'resources'};
  return {ok:false,reason:'unavailable'};
}

export function startExpedition(s,armyId,nodes,owner=s.player,{localObjectiveId=null,stagingStops=[],stagingAutoLoad=[],firstPace='normal'}={}){
  const unit=army(s,armyId),destination=Array.isArray(nodes)?nodes.at(-1):null;
  if(!unit||unit.owner!==owner||unit.men<=0||unit.move||unit.siege||unit.reorg||planControlled(s,armyId)||!Array.isArray(nodes)||nodes.length<2||nodes[0]!==unit.region)return {ok:false,reason:'unavailable'};
  const localObjective=localObjectiveId?localEntity(s,localObjectiveId):null;
  if(localObjectiveId&&(!localObjective||!['roman_town','provincial_town','city_state','tribe','microstate','strongman','village'].includes(localObjective.type)||localObjective.theater!==destination||localDiscoveryLevel(s,owner,localObjectiveId)<3))return {ok:false,reason:'invalid_objective'};
  const plan=planRoutes(s,armyId,destination);
  const chosen=plan.routes?.find(route=>route.nodes.length===nodes.length&&route.nodes.every((id,index)=>id===nodes[index]));
  if(!chosen||!['legal','treaty','supply_risk'].includes(chosen.status)||chosen.legs.some(leg=>!['legal','treaty'].includes(leg.status)))return {ok:false,reason:'route_unconfirmed'};
  const candidates=new Set(chosen.brief?.staging?.map(point=>point.theater)||[]),interior=new Set(nodes.slice(1,-1));
  if(!Array.isArray(stagingStops)||new Set(stagingStops).size!==stagingStops.length||stagingStops.some(id=>!interior.has(id)||!candidates.has(id)))return {ok:false,reason:'invalid_staging'};
  const stockedStops=new Set(chosen.brief?.staging?.filter(point=>point.depotId).map(point=>point.theater)||[]);
  if(!Array.isArray(stagingAutoLoad)||new Set(stagingAutoLoad).size!==stagingAutoLoad.length||stagingAutoLoad.some(id=>!stagingStops.includes(id)||!stockedStops.has(id)))return {ok:false,reason:'invalid_staging'};
  if(!['normal','forced'].includes(firstPace))return {ok:false,reason:'pace'};
  const next=nodes[1],march=previewMarch(s,armyId,next,{pace:firstPace});
  if(!march.ok||march.unauthorized||!march.reportedOwner)return {ok:false,reason:march.reason||'route_unconfirmed'};
  const order=issueMilitaryOrder(s,armyId,firstPace==='forced'?'forced':march.hostile?'attack':'move',next,owner);
  if(!order.ok)return order;
  unit.expedition={destination,nodes:[...nodes],nextIndex:1,status:'active',reason:null,started:{year:s.year,month:s.month},...(stagingStops.length?{stagingStops:nodes.filter(id=>stagingStops.includes(id))}:{}),...(stagingAutoLoad.length?{stagingAutoLoad:nodes.filter(id=>stagingAutoLoad.includes(id))}:{}),...(localObjectiveId?{localObjectiveId}:{})};
  return {ok:true,expedition:unit.expedition};
}

export function cancelExpedition(s,armyId,owner=s.player,reason='manual'){
  const unit=army(s,armyId),expedition=unit?.expedition;
  if(!unit||unit.owner!==owner||!expedition||!['active','paused'].includes(expedition.status)||!['manual','ai_replanned'].includes(reason))return {ok:false,reason:'unavailable'};
  delete expedition.advance;
  expedition.status='cancelled';expedition.reason=reason;expedition.finished={year:s.year,month:s.month};
  return {ok:true,expedition};
}

export function resumeExpedition(s,armyId,owner=s.player){
  const unit=army(s,armyId),expedition=unit?.expedition;
  if(!unit||unit.owner!==owner||expedition?.status!=='paused'||unit.move||unit.siege)return {ok:false,reason:'unavailable'};
  expedition.status='active';expedition.reason=null;
  advanceExpeditionOrders(s,[unit],{ignoreRecentBattle:true});
  return {ok:expedition.status==='active'||expedition.status==='completed',expedition};
}

function advanceExpeditionOrders(s,units=s.armies,{ignoreRecentBattle=false}={}){
  for(const unit of units){
    const order=unit.expedition;
    if(!order||!['active','paused'].includes(order.status)||unit.move||unit.men<=0||!s.armies.includes(unit)||!Array.isArray(order.nodes)||!Number.isInteger(order.nextIndex)||order.nextIndex<1||order.nextIndex>=order.nodes.length)continue;
    const stop=reason=>{order.status='paused';order.reason=reason};
    if(unit.siege){stop('siege');continue}
    if(planControlled(s,unit.id)){stop('battle_plan');continue}
    if(order.reason==='battle'||order.reason==='diverted'||order.reason==='staging')continue;
    const expected=order.nodes[order.nextIndex],previous=order.nodes[order.nextIndex-1];
    if(unit.region!==expected&&unit.region!==previous){stop('diverted');continue}
    if(!ignoreRecentBattle&&(s.battles||[]).some(battle=>battle.year===s.year&&battle.month===s.month&&battle.attacker?.id===unit.id&&battle.region===expected)){stop('battle');continue}
    if(unit.region===expected){
      if(expected===order.destination){order.status='completed';order.reason=null;order.finished={year:s.year,month:s.month};continue}
      order.nextIndex++;
      if(Array.isArray(order.stagingStops)&&order.stagingStops.includes(expected)){
        stop('staging');
        if(order.stagingAutoLoad?.includes(expected)){
          // The plan reserves no food. Only an owned, accessible depot's actual
          // stock may be loaded when the army arrives, and the stop still needs
          // a separate resume order.
          const depots=(s.regions.find(region=>region.id===expected)?.localEntities||[])
            .filter(entity=>entity.foothold?.owner===unit.owner).sort((a,b)=>a.id.localeCompare(b.id));
          for(const depot of depots){
            const quote=expeditionStagingLoadQuote(s,depot.id,unit.id,unit.owner);
            if(quote.ok)loadExpeditionAtFoothold(s,depot.id,unit.id,quote.max,unit.owner);
          }
        }
        continue;
      }
    }
    const next=order.nodes[order.nextIndex],report=reportedControl(s,unit.owner,next),access=militaryAccessStatus(s,unit.owner,next,report?.owner??null);
    if(!report?.owner||!access.allowed||access.basis==='unconfirmed'||!charterExitAllowed(s,unit.owner,unit.region,next)||access.basis==='outpost_charter'&&order.nextIndex<order.nodes.length-1){stop('permission');continue}
    // This AI attack relied on the actor's own land corridor. Do not
    // turn a change of control into an attack on a different court.
    if(order.homeRoadTarget){
      const target=reportedControl(s,unit.owner,order.destination)?.owner;
      if(target!==order.homeRoadTarget||!isWar(s,unit.owner,target)||
        next!==order.destination&&report.owner!==unit.owner){stop('permission');continue}
    }
    if(unit.expeditionSupply?.status==='cut_off'){stop('supply');continue}
    const march=previewMarch(s,unit.id,next);
    if(!march.ok||march.unauthorized){stop(march.reason||'permission');continue}
    if(order.homeRoadTarget){
      const here=region(s,unit.region),cap=Math.ceil(unit.men/1000*MARCH_CONFIG.provisionCapacityPerThousand);
      const carried=unit.provisions??cap;
      const food=Math.max(0,Math.floor(s.factions[unit.owner].food)-march.frontierCost.food);
      const loading=Math.max(0,Math.min(cap-carried,food,Math.max(1,here?.supply||1)));
      if(here?.owner!==unit.owner||projectMarchRations(unit.men,carried+loading,unit.fieldRations??0,
          march.provisionCost,march.months).shortfall){stop('supply');continue}
    }
    // Earlier shortages can invalidate a treaty that covered the original forecast.
    // Recheck the latest reported controller before committing stores to this leg.
    if(!march.hostile&&!arrivalAccess(s,unit.owner,next,report.owner,march.months,order.nextIndex===order.nodes.length-1).allowed){stop('permission');continue}
    const result=issueMilitaryOrder(s,unit.id,march.hostile?'attack':'move',next,unit.owner,{expedition:true});
    if(!result.ok){stop(result.reason||'unavailable');continue}
    order.status='active';order.reason=null;
  }
}

export function recruitEquipmentStock(s,regionId,owner=s.player){
 if((owner!=='caesar'&&owner!=='senate')||region(s,regionId)?.owner!==owner)return null;
 return initializeMarkets(s).regions[regionId]?.goods?.weapons?.stock??0;
}

export function levyForecast(s,regionId,owner=s.player){
 const r=region(s,regionId),f=s.factions[owner];
 if(!f||r?.owner!==owner)return {reason:'control'};
 if(f.treasury<24)return {reason:'gold'};
 if(f.food<6)return {reason:'food'};
 if(f.manpower<3000)return {reason:'manpower'};
 if(!(s.markets?.regions?.[regionId]?.goods?.weapons?.stock>=1))return {reason:'weapons'};
 // A forecast may initialize nested government or market records.
 // Run both operations on a detached state, including the RNG and logs.
 const model=structuredClone(s);
 if(!recruit(model,regionId,owner))return {reason:'control'};
 if(imperiumOn(model)&&front.civil(model,'caesar','senate'))front.ledger(model);
 const after=model.factions[owner];
 const delta=forecastEconomy(model,owner);
 return {gold:after.treasury+delta.treasury,food:after.food+delta.food};
}

export function recruit(s,regionId,owner=s.player){
  const provisions=6;
  const r=region(s,regionId),f=s.factions[owner];
  if(!r||r.owner!==owner||f.treasury<24||f.manpower<3000||f.food<provisions)return false;
  const roman=owner==='caesar'||owner==='senate';
  if(roman&&recruitEquipmentStock(s,regionId,owner)<1)return false;
  f.treasury-=24;f.manpower-=3000;f.food-=provisions;
  if(roman){const weapons=s.markets.regions[regionId].goods.weapons;weapons.stock--;weapons.usedForRecruitment=(weapons.usedForRecruitment||0)+1}
  const id=`levy${s.nextArmy++}`;
  // The six food paid at muster travels with the levy. Leaving this
  // undefined would grant a full pack on first movement or save upgrade.
  const army={id,provisions,name:roman?['Newly raised legion','新编军团']:['Newly raised forces','新征召军队'],owner,region:regionId,men:3000,morale:58+(buildingModifiers(r).recruit||0)*4,skill:1,experience:0,commander:['Unnamed officer','未具名军官'],move:null,siege:null};
  if(roman){army.equipmentMaterials={weapons:1};army.musterRegion=regionId}
  // A delivered horse batch can equip one hundred mounted scouts in a new
  // Han force. Infantry recruitment remains available without horse stock.
  const horses=owner==='han'?s.markets?.regions?.[regionId]?.goods?.horses:null;
  if(horses?.stock>=1){horses.stock--;horses.usedForRecruitment=(horses.usedForRecruitment||0)+1;army.mounted=100}
  assignFictionalFieldCommander(s,army);s.armies.push(army);
  r.loyalty=Math.max(0,r.loyalty-3);
  if(owner===s.player)log(s,`New forces were raised in ${r.name[0]}.${roman?' One local weapons batch equipped the levy.':''}${army.mounted?' A horse batch equipped 100 mounted scouts.':''}`,`在${r.name[1]}征召了新军队。${roman?'已消耗本地一批兵器。':''}${army.mounted?'一批马匹装备了100名骑乘侦察兵。':''}`);
  return true;
}

// A physical ration batch feeds 6,000 soldiers for one month. The stock is
// removed from the local market when loaded and remains with the saved army.
export function provisionRomanArmy(s,owner,armyId,quantity=1){
 const unit=s.armies.find(a=>a.id===armyId),site=region(s,unit?.region);
 if(s.defeat||!unit||unit.owner!==owner||unit.men<=0||unit.move||site?.owner!==owner||!Number.isSafeInteger(quantity)||quantity<1||quantity>20)return {ok:false,reason:'invalid'};
 const item=initializeMarkets(s).regions[unit.region]?.goods?.provisions;
 if(!item||item.stock<quantity)return {ok:false,reason:'provisions'};
 if((unit.fieldRations||0)+quantity*RATION_SOLDIER_MONTHS>unit.men*6+RATION_SOLDIER_MONTHS)return {ok:false,reason:'capacity'};
 item.stock-=quantity;item.usedForMilitary=(item.usedForMilitary||0)+quantity;
 unit.fieldRations=(unit.fieldRations||0)+quantity*RATION_SOLDIER_MONTHS;
 return {ok:true,quantity,fieldRations:unit.fieldRations};
}

// A field purchase is settled at the camp, never from a remote stock
// preview. One measured batch per army per month, at a public fixed bid.
const CAMP_RATION_PRICE=6;
// Food already delivered to the army may be stowed for the march at
// one unit per pack unit. Unarrived cargo and field rations are separate.
export function convoyPackQuote(s,owner,id,mode){
 const unit=army(s,id);
 if(!['land','sea'].includes(mode)||!unit||unit.owner!==owner||!s.factions[owner]||
    !Number.isSafeInteger(unit.men)||unit.men<=0||unit.move||unit.reorg||unit.siege||
    s.dlc||s.defeat||s.finalized)return {ok:false,reason:'unavailable'};
 const cargo=unit[mode+'SupplyCargo'];
 const capacity=Math.ceil(unit.men/1000*MARCH_CONFIG.provisionCapacityPerThousand);
 if(!cargo||!Number.isSafeInteger(unit.provisions)||unit.provisions<0||
    !(mode==='land'?validLandSupplyCargo:validSeaSupplyCargo)(s,unit))return {ok:false,reason:'cargo'};
 const max=Math.max(0,Math.min(cargo.stockFood,capacity-unit.provisions));
 return {ok:max>0,capacity,max,stock:cargo.stockFood};
}

export function packConvoyFood(s,owner,id,mode,amount){
 const q=convoyPackQuote(s,owner,id,mode);
 if(!q.ok)return q;
 if(!Number.isSafeInteger(amount)||amount<1||amount>q.max)return {ok:false,reason:'amount'};
 const unit=army(s,id),cargo=unit[mode+'SupplyCargo'];
 cargo.stockFood-=amount;
 unit.provisions+=amount;
 return {ok:true,loaded:amount,stock:cargo.stockFood,provisions:unit.provisions};
}

export function campRationQuote(s,owner,armyId){
 const a=s.armies.find(u=>u.id===armyId&&u.owner===owner);
 if(!a||s.dlc||s.defeat||s.finalized||!s.factions[owner]||!(a.men>0)||a.move||a.siege||a.reorg)
  return {ok:false,reason:'unavailable'};
 const host=reportedControl(s,owner,a.region)?.owner;
 if(!host||host===owner)return {ok:false,reason:'host'};
 if(a.campPurchaseMonth===s.year*12+s.month)return {ok:false,reason:'monthly_limit'};
 if(!Number.isSafeInteger(a.fieldRations??0)||(a.fieldRations??0)<0||(a.fieldRations||0)>a.men*6)return {ok:false,reason:'capacity'};
 if(!['treaty','limited_treaty','suzerainty'].includes(militaryAccessStatus(s,owner,a.region,host).basis)||
    !nonMilitaryAccessStatus(s,owner,a.region,host,'commercial').allowed)return {ok:false,reason:'access'};
 if(!(s.factions[owner].treasury>=CAMP_RATION_PRICE))return {ok:false,reason:'treasury'};
 return {ok:true,host,region:a.region,treasury:CAMP_RATION_PRICE};
}

export function buyCampRations(s,owner,armyId){
 const q=campRationQuote(s,owner,armyId);
 if(!q.ok)return q;
 const a=army(s,armyId),site=region(s,q.region),vendor=s.factions[q.host];
 const goods=s.markets?.regions?.[q.region]?.goods?.provisions;
 // Match the trade planner's protected surplus. Neither a turnover
 // nor a depleted market should identify the host or reveal a stock level.
 if(!vendor||site?.owner!==q.host||!Number.isSafeInteger(goods?.stock)||
    !(goods.stock>Math.max(4,goods.production*2)))return {ok:false,reason:'declined'};
 goods.stock--;
 goods.usedForMilitary=(goods.usedForMilitary||0)+1;
 s.factions[owner].treasury-=q.treasury;
 vendor.treasury+=q.treasury;
 a.fieldRations=(a.fieldRations||0)+RATION_SOLDIER_MONTHS;
 a.campPurchaseMonth=s.year*12+s.month;
 return {ok:true,treasury:q.treasury,fieldRations:a.fieldRations};
}

export function setTax(s,owner,level){
  if(!['low','normal','high'].includes(level)||!s.factions[owner])return false;
  s.factions[owner].tax=level;
  if(owner===s.player)log(s,`${FACTIONS[owner].short[0]} set ${level} taxation.`,`${FACTIONS[owner].short[1]}实行${{low:'低',normal:'标准',high:'高'}[level]}税率。`);
  return true;
}

export function canFormAlliance(s,actor,target,{priorConsent=false,recipientReview=false}={}){
 const viewer=recipientReview?target:actor,other=recipientReview?actor:target;
 const actorSubject=!recipientReview&&subjectRelation(s,actor)?.terms.subject;
 if(['limited','supervised'].includes(actorSubject?.diplomaticAutonomy)&&actorSubject.suzerain!==target)return false;
 if(actor===target||!s.factions[actor]||!s.factions[target]||actor==='rebels'||target==='rebels'||(!recipientReview&&!hasDiplomaticSeat(s,actor))||!hasDiplomaticSeat(s,target)||isWar(s,actor,target)||isAllied(s,actor,target)||neutralityConflicts(s,target,actor,'full_alliance')||!recipientReview&&neutralityConflicts(s,actor,target,'full_alliance'))return false;
 if(!priorConsent&&relation(s,actor,target)+personalDiplomaticCredit(s,viewer,other)<30)return false;
 if(recipientReview){
  // A recipient knows its own obligations and dated foreign reports, not
  // a remote court's live wars, alliances or surviving personal contacts.
  const reports=reportedDiplomacy(s,target).filter(r=>r.status==='active'&&isDeliveredReport(s,r));
  const knownActorWar=reports.some(r=>r.kind==='war'&&r.parties.includes(actor)&&isAllied(s,target,r.parties.find(p=>p!==actor)));
  const ownWarWithKnownActorAlly=s.wars.some(w=>w.includes(target)&&reports.some(r=>r.kind==='alliance'&&r.parties.includes(actor)&&r.parties.includes(w.find(p=>p!==target))));
  return !knownActorWar&&!ownWarWithKnownActorAlly;
 }
 return !s.wars.some(w=>(w.includes(actor)&&isAllied(s,target,w.find(x=>x!==actor)))||(w.includes(target)&&isAllied(s,actor,w.find(x=>x!==target))));
}
export function diplomacy(s, actor, target, action, options={}){
  if(action==='break'){
   const known=knownTreatyDocuments(s,actor,'alliance').find(t=>t.parties.includes(target));if(!known)return false;
   const prior=s.alliances.find(p=>p.includes(actor)&&p.includes(target)&&(!known.reference||p[2]?.reference===known.reference)),terms=known.terms||fullAllianceTerms(s,{legacy:true}),ended={year:s.year,month:s.month,actor};
   if(prior){(s.world.allianceHistory||=[]).push({parties:prior.slice(0,2),terms:structuredClone(terms),ended,outcome:'breached'});s.alliances=s.alliances.filter(p=>p!==prior)}
   s.diplomaticCredibility||={};s.diplomaticCredibility[actor]=Math.max(0,(s.diplomaticCredibility[actor]??100)-(terms.breachPenalty??20));
   announceTreatyChange(s,{...known,status:'ended',ended},actor,{relationPenalty:20});
   if(actor===s.player)log(s,'Our court renounced its recorded alliance; notification is being posted.','本方放弃了记录中的同盟，已安排寄出通知。',{other:target});return true;
  }
  if(actor===target || !s.factions[actor] || !s.factions[target] || target==='rebels'||actor==='rebels' || !hasDiplomaticSeat(s,actor) || !hasDiplomaticSeat(s,target))return false;
  const key=pair(actor,target);
  if(action==='improve' && !isWar(s,actor,target) && s.factions[actor].treasury>=10){s.factions[actor].treasury-=10;const city=diplomaticCitySite(s,actor);if(city)city.treasury=s.factions[actor].treasury;const before=s.relations[key]??0;s.relations[key]=Math.min(100,before+15);front.reconcile(s,actor,target,before,s.relations[key],log);if(actor===s.player||target===s.player)log(s,`${FACTIONS[actor].short[0]} improved relations with ${FACTIONS[target].short[0]}.`,`${FACTIONS[actor].short[1]}改善了与${FACTIONS[target].short[1]}的关系。`,{other:actor===s.player?target:actor});return true}
  if(action==='alliance' && canFormAlliance(s,actor,target,{priorConsent:!!options.priorConsent})){const pact=[actor,target,fullAllianceTerms(s)];s.alliances.push(pact);rememberTreatyCopy(s,treatyDocument(pact,'alliance'));rememberPoliticalEvent(s,target,actor,'negotiated_agreement',2);if(actor===s.player||target===s.player)log(s,`${FACTIONS[actor].short[0]} allied with ${FACTIONS[target].short[0]}.`,`${FACTIONS[actor].short[1]}与${FACTIONS[target].short[1]}结盟。`,{other:actor===s.player?target:actor});return true}
  if(action==='war'&&s.simPeace&&s.paths)return false;
  if(action==='war' && !isWar(s,actor,target)){
    if(justSettled(s,actor,target))return false;
    if(['limited','supervised'].includes(subjectRelation(s,actor)?.terms.subject.diplomaticAutonomy)&&subjectRelation(s,actor).terms.subject.suzerain!==target)return false;
    if(isAllied(s,actor,target)||activeAgreement(s,actor,target,'non_aggression')||neutralityBlocksWar(s,actor,target))return false;
    const warsBefore=s.wars.map(w=>w.slice());
    const playerWarsBefore=new Set(s.wars.filter(w=>w.includes(s.player)).map(w=>w.find(id=>id!==s.player)));
    s.wars.push([actor,target]);observeOwnBilateralWar(s,actor,target);
    for(const ally of Object.keys(s.factions).filter(id=>!['rebels',actor,target].includes(id))){
      const own=knownTreatyDocuments(s,ally);
      const defense=own.some(t=>t.parties?.includes(target)&&(t.kind==='alliance'||t.kind==='agreement'&&(t.type==='defensive'||t.type==='guarantee'&&(t.terms?.recipient||t.parties[1])===target||SUBJECT_TYPES.includes(t.type)&&t.terms?.subject?.subject===target)));
      const offense=own.some(t=>t.parties?.includes(actor)&&(t.kind==='alliance'||t.kind==='agreement'&&t.type==='offensive'));
      const opponent=defense?actor:offense?target:null;
      if(opponent&&!justSettled(s,ally,opponent)&&!isWar(s,ally,opponent)&&!isAllied(s,ally,opponent)&&!activeAgreement(s,ally,opponent,'non_aggression')&&!neutralityBlocksWar(s,ally,opponent)){s.wars.push([ally,opponent]);observeOwnBilateralWar(s,ally,opponent)}
    }
    queueCoalitionDefenseCalls(s,target,actor);
    queueCoalitionOffenseCalls(s,actor,target);
    s.relations[key]=-60;
    s.world.warGenerations||={};
    for(const w of s.wars)if(!warsBefore.some(old=>old.includes(w[0])&&old.includes(w[1]))){const id=pair(w[0],w[1]);s.world.warGenerations[id]=(s.world.warGenerations[id]||0)+1}
    const grievances=s.paths?.nations[actor]?.grievances;
    if(grievances?.[target]>s.year*12+s.month)delete grievances[target];
    else s.factions[actor].legitimacy=Math.max(0,s.factions[actor].legitimacy-5);
    if(actor===s.player||target===s.player)log(s,`${FACTIONS[actor].short[0]} declared war on ${FACTIONS[target].short[0]}.`,`${FACTIONS[actor].short[1]}向${FACTIONS[target].short[1]}宣战。`,{other:actor===s.player?target:actor});
    for(const enemy of s.wars.filter(w=>w.includes(s.player)).map(w=>w.find(id=>id!==s.player)).filter(id=>!playerWarsBefore.has(id))){
      if((actor===s.player&&enemy===target)||(target===s.player&&enemy===actor))continue;
      log(s,`Treaty obligations have brought your faction into war with ${FACTIONS[enemy].short[0]}.`,`条约义务使本方与${FACTIONS[enemy].short[1]}进入战争。`,{other:enemy});
    }
    advanceMunicipalAccords(s,sendLetter,{reconcileOnly:true});
    warLetters(s,warsBefore);
    return true;
  }
  if(action==='peace' && isWar(s,actor,target)){
    if(options.titleAsset&&!titleAssetQuote(s,actor,target,options.titleAsset).ok)return false;
    // The responding government knows its own forces, but judges the sender by its reports.
    if(!options.acceptedByPlayer&&!options.acceptedTerms && estimatedStrength(s,target,actor)<strength(s,target)*Math.max(.35,.6-(activeModifiers(s,actor).pressure||0)/100) && s.factions[target].stability>35)return false;
    if(options.titleAsset&&!settleTitleByTreaty(s,actor,target,options.titleAsset).ok)return false;
    if(s.front&&front.civil(s,actor,target))delete s.front.parley;
    s.wars=s.wars.filter(w=>!(w.includes(actor)&&w.includes(target)));
    notePeace(s,actor,target);
    reconcileRelief(s,sendLetter);
    // Give a negotiated armistice time for travel and trade. Only voluntary
    // AI expansion consults this memory; it is not a constraint on players.
    for(const [party,other] of [[actor,target],[target,actor]]){
     const n=s.paths?.nations[party];
     if(n)(n.recentPeace??={})[other]=s.year*12+s.month+36;
    }
    recordCoalitionSeparatePeace(s,actor,target);
    recordCoalitionSeparatePeace(s,target,actor);
    reconcilePeacePersonnel(s);
    s.relations[key]=-20;
    for(const a of s.armies.filter(a=>a.owner===actor||a.owner===target)){
      const other=a.owner===actor?target:actor;
      if(a.move && reportedControl(s,a.owner,a.move.to)?.owner===other)a.move=null;
      if(a.siege){
        const defender=a.siege.localEntityId?localEntity(s,a.siege.localEntityId)?.controller:region(s,a.siege.region)?.owner;
        if(defender===other)liftSiege(s,a);
      }
    }
    if(actor===s.player||target===s.player)log(s,options.acceptedTerms?'Peace was concluded on the delivered terms.':`${FACTIONS[actor].short[0]} and ${FACTIONS[target].short[0]} made peace; current control remains.`,options.acceptedTerms?'双方按送达的条款议和。':`${FACTIONS[actor].short[1]}与${FACTIONS[target].short[1]}议和，维持现有控制。`,{other:actor===s.player?target:actor});
    return true;
  }
  return false;
}

// AI-to-AI coordination is a letter, not an order. The sender knows its own
// war and contacts; the recipient later evaluates the request using its own
// resources and intelligence. The human cannot be committed by an AI offer.
export function sendStrategicOffer(s,actor,recipient,target,{autoplayPlayer=false,kind='join_war'}={}){
 if(!s.factions[actor]||!s.factions[recipient]||!s.factions[target]||new Set([actor,recipient,target]).size!==3||[actor,recipient,target].includes('rebels')||!isWar(s,actor,target))return {ok:false,reason:'unavailable'};
 if(!['join_war','request_aid'].includes(kind))return {ok:false,reason:'unavailable'};
 if(!autoplayPlayer&&actor===s.player&&kind!=='request_aid')return {ok:false,reason:'player_decision'};
 const owned=s.regions.filter(r=>r.owner===actor),frontier=owned.some(r=>adjacent(r.id).some(e=>reportedControl(s,actor,e.to)?.owner===recipient)),docs=reportedDiplomacy(s,actor),contact=docs.some(x=>x.status==='active'&&x.parties.includes(actor)&&x.parties.includes(recipient));
 if(!frontier&&!contact)return {ok:false,reason:'contact'};
 if(s.factions[actor].treasury<5)return {ok:false,reason:'treasury'};
 const date=s.year*12+s.month,offers=s.world.strategicOffers||=[];
 if(offers.some(o=>o.actor===actor&&o.recipient===recipient&&o.target===target&&(o.kind||'join_war')===kind&&date-(o.year*12+o.month)<18)||offers.filter(o=>o.actor===actor&&o.status==='pending').length>=3)return {ok:false,reason:'pending'};
 s.factions[actor].treasury-=5;const id=s.world.nextStrategicOffer||1;s.world.nextStrategicOffer=id+1;
 const senderSnapshot=strategicLetterSenderSnapshot(s,actor);
 offers.unshift({id,actor,recipient,target,kind,year:s.year,month:s.month,status:'pending',phase:'outbound',remaining:2,...(senderSnapshot?{senderSnapshot}:{})});if(offers.length>100)offers.length=100;
 return {ok:true,id};
}

export function advanceStrategicOffers(s,{autoplayPlayer=false}={}){
 for(const offer of s.world.strategicOffers||[]){
  if(offer.status==='awaiting_decision'){
   if(autoplayPlayer){offer.status='pending';offer.phase='outbound';offer.remaining=1}
   else {if(--offer.remaining<=0){offer.status='pending';offer.phase='return';offer.remaining=2;offer.sealed={decision:'no_reply',year:s.year,month:s.month}}continue}
  }
  if(offer.status!=='pending'||--offer.remaining>0)continue;
  const date=s.year*12+s.month;
  // A sender cannot know its outbound letter was lost until an answer fails
  // to arrive. Keep that failure sealed for the expected return journey.
  if(offer.phase==='timeout'){offer.status='no_reply';offer.phase='lost';continue}
  if(offer.phase==='outbound'){
   if(strategicRoll(s,offer.actor,offer.id+30)<.1||!s.factions[offer.recipient]||!s.factions[offer.target]){if(offer.actor===s.player&&!autoplayPlayer){offer.phase='timeout';offer.remaining=2}else{offer.status='no_reply';offer.phase='lost'}continue}
   if(!autoplayPlayer&&offer.recipient===s.player){offer.status='awaiting_decision';offer.phase='at_court';offer.remaining=6;syncStrategicOfferLetters(s);continue}
   const recipient=s.factions[offer.recipient],view=assessOpportunities(s,offer.recipient,estimatedStrength).find(x=>x.target===offer.target),trust=relation(s,offer.recipient,offer.actor),ownWars=s.wars.filter(w=>w.includes(offer.recipient)).length;
   if(offer.kind==='request_aid'){
    const commonEnemy=isWar(s,offer.recipient,offer.target),memory=politicalMemoryAdjustment(s,offer.recipient,offer.actor),eligible=!isWar(s,offer.recipient,offer.actor)&&!neutralityBlocksAid(s,offer.recipient,offer.actor)&&recipient.treasury>=24&&recipient.food>=20&&(trust+memory>=0||commonEnemy);
    const probability=Math.max(.1,Math.min(.8,.22+(commonEnemy ? .28 : 0)+trust*.003+memory*.005));
    const accepted=eligible&&strategicRoll(s,offer.recipient,offer.id+60)<probability;
    if(accepted){recipient.treasury-=12;recipient.food-=8}
    offer.sealed={decision:accepted?'accepted':'refused',year:s.year,month:s.month,...(accepted?{aid:{treasury:12,food:8}}:{})};offer.phase='return';offer.remaining=2;continue;
   }
   // The sender may have made peace since writing; the recipient has only the
   // letter and its own dated reports, so do not inspect that hidden change.
   const eligible=!!view?.border&&view.readiness&&!view.allied&&!view.treaty&&!isWar(s,offer.recipient,offer.target)&&ownWars<2&&trust>=10;
   const probability=Math.max(.15,Math.min(.75,.25+(view?.score||0)*.015+trust*.002));
   const accepted=eligible&&strategicRoll(s,offer.recipient,offer.id+60)<probability&&diplomacy(s,offer.recipient,offer.target,'war');
   offer.sealed={decision:accepted?'accepted':'refused',year:s.year,month:s.month};offer.phase='return';offer.remaining=2;continue;
  }
  if(offer.phase==='return'){
   if(strategicRoll(s,offer.actor,offer.id+90)<.1){offer.status='no_reply';offer.phase='lost';const reply=s.mail?.messages?.find(m=>m.id===offer.replyMailId);if(reply)reply.delivery='lost';delete offer.sealed;continue}
   offer.status=offer.sealed?.decision||'no_reply';offer.answeredYear=offer.sealed?.year;offer.answeredMonth=offer.sealed?.month;offer.deliveredYear=s.year;offer.deliveredMonth=s.month;
   if(offer.kind==='request_aid'&&offer.status==='accepted'&&offer.sealed?.aid&&s.factions[offer.actor]){s.factions[offer.actor].treasury+=offer.sealed.aid.treasury;s.factions[offer.actor].food+=offer.sealed.aid.food;offer.deliveredAid={...offer.sealed.aid}}
   delete offer.sealed;offer.phase='delivered';
   if(offer.actor===s.player&&offer.kind==='request_aid')syncStrategicOfferLetters(s);
   const reply=s.mail?.messages?.find(m=>m.id===offer.replyMailId);if(reply)reply.delivery='received';
   if(offer.status==='accepted'||offer.status==='refused')rememberPoliticalEvent(s,offer.actor,offer.recipient,offer.status==='accepted'?'cooperation_accepted':'cooperation_refused',offer.status==='accepted'?2:-2);
  }
 }
}

// Acceptance is the player's own declaration, not an instruction from an AI.
// The sender learns the decision only if the reply survives its return trip.
export function answerStrategicOffer(s,id,decision){
 const offer=(s.world.strategicOffers||[]).find(o=>o.id===id&&o.recipient===s.player&&o.status==='awaiting_decision'&&o.phase==='at_court');
 if(!offer||!(offer.kind==='request_aid'?['send_war_aid','refuse','ignore']:['join_war','refuse','ignore']).includes(decision))return {ok:false,reason:'unavailable'};
 if(decision==='join_war'&&!isWar(s,s.player,offer.target)&&neutralityBlocksWar(s,s.player,offer.target))return {ok:false,reason:'neutrality'};
 if(decision==='join_war'&&!isWar(s,s.player,offer.target)&&!diplomacy(s,s.player,offer.target,'war'))return {ok:false,reason:'conditions'};
 if(decision==='send_war_aid'&&neutralityBlocksAid(s,s.player,offer.actor))return {ok:false,reason:'neutrality'};
 if(decision==='send_war_aid'&&(isWar(s,s.player,offer.actor)||s.factions[s.player].treasury<12||s.factions[s.player].food<8))return {ok:false,reason:'conditions'};
 if(decision==='ignore'){offer.status='pending';offer.phase='return';offer.remaining=2;offer.sealed={decision:'no_reply',year:s.year,month:s.month};return {ok:true}}
 if(decision==='send_war_aid'){s.factions[s.player].treasury-=12;s.factions[s.player].food-=8}
 offer.status='pending';offer.phase='return';offer.remaining=2;offer.sealed={decision:['join_war','send_war_aid'].includes(decision)?'accepted':'refused',year:s.year,month:s.month,...(decision==='send_war_aid'?{aid:{treasury:12,food:8}}:{})};return {ok:true};
}

// Official letters are simulated per sender and persist in compatible saves.
const courtReports={
 ...Object.fromEntries(SOUTHERN_COURTS.map(c=>[c.id,c.name])),
 caesar:['Julius Caesar, military and political leader','尤利乌斯·凯撒，政治与军事领袖'],
 senate:['Pompey, commander aligned with the Senate','庞培，元老院方面军事统帅'],
 egypt:['Cleopatra VII and Ptolemy XIII, joint rulers','克娄巴特拉七世与托勒密十三世，共同统治者'],
 numidia:['Juba I, king','朱巴一世，国王'],mauretania:['Bocchus II and Bogud, rulers of separate kingdoms','博库斯二世与博古德，各自统治不同王国'],
 armenia:['Artavasdes II, king','阿尔塔瓦兹德二世，国王'],parthia:['Orodes II, king','奥罗德二世，国王'],galatia:['Deiotarus, Galatian king','代奥塔鲁斯，加拉太国王'],bosporus:['Pharnaces II, king','法尔纳刻斯二世，国王'],egypt_claimant:['Disputed Egyptian authority','争议中的埃及执政方'],parthia_claimant:['Disputed Parthian authority','争议中的帕提亚执政方']
};
const letterMonths={...Object.fromEntries(SOUTHERN_COURTS.map((c,i)=>[c.id,7+i])),senate:2,caesar:2,egypt:4,egypt_claimant:4,numidia:3,mauretania:4,armenia:5,parthia:5,parthia_claimant:5,galatia:4,bosporus:5};
export function inquiryCost(s,actor){return Math.max(1,3-(activeModifiers(s,actor).intelligence||0))}
export function inquiryDuration(target){return letterMonths[target]||4}
export function supportsCourtInquiry(target){return !!courtReports[target]}
export function hasPendingInquiry(s,actor,target){return (s.inquiries||[]).some(x=>x.actor===actor&&x.target===target&&['pending','awaiting_decision'].includes(x.status)&&(x.subject!=='peace'||peaceWarIsCurrent(s,x)))}
function borderExplanationClaim(s,target,actor,theaterId,{limited=false}={}){
 const place=s.regions.find(r=>r.id===theaterId)?.name||[theaterId,theaterId];
 if(limited)return [`Our court maintains its refusal of troop passage through ${place[0]} for frontier security. We do not disclose operational plans.`,`本朝基于边境安全，维持拒绝外国军队通行${place[1]}的决定；具体部署不予披露。`];
 if(s.regions.find(r=>r.id===theaterId)?.owner!==target)return [`Our court no longer claims to administer ${place[0]}; the former refusal should not be read as current permission.`,`本朝称已不再治理${place[1]}；先前拒绝也不应视为现今的通行许可。`];
 if(s.wars.some(w=>w.includes(target)))return [`Our court cites wartime frontier security in refusing troop passage through ${place[0]}.`,`本朝称因战时边境安全而拒绝外国军队通行${place[1]}。`];
 if(relation(s,target,actor)<20)return [`Our court cites insufficient trust for foreign troop passage through ${place[0]}.`,`本朝称双方互信不足，拒绝外国军队通行${place[1]}。`];
 return [`Our court maintains a closed military frontier at ${place[0]}.`,`本朝维持${place[1]}的军事边境关闭政策。`];
}
export function sendInquiry(s,actor,target,subject='leaders',options={}){
 if(!['leaders','successor','availability','representative','clashes','peace','treaty_status','border_access_reason'].includes(subject)||subject==='clashes'&&!['egypt','parthia'].includes(target))return {ok:false,reason:'subject'};
 if(actor===target||!s.factions[actor]||(!s.eurasia&&SOUTHERN_COURTS.some(c=>c.id===target))||(!courtReports[target]&&!(['treaty_status','border_access_reason'].includes(subject)&&FACTIONS[target])&&!(subject==='peace'&&hasDiplomaticSeat(s,target)))||!hasDiplomaticSeat(s,actor))return {ok:false,reason:'unavailable'};
 if(subject==='treaty_status'&&!canInquireTreaty(s,actor,target,options.treatyReference))return {ok:false,reason:'terms'};
 const passage=subject==='border_access_reason'?(s.world?.agreementLetters||[]).find(x=>x.id===options.proposalId&&x.actor===actor&&x.target===target&&x.type==='military_access'&&x.status==='refused'&&x.access?.permittedTerritories?.length):null;
 if(subject==='border_access_reason'&&(!passage||(s.inquiries||[]).some(x=>x.subject===subject&&x.actor===actor&&x.proposalId===passage.id)))return {ok:false,reason:'terms'};
 if(subject==='peace'&&!isWar(s,actor,target))return {ok:false,reason:'unavailable'};
 if(options.titleAsset&&(subject!=='peace'||!titleAssetQuote(s,actor,target,options.titleAsset).ok))return {ok:false,reason:'title_asset'};
 if(options.titleAsset&&options.offerRegion)return {ok:false,reason:'terms'};
 const peaceTerms=options.offerRegion&&subject==='peace'?makePeaceTerms(s,actor,target,options.offerRegion):null;
 if(options.offerRegion&&!peaceTerms)return {ok:false,reason:'terms'};
 if(!['treaty_status','border_access_reason'].includes(subject)&&target.endsWith('_claimant')&&!s.regions.some(r=>reportedControl(s,actor,r.id)?.owner===target)&&!Object.values(s.knowledge[actor]?.[target]?.sightings||{}).some(x=>isDeliveredReport(s,x))&&!s.knowledge[actor]?.[target]?.reportedLeaders?.length)return {ok:false,reason:'unavailable'};
 const cost=inquiryCost(s,actor);
 if(s.factions[actor].treasury<cost)return {ok:false,reason:'treasury'};
 if(hasPendingInquiry(s,actor,target))return {ok:false,reason:'pending'};
 const duration=inquiryDuration(target);s.factions[actor].treasury-=cost;const city=diplomaticCitySite(s,actor);if(city)city.treasury=s.factions[actor].treasury;
 // Keep outgoing court correspondence ahead of unrelated AI exchanges.
 const inbox=s.inquiries||=[];
 let index=0;
 if(roman(s)&&actor!==s.player)while(index<inbox.length&&inbox[index].actor===s.player)index++;
 inbox.splice(index,0,{actor,target,sentYear:s.year,sentMonth:s.month,remaining:duration,duration,subject,...(subject==='treaty_status'?{treatyReference:options.treatyReference}:{}),...(passage?{proposalId:passage.id,theaterId:passage.access.permittedTerritories[0],sourceMailId:options.sourceMailId||null}:{}),status:'pending',source:'official court',confidence:'unverified',...(options.titleAsset?{titleAsset:{kind:options.titleAsset.kind,id:options.titleAsset.id},titleBasis:titleBasis(s,actor,target,options.titleAsset)}:{}),...(peaceTerms?{peaceTerms}:subject==='peace'?{peaceWarGeneration:s.world.warGenerations?.[pair(actor,target)]||0}:{}),...(target.endsWith('_claimant')?{targetGeneration:s.world.dynasticGenerations?.[target]||0}:{})});
 if(actor===s.player)log(s,`A letter was sent to ${FACTIONS[target].short[0]}; a reply may take ${duration} months.`,`已向${FACTIONS[target].short[1]}寄信；等待回信约需${duration}个月。`);
 return {ok:true,duration};
}
// Only an offer that reached the player's court can be answered. A positive
// decision becomes effective only when the reply reaches the sender.
export function answerPeaceOffer(s,actor,decision){
 if(!['accept','refuse'].includes(decision))return {ok:false,reason:'decision'};
 const letter=(s.inquiries||[]).find(x=>x.actor===actor&&x.target===s.player&&x.subject==='peace'&&x.status==='awaiting_decision'&&peaceWarIsCurrent(s,x));
 if(!letter||!isWar(s,actor,s.player))return {ok:false,reason:'unavailable'};
 letter.status='pending';letter.phase='return';letter.remaining=Math.max(1,Math.floor((letter.duration||2)/2));
 letter.sealed={status:decision==='accept'?'answered':'refused',year:s.year,month:s.month,acceptedByPlayer:decision==='accept',...(decision==='accept'?{claim:['The peace offer is accepted.','接受议和提议。']}:{})};
 log(s,'Your reply to the peace offer has been sent; the war continues until a valid acceptance is delivered.','议和答复已寄出；在有效接受送达前战争继续。');
 return {ok:true};
}
// An inquiry must reach the player before a response can be sent. The reply
// remains sealed until its return journey succeeds.
export function answerOfficialInquiry(s,actor,subject,choice){
 if(!['answer_limited','disclose_leaders','refuse'].includes(choice))return {ok:false,reason:'decision'};
 const letter=(s.inquiries||[]).find(x=>x.actor===actor&&x.target===s.player&&x.subject===subject&&subject!=='peace'&&x.status==='awaiting_decision');
 if(!letter||!hasDiplomaticSeat(s,s.player)||choice==='disclose_leaders'&&subject!=='leaders')return {ok:false,reason:'unavailable'};
 const sealed={status:choice==='refuse'?'refused':'answered',year:s.year,month:s.month};
 if(choice==='answer_limited'){sealed.claim=subject==='border_access_reason'?borderExplanationClaim(s,s.player,actor,letter.theaterId,{limited:true}):['The court offers no clear information on this question.','本方没有就此问题提供明确消息。'];if(subject!=='border_access_reason')sealed.report=subject==='leaders'?{kind:'leaders',leaders:[],exhaustive:false}:subject==='successor'?{kind:'succession',value:'unknown'}:subject==='representative'?{kind:'authority',value:'unknown'}:{kind:subject,value:'unknown'}}
 if(choice==='answer_limited'&&subject==='treaty_status')Object.assign(sealed,composeTreatyStatusReply(s,s.player,actor,letter.treatyReference));
 if(choice==='disclose_leaders'){const leaders=(s.world.leadership[s.player]||[]).filter(id=>CHARACTER_CATALOG[id]);sealed.report={kind:'leaders',leaders:[...leaders],exhaustive:false};sealed.claim=leaders.length?[leaders.map(id=>CHARACTER_CATALOG[id].name[0]).join(', '),leaders.map(id=>CHARACTER_CATALOG[id].name[1]).join('、')]:['No leaders were named.','没有指明领导人。']}
 if(sealed.report)sealed.report.peopleNames=snapshotReportedPeople(sealed.report);letter.status='pending';letter.phase='return';letter.remaining=Math.max(1,Math.floor((letter.duration||2)/2));letter.sealed=sealed;
 log(s,'Your reply has been sent; it may be lost before reaching the sender.','答复已寄出；送达前可能遗失。');return {ok:true};
}
function resolveInquiries(s,{autoplayPlayer=false}={}){
 for(const letter of s.inquiries||[]){
  if(letter.status==='awaiting_decision'){
   if(letter.subject==='peace'&&!peaceWarIsCurrent(s,letter)){letter.status='no_reply';continue}
   if(letter.subject!=='peace'){if(autoplayPlayer&&letter.target===s.player){answerOfficialInquiry(s,letter.actor,letter.subject,'answer_limited');continue}if(!hasDiplomaticSeat(s,letter.target)||--letter.remaining<=0)letter.status='no_reply';continue}
   if(autoplayPlayer&&letter.target===s.player&&isWar(s,letter.actor,letter.target)){const f=s.factions[letter.target],threat=estimatedStrength(s,letter.target,letter.actor),own=strength(s,letter.target),accept=f.stability<45||f.food<15||f.treasury<10||threat>=own*Math.max(.2,.8-2*peaceConcessionCredit(s,letter));answerPeaceOffer(s,letter.actor,accept?'accept':'refuse');continue}
   if(!isWar(s,letter.actor,letter.target)||--letter.remaining<=0)letter.status='no_reply';continue
  }
  if(letter.status!=='pending')continue;
  letter.remaining=Math.max(0,letter.remaining-1);
  // The response is composed roughly halfway through the round trip. Its sealed
  // contents are simulation state and do not enter the sender's knowledge until
  // delivery; old pending saves already past this point are prepared on the next tick.
  if(!letter.sealed&&letter.remaining<=Math.floor((letter.duration||2)/2)){
   const roll=rnd(s),hostile=isWar(s,letter.actor,letter.target),rel=relation(s,letter.target,letter.actor);
   if(letter.subject==='peace'&&!autoplayPlayer&&letter.target===s.player&&letter.actor!==s.player){
    if(roll<.18||!hostile||!peaceWarIsCurrent(s,letter)||!hasDiplomaticSeat(s,letter.target)){letter.status='no_reply';continue}
    letter.status='awaiting_decision';letter.phase='at_court';letter.remaining=6;
    log(s,`A peace offer has arrived from ${FACTIONS[letter.actor].short[0]}; your decision is needed.`,`${FACTIONS[letter.actor].short[1]}的议和书信已送达，等待你的决定。`);continue;
   }
   if(letter.subject!=='peace'&&!autoplayPlayer&&letter.target===s.player&&letter.actor!==s.player){
    if(roll<.18||!hasDiplomaticSeat(s,letter.target)){letter.status='no_reply';continue}
    letter.status='awaiting_decision';letter.phase='at_court';letter.remaining=6;
    log(s,'A foreign official inquiry has arrived and awaits your decision.','一封外国政府的询问信已送达，等待你的决定。');continue;
   }
   const sealed={status:'answered',year:s.year,month:s.month};
   if(roll<.18||!hasDiplomaticSeat(s,letter.target)||(letter.target.endsWith('_claimant')&&(letter.targetGeneration??0)!==(s.world.dynasticGenerations?.[letter.target]||0)))sealed.status='no_reply';
   else if(letter.subject==='peace'&&(!hostile||!peaceWarIsCurrent(s,letter)))sealed.status='no_reply';
   else if(letter.subject==='peace'&&!letter.peaceTerms&&front.peaceInterest(s,letter.target,letter.actor)==='contest')sealed.status='refused';
   else if(letter.subject==='peace'&&quietFront(s,letter.actor,letter.target)&&!letter.peaceTerms&&!letter.titleAsset
     ?roll<.42
     :!(letter.subject==='peace'&&front.peaceInterest(s,letter.target,letter.actor)==='secure')&&
     (roll<(hostile?.65-peaceConcessionCredit(s,letter):rel<0?.46:.34)||letter.subject==='peace'&&estimatedStrength(s,letter.target,letter.actor)<strength(s,letter.target)*Math.max(.2,.6-2*peaceConcessionCredit(s,letter))&&s.factions[letter.target].stability>35))sealed.status='refused';
   else{
   const current=s.world.leadership[letter.target]||[],opening=OPENING_LEADERS[letter.target]||[],claimants=s.world.claimants[letter.target]||[],subject=letter.subject||'leaders';
   const stated=hostile&&opening.some(id=>!current.includes(id))?opening:current;
   const plan=subject==='successor'?validSuccessionPlan(s,letter.target):null;
   const disclose=subject==='successor'&&!hostile&&rel>=30&&roll>=.75&&!claimants.length&&plan&&CHARACTER_CATALOG[plan];
   if(subject==='border_access_reason'){
    sealed.claim=borderExplanationClaim(s,letter.target,letter.actor,letter.theaterId);
   }else if(subject==='treaty_status'){Object.assign(sealed,composeTreatyStatusReply(s,letter.target,letter.actor,letter.treatyReference));
   }else if(subject==='peace'){
    sealed.claim=['The peace offer is accepted.','接受议和提议。'];
   }else if(subject==='successor'){
    sealed.claim=disclose?[`The court names ${CHARACTER_CATALOG[plan].name[0]} as a possible successor.`,`宫廷称${CHARACTER_CATALOG[plan].name[1]}为可能的继任人选。`]:['The reply did not name a successor.','回信没有指明继任人选。'];
    sealed.report={kind:'succession',value:disclose?plan:'unknown'};
   }else if(subject==='clashes'){
    const recent=!!s.world.disputes[letter.target]?.war||s.world.disputeHistory.some(e=>e.faction===letter.target&&['clashes','civil_war'].includes(e.outcome)&&(s.year-e.year)*12+s.month-e.month>=0&&(s.year-e.year)*12+s.month-e.month<=12);
    // Guarded courts may deny violence to conceal their weakness. Silence or a
    // denial is an official claim, never proof that the country is peaceful.
    const admit=recent&&!hostile&&rel>=30&&roll>=.75,deny=!admit&&(hostile||rel<0||!recent)&&roll>=.6;
    sealed.claim=admit?['The court acknowledges reports of local fighting.','宫廷承认有地方武装冲突的报告。']:deny?['The court denies reports of local fighting.','宫廷否认地方武装冲突的报告。']:['The court gives no clear answer about local fighting.','宫廷没有就地方武装冲突给出明确答复。'];
    sealed.report={kind:'clashes',value:admit?'reported':deny?'denied':'unknown'};
   }else if(subject==='availability'){
    // This is a court statement composed now, not a promise, a diagnosis or
    // proof that a particular person can be met when the letter arrives.
    const government=deriveGovernment(s,letter.target),reachable=government.acting.some(id=>{const c=s.world.characters[id];return c?.alive&&!c.missing&&!c.travel&&!['seriously_ill','dying','deceased'].includes(c.health)&&s.regions.some(r=>r.id===c.location&&r.owner===letter.target)&&!s.armies.some(a=>a.characterId===id&&a.move)});
    const open=!hostile&&rel>=0&&roll>=.65&&(reachable||claimants.length>0&&roll>=.85),value=open?'open':hostile||!reachable||claimants.length?'deferred':'unknown';
    sealed.claim=open?['The court invites a later request for an audience, without guaranteeing a meeting.','宫廷表示可另行请求会面，但不保证会见。']:value==='deferred'?['The court defers an audience request and makes no commitment.','宫廷暂缓会面请求，未作任何承诺。']:['The court has made no binding commitment to a meeting.','宫廷尚未就会面作出承诺。'];
    sealed.report={kind:'availability',value};
   }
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
   if(sealed.report)sealed.report.peopleNames=snapshotReportedPeople(sealed.report,s);
   letter.sealed=sealed;
  }
  if(letter.remaining>0)continue;
  // A reply can be lost on its return journey, even if the court answered or
  // refused. The sender sees only silence, never the sealed contents. War at
  // delivery makes the return route riskier. Previously saved pending letters
  // use the same rule without changing their already-composed response.
  let reply=letter.sealed;
  if(reply.status!=='no_reply'&&rnd(s)<(isWar(s,letter.actor,letter.target) ? 0.18 : 0.08))reply={status:'no_reply'};
  // The mailbox and diplomatic settlement follow the same courier result.
  const replyMail=letter.replyMailId?s.mail?.messages?.find(m=>m.id===letter.replyMailId):null;
  if(replyMail)replyMail.delivery=reply.status==='no_reply'?'lost':'received';
  // A provisional acceptance only takes effect when it reaches the sender.
  // Circumstances may change during the return journey.
  if(letter.subject==='peace'&&reply.status==='answered'){
   // Older in-flight saves composed this outcome before the return journey.
   if(reply.claim?.[0]==='Peace accepted; the war has ended.'&&reply.claim?.[1]==='议和获接受；战争结束。')reply.claim=['The peace offer is accepted.','接受议和提议。'];
   const settled=canSettlePeaceTerms(s,letter)&&diplomacy(s,letter.actor,letter.target,'peace',{acceptedByPlayer:!!reply.acceptedByPlayer&&letter.target===s.player,acceptedTerms:!!letter.peaceTerms||front.peaceInterest(s,letter.target,letter.actor)==='secure'||!letter.titleAsset&&quietFront(s,letter.actor,letter.target),titleAsset:letter.titleAsset});
   if(settled&&letter.peaceTerms){const r=applyPeaceTransfer(s,letter);if(r&&(letter.actor===s.player||letter.target===s.player))log(s,`The delivered peace settlement transferred control of ${r.name[0]}${letter.peaceTransfer.titleTransferred?' and its legal title':''}.`,`已按送达的和平协议移交${r.name[1]}的控制权${letter.peaceTransfer.titleTransferred?'与法理归属':''}。`,{other:letter.actor===s.player?letter.target:letter.actor})}
   letter.peaceSettlement=settled?'concluded':'not_concluded';
   if(!settled&&(letter.actor===s.player||letter.target===s.player))log(s,'The acceptance was delivered, but no new peace settlement took effect because circumstances changed.','接受议和的回信已送达，但局势发生变化，新的和平协议未能生效。');
  }
  letter.status=reply.status;letter.resolvedYear=s.year;letter.resolvedMonth=s.month;
  if(reply.status==='refused'&&Number.isInteger(reply.year)&&Number.isInteger(reply.month)){letter.responseYear=reply.year;letter.responseMonth=reply.month}
  delete letter.sealed;
  if(reply.status==='no_reply'){if(letter.actor===s.player)log(s,`No reply has arrived from ${FACTIONS[letter.target].short[0]}; the letter or answer may have been lost.`,`来自${FACTIONS[letter.target].short[1]}的回信尚未到达；书信或回信可能遗失。`)}
  else if(reply.status==='refused'){if(letter.actor===s.player)log(s,letter.subject==='peace'?`A reply from ${FACTIONS[letter.target].short[0]} rejected the peace offer.`:`A reply from ${FACTIONS[letter.target].short[0]} declined to answer.`,letter.subject==='peace'?`${FACTIONS[letter.target].short[1]}回信拒绝议和。`:`${FACTIONS[letter.target].short[1]}回信表示不愿回答。`)}
  else{letter.claim=reply.claim;letter.responseYear=reply.year;letter.responseMonth=reply.month;letter.reportYear=s.year;letter.reportMonth=s.month;
   if(reply.report?.kind==='treaty_status'){letter.treatyReport=structuredClone(reply.report);receiveTreatyStatusReply(s,letter.actor,letter.target,reply.report)}
   else if(reply.report)addReport(s,letter.actor,letter.target,{...reply.report,source:'official',confidence:'unverified',reliability:'unknown',observationYear:reply.year,observationMonth:reply.month});
   if(letter.actor===s.player)log(s,`An unverified official response arrived from ${FACTIONS[letter.target].short[0]}.`,`收到${FACTIONS[letter.target].short[1]}的官方答复，内容尚未经独立核实。`);
  }
 }
}

function combatStrength(s,attacker,defender,target){
  const terrain={plain:1,hills:1.2,forest:1.12,urban:1.25,desert:1.06}[target.terrain];
  const supplyA=Math.min(1,Math.max(.65,s.factions[attacker.owner].food/20))*Math.min(1,Math.max(.7,(region(s,attacker.region).supply+(buildingModifiers(region(s,attacker.region)).supply||0))*1000/Math.max(1,attacker.men)));
  const supplyD=Math.min(1,Math.max(.65,s.factions[defender.owner].food/20))*Math.min(1,Math.max(.7,(target.supply+(buildingModifiers(target).supply||0))*1000/Math.max(1,defender.men)));
  const stanceD=({defend:1.16,hold:1.09,guard:1.22})[defender.order?.kind]||1;
  const commandA=commandFactor(s,attacker),commandD=commandFactor(s,defender);
  let powerA=attacker.men*(.65+attacker.morale/200+attacker.skill*.055+attacker.experience*.025)*supplyA*commandA*(1+(activeModifiers(s,attacker.owner).battle||0)+(buildingModifiers(region(s,attacker.region)).battle||0)*.03);
  let powerD=defender.men*(.65+defender.morale/200+defender.skill*.055+defender.experience*.025)*terrain*(1+target.fort*.12)*supplyD*commandD*stanceD*(1+(activeModifiers(s,defender.owner).battle||0)+(activeModifiers(s,defender.owner).defense||0)+(buildingModifiers(target).battle||0)*.03);
  // IMPERIUM: formation composition, terrain fit, training and commander specialty.
  const formationA=formationCombatFactor(s,attacker,target.terrain,'attack'),formationD=formationCombatFactor(s,defender,target.terrain,'defend');
  const mountedFactor=unit=>1+Math.min(unit.men,unit.mounted||0)/Math.max(1,unit.men)*({plain:1,desert:.8,hills:.3,forest:.2,urban:.1}[target.terrain]||.3);
  powerA*=formationA*mountedFactor(attacker);powerD*=formationD*mountedFactor(defender);
  return {powerA,powerD,supplyA,supplyD,commandA,commandD,stanceD};
}

// A defender remembers only the last two engagements it personally fought.
export function readFormation(s,attacker,defender,autoplayPlayer=false){
 if((defender===s.player&&!autoplayPlayer)||!['hard','expert'].includes(s.difficulty))return null;
 const recent=[];
 for(const b of s.battles||[]){
  if(b.attacker.owner!==attacker||b.defender.owner!==defender)continue;
  if((s.year-b.year)*12+s.month-b.month>12)break;
  recent.push(b.tactic);
  if(recent.length===2)break;
 }
 return recent.length===2&&recent[0]===recent[1]&&['charge','cover'].includes(recent[0])?recent[0]:null;
}

export function resolveBattle(s,attacker,defender,target,attackers=[attacker],defenders=[defender],autoplayPlayer=false){
  linkCommanders(s);relieveIncapacitatedCommanders(s);
  const lead=combatStrength(s,attacker,defender,target);
  const {supplyA,supplyD,commandA,commandD,stanceD}=lead;
  // Each formation contributes its own equipment, commander and local supply.
  const tactic=attackers.every(a=>a.move?.tactic===attacker.move?.tactic)?attacker.move?.tactic:'line';
  const flank=new Set(attackers.map(a=>a.region)).size>1;
  const assault=tactic==='charge',shield=tactic==='cover';
  const horse=tactic==='ride'&&attackers.some(a=>a.mounted>0);
  const ride=horse?(target.terrain==='plain'?1.18:.91):1;
  const reserve=tactic==='reserve';
  const countered=!flank&&(assault||shield)&&readFormation(s,attacker.owner,defender.owner,autoplayPlayer)===tactic;
  const screened=flank&&front.coverFlanks(s,defenders,target);
  const powerA=ride*(reserve?.94:1)*(countered ? .9 : 1)*(flank&&!screened?1.12:1)*(assault?1.12:shield ? .92 : 1)*attackers.slice(1).reduce((v,a)=>v+front.power(s,a,target)*combatStrength(s,a,defender,target).powerA,front.power(s,attacker,target)*lead.powerA);
  const powerD=defenders.reduce((v,d)=>v+front.power(s,d,target)*(d===defender?lead.powerD:combatStrength(s,attacker,d,target).powerD),0);
  const count=units=>units.reduce((v,a)=>v+a.men,0);
  const menA=count(attackers),menD=count(defenders);
  const roll=.85+rnd(s)*.3;
  const attackerWins=powerA*roll>powerD;
  if(attacker.characterId)recordLifeEvent(s,attacker.characterId,`${attackerWins?'Won':'Lost'} a battle at ${target.name[0]}.`,`在${target.name[1]}的战斗中${attackerWins?'获胜':'战败'}。`);
  if(defender.characterId)recordLifeEvent(s,defender.characterId,`${attackerWins?'Lost':'Won'} a battle at ${target.name[0]}.`,`在${target.name[1]}的战斗中${attackerWins?'战败':'获胜'}。`);
  const ordinary=s.front&&front.civil(s,attacker.owner,defender.owner)&&!flank;
  const lossA=Math.min(ordinary&&supplyA>=.8&&attacker.morale>35?Math.ceil(menA*.48):menA,Math.round(menD*(horse?1.18:reserve&&!attackerWins?.65:assault?1.25:shield ? .8 : 1)*(attackerWins?.19:.31)*(powerD/powerA)**.25));
  const lossD=Math.min(ordinary&&supplyD>=.8&&defender.morale>35?Math.ceil(menD*.48):menD,Math.round(menA*(attackerWins?.34:.19)*(powerA/powerD)**.25));
  s.nextBattle??=(s.battles?.length||0)+1;
  if(screened&&[attacker.owner,defender.owner].includes(s.player))log(s,'Two rested defensive lines screened the flanks. No flanking bonus.','两支完成防御部署的军团护住侧翼，夹击加成取消。');
  const report={id:`battle:${s.nextBattle++}`,year:s.year,month:s.month,region:target.id,attacker:{id:attacker.id,name:[...attacker.name],commander:[...attacker.commander],characterId:attacker.characterId||null,owner:attacker.owner,men:menA,morale:attacker.morale,food:s.factions[attacker.owner].food,power:Math.round(powerA),supply:supplyA,command:commandA},defender:{id:defender.id,name:[...defender.name],commander:[...defender.commander],characterId:defender.characterId||null,owner:defender.owner,men:menD,morale:defender.morale,food:s.factions[defender.owner].food,power:Math.round(powerD),supply:supplyD,command:commandD,stance:stanceD},terrain:target.terrain,fort:target.fort,roll,attackerWins,lossA,lossD};
  report.tactic=tactic||'line';report.flank=flank;if(countered)report.countered=true;
  (s.battles ||= []).unshift(report);
  const settle=(units,loss,won,side)=>{
    const shares=distributeLosses(units,loss);
    if(units.length>1)side.units=shares.map(({unit,loss})=>({id:unit.id,men:unit.men,loss}));
    for(const {unit,loss} of shares){
      const before=unit.men;
      front.losses(s,unit,loss,won,side===report.attacker?defender.owner:attacker.owner,side);
      unit.men-=loss;
      if(unit.mounted)unit.mounted=Math.round(unit.mounted*unit.men/before);
      const person=s.world.characters[unit.characterId];
      if(person?.alive)person.battlesCommanded=(Number.isFinite(person.battlesCommanded)?person.battlesCommanded:0)+1;
      battlefieldWound(s,unit);
      if(won)unit.victories=(unit.victories||0)+1;
      unit.morale=Math.max(20,unit.morale+(won?7:-16));
      unit.experience=Math.min(5,unit.experience+1);
    }
  };
  settle(attackers,lossA,attackerWins,report.attacker);
  settle(defenders,lossD,!attackerWins,report.defender);
  const fallback=owner=>adjacent(target.id).map(e=>region(s,e.to)).find(r=>r?.owner===owner)?.id;
  if(attackerWins){
    const retreat=fallback(defender.owner);
    for(const d of defenders){
      d.order=null;d.siege=null;
      if(retreat)d.region=retreat;
      else {report.dispersed=(report.dispersed||0)+d.men;front.surrender(s,d,attacker.owner,report);d.men=0}
    }
    const remaining=s.armies.some(other=>other.men>0&&other.region===target.id&&!other.move&&isWar(s,attacker.owner,other.owner));
    report.reservesHeld=remaining;
    if(!remaining){
      const approachWorks=Math.max(...attackers.map(a=>siegeWorksFor(s,a)));
      for(const a of attackers)a.region=target.id;
      if(isWar(s,attacker.owner,target.owner)){
        // A civil claimant inherits the last stronghold when the dynasty has no army left.
        const succession=attacker.owner===target.owner+'_claimant' && s.world.disputes?.[target.owner]?.war &&
          !s.armies.some(b=>b.owner===target.owner&&b.men>0) &&
          !s.regions.some(r=>r.owner===target.owner&&r.id!==target.id);
        if(target.fort>0&&!succession){
          const works=approachWorks;
          for(const a of attackers)startSiege(s,a,target,works);
          report.siegeMonths=attacker.siege.remaining;
        }else{front.takeStores(s,target,transferTerritory(s,target.id,attacker.owner).previous,log);target.loyalty=38;front.occupation(s,target)}
      }
    }
  }else{
    for(const a of attackers){
      if(region(s,a.region)?.owner!==a.owner)a.region=fallback(a.owner)||a.region;
    }
  }
  for(const a of attackers){a.move=null;a.order=null}
  report.ownerAfter=target.owner;report.attackerRemaining=count(attackers);report.defenderRemaining=count(defenders);
  if(attacker.owner===s.player||defender.owner===s.player){const ownLoss=attacker.owner===s.player?lossA:lossD,ownStart=attacker.owner===s.player?report.attacker.men:report.defender.men,capture=attackerWins&&target.owner===attacker.owner?` ${target.name[0]} is now under ${FACTIONS[target.owner].short[0]} control.`:'',estimate=enemyBattleLossEstimate(report,s.player),enemyEn=estimate?`estimated enemy losses ${estimate.low.toLocaleString()}–${estimate.high.toLocaleString()} (field estimate; exact count unverified)`:'enemy losses could not be estimated',enemyZh=estimate?`敌方伤亡估计${estimate.low.toLocaleString()}—${estimate.high.toLocaleString()}人（战场估算，确数未核实）`:'敌方伤亡无法估计';log(s,`${FACTIONS[attacker.owner].short[0]} ${attackerWins?'won':'lost'} at ${target.name[0]}. Casualties: own ${ownLoss.toLocaleString()}; ${enemyEn}.${capture}${ownLoss>ownStart*.3?' Severe friendly losses.':''}`,`${FACTIONS[attacker.owner].short[1]}在${target.name[1]}${attackerWins?'获胜':'战败'}。己方伤亡：${ownLoss.toLocaleString()}；${enemyZh}。${capture?` ${target.name[1]}现由${FACTIONS[target.owner].short[1]}控制。`:''}${ownLoss>ownStart*.3?' 己方伤亡惨重。':''}`)}
  for(const lost of s.armies.filter(a=>a.men<=0&&a.characterId)){
    const person=s.world.characters[lost.characterId];if(!person||!person.alive)continue;person.location=null;person.missing={origin:target.id,remaining:3,year:s.year,month:s.month};
    if(lost.owner===s.player)log(s,`${CHARACTER_CATALOG[person.id].name[0]}'s location is unknown after the army was destroyed.`,`${CHARACTER_CATALOG[person.id].name[1]}的军队覆灭后，其位置不明。`);
  }
  s.armies=s.armies.filter(a=>a.men>0);
  return attackerWins;
}

// A breach gains one extra month of progress in exchange for men or stores.
export function pressSiege(s,id,action='quote'){
 const a=army(s,id),place=a&&region(s,a.region),period=s.year*12+s.month;
 if(!a||a.owner!==s.player||s.defeat||!a.siege||a.siege.localEntityId||
    !place||place.id!==a.siege.region||!isWar(s,a.owner,place.owner))return {ok:false};
 const group=s.armies.filter(b=>b.owner===a.owner&&b.siege?.region===place.id&&!b.siege.localEntityId);
 const men=group.reduce((n,b)=>n+b.men,0),loss=Math.ceil(men*.08);
 const cost=8+place.fort*4;
 const ready=a.siege.remaining>1&&place.breachTurn!==period;
 const options={ok:true,loss,cost,months:a.siege.remaining,storm:ready&&group.every(b=>b.men>=20),engineers:ready&&s.factions[a.owner].treasury>=cost};
 if(action==='quote')return options;
 if(!['storm','engineers'].includes(action)||!options[action])return {ok:false};
 if(action==='engineers')s.factions[a.owner].treasury-=cost;
 else for(const {unit,loss:n} of distributeLosses(group.sort(leadFirst),loss)){
  unit.men-=n;unit.mounted=Math.min(unit.mounted||0,unit.men);unit.morale=Math.max(0,unit.morale-4);
 }
 place.breachTurn=period;
 for(const b of group)b.siege.remaining=options.months-1;
 log(s,`${place.name[0]}: breach advanced by one month. ${action==='storm'?loss+' casualties':cost+' spent'}.`,`${place.name[1]}围城缩短一个月，${action==='storm'?'损失 '+loss+' 人':'耗资 '+cost}。`);
 return {ok:true,months:options.months-1};
}
function siegeWorksFor(s,a){
 return (buildingModifiers(region(s,a.region)).siege||0)+formationSiegeReduction(s,a)+(a.planSiegeWorks||0);
}
function startSiege(s,a,target,works){
 const existing=s.armies.find(b=>b.owner===a.owner&&b.siege?.region===target.id&&!b.siege.localEntityId);
 a.siege={region:target.id,remaining:existing?.siege.remaining??Math.max(1,target.fort*2-works)};
 delete a.planSiegeWorks;
 if(!existing&&(a.owner===s.player||target.owner===s.player))log(s,`${a.name[0]} began a siege at ${target.name[0]}.`,`${a.name[1]}开始围攻${target.name[1]}。`);
 if(!existing&&target.owner===s.player)sendLetter(s,{senderInstitution:s.player,senderFaction:s.player,recipient:s.player,category:'military',priority:'critical',
      subject:[`${target.name[0]} under siege`,`${target.name[1]}遭到围攻`],
      body:[`An enemy force has begun a siege at ${target.name[0]}. This report records the situation when dispatched.`,`敌军已开始围攻${target.name[1]}。本报告记载发信时的局势。`],
      source:target.id,options:['view_location','war_council','acknowledge'],context:{kind:'siege',region:target.id}});
}
function arrive(s,a,arrivals=[a],autoplayPlayer=false){
  const journey=a.move;
  const target=region(s,a.move.to);
  observeArrival(s,a.owner,target.id);
  if(!militaryAccessStatus(s,a.owner,target.id,target.owner).allowed){
    const incident=a.move.intent==='unauthorized_entry'?recordUnauthorizedCrossing(s,a,target):null;
    a.move=null;a.order=null;
    if(incident){if(a.owner===s.player||target.owner===s.player){
      const attacker=a.owner===s.player,ownLoss=attacker?incident.attackerLoss:incident.defenderLoss;
      log(s,`${FACTIONS[a.owner]?.short?.[0]||a.owner} ${incident.outcome==='crossed'?'crossed into':'was repelled at'} ${target.name[0]} without military access.${incident.defenderArmyId?` A local border skirmish caused ${ownLoss.toLocaleString()} casualties on our side; foreign losses are unconfirmed.`:' No defending army was present.'}`,`${FACTIONS[a.owner]?.short?.[1]||a.owner}未经许可${incident.outcome==='crossed'?'进入':'试图进入'}${target.name[1]}${incident.outcome==='repelled'?'，被击退':''}。${incident.defenderArmyId?`边境冲突使我方损失${ownLoss.toLocaleString()}人；对方损失尚未核实。`:'当地没有守军。'}`);
      sendLetter(s,{senderInstitution:s.player,senderFaction:s.player,recipient:s.player,category:'military',priority:'critical',
        subject:[`Border incident at ${target.name[0]}`,`${target.name[1]}边境事件`],
        body:[`${FACTIONS[a.owner]?.short?.[0]||a.owner} ${incident.outcome==='crossed'?'entered':'was repelled at'} ${target.name[0]} without military access. ${incident.defenderArmyId?`Our side lost ${ownLoss.toLocaleString()} soldiers in a local skirmish; foreign losses are unconfirmed.`:'No defending army was present.'} ${incident.escalation==='crisis'?'Repeated entry or serious local losses have created a diplomatic crisis; relations and the intruder’s credibility fell further.':'The incident remains local unless a government deliberately escalates it.'} Only a government decision can declare a wider war.`,`${FACTIONS[a.owner]?.short?.[1]||a.owner}未经许可${incident.outcome==='crossed'?'进入':'试图进入'}${target.name[1]}${incident.outcome==='repelled'?'，被击退':''}。${incident.defenderArmyId?`局部冲突使我方损失${ownLoss.toLocaleString()}人；对方损失尚未核实。`:'当地没有守军。'}${incident.escalation==='crisis'?'重复越境或重大局部伤亡已造成外交危机；双方关系与越境方信誉进一步下降。':'事件仍属局部冲突。'}只有政府决定才能扩大为战争。`],
        source:target.id,options:attacker?['border_withdraw','border_compensate','border_request_access','view_location','acknowledge']:['border_protest','border_tolerate','border_escalate','view_location','acknowledge'],
        context:{kind:'border_incident',incidentId:incident.id,region:target.id,role:attacker?'attacker':'defender'}});
    }return}
    if(a.owner===s.player)log(s,`${a.name[0]} stopped: entry into ${target.name[0]} is no longer permitted.`,`${a.name[1]}停止行军：当前不能进入${target.name[1]}。`);return
  }
  const enemies=s.armies.filter(u=>u.men>0&&u.region===target.id&&u.owner!==a.owner&&isWar(s,a.owner,u.owner)&&!u.move).sort(leadFirst);
  if(enemies.length){
    const available=enemies.filter(u=>u.owner===enemies[0].owner);
    const attackers=arrivals.filter(u=>u.men>0&&u.owner===a.owner&&u.move?.to===target.id).sort(leadFirst);
    // Commit reserves to a breakthrough or an attack from several directions.
    const frontage=attackers.reduce((n,u)=>n+u.men,0);
    const flanked=new Set(attackers.map(u=>u.region)).size>1;
    // An explicit guard order keeps a second line to prevent a rout opening the province.
    const defenders=flanked?available:available.filter((u,i)=>i===0||
      (frontage>=available[0].men*1.25&&u.order?.kind!=='guard'));
    resolveBattle(s,attackers[0],defenders[0],target,attackers,defenders,autoplayPlayer);
    return;
  }
  a.journeyHistory||=[];a.journeyHistory.push({year:s.year,month:s.month,from:a.region,to:target.id,kind:'arrival',km:journey.km||null});a.journeyHistory=a.journeyHistory.slice(-80);
  const siegeWorks=siegeWorksFor(s,a);
  a.region=target.id;a.move=null;a.order=null;
  if(target.owner!==a.owner&&isWar(s,a.owner,target.owner)){
    if(target.fort>0||front.militia(s,a,target))startSiege(s,a,target,siegeWorks);
    else {const witnessed=a.owner===s.player||target.owner===s.player;front.takeStores(s,target,transferTerritory(s,target.id,a.owner).previous,log);target.loyalty=38;front.occupation(s,target);if(witnessed)log(s,`${FACTIONS[a.owner].short[0]} occupied ${target.name[0]}.`,`${FACTIONS[a.owner].short[1]}占领了${target.name[1]}。`)}
  }
  if(!a.siege&&journey&&!journey.cancelAfterLeg){
    if(journey.pendingRoute){const requested=journey.pendingRoute;const result=issueRouteOrder(s,a.id,requested.waypoints,requested);if(!result.ok&&a.owner===s.player)log(s,`${a.name[0]} halted: its revised route is unavailable.`,`${a.name[1]}停止行军：修订路线目前不可通行。`)}
    else if(journey.route&&journey.legIndex<journey.route.length-2){const next=journey.route[journey.legIndex+2],plan=previewMarch(s,a.id,next,{pace:journey.pace});if(plan.ok){moveArmy(s,a.id,next,{pace:journey.pace});a.move.route=journey.route;a.move.legIndex=journey.legIndex+1;a.move.waypoints=journey.waypoints;a.move.priority=journey.priority;a.order={kind:'route',target:journey.route.at(-1)}}else if(a.owner===s.player)log(s,`${a.name[0]} halted at ${target.name[0]}: the next route segment is blocked.`,`${a.name[1]}在${target.name[1]}停止：下一段路线受阻。`)}
  }
}

export function marchLoad(s,a,cap,needed){
 const place=region(s,a.region),f=s.factions[a.owner],move=a.move;
 if(!move||move.elapsed!==0||move.paused||place?.owner!==a.owner||!(f?.food>0)||!(a.provisions<cap))return 0;
 // In a civil-war shortage pack for this leg first. Avoid filling an
 // already supplied baggage train at the expense of the last public stores.
 const leg=needed*Math.max(1,move.remaining||1);
 // Cautious courts retain the higher buffer used by their emergency
 // procurement. Other commanders keep one market lot (four food).
 const reserve=['hard','expert'].includes(s.difficulty)?10:4;
 const spare=s.front&&['caesar','senate'].includes(a.owner)&&front.civil(s,'senate','caesar')?
   Math.max(leg-a.provisions,f.food-reserve):f.food;
 return Math.min(cap-a.provisions,Math.max(0,Math.floor(Math.min(f.food,spare))),Math.max(1,place.supply||1));
}
// Independent supply is an order for this leg only. It forfeits automatic
// departure loading. The quartermaster still has to issue real stores.
export function canChooseMarchSupply(s,a){
 const m=a?.move;
 return !!(m&&!s.dlc&&!s.defeat&&a.men>0&&!m.caravan&&!m.paused&&!m.blocked&&
   (m.elapsed??0)===0&&Number.isSafeInteger(m.remaining)&&m.remaining>0&&m.remaining<=240&&
   (m.totalMonths??m.remaining)===m.remaining&&m.provisionCost>0);
}
export function setMarchSupply(s,owner,id,independent){
 const a=army(s,id);
 if(!a||a.owner!==owner||typeof independent!=='boolean'||!canChooseMarchSupply(s,a))return false;
 if(independent)a.move.selfSupply=true;
 else delete a.move.selfSupply;
 return true;
}
function advanceMarchConditions(s,a,fedOnMarch,automated){
 const move=a.move;if(!move)return;const cfg=MARCH_CONFIG,f=s.factions[a.owner],cap=Math.ceil(a.men/1000*cfg.provisionCapacityPerThousand);
 a.provisions??=cap;a.fatigue??=0;a.journeyHistory||=[];
 if(move.paused)return;
 const needed=monthlyMarchRations(move.provisionCost||a.men/1000*cfg.provisionPerThousand,move.totalMonths||move.remaining||1);
 // A stranded AI expedition can leave on its own stores if they cover
 // the entire leg. It uses the same pack limits and rounding as the player.
 if(automated&&a.expedition&&a.expeditionSupply?.status==='cut_off'&&canChooseMarchSupply(s,a)&&
    region(s,a.region)?.owner!==a.owner&&a.provisions>0&&
    !projectMarchRations(a.men,a.provisions,a.fieldRations??0,move.provisionCost,move.remaining).shortfall)
  setMarchSupply(s,a.owner,a.id,true);
 const gathered=move.selfSupply===true?0:marchLoad(s,a,cap,needed);
 if(gathered){a.provisions+=gathered;f.food-=gathered}
 const consumed=Math.min(a.provisions,needed);a.provisions-=consumed;
 let shortage=needed-consumed;
 // Ordinary march stores go first. Pay the uncovered share in carried
 // soldier-months before checking desertion, even on a snowbound leg.
 if(shortage>0&&spendFieldRations(a,fieldRationCost(a.men,shortage,needed)))shortage=0;
 // The move can disappear on arrival. Only the current tick's receipt
 // may waive field upkeep. Ordinary baggage still uses regular logistics.
 if(!shortage){
  if(move.selfSupply===true)fedOnMarch.set(a,{men:a.men,independent:true});
  else if(consumed<needed)fedOnMarch.set(a,a.men);
 }
 a.fatigue=Math.min(100,Math.max(0,a.fatigue+(move.pace==='forced'?12:move.pace==='cautious'?3:6)+(shortage?8:0)));
 const losses=[];if(shortage&&strategicRoll(s,a.id,1101)<.65)losses.push({kind:'desertion',men:Math.min(a.men-1,Math.max(1,Math.round(a.men*cfg.shortageLossRate*shortage/needed)))});
 if((move.risk||0)>0&&strategicRoll(s,a.id,1102)<move.risk*3)losses.push({kind:'environment',men:Math.min(a.men-1,Math.max(1,Math.round(a.men*cfg.exposureLossRate)))});
 if(a.fatigue>70&&strategicRoll(s,a.id,1103)<.08)losses.push({kind:'disease',men:Math.min(a.men-1,Math.max(1,Math.round(a.men*.0015)))});
 for(const loss of losses){const count=Math.max(0,Math.min(loss.men,a.men-1));if(!count)continue;a.men-=count;a.morale=Math.max(15,a.morale-(loss.kind==='desertion'?3:1));const event={year:s.year,month:s.month,from:a.region,to:move.to,kind:loss.kind,men:count};a.journeyHistory.push(event);a.journeyHistory=a.journeyHistory.slice(-80);if(a.owner===s.player)log(s,`${a.name[0]} lost ${count} during the march (${loss.kind}).`,`${a.name[1]}行军途中因${{desertion:'逃亡',environment:'环境暴露',disease:'疾病'}[loss.kind]}减员${count}人。`,{armyId:a.id,kind:'march_attrition',cause:loss.kind,casualties:count,chronicleRecorded:true})}
 if(shortage&&a.owner===s.player)log(s,`${a.name[0]} lacks ${shortage} provisions on the march.`,`${a.name[1]}行军补给短缺${shortage}份。`,{armyId:a.id,kind:'supply_shortage'});
 const edge=estimateMarchEdge(s,a,a.region,move.to,{pace:move.pace});if(edge?.blocked){if(move.blocked!==edge.blocked&&a.owner===s.player)log(s,`${a.name[0]} halted: the pass is closed by snow.`,`${a.name[1]}暂停行军：山口因积雪封闭。`,{armyId:a.id,kind:'march_blocked'});move.blocked=edge.blocked;
   if(edge.winterClosure&&move.winterWait>0&&move.remaining>1){
    move.remaining--;move.winterWait--;move.waited=(move.waited||0)+1;
   }
   return}
  // The destination's real controller is checked only on arrival. Checking it
  // en route would disclose a hidden border change before the army gets there.
 delete move.blocked;
 if(s.front&&move.remaining===1)front.screenRoad(s,a,region(s,move.to),adjacent,log);
 move.elapsed=(move.elapsed||0)+1;move.remaining--;move.progress=Math.min(1,move.elapsed/Math.max(1,(move.totalMonths||move.elapsed)-(move.waited||0)-(move.winterWait||0)));
}

// Food drawn from a garrison is the same stock that was debited on departure.
// Keep at least one normal month of marching supplies with each formation.
export function releaseSurplusRations(s,id,projected,commit=false){
 if(!s.front||!['caesar','senate'].includes(id)||!front.civil(s,'caesar','senate')||!(projected<0))return 0;
 const need=Math.ceil(-projected);
 let total=0;
 for(const a of s.armies){
  if(a.owner!==id||a.men<=0||a.move||a.reorg||a.siege||!Number.isFinite(a.provisions))continue;
  if(region(s,a.region)?.owner!==id||s.armies.some(b=>b.siege?.region===a.region))continue;
  const keep=Math.ceil(a.men/1000*MARCH_CONFIG.provisionPerThousand);
  const take=Math.min(need-total,Math.max(0,Math.floor(a.provisions)-keep));
  if(commit&&take)a.provisions-=take;
  total+=take;
  if(total===need)break;
 }
 return total;
}
export function forecastEconomy(s,id=s.player){
 const status=territorialEconomy(s,id);
 if(status==='inactive')return {treasury:0,food:0,manpower:0};
 const base=baseForecastEconomy(s,id),fu=formationUpkeepDelta(s,id),f=s.factions[id],beforeFood=f.food+base.food-Math.round(fu.food),beforeGold=f.treasury+base.treasury-Math.round(fu.treasury),
 substitute=front.fieldPayroll(s,id,beforeGold,beforeFood),rawFood=beforeFood-3*substitute,rawGold=beforeGold+substitute,purchase=front.relief(s,id,rawFood,rawGold),afterMarket=rawFood+(purchase?4:0),afterReturn=afterMarket+releaseSurplusRations(s,id,afterMarket),
 food=afterReturn+(front.requisition(s,id,afterReturn,purchase?.where)?.food||0),treasury=rawGold-(purchase?.cost||0);
 const stock=status==='displaced'?Math.max(0,food):food;
 return {...base,treasury:treasury-f.treasury,food:stock-f.food,manpower:food<0?-Math.min(f.manpower,Math.max(170,Math.ceil(Math.abs(food)*3))):treasury<=-50?Math.floor(base.manpower*.25):base.manpower}
}
export function projectTaxPath(s,owner=s.player,level=s.factions[owner].tax,months=3){
 const copy=structuredClone(s);copy.factions[owner].tax=level;const rows=[];
 for(let i=0;i<months;i++){
  // This isolated tax projection repeats settlement without advancing the calendar.
  if(i&&copy.front)delete copy.front.requisitionDate;
  const before={treasury:copy.factions[owner].treasury,food:copy.factions[owner].food,manpower:copy.factions[owner].manpower};economy(copy);const f=copy.factions[owner],owned=copy.regions.filter(r=>r.owner===owner);rows.push({month:i+1,treasury:f.treasury-before.treasury,food:f.food-before.food,manpower:f.manpower-before.manpower,loyalty:owned.length?Math.round(owned.reduce((n,r)=>n+r.loyalty,0)/owned.length):0})}
 return rows;
}
function effectiveOfficeEffects(s,id){const effects=officeEffects(s,id);if(!s.world?.cursus)return effects;for(const [office,key] of [['finance','treasury'],['supply','food']]){const holder=s.world.offices?.[id]?.[office],p=s.world.characters?.[holder],obedience=s.world.cursus.obedience?.[holder]?.value??60;if(holder&&effects[key])effects[key]=Math.max(1,effects[key]+(obedience>=85&&p?.education>=75?1:0)-(obedience<35&&p?.education<75?1:0))}const advisers=(s.world.cursus.advisers||[]).filter(x=>x.actor===id&&s.world.characters?.[x.id]?.faction===id&&s.world.characters[x.id].alive&&s.world.characters[x.id].education>=75);effects.treasury+=Math.min(2,advisers.length);return effects}
function troopSupplyPremium(s,id){return s.armies.filter(a=>a.owner===id&&a.men>0).reduce((sum,a)=>sum+a.men/1100*(grainProvisionFactor(s,id,a.region,s.markets)-1),0)}
function baseForecastEconomy(s,id=s.player){const household=strongmanFactionEconomy(s,id);if(household)return {treasury:household.treasuryIncome-Math.round(household.troops/1100),food:household.foodTransfer-Math.round(household.troops/1200),manpower:household.manpower};const city=id===s.player?localCampaignCity(s):null;if(city){const b=city.lastCivicBudget;return {treasury:b?b.tax+(b.hinterlandRevenue||0)-b.upkeep:Math.ceil(city.population/6000)-Math.ceil(city.militia/1800),food:b?b.production+b.harvest-b.civilianNeed-b.guardNeed:Math.ceil(city.population/4000)-Math.ceil(city.population/6500)-Math.ceil(city.militia/2400),manpower:Math.max(5,Math.floor(city.population/800))}}const f=s.factions[id],owned=s.regions.filter(r=>r.owner===id),offices=effectiveOfficeEffects(s,id),ideas=activeModifiers(s,id),troops=s.armies.filter(a=>a.owner===id).reduce((n,a)=>n+a.men,0),rate={low:.65,normal:1,high:1.4}[f.tax],difficulty=id===s.player&&s.economicHandicap===true?({hard:.9,expert:.8}[s.difficulty]||1):1;return {treasury:Math.round(owned.reduce((n,r)=>n+(r.tax+(buildingModifiers(r).tax||0))*rate*(r.loyalty/100)*populationFactor(r)*territoryTaxFactor(r)*(1-Math.min(80,Math.max(0,r.autonomy||0))/200),0)*difficulty*(1+(ideas.tax||0))-troops/1100-front.accounts(s,id,owned).pay-troopSupplyPremium(s,id))+offices.treasury+localEntityRevenue(s,id)+(ideas.treasury||0)-religiousTaxCost(s,id)-owned.reduce((n,r)=>n+(buildingModifiers(r).upkeep||0),0)-Math.max(0,Object.values(s.inventions?.[id]?.slots||{}).reduce((n,v)=>n+v-1,0))+(id===s.player&&s.difficulty==='travel'?20:0),food:Math.round(owned.reduce((n,r)=>n+agriculturalProduction(s,r,r.food)+(buildingModifiers(r).food||0),0)*difficulty-troops/1200-owned.length*2+front.accounts(s,id,owned).food)+offices.food+(ideas.food||0)+(id===s.player&&s.difficulty==='travel'?20:0),manpower:regionalManpower(owned)-front.quarters(s,id,owned).labour+(ideas.manpower||0)+(id===s.player&&s.difficulty==='travel'?600:0)}}
function economy(s){
  for(const [id,f] of Object.entries(s.factions)){
    if(s.localCampaign?.id===id)continue;
    const status=territorialEconomy(s,id);
    if(status==='inactive')continue;
    const household=strongmanFactionEconomy(s,id);
    if(household){
      f.treasury+=household.treasuryIncome;f.food+=household.foodTransfer;f.manpower+=household.manpower;
      if(household.village)household.village.storedFood-=household.foodTransfer;
    }
    const owned=s.regions.filter(r=>r.owner===id);
    const offices=effectiveOfficeEffects(s,id),ideas=activeModifiers(s,id);
    const troops=s.armies.filter(a=>a.owner===id).reduce((n,a)=>n+a.men,0);
    const rate={low:.65,normal:1,high:1.4}[f.tax];
    // Legacy resource handicaps are opt-in; decision quality is independent
    // of the difficulty setting. Old saves remain valid without the option.
    const difficulty=id===s.player&&s.economicHandicap===true?({hard:.9,expert:.8}[s.difficulty]||1):1;
    // Compute both sides of the same payroll before the treasury crosses
    // the in-kind threshold. A month of pay must always debit its grain.
    const openingCash=f.treasury;
    const payroll=front.accounts(s,id,owned,true);
    f.treasury+=Math.round(owned.reduce((n,r)=>n+(r.tax+(buildingModifiers(r).tax||0))*rate*(r.loyalty/100)*populationFactor(r)*territoryTaxFactor(r)*(1-Math.min(80,Math.max(0,r.autonomy||0))/200),0)*difficulty*(1+(ideas.tax||0))-troops/1100-payroll.pay-troopSupplyPremium(s,id))+offices.treasury+localEntityRevenue(s,id)+(ideas.treasury||0)-religiousTaxCost(s,id)-owned.reduce((n,r)=>n+(buildingModifiers(r).upkeep||0),0)-Math.max(0,Object.values(s.inventions?.[id]?.slots||{}).reduce((n,v)=>n+v-1,0))+(id===s.player&&s.difficulty==='travel'?20:0);
    f.food+=Math.round(owned.reduce((n,r)=>n+agriculturalProduction(s,r,r.food)+(buildingModifiers(r).food||0),0)*difficulty-troops/1200-owned.length*2+payroll.food)+offices.food+(ideas.food||0)+(id===s.player&&s.difficulty==='travel'?20:0);
    {const fu=formationUpkeepDelta(s,id);f.treasury-=Math.round(fu.treasury);f.food-=Math.round(fu.food)}
    f.stability=Math.max(0,Math.min(100,f.stability+offices.stability+(ideas.stability||0)+(s.month===1&&s.world.constitutionalOversight?.[id]?1:0)));
    const substitute=front.fieldPayroll(s,id,f.treasury,f.food,openingCash);
    if(substitute){
      f.treasury+=substitute;f.food-=3*substitute;
      if(id===s.player)log(s,'Emergency field pay · −'+(3*substitute)+' food / '+substitute+' gold saved','前线折粮付饷 · 耗粮 '+(3*substitute)+'，节省 '+substitute+' 金');
    }
    const relief=front.relief(s,id,f.food,f.treasury,true);
    if(relief){
      f.treasury-=relief.cost;f.food+=4;
      if(id===s.player)log(s,'Emergency grain at '+relief.where+' · −'+relief.cost+' gold / +4 food','驻军紧急购粮 · '+region(s,relief.where).name[1]+' · 金 −'+relief.cost+' / 粮 +4');
    }
    const returned=releaseSurplusRations(s,id,f.food,true);
    if(returned){
      f.food+=returned;
      if(id===s.player)log(s,'Garrisons returned '+returned+' surplus provisions.','驻军退回余粮 '+returned+' 份，保留行军口粮。');
    }
    const levy=front.requisition(s,id,f.food,null,true);
    if(levy&&id===s.player)log(s,`Emergency requisition at ${levy.where} · +${levy.food} food / −${levy.loyalty} loyalty`,`${region(s,levy.where).name[1]}紧急征粮 · 粮 +${levy.food} / 忠诚 −${levy.loyalty}`);
    const manpowerGain=regionalManpower(owned)-front.quarters(s,id,owned).labour+(ideas.manpower||0)+(id===s.player&&s.difficulty==='travel'?600:0);
    if(f.food<0)f.manpower=Math.max(0,f.manpower-Math.max(170,Math.ceil(Math.abs(f.food)*3)));
    else f.manpower+=f.treasury<=-50?Math.floor(manpowerGain*.25):manpowerGain;
    if(f.treasury<0){f.stability=Math.max(0,f.stability-3);s.armies.filter(a=>a.owner===id).forEach(a=>a.morale=Math.max(20,a.morale-4))}
    if(f.food<0){
      f.stability=Math.max(0,f.stability-3);
      for(const a of s.armies.filter(a=>a.owner===id&&a.men>0)){
        const losses=a.men-Math.max(1,Math.round(a.men*(f.food<=-50?.92:.96)));
        const carried=Number.isFinite(a.fieldRations)?Math.max(0,Math.floor(a.fieldRations)):0;
        const used=Math.min(carried,a.men);
        const protectedMen=Math.min(losses,Math.round(losses*used/a.men));
        a.men-=losses-protectedMen;
        if(used){
          a.fieldRations=carried-used;a.provisionsUsed=(a.provisionsUsed||0)+used;
          if(id===s.player&&protectedMen>0)log(s,`${a.name[0]} used carried rations to feed ${used.toLocaleString()} soldiers and avoided ${protectedMen.toLocaleString()} starvation losses.`,`${a.name[1]}消耗随军口粮供养${used.toLocaleString()}名士兵，避免了${protectedMen.toLocaleString()}人的缺粮减员。`);
        }
      }
    }
    if(id===s.player&&f.treasury<=-50&&!s.world.debtCrisisNotified){log(s,'Deep debt has stalled recruitment and weakened the army.','严重债务已拖慢兵源补充，并削弱军队。');s.world.debtCrisisNotified=true}
    if(id===s.player&&f.food<=-50&&!s.world.famineNotified){log(s,'Food shortages are draining manpower and increasing army losses.','粮食短缺正在消耗兵源并增加军队减员。');s.world.famineNotified=true}
    if(f.treasury>-50&&id===s.player)delete s.world.debtCrisisNotified;
    if(f.food>-50&&id===s.player)delete s.world.famineNotified;
    f.treasury=Math.max(-100,Math.round(f.treasury));f.food=Math.max(-100,Math.round(f.food));
    owned.forEach(r=>{r.loyalty=Math.max(0,Math.min(100,r.loyalty+Number(r.loyalty<60&&(r.localEntities||[]).some(t=>localTruce(s,r,t)))+({low:1,normal:0,high:-2}[f.tax])+(f.food<0?-2:0)+governorLoyaltyEffect(s,r.id)+(ideas.loyalty||0)+(buildingModifiers(r).loyalty||0)))});
    settleDisplacedFood(s,id,status);
    if(ideas.relations)for(const other of Object.keys(s.factions))if(other!==id&&other!=='rebels'){const key=[id,other].sort().join(':');s.relations[key]=Math.max(-100,Math.min(100,(s.relations[key]||0)+ideas.relations))}
  }
}

function shortestStep(s,start,goal,owner,force){
 const a=force||s.armies.find(x=>x.owner===owner&&x.region===start)||{men:4000};
 const result=findMarchPath(s,a,start,goal,{priority:s.factions[owner]?.food<20?'safest':'balanced',canEnter:(id,edge)=>{const controller=reportedControl(s,owner,id)?.owner,access=militaryAccessStatus(s,owner,id,controller??null);if(!charterExitAllowed(s,owner,edge.from,id)||!access.allowed||access.basis==='outpost_charter'&&id!==goal)return 'peace';if(edge.sea&&s.factions[owner]?.treasury<Math.max(2,8+(activeModifiers(s,owner).seaCost||0)))return 'transport';return true},estimateOptions:(from,edge)=>({roadBonus:buildingModifiers(region(s,from)).march||0,doctrine:activeModifiers(s,owner).march||0,formation:formationMarchDelta(s,a,edge,region(s,edge.to)?.terrain)})});
 return result.ok?result.nodes[1]||null:null;
}

// A cautious AI may consider one explicitly unauthorized transit through a
// reported neutral theater when every legal route to a current war target is
// blocked. Unknown control never counts as permission or a suitable breach.
function oneBreachStep(s,start,goal,owner){
  const queue=[{id:start,first:null,breach:null}],seen=new Set([start+':0']);
  while(queue.length){
    const path=queue.shift();
    if(path.id===goal)return {step:path.first,breach:path.breach};
    for(const edge of adjacent(path.id)){
      const reported=reportedControl(s,owner,edge.to)?.owner;
      const access=militaryAccessStatus(s,owner,edge.to,reported??null);
      if(!charterExitAllowed(s,owner,path.id,edge.to)||access.basis==='outpost_charter'&&edge.to!==goal)continue;
      if(access.basis==='unconfirmed')continue;
      const breach=access.allowed?path.breach:(!path.breach&&reported&&reported!==owner&&!isWar(s,owner,reported)?edge.to:null);
      if(!access.allowed&&!breach)continue;
      const key=edge.to+':'+Number(!!breach);
      if(seen.has(key))continue;
      seen.add(key);
      queue.push({id:edge.to,first:path.first||edge.to,breach});
    }
  }
  return null;
}

// AI uses its own reports and approximate sightings, never the real enemy roster.
// After two years, a numerical report fades gradually toward an uncertain prior.
export function estimatedStrength(s,observer,target){
 const k=s.knowledge?.[observer]?.[target],now=s.year*12+s.month,age=x=>now-((x.observationYear??x.year)*12+(x.observationMonth??x.month));
 const sightings=Object.values(k?.sightings||{}).filter(x=>isDeliveredReport(s,x)&&age(x)>=0&&age(x)<=24).length,prior=4000+Math.min(5,sightings)*1000;
 const reports=(k?.reports||[]).filter(x=>isDeliveredReport(s,x)&&x.kind==='strength'&&Number.isFinite(x.value)&&x.value>=0&&age(x)>=0).sort((a,b)=>age(a)-age(b));
 if(!reports.length)return prior;
 // Compare only observations from the newest month. Forwarded copies from the
 // same source family must not outvote independent contradictory evidence.
 const newestAge=age(reports[0]),families=new Map();
 for(const report of reports.filter(x=>age(x)===newestAge)){
  const origin=report.originSource||report.source, family=({official:'court',envoy:'court',audience:'court',exchange:'unknown'}[origin]||origin||'unknown');
  const values=families.get(family)||new Set();values.add(report.value);families.set(family,values);
 }
 const estimates=[...families.values()].map(values=>{const entries=[...values];return (Math.min(...entries)+Math.max(...entries))/2});
 const estimate=estimates.reduce((sum,value)=>sum+value,0)/estimates.length;
 const weight=Math.max(0,Math.min(1,1-(newestAge-24)/24));return Math.round(prior+(estimate-prior)*weight);
}
// Choose from this faction's own recent reports; a forwarded copy does not
// create another independent source. Missing names do not prove absence.
export function aiClaimantChoice(s,actor,target){
 const now=s.year*12+s.month,families=new Map();
 for(const report of s.knowledge?.[actor]?.[target]?.reports||[]){
  if(!isDeliveredReport(s,report)||report.kind!=='claimants'||!Array.isArray(report.leaders))continue;
  const age=now-((report.observationYear??report.year)*12+(report.observationMonth??report.month));if(!Number.isFinite(age)||age<0||age>24)continue;
  const ids=report.leaders.filter(id=>CHARACTER_CATALOG[id]);if(!ids.length)continue;
  const origin=report.originSource||report.source,family=({official:'court',envoy:'court',audience:'court',exchange:'unknown'}[origin]||origin||'unknown'),old=families.get(family);
  if(!old||age<old.age)families.set(family,{age,ids:new Set(ids)});else if(age===old.age)for(const id of ids)old.ids.add(id);
 }
 const scores=new Map();for(const {age,ids} of families.values())for(const id of ids)scores.set(id,(scores.get(id)||0)+(25-age)/25);
 return [...scores].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))[0]?.[0]||null;
}

function aiSupplyReliefStep(s,army,owner){
  const places=new Map(s.regions.map(place=>[place.id,place]));
  const fare=Math.max(2,8+(activeModifiers(s,owner).seaCost||0));
  const budget=Math.max(0,s.factions[owner]?.treasury||0);
  const maxSteps=['hard','expert'].includes(s.difficulty)?8:4;
  const queue=[{id:army.region,first:null,steps:0,months:0,seaCost:0,nodes:[army.region]}];
  let best=null;
  for(let expanded=0;queue.length&&expanded<1000;expanded++){
    queue.sort((a,b)=>a.months-b.months||a.seaCost-b.seaCost||a.steps-b.steps||a.id.localeCompare(b.id));
    const current=queue.shift();
    if(current.steps>=maxSteps)continue;
    for(const link of adjacent(current.id)){
      if(current.nodes.includes(link.to))continue;
      const place=places.get(link.to);
      if(!place||place.owner!==owner)continue;
      const first=current.first||link.to,steps=current.steps+1;
      const seaCost=current.seaCost+(link.sea?fare:0);
      if(seaCost>budget)continue;
      if(!previewMarch(s,army.id,first).ok)continue;
      const months=current.months+(link.sea?3:1)+Number(['hills','desert'].includes(place.terrain));
      const localLoad=s.armies.filter(unit=>unit.id!==army.id&&unit.owner===owner&&unit.region===place.id&&unit.men>0).reduce((sum,unit)=>sum+unit.men,army.men);
      if(place.administrativeStatus==='integrated'&&localLoad<=place.supply*1000&&armyExpeditionSupply(s,{...army,region:place.id}).status==='full'){
        if(!best||months<best.months||months===best.months&&seaCost<best.seaCost||months===best.months&&seaCost===best.seaCost&&place.supply>best.supply)best={first,months,seaCost,supply:place.supply};
      }
      if(steps<maxSteps&&(!best||months<best.months))queue.push({id:place.id,first,steps,months,seaCost,nodes:[...current.nodes,place.id]});
    }
  }
  return best?.first||null;
}

// Leave room for one ordinary levy and the coming quarter of projected losses.
// This is a spending limit, never a transfer to or from the treasury.
export function frontierReserve(s,owner){
  if(!imperiumOn(s)||!['hard','expert'].includes(s.difficulty)
    ||!['defend','stabilize','recover'].includes(s.world.strategicPlans?.[owner]?.goal)
    ||!s.wars.some(w=>w.includes(owner)))return 0;
  const balance=forecastEconomy(s,owner).treasury;
  return balance<0?24-3*balance:0;
}

// A single planning pass per court and month, before assigning operations.
// The set is transient. Only ordinary orders and paid purchases enter a save.
export function defendReportedFronts(s,owner,assigned=new Set()){
  const watch=new Set(),fronts=exposedFronts(s,owner);
  if(!fronts.length)return watch;
  const f=s.factions[owner],budget=forecastEconomy(s,owner);
  const lastHome=s.regions.filter(r=>r.owner===owner).length===1;
  // The combat supply multiplier already falls below one at 19 grain.
  // Start looking before losing a producing frontier, but do not drive the
  // garrison into debt for precautionary purchases.
  const urgent=f.food<20&&f.food+3*budget.food<10;
  const needFood=urgent||f.food+3*Math.min(0,budget.food)<20;
  let purchased=false,reinforced=false;
  for(const {guards,place,risk,men} of fronts){
    const kind=place.fort||lastHome?'guard':'defend';
    for(const guard of guards){
      if(assigned.has(guard.id))continue;
      if(guard.order?.kind!==kind&&!issueMilitaryOrder(s,guard.id,kind,null,owner).ok)continue;
      watch.add(guard.id);
    }
    const unit=guards[0];
    if(!watch.has(unit.id))continue;
    if(needFood&&!purchased){
      // Use the same reserve and prices as the player. Field purchases
      // already debited this month have reduced the available surplus.
      const seller=(place.localEntities||[]).filter(e=>e.type==='village'&&e.controller===owner
        &&localDiscoveryLevel(s,owner,e.id)>=3)
        .map(e=>({id:e.id,quote:villageFoodQuote(s,e.id,owner)}))
        .filter(x=>x.quote.ok&&(urgent||f.treasury-x.quote.treasury+2*Math.min(0,budget.treasury)>=0))
        .sort((a,b)=>a.quote.treasury/a.quote.food-b.quote.treasury/b.quote.food
          ||b.quote.food-a.quote.food||a.id.localeCompare(b.id))[0];
      if(seller)purchased=takeVillageFood(s,seller.id,owner).ok;
    }
    if(needFood||reinforced||men>=risk)continue;
    const quote=reinforcementQuote(s,unit.id,owner);
    const stationed=s.armies.filter(a=>a.owner===owner&&a.region===place.id&&!a.move).reduce((sum,a)=>sum+a.men,0);
    // Allow for the extra troops' upkeep as well as the immediate order.
    if(!quote.ok||stationed+quote.men>place.supply*1000||
      f.food-quote.food+Math.min(0,budget.food-1)*3<20||
      f.treasury-quote.treasury+Math.min(0,budget.treasury-1)*3<10)continue;
    reinforced=issueMilitaryOrder(s,unit.id,'reinforce',null,owner).ok;
  }
  return watch;
}

// An idle court can negotiate a one-theater patrol in response to reported
// mobilization. The courier is the durable decision record across save/load.
function considerFrontierPatrol(s,a,review,now){
  const owner=a.owner,f=s.factions[owner];
  if(!review||a.men<3000||a.morale<60||f.food<25||f.treasury<10||f.stability<50||
     s.wars.some(w=>w.includes(owner))||(s.world.lastUnauthorizedAttempt?.[owner]??-Infinity)+24>now||
     (s.borderIncidents||[]).some(i=>[i.attacker,i.defender].includes(owner)&&['open','protested'].includes(i.status)))return;
  const letters=s.world.agreementLetters||[];
  const last=letters.findLast(x=>x.actor===owner&&x.patrol);
  const recent=last&&now-(last.sent.year*12+last.sent.month)<36;
  if(recent){
    if(last.status!=='refused'||last.patrol.army!==a.id||last.patrol.origin!==a.region||
       last.patrol.reviewed||last.phase!=='delivered'||!last.delivered||now-(last.delivered.year*12+last.delivered.month)>2)return;
    last.patrol.reviewed=true;
  }else if(s.month%3!==0||strategicRoll(s,owner,903)>.35)return;
  for(const edge of adjacent(a.region)){
    if(edge.sea||edge.frontier||!charterExitAllowed(s,owner,a.region,edge.to))continue;
    const target=reportedControl(s,owner,edge.to)?.owner;
    const view=review.opportunities.find(x=>x.target===target);
    if(!view?.border||!PLAYABLE.includes(target)||view.relation>0||relation(s,owner,target)>0||view.allied||view.treaty||
       (!view.frontierSightings&&!view.knownWars)||militaryAccessStatus(s,owner,edge.to,target).allowed||
       isAllied(s,owner,target)||activeAgreement(s,owner,target,'non_aggression')||neutralityBlocksWar(s,owner,target))continue;
    const prior=letters.findLast(x=>x.type==='military_access'&&x.actor===owner&&x.target===target);
    if(recent){
      if(prior!==last||!last.access?.permittedTerritories?.includes(edge.to))continue;
      // One decision per reply. Friendly shifts or a newly signed pact cancel it.
      const risk=(s.difficulty==='expert' ? 0.42 : 0.22)
        +(view.relation<0 ? 0.15 : 0)+(view.personality==='conqueror' ? 0.1 : 0);
      if(strategicRoll(s,owner,904)<risk&&issueMilitaryOrder(s,a.id,'unauthorized_entry',edge.to,owner).ok){
        (s.world.lastUnauthorizedAttempt||={})[owner]=now;
        return true;
      }
      return;
    }
    if(prior&&(prior.status==='pending'||now-(prior.sent?.year*12+prior.sent?.month)<12))continue;
    const request=sendAgreementProposal(s,owner,target,'military_access',{access:{permittedParty:owner,permittedTerritories:[edge.to]}});
    if(request.ok){
      s.world.agreementLetters.find(x=>x.id===request.id).patrol={army:a.id,origin:a.region};
      return;
    }
  }
}

// Peaceful outposts use two separate permissions. A paid local invitation
// never authorizes a border crossing, and a treaty never grants a local post.
function southernOpportunity(s,owner){
 if(!s.eurasia||!['hard','expert'].includes(s.difficulty)||!SOUTHERN_COURTS.some(c=>c.id===owner)||
    s.wars.some(w=>w.includes(owner))||s.factions[owner].stability<50)return null;
 for(const source of s.armies){
  if(source.owner!==owner||source.men<1550||source.morale<60||source.move||source.siege||source.training||
     source.reorg||source.detachment||planControlled(s,source.id)||['active','paused'].includes(source.expedition?.status))continue;
  const home=region(s,source.region);
  if(!southernSeat(source.region)||home?.owner!==owner||home.administrativeStatus!=='integrated'||home.loyalty<50)continue;
  for(const edge of adjacent(home.id)){
   if(edge.sea||!southernSeat(edge.to))continue;
   const host=reportedControl(s,owner,edge.to)?.owner;
   if(!host||host===owner||host==='rebels'||!s.factions[host])continue;
   const site=region(s,edge.to)?.localEntities?.find(e=>e.procedural&&['strongman','tribe','microstate'].includes(e.type)&&
     localDiscoveryLevel(s,owner,e.id)>=3);
   if(!site)continue;
   const men=1250,pack=Math.floor((source.provisions||0)*men/source.men);
   // Diplomacy can proceed during the winter, but the launch check below
   // always quotes the current month, including closures and actual permits.
   for(let delay=0;delay<=5;delay++){
    const march=estimateMarchEdge({month:(s.month-1+delay)%12+1},{men},source.region,edge.to);
    if(march&&!march.blocked&&!march.winterWait&&march.food<=pack)return {site,source,host,men,pack};
   }
  }
 }
 return null;
}

// The guide leaves only after a physical delivery. Allow two further months
// for an introduction and the same five-month exit buffer as the guard.
function surveyTenure(s,delivery,onward){
 return delivery.arrivalAfter+localGuideMonths(region(s,onward))+2+5;
}

// A peacetime station needs a real second land leg beyond our own frontier.
// Rank the roads from reports, never from the unseen roster at the far end.
export function surveyPostOpportunity(s,owner){
 const f=s.factions[owner],now=s.year*12+s.month;
 if(s.dlc||!f||owner==='rebels'||!['hard','expert'].includes(s.difficulty)||
    f.food<28||f.stability<55||f.treasury<postDepartureFunds||s.wars.some(w=>w.includes(owner))||
    s.armies.some(a=>a.owner===owner&&fieldPost(a))||
    (s.borderIncidents||[]).some(i=>[i.attacker,i.defender].includes(owner)&&['open','protested'].includes(i.status)))return null;
 const staff=staffLimit(s,owner);
 if(staff.used>=staff.cap||staff.raised>=2)return null;
 const cash=diplomaticFunds(s,owner);
 const recent=(s.world.localGuideMissions||[]).filter(m=>m.actor===owner&&m.postFood&&now-(12*m.year+m.month)<24);
 const candidates=[];
 for(const source of s.armies){
  if(source.owner!==owner||source.men<4000||source.morale<65||source.move||source.siege||source.training||source.reorg||
     source.detachment||source.order?.source==='frontier_ai'||planControlled(s,source.id)||['active','paused'].includes(source.expedition?.status))continue;
  const home=region(s,source.region);
  if(home?.owner!==owner||home.administrativeStatus!=='integrated'||home.loyalty<55)continue;
  const men=Math.min(1250,source.men-3000),pack=Math.floor((source.provisions||0)*men/source.men);
  const cap=Math.ceil(men/1000*MARCH_CONFIG.provisionCapacityPerThousand);
  for(const edge of adjacent(home.id)){
   if(edge.sea)continue;
   const stop=region(s,edge.to),host=reportedControl(s,owner,edge.to)?.owner;
   if(!stop||!host||host===owner||host==='rebels'||!s.factions[host]||relation(s,owner,host)<0||
      !nonMilitaryAccessStatus(s,owner,edge.to,host,'civilian').allowed||
      !nonMilitaryAccessStatus(s,owner,edge.to,host,'commercial').allowed)continue;
   const onward=adjacent(stop.id).find(next=>!next.sea&&next.to!==home.id&&region(s,next.to)&&
    !s.regions.some(r=>r.owner===owner&&(r.id===next.to||adjacent(r.id).some(e=>!e.sea&&e.to===next.to)))&&
    !recent.some(m=>m.destination===next.to)&&
    nonMilitaryAccessStatus(s,owner,next.to,reportedControl(s,owner,next.to)?.owner??null,'civilian').allowed);
   if(!onward)continue;
   const march=estimateMarchEdge(s,{men},home.id,stop.id);
   if(!march||march.blocked||march.winterWait||march.food>Math.min(cap,pack+Math.max(1,home.supply||1)))continue;
   const delivery=firstCampDelivery(s,home.id,stop.id,march.months);
   if(!delivery||delivery.winterWait)continue;
   const tenure=surveyTenure(s,delivery,onward.to);
   const permit=militaryAccessStatus(s,owner,stop.id,host);
   if(permit.allowed&&!arrivalAccess(s,owner,stop.id,host,tenure-1,true).allowed)continue;
   const correspondence=(s.world.agreementLetters||[]).findLast(l=>l.actor===owner&&l.target===host&&l.type==='military_access');
   if(!permit.allowed&&correspondence&&correspondence.status!=='pending'&&now-(12*correspondence.sent.year+correspondence.sent.month)<12)continue;
   const known=(stop.localEntities||[]).filter(site=>localDiscoveryLevel(s,owner,site.id)>=3&&
     ['city_state','tribe','microstate','strongman'].includes(site.type));
   const markets=known.filter(e=>['city_state','microstate','tribe'].includes(e.type));
   for(const site of known){
    if(site.foothold||site.siege||site.controller!==site.id)continue;
    const leased=site.access?.[owner]>now;
    if(leased&&site.access[owner]-now<tenure)continue;
    const talking=site.pending?.actor===owner&&site.pending.proposal==='access';
    const needs=correspondence?.status==='pending'?postDepartureFunds:accessBudget(s,owner,host,stop.id);
    if(cash<needs+(leased||talking?0:8)&&!(leased&&correspondence?.status==='pending'))continue;
    // An unsolicited survey investment needs a market town, existing
    // trade, or several identified alternative courts along the same road.
    if(!leased){
     if(site.type!=='city_state'&&!(site.tradeRights?.[owner]>now)&&markets.length<4)continue;
     if(!talking&&cash<surveyBudget)continue;
     if(!talking&&!localContactQuote(s,site.id,owner,'access').ok)continue;
    }
    const score=(leased?100:talking?80:0)+(permit.allowed?40:0)+(site.tradeRights?.[owner]>now?20:0)-march.months;
    const tie=strategicRoll(s,owner+'/'+site.id,s.world.localGeneration?.seed||0);
    candidates.push({site,source,host,men,pack,surveyPost:onward.to,score:score+tie});
   }
  }
 }
 return candidates.sort((a,b)=>b.score-a.score||a.site.id.localeCompare(b.site.id))[0]||null;
}
const fieldPost=a=>a.expedition?.southernPost||a.expedition?.forwardPost||a.expedition?.surveyPost;
const postPlan=(s,owner)=>southernOpportunity(s,owner)||surveyPostOpportunity(s,owner);
const surveyBudget=70;
function surveyReserve(s,owner,plan){
 if(s.wars.some(w=>w.includes(owner)))return 0;
 // Reserve 45 for an operating station, plus the camp, delivery and
 // passage settlement while the two courts are still in talks.
 return plan?.surveyPost||s.armies.some(a=>a.owner===owner&&a.expedition?.surveyPost)?surveyBudget:0;
}
function focusReserve(s,owner){
 return surveyReserve(s,owner,surveyPostOpportunity(s,owner))||frontierReserve(s,owner);
}

// Camp, first depot shipment, two field deliveries and a ten-gold reserve.
const postDepartureFunds=8+4+2*3+10;
const passageOffer=standing=>Math.max(0,Math.ceil((AGREEMENT_TYPES.military_access.threshold-standing)/.8));
function accessBudget(s,owner,host,theater){
 if(militaryAccessStatus(s,owner,theater,host).allowed)return postDepartureFunds;
 const standing=relation(s,owner,host);
 const improvement=standing<10?10:0;
 // Start talks with enough for postage and the camp. Recheck the extra
 // eight for transport and contingency when the reply actually arrives.
 return 20+2+AGREEMENT_TYPES.military_access.cost+improvement+passageOffer(standing+(improvement?15:0));
}

// A move starts next month. Compare the current order with waiting a
// month, using the column's own march speed and departure delay.
function lastClearReturn(s,column,home){
 const back=previewMarch(s,column.id,home);
 if(!back.ok||back.winterWait||!passClosed(convoyDate(s,back.months+1).month,column.region,home))return 0;
 let months=back.months;
 while(months<12&&passClosed(convoyDate(s,months+1).month,column.region,home))months++;
 return months;
}

// Assess a bid without reading the host's private stocks. At an agreed
// staging stop a large column may need two monthly batches to feed even
// one full march month. Wait at most once, only after a successful bid.
function seekMarchRations(s,a,march,reserve,staging=false){
 const owner=a.owner;
 const toll=march.frontierCost.treasury+(march.sea?march.seaCost:0);
 const available=diplomaticFunds(s,owner)-reserve-toll-10;
 if(available<CAMP_RATION_PRICE||!campRationQuote(s,owner,a.id).ok)return false;
 const gap=batches=>projectMarchRations(a.men,a.provisions??0,(a.fieldRations??0)+batches*RATION_SOLDIER_MONTHS,
   march.provisionCost,march.months).shortfall;
 const current=gap(0);
 if(!current)return false;
 const one=gap(1),now=s.year*12+s.month;
 const wait=staging&&one>0&&available>=2*CAMP_RATION_PRICE&&a.campPurchaseMonth!==now-1&&
    (a.fieldRations||0)+RATION_SOLDIER_MONTHS<=a.men*6&&gap(2)<one&&
    !march.winterWait&&canDelayAtDepot(s,a);
 if(one===current&&!wait)return false;
 return buyCampRations(s,owner,a.id).ok&&wait;
}

// Project the entire remaining itinerary one month later, including
// seasonal closures, freight costs and the arrival date of each permit.
function canDelayAtDepot(s,a){
 const {nodes,nextIndex,destination}=a.expedition;
 const host=reportedControl(s,a.owner,a.region)?.owner;
 if(!host||!arrivalAccess(s,a.owner,a.region,host,1,false).allowed)return false;
 const later=convoyDate(s,1),tail=nodes.slice(nextIndex-1);
 const route=planRoutes(later,a.id,destination).routes.find(r=>r.nodes.length===tail.length&&r.nodes.every((id,i)=>id===tail[i]));
 if(!route||!['legal','treaty','supply_risk'].includes(route.status)||route.brief.marchSupply.legs.some(l=>l.winterWait))return false;
 return diplomaticFunds(s,a.owner)-frontierReserve(s,a.owner)>=route.seaCost+route.frontierCost.treasury+2*CAMP_RATION_PRICE+10;
}

function provisionStagingStop(s,a){
 const order=a.expedition,next=order.nodes[order.nextIndex];
 if(!order.stagingAutoLoad?.includes(a.region)||a.expeditionSupply?.status==='cut_off'||planControlled(s,a.id))return false;
 const march=previewMarch(s,a.id,next);
 if(!march.ok||!march.reportedOwner||march.unauthorized||(!march.hostile&&
    !arrivalAccess(s,a.owner,next,march.reportedOwner,march.months,next===order.destination).allowed))return false;
 return seekMarchRations(s,a,march,frontierReserve(s,a.owner),true);
}

// Draw available stores first. A departing column can then bid for one
// real local batch, subject to the same trade rights and vendor reserve as
// a player. Keep passage costs and outstanding commitments ring-fenced.
function provisionWithdrawal(s,a,march,reserve=0){
 if(!march.ok||march.unauthorized||march.hostile)return;
 const owner=a.owner;
 let need=march.provisionCost-(a.provisions??0);
 for(const site of region(s,a.region).localEntities||[]){
  if(!(need>0))break;
  if(site.foothold?.owner!==owner)continue;
  const q=footholdRationLoadQuote(s,site.id,a.id,owner);
  if(!q.ok)continue;
  const loaded=loadArmyAtFoothold(s,site.id,a.id,Math.min(need,q.max),owner);
  if(loaded.ok)need-=loaded.loaded;
 }
 if(need>0)seekMarchRations(s,a,march,reserve);
}

function manageFieldPost(s,owner,reserved,opportunity){
 const now=s.year*12+s.month,f=s.factions[owner];
 const column=s.armies.find(a=>a.owner===owner&&a.men>0&&fieldPost(a));
 if(column){
  const order=column.expedition,home=order.nodes[0],id=order.localObjectiveId;
  const release=()=>{delete order.southernPost;delete order.forwardPost;delete order.surveyPost;delete order.postSource};
  if(order.status==='cancelled'){release();return}
  if(column.move||column.siege||column.reorg||reserved.has(column.id)||planControlled(s,column.id))return;
  if(column.region!==order.destination){release();return}
  const site=localEntity(s,id),host=reportedControl(s,owner,column.region)?.owner;
  const remain=(site?.access?.[owner]??-Infinity)-now;
  const winter=lastClearReturn(s,column,home);
  const base=site?.foothold,foodNeeded=winter*Math.ceil(column.men/5000);
  const stored=base?.owner===owner?base.stockFood+(base.shipments||[]).filter(c=>!c.blockedMonths&&c.remaining<=1).reduce((sum,c)=>sum+c.food,0):0;
  const shortfall=Math.max(0,foodNeeded-stored);
  // A partially filled camp may need a top-up even while ordinary
  // replenishment would wait. Pay the live route price before the snow.
  const quote=shortfall&&base?.level?footholdShipmentQuote(s,id,owner,shortfall):null;
  const underfunded=shortfall>0&&(f.food<8+shortfall||(quote?
    !quote.ok||quote.route.winterWait||f.treasury<8+quote.route.treasury:
    f.treasury<12));
  const survey=order.surveyPost;
  const withdraw=order.forwardPost?
    !isWar(s,owner,reportedControl(s,owner,order.forwardPost)?.owner)||isWar(s,owner,host)||region(s,home)?.owner!==owner:
    s.wars.some(w=>w.includes(owner))||survey&&(region(s,home)?.owner!==owner||
      !nonMilitaryAccessStatus(s,owner,column.region,host,'commercial').allowed);
  if(!site||!host||underfunded||remain<=Math.max(5,winter+1)||!arrivalAccess(s,owner,column.region,host,Math.max(4,winter+1),true).allowed||
     f.treasury<10||f.food<8||withdraw||column.men<1000||site?.foothold&&site.foothold.owner!==owner){
   if(region(s,home)?.owner!==owner)return;
   provisionWithdrawal(s,column,previewMarch(s,column.id,home));
   if(issueMilitaryOrder(s,column.id,'move',home,owner).ok){
    if(site?.foothold?.owner===owner)abandonFoothold(s,id,owner);
    reserved.add(column.id);
   }
   return;
  }
  reserved.add(column.id);
  if(pendingTownReturn(s,owner,id))return;
  if(!site?.foothold&&f.treasury>=16&&f.food>=12)startFoothold(s,id,owner);
  if(quote?.ok)stockFoothold(s,id,owner,shortfall);
  else if(base?.owner===owner&&base.level>0&&!base.shipments?.length&&f.food>=12&&f.treasury>=12){
   // Cover the guard during a courier round trip and leave a load for the
   // field column. Dispatch before stocks run dry, counting actual cargo.
   const replenish=order.forwardPost||survey;
   const load=replenish?Math.min((survey?12:8)-base.stockFood,f.food-8):4;
   if(!base.stockFood||replenish&&base.stockFood<=3&&load>=4){
    const shipment=replenish&&footholdShipmentQuote(s,id,owner,load);
    if(!replenish||shipment.ok&&f.treasury-shipment.route.treasury>=10&&
       (!survey||shipment.route.months<remain-5))stockFoothold(s,id,owner,load);
   }
  }
  return;
 }
 if(f.food<24||f.treasury<20)return;
 if(!opportunity||s.wars.some(w=>w.includes(owner)))return;
 const {site,source,host}=opportunity;
 if(reserved.has(source.id)||source.move||source.siege||source.reorg||planControlled(s,source.id))return;
 if(!(site.access?.[owner]>now+6)){
  const budget=accessBudget(s,owner,host,site.theater);
  if(f.treasury>=budget+8&&localContactQuote(s,site.id,owner,'access').ok)offerLocalContact(s,site.id,owner,'access');
  return;
 }
 const access=militaryAccessStatus(s,owner,site.theater,host);
 if(!access.allowed){
  const standing=relation(s,owner,host);
  if(standing<0||(s.world.agreementLetters||[]).some(l=>l.actor===owner&&l.target===host&&
     (l.status==='pending'||l.type==='military_access'&&now-(l.sent.year*12+l.sent.month)<12)))return;
  if(standing<10){
   if(f.treasury>=accessBudget(s,owner,host,site.theater))diplomacy(s,owner,host,'improve');
   return;
  }
  const compensation=passageOffer(standing);
  if(f.treasury>=accessBudget(s,owner,host,site.theater)&&site.access[owner]>now+11)
   sendAgreementProposal(s,owner,host,'military_access',{access:{permittedParty:owner,permittedTerritories:[site.theater]},compensation});
  return;
 }
 if(['war','unconfirmed','outpost_charter'].includes(access.basis))return;
 dispatchPost(s,owner,opportunity);
}

// Quote the same opening load as the movement tick. A detail and its parent
// leave on different dates, but must be affordable from today's one granary.
function departureLoad(s,unit,food,months){
 return marchLoad(s,{...unit,move:{elapsed:0,remaining:months}},
   Math.ceil(unit.men/1000*MARCH_CONFIG.provisionCapacityPerThousand),monthlyMarchRations(food,months));
}

function fundedPostPair(s,detail,main,guardFood,guardMonths,mainFood,mainMonths,fees){
 const load=departureLoad(s,detail,guardFood,guardMonths);
 const later=departureLoad(s,main,mainFood,mainMonths);
 return guardFood<=detail.provisions+load&&mainFood<=main.provisions+later&&
   s.factions[main.owner].food-fees-load-later>=24;
}

function dispatchPost(s,owner,{site,source,host,men,pack,surveyPost},target=null){
 const now=s.year*12+s.month,f=s.factions[owner];
 // Quote the smaller column before taking troops from the home guard.
 const preview={...source,id:'prospective-column',men,provisions:pack,detachment:true};
 const parent={...source,men:source.men-men,provisions:source.provisions-pack};
 const view={...s,armies:[...s.armies.filter(a=>a!==source),parent,preview]};
 const march=previewMarch(view,preview.id,site.theater);
 if(!march.ok||march.winterWait)return;
 if(target){
  const main=previewMarch(view,source.id,site.theater);
  if(!main.ok||!fundedPostPair(view,preview,parent,march.provisionCost,march.months,
     main.provisionCost,main.months,march.frontierCost.food+main.frontierCost.food))return false;
 }else if(march.provisionCost>pack+(surveyPost?departureLoad(view,preview,march.provisionCost,march.months):0))return;
 if(f.treasury<postDepartureFunds+march.frontierCost.treasury||
    site.access[owner]<=now+march.months+5||
    !arrivalAccess(s,owner,site.theater,host,march.months+5,true).allowed)return;
 const firstDelivery=firstCampDelivery(s,source.region,site.theater,march.months);
 if(!firstDelivery||firstDelivery.winterWait)return;
 if(surveyPost){
  const tenure=surveyTenure(s,firstDelivery,surveyPost);
  if(site.access[owner]-now<tenure||!arrivalAccess(s,owner,site.theater,host,tenure-1,true).allowed)return;
 }
 const direct=planRoutes(view,preview.id,site.theater).routes?.find(r=>r.nodes.length===2);
 if(!direct||!['legal','treaty','supply_risk'].includes(direct.status)||
    !['legal','treaty'].includes(direct.legs[0]?.status))return;
 const result=detachForCourt(s,owner,source.id,men);
 if(!result.ok)return;
 const launch=startExpedition(s,result.id,[source.region,site.theater],owner,{localObjectiveId:site.id});
 if(launch.ok){
  if(target||surveyPost){
   if(target)launch.expedition.forwardPost=target;
   else launch.expedition.surveyPost=surveyPost;
   launch.expedition.postSource=source.id;
  }
  else launch.expedition.southernPost=true;
  army(s,result.id).landSupplyPlan={reserveMonths:1,paused:false};
 }
 return launch.ok;
}

// A field post needs an identified local ruler as well as a viable land
// road to a reported enemy. Plan from home, without a free garrison or scout.
function prepareForwardPost(s,source,roads,reserve){
 const owner=source.owner,home=region(s,source.region),f=s.factions[owner],now=s.year*12+s.month;
 // Keep a campaign-sized force at home. A regional court can send
 // a smaller detail down to the actual 1,000-person camp minimum.
 const men=Math.min(1250,source.men-3000);
 if(s.dlc||source.detachment||source.training||men<1000||source.morale<65||
    home.administrativeStatus!=='integrated'||home.loyalty<50||f.stability<50||f.food<32)return false;
 const staff=staffLimit(s,owner);
 if(staff.used>=staff.cap||staff.raised>=2)return false;
 const pack=Math.floor((source.provisions||0)*men/source.men);
 const letters=(s.world.agreementLetters||[]).filter(l=>l.actor===owner);
 const cash=diplomaticFunds(s,owner)-reserve;
 for(const road of roads.sort((a,b)=>a.score-b.score)){
  const first=road.legs[0],host=first.reportedOwner;
  if(host===owner||f.food<24+road.frontierCost.food)continue;
  const candidates=region(s,first.to).localEntities?.filter(site=>
   ['city_state','tribe','microstate','strongman'].includes(site.type)&&
   localDiscoveryLevel(s,owner,site.id)>=3&&!site.foothold);
  if(!candidates?.length)continue;
  const plan=assessExpeditionRoad(s,source,road);
  if(!plan)continue;
  const cost=postDepartureFunds+road.frontierCost.treasury+plan.cost;
  if(cash<cost)continue;
  const march=estimateMarchEdge(s,{men},home.id,first.to);
  const main=estimateMarchEdge(s,{men:source.men-men},home.id,first.to);
  if(!march||march.blocked||!main||main.blocked||!fundedPostPair(s,
    {...source,men,provisions:pack},{...source,men:source.men-men,provisions:source.provisions-pack},
    march.food,march.months,main.food,main.months,
    road.frontierCost.food+(first.frontier?marchBudget(s,owner).frontierCost.food:0)))continue;
  for(const site of candidates){
   if(site.pending?.actor===owner&&site.pending.proposal==='access')return true;
   if(!(site.access?.[owner]>now)){
    const quote=localContactQuote(s,site.id,owner,'access');
    if(quote.ok&&cash>=cost+quote.cost&&offerLocalContact(s,site.id,owner,'access').ok)return true;
    continue;
   }
   if(site.access[owner]<=now+4*plan.requests.length+march.months+6)continue;
   const permit=plan.requests.find(req=>req.target===host);
   if(permit){
    const pending=letters.find(l=>l.target===host&&l.status==='pending');
    if(pending)return pending.type==='military_access'&&pending.access?.permittedParty===owner&&
      permit.territories.every(id=>pending.access.permittedTerritories?.includes(id));
    if(letters.some(l=>l.type==='military_access'&&l.status==='pending'))continue;
    if(sendAgreementProposal(s,owner,host,'military_access',{
      access:{permittedParty:owner,permittedTerritories:permit.territories},compensation:permit.compensation
    }).ok)return true;
    continue;
   }
   if(dispatchPost(s,owner,{site,source,host,men,pack},road.nodes.at(-1)))return true;
  }
 }
 return false;
}

// Only issue real diplomatic and field orders against reported border targets.
// After the command contest is resolved, the strategic AI may pursue
// other capitals. Leave orders and ongoing sieges under local command.
const romanFrontActive=(s,owner)=>!s.victory&&!s.defeat&&['caesar','senate'].includes(owner)&&front.civil(s,'senate','caesar');
// Track quiet fronts by war, including years before the common era. A
// new declaration, battle, siege or invasion restarts negotiations.
export function reviewQuietFronts(s){
 const w=s.paths;if(!w||!imperiumOn(s))return;
 const now=s.year*12+s.month,reviews={};
 for(const [a,b] of s.wars){
  if(!w.nations[a]||!w.nations[b]||front.civil(s,a,b))continue;
  const k=pair(a,b),generation=s.world.warGenerations?.[k]||0;
  const old=w.quietFronts?.[k];
  const active=(s.battles||[]).some(t=>t.year===s.year&&t.month===s.month&&
   pair(t.attacker?.owner,t.defender?.owner)===k)||
   s.armies.some(u=>u.men>0&&(u.owner===a||u.owner===b)&&
    [u.region,u.move?.to,u.siege?.region].some(place=>place&&region(s,place)?.owner===(u.owner===a?b:a)));
  reviews[k]=!active&&old?.generation===generation&&old.since<=now?old:{since:now,generation};
 }
 w.quietFronts=reviews;
}
export function quietFront(s,a,b){
 const k=pair(a,b),r=s.paths?.quietFronts?.[k],now=s.year*12+s.month;
 return !!r&&imperiumOn(s)&&isWar(s,a,b)&&!front.civil(s,a,b)&&r.generation===(s.world.warGenerations?.[k]||0)&&
  now-s.paths.start>=120&&now-r.since>=36;
}
export function rebuildingRelations(s,owner,target){
 const now=s.year*12+s.month,peace=s.paths?.nations[owner]?.recentPeace;
 if((peace?.[target]??-Infinity)>now)return true;
 // A Roman ceasefire also needs demobilisation and a year of stable
 // government. Do not launch a discretionary new campaign during recovery.
 const rival=owner==='senate'?'caesar':owner==='caesar'?'senate':null;
 if(!rival||isWar(s,owner,rival)||s.victory||s.defeat||s.peacefulVictory)return false;
 // A province may only regain legitimacy at the end of an armistice.
 // Keep the six-month relief cycle and the following year free from
 // discretionary expansion. Defensive calls and player orders still apply.
 const relief=s.front?.reliefDate?.[owner];
 return (peace?.[rival]??-Infinity)>now||Number.isInteger(relief)&&relief<=now&&now-relief<18;
}
// Media and Shanshan are separated by an eight-month caravan leg, not
// an edge in the ordinary march graph. Assemble one legal column at a time.
export function stageCaravan(s,owner,available,reserved){
 if(s.eurasia)return false;
 const w=s.paths,n=w?.nations?.[owner],f=s.factions[owner];
 if(n?.goal!==2||n.progress[2]<60||w.time-w.start<72||f.food<45||f.treasury<38||
    !w.seats.shanshan||!w.seats.han||s.simPeace||!available.length)return false;
 const east=new Set(['shanshanOasis','hanHexi','hanGuanzhong','hanHenan','hanShu']);
 const from=east.has(w.seats[owner])?'shanshanOasis':'media',to=from==='media'?'shanshanOasis':'media';
 if(reserved.has(from)||reserved.has(to)||reportedControl(s,owner,from)?.owner!==owner||
    s.armies.some(a=>a.owner===owner&&a.move?.caravan))return false;
 const report=reportedControl(s,owner,to),target=report?.owner;
 if(!report||(!report.own&&s.year*12+s.month-(report.year*12+report.month)>24)){
  // Reconnaissance uses the same delayed, fallible report as a player.
  if(s.month%6===0)requestControlReport(s,to,owner);
  if(!report)return false;
 }
 if(!target||!s.factions[target]||isAllied(s,owner,target)||(!isWar(s,owner,target)&&rebuildingRelations(s,owner,target)))return false;
 const arrived=s.armies.filter(a=>a.owner===owner&&a.men>0&&east.has(a.region)===east.has(to));
 if(arrived.filter(a=>a.men>=2400).length>=2||arrived.reduce((t,a)=>t+a.men,0)>=10000)return false;
 const columns=available.filter(a=>a.owner===owner&&!a.move&&!a.siege&&!a.reorg&&!a.order&&
    a.men>=2400&&a.expeditionSupply?.status!=='cut_off'&&east.has(a.region)===east.has(from))
    .sort((a,b)=>Number(b.region===from)-Number(a.region===from)||b.men-a.men);
 for(const a of columns){
  if(a.morale<50){
   if(reportedControl(s,owner,a.region)?.owner!==owner)continue;
   if(!issueMilitaryOrder(s,a.id,'rally',null,owner).ok)continue;
   if(a.morale<50)return true;
  }
  if(a.region===from&&a.men<7800&&f.treasury>=85&&f.food>=60&&
     issueMilitaryOrder(s,a.id,'reinforce',null,owner).ok){
   reserved.add(from);return true;
  }
  if(a.region!==from){
   const next=shortestStep(s,a.region,from,owner,a);
   if(!next||reserved.has(next)||reportedControl(s,owner,next)?.owner!==owner)continue;
   if(!issueMilitaryOrder(s,a.id,'move',next,owner).ok)continue;
   reserved.add(next);
  }else{
   if(target!==owner&&!isWar(s,owner,target)){
    if(f.stability<45||f.legitimacy<20||!diplomacy(s,owner,target,'war'))return false;
   }
   if(pathAction(s,owner,'passage',a.id,to)!=='ok')return false;
   reserved.add(to);
  }
  return true;
 }
 return false;
}
// Re-enter contested capitals through the normal march and battle system.
// A hostile garrison may survive the loss of its last province. No border
// with its former kingdom remains for the offensive planner to target.
export function relieveSeat(s,owner,available,reserved){
 for(const id of Object.values(s.paths.seats)){
  if(reserved.has(id)||region(s,id)?.owner!==owner||
     !s.armies.some(a=>a.region===id&&a.men>0&&!a.move&&a.owner!==owner&&isWar(s,owner,a.owner))||
     s.armies.some(a=>a.owner===owner&&a.move?.to===id))continue;
  const troops=available.filter(a=>a.owner===owner&&a.region!==id&&a.men>=2400&&!a.move&&!a.siege&&!a.order&&
    !a.reorg&&a.expeditionSupply?.status!=='cut_off');
  const close=a=>Number(adjacent(a.region).some(e=>e.to===id));
  for(const a of troops.sort((a,b)=>close(b)-close(a)||b.men-a.men)){
   const step=shortestStep(s,a.region,id,owner,a);
   if(!step||reserved.has(step)||reportedControl(s,owner,step)?.owner!==owner)continue;
   if(a.morale<42){
    const f=s.factions[owner];
    if(f.treasury<25||f.food<30)continue;
    return issueMilitaryOrder(s,a.id,'rally',null,owner).ok;
   }
   if(!issueMilitaryOrder(s,a.id,'move',step,owner).ok)continue;
   reserved.add(step);
   return true;
  }
 }
 return false;
}
function pursueSeats(s,owner,available,reserved){
 const paths=s.paths,n=paths?.nations[owner],f=s.factions[owner];
 if(!imperiumOn(s)||n?.goal!==2||paths.time-paths.start<36||f.food<25||!available.length)return;
 const mature=paths.time-paths.start>=60&&n.progress[2]>=30;
 if(!mature&&(f.treasury<20||available.length<2))return;
 if(mature&&n.progress[2]>=60){
  relieveSeat(s,owner,available,reserved);
  if(f.treasury>=50)for(const a of available){
   if(a.order||a.move||a.expeditionSupply?.status!=='cut_off'||a.men<2400||
      !(a.region==='media'||a.region==='shanshanOasis'||a.region.startsWith('han')))continue;
   // One local purchase per army; stock and gold are checked on each order.
   if((a.fieldRations||0)<a.men&&f.treasury>=50)pathAction(s,owner,'fieldMill',a.id,a.region);
  }
 }
 if(mature&&f.treasury>=60&&f.food>=42){
  // Old armies can otherwise remain below the march threshold indefinitely.
  // Rally a single field column, using the normal paid command.
  const tired=available.filter(a=>!a.order&&!a.move&&a.morale<50&&a.expeditionSupply?.status!=='cut_off'&&
    reportedControl(s,owner,a.region)?.owner===owner&&
    adjacent(a.region).some(e=>isWar(s,owner,reportedControl(s,owner,e.to)?.owner)))
    .sort((a,b)=>b.men-a.men)[0];
  if(tired)issueMilitaryOrder(s,tired.id,'rally',null,owner);
 }
 if(mature)stageCaravan(s,owner,available,reserved);
 const seats=Object.values(paths.seats);
 const borders=new Map();
 for(const r of s.regions.filter(r=>r.owner===owner)){
  for(const edge of adjacent(r.id)){
   const target=reportedControl(s,owner,edge.to)?.owner;
   if(target&&target!==owner&&s.factions[target]&&!reserved.has(edge.to))borders.set(edge.to,target);
  }
 }
 const priority=([key,k])=>Number(isWar(s,owner,k))*5+Number(seats.includes(key))*3-Number(isAllied(s,owner,k))*2;
 const choices=[...borders].sort((a,b)=>priority(b)-priority(a));
 const objective=choices.find(([key,k])=>seats.includes(key)&&isWar(s,owner,k))||choices.find(([,k])=>isWar(s,owner,k));
 if(!objective){
  if(s.month%4||f.stability<45||f.legitimacy<20||f.treasury<20)return;
  const candidate=choices.find(([,target])=>target!=='rebels'&&!rebuildingRelations(s,owner,target)&&available.reduce((a,b)=>a+b.men,0)>estimatedStrength(s,owner,target)*1.3);
  if(!candidate)return;
  const target=candidate[1];
  if(isAllied(s,owner,target)){
   if(n.progress[2]>=70)diplomacy(s,owner,target,'break');
   return;
  }
  diplomacy(s,owner,target,'war');return;
 }
 // An inaccessible front must not monopolize both columns. Use only
 // reported targets and legal routes. Preserve planned and joint orders.
 const objectives=mature?choices.filter(([,rival])=>isWar(s,owner,rival)).slice(0,4):[objective];
 const troops=available.filter(a=>a.order?.source!=='frontier_ai'&&a.expeditionSupply?.status!=='cut_off'&&a.morale>=42);
 let sent=0;
 for(const [goal] of objectives){
  const cost=a=>Number(adjacent(a.region).some(x=>x.to===goal));
  for(const a of troops.sort((a,b)=>(mature?cost(b)-cost(a):0)||b.men-a.men)){
   if(a.move||reserved.has(goal))continue;
   const next=shortestStep(s,a.region,goal,owner,a);
   if(!next||reserved.has(next))continue;
   if(issueMilitaryOrder(s,a.id,'move',next,owner).ok){
    reserved.add(next);
    if(++sent>=2)return;
   }
  }
 }
}
// A smaller detachment gets help after two months. Give a field army
// four months to restore its supply before recalling it. Seek the
// nearest home theater over the public graph, without inspecting foreign
// ownership. Each order covers one leg so new reports can change the route.
export function recoverExpedition(s,a,reserve=0){
 const owner=a.owner,order=a.expedition,supply=a.expeditionSupply;
 if(!s.eurasia||!['hard','expert'].includes(s.difficulty)||owner==='rebels'||a.men<=0||
    a.move||a.siege||a.reorg||planControlled(s,a.id)||a.order?.source==='frontier_ai'||
    !order||order.southernPost||order.localObjectiveId)return false;
 const resuming=order.returning===true&&order.status==='paused'&&['permission','supply'].includes(order.reason);
 // Ordinary field AI may already have fallen back one or more stops
 // along the itinerary. Do not revive an unrelated past expedition.
 if(!resuming&&(order.status!=='completed'||!order.nodes?.includes(a.region)))return false;
 if(a.order)return false;
 // Fresh supplies can avert a withdrawal. Once the return starts, they
 // sustain the march instead of cancelling it one station short of home.
 // March provisions do not feed a stationary army. Preserve them for
 // movement once prolonged isolation rules out waiting for a convoy.
 const grace=a.men>1200||a.provisions>0?4:2;
 if(!order.returning&&(supply?.status!=='cut_off'||!(supply.strainMonths>=grace)||
    a.landSupplyCargo?.shipments?.length||a.seaSupplyCargo?.shipments?.length))return false;
 const here=reportedControl(s,owner,a.region)?.owner;
 if(!here||here===owner||isWar(s,owner,here))return false;
 // An adequately funded column can wait through a field scout's journey.
 // An arrival still gets a tactical review before a forced withdrawal.
 const justArrived=order.finished?.year*12+order.finished?.month===s.year*12+s.month;
 if(order.advance?.staffed&&a.morale>=40&&a.men>2200&&(supply.strainMonths<14||justArrived)&&
    diplomaticFunds(s,owner)-reserve>75&&militaryAccessStatus(s,owner,a.region,here).allowed)return false;
 if(!order.returning&&a.men>1200&&canAwaitRelief(s,a,reserve))return false;
 const home=new Set(s.regions.filter(r=>r.owner===owner&&r.administrativeStatus!=='occupied').map(r=>r.id));
 if(!home.size)return false;
 const sites=new Set(s.regions.map(r=>r.id)),queue=[a.region],seen=new Set(queue);
 let destination;
 for(const id of queue){
  if(home.has(id)){destination=id;break}
  for(const {to} of adjacent(id)){
   if(seen.has(to)||!sites.has(to)||isWar(s,owner,reportedControl(s,owner,to)?.owner))continue;
   seen.add(to);queue.push(to);
  }
 }
 if(!destination)return false;
 const route=planRoutes(s,a.id,destination).routes.find(r=>r.legs.every(l=>!isWar(s,owner,l.reportedOwner)));
 if(!route)return false;
 const acted=orderExpeditionReturn(s,a,route,reserve);
 // A stalled column can buy a real surplus while its permit still
 // covers the camp. Keep the diplomatic reserve and continue seeking
 // passage even when carried rations cover the next supply review.
 if(!a.move&&supply?.status==='cut_off'&&!a.landSupplyCargo?.shipments?.length&&
    !a.seaSupplyCargo?.shipments?.length&&(a.fieldRations||0)<a.men&&
    diplomaticFunds(s,owner)-reserve>=CAMP_RATION_PRICE+40&&buyCampRations(s,owner,a.id).ok){
  order.returning=true;
  return true;
 }
 return acted;
}
// While waiting on a return route, use only a recent, delivered sighting
// to prepare talks with the next two courts. Never spend against a sealed
// answer or work around the separate cooldown for a refused application.
function prepareReturnTalks(s,a,route,reserve){
 const owner=a.owner,order=a.expedition,now=s.year*12+s.month;
 if(!order.returning||a.move||diplomaticFunds(s,owner)-reserve<60)return false;
 const previous=order.outreach;
 if(previous&&now-previous.month<2)return false;
 const count=previous&&now-previous.start<12?previous.count:0;
 if(count>=4)return false;
 for(const leg of route.legs.slice(0,2)){
  const target=leg.reportedOwner;
  if(!target||target===owner||leg.status!=='requires_permission')continue;
  const report=reportedControl(s,owner,leg.to);
  const age=now-(report?.year*12+report?.month);
  if(report?.owner!==target||!Number.isInteger(age)||age<0||age>12)continue;
  const letters=s.world.agreementLetters||[];
  if(letters.some(l=>l.actor===owner&&l.target===target&&l.status==='pending'))continue;
  const prior=letters.findLast(l=>l.actor===owner&&l.target===target&&l.type==='military_access');
  if(prior?.status==='refused'||prior?.abandonedUntil>now)continue;
  const threshold=AGREEMENT_TYPES.military_access.threshold+Math.max(0,100-(s.diplomaticCredibility?.[owner]??100))*.4;
  if(knownRelation(s,owner,target)>=threshold||!diplomacy(s,owner,target,'improve'))continue;
  order.outreach={month:now,start:count?previous.start:now,count:count+1};
  return true;
 }
 return false;
}

function orderExpeditionReturn(s,a,route,reserve){
 const owner=a.owner;
 const first=route.legs[0],target=first.reportedOwner,now=s.year*12+s.month;
 if(a.expedition.outreach?.month===now)return false;
 if(target&&['legal','treaty'].includes(first.status)){
  provisionWithdrawal(s,a,previewMarch(s,a.id,first.to),reserve);
  const move=startExpedition(s,a.id,[a.region,first.to],owner);
  if(move.ok)move.expedition.returning=true;
  return move.ok;
 }
 return seekRoadPassage(s,a,route,reserve,true);
}

function deliveredForPassage(s,owner,id,age){
 const now=s.year*12+s.month;
 return reportedControl(s,owner,id)?.source==='travelers'&&s.controlScouts?.some(op=>{
  if(op.status!=='complete'||op.actor!==owner||op.region!==id)return false;
  const since=now-(op.resolvedYear*12+op.resolvedMonth);
  return since>=0&&since<=24&&since<=age&&op.year*12+op.month<=now-age;
 });
}

function seekRoadPassage(s,a,route,reserve,returning){
 const owner=a.owner,first=route.legs[0],target=first.reportedOwner,now=s.year*12+s.month;
 const cash=diplomaticFunds(s,owner)-reserve;
 const last=(s.world.agreementLetters||[]).findLast(l=>l.actor===owner&&l.target===target&&l.type==='military_access');
 const waiting=last&&(last.status==='pending'||now-(last.sent.year*12+last.sent.month)<6);
 // Losing any stop invalidates the entire permit. Verify each old report.
 for(const leg of route.legs){
  if(leg!==first&&(!target||leg.reportedOwner!==target||leg.status!=='requires_permission'))continue;
  const report=reportedControl(s,owner,leg.to);
  const age=now-(report?.year*12+report?.month);
  if(report?.owner&&age>=0&&(age<=12||!returning&&deliveredForPassage(s,owner,leg.to,age)))continue;
  const prior=s.controlScouts?.find(op=>op.actor===owner&&op.region===leg.to);
  if(prior&&(prior.status==='pending'||now-(prior.year*12+prior.month)<12))continue;
  const homeQuote=quoteControlReport(s,leg.to,owner);
  const local=leg===first&&quoteControlReport(s,leg.to,owner,{fieldArmyId:a.id});
  // A winter pass can reopen sooner than a new round trip from home.
  if(!returning&&a.expedition?.advance?.staffed&&local?.reason==='snow'&&homeQuote.months>12)continue;
  const quote=local?.ok&&(!homeQuote.ok||local.months<homeQuote.months)?local:homeQuote;
  if(quote.ok&&cash>=quote.cost+20&&requestControlReport(s,leg.to,owner,{fieldArmyId:quote.fieldArmyId}).ok)return true;
 }
 if(returning&&prepareReturnTalks(s,a,route,reserve))return true;
 if(!target||target===owner||waiting||activeAgreement(s,owner,target,'military_access'))return false;
 const current=reportedControl(s,owner,first.to);
 const age=now-(current?.year*12+current?.month);
 // A caravan can take over a year to get back. Allow two years of
 // negotiations from actual delivery, without re-dating the sighting
 // or taking a pending scout's sealed answer as proof of control.
 if(current?.owner!==target||!Number.isInteger(age)||age<0)return false;
 if(age>12&&!deliveredForPassage(s,owner,first.to,age))return false;
 // Only pay to repair a refusal for a stop still on this return route.
 // The host can still decline. Use our own standing and credibility only,
 // never the other court's hidden memories or the contents of a reply.
 const compensation=12,postage=owner===s.player?2:3;
 const commitment=postage+AGREEMENT_TYPES.military_access.cost+compensation;
 if(cash<commitment)return false;
 if(returning&&last?.status==='refused'&&last.phase==='delivered'&&last.access?.permittedTerritories?.includes(first.to)){
  if(last.abandonedUntil>now||s.world.agreementLetters.some(l=>l.actor===owner&&l.target===target&&l.status==='pending'))return false;
  const outreach=last.returnOutreach;
  if(outreach?.month===now)return false;
  const rapport=knownRelation(s,owner,target);
  const threshold=AGREEMENT_TYPES.military_access.threshold+Math.max(0,100-(s.diplomaticCredibility?.[owner]??100))*.4;
  if(rapport<threshold){
   if(outreach?.month===now-1)return false;
   // Cap paid improvements per refusal and retain funds for the treaty
   // plus twenty coins of contingency after the ten-coin action.
   if(outreach?.count>=12||cash<commitment+30||!diplomacy(s,owner,target,'improve'))return false;
   last.returnOutreach={month:now,count:(Number.isInteger(outreach?.count)?outreach.count:0)+1};
   return true;
  }
 }
 const permittedTerritories=route.legs.filter(l=>l.reportedOwner===target&&l.status==='requires_permission').map(l=>l.to);
 if(!permittedTerritories.length)return false;
 const result=sendAgreementProposal(s,owner,target,'military_access',{compensation,access:{permittedParty:owner,permittedTerritories}});
 return result.ok;
}

// Send a home courier while the column is still crossing a permitted
// corridor. Forward preparation cannot tie a field scout to the column,
// cross an intervening closed border or confer rights before ratification.
function prepareAdvancePassage(s,a,road,plan,reserve){
 const owner=a.owner,now=s.year*12+s.month;
 const cash=diplomaticFunds(s,owner)-reserve;
 if(cash<40||a.morale<40)return;
 const index=road.legs.findIndex(l=>!['legal','treaty'].includes(l.status));
 if(index<1||index===road.legs.length-1)return;
 const leg=road.legs[index],target=leg.reportedOwner;
 if(!target||target===owner||isWar(s,owner,target)||leg.status!=='requires_permission'||
    activeAgreement(s,owner,target,'military_access'))return;
 const eta=road.legs.slice(0,index+1).reduce((n,l)=>n+l.months,0);
 if(eta>=AGREEMENT_TYPES.military_access.duration-4)return;
 const letters=s.world.agreementLetters||[];
 if(letters.some(l=>l.actor===owner&&l.target===target&&l.status==='pending'))return;
 const prior=letters.findLast(l=>l.actor===owner&&l.target===target&&l.type==='military_access');
 if(prior&&(prior.abandonedUntil>now||now-(prior.sent.year*12+prior.sent.month)<6))return;
 const report=reportedControl(s,owner,leg.to);
 const age=now-(report?.year*12+report?.month);
 if(report?.owner!==target||!Number.isInteger(age)||age<0)return;
 const scout=s.controlScouts?.find(op=>op.actor===owner&&op.region===leg.to);
 if(scout?.status==='pending')return;
 if(age>12&&!deliveredForPassage(s,owner,leg.to,age)){
  if(scout&&now-(scout.year*12+scout.month)<12)return;
  const q=quoteControlReport(s,leg.to,owner);
  if(q.ok&&cash>=q.cost+20&&q.months<=eta+12&&(!plan.staffed||q.months<=25))requestControlReport(s,leg.to,owner);
  return;
 }
 if(knownRelation(s,owner,target)<AGREEMENT_TYPES.military_access.threshold){
  if((plan.outreach===undefined||now-plan.outreach>=3)&&diplomacy(s,owner,target,'improve'))plan.outreach=now;
  return;
 }
 // Only include stops inside this corridor that already have a usable
 // report. The normal frontier check will still handle any later gaps.
 const legs=[];
 for(const next of road.legs.slice(index)){
  if(next.reportedOwner!==target||next.status!=='requires_permission')break;
  const seen=reportedControl(s,owner,next.to);
  const elapsed=now-(seen?.year*12+seen?.month);
  if(!Number.isInteger(elapsed)||elapsed<0||elapsed>12&&!deliveredForPassage(s,owner,next.to,elapsed))break;
  legs.push(next);
 }
 if(legs.length)seekRoadPassage(s,a,{legs},reserve,false);
}

// Prepare the far side of a long crossing from a supplied camp. A
// commercial scout can travel from home while the army awaits the next
// border. Never use the answer before delivery or touch the other court's
// private position. The next permit still has priority over distant talks.
function prepareLongCrossing(s,a,road,plan,reserve){
 const [first,second]=road.legs,owner=a.owner,now=s.year*12+s.month;
 if(road.legs.length<3||a.move||a.morale<50||second.months<6||
    !first.reportedOwner||first.reportedOwner===owner||second.status!=='requires_permission')return;
 const other=second.reportedOwner;
 if(!other||other===owner||other===first.reportedOwner||isWar(s,owner,other)||
    activeAgreement(s,owner,other,'military_access'))return;
 const funds=diplomaticFunds(s,owner)-reserve;
 if(funds<75)return;
 const previous=(s.world.agreementLetters||[]).findLast(l=>l.actor===owner&&l.target===other&&l.type==='military_access');
 if(previous&&(previous.status==='pending'||previous.abandonedUntil>now||now-previous.sent.year*12-previous.sent.month<6))return;
 const report=reportedControl(s,owner,second.to);
 const age=now-(report?.year*12+report?.month);
 const op=s.controlScouts?.find(x=>x.actor===owner&&x.region===second.to);
 if(age>12&&!deliveredForPassage(s,owner,second.to,age)){
  if(op?.status==='pending'||op&&now-op.year*12-op.month<12)return;
  const q=quoteControlReport(s,second.to,owner);
  if(q.ok&&q.months<=24&&funds>=q.cost+65)requestControlReport(s,second.to,owner);
  return;
 }
 if(first.status==='treaty'&&knownRelation(s,owner,other)>=30){prepareAdvancePassage(s,a,road,plan,reserve+15);return}
 if(knownRelation(s,owner,other)<40&&knownRelation(s,owner,first.reportedOwner)>=20&&(plan.outreach===undefined||now-plan.outreach>=2)
    &&diplomacy(s,owner,other,'improve'))plan.outreach=now;
}

// The court can conduct diplomacy during a march. The stationary quartermaster
// buys only actual local surplus. Both use the same orders as a human player.
function campaignQuartermaster(s,owner,reserved){
 const a=s.armies.find(b=>b.owner===owner&&b.expedition?.advance);
 const f=s.factions[owner];
 if(!a||!validDistantCampaign(s,a)||a.expedition.returning)return;
 const plan=a.expedition.advance,now=s.year*12+s.month;
 // A defensive assignment may keep the column out of the march planner.
 // Retire the stale objective at home without disturbing the new assignment.
 if(!a.move&&a.expedition.status==='completed'&&reportedControl(s,owner,a.region)?.owner===owner&&
    (!isWar(s,owner,plan.enemy)||now-plan.started>=(plan.staffed?180:144)||
     now-(a.expedition.finished.year*12+a.expedition.finished.month)>=campaignCampLimit(a))){
  delete a.expedition.advance;
  return;
 }
 if(reserved.has(a.id)||planControlled(s,a.id)||a.siege||a.reorg)return;
 if(!isWar(s,owner,plan.enemy)||reportedControl(s,owner,plan.target)?.owner!==plan.enemy||
    a.morale<35||a.men<1800||f.stability<35||f.food<20||now-plan.started>=180)return;
 const reserve=frontierReserve(s,owner),cash=diplomaticFunds(s,owner)-reserve;
 if(cash<65||!plan.staffed&&(cash<100||a.morale<50||a.move||a.expedition.status!=='completed'))return;
 const road=planRoutes(s,a.id,plan.target).recommended;
 if(!road||plan.visited.includes(road.nodes[1])||a.move&&a.move.to!==road.nodes[1])return;
 const host=reportedControl(s,owner,a.region)?.owner;
 if(!plan.staffed){
  if(!host||isWar(s,owner,host)||!militaryAccessStatus(s,owner,a.region,host).allowed||
     a.expedition.destination!==a.region||now-plan.started>=144||
     now-(a.expedition.finished.year*12+a.expedition.finished.month)>=24)return;
  if(host===owner){
   // A permit can arrive months after dispatch. Reprice the remaining
   // route before committing to the first foreign crossing.
   if(road.legs[0].status!=='treaty'||!canStaffCorridor(road,owner,cash))return;
  }else{
   const prior=plan.visited.map(id=>reportedControl(s,owner,id)?.owner);
   const budget=fieldStaffBudget(road,owner,host,prior,s.world.agreementLetters||[],
    other=>knownRelation(s,owner,other),AGREEMENT_TYPES.military_access.threshold,plan.started);
   if(cash<budget)return;
  }
  plan.staffed=true;
 }
 if(!a.move&&host&&host!==owner&&!isWar(s,owner,host)&&militaryAccessStatus(s,owner,a.region,host).allowed){
  const exposed=road.legs[0].status==='treaty'&&(a.fieldRations||0)<a.men*2&&
    (passClosed(s.month,a.region,road.nodes[1])||road.legs[0].months>=8);
  if(a.morale<(exposed?90:76)&&(a.expeditionSupply?.unfedMonths??a.expeditionSupply?.strainMonths??0)<14)
   issueMilitaryOrder(s,a.id,'rally',null,owner);
  if((a.fieldRations||0)<a.men*5)buyCampRations(s,owner,a.id);
 }
 prepareLongCrossing(s,a,road,plan,reserve);
 const leg=road.legs.slice(0,-1).find(l=>l.status==='requires_permission');
 const target=leg?.reportedOwner;
 if(!target||target===owner||isWar(s,owner,target)||activeAgreement(s,owner,target,'military_access'))return;
 const prior=(s.world.agreementLetters||[]).findLast(l=>l.actor===owner&&l.target===target&&l.type==='military_access');
 if(prior&&(prior.status==='pending'||prior.abandonedUntil>now||now-prior.sent.year*12-prior.sent.month<6))return;
 if(knownRelation(s,owner,target)<36&&(plan.outreach===undefined||now-plan.outreach>=2)&&diplomacy(s,owner,target,'improve'))plan.outreach=now;
 if(a.move)prepareAdvancePassage(s,a,road,plan,reserve+15);
}

// A remote war is an objective, never a blanket transit permit. Each stage
// uses the ordinary planner and starts exactly one paid march. The court
// must still be able to defend its own border before dispatching a column.
function distantCampaign(s,a,enemies,reserved,strategy,estimate){
 const owner=a.owner,f=s.factions[owner],now=s.year*12+s.month,old=a.expedition;
 let plan=old?.advance;
 if(!s.eurasia||owner==='rebels'||reserved.has(a.id)||fieldPost(a)||a.siege||a.reorg||a.move)return false;
 const report=id=>reportedControl(s,owner,id)?.owner;
 const home=report(a.region)===owner;
 const stop=()=>{
  if(!plan||!old?.advance)return false;
  delete old.advance;
  if(!home&&old.status==='completed'&&old.destination===a.region){
   old.returning=true;
   recoverExpedition(s,a,frontierReserve(s,owner));
   return true;
  }
  return false;
 };
 let road;
 if(plan){
  if(!validDistantCampaign(s,a)||old.status!=='completed'||old.destination!==a.region||old.returning||
     !enemies.some(r=>r.id===plan.target)||report(plan.target)!==plan.enemy||
     now-plan.started>=(plan.staffed?180:144)||now-(old.finished.year*12+old.finished.month)>=campaignCampLimit(a)||
     f.food<12||f.treasury<12||a.men<1800||a.morale<35||f.stability<30)return stop();
  road=planRoutes(s,a.id,plan.target).recommended;
  if(!road||plan.visited.includes(road.nodes[1]))return stop();
 }else{
  if(!home||strategy?.goal!=='campaign'||!enemies.length||s.month%3!==1||
     f.food<60||diplomaticFunds(s,owner)<60||f.stability<50||a.men<3000||a.morale<60||
     a.detachment||a.order||old?.returning||old?.localObjectiveId||
     old?.finished&&now-(old.finished.year*12+old.finished.month)<12||
     s.armies.some(b=>b.owner===owner&&b.expedition?.advance)||
     !s.armies.some(b=>b!==a&&b.owner===owner&&b.men>=3000&&!b.move&&!b.siege&&report(b.region)===owner))return false;
  // Existing regional plans take priority. Compare graph distance, never
  // the screen-space distance of a court to the edge of the map.
  const reachable=new Set(s.regions.filter(r=>r.owner===owner).map(r=>r.id));
  for(let step=0;step<2;step++)for(const id of [...reachable])for(const edge of adjacent(id))reachable.add(edge.to);
  if(enemies.some(r=>reachable.has(r.id)))return false;
  const options=enemies.map(r=>planRoutes(s,a.id,r.id).recommended).filter(Boolean);
  if(options.some(r=>r.legs.length<=5))return false;
  road=options.filter(r=>r.legs[0].reportedOwner===owner&&
    r.legs.slice(0,-1).every(l=>!isWar(s,owner,l.reportedOwner))&&
    estimate(region(s,r.nodes.at(-1)))<=a.men*1.25).sort((x,y)=>x.score-y.score)[0];
  if(!road)return false;
  const target=road.nodes.at(-1);
  plan={actor:owner,enemy:report(target),target,started:now,visited:[]};
  if(canStaffCorridor(road,owner,diplomaticFunds(s,owner)-frontierReserve(s,owner)))plan.staffed=true;
 }
 const leg=road.legs[0],host=leg.reportedOwner,final=leg.to===plan.target;
 if(!final&&host&&isWar(s,owner,host))return stop();
 if(final&&estimate(region(s,leg.to))>a.men*1.25)return stop();
 const reserve=frontierReserve(s,owner),cash=diplomaticFunds(s,owner)-reserve;
 // A short permit may be enough to arrive, but not to wait indefinitely.
 // Buy rations at a real market while the next host considers the petition.
 if(!host||!['legal','treaty'].includes(leg.status)){
  if(!old?.advance)return false;
  if(!home&&(a.fieldRations||0)<a.men&&cash>=60)buyCampRations(s,owner,a.id);
  if(host===owner||final&&host)return true;
  const last=(s.world.agreementLetters||[]).findLast(l=>l.actor===owner&&l.target===host&&l.type==='military_access');
  if(last?.status==='pending')return true;
  if(last?.status==='refused'&&last.abandonedUntil>now)return stop();
  if(host&&knownRelation(s,owner,host)<AGREEMENT_TYPES.military_access.threshold&&cash>=55&&
     (plan.outreach===undefined||now-plan.outreach>=3)&&!activeAgreement(s,owner,host,'military_access')&&
     diplomacy(s,owner,host,'improve')){
   plan.outreach=now;
   return true;
  }
  if(cash>=42&&(!plan.staffed||!host||knownRelation(s,owner,host)>=22))seekRoadPassage(s,a,road,reserve,false);
  return true;
 }
 // Leave the excess at home before committing to an overcrowded stop.
 // The commander and campaign stay with the original column. Splitting
 // uses ordinary staff, transfers real stores and costs readiness.
 if(old?.advance&&home&&host===owner&&cash>=40&&f.food>=12){
  const count=stagingRearGuard(s,a,road,estimate(region(s,plan.target)));
  if(count){
   const quote=previewMarch(s,a.id,leg.to);
   if(quote.ok&&!quote.unauthorized&&!quote.hostile&&!quote.sea&&!quote.frontier)
    detachForCourt(s,owner,a.id,count);
  }
 }
 // A distant frontier rarely supports the whole home army. Send a
 // smaller field command only when it can face the reported opposition.
 if(!old?.advance&&a.men>=6500&&road.legs.length>=8){
  const men=Math.min(4500,Math.floor(a.men/200)*100);
  if(estimate(region(s,plan.target))>men*1.25)return false;
  const first=previewMarch(s,a.id,leg.to);
  if(!first.ok||first.unauthorized||first.hostile||first.sea||first.frontier)return false;
  const split=detachForCourt(s,owner,a.id,men);
  if(!split.ok)return false;
  a=army(s,split.id);
 }
 const march=previewMarch(s,a.id,leg.to);
 if(!march.ok||march.unauthorized||march.hostile!==final||
    !arrivalAccess(s,owner,leg.to,host,march.months,final).allowed)return !!old?.advance;
 const toll=march.frontierCost.treasury+(march.sea?march.seaCost:0);
 if(cash<toll+18||f.food<march.frontierCost.food+12)return !!old?.advance;
 if(plan.staffed&&!home&&!final&&road.legs.length>=3&&road.legs[1].months>=6&&
    road.legs[1].status==='requires_permission'&&road.legs[1].reportedOwner!==host&&
    now-(old.finished.year*12+old.finished.month)<31&&a.morale>=60&&
    (s.controlScouts?.some(x=>x.actor===owner&&x.region===road.legs[1].to&&x.status==='pending')||
     s.world.agreementLetters?.some(l=>l.actor===owner&&l.target===road.legs[1].reportedOwner&&
      l.type==='military_access'&&l.status==='pending'&&l.access?.permittedTerritories?.includes(road.legs[1].to)))&&
    (a.fieldRations||0)>=4*a.men&&cash>=65&&
    arrivalAccess(s,owner,a.region,report(a.region),1,false).allowed&&
    arrivalAccess(s,owner,leg.to,host,march.months+2,false).allowed)return true;
 if(old?.advance&&!final&&host!==owner)prepareAdvancePassage(s,a,road,plan,reserve+toll+18);
 // Take real batches from controlled markets before leaving supply
 // territory. Retain a civilian reserve and respect the baggage ceiling.
 const needed=Math.min(6,march.months+2)*a.men;
 if(home){
  const goods=s.markets?.regions?.[a.region]?.goods?.provisions;
  const extra=Math.ceil((needed-(a.fieldRations||0))/RATION_SOLDIER_MONTHS);
  const surplus=goods?goods.stock-Math.max(4,goods.production*2):0;
  if(extra>0&&surplus>0)provisionRomanArmy(s,owner,a.id,Math.min(extra,surplus,20));
 }else{
  const batches=['land','sea'].map(mode=>({mode,q:convoyPackQuote(s,owner,a.id,mode)}));
  for(const {mode,q} of batches){
   const missing=march.provisionCost-a.provisions;
   if(q.ok&&missing>0)packConvoyFood(s,owner,a.id,mode,Math.min(missing,q.max));
  }
  provisionWithdrawal(s,a,march,reserve);
  const gap=projectMarchRations(a.men,a.provisions??0,a.fieldRations||0,march.provisionCost,march.months);
  const leaveNow=plan.staffed&&now-(old.finished.year*12+old.finished.month)>=31&&a.morale>=60&&(a.fieldRations||0)>=5*a.men;
  if(!leaveNow&&gap.shortfall&&diplomaticFunds(s,owner)-reserve>=toll+36&&arrivalAccess(s,owner,leg.to,host,march.months+1,final).allowed&&
     arrivalAccess(s,owner,a.region,report(a.region),1,false).allowed){
   if(a.campPurchaseMonth===now||buyCampRations(s,owner,a.id).ok)return true;
   // Wait up to four months, and only for dispatched loads.
   const inbound=[a.landSupplyCargo,a.seaSupplyCargo].some(c=>c?.shipments?.some(x=>x.route.at(-1)===a.region&&!x.blockedMonths));
   if(inbound&&now-(old.finished.year*12+old.finished.month)<4)return true;
  }
 }
 // A forced march costs more per month. Consider it only on an
 // exposed pass where it removes a winter delay and reduces the
 // projected number of months without a full issue.
 let firstPace='normal';
 if(plan.staffed&&!home&&!final&&march.pass&&march.winterWait&&a.morale>=65&&
    (now-(old.finished.year*12+old.finished.month)>=30||(a.fieldRations||0)<2*a.men)){
  const quick=previewMarch(s,a.id,leg.to,{pace:'forced'});
  const uncovered=q=>projectMarchRations(a.men,a.provisions??0,a.fieldRations||0,q.provisionCost,q.months).shortfall/
   monthlyMarchRations(q.provisionCost,q.months);
  if(quick.ok&&!quick.unauthorized&&quick.months+2<=march.months&&uncovered(quick)<uncovered(march)&&
     arrivalAccess(s,owner,leg.to,host,quick.months,false).allowed)firstPace='forced';
 }
 const move=startExpedition(s,a.id,[a.region,leg.to],owner,{firstPace});
 if(!move.ok)return !!old?.advance;
 if(!final)move.expedition.advance={...plan,visited:[...plan.visited,a.region]};
 return true;
}

// A field force holding a separately claimed community cannot also secure
// a second seat. Leave one stationary garrison per occupied site.
function freeTownGarrison(s,town,owner){
 if(town.type!=='provincial_town')return true;
 const held=region(s,town.theater).localEntities.filter(e=>e.controller===owner&&e.legalSovereign!==owner&&
  ['occupied','administered'].includes(e.administrativeStatus)).length;
 return s.armies.filter(a=>a.owner===owner&&a.region===town.theater&&a.men>=1000&&!a.move&&!a.siege).length>held;
}

// Reserve one actual column at a detached conquest. A treaty, a sighting
// or a march order alone does not establish a garrison. The watch itself
// is rebuilt each turn, so a change of control immediately ends the duty.
export function secureExpeditionHoldings(s,owner,{autoplayPlayer=false}={}){
 const watch=new Set();
 if(!s.eurasia||s.paths||s.dlc||owner==='rebels'||owner===s.player&&!autoplayPlayer||
    !['hard','expert'].includes(s.difficulty)||!imperiumOn(s)||romanFrontActive(s,owner))return watch;
 const sites=s.regions.filter(r=>r.owner===owner&&r.militaryOccupier===owner&&r.legalSovereign!==owner&&
   ['occupied','administered'].includes(r.administrativeStatus)&&
   !adjacent(r.id).some(e=>{
    const near=region(s,e.to);
    return near?.owner===owner&&near.administrativeStatus==='integrated';
   }));
 if(!sites.length)return watch;
 const pledged=jointReservedArmies(s,owner),f=s.factions[owner],now=s.year*12+s.month;
 for(const r of sites){
  const corps=s.armies.filter(a=>a.owner===owner&&a.region===r.id&&a.men>0&&!a.move&&!a.siege);
  const arrived=a=>a.expedition?.destination===r.id&&!a.expedition.returning&&!a.expedition.advance&&
   !a.expedition.localObjectiveId&&(['completed','cancelled'].includes(a.expedition.status)||
    a.expedition.status==='paused'&&a.expedition.reason==='battle');
  if(!corps.some(arrived))continue;
  const guard=corps.filter(a=>!a.reorg&&!a.training&&!pledged.has(a.id)&&!planControlled(s,a.id)&&
    !fieldPost(a)&&a.order?.source!=='frontier_ai'&&
    (arrived(a)||!['active','paused'].includes(a.expedition?.status)))
   .sort((a,b)=>Number(b.men>=1000)-Number(a.men>=1000)||Number(arrived(b))-Number(arrived(a))||
     b.men-a.men||a.id.localeCompare(b.id))[0];
  if(!guard)continue;
  // A victorious battle pauses the itinerary at the destination.
  if(guard.expedition?.status==='paused'&&!resumeExpedition(s,guard.id,owner).ok)continue;
  const order=kind=>issueMilitaryOrder(s,guard.id,kind,null,owner).ok;
  if(guard.order?.kind!=='guard'&&!order('guard'))continue;
  watch.add(guard.id);
  if(r.lastGarrisonReview===now||front.reserveBudget(s,owner))continue;
  r.lastGarrisonReview=now;
  const budget=forecastEconomy(s,owner);
  const cash=15+frontierReserve(s,owner)+Math.max(0,-3*budget.treasury);
  const food=12+Math.max(0,-3*budget.food);
  const afford=(gold,grain)=>diplomaticFunds(s,owner)>=cash+gold&&f.food>=food+grain;
  const capacity=r.supply*1000;
  const surplus=Math.max(0,agriculturalProduction(s,r,r.food)-2);
  // Do not repeatedly replace soldiers lost to an unsustainable levy.
  // One field ration feeds up to 5,000, including the final partial lot.
  const sustainable=Math.min(capacity,5000*surplus);
  const danger=adjacent(r.id).some(e=>isWar(s,owner,reportedControl(s,owner,e.to)?.owner));
  const strength=corps.reduce((n,a)=>n+a.men,0);
  // Pay the normal reinforcement quote, including the manpower debit.
  if(guard.men<1000||danger&&guard.men<Math.min(5000,sustainable)){
   const q=reinforcementQuote(s,guard.id,owner);
   if(q.ok&&strength+q.men<=capacity&&guard.men+q.men<=sustainable&&afford(q.treasury,q.food))order('reinforce');
  }
  if(guard.men<1000)continue;
  // Buy grain from the district for civilian relief. Protect two months
  // of civilian demand and never bypass the administration loyalty test.
  const grain=s.markets?.regions?.[r.id]?.goods?.grain;
  if(r.loyalty<50&&(r.loyalty<35||s.month%3===0)&&grain?.stock>Math.max(2,2*grain.consumption)&&
     Number.isFinite(grain.price)&&grain.price>0&&afford(grain.price+3,0)){
   f.treasury-=grain.price+3;
   grain.stock--;grain.consumed=(grain.consumed||0)+1;
   r.loyalty+=3;
  }
  if(r.administrativeStatus==='occupied'&&!r.administrationProject&&afford(18,5))
   startAdministration(s,r.id,owner);
  // Earmark at most one month's food from this district's settled crop.
  // The economy has already credited production and charged two for local
  // upkeep. Debit the grain again when packing it, never open a supply road.
  const need=Math.ceil(guard.men/5000),packed=guard.fieldRations||0;
  if(guard.men<=capacity&&packed<guard.men&&guard.campPurchaseMonth!==now&&
     ['partial','cut_off'].includes(armyExpeditionSupply(s,guard).status)){
   if(s.markets?.regions?.[r.id]?.goods?.provisions?.stock>0)
    provisionRomanArmy(s,owner,guard.id,1);
   else if(r.administrativeStatus==='administered'&&r.loyalty>=35&&
      surplus>=need&&afford(2*need,need)){
    f.treasury-=2*need;f.food-=need;
    guard.fieldRations=guard.men;
    guard.campPurchaseMonth=now;
   }
  }
  if(guard.morale<(danger?80:65)&&afford(5,2)&&
     (guard.fieldRations>=guard.men||!['partial','cut_off'].includes(guard.expeditionSupply?.status)))
   order('rally');
 }
 return watch;
}

function aiTurn(s,owner,{autoplayPlayer=false}={}){
  // Do not send a rested column back along a secure route just because a
  // different planner takes over. Explicit retreats and hostile targets remain legal.
  const fieldCommand=(state,id,kind,target,...rest)=>{
    // Keep the march reserve and a payroll buffer for the next settlement.
    if(kind==='reinforce'&&state.front&&['caesar','senate'].includes(owner)&&
       ['hard','expert'].includes(state.difficulty)&&front.civil(state,'caesar','senate')){
      const q=reinforcementQuote(state,id,owner),budget=state.factions[owner];
      if(q.ok&&(budget.food-q.food<14||budget.treasury-q.treasury<8))
        return {ok:false,reason:'reserve'};
    }
    if(kind==='move'&&state.front&&['caesar','senate'].includes(owner)){
      const unit=army(state,id);
      if(unit&&(front.backtrack(state,unit,target)||front.overloadedReturn(state,unit,target)))return {ok:false,reason:'recent_march'};
    }
    return issueMilitaryOrder(state,id,kind,target,...rest);
  };
  if(['defend_local_domain','hold_autonomous_court'].includes(s.world.localPolityObjectives?.[owner]?.kind))return;
  if(s.front&&imperiumOn(s)&&['senate','caesar'].includes(owner)){
   const committed=jointReservedArmies(s,owner);
   const rotateGarrison=['hard','expert'].includes(s.difficulty)&&
     (s.factions[owner].treasury<12||s.factions[owner].food<12);
   const unavailable=k=>committed.has(k)||planControlled(s,k,{rotateGarrison});
   // Do not wait out the political cooldown when a fresh truce leaves
   // no cash for the very next payroll. The normal discharge rules still apply.
   const peaceful=['standard','hard','expert'].includes(s.difficulty)&&!s.wars.some(w=>w.includes(owner));
   const nextBudget=peaceful?forecastEconomy(s,owner):null;
   const foodRisk=peaceful&&nextBudget.food<0&&s.factions[owner].food+2*nextBudget.food<6;
   const earlyDischarge=foodRisk||peaceful&&s.factions[owner].treasury<12&&nextBudget.treasury<0;
   if(!front.civil(s,'caesar','senate')&&(earlyDischarge||
       (s.front.politics?.[owner]?.armistice!=null&&s.year*12+s.month-s.front.politics[owner].armistice>=12)||
       (s.paths?.time-s.paths?.start>=60&&s.victor===owner))){
    const budget=s.factions[owner];
    // A demobilized cohort can fund civilian recovery before debt sets in.
    const rebuilding=['hard','expert'].includes(s.difficulty)&&
      (budget.legitimacy<40||budget.stability<55)&&budget.treasury<22&&
      s.armies.some(a=>a.owner===owner&&a.men>=3600);
    const shortPayroll=['hard','expert'].includes(s.difficulty)&&budget.treasury<12&&
      s.armies.some(a=>a.owner===owner&&a.men>=3000);
    if(front.balance.peaceReserve&&(foodRisk||budget.treasury<0||rebuilding||shortPayroll)&&!s.wars.some(w=>w.includes(owner))){
     const forecast=forecastEconomy(s,owner);
     if(foodRisk||forecast.treasury<=0||rebuilding&&forecast.treasury<2){
      const proposal=front.discharge(s,owner);
      if(proposal&&!unavailable(proposal.army.id))front.discharge(s,owner,true);
     }
    }
    front.civilRelief(s,owner,true);
   }
   // A column tied to a plan cannot be dismissed. Redirect local
   // reservists instead if the peace dividend will arrive too late.
   if(foodRisk&&s.factions[owner].food<6)front.civilWork(s,owner,forecastEconomy(s,owner),true,{mobilize:true});
   front.emergencyTax(s,owner,setTax);
   // Finance an imminent payroll shortfall before arrears damage morale.
   // The existing bond eligibility, legitimacy cost and repayments apply.
   const cash=s.factions[owner];
   if(['standard','hard','expert'].includes(s.difficulty)&&front.civil(s,'caesar','senate')&&
      !s.front.bonds?.[owner]&&cash.treasury<16&&cash.stability>=45&&
      cash.treasury+forecastEconomy(s,owner).treasury<5)
     front.fieldAction(s,null,'bonds',owner);
   if(!front.civil(s,'caesar','senate')&&(s.paths?.time-s.paths?.start>=48||
      ['hard','expert'].includes(s.difficulty)&&!s.wars.some(w=>w.includes(owner)))){
    const budget=s.factions[owner];
    if(budget.food>=100&&budget.treasury<25)(s.front.inKind??={})[owner]=true;
    else if(budget.food<70&&s.front.inKind?.[owner])s.front.inKind[owner]=false;
   }
   if(s.factions[owner].treasury<20&&s.factions[owner].food>40)
    front.bestConsignment(s,owner);
   if(['standard','hard','expert'].includes(s.difficulty)&&front.civil(s,'caesar','senate')&&
      (cash.food<28||cash.treasury<28)){
    const next=forecastEconomy(s,owner);
    const released=front.furlough(s,owner,next,unavailable,true);
    front.civilWork(s,owner,released?forecastEconomy(s,owner):next,true,{mobilize:true});
   }
   const reserved=jointReservedObjectives(s,owner);
   const scout=id=>{
    const rival=reportedControl(s,owner,id)?.owner;
    if(!rival||rival===owner||reserved.has(id)||!isWar(s,owner,rival))return;
    const count=s.regions.filter(r=>reportedControl(s,owner,r.id)?.owner===rival).length;
    const prior=estimatedStrength(s,owner,rival)/Math.max(1,count);
    const local=Object.values(s.knowledge?.[owner]?.[rival]?.sightings||{}).filter(x=>{
     const age=12*(s.year-(x.observationYear??x.year))+s.month-(x.observationMonth??x.month);
     return x.region===id&&isDeliveredReport(s,x)&&age>=0&&age<=3&&x.strengthBand?.length===2;
    }).reduce((sum,x)=>sum+(x.strengthBand[0]+x.strengthBand[1])/2,0);
    return {owner:rival,estimate:prior,local};
   };
   const preview=(id,to,options)=>previewMarch(s,id,to,options);
   front.breakout(s,owner,fieldCommand,unavailable,scout,preview);
   if(!reserved.has('narbo'))front.envelop(s,owner,fieldCommand,unavailable,scout,preview);
   front.theatreOrders(s,owner,fieldCommand,unavailable);
   front.remobilize(s,owner,recruit,k=>reserved.has(k));
  }
  const occupation=s.regions.find(r=>r.owner===owner&&r.administrativeStatus==='occupied'&&s.factions[owner]?.treasury>=45&&administrationQuote(s,r.id,owner).ok);
  if(occupation&&!front.reserveBudget(s,owner))startAdministration(s,occupation.id,owner);
  considerRelief(s,owner);
  considerMunicipalAccord(s,owner);
  if(owner!=='rebels'){
    const withdrawal=chooseAiOccupationWithdrawal(s,owner);
    if(withdrawal){
      const sovereign=withdrawal.legalSovereign;
      if(transferTerritory(s,withdrawal.id,sovereign,'restoration').ok&&sovereign===s.player)
        log(s,`${withdrawal.name[0]} returned to our officials after its unsupported occupation ended.`,`${withdrawal.name[1]}的无补给占领结束后，地方官员恢复了我方控制。`);
    }
  }
  const postOpportunity=postPlan(s,owner);
  const autonomous=s.regions.flatMap(r=>r.localEntities||[]).filter(entity=>localDiscoveryLevel(s,owner,entity.id)>=3&&['city_state','tribe','microstate','strongman','nomadic'].includes(entity.type)).sort((a,b)=>Number(s.regions.find(r=>r.id===b.theater)?.owner===owner)-Number(s.regions.find(r=>r.id===a.theater)?.owner===owner)||Number(b.type==='city_state')-Number(a.type==='city_state')||a.id.localeCompare(b.id));
  const surveyFunds=surveyReserve(s,owner,postOpportunity);
  const fundingSurvey=surveyFunds>0&&diplomaticFunds(s,owner)<surveyFunds+20;
  if(!fundingSurvey&&owner!=='rebels'&&['hard','expert'].includes(s.difficulty)&&s.month%6===2&&s.factions[owner]?.treasury>=20){const chief=autonomous.find(entity=>entity.type==='strongman'&&s.regions.find(region=>region.id===entity.theater)?.owner===owner&&localContactQuote(s,entity.id,owner,'recognition').ok);if(chief)offerLocalContact(s,chief.id,owner,'recognition')}
  const protectPay=s.front&&['caesar','senate'].includes(owner)&&['hard','expert'].includes(s.difficulty)&&s.factions[owner].treasury<16;
  if(owner!=='rebels'&&s.month%6===2&&!protectPay&&!fundingSurvey){
   const contact=autonomous.find(entity=>entity!==postOpportunity?.site&&localContactQuote(s,entity.id,owner,'access').ok);
   if(contact)offerLocalContact(s,contact.id,owner,'access');
  }
  if(owner!=='rebels'&&s.month%6===1){const frontier=chooseAiWildernessSurvey(s,owner);if(frontier)startWildernessSurvey(s,frontier.id,owner)}
  if(owner!=='rebels'&&s.month%6===3&&s.factions[owner]?.food<8&&s.factions[owner]?.treasury>=12){const supplier=autonomous.find(entity=>localContactQuote(s,entity.id,owner,'supplies').ok);if(supplier)offerLocalContact(s,supplier.id,owner,'supplies')}
  if(owner!=='rebels'&&s.month%6===3&&s.factions[owner]?.food<30&&s.factions[owner]?.treasury>=25){const market=autonomous.find(entity=>localContactQuote(s,entity.id,owner,'trade').ok);if(market)offerLocalContact(s,market.id,owner,'trade')}
  // Spend on a provincial candidate when war or instability creates a need.
  // Keep the chief administering a charter that this court has already funded.
  if(owner!=='rebels' && s.month%6===1 && s.factions[owner]?.treasury>=26 &&
     (s.factions[owner].stability<50 || s.wars.some(pair=>pair.includes(owner)))){
    const candidate=autonomous.find(entity=>entity.type==='strongman' && !entity.localCharter?.active &&
      localCareerQuote(s,entity.id,owner).ok);
    if(candidate)inviteLocalCareer(s,candidate.id,owner);
  }
  if(owner!=='rebels'&&s.month%6===4&&s.factions[owner]?.treasury>=20){const chief=autonomous.find(entity=>entity.type==='strongman'&&(!postOpportunity||region(s,entity.theater)?.owner===owner)&&localContactQuote(s,entity.id,owner,'service').ok);if(chief)offerLocalContact(s,chief.id,owner,'service')}
  if(!fundingSurvey&&owner!=='rebels'&&['hard','expert'].includes(s.difficulty)&&s.month%6===4&&s.factions[owner]?.treasury>=20){const camp=autonomous.find(entity=>entity.type==='nomadic'&&localContactQuote(s,entity.id,owner,'pasture').ok);if(camp)offerLocalContact(s,camp.id,owner,'pasture')}
  if(!fundingSurvey&&owner!=='rebels')relieveAIVillages(s,owner);
  if(!fundingSurvey&&owner!=='rebels'&&s.month%6===2&&s.wars.filter(war=>war.includes(owner)).length<=1){const project=chooseAIVillageProject(s,owner);if(project)startVillageProject(s,project.id,project.kind,owner)}
  const occupationWatch=secureExpeditionHoldings(s,owner,{autoplayPlayer});
  // Local sieges are assigned before field plans. They must also leave
  // the district guard free, even when a town refuses to surrender.
  const besieger=entity=>s.armies.find(a=>a.owner===owner&&a.region===entity.theater&&
    !occupationWatch.has(a.id)&&localSiegeQuote(s,entity.id,a.id,owner).ok);
  if(owner!=='rebels'&&s.month%6===5){
   const refused=autonomous.find(entity=>entity.lastOutcome?.actor===owner&&entity.lastOutcome.proposal==='access'&&
     !entity.lastOutcome.accepted&&!entity.pending&&!entity.siege&&besieger(entity));
   if(refused)besiegeLocalEntity(s,refused.id,besieger(refused).id,owner);
  }
  if(s.factions[owner]?.treasury>=35){
   const occupied=autonomous.find(entity=>entity.controller===owner&&localAdministrationQuote(s,entity.id,owner).ok)||
    s.regions.flatMap(r=>r.localEntities||[]).find(e=>e.type==='provincial_town'&&e.controller===owner&&localAdministrationQuote(s,e.id,owner).ok);
   if(occupied)startLocalAdministration(s,occupied.id,owner);
  }
  if(owner!=='rebels'&&s.month%6===3&&s.factions[owner]?.treasury>=35){const town=s.regions.flatMap(r=>r.localEntities||[]).find(entity=>isLocalTown(entity)&&freeTownGarrison(s,entity,owner)&&localSubmissionQuote(s,entity.id,owner).ok);if(town)offerLocalSubmission(s,town.id,owner)}
  if(owner!=='rebels'&&s.month%6===5){
   const town=s.regions.flatMap(r=>r.localEntities||[]).find(entity=>isLocalTown(entity)&&freeTownGarrison(s,entity,owner)&&
     entity.lastOutcome?.actor===owner&&entity.lastOutcome.proposal==='submission'&&!entity.lastOutcome.accepted&&besieger(entity));
   if(town)besiegeLocalEntity(s,town.id,besieger(town).id,owner);
  }
  if(owner!=='rebels'){const stranded=chooseAiFootholdAbandon(s,owner);if(stranded)abandonFoothold(s,stranded.id,owner)}
  if(owner!=='rebels'&&s.month%6===4&&s.factions[owner]?.treasury>=70){const base=chooseAiFoothold(s,owner,surveyFunds);if(base)startFoothold(s,base.id,owner)}
  if(owner!=='rebels'&&s.month%3===1){const materials=chooseAiFootholdMaterialOrder(s,owner);if(materials)placeTradeOrder(s,materials)}
  if(owner!=='rebels'&&s.month%3===2){const shipment=chooseAiFootholdShipment(s,owner);if(shipment)stockFoothold(s,shipment.id,owner,shipment.food)}
  if(owner!=='rebels'){
   // Fit a real return load before the garrison consumes surplus on morale.
   const guard=s.armies.find(a=>a.owner===owner&&a.expedition?.surveyPost&&a.region===a.expedition.destination&&!a.move);
   if(guard){
    const id=guard.expedition.localObjectiveId,load=footholdRationLoadQuote(s,id,guard.id,owner);
    if(load.ok)loadArmyAtFoothold(s,id,guard.id,load.max,owner);
   }
   resupplyAiAtFoothold(s,owner);
   if(!front.reserveBudget(s,owner))considerPostGuides(s,owner);
  }
  const f=s.factions[owner],owned=s.regions.filter(r=>r.owner===owner);
  const existingFeint=s.world.aiFeints?.[owner];if(existingFeint&&!s.armies.some(a=>a.id===existingFeint.army&&a.owner===owner&&a.men>0))delete s.world.aiFeints[owner];
  const internalOpponent=other=>Object.entries(s.world.disputes||{}).some(([parent,d])=>d.war&&[parent,d.war.rival].includes(owner)&&[parent,d.war.rival].includes(other));
  // A defeated government may still have a field army outside its last
  // theater; it must be able to continue the dynastic campaign.
  if(!owned.length&&!s.wars.some(w=>w.includes(owner)))return;
  // Replan quarterly, or immediately when the set of known wars changes.
  // estimatedStrength uses only this actor's reports and sightings.
  let strategy=null;const level=s.difficulty||'standard',strongPlanning=['hard','expert'].includes(level);
  if(owner!=='rebels' && ['standard','hard','expert'].includes(level)){
    s.world.strategicPlans||={};
    const enemies=s.wars.filter(w=>w.includes(owner)).map(w=>w.find(id=>id!==owner)).sort();
    const signature=enemies.join(':');
    const previous=s.world.strategicPlans[owner],now=s.year*12+s.month;
    if(!previous||previous.signature!==signature||now-previous.date>=(strongPlanning?3:6)){
      s.world.strategicPersonalities||={};const leader=deriveGovernment(s,owner).acting[0]||null,profile=s.world.strategicPersonalities[owner];
      if(!profile||profile.leader!==leader){s.world.personalities||={};if(leader)s.world.personalities[leader]||=strategicPersonality(s.world.characters[leader]);s.world.strategicPersonalities[owner]={leader,personality:leader?s.world.personalities[leader]:strategicPersonality(null)}}
      const commitments=knownTreatyDocuments(s,owner).length;
      strategy={...evaluateStrategicPlan({treasury:f.treasury,food:f.food,stability:f.stability,ownStrength:strength(s,owner),enemies:enemies.map(id=>({id,estimatedStrength:estimatedStrength(s,owner,id)})),personality:s.world.strategicPersonalities[owner].personality,commitments}),signature,date:now};
      s.world.strategicPlans[owner]=strategy;
    }else strategy=previous;
  }
  const watch=new Set(occupationWatch);
  if(owner!=='rebels'&&imperiumOn(s)){
    // The civil-war commander already allocates the reserve and issues
    // defensive orders. A generic frontier watch must not pre-empt the
    // whole Italian operation, unless the court explicitly chose to hold.
    const fieldCommandActive=s.front&&['caesar','senate'].includes(owner)&&
      front.civil(s,'caesar','senate')&&s.doctrines?.[owner]!=='guard';
    if(strongPlanning&&!fieldCommandActive&&['defend','recover','stabilize'].includes(strategy?.goal)){
      for(const id of defendReportedFronts(s,owner,occupationWatch))watch.add(id);
    }
    // Do not pay for a camp in an occupied district and send away its
    // only builders on the same turn. Reassess access, manpower and supply
    // every month. Existing operations and relief orders take precedence.
    if(strongPlanning&&!fieldCommandActive){
      const pledged=jointReservedArmies(s,owner);
      for(const r of owned){
        if(!r.legalSovereign||r.legalSovereign===owner)continue;
        const minimum=footholdCrewRequired(s,r,owner);
        if(!minimum)continue;
        const crew=s.armies.filter(a=>a.owner===owner&&a.region===r.id&&a.men>=minimum&&
          !a.move&&!a.siege&&!a.reorg&&!a.training&&!pledged.has(a.id)&&!planControlled(s,a.id)&&
          !['active','paused'].includes(a.expedition?.status)&&!fieldPost(a)&&a.order?.source!=='frontier_ai'&&
          !['cut_off','partial'].includes(a.expeditionSupply?.status))
          .sort((a,b)=>a.men-b.men||a.id.localeCompare(b.id))[0];
        if(crew)watch.add(crew.id);
      }
    }
    // The four-path command reserves a garrison until its paid
    // administration project finishes. Open Eurasia leaves the column
    // available to the expedition planner for its supply road home.
    if(s.paths&&strongPlanning&&!romanFrontActive(s,owner)){
      const pledged=jointReservedArmies(s,owner);
      for(const r of owned){
        if(r.administrativeStatus!=='occupied'||r.administrationProject?.owner!==owner)continue;
        const garrison=s.armies.filter(a=>a.owner===owner&&a.region===r.id&&a.men>=1000&&
          !a.move&&!a.reorg&&!a.siege&&!pledged.has(a.id)&&!planControlled(s,a.id)&&
          !['active','paused'].includes(a.expedition?.status)&&a.order?.source!=='frontier_ai'&&
          a.expeditionSupply?.status!=='cut_off').sort((a,b)=>a.men-b.men||a.id.localeCompare(b.id))[0];
        if(garrison&&(garrison.order?.kind==='guard'||fieldCommand(s,garrison.id,'guard',null,owner).ok))
          watch.add(garrison.id);
      }
    }
    if((s.month+owner.length)%6===0||!s.world.aiFormationPlans?.[owner])aiDesignFormations(s,owner);
    if(strongPlanning||s.month%3===0)aiBattlePlans(s,owner,{estimatedStrength,log,exclude:watch,reserved:a=>front.localCommand(s,a)||jointReservedArmies(s,owner).has(a.id)});
    proposeAiJointOperation(s,owner,{sendLetter,courierMonths,autoplayPlayer});
    if(!hasJointCommitment(s,owner))shareAiOperation(s,owner,{sendLetter,autoplayPlayer});
    // Reorganize quarterly, or soon after a lost battle when a battered army is safe at home.
    const beaten=(s.battles||[]).some(b=>(b.attackerWins?b.defender.owner:b.attacker.owner)===owner&&(s.year*12+s.month)-(b.year*12+b.month)<=2);
    const canFundReorganization=owner==='han'?f.treasury>180&&forecastEconomy(s,owner).treasury>=5:(s.month%4===2&&f.treasury>70||beaten&&f.treasury>35);
    if((!fundingSurvey||beaten||f.treasury>=130)&&(s.month%4===2||beaten)&&canFundReorganization&&(!strategy||!['recover','stabilize'].includes(strategy.goal)||beaten))aiReorganize(s,owner,{exclude:new Set([...watch,...jointReservedArmies(s,owner)]),log});
  }
  const reportedNeighbors=()=>owned.flatMap(r=>adjacent(r.id).map(e=>({id:e.to,owner:reportedControl(s,owner,e.to)?.owner}))).filter(r=>r.owner);
  // Review bounded, private opportunity estimates when observed wars change or
  // at most once per quarter. Reports may be stale or wrong; no missing enemy
  // sighting is treated as an empty garrison.
  let review=null;
  if(owner!=='rebels'&&owned.length){
    s.world.multipolarPlans||={};const date=s.year*12+s.month,signature=opportunityEvidenceSignature(s,owner),old=s.world.multipolarPlans[owner];
    if(!old||old.signature!==signature||date-old.date>=3){review={date,signature,opportunities:assessOpportunities(s,owner,estimatedStrength),lastAction:old?.lastAction||null};s.world.multipolarPlans[owner]=review}else review=old;
    if(review.date===date&&(!review.lastAction||date-review.lastAction.date>=12)){
      const expansion=imperiumOn(s)&&!romanFrontActive(s,owner)&&s.paths?.nations[owner]?.goal===2&&date>-565&&f.food>35&&f.stability>=48&&!s.wars.some(w=>w.includes(owner)&&w.some(enemy=>enemy!==owner&&s.regions.some(r=>reportedControl(s,owner,r.id)?.owner===enemy&&adjacent(r.id).some(link=>region(s,link.to)?.owner===owner))))&&review.opportunities.find(x=>!rebuildingRelations(s,owner,x.target)&&x.border&&x.readiness&&!x.allied&&!x.treaty&&!isWar(s,owner,x.target)&&x.relation<20&&x.ownStrength>x.estimate*1.25);
      if(expansion&&diplomacy(s,owner,expansion.target,'war'))review.lastAction={kind:'capital_campaign',target:expansion.target,date};
      const chance=!expansion&&review.opportunities.find(x=>!rebuildingRelations(s,owner,x.target)&&x.border&&x.readiness&&x.knownWars>0&&x.relation<0&&!x.allied&&!x.treaty&&!isWar(s,owner,x.target)&&x.score>=14&&x.ownStrength>x.estimate*1.25);
      // Avoid opening a second war while facing an acute domestic or supply crisis.
      // A reported war used to lead to the same roll at a narrow edge and
      // at overwhelming odds. Reward only the assessed surplus. Intelligence
      // about commitments, personality and support is already in the score.
      const willingness=chance?0.22+Math.min(0.30,Math.max(0,chance.score-14)*0.025):0;
      if(chance&&f.food>=30&&f.stability>=45&&strategicRoll(s,owner,1)<willingness&&diplomacy(s,owner,chance.target,'war'))review.lastAction={kind:'opportunistic_war',target:chance.target,date};
      else if(!chance&&f.food>=40&&f.stability>=55&&!s.wars.some(w=>w.includes(owner))){
        const breach=review.opportunities.find(x=>!rebuildingRelations(s,owner,x.target)&&x.border&&x.readiness&&x.treaty&&!x.allied&&x.knownWars>=2&&x.relation<=-30&&['conqueror','schemer'].includes(x.personality)&&x.score+12>=23);
        const treaty=breach&&activeAgreement(s,owner,breach.target,'non_aggression');
        if(treaty&&strategicRoll(s,owner,2)<.12&&terminateAgreement(s,treaty.id,owner).ok)review.lastAction={kind:'treaty_breach',target:breach.target,date};
      }
    }
  }
  const reservedObjectives=jointReservedObjectives(s,owner),reservedArmies=jointReservedArmies(s,owner);
  if(strongPlanning)manageFieldPost(s,owner,reservedArmies,postOpportunity);
  if(strongPlanning&&s.eurasia)campaignQuartermaster(s,owner,reservedArmies);
  if(strongPlanning&&s.eurasia)for(const army of s.armies){
    if(army.owner!==owner||!army.expedition||reservedArmies.has(army.id)||watch.has(army.id))continue;
    if(recoverExpedition(s,army,frontierReserve(s,owner))){watch.add(army.id);break}
  }
  // Respect the field rendezvous between reviews. A paid mission can
  // still be broken by combat, a change of command or an explicit order.
  if(strongPlanning)for(const scout of s.controlScouts||[]){
    if(scout.actor===owner&&scout.fieldArmyId&&scout.status==='pending'){
      const party=army(s,scout.fieldArmyId);
      if(party?.owner===owner&&party.region===scout.origin&&!party.move)watch.add(party.id);
    }
  }
  const enemies=s.regions.filter(r=>!reservedObjectives.has(r.id)&&isWar(s,owner,reportedControl(s,owner,r.id)?.owner));
  if(owner!=='rebels'&&!['caesar','senate'].includes(owner))respondToFrontierReports(s,owner,{issueOrder:fieldCommand,canCommand:a=>!occupationWatch.has(a.id)&&!(s.paths&&watch.has(a.id))&&!planControlled(s,a.id)});
  // IMPERIUM: armies under an automatic operational plan or reorganizing follow that plan.
  const available=s.armies.filter(a=>a.owner===owner&&!watch.has(a.id)&&!a.move&&!a.siege&&!a.reorg&&a.men>1200&&!planControlled(s,a.id));
  const objective=front.strategy(s,owner,enemies,owned);
  if(objective&&s.month%3===0)front.fieldAction(s,null,'exchange',owner);
  // Give the civil command first call on the Italian front.
  if(!romanFrontActive(s,owner)){
    pursueSeats(s,owner,available.filter(a=>!reservedArmies.has(a.id)&&!['active','paused'].includes(a.expedition?.status)&&!front.localCommand(s,a)),reservedObjectives);
  }
  const observedPressure=strongPlanning?observeAttackPattern(s,owner):null;
  // Revisit a depot road between quarterly reviews while envoys are
  // travelling or have just returned. A letter itself grants no access.
  const depotTalks=new Set();
  const hasStores=strongPlanning&&enemies.length&&s.regions.some(r=>r.localEntities?.some(site=>site.foothold?.owner===owner&&site.foothold.stockFood>0));
  const building=strongPlanning&&s.armies.find(b=>b.owner===owner&&b.expedition?.forwardPost)?.expedition;
  if(building)depotTalks.add(building.destination);
  if(strongPlanning&&enemies.length){
    for(const r of s.regions){
      if(r.owner!==owner&&r.localEntities?.some(site=>site.access?.[owner]>s.year*12+s.month+6&&
          localDiscoveryLevel(s,owner,site.id)>=3&&!site.foothold))
        depotTalks.add(r.id);
    }
  }
  if(hasStores||depotTalks.size){
    for(const letter of s.world.agreementLetters||[]){
      if(letter.actor!==owner||letter.type!=='military_access')continue;
      const date=letter.delivered||letter.sent;
      if(letter.status==='pending'||letter.status==='accepted'&&s.year*12+s.month-(date.year*12+date.month)<3)
        for(const id of letter.access?.permittedTerritories||[])depotTalks.add(id);
    }
  }
  for(const a of available){
    if(a.move||!s.armies.includes(a))continue;
    // A scheduled AI expedition owns its army's next movement. At a planned
    // depot stop, resume through the same live permission and supply checks
    // used by the player; after an interrupted battle, ordinary AI may replan.
    if(['active','paused'].includes(a.expedition?.status)){
      // A battle pauses even a victorious arrival. Finish the current leg
      // only at the ordered stop. Reassess the next frontier next month.
      if(a.expedition.advance&&a.expedition.reason==='battle'&&a.expedition.destination===a.region&&
         validDistantCampaign(s,a)&&resumeExpedition(s,a.id,owner).ok)continue;
      if(a.expedition.status==='paused'&&a.expedition.reason==='staging'){
        if(strongPlanning&&owner!=='rebels'&&provisionStagingStop(s,a))continue;
        resumeExpedition(s,a.id,owner);
      }
      // A temporary border closure or a repaired supply connection should
      // not strand an AI order until its twelve-month replanning timeout.
      // Resume through the same live access and supply checks as a player.
      if(a.expedition.status==='paused'&&(a.expedition.reason==='permission'
        ||a.expedition.reason==='supply'&&a.expeditionSupply?.status!=='cut_off'))
        resumeExpedition(s,a.id,owner);
      if(a.expedition.status==='paused'&&a.expedition.reason==='supply'&&a.expeditionSupply?.status==='cut_off'){
        const now=s.year*12+s.month;
        if((s.world.lastSupplyRecovery?.[a.id]??-Infinity)+1<=now){
          const relief=aiSupplyReliefStep(s,a,owner);
          if(relief&&issueMilitaryOrder(s,a.id,'move',relief,owner,{expedition:true}).ok){
            cancelExpedition(s,a.id,owner,'ai_replanned');
            s.world.lastSupplyRecovery||={};s.world.lastSupplyRecovery[a.id]=now;
            continue;
          }
        }
      }
      const elapsed=s.year*12+s.month-(a.expedition.started?.year*12+a.expedition.started?.month);
      if(a.expedition.status==='active'||['staging','battle_plan'].includes(a.expedition.reason)
        ||['permission','supply'].includes(a.expedition.reason)&&elapsed<12)continue;
      cancelExpedition(s,a.id,owner,'ai_replanned');
    }
    if(a.order?.source==='frontier_ai'||fieldPost(a)&&reservedArmies.has(a.id))continue;
    const here=region(s,a.region),neighbors=adjacent(a.region).map(e=>region(s,e.to)).filter(Boolean);
    const now=s.year*12+s.month,feint=s.world.aiFeints?.[owner];
    const strained=['partial','cut_off'].includes(a.expeditionSupply?.status)&&a.expeditionSupply?.strainMonths>=(a.expeditionSupply.status==='cut_off'?1:2);
    if(strained&&(s.world.lastSupplyRecovery?.[a.id]??-Infinity)+1<=now){
      const relief=aiSupplyReliefStep(s,a,owner);
      if(relief&&issueMilitaryOrder(s,a.id,'move',relief,owner).ok){s.world.lastSupplyRecovery||={};s.world.lastSupplyRecovery[a.id]=now;if(s.front&&['caesar','senate'].includes(owner))a.lastRelief={from:a.region,at:now};continue}
    }
    if(feint?.army===a.id){
      if(a.region===feint.destination&&now>=feint.returnAt&&region(s,feint.origin)?.owner===owner){delete s.world.aiFeints[owner];if(issueMilitaryOrder(s,a.id,'move',feint.origin,owner).ok)continue}
      else if(a.region!==feint.origin&&a.region!==feint.destination||now>feint.returnAt+Math.max(3,a.move?.totalMonths||0))delete s.world.aiFeints[owner];
    }
    const threatened=neighbors.filter(r=>isWar(s,owner,reportedControl(s,owner,r.id)?.owner));
    const estimate=r=>{const rival=reportedControl(s,owner,r.id)?.owner;return rival&&isWar(s,owner,rival)?estimatedStrength(s,owner,rival)/Math.max(1,s.regions.filter(x=>reportedControl(s,owner,x.id)?.owner===rival).length):0};
    if(a.trainingMonth===now)continue;
    if(!reservedArmies.has(a.id)&&front.fieldOrders(s,a,objective,threatened,estimate,fieldCommand))continue;
    const ownSupport=neighbors.filter(r=>r.owner===owner).reduce((sum,r)=>sum+s.armies.filter(b=>b.owner===owner&&b.region===r.id&&!b.move&&b.id!==a.id).reduce((n,b)=>n+b.men,0),0);
    // Keep a real capital reserve while the Hexi garrison conducts frontier
    // operations. A recorded loss of Hexi releases it for a counterattack.
    if(owner==='han'&&a.id==='hanCapitalGuard'&&here.id==='hanGuanzhong'&&region(s,'hanHexi')?.owner==='han'){
      if(a.order?.kind!=='guard')fieldCommand(s,a.id,'guard',null,owner);continue;
    }
    if(strongPlanning&&distantCampaign(s,a,enemies,reservedArmies,strategy,estimate))continue;
    // An oasis court defends its own approach when its *reported* opponent is
    // stronger; it does not gain hidden access to Han army strength.
    if(owner==='shanshan'&&here.owner===owner&&threatened.length&&estimatedStrength(s,owner,'han')>strength(s,owner)*1.25){
      if(a.order?.kind!=='guard')fieldCommand(s,a.id,'guard',null,owner);continue;
    }
    if(['caesar','senate'].includes(owner)&&threatened.some(r=>estimate(r)>a.men*1.7)&&a.morale<48){const safe=neighbors.filter(r=>r.owner===owner).sort((x,y)=>y.supply-x.supply)[0];if(safe&&fieldCommand(s,a.id,'retreat',safe.id,owner).ok)continue}
    if(['caesar','senate'].includes(owner)&&here.owner===owner&&threatened.length&&here.supply*1000<a.men*.75){const safe=neighbors.filter(r=>r.owner===owner&&r.supply>here.supply).sort((x,y)=>y.supply-x.supply)[0];if(safe&&fieldCommand(s,a.id,'move',safe.id,owner).ok)continue}
    if(observedPressure===here.id&&here.owner===owner&&threatened.length&&(a.morale<65||f.food<30)){fieldCommand(s,a.id,here.fort?'guard':'defend',null,owner);continue}
    if(['caesar','senate'].includes(owner)&&here.owner===owner&&threatened.length&&threatened.every(r=>estimate(r)>a.men*1.25)){
      // Only move toward a materially stronger nearby force. Sending similarly
      // sized armies toward one another makes them exchange positions forever.
      const support=neighbors.find(r=>r.owner===owner&&r.supply*1000>=a.men*.75&&s.armies.filter(b=>b.owner===owner&&b.region===r.id&&b.id!==a.id&&!b.move).reduce((n,b)=>n+b.men,0)>a.men*1.25);
      if(support&&fieldCommand(s,a.id,'move',support.id,owner).ok)continue;
      fieldCommand(s,a.id,here.fort||here.tax>=7?'guard':'defend',null,owner);continue;
    }
    if(strategy && ['recover','stabilize'].includes(strategy.goal) && here.owner===owner && threatened.length){fieldCommand(s,a.id,'defend',null,owner);continue}
    // A limited feint uses an existing smaller force and an actual movement to
    // another known frontier. Observers may see and interpret that movement;
    // the force returns on a later turn if its original position is still safe.
    if(strongPlanning&&strategy&&s.month===10&&here.owner===owner&&threatened.length&&!s.world.aiFeints?.[owner]&&(s.world.lastFeint?.[owner]??-Infinity)+24<=now&&s.armies.some(b=>b!==a&&b.owner===owner&&b.region===a.region&&!b.move&&!b.siege&&b.men>=a.men)){
      const alternate=neighbors.find(r=>r.owner===owner&&r.supply*1000>=a.men&&adjacent(r.id).some(e=>e.to!==a.region&&isWar(s,owner,reportedControl(s,owner,e.to)?.owner)));
      if(alternate&&fieldCommand(s,a.id,'move',alternate.id,owner).ok){s.world.aiFeints||={};s.world.lastFeint||={};s.world.aiFeints[owner]={army:a.id,origin:here.id,destination:alternate.id,returnAt:now+(a.move?.totalMonths||1)};s.world.lastFeint[owner]=now;continue}
    }
    if(!autoplayPlayer&&s.courtsAI&&!reservedArmies.has(a.id)&&here.owner===owner&&
       !['recover','stabilize'].includes(strategy?.goal)&&
       tryInterdiction(s,a,threatened.filter(r=>reportedControl(s,owner,r.id)?.owner===s.player&&!reservedObjectives.has(r.id))))continue;
    if(strongPlanning&&strategy?.goal==='diplomacy'&&here.owner===owner&&!reservedArmies.has(a.id)&&
       considerFrontierPatrol(s,a,review,now))continue;
    const sharedTarget=coalitionMilitaryObjective(s,owner);
    const targets=enemies.map(r=>({r,d:(imperiumOn(s)&&s.paths?.nations[owner]?.goal===2&&Object.values(s.paths.seats).includes(r.id)?-70:0)+Math.hypot(r.x-region(s,a.region).x,r.y-region(s,a.region).y),shared:sharedTarget&&reportedControl(s,owner,r.id)?.owner===sharedTarget})).sort((x,y)=>Number(!!y.shared)-Number(!!x.shared)||x.d-y.d);
    // A column can use a stocked depot or live entirely off its own
    // connected land corridor if it can fund the whole march.
    const lastExpeditionEnd=a.expedition?.finished?.year*12+a.expedition?.finished?.month;
    if(strongPlanning&&owner!=='rebels'&&!reservedArmies.has(a.id)&&(s.month%3===2||depotTalks.size)&&!['recover','stabilize'].includes(strategy?.goal)&&here.owner===owner&&!threatened.length
      &&a.men>=3000&&a.morale>=60&&f.food>=25&&f.treasury>=20
      &&(!Number.isFinite(lastExpeditionEnd)||now-lastExpeditionEnd>=3)){
      let ordered=false;
      const closedRoads=[],postRoads=[];
      let awaitThaw=false;
      for(const {r} of targets.slice(0,4)){
        // Among lawful alternatives, prefer the corridor with less projected
        // ration exposure. A shortage is still a risk, not an automatic veto:
        // field armies can march while underfed and pay real attrition.
        const options=[...(planRoutes(s,a.id,r.id).routes||[])].sort((left,right)=>(left.brief?.marchSupply?.knownRations?.shortfall??Infinity)-(right.brief?.marchSupply?.knownRations?.shortfall??Infinity)||left.score-right.score);
        for(const route of options){
          if(route.nodes.length<3||route.nodes.length>6||!route.brief?.homeBase||
             route.legs.slice(0,-1).some(leg=>isWar(s,owner,leg.reportedOwner)))continue;
          const interior=new Set(route.nodes.slice(1,-1));
          const negotiated=depotTalks.size&&[...interior].some(id=>depotTalks.has(id));
          if(s.month%3!==2&&!negotiated)continue;
          if((hasStores||building)&&route.status==='requires_permission')closedRoads.push(route);
          if(['legal','treaty','supply_risk','requires_permission'].includes(route.status)&&
             !route.brief.outposts.some(post=>interior.has(post.theater)))postRoads.push(route);
          if(route.legs.some(leg=>!['legal','treaty'].includes(leg.status)))continue;
          const depots=route.brief.staging.filter(point=>interior.has(point.theater)&&point.depotId&&point.storedFood>=route.brief.monthlyDepotFood);
          // A late reply may arrive in winter. Allow the pass to reopen
          // instead of falling through to an unfed direct march.
          if(negotiated&&route.status==='blocked'&&depots.length)awaitThaw=true;
          if(!['legal','treaty','supply_risk'].includes(route.status))continue;
          const first=route.brief.marchSupply.legs[0];
          if(first?.food==null)continue;
          // Every whole field month can replace one month's march food.
          // Round a smaller reserve down to the number of whole units it covers.
          const monthly=monthlyMarchRations(first.food,first.months);
          const required=Math.max(0,first.food-Math.floor((a.fieldRations||0)*monthly/a.men));
          let missing=Math.max(0,required-(a.provisions||0));
          // A forward party can arrange the road but cannot feed its parent
          // remotely. Check the actual departure again after the convoy arrives.
          if(missing&&building?.postSource===a.id&&building.forwardPost===r.id&&
             depots.some(point=>point.theater===building.destination&&point.theater===route.nodes[1])){
            const load=departureLoad(s,a,first.food,first.months);
            if(load>=missing&&f.food-route.frontierCost.food-load>=8)missing=0;
          }
          if(!depots.length){
            const cover=route.brief.marchSupply.knownRations;
            // Never count a foreign granary or a prospective conquest. The
            // normal monthly march still debits only food actually on hand.
            if(cover.status!=='covered'||cover.depotLoaded||route.legs.some(leg=>leg.sea)
              ||route.nodes.slice(0,-1).some(id=>region(s,id)?.owner!==owner)
              ||f.food-cover.homeLoaded-(route.frontierCost?.food||0)<8
              ||missing||estimate(r)>a.men*1.05)continue;
          }
          // The planning estimate may count a home depot, but the actual
          // expedition must carry enough paid rations for its first leg.
          if(missing){
            const departure=(here.localEntities||[]).filter(entity=>entity.foothold?.owner===owner)
              .sort((left,right)=>left.id.localeCompare(right.id))
              .map(entity=>({entity,quote:footholdRationLoadQuote(s,entity.id,a.id,owner)}))
              .filter(item=>item.quote.ok);
            if(!departure.length||required>departure[0].quote.capacity
              ||departure.reduce((total,item)=>total+item.quote.max,0)<missing)continue;
            let stillMissing=missing;
            for(const {entity} of departure){
              const quote=footholdRationLoadQuote(s,entity.id,a.id,owner);
              if(!quote.ok)continue;
              const loaded=loadArmyAtFoothold(s,entity.id,a.id,Math.min(stillMissing,quote.max),owner);
              if(loaded.ok)stillMissing-=loaded.loaded;
              if(!stillMissing)break;
            }
            if(stillMissing)continue;
          }
          const stops=route.nodes.filter(id=>depots.some(point=>point.theater===id));
          if(startExpedition(s,a.id,route.nodes,owner,{stagingStops:stops,stagingAutoLoad:stops}).ok){
            if(!depots.length)a.expedition.homeRoadTarget=route.legs.at(-1).reportedOwner;
            ordered=true;break
          }
        }
        if(ordered)break;
      }
      if(ordered||awaitThaw||closedRoads.length&&requestExpeditionPassage(s,a,closedRoads,frontierReserve(s,owner)))continue;
      if(postRoads.length&&!s.armies.some(b=>b.owner===owner&&fieldPost(b))&&
         prepareForwardPost(s,a,postRoads,frontierReserve(s,owner)))continue;
    }
    // Even if food drops below the planning threshold, do not fall through
    // to an ordinary march while this army's first delivery is outstanding.
    if(building&&(!building.postSource||building.postSource===a.id)&&building.nodes[0]===a.region&&
       !threatened.length&&!reservedArmies.has(a.id)&&enemies.some(r=>r.id===building.forwardPost)&&
       now-(building.started.year*12+building.started.month)<8&&
       !localEntity(s,building.localObjectiveId)?.foothold?.stockFood)continue;
    let heldForPreparation=false;
    for(const {r} of targets){
      let step=shortestStep(s,a.region,r.id,owner,a);
      if(!step&&strongPlanning&&strategy?.goal==='campaign'&&here.owner===owner&&f.food>=30&&f.treasury>=45&&a.morale>=70&&a.men>=5000&&(s.world.lastUnauthorizedAttempt?.[owner]??-Infinity)+12<=now){
        const proposed=oneBreachStep(s,a.region,r.id,owner);
        const reported=proposed&&reportedControl(s,owner,proposed.step)?.owner;
        const access=proposed&&militaryAccessStatus(s,owner,proposed.step,reported);
        if(proposed&&!reservedObjectives.has(proposed.step)&&reported){
          // Seek scoped passage before a deliberate breach. A pending answer
          // holds the army; a refusal can still lead to a later risky order.
          const borderOwner=proposed.step===proposed.breach&&reportedControl(s,owner,proposed.breach)?.owner;
          let confirmedRefusal=false;
          if(borderOwner&&borderOwner!==owner&&s.factions[borderOwner]&&!isWar(s,owner,borderOwner)&&!access.allowed){
            const prior=(s.world.agreementLetters||[]).findLast(x=>x.actor===owner&&x.target===borderOwner&&x.type==='military_access'&&x.access?.permittedTerritories?.includes(proposed.breach));
            if(prior?.status==='pending'){heldForPreparation=true;break}
            const lastSent=prior?.sent?.year*12+prior?.sent?.month;
            confirmedRefusal=prior?.status==='refused'&&prior.phase==='delivered'&&!prior.patrol&&now-lastSent<12;
            if(!Number.isFinite(lastSent)||now-lastSent>=12){
              const request=sendAgreementProposal(s,owner,borderOwner,'military_access',{access:{permittedParty:owner,permittedTerritories:[proposed.breach]}});
              if(request.ok||request.reason==='pending'){heldForPreparation=true;break}
            }
          }
          if(access.allowed&&['own','treaty','limited_treaty'].includes(access.basis)){
            if(fieldCommand(s,a.id,'move',proposed.step,owner).ok)break;
          }else if(!access.allowed&&borderOwner&&confirmedRefusal&&!(s.borderIncidents||[]).some(incident=>incident.attacker===owner&&incident.defender===reported&&['open','protested'].includes(incident.status))){
            if(fieldCommand(s,a.id,'unauthorized_entry',proposed.step,owner).ok){
              s.world.lastUnauthorizedAttempt||={};s.world.lastUnauthorizedAttempt[owner]=now;break;
            }
          }
        }
      }
      if(step&&step!==a.region&&!reservedObjectives.has(step)){const defenderOwner=reportedControl(s,owner,step)?.owner;const hostile=isWar(s,owner,defenderOwner),theaters=s.regions.filter(x=>reportedControl(s,owner,x.id)?.owner===defenderOwner).length,estimate=hostile?estimatedStrength(s,owner,defenderOwner):0;const defenders=hostile?estimate/Math.max(1,theaters):0;
      // A depleted home store must not turn a rejected forward expedition
      // into an unfed ordinary march along the very same road.
      if(building?.postSource===a.id&&building.nodes[0]===a.region&&step===building.destination&&
         !threatened.length&&!reservedArmies.has(a.id)){
        const quote=previewMarch(s,a.id,step);
        if(!quote.ok)continue;
        if(quote.provisionCost>a.provisions){
          const load=departureLoad(s,a,quote.provisionCost,quote.months);
          if(quote.provisionCost>a.provisions+load||f.food-quote.frontierCost.food-load<8)continue;
        }
      }
      const next=region(s,step),nextThreatened=adjacent(step).some(e=>isWar(s,owner,reportedControl(s,owner,e.to)?.owner));
      if(!hostile&&front.backtrack(s,a,step)&&(!nextThreatened||threatened.length||step!==objective?.base))continue;
      if(strongPlanning&&strategy&&!hostile&&next.owner===owner&&nextThreatened&&next.supply*1000<a.men*.75&&here.supply>next.supply)continue;
      if(defenders>a.men*(internalOpponent(defenderOwner)?2:({hard:1.15,expert:1.05}[s.difficulty]||1.35))||f.food<0){if(hostile&&(strongPlanning||level==='standard'&&(owner==='caesar'||owner==='senate'&&imperiumOn(s)))){heldForPreparation=true;if(here.owner===owner)break}continue}
      if(hostile&&(strongPlanning||level==='standard'&&(owner==='caesar'||owner==='senate'&&imperiumOn(s)))&&strategy&&!internalOpponent(defenderOwner)){
       const dest=region(s,step),now=s.year*12+s.month,sightings=Object.values(s.knowledge?.[owner]?.[defenderOwner]?.sightings||{}).filter(x=>{const age=now-((x.observationYear??x.year)*12+(x.observationMonth??x.month));return x.region===step&&isDeliveredReport(s,x)&&age>=0&&age<=12}).length;
       const fortReport=reportedFortification(s,owner,step),estimatedFort=fortReport&&!fortReport.stale?fortReport.band[0]:1;
       const assessment=(unit)=>assessAttack({ownMen:unit.men,morale:unit.morale,skill:unit.skill,experience:unit.experience,food:f.food,estimatedTotal:estimate,reportedTheaters:theaters,sightings,terrain:dest.terrain,fort:estimatedFort,difficulty:s.difficulty});
       if(!assessment(a).favorable&&here.owner===owner){
        combineForAttack(s,owner,a,new Set([...reservedArmies,...watch]),unit=>assessment(unit).favorable);
       }
       if(!assessment(a).favorable){heldForPreparation=true;if(here.owner===owner)break;continue}
      }
      fieldCommand(s,a.id,defenders?'attack':'move',step,owner);break}}
    // A cautious force can prepare for a later offensive using real manpower,
    // money and food. It never receives fabricated troops or enemy numbers.
    const period=s.year*12+s.month;s.world.lastPreparation||={};
    if(heldForPreparation&&!a.move&&!a.siege&&here.owner===owner&&f.treasury>80&&f.food>40&&f.manpower>6000&&a.men+1000<=here.supply*1000&&s.world.lastPreparation[owner]!==period){
      const prepared=fieldCommand(s,a.id,a.morale<65?'rally':'reinforce',null,owner);
      if(prepared.ok)s.world.lastPreparation[owner]=period;
    }
  }
  // Recheck after movement choices so a withdrawing force needs no new treaty.
  if(owner!=='rebels')requestSupplyPassage(s,owner,frontierReserve(s,owner));
  if(s.front?.mobilized?.[owner]!==s.year*12+s.month&&front.allowRecruit(s,owner,owned)&&f.treasury>65&&f.food>30&&forecastEconomy(s,owner).food+f.food>=0&&f.manpower>5500&&s.armies.filter(a=>a.owner===owner&&a.men>0).length<Math.max(2,Math.ceil(owned.length*.75))&&s.month%4===0&&(!strategy||!['recover','stabilize'].includes(strategy.goal))){
    const border=owned.find(r=>adjacent(r.id).some(e=>isWar(s,owner,reportedControl(s,owner,e.to)?.owner)));
    if(border&&!(owner!=='rebels'&&imperiumOn(s)&&aiRecruitFormation(s,owner,border.id,{log}).ok))recruit(s,border.id,owner);
  }
  if(f.stability<45&&f.treasury>25){f.treasury-=10;f.stability+=3}
  if(owner!=='rebels'&&s.month===7&&f.treasury>40){
    const institution=(s.world.religiousInstitutions||[]).find(o=>owned.some(r=>r.id===o.region)&&((o.relations[owner]??0)<-15||owned.find(r=>r.id===o.region)?.population?.satisfaction<40));
    if(institution){const relation=institution.relations[owner]??0;religiousPolicy(s,owner,institution.id,relation<0?'tolerance':'negotiate')}
  }
  // Infrequent inquiries use reported frontiers and a per-court cooldown;
  // every recipient, including another AI, decides independently.
  if(owner!=='rebels'&&s.month%6===5&&f.treasury>60&&strategicRoll(s,owner,819)<.18){
    const now=s.year*12+s.month,recent=target=>(s.inquiries||[]).some(x=>x.actor===owner&&x.target===target&&now-(x.sentYear*12+x.sentMonth)<24);
    const stale=knownTreatyDocuments(s,owner).map(d=>({d,target:d.kind==='coalition'&&d.leader!==owner?d.leader:d.parties.find(p=>p!==owner),received:(d.receivedYear??d.year)*12+(d.receivedMonth??d.month)})).filter(x=>x.target&&now-x.received>=12&&!recent(x.target)).sort((a,b)=>a.received-b.received||a.target.localeCompare(b.target))[0];
    if(stale)sendInquiry(s,owner,stale.target,'treaty_status',{treatyReference:stale.d.reference||stale.d.id});
    else{
     const targets=[...new Set(reportedNeighbors().map(x=>x.owner))].filter(id=>id!==owner&&id!=='rebels'&&courtReports[id]&&!isWar(s,owner,id)&&!recent(id)).sort();
     if(targets.length){const target=targets[Math.floor(strategicRoll(s,owner,820)*targets.length)],subjects=['leaders','availability','representative'];sendInquiry(s,owner,target,subjects[Math.floor(strategicRoll(s,owner,821)*subjects.length)])}
    }
  }
  // A faction may write about its own captured personnel, without exposing a
  // letter to the player until its outward journey reaches the holder.
  if(owner!=='rebels'&&s.month%6===3&&f.treasury>35){
    const captive=s.world.captives.find(c=>c.owner===owner&&c.holder!==owner&&s.factions[c.holder]&&c.state==='held'&&!s.releaseRequests.some(r=>r.captiveId===c.id&&!r.initiatedByHolder&&((s.year-r.year)*12+s.month-r.month<12)));
    if(captive)requestAgentRelease(s,owner,captive.id);
  }
  // Courts may independently return a detained foreign agent as a diplomatic
  // gesture. Pending requests en route are not visible to the holder.
  if(owner!=='rebels'&&s.month%6===4&&strategicRoll(s,owner,527)<.25){
    const captive=s.world.captives.find(c=>c.holder===owner&&c.owner!==owner&&c.state==='held'&&FACTIONS[c.owner]&&!isWar(s,owner,c.owner)&&relation(s,owner,c.owner)>=20&&!s.releaseRequests.some(r=>r.captiveId===c.id&&r.holder===owner&&['awaiting_decision','returning'].includes(r.status)));
    if(captive)offerAgentHandover(s,owner,captive.id);
  }
  if(['caesar','senate'].includes(owner)&&s.month===2&&f.treasury>40&&s.wars.some(w=>w.includes(owner))&&f.treasury-8>=frontierReserve(s,owner))queueMission(s,owner,owner,'counter','counter_spies');
  if(owner!=='rebels'&&s.difficulty==='expert'&&s.month===4&&f.treasury>65&&strategicRoll(s,owner,212)<.3){
    const rival=[...new Set(reportedNeighbors().map(x=>x.owner))].filter(id=>id!==owner&&id!=='rebels'&&s.factions[id]&&(isWar(s,owner,id)||relation(s,owner,id)<-15)).sort((a,b)=>relation(s,owner,a)-relation(s,owner,b)||a.localeCompare(b))[0];
    if(rival)queueMission(s,owner,rival,'spy','secret_treaty');
  }
  if(owner!=='rebels' && s.month===8 && f.treasury>=(owner==='han'?170:25)){const enemy=s.wars.find(w=>w.includes(owner))?.find(x=>x!==owner);if(enemy&&enemy!=='rebels')queueMission(s,owner,enemy,'spy','strength')}
  // Rival Roman commands investigate and act on their own reports, not on the
  // concealed state of the Egyptian court. An old report may lead nowhere.
  if(['caesar','senate'].includes(owner)&&s.month===6&&f.treasury>45)queueMission(s,owner,'egypt','spy','claimants');
  if(['caesar','senate'].includes(owner)&&s.month===9&&f.treasury>45)queueMission(s,owner,'parthia','spy','claimants');
  if(['caesar','senate'].includes(owner)&&s.month===10&&f.treasury>45)for(const court of ['egypt','parthia'])if(canMediate(s,owner,court)){requestMediation(s,owner,court);break}
  if(['caesar','senate'].includes(owner)&&s.difficulty==='expert'&&s.month===3&&f.treasury>50){const rival=owner==='caesar'?'senate':'caesar';for(const person of reportedHealthSubjects(s,owner,rival)){const representative=claimantRepresentatives(s,owner,person)[0];if(representative&&offerPoliticalContact(s,owner,rival,person,representative).ok)break}}
  if(owner!=='rebels'&&s.difficulty==='expert'&&s.month===9&&f.treasury>50){for(const report of reportedMovements(s,owner).filter(x=>x.parent!==owner&&x.leader&&!['settled','collapsed','defeated','victorious'].includes(x.stage))){const representative=claimantRepresentatives(s,owner,report.leader)[0];if(representative&&offerMovementSupport(s,owner,report.id,representative).ok)break}}
  if(owner!=='rebels'&&s.difficulty==='expert'&&s.month===11&&f.treasury>55){const report=reportedMovements(s,owner).find(x=>x.parent!==owner&&['crisis','armed'].includes(x.stage)&&relation(s,owner,x.parent)<-30&&!s.world.movementRecognitions?.[owner]?.[x.id]);if(report)recognizeMovement(s,owner,report.id)}
  if(owner!=='rebels'&&s.month===12){for(const court of ['egypt','parthia']){if(f.treasury<=35)break;if(court===owner)continue;const connected=reportedNeighbors().some(x=>x.owner===court)||reportedDiplomacy(s,owner).some(x=>x.status==='active'&&x.parties.includes(owner)&&x.parties.includes(court));if(!connected)continue;const claimant=aiClaimantChoice(s,owner,court);if(claimant)supportClaimant(s,owner,court,claimant)}}
  if(owner!=='rebels' && s.month===12){
    const review=s.paths?.nations[owner]?.campaignReview;
    // Do not let a defunct court at the head of the wars list monopolize
    // diplomacy. An established, stalled kingdom may offer an actual truce
    // to a known opponent. The recipient can still decline or ignore it.
    const stalled=review&&review.goal===s.paths.nations[owner].goal&&s.paths.time-s.paths.start>=156&&s.paths.time-review.since>=60&&
      review.best>=35&&!romanFrontActive(s,owner);
    const opponents=s.wars.filter(w=>w.includes(owner)).map(w=>w.find(x=>x!==owner));
    const neighbours=stalled?reportedNeighbors():[];
    const foreign=stalled?opponents.filter(x=>x!=='rebels'&&!internalOpponent(x)):[];
    const adjacentWars=foreign.filter(x=>neighbours.some(r=>r.owner===x));
    const contacts=adjacentWars.length?adjacentWars:foreign;
    const quiet=opponents.filter(x=>!internalOpponent(x)&&quietFront(s,owner,x)&&!hasPendingInquiry(s,owner,x));
    const contact=quiet.length?quiet[Math.abs(s.year)%quiet.length]:contacts.length?contacts[Math.abs(s.year)%contacts.length]:null;
    const enemy=contact||opponents[0];
    const internal=internalOpponent(enemy);
    const campaignVote=s.front&&front.civil(s,owner,enemy)&&front.convention(s,owner);
    const exhausted=campaignVote&&front.seekSettlement(s,owner,enemy);
    const contest=campaignVote&&!exhausted&&!front.stalledAssembly(s)&&(campaignVote.held||campaignVote.votes>=2||campaignVote.opposition>=2)&&
      (f.stability>=25||f.food>=0||f.treasury>=0);
    // A deadlocked assembly can discuss a truce even if both governments
    // are solvent. Nothing binds the recipient before a reply is delivered.
    const deadlock=campaignVote&&(exhausted||front.stalledAssembly(s));
    const mayNegotiate=enemy&&!internal&&!contest&&!front.sustainCampaign(s,owner,enemy);
    if(mayNegotiate && (contact||deadlock||f.food<0||f.treasury<0||f.stability<35||estimatedStrength(s,owner,enemy)>strength(s,owner)*1.7)){
      const concession=!contact&&!deadlock&&estimatedStrength(s,owner,enemy)>strength(s,owner)*1.7?peaceOfferRegions(s,owner,enemy).sort((a,b)=>a.tax+a.food-b.tax-b.food||a.id.localeCompare(b.id))[0]:null;
      sendInquiry(s,owner,enemy,'peace',{offerRegion:concession?.id||null});
    }else if(['hard','expert'].includes(s.difficulty)&&opponents.length&&f.stability>=40&&f.food>=20&&
       diplomaticFunds(s,owner)>=inquiryCost(s,owner)+10&&
       !s.world.restitutionConferences?.some(c=>c.status==='pending'&&[c.proposer,c.opponent].includes(owner))){
      // One demand per year. A dead court at the front of the list must
      // not prevent bargaining with a different reported opponent.
      for(const rival of opponents){
       if(rival==='rebels'||internalOpponent(rival)||hasPendingInquiry(s,owner,rival)||
          (rival===enemy&&contest)||front.sustainCampaign(s,owner,rival)||
          front.peaceInterest(s,owner,rival)==='contest'||estimatedStrength(s,owner,rival)>strength(s,owner)*1.7)continue;
       const titleAsset=recognitionDemand(s,owner,rival);
       if(titleAsset&&sendInquiry(s,owner,rival,'peace',{titleAsset}).ok)break;
      }
    }
    if(!enemy && f.treasury>35){const neighbor=reportedNeighbors().find(r=>r.owner!==owner&&r.owner!=='rebels'&&relation(s,owner,r.owner)>=0&&!isAllied(s,owner,r.owner));if(neighbor && rnd(s)<.2&&!fundingSurvey)diplomacy(s,owner,neighbor.owner,'improve')}
  }
  // Independent courts negotiate with known neighbors; they never bind the
  // player without a decision. One candidate per review keeps work bounded.
  if(owner!=='rebels'&&['hard','expert'].includes(s.difficulty)&&s.month===6&&f.treasury>=65&&f.stability>=45){
    const candidates=[...new Set(reportedNeighbors().map(r=>r.owner))].filter(id=>id!==owner&&(autoplayPlayer||id!==s.player)&&id!=='rebels'&&s.factions[id]&&relation(s,owner,id)>=40&&!subjectRelation(s,id));
    for(const candidate of candidates){
      const estimated=estimatedStrength(s,owner,candidate);
      if(!Number.isFinite(estimated)||estimated<1000||strength(s,owner)<estimated*1.25)continue;
      if(sendAgreementProposal(s,owner,candidate,'client_kingdom').ok)break;
    }
  }
  if(owner!=='rebels'&&['hard','expert'].includes(s.difficulty)&&s.month%6===4&&f.treasury>45){
    const partners=[...new Set(reportedNeighbors().map(r=>r.owner))].filter(id=>id!==owner&&(autoplayPlayer||id!==s.player)&&id!=='rebels'&&FACTIONS[id]&&!isWar(s,owner,id)).sort((a,b)=>relation(s,owner,b)-relation(s,owner,a)||a.localeCompare(b));
    for(const partner of partners){
      const ownEnemies=s.wars.filter(w=>w.includes(owner)).map(w=>w.find(x=>x!==owner)),known=reportedDiplomacy(s,owner);const sharedEnemy=ownEnemies.some(enemy=>known.some(doc=>doc.kind==='war'&&doc.status==='active'&&doc.parties.includes(partner)&&doc.parties.includes(enemy)));
      const partnerAtWar=known.some(doc=>doc.kind==='war'&&doc.status==='active'&&doc.parties.includes(partner)&&!doc.parties.includes(owner));
      const type=sharedEnemy&&relation(s,owner,partner)>=30?'defensive':partnerAtWar&&relation(s,owner,partner)>=25&&f.treasury>=60&&f.food>=40?'military_support':'trade';
      // In October, reserve an available neutral frontier for the wartime
      // non-aggression proposal below instead of blocking it with another letter.
      if(s.month===10&&s.wars.some(w=>w.includes(owner))&&relation(s,owner,partner)>=0&&!isAllied(s,owner,partner)&&!activeAgreement(s,owner,partner,'non_aggression'))continue;
      if(activeAgreement(s,owner,partner,type)||relation(s,owner,partner)<({trade:10,military_support:25,defensive:30}[type]))continue;
      if(sendAgreementProposal(s,owner,partner,type,{secret:sharedEnemy&&strategicRoll(s,owner,211)<.35}).ok)break;
    }
  }
  // A government at war can spend real diplomatic resources to secure a
  // temporary neutral frontier. The prospective partner can decline, and a
  // player is never bound without their decision.
  if(owner!=='rebels'&&['hard','expert'].includes(s.difficulty)&&s.month===10&&f.treasury>45&&s.wars.some(w=>w.includes(owner))){
    const neutral=[...new Set(reportedNeighbors().map(r=>r.owner))].filter(id=>id!==owner&&(autoplayPlayer||id!==s.player)&&id!=='rebels'&&FACTIONS[id]&&!isWar(s,owner,id)&&!isAllied(s,owner,id)&&!activeAgreement(s,owner,id,'non_aggression')&&!activeAgreement(s,owner,id,'neutrality')&&relation(s,owner,id)>=0&&!(s.world.agreementLetters||[]).some(x=>x.actor===owner&&x.target===id&&x.status==='pending')).sort((a,b)=>relation(s,owner,b)-relation(s,owner,a)||a.localeCompare(b))[0];
    if(neutral){
      const enemy=s.wars.find(w=>w.includes(owner))?.find(id=>id!==owner);
      const reportedWar=reportedDiplomacy(s,owner).some(d=>d.kind==='war'&&d.status==='active'&&isDeliveredReport(s,d)&&d.parties.includes(neutral)&&d.parties.includes(enemy));
      const knownDuty=['defensive','offensive','military_access'].some(type=>activeAgreement(s,owner,neutral,type))||['guarantee','military_support'].some(type=>{const t=activeAgreement(s,owner,neutral,type);return t&&(t.terms?.provider||t.parties[0])===neutral});
      const type=enemy&&relation(s,owner,neutral)>=10&&!reportedWar&&!knownDuty&&strategicRoll(s,owner,327)<.35?'neutrality':'non_aggression';
      sendAgreementProposal(s,owner,neutral,type,{enemy});
    }
  }
  if(owner!=='rebels'&&['standard','hard','expert'].includes(level)&&s.month===5&&f.treasury>45&&(level!=='standard'||s.year%2===0&&(s.wars.some(w=>w.includes(owner))||s.world.strategicPlans?.[owner]?.goal==='diplomacy'))){
    const diplomatic=s.world.strategicPlans?.[owner]?.goal==='diplomacy';
    const threats=[...new Set(reportedNeighbors().map(r=>r.owner))].filter(id=>id!==owner&&id!=='rebels'&&s.factions[id]&&(coalitionInterest(s,owner,id,estimatedStrength).interested||diplomatic&&coalitionPoliticalInterest(s,owner,id).interested));
    for(const threat of threats){
      const known=new Set([...reportedNeighbors().map(x=>x.owner),...reportedDiplomacy(s,owner).filter(x=>x.status==='active'&&x.parties.includes(owner)).flatMap(x=>x.parties)]);
      const prospects=PLAYABLE.filter(id=>s.factions[id]&&known.has(id)&&id!==owner&&id!==threat&&(autoplayPlayer||id!==s.player)&&relation(s,owner,id)>=15).sort((a,b)=>relation(s,owner,b)-relation(s,owner,a)||a.localeCompare(b));
      let sent=false;
      for(let i=0;i<prospects.length-1&&!sent;i++)for(let j=i+1;j<prospects.length;j++){
        const partners=[prospects[i],prospects[j]],roster=[...partners].sort().join(':');
        // The initiating court knows that this exact roster declined or went
        // unanswered. It does not inspect a foreign treasury to infer why.
        const recentFailure=(s.world.coalitionInvitations||[]).some(x=>x.leader===owner&&x.target===threat&&[...(x.members||[])].sort().join(':')===roster&&['refused','no_reply','lapsed'].includes(x.status)&&x.sent&&s.year*12+s.month-(x.sent.year*12+x.sent.month)<(x.status==='no_reply'?12:24));
        if(recentFailure)continue;
        const kind=diplomatic&&coalitionPoliticalInterest(s,owner,threat).interested?(['hard','expert'].includes(level)&&f.treasury>75&&partners.every(id=>relation(s,owner,id)>=30)?'confederal':['hard','expert'].includes(level)&&f.legitimacy>=85&&partners.every(id=>relation(s,owner,id)>=35)?'federal':'political'):['hard','expert'].includes(level)&&s.world.strategicPlans?.[owner]?.goal==='campaign'&&coalitionOffensiveInterest(s,owner,threat,estimatedStrength).interested?'offensive':'defensive';
        if(sendCoalitionInvitation(s,owner,partners,threat,{autoplayPlayer,kind}).ok){sent=true;break}
      }
      if(sent)break;
    }
  }
  // Ask one known partner to consider the sender's existing war. Sending
  // spends resources, and a later independent reply may be lost or refused.
  if(PLAYABLE.includes(owner)&&s.month%6===1&&f.treasury>=5){
    const enemy=s.wars.filter(w=>w.includes(owner)).map(w=>w.find(id=>id!==owner)).find(id=>PLAYABLE.includes(id));
    const documents=reportedDiplomacy(s,owner).filter(d=>d.status==='active'),contacts=[...new Set([...reportedNeighbors().map(x=>x.owner),...documents.filter(d=>d.parties.includes(owner)).flatMap(d=>d.parties)])];
    const partner=contacts.filter(id=>id!==owner&&id!==enemy&&PLAYABLE.includes(id)&&relation(s,owner,id)>=15&&!documents.some(d=>d.kind==='war'&&d.parties.includes(id)&&d.parties.includes(enemy))).sort((a,b)=>relation(s,owner,b)-relation(s,owner,a)||a.localeCompare(b))[0];
    if(enemy&&partner&&f.treasury>50&&strategicRoll(s,owner,149)<.35)sendStrategicOffer(s,owner,partner,enemy,{autoplayPlayer});
    const aidPartner=contacts.filter(id=>id!==owner&&id!==enemy&&PLAYABLE.includes(id)&&!isWar(s,owner,id)&&relation(s,owner,id)>=0).sort((a,b)=>Number(documents.some(d=>d.kind==='war'&&d.parties.includes(b)&&d.parties.includes(enemy)))-Number(documents.some(d=>d.kind==='war'&&d.parties.includes(a)&&d.parties.includes(enemy)))||relation(s,owner,b)-relation(s,owner,a)||a.localeCompare(b))[0];
    if(enemy&&aidPartner&&f.treasury>=5&&strategicRoll(s,owner,150)<.5)sendStrategicOffer(s,owner,aidPartner,enemy,{autoplayPlayer,kind:'request_aid'});
  }
  if(review&&s.month%6===0&&f.treasury>40&&f.food>=25&&f.stability>=40&&strength(s,owner)>2000&&s.wars.filter(w=>w.includes(owner)).length<2){
    const date=s.year*12+s.month,border=review.opportunities.find(x=>!rebuildingRelations(s,owner,x.target)&&x.border&&x.readiness&&x.relation<0&&!x.allied&&!x.treaty&&!isWar(s,owner,x.target)&&x.score>=10&&x.ownStrength>x.estimate*1.5);
    if(border&&(!review.lastAction||date-review.lastAction.date>=12)&&rnd(s)<.18&&diplomacy(s,owner,border.target,'war'))review.lastAction={kind:'frontier_war',target:border.target,date};
  }
}

// In the civil war a siege already underway at the loss of the field
// army can sustain resistance. Later only a siege of the last seat or
// a rebuilt field force can recall the courier.
// March attrition deliberately leaves a survivor. Dispersed soldiers
// without a province cannot maintain a field command below one century.
// Count the whole faction, retain live sieges and leave the men on record.
export function romanFieldCommand(s,id){
 const units=s.armies.filter(a=>a.owner===id&&a.men>0);
 if(!units.length)return false;
 if(!s.front||!front.civil(s,'caesar','senate')||s.regions.some(r=>r.owner===id))return true;
 return units.some(a=>a.siege)||units.reduce((n,a)=>n+a.men,0)>=80;
}
// A defeated command without a seat cannot sign a treaty. Only retire its
// civil war after the result has actually been confirmed. This also repairs
// continued saves without disbanding units or touching unrelated wars.
export function closeCollapsedFront(s){
 if(!s.front||!(s.victory||s.defeat)||!['senate','caesar'].includes(s.victor)||!front.civil(s,'senate','caesar'))return false;
 const loser=s.victor==='senate'?'caesar':'senate';
 if(s.regions.some(r=>r.owner===loser)||romanFieldCommand(s,loser))return false;
 s.wars=s.wars.filter(w=>!(w.includes('senate')&&w.includes('caesar')));
 delete s.front.parley;
 reconcileRelief(s,sendLetter);
 reconcilePeacePersonnel(s);
 return true;
}
export function advanceRomanVictory(s){
 if(!['caesar','senate'].includes(s.player)||s.victory)return;
 const opponent=s.player==='caesar'?'senate':'caesar',survives=front.resistingSiege(s,opponent,s.world.romanVictoryNotice)||(!s.front&&s.regions.some(r=>r.owner===opponent))||romanFieldCommand(s,opponent),ownSurvives=s.regions.some(r=>r.owner===s.player)||romanFieldCommand(s,s.player);
 if(survives||!ownSurvives||!isWar(s,s.player,opponent)){delete s.world.romanVictoryNotice;return}
 let notice=s.world.romanVictoryNotice;if(!notice||notice.opponent!==opponent){s.world.romanVictoryNotice={opponent,remaining:3};return}
 if(--notice.remaining>0)return;delete s.world.romanVictoryNotice;s.victory=true;s.victor=s.player;
 if(s.front&&s.regions.some(r=>r.owner===opponent)){
  diplomacy(s,s.player,opponent,'peace',{acceptedTerms:true});
 }
 log(s,'A dispatch reports the opposing Roman command has collapsed. The campaign continues.','信使报告敌对罗马指挥方已瓦解；战役仍可继续。');
}

export function advanceRomanDefeat(s){
 if(!['caesar','senate'].includes(s.player)||s.victory||s.defeat)return;
 const opponent=s.player==='caesar'?'senate':'caesar';
 if(!isWar(s,s.player,opponent)||front.resistingSiege(s,s.player,s.world.romanDefeatNotice)||romanFieldCommand(s,s.player)){delete s.world.romanDefeatNotice;return}
 const territory=s.regions.some(r=>r.owner===s.player);
 if(!territory){if(!romanFieldCommand(s,opponent)&&!s.regions.some(r=>r.owner===opponent))return;delete s.world.romanDefeatNotice;s.defeat=true;s.victor=opponent;s.defeatDate={year:s.year,month:s.month};log(s,'With no province and less than a century under arms, field command has collapsed. The campaign has ended in defeat.','已无领地，残部合计不足一个百人队（80 人），野战指挥体系瓦解。战役以失败告终。');return}
 let notice=s.world.romanDefeatNotice;
 if(!notice){s.world.romanDefeatNotice={remaining:3};log(s,'No field army remains. Raise another force within three months or face defeat.','已无野战军。请在三个月内重建军队，否则战役将失败。');return}
 if(--notice.remaining>0)return;
 delete s.world.romanDefeatNotice;s.defeat=true;s.victor=opponent;s.defeatDate={year:s.year,month:s.month};
 log(s,'The Roman command has collapsed without a field army. The campaign has ended in defeat.','罗马指挥体系因失去野战军而瓦解。战役以失败告终。');
}

// A durable settlement offers a peaceful completion path. The campaign can
// continue, but renewed war before finalization ends the qualification.
export function advancePeacefulSettlement(s){
 if(!['caesar','senate'].includes(s.player)||s.victory)return;
 const f=s.factions[s.player],secure=f&&s.regions.some(r=>r.owner===s.player)&&!s.wars.some(w=>w.includes(s.player))&&f.stability>=55&&f.legitimacy>=40&&f.treasury>=0&&f.food>=0;
 if(!secure){s.world.peacefulSettlementMonths=0;if(!s.world.dynasties?.finalized)delete s.peacefulVictory;return}
 const month=s.year*12+s.month;if(s.world.lastPeacefulSettlementMonth===month)return;s.world.lastPeacefulSettlementMonth=month;
 s.world.peacefulSettlementMonths=Math.min(12,(s.world.peacefulSettlementMonths||0)+1);
 if(s.world.peacefulSettlementMonths>=12&&!s.peacefulVictory){s.peacefulVictory=true;log(s,'A year of peace and stable government has established a durable settlement. The campaign may be finalized or continued.','一年和平与稳定治理建立了持久的政治和解；可以封存战役或继续游玩。')}
}

export function tick(s,options={}){
  return resolveWithPeaceRecords(s,()=>advanceMonth(s,options));
}
function advanceMonth(s,{autoplayPlayer=false,playerDifficulty=null}={}){
  // A human campaign ends in defeat. An explicitly requested AI-only run
  // continues so the surviving countries can still make their own decisions.
  if(s.defeat&&!autoplayPlayer)return s;
  // Both the campaign and Map Lab can advance a saved district economy.
  // Count the whole turn, including orders and events outside production.
  const ledger=s.living&&s.factions[s.player];
  const balances=ledger&&[ledger.treasury,ledger.food,ledger.manpower];
  initializeWorld(s);initializeMail(s);initializeMailReports(s);linkCommanders(s);relieveIncapacitatedCommanders(s);
  if(imperiumOn(s)&&roman(s)&&front.civil(s,'caesar','senate')){
   front.recordFront(s);
   // Two standing Senate orders: protect the Italian gateway together
   // or delegate the legions to the campaign planner. The saved choice
   // uses no combat roll, player orders or information from the opponent.
   if(s.difficulty==='expert'){
    const reserve=s.front.envoyReserve??={};
    for(const id of ['caesar','senate'])if(autoplayPlayer||s.player!==id){
     const style=s.doctrines?.[id];
     reserve[id]??=style?['guard','siege'].includes(style):strategicRoll(s,id,701)<(id==='caesar' ? .75 : .6);
    }
   }
   if(['hard','expert'].includes(s.difficulty)&&(autoplayPlayer||s.player!=='senate')&&!s.front.italianPlan){
    const doctrine=s.doctrines?.senate;
    s.front.italianPlan=(doctrine?doctrine==='guard':strategicRoll(s,'senate',317)<.5)?'hold':'campaign';
   }
  }
  const chronicleBefore=captureCampaignState(s);
  const councilActive=!autoplayPlayer&&roman(s)&&!!s.experience;
  if(councilActive&&s.fieldCouncil?.owner!==s.player)s.fieldCouncil=createCouncil(s);
  const hadRome=councilActive&&region(s,'roma')?.owner===s.player;
  const warsBefore=s.wars.map(w=>w.slice());
  s.month++;if(s.month>12){s.month=1;s.year++}
  advanceAutomaticBorderPolicies(s);
  refreshReportConfidence(s);
  advanceInventions(s);advanceCivilization(s);advanceOffices(s,{autoplayPlayer});economy(s);advanceAgreements(s);advanceMarkets(s);settleEstates(s,log);advanceCoalitions(s);advanceCommercialLeagues(s);advanceCulturalLeagues(s);advanceReligion(s);
  const playerCity=localCampaignCity(s);if(playerCity){playerCity.treasury=s.factions[s.player].treasury;playerCity.food=s.factions[s.player].food}
  if(imperiumOn(s))advanceFocuses(s,{autoplayPlayer,log,reserveFor:focusReserve,sendInquiry:(state,actor,target,subject,...args)=>{
    if(subject==='peace'&&(autoplayPlayer||actor!==state.player)&&front.pursueMandate(state,actor,target))return {ok:false,reason:'contest'};
    return sendInquiry(state,actor,target,subject,...args);
  }});advanceReorganizations(s,{log});
  // Complete travel before contact. A delayed or paused legion cannot fight early.
  const war=imperiumOn(s)&&roman(s)&&front.civil(s,'senate','caesar');
  const previous=new Map();
  if(war){
   front.lines(s,adjacent);front.recover(s);front.resettle(s,log);
   for(const id of ['caesar','senate'])front.payArrears(s,id,log);
   for(const u of s.armies)if(u.move)previous.set(u,u.move.progress||0);
  }
  const arrivals=[],besieging=[],fedOnMarch=new Map();
  for(const a of s.armies){
    if(a.move){
      if(a.move.caravan&&!a.move.paused){a.move.elapsed++;a.move.remaining--;a.move.progress=a.move.elapsed/8}
      else if(!a.move.caravan)advanceMarchConditions(s,a,fedOnMarch,autoplayPlayer||a.owner!==s.player);
      if(a.move?.remaining<=0&&!a.move.paused&&!a.move.blocked)arrivals.push(a);
    }else if(a.siege)besieging.push(a);
  }
  if(war)front.intersect(s,previous,log);
  for(const a of arrivals){
    if(a.move&&a.men>0&&s.armies.includes(a))arrive(s,a,arrivals,autoplayPlayer);
  }
  const resolved=new Set();
  for(const a of besieging){
    if(a.men<=0||!a.siege||a.siege.localEntityId||resolved.has(a.siege.region))continue;
    const r=region(s,a.siege.region);
    resolved.add(r.id);
    const group=s.armies.filter(b=>b.siege?.region===r.id&&!b.siege.localEntityId&&b.owner===a.owner);
    if(!isWar(s,a.owner,r.owner)){for(const b of group)b.siege=null;continue}
    const left=a.siege.remaining-1;
    for(const b of group)b.siege=left>0?{...b.siege,remaining:left}:null;
    if(left<=0){const witnessed=a.owner===s.player||r.owner===s.player;front.takeStores(s,r,transferTerritory(s,r.id,a.owner).previous,log);r.loyalty=36;front.occupation(s,r);if(witnessed)log(s,`${r.name[0]} surrendered after a siege.`,`${r.name[1]}在围攻后投降。`)}
  }
  if(war)front.allegiance(s,transferTerritory,adjacent,log);
  advanceTerritories(s);
  advanceLocalCivicEconomy(s);
  advanceLocalEntities(s);advanceAutonomousLocalScouts(s);
  advanceLocalLeagues(s);advanceLocalLeagueOffers(s);advanceLocalLeagueMotions(s,{autoplayPlayer});advanceLocalLeagueAdmissions(s);proposeLocalLeaguesAI(s,{autoplayPlayer});proposeLocalLeagueMotionsAI(s,{autoplayPlayer});
  advanceLocalCampaign(s);
  advanceNomadicCommunities(s);
  for(const survey of advanceWildernessSurveys(s))if(survey.actor===s.player){const place=localEntity(s,survey.id);log(s,`${place.name[0]} was surveyed; a limited outpost may now be possible where supply and local authority permit.`,`${place.name[1]}勘察完成；补给与地方权利允许时可建立有限前哨。`)}
  advanceVillages(s);
  advanceHouseholdEstates(s);
  advanceAICityHinterlands(s);
  for(const event of advanceLocalResistance(s))if([event.prior,event.claimant].includes(s.player)){const place=localEntity(s,event.id);log(s,place.type==='strongman'?`${place.name[0]} restored personal control after its occupier lost local security.`:`${place.name[0]} returned to its former legal authority after losing local security.`,place.type==='strongman'?`${place.name[1]}在占领者失去地方控制后恢复个人势力。`:`${place.name[1]}失去驻军与联络后回归原法理归属方。`)}
  advanceFootholds(s);
  for(const event of advanceExpeditionSupply(s,fedOnMarch))if(event.owner===s.player&&['partial','cut_off'].includes(event.status)){const army=s.armies.find(unit=>unit.id===event.armyId);if(army)log(s,`${army.name[0]} has strained or severed expedition supply.`,`${army.name[1]}的远征补给不足或中断。`)}
  advanceExpeditionOrders(s);
  advanceBorderIncidentAI(s,{autoplayPlayer});
  advanceMovements(s,{autoplayPlayer});
  resolveInquiries(s,{autoplayPlayer});advanceRestitutions(s,{autoplayPlayer,settlePeace:(state,actor,target)=>diplomacy(state,actor,target,'peace',{acceptedTerms:true}),log});syncPeaceLetters(s);syncRestitutionLetters(s);if(!autoplayPlayer)syncOfficialInquiryLetters(s);reconcilePeacePersonnel(s);advancePersonnel(s);advanceOperations(s);advanceAgentRequests(s,{autoplayPlayer});if(!autoplayPlayer)syncAgentReleaseLetters(s);advanceCharacters(s);advanceDynasties(s);reconcileLocalCareers(s);reconcileLocalCampaignRuler(s);reconcileLocalCampaignOfficers(s);syncFamilyReplies(s);relieveIncapacitatedCommanders(s);advanceMissingCommanders(s);resolveDynasticWars(s);advanceMediations(s);advanceDisputes(s);advancePersonalPlans(s);advanceConspiracies(s);advancePoliticalContacts(s,addReport);advanceGovernments(s,{autoplayPlayer});if(s.world?.cursus)advanceCursus(s);linkCommanders(s);advancePersonalDiplomacy(s);settleRecruitmentTravel(s);
  advanceAiSocialGatherings(s);
  advanceControlScouts(s);advanceLocalGuides(s);advanceNeighborIntroductions(s);observeArmies(s);observeFormationRecon(s);observeControl(s);if(s.month%6===0)observeBalanceOfPower(s);
  if(imperiumOn(s)){
    const planOrder=(state,id,kind,to,owner,...options)=>{
      const unit=army(state,id);
      if(kind==='move'&&unit&&(front.backtrack(state,unit,to)||front.overloadedReturn(state,unit,to))&&
        state.world.battlePlans?.some(p=>p.ai&&p.owner===owner&&p.status==='active'&&p.roles.some(r=>r.armyId===id)))
        return {ok:false,reason:'recent_march'};
      return issueMilitaryOrder(state,id,kind,to,owner,...options);
    };
    advanceBattlePlans(s,{autoplayPlayer,issueOrder:planOrder,estimatedStrength,log});
    advanceCommandInfluence(s,{log});
  }
  // Friendly courts may forward fresh scout sightings; recipients judge them on their own.
  advanceStrategicWarnings(s,{autoplayPlayer,letterMonths,issueOrder:issueMilitaryOrder,log});
  advanceStrategicOffers(s,{autoplayPlayer});
  proposeRestitutionsAI(s,{autoplayPlayer,strategicRoll});
  advanceCoalitionInvitations(s,estimatedStrength,strategicRoll,{autoplayPlayer});
  advanceCommercialLeagueOffers(s,strategicRoll,{autoplayPlayer});proposeCommercialLeaguesAI(s,strategicRoll,{autoplayPlayer});advanceCulturalLeagueOffers(s,strategicRoll,{autoplayPlayer});proposeCulturalLeaguesAI(s,strategicRoll,{autoplayPlayer});advanceCulturalLeagueAdmissions(s,strategicRoll,{autoplayPlayer});advanceCulturalLeagueMotions(s,{autoplayPlayer});proposeCulturalLeagueMotionsAI(s,{autoplayPlayer});
  advanceCommercialLeagueAdmissions(s,strategicRoll,{autoplayPlayer});advanceCommercialLeagueMotions(s,{autoplayPlayer});proposeCommercialLeagueMotionsAI(s,{autoplayPlayer});
  advanceCoalitionAdmissions(s,estimatedStrength,strategicRoll,{autoplayPlayer});proposeCoalitionAdmissionsAI(s,{autoplayPlayer});
  advanceCoalitionMotions(s,{autoplayPlayer});proposeCoalitionMotionsAI(s,{autoplayPlayer});
  advanceCoalitionAidRequests(s,strategicRoll,{autoplayPlayer});proposeCoalitionAidAI(s,{autoplayPlayer});
  advanceAgreementProposals(s,{autoplayPlayer,checkAlliance:canFormAlliance,concludeAlliance:(state,actor,target)=>diplomacy(state,actor,target,'alliance',{priorConsent:true})});syncAgreementLetters(s);
  if(!autoplayPlayer){syncCoalitionLetters(s);syncCommercialLeagueLetters(s);syncCommercialLeagueAdmissionLetters(s);syncCommercialLeagueMotionLetters(s);syncCommercialLeagueCargoLetters(s);syncCulturalLeagueLetters(s);syncCoalitionDefenseLetters(s);syncCoalitionAdmissionLetters(s);syncCoalitionMotionLetters(s);syncCoalitionAidLetters(s);syncLocalLeagueLetters(s);syncLocalLeagueAdmissionLetters(s);syncLocalLeagueMotionLetters(s)}
  syncBorderPolicyLetters(s);advanceMail(s,{autoplayPlayer:autoplayPlayer&&(!s.eurasia||!!s.paths),reserveEnvoy:id=>front.reserveEnvoy(s,id),proposeAgreement,diplomacy,checkAlliance:canFormAlliance,receiveTreatyNotice,courtReserve:owner=>southernOpportunity(s,owner)?50:0});
  // Only mail received before the agreed launch month can release a reserved plan.
  advanceJointOperations(s,{sendLetter,estimatedStrength,autoplayPlayer});
  // Open Eurasia uses the expedition economy. Timed and four-path games
  // also allocate a domestic project budget and run the Roman contest.
  if(s.paths||!s.eurasia)advancePaths(s,autoplayPlayer);
  reviewQuietFronts(s);
  for(const owner of Object.keys(s.factions).filter(id=>autoplayPlayer||id!==s.player)){
    const override=autoplayPlayer&&owner===s.player&&playerDifficulty;
    const originalDifficulty=s.difficulty,hadDifficulty=Object.prototype.hasOwnProperty.call(s,'difficulty');
    if(override)s.difficulty=playerDifficulty;
    try{
      aiTurn(s,owner,{autoplayPlayer});
      if(owner!=='rebels'&&!front.reserveBudget(s,owner)){
        const plan=postPlan(s,owner);
        // Keep the first convoy, passage payments and operating funds available
        // while the offer travels. No money is added to the treasury.
        aiInnovation(s,owner,surveyReserve(s,owner,plan)||(plan?50:frontierReserve(s,owner)));
        aiCivilization(s,owner);
      }
    }finally{
      if(override){if(hadDifficulty)s.difficulty=originalDifficulty;else delete s.difficulty}
    }
  }
  advanceMarketDiplomacy(s,{autoplayPlayer});advanceMarketAI(s,{autoplayPlayer});observeDiplomacy(s);observeLocalLeagues(s,s.player);
  reconcileCityHinterlands(s);
  lapseChangedRestitutions(s);
  advanceMunicipalAccords(s,sendLetter,{autoplayPlayer});
  reconcileRelief(s,sendLetter);
  // Orders and trade can change the payroll after the court's first estimate.
  if(s.front&&s.difficulty==='standard'&&front.civil(s,'caesar','senate')){
   for(const id of ['caesar','senate']){
    if(id===s.player&&!autoplayPlayer)continue;
    const f=s.factions[id];
    if(f.treasury<20||f.food<20)front.civilWork(s,id,forecastEconomy(s,id),true,{mobilize:true});
   }
  }
  warLetters(s,warsBefore);
  advanceRomanDefeat(s);if(!s.defeat){
   advanceRomanVictory(s);
   if(war)front.convene(s,autoplayPlayer,diplomacy,log);
   if(!s.defeat)advancePeacefulSettlement(s);
  }
  closeCollapsedFront(s);
  advanceHanWorld(s);
  if(!autoplayPlayer&&s.experience)advanceCourts(s,diplomacy);
  advanceLiving(s);
  if(s.front&&roman(s)&&imperiumOn(s))for(const id of ['caesar','senate'])fieldPolitics(s,id,autoplayPlayer||id!==s.player,adjacent,log);
  if(s.front&&!war)front.recover(s);
  if(s.front&&roman(s)&&['standard','hard','expert'].includes(s.difficulty)){
   for(const owner of ['caesar','senate']){
    if(owner===s.player&&!autoplayPlayer)continue;
    if(!front.internRemnant(s,owner,log))front.hireOutEscort(s,owner,true);
   }
  }
  if(s.front&&roman(s))front.recordFront(s);
  if(councilActive)advanceCouncil(s,hadRome);
  advanceWheels(s,{forecast:forecastEconomy});
  advanceLegend(s);
  advanceClock(s,autoplayPlayer);
  // Battles, occupation and events can all run after the regular payroll.
  for(const id of Object.keys(s.factions))settleDisplacedFood(s,id);
  chronicleLetters(s,recordCampaignTurn(s,chronicleBefore));
  advanceMailReports(s);
  if(balances&&s.living&&ledger===s.factions[s.player]){
    s.living.change=[ledger.treasury,ledger.food,ledger.manpower].map((value,i)=>Math.round(value-balances[i]));
  }
  return s;
}


