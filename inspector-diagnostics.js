import {ROUTES,FACTIONS} from './data.js?v=world-main-merge-1';
import {validDistantCampaign} from './distant-campaign.js';
import {validSouthernPost} from './southern-route.js';
import {validMarketHire} from './local-market-hire.js';
import {campaignTerritoryIssues} from './territory-integrity.js';
import {SUBJECT_TYPES} from './suzerainty.js?v=world-main-merge-1';
import {LOCAL_GENERATION_BANDS,VILLAGE_GENERATION_BANDS} from './local-generation.js?v=world-main-merge-1';
import {maxFootholdLevel,footholdStorageCapacity,validFootholdProjectMaterials,validForwardPost} from './foothold.js';
import {validLandSupplyCargo,validSeaSupplyCargo,validSeaSupplyPlan,validLandSupplyPlan} from './expedition-supply.js';
import {validControlScoutRoutes} from './control-intelligence.js?v=world-main-merge-1';
import {validScholarlyJourneys} from './personal-diplomacy.js?v=world-main-merge-1';
import {validLocalProtection} from './local-protection.js';
import {validLocalCounteroffers} from './local-court-visits.js';
import {validLocalGuideMissions} from './local-guides.js';
import {validAutonomousLocalScouts} from './autonomous-local-scouts.js';
import {validNeighborIntroductions} from './neighbor-introductions.js';
import {validVillageProjectMaterials,validEstateBudget} from './local-villages.js';
import {COMMERCIAL_CARGO_GOODS,COMMERCIAL_IMPORT_FOCI} from './commercial-league-goods.js';
import {validLocalCityMarket} from './local-city-markets.js';
import {autonomousCourtCanPlan} from './local-polities.js';
// Read-only startup and deep state checks. Never migrates or mutates a save.
export function inspectState(s,{mode=s?.dlc?'han':'roman',isLiuClan}={}){
 const findings=[],add=(severity,code,path,detail)=>findings.push({severity,code,path,detail});
 if(!s||typeof s!=='object'){add('fatal','missing-state','$','No campaign state');return findings}
 if(!s.factions||typeof s.factions!=='object'||!Object.keys(s.factions).length)add('fatal','missing-factions','factions','No faction registry');
 if(!Array.isArray(s.regions)||!s.regions.length)add('fatal','missing-regions','regions','No playable territories');
 if(!Array.isArray(s.armies))add('fatal','missing-armies','armies','Army list is unavailable');
 if(findings.some(x=>x.severity==='fatal'))return findings;
 if(!validControlScoutRoutes(s))add('warning','invalid-control-scout-route','controlScouts','Invalid traveler route or timing');
 if(!validScholarlyJourneys(s))add('warning','invalid-scholar-journey','world.characters','Invalid scholarly journey');
 if(mode==='roman'&&!validLocalProtection(s))add('warning','invalid-local-protection','regions.localEntities','Check the protector, plan, dates and annual receipts');
 if(mode==='roman'&&!validLocalCounteroffers(s))add('warning','invalid-local-counteroffer','regions.localEntities','Check the original refusal and the response in the mailbox');
 if(!validLocalGuideMissions(s))add('warning','invalid-local-guide-mission','world.localGuideMissions','Invalid local guide mission');
 if(!validAutonomousLocalScouts(s))add('warning','invalid-local-court-scout','regions.localEntities','Invalid autonomous court scout');
 if(!validNeighborIntroductions(s))add('warning','invalid-neighbor-introduction','world.neighborIntroductions','Invalid neighbor introduction');
 const factionIds=new Set(Object.keys(s.factions)),regionIds=new Set(),armyIds=new Set();
 if(s.player!=null&&!factionIds.has(s.player))add('fatal','invalid-player','player',String(s.player));
 for(const [i,r] of s.regions.entries()){
  if(!r?.id||regionIds.has(r.id))add('fatal','duplicate-region',`regions[${i}]`,String(r?.id));else regionIds.add(r.id);
  if(!(mode==='han'&&r.owner==null)&&!factionIds.has(r.owner))add('fatal','invalid-owner',`regions[${i}].owner`,String(r.owner));
  if(r?.ungarrisonedMonths!==undefined&&(!Number.isInteger(r.ungarrisonedMonths)||r.ungarrisonedMonths<0||r.ungarrisonedMonths>6))add('warning','invalid-occupation-absence',`regions[${i}].ungarrisonedMonths`,String(r.ungarrisonedMonths));
 }
 if(mode==='roman'){
  for(const {code,path,detail} of campaignTerritoryIssues(s))add('warning',code,path,detail);
 }
 for(const [i,a] of s.armies.entries()){
  if(!a?.id||armyIds.has(a.id))add('fatal','duplicate-army',`armies[${i}]`,String(a?.id));else armyIds.add(a.id);
  if(!factionIds.has(a.owner))add('fatal','invalid-army-owner',`armies[${i}].owner`,String(a.owner));
  if(!regionIds.has(a.region))add('warning','invalid-army-location',`armies[${i}].region`,String(a.region));
  if(!Number.isFinite(a.men)||a.men<0)add('fatal','invalid-troops',`armies[${i}].men`,String(a.men));
  if(a.expeditionSupply&&(!['full','partial','depot','village_support','local_purchase','land_supply','maritime_supply','cut_off'].includes(a.expeditionSupply.status)||!Number.isInteger(a.expeditionSupply.strainMonths)||a.expeditionSupply.strainMonths<0))add('warning','invalid-expedition-supply',`armies[${i}].expeditionSupply`,String(a.expeditionSupply.status));
  if(!validSeaSupplyCargo(s,a))add('warning','invalid-sea-supply-cargo',`armies[${i}].seaSupplyCargo`,String(a?.id));
  if(!validLandSupplyCargo(s,a))add('warning','invalid-land-supply-cargo',`armies[${i}].landSupplyCargo`,String(a?.id));
  if(!validSeaSupplyPlan(a))add('warning','invalid-sea-supply-plan',`armies[${i}].seaSupplyPlan`,String(a?.id));
  if(!validLandSupplyPlan(a))add('warning','invalid-land-supply-plan',`armies[${i}].landSupplyPlan`,String(a?.id));
  if(a.expedition){const order=a.expedition;if(!Array.isArray(order.nodes)||order.nodes.length<2||order.nodes.some(id=>!regionIds.has(id))||order.nodes.at(-1)!==order.destination||!Number.isInteger(order.nextIndex)||order.nextIndex<1||order.nextIndex>=order.nodes.length||!['active','paused','cancelled','completed'].includes(order.status)||order.stagingStops!==undefined&&(!Array.isArray(order.stagingStops)||new Set(order.stagingStops).size!==order.stagingStops.length||order.stagingStops.some(id=>!order.nodes.slice(1,-1).includes(id))))add('warning','invalid-expedition-order',`armies[${i}].expedition`,String(order.destination));if(order.localObjectiveId){const goal=s.regions.flatMap(r=>r.localEntities||[]).find(entity=>entity.id===order.localObjectiveId);if(!goal||!['roman_town','provincial_town','city_state','tribe','microstate','strongman','village'].includes(goal.type)||goal.theater!==order.destination)add('warning','invalid-expedition-objective',`armies[${i}].expedition.localObjectiveId`,String(order.localObjectiveId))}}
  if(!validForwardPost(s,a))add('warning','invalid-forward-post',`armies[${i}].expedition`,String(a.id));
  if(!validDistantCampaign(s,a))add('warning','invalid-distant-campaign',`armies[${i}].expedition`,String(a.id));
  if(!validSouthernPost(s,a))add('warning','invalid-southern-post',`armies[${i}].expedition`,String(a.id));
  if(a.expedition?.stagingAutoLoad!==undefined){
    const order=a.expedition,stops=order.stagingAutoLoad;
    if(!Array.isArray(stops)||new Set(stops).size!==stops.length||stops.some(id=>!order.stagingStops?.includes(id)))
      add('warning','invalid-expedition-auto-load',`armies[${i}].expedition.stagingAutoLoad`,String(order.destination));
  }
 }
 for(const [id,f] of Object.entries(s.factions))for(const key of ['treasury',mode==='han'?'grain':'food','manpower']){
  if(f[key]!==undefined&&!Number.isFinite(f[key]))add('fatal','invalid-resource',`factions.${id}.${key}`,String(f[key]));
  if(key==='manpower'&&f[key]<0)add('warning','negative-manpower',`factions.${id}.manpower`,String(f[key]));
 }
 for(const [i,war] of (s.wars||[]).entries())if(!Array.isArray(war)||war.some(id=>!factionIds.has(id)))add('warning','invalid-war',`wars[${i}]`,JSON.stringify(war));
 const guide=mode==='han'?s.experience:s.experience?.guide,lessonCount=mode==='han'?(s.player==='han'?8:7):8;
 if(guide?.running||guide?.guided){
  if(!Number.isInteger(guide.step)||guide.step<0||guide.step>lessonCount)add('warning','invalid-tutorial-step','experience',String(guide.step));
  if(!s.regions.some(r=>r.owner===s.player))add('warning','tutorial-no-territory','regions','No owned territory is available for the first lesson');
  if(!s.armies.some(a=>a.owner===s.player&&a.men>0)&&guide.step<4)add('warning','tutorial-no-army','armies','A friendly army is unavailable for an early lesson');
  if(!s.experience?.actions||typeof s.experience.actions!=='object')add('warning','tutorial-actions-missing','experience.actions','Tutorial progress cannot be verified');
 }
 if(mode==='roman'){
  for(const [i,c] of (s.coalitions||[]).entries())for(const [j,peace] of (c.separatePeaces||[]).entries()){
   const base=`coalitions[${i}].separatePeaces[${j}]`;
   if(!factionIds.has(peace?.member)||peace?.target!==c.target||!c.foundingMembers?.includes(peace.member)&&!c.parties?.includes(peace.member)||!Number.isInteger(peace?.year)||!Number.isInteger(peace?.month)||peace.month<1||peace.month>12||!Number.isInteger(peace?.until)||peace.until<=peace.year*12+peace.month||!Array.isArray(peace?.remainingBelligerents)||peace.remainingBelligerents.some(id=>!factionIds.has(id)||id===peace.member))add('warning','invalid-coalition-separate-peace',base,String(peace?.member));
  }
  const defenseCallIds=new Set();
  for(const [i,call] of (s.world?.coalitionDefenseCalls||[]).entries()){
   const base=`world.coalitionDefenseCalls[${i}]`,coalition=(s.coalitions||[]).find(c=>c.id===call?.coalitionId),sentAt=call?.sent?.year*12+call?.sent?.month;
   if(!Number.isInteger(call?.id)||defenseCallIds.has(call.id))add('warning','invalid-coalition-defense-call',base,String(call?.id));else defenseCallIds.add(call.id);
   if(!coalition||call.kind!==undefined&&!['defensive','offensive'].includes(call.kind)||call.kind==='offensive'&&(coalition.kind!=='offensive'||coalition.leader!==call.defender)||!Object.hasOwn(FACTIONS,call?.defender)||!Object.hasOwn(FACTIONS,call?.aggressor)||!Object.hasOwn(FACTIONS,call?.member)||call.member===call.defender||call.aggressor!==coalition.target||!['travelling','awaiting_player','accepted','refused','lapsed','already_fighting'].includes(call?.status)||!Number.isInteger(call?.sent?.year)||!Number.isInteger(call?.sent?.month)||call.sent.month<1||call.sent.month>12||!Number.isInteger(call?.arrivesAt)||call.arrivesAt<sentAt+1||!Number.isInteger(call?.expiresAt)||call.expiresAt<=call.arrivesAt||call.mailId!=null&&typeof call.mailId!=='string')add('warning','invalid-coalition-defense-call',base,String(call?.coalitionId));
  }
  const admissionIds=new Set();
  for(const [i,invitation] of (s.world?.coalitionAdmissions||[]).entries()){
   const base=`world.coalitionAdmissions[${i}]`,coalition=(s.coalitions||[]).find(c=>c.id===invitation?.coalitionId);
   if(!Number.isInteger(invitation?.id)||admissionIds.has(invitation.id))add('warning','invalid-coalition-admission',base,String(invitation?.id));else admissionIds.add(invitation.id);
   if(!coalition||!factionIds.has(invitation?.leader)||!factionIds.has(invitation?.target)||invitation?.introducedBy&&!factionIds.has(invitation.introducedBy)||invitation?.courierPayer&&!factionIds.has(invitation.courierPayer)||invitation?.leader===invitation?.target||!['pending','accepted','refused','no_reply','lapsed'].includes(invitation?.status)||!['outbound','awaiting_player','return','confirmation','delivered'].includes(invitation?.phase)||!Number.isInteger(invitation?.remaining)||invitation.remaining<0||!Number.isInteger(invitation?.sent?.year)||!Number.isInteger(invitation?.sent?.month)||invitation.sent.month<1||invitation.sent.month>12)add('warning','invalid-coalition-admission',base,String(invitation?.coalitionId));
  }
  const motionIds=new Set();
  for(const [i,motion] of (s.world?.coalitionMotions||[]).entries()){
   const base=`world.coalitionMotions[${i}]`,coalition=(s.coalitions||[]).find(c=>c.id===motion?.coalitionId),electorate=motion?.electorate;
   if(!Number.isInteger(motion?.id)||motionIds.has(motion.id))add('warning','invalid-coalition-motion',base,String(motion?.id));else motionIds.add(motion.id);
   if(!coalition||!['leadership','expulsion','admission','contribution','dissolution','position','grant','dues'].includes(motion?.kind)||!['voting','passed','rejected','lapsed'].includes(motion?.status)||!factionIds.has(motion?.sponsor)||!factionIds.has(motion?.target)||motion?.kind==='contribution'&&!['military','funding','supplies','diplomacy'].includes(motion.policy)||motion?.kind==='position'&&(!['political','confederal','federal'].includes(coalition.kind)||motion.target!==coalition.target||!['oppose','conciliate'].includes(motion.policy))||motion?.kind==='grant'&&(coalition.kind!=='confederal'||!coalition.parties.includes(motion.target)||motion.amount!==6)||motion?.kind==='dues'&&(coalition.kind!=='confederal'||motion.target!==motion.sponsor||!Number.isInteger(motion.quarterlyDues)||motion.quarterlyDues<0||motion.quarterlyDues>3||!Number.isInteger(motion.previousQuarterlyDues)||motion.previousQuarterlyDues<0||motion.previousQuarterlyDues>3)||motion?.kind==='admission'&&(!Number.isInteger(motion.courierEscrow)||motion.courierEscrow<0||motion.courierEscrow>3)||!Array.isArray(electorate)||electorate.length<3||new Set(electorate).size!==electorate.length||electorate.some(id=>!factionIds.has(id))||!motion?.votes||Object.entries(motion.votes).some(([id,vote])=>!electorate.includes(id)||!['yes','no','abstain'].includes(vote))||!Number.isInteger(motion?.noticeAt)||!Number.isInteger(motion?.closesAt)||motion.closesAt<=motion.noticeAt)add('warning','invalid-coalition-motion',base,String(motion?.coalitionId));
  }
  const coalitionAidIds=new Set();
  for(const [i,request] of (s.world?.coalitionAidRequests||[]).entries()){
   const base=`world.coalitionAidRequests[${i}]`,coalition=(s.coalitions||[]).find(c=>c.id===request?.coalitionId);
   if(!Number.isInteger(request?.id)||coalitionAidIds.has(request.id))add('warning','invalid-coalition-aid',base,String(request?.id));else coalitionAidIds.add(request.id);
   if(!coalition||!factionIds.has(request?.requester)||!factionIds.has(request?.recipient)||request.requester===request.recipient||!['pending','accepted','refused','no_reply','lapsed'].includes(request?.status)||!['outbound','awaiting_player','return','delivered'].includes(request?.phase)||!Number.isInteger(request?.remaining)||request.remaining<0||!Number.isInteger(request?.sent?.year)||!Number.isInteger(request?.sent?.month)||request.sent.month<1||request.sent.month>12||request.sealedAid&&(request.sealedAid.treasury!==8||request.sealedAid.food!==6)||request.deliveredAid&&(request.deliveredAid.treasury!==8||request.deliveredAid.food!==6))add('warning','invalid-coalition-aid',base,String(request?.coalitionId));
  }
  const subjects=new Map();
  for(const [i,treaty] of (s.agreements||[]).entries()){
   if(!SUBJECT_TYPES.includes(treaty?.type)||treaty.status!=='active')continue;
   const terms=treaty.terms?.subject,base=`agreements[${i}]`,client=treaty.type==='client_kingdom',puppet=treaty.type==='puppet_government';
   const invalidPuppet=puppet&&(!terms?.rulerId||s.world?.characters?.[terms.rulerId]?.faction!==terms.subject||!Number.isInteger(terms.localSupport)||terms.localSupport<0||terms.localSupport>100||!regionIds.has(terms.foreignPresence?.theater)||terms.foreignPresence?.minimumMen!==500);
   if(!terms||!factionIds.has(terms.suzerain)||!factionIds.has(terms.subject)||terms.suzerain===terms.subject||treaty.parties?.[0]!==terms.suzerain||treaty.parties?.[1]!==terms.subject||!Number.isInteger(terms.established?.year)||!Number.isInteger(terms.established?.month)||terms.established.month<1||terms.established.month>12||terms.tribute?.treasury!==(client?2:puppet?1:0)||terms.tribute?.everyMonths!==3||terms.militaryObligation?.defensiveProtection!==true||terms.militaryObligation?.aidOnRequest!==client||terms.diplomaticAutonomy!==(puppet?'supervised':client?'limited':'independent')||terms.internalAutonomy!==(puppet?'constrained':client?'broad':'full')||terms.militaryAccess!==(client||puppet?'suzerain_into_subject':'none')||terms.commercialPrivileges!==(client||puppet?'suzerain_into_subject':'none')||!Number.isInteger(terms.politicalLoyalty)||terms.politicalLoyalty<0||terms.politicalLoyalty>100||!Number.isInteger(terms.independenceAspiration)||terms.independenceAspiration<0||terms.independenceAspiration>100||invalidPuppet)add('fatal','invalid-subject-treaty',base,String(treaty?.id));
   if(terms?.subject){if(subjects.has(terms.subject))add('fatal','multiple-suzerains',base,terms.subject);subjects.set(terms.subject,terms.suzerain)}
  }
  for(const [subject] of subjects){const seen=new Set();for(let current=subject;subjects.has(current);current=subjects.get(current)){if(seen.has(current)){add('fatal','circular-suzerainty','agreements',subject);break}seen.add(current)}}
  const aidIds=new Set();
  for(const [i,shipment] of (s.subjectAidShipments||[]).entries()){
   const base=`subjectAidShipments[${i}]`,path=shipment?.path;
   if(!shipment?.id||aidIds.has(shipment.id))add('fatal','duplicate-subject-aid',base,String(shipment?.id));else aidIds.add(shipment.id);
   if(!factionIds.has(shipment?.suzerain)||!factionIds.has(shipment?.subject)||!s.agreements?.some(t=>t.id===shipment.treatyId&&SUBJECT_TYPES.includes(t.type))||!Array.isArray(path)||path.length!==2||path.some(id=>!regionIds.has(id))||!ROUTES.some(edge=>edge[0]===path[0]&&edge[1]===path[1]||edge[1]===path[0]&&edge[0]===path[1])||!Number.isInteger(shipment?.manpower)||shipment.manpower<1||!Number.isInteger(shipment?.food)||shipment.food<1||!Number.isInteger(shipment?.remaining)||shipment.remaining<0||!Number.isInteger(shipment?.blockedMonths)||shipment.blockedMonths<0||!['transit','delivered','lost'].includes(shipment?.status))add('warning','invalid-subject-aid',base,String(shipment?.id));
  }
  const tradeIds=new Set();
  for(const [i,cargo] of (s.tradeCargo||[]).entries()){
   const base=`tradeCargo[${i}]`,route=cargo?.path;
   if(!cargo?.id||tradeIds.has(cargo.id))add('fatal','duplicate-trade-cargo',base,String(cargo?.id));else tradeIds.add(cargo.id);
   if(!factionIds.has(cargo?.from)||!factionIds.has(cargo?.to)||!s.agreements?.some(t=>t.id===cargo.agreementId&&t.type==='trade'&&t.parties.includes(cargo.from)&&t.parties.includes(cargo.to))||!['transit','delivered','lost'].includes(cargo?.status)||!Number.isInteger(cargo?.value)||cargo.value<1||!Number.isInteger(cargo?.leg)||cargo.leg<0||!Number.isInteger(cargo?.remaining)||cargo.remaining<0||!Number.isInteger(cargo?.blockedMonths)||cargo.blockedMonths<0||!Number.isInteger(cargo?.legStarted?.year)||!Number.isInteger(cargo?.legStarted?.month)||cargo.legStarted.month<1||cargo.legStarted.month>12)add('warning','invalid-trade-cargo',base,String(cargo?.id));
   if(!Array.isArray(route)||route.length<2||route.some(id=>!regionIds.has(id))||route.some((id,j)=>j>0&&!ROUTES.some(edge=>edge[0]===id&&edge[1]===route[j-1]||edge[1]===id&&edge[0]===route[j-1]))||cargo.leg>=route.length)add('warning','invalid-trade-route',`${base}.path`,String(cargo?.id));
  }
  for(const [i,league] of (s.world?.commercialLeagues||[]).entries()){
   if(league?.importFocus!==undefined&&(typeof league.importFocus!=='object'||league.importFocus===null||Array.isArray(league.importFocus)||Object.entries(league.importFocus).some(([member,focus])=>!league.parties?.includes(member)||!COMMERCIAL_IMPORT_FOCI.includes(focus))))add('warning','invalid-commercial-import-focus',`world.commercialLeagues[${i}].importFocus`,'Import focus is invalid');
   if(league?.transfers==null)continue;
   if(!Array.isArray(league.transfers)||league.transfers.length>80){add('warning','invalid-commercial-league-cargo',`world.commercialLeagues[${i}].transfers`,'Cargo list is invalid');continue}
   for(const [j,cargo] of league.transfers.entries()){
    const path=cargo?.route,base=`world.commercialLeagues[${i}].transfers[${j}]`;
    const material=COMMERCIAL_CARGO_GOODS.includes(cargo?.commodity);
    if(!cargo||typeof cargo!=='object'||Array.isArray(cargo)||!factionIds.has(cargo.from)||!factionIds.has(cargo.to)||cargo.from===cargo.to||!(material?Array.isArray(cargo.route)&&cargo.quantity===1&&cargo.food===undefined&&cargo.origin===cargo.route[0]&&cargo.destination===cargo.route.at(-1)&&Number.isInteger(cargo.price)&&cargo.price>=1&&cargo.price<=30:cargo.commodity===undefined&&cargo.food===3&&cargo.price===2)||!Number.isInteger(cargo.year)||!Number.isInteger(cargo.month)||cargo.month<1||cargo.month>12){add('warning','invalid-commercial-league-cargo',base,String(cargo?.status));continue}
    if(cargo.status===undefined){if(material||cargo.transport!==1)add('warning','invalid-commercial-league-cargo',base,'Invalid legacy transfer');continue}
    const invalidBase=!['transit','delivered','lost'].includes(cargo.status)||!Number.isInteger(cargo.transport)||cargo.transport<1||cargo.transport>30||!Number.isInteger(cargo.remaining)||cargo.remaining<0||cargo.remaining>72||cargo.status==='transit'&&cargo.remaining<1||!Number.isInteger(cargo.blockedMonths)||cargo.blockedMonths<0||cargo.blockedMonths>3||!Number.isInteger(cargo.lastAdvancedAt)||cargo.lastAdvancedAt>s.year*12+s.month||!Array.isArray(path)||path.length<2||path.length>s.regions.length||new Set(path).size!==path.length||path.some(id=>!regionIds.has(id))||path.some((id,k)=>k>0&&!ROUTES.some(([a,b])=>a===id&&b===path[k-1]||b===id&&a===path[k-1]));
    const legacy=cargo.leg===undefined&&cargo.legRemaining===undefined;
    const invalidLeg=!legacy&&(!Array.isArray(path)||!Number.isInteger(cargo.leg)||cargo.leg<0||cargo.leg>=path.length||!Number.isInteger(cargo.legRemaining)||cargo.legRemaining<0||cargo.legRemaining>4||cargo.status==='transit'&&(cargo.leg>=path.length-1||cargo.legRemaining<1)||cargo.status==='delivered'&&(cargo.leg!==path.length-1||cargo.legRemaining!==0));
    if(invalidBase||invalidLeg)add('warning','invalid-commercial-league-cargo',base,String(cargo?.status));
   }
  }
  const borderIds=new Set();
  for(const [i,incident] of (s.borderIncidents||[]).entries()){
   const base=`borderIncidents[${i}]`;
   if(!incident?.id||borderIds.has(incident.id))add('fatal','duplicate-border-incident',base,String(incident?.id));else borderIds.add(incident.id);
   if(!factionIds.has(incident?.attacker)||!factionIds.has(incident?.defender)||!regionIds.has(incident?.territory)||incident?.origin&&!regionIds.has(incident.origin))add('warning','invalid-border-incident',base,String(incident?.territory));
   if(!Number.isFinite(incident?.attackerLoss)||incident.attackerLoss<0||!Number.isFinite(incident?.defenderLoss)||incident.defenderLoss<0)add('warning','invalid-border-loss',base,String(incident?.attackerLoss));
  }
  const localIds=new Set(),localRulerIds=new Set(),localById=new Map(s.regions.flatMap(region=>region.localEntities||[]).map(entity=>[entity.id,entity]));let generatedCount=0,generatedVillageCount=0,generatedCityVillageCount=0,generatedIndependentVillageCount=0,generatedStrongmanCount=0,generatedNomadCount=0,generatedWildernessCount=0;
  for(const [i,r] of s.regions.entries())for(const [j,entity] of (r.localEntities||[]).entries()){
   const base=`regions[${i}].localEntities[${j}]`;
   if(!entity?.id||localIds.has(entity.id))add('fatal','duplicate-local-entity',base,String(entity?.id));else localIds.add(entity.id);
   const point=entity.coordinates;
   if(entity.theater!==r.id||!Array.isArray(point)||point.length!==2||
      !Number.isFinite(point[0])||Math.abs(point[0])>180||!Number.isFinite(point[1])||Math.abs(point[1])>90)
    add('fatal','invalid-local-geography',base,String(entity.theater));
   // Occupation changes control, not title. The original court or a village's
   // local sponsor may still hold title, even during a war.
   const title=entity.legalSovereign;
   const sponsor=entity.proceduralCityVillage&&localById.get(entity.sponsor);
   const sponsored=sponsor?.type==='city_state'&&sponsor.theater===r.id&&title===sponsor.id;
   if(!factionIds.has(title)&&title!==entity.id&&!sponsored)
    add('warning','invalid-local-sovereign',`${base}.legalSovereign`,String(title));
   // A missing garrison or a cut route pauses administration. Neither
   // makes a previously paid project invalid.
   const administration=entity.administrationProject;
   if(administration!=null&&(!factionIds.has(administration.actor)||administration.actor!==entity.controller||
      entity.administrativeStatus!=='occupied'||!Number.isInteger(administration.remaining)||
      administration.remaining<1||administration.remaining>2))
    add('warning','invalid-local-administration-project',`${base}.administrationProject`,String(entity.id));
   if(!['city_state','roman_town','provincial_town','microstate','tribe','strongman','village','wilderness','nomadic'].includes(entity?.type))add('fatal','invalid-local-type',base,String(entity?.type));
   if(entity?.marketGoods!==undefined&&(entity.type!=='city_state'||!validLocalCityMarket(entity.marketGoods,s.year*12+s.month)))add('warning','invalid-local-city-market',`${base}.marketGoods`,String(entity.id));
   if(entity?.ruler&&(!entity.ruler.id||!Array.isArray(entity.ruler.name)||entity.ruler.name.length!==2||entity.ruler.name.some(name=>typeof name!=='string'||!name)))add('warning','invalid-local-ruler',`${base}.ruler`,String(entity.ruler?.id));
   if(!validEstateBudget(entity))add('fatal','invalid-household-estate',base,'Invalid household rent or project expense');
   if(entity?.ruler?.id){
    const ruler=s.world?.localRulers?.[entity.ruler.id];
    const deceased=ruler?.alive===false&&entity.type==='strongman'&&s.world?.characters?.[entity.careerPersonId]?.alive===false;
    if(localRulerIds.has(entity.ruler.id)||!ruler||ruler.polityId!==entity.id||JSON.stringify(ruler.name)!==JSON.stringify(entity.ruler.name)||ruler.alive!==true&&!deceased||entity.procedural&&(!Number.isInteger(ruler.birthYear)||!ruler.fictional))add('warning','invalid-local-ruler-registry',`${base}.ruler`,String(entity.ruler.id));
    localRulerIds.add(entity.ruler.id);
   }
   if(entity?.controller!==entity?.id&&!factionIds.has(entity?.controller)&&!(entity?.proceduralVillage&&entity.controller===entity.sponsor&&r.localEntities?.some(site=>site.id===entity.sponsor&&['strongman','city_state'].includes(site.type)))&&!(entity?.proceduralWilderness&&entity.controller===null))add('fatal','invalid-local-controller',`${base}.controller`,String(entity?.controller));
   if(s.localCampaign?.id===entity?.id&&entity?.ruler?.fictional&&(!entity.rulerPersonId||!s.world?.characters?.[entity.rulerPersonId]||s.world.characters[entity.rulerPersonId].faction!==entity.id))add('warning','invalid-local-city-ruler-character',`${base}.rulerPersonId`,String(entity.id));
   if(s.localCampaign?.id===entity?.id)for(const role of ['steward','captain']){const office=entity.civicOfficers?.[role];if(office?.active===true&&(!office.personId||!s.world?.characters?.[office.personId]||s.world.characters[office.personId].faction!==entity.id))add('warning','invalid-local-city-officer-character',`${base}.civicOfficers.${role}.personId`,String(entity.id))}
   for(const [peerId,until] of Object.entries(entity.peerDefenseRights||{})){
    const peer=localById.get(peerId),active=Number.isInteger(until)&&until>s.year*12+s.month;
    if(!(entity.type==='city_state'||autonomousCourtCanPlan(entity))||!peer||!(peer.type==='city_state'||autonomousCourtCanPlan(peer))||peerId===entity.id||!Number.isInteger(until)||until>s.year*12+s.month+24)add('warning','invalid-local-defense-compact',`${base}.peerDefenseRights.${peerId}`,String(entity.id));
    else if(active&&(entity.controller!==entity.id||peer.controller!==peer.id||peer.peerDefenseRights?.[entity.id]!==until))add('warning','broken-local-defense-compact',`${base}.peerDefenseRights.${peerId}`,String(entity.id));
   }
   const defenseOffer=entity.npcPeerDefenseOffer;
   if(defenseOffer&&(!(entity.type==='city_state'||autonomousCourtCanPlan(entity))||!(localById.get(defenseOffer.host)?.type==='city_state'||autonomousCourtCanPlan(localById.get(defenseOffer.host)||{}))||defenseOffer.host===entity.id||!Number.isInteger(defenseOffer.remaining)||defenseOffer.remaining<1||defenseOffer.remaining>2||!Number.isInteger(defenseOffer.lastAdvancedAt)||defenseOffer.lastAdvancedAt<s.year*12+s.month-2||defenseOffer.lastAdvancedAt>s.year*12+s.month))add('warning','invalid-local-defense-envoy',`${base}.npcPeerDefenseOffer`,String(entity.id));
   if(entity.lastNpcDefenseAt!=null&&(!Number.isInteger(entity.lastNpcDefenseAt)||entity.lastNpcDefenseAt>s.year*12+s.month))add('warning','invalid-local-defense-envoy-date',`${base}.lastNpcDefenseAt`,String(entity.id));
   const tradeOffer=entity.npcPeerTradeOffer;
   if(tradeOffer&&(!(entity.type==='city_state'||autonomousCourtCanPlan(entity))||!localById.has(tradeOffer.host)||!(localById.get(tradeOffer.host).type==='city_state'||autonomousCourtCanPlan(localById.get(tradeOffer.host)))||tradeOffer.host===entity.id||!Number.isInteger(tradeOffer.remaining)||tradeOffer.remaining<1||tradeOffer.remaining>2||!Number.isInteger(tradeOffer.lastAdvancedAt)||tradeOffer.lastAdvancedAt<s.year*12+s.month-2||tradeOffer.lastAdvancedAt>s.year*12+s.month))add('warning','invalid-local-peer-trade-envoy',`${base}.npcPeerTradeOffer`,String(entity.id));
   const factionOffer=entity.npcPeerFactionOffer;
   if(factionOffer&&(entity.type!=='city_state'||localById.get(factionOffer.host)?.type!=='city_state'||factionOffer.host===entity.id||!['merchants','guards'].includes(factionOffer.kind)||factionOffer.escrow!==4||!Number.isInteger(factionOffer.remaining)||factionOffer.remaining<1||factionOffer.remaining>2||!Number.isInteger(factionOffer.lastAdvancedAt)||factionOffer.lastAdvancedAt<s.year*12+s.month-2||factionOffer.lastAdvancedAt>s.year*12+s.month||defenseOffer||tradeOffer))add('warning','invalid-local-faction-envoy',`${base}.npcPeerFactionOffer`,String(entity.id));
   if(entity.lastNpcFactionAt!==undefined&&(!Number.isInteger(entity.lastNpcFactionAt)||entity.lastNpcFactionAt>s.year*12+s.month))add('warning','invalid-local-faction-envoy-date',`${base}.lastNpcFactionAt`,String(entity.id));
   const factionOutcome=entity.lastNpcFactionOutcome;
   if(factionOutcome&&(entity.type!=='city_state'||localById.get(factionOutcome.host)?.type!=='city_state'||factionOutcome.host===entity.id||!['merchants','guards'].includes(factionOutcome.kind)||typeof factionOutcome.accepted!=='boolean'||factionOutcome.amount!==(factionOutcome.accepted?4:0)||!Number.isInteger(factionOutcome.year)||!Number.isInteger(factionOutcome.month)||factionOutcome.month<1||factionOutcome.month>12||factionOutcome.year*12+factionOutcome.month>s.year*12+s.month))add('warning','invalid-local-faction-outcome',`${base}.lastNpcFactionOutcome`,String(entity.id));
   const council=entity.civicCouncil,support=council?.support;
   if(entity.type==='city_state'&&council&&(Array.isArray(council)||!Number.isInteger(council.merchants)||council.merchants<0||council.merchants>100||council.guards!==100-council.merchants||support!=null&&(Array.isArray(support)||typeof support!=='object'||localById.get(support.from)?.type!=='city_state'||support.from===entity.id||support.amount!==4||!['merchants','guards'].includes(support.kind??'merchants')||!Number.isInteger(support.until)||support.until>s.year*12+s.month+12)))add('warning','invalid-local-council-support',`${base}.civicCouncil`,String(entity.id));
   if(!Number.isFinite(entity?.militia)||entity.militia<0)add('fatal','invalid-local-militia',`${base}.militia`,String(entity?.militia));
   const strongmanForm=entity?.type!=='strongman'||factionIds.has(entity.legalSovereign)&&(
    !entity.independentFactionId&&entity.claimedSovereignty===false&&entity.government==='personal_following'||
    entity.independentFactionId===entity.id&&factionIds.has(entity.id)&&entity.claimedSovereignty===true&&entity.government==='emergent_household');
   if(entity?.procedural&&!entity.proceduralVillage&&!entity.proceduralNomad&&!entity.proceduralWilderness){generatedCount++;if(entity.type==='strongman')generatedStrongmanCount++;if(entity.historical!==false||entity.spatialAccuracy!=='fictional_approximate_point'||!Array.isArray(entity.name)||entity.name.length!==2||entity.name.some(name=>typeof name!=='string'||!name)||!entity.ruler?.id||!Number.isInteger(entity.population)||entity.population<100||entity.militia>entity.population/4||!Number.isFinite(entity.treasury)||entity.treasury<0||!Number.isFinite(entity.food)||entity.food<0||!Number.isInteger(entity.strategy)||entity.strategy<1||entity.strategy>5||!strongmanForm)add('warning','invalid-generated-polity',base,String(entity.id))}
   if(entity?.type==='strongman'&&entity.recognizedBy&&(!factionIds.has(entity.recognizedBy)||!Number.isInteger(entity.titleRecognizedAt?.year)||!Number.isInteger(entity.titleRecognizedAt?.month)||entity.titleRecognizedAt.month<1||entity.titleRecognizedAt.month>12))add('warning','invalid-local-recognition',`${base}.titleRecognizedAt`,String(entity.id));
   if(entity?.independentFactionId&&(entity.type!=='strongman'||entity.independentFactionId!==entity.id||!factionIds.has(entity.id)||!s.world?.characters?.[entity.founderPersonId]||!['defend_local_domain','hold_autonomous_court'].includes(s.world?.localPolityObjectives?.[entity.id]?.kind)))add('warning','invalid-emergent-strongman',`${base}.independentFactionId`,String(entity.id));
   if(entity?.reconciliationOffer&&(!entity.independentFactionId||!factionIds.has(entity.reconciliationOffer.actor)||!Number.isInteger(entity.reconciliationOffer.remaining)||entity.reconciliationOffer.remaining<1||entity.reconciliationOffer.remaining>2||entity.reconciliationOffer.escrow!==5||!Number.isInteger(entity.reconciliationOffer.lastAdvancedAt)||entity.reconciliationOffer.lastAdvancedAt>s.year*12+s.month))add('warning','invalid-strongman-reconciliation',`${base}.reconciliationOffer`,String(entity.id));
   if(entity?.type==='strongman'&&(entity.influence!==undefined||entity.lastNetworkAt!==undefined)&&(!Number.isInteger(entity.influence)||entity.influence<0||entity.influence>100||entity.lastNetworkAt!==undefined&&(!Number.isInteger(entity.lastNetworkAt)||entity.lastNetworkAt>s.year*12+s.month)))add('warning','invalid-strongman-network',`${base}.influence`,String(entity.id));
   if(entity?.marketHire!==undefined&&!validMarketHire(s,entity))add('warning','invalid-market-hire',`${base}.marketHire`,String(entity.id));
   if(entity?.careerMission&&(entity.type!=='strongman'||!factionIds.has(entity.careerMission.actor)||!Number.isInteger(entity.careerMission.remaining)||entity.careerMission.remaining<1||entity.careerMission.remaining>2||!Number.isInteger(entity.careerMission.lastAdvancedAt)||entity.careerMission.lastAdvancedAt>s.year*12+s.month||entity.careerPersonId))add('warning','invalid-strongman-career',`${base}.careerMission`,String(entity.id));
   if(entity?.careerPersonId&&(entity.type!=='strongman'||!factionIds.has(entity.careerActor)||s.world?.characters?.[entity.careerPersonId]?.localOrigin!==entity.id||!s.world.localCareerTalents?.some(talent=>talent.id===entity.careerPersonId&&talent.actor===entity.careerActor)))add('warning','invalid-strongman-career',`${base}.careerPersonId`,String(entity.id));
   if(entity?.lastRulerDeathAt&&(!Number.isInteger(entity.lastRulerDeathAt.year)||!Number.isInteger(entity.lastRulerDeathAt.month)||entity.lastRulerDeathAt.month<1||entity.lastRulerDeathAt.month>12||s.world?.localRulers?.[entity.ruler?.id]?.alive!==false))add('warning','invalid-strongman-career',`${base}.lastRulerDeathAt`,String(entity.id));
   if(entity?.lastCareerDepartureAt&&(!Number.isInteger(entity.lastCareerDepartureAt.year)||!Number.isInteger(entity.lastCareerDepartureAt.month)||entity.lastCareerDepartureAt.month<1||entity.lastCareerDepartureAt.month>12||!entity.careerPersonId))add('warning','invalid-strongman-career',`${base}.lastCareerDepartureAt`,String(entity.id));
   if(entity?.type==='strongman'&&entity.localCharter){const charter=entity.localCharter,date=charter.granted,payment=charter.lastPayment;if(!factionIds.has(charter.host)||typeof charter.active!=='boolean'||!Number.isInteger(date?.year)||!Number.isInteger(date?.month)||date.month<1||date.month>12||!Number.isInteger(charter.arrears)||charter.arrears<0||charter.arrears>2||payment&&(!Number.isInteger(payment.year)||!Number.isInteger(payment.month)||payment.month<1||payment.month>12))add('warning','invalid-local-charter',`${base}.localCharter`,String(entity.id))}
   if(entity?.npcCharterOffer&&(entity.type!=='strongman'||!entity.procedural||entity.npcCharterOffer.host===s.player||!Object.hasOwn(FACTIONS,entity.npcCharterOffer.host)||!Number.isInteger(entity.npcCharterOffer.remaining)||entity.npcCharterOffer.remaining<1||entity.npcCharterOffer.remaining>2||!Number.isInteger(entity.npcCharterOffer.sentYear)||!Number.isInteger(entity.npcCharterOffer.sentMonth)||entity.npcCharterOffer.sentMonth<1||entity.npcCharterOffer.sentMonth>12||!Number.isInteger(entity.npcCharterOffer.lastAdvancedAt)))add('warning','invalid-local-npc-charter-offer',`${base}.npcCharterOffer`,String(entity.id));
   if(entity?.lastNpcCharterAt&&(!Number.isInteger(entity.lastNpcCharterAt.year)||!Number.isInteger(entity.lastNpcCharterAt.month)||entity.lastNpcCharterAt.month<1||entity.lastNpcCharterAt.month>12))add('warning','invalid-local-npc-charter-date',`${base}.lastNpcCharterAt`,String(entity.id));
   if(entity?.lastNpcCharterOutcome&&(!Object.hasOwn(FACTIONS,entity.lastNpcCharterOutcome.host)||typeof entity.lastNpcCharterOutcome.accepted!=='boolean'||!Number.isInteger(entity.lastNpcCharterOutcome.year)||!Number.isInteger(entity.lastNpcCharterOutcome.month)||entity.lastNpcCharterOutcome.month<1||entity.lastNpcCharterOutcome.month>12))add('warning','invalid-local-npc-charter-outcome',`${base}.lastNpcCharterOutcome`,String(entity.id));
   if(entity?.proceduralNomad){generatedNomadCount++;const camps=entity.seasonalRange,point=camps?.[entity.rangeIndex];if(entity.type!=='nomadic'||entity.historical!==false||entity.spatialAccuracy!=='fictional_approximate_point'||entity.claimedSovereignty!==false||!factionIds.has(entity.legalSovereign)||entity.administrativeStatus!=='seasonal_camp'||!entity.ruler?.id||!Array.isArray(camps)||camps.length<2||camps.some(camp=>!regionIds.has(camp.theater)||!Array.isArray(camp.coordinates)||camp.coordinates.length!==2||camp.coordinates.some(value=>!Number.isFinite(value)))||!Number.isInteger(entity.rangeIndex)||!point||point.theater!==r.id||JSON.stringify(point.coordinates)!==JSON.stringify(entity.coordinates)||!Number.isInteger(entity.herds)||entity.herds<0||!Number.isInteger(entity.waterSecurity)||entity.waterSecurity<0||entity.waterSecurity>100||!Number.isInteger(entity.population)||entity.population<100||entity.militia>entity.population/4||!Number.isInteger(entity.strategy)||entity.strategy<1||entity.strategy>5||!entity.pastureRights||typeof entity.pastureRights!=='object'||Array.isArray(entity.pastureRights))add('warning','invalid-generated-nomad',base,String(entity.id))}
   if(entity?.proceduralWilderness){generatedWildernessCount++;const w=entity.wilderness;if(entity.type!=='wilderness'||entity.historical!==false||entity.spatialAccuracy!=='fictional_approximate_point'||entity.controller!==null||!factionIds.has(entity.legalSovereign)||entity.administrativeStatus!=='unadministered_land'||!w||!['forest_interior','highland_valley','remote_hills','dry_frontier','desert_margin','mountain_barrier'].includes(w.kind)||!['difficult','seasonal','impassable'].includes(w.passability)||!['limited','camp_only','none'].includes(w.settlement)||!['sparse','seasonal','unknown'].includes(w.occupancy)||!Number.isInteger(w.populationEstimate)||w.populationEstimate<0||!w.surveyedBy||typeof w.surveyedBy!=='object'||Array.isArray(w.surveyedBy)||w.passability==='impassable'&&entity.maxFootholdLevel!==0||w.settlement==='none'&&entity.maxFootholdLevel!==0||w.settlement!=='none'&&entity.maxFootholdLevel!==1)add('warning','invalid-generated-wilderness',base,String(entity.id));if(w?.surveyProject&&(!factionIds.has(w.surveyProject.actor)||!Number.isInteger(w.surveyProject.remaining)||w.surveyProject.remaining<1||w.surveyProject.remaining>2))add('warning','invalid-wilderness-survey',base,String(entity.id));const charter=w?.charter;if(charter!==undefined&&(!charter||Array.isArray(charter)||!factionIds.has(charter.actor)||!factionIds.has(charter.host)||charter.actor===charter.host||s.localCampaign?.id!==charter.actor||!Number.isInteger(charter.until)||charter.until>s.year*12+s.month+24))add('warning','invalid-wilderness-charter',base,String(entity.id))}
   if(entity?.proceduralVillage){
    if(entity.proceduralIndependentVillage){generatedIndependentVillageCount++;if(entity.sponsor||entity.type!=='village'||entity.historical!==false||entity.spatialAccuracy!=='fictional_approximate_point'||!factionIds.has(entity.controller)||!factionIds.has(entity.legalSovereign)||!Array.isArray(entity.name)||entity.name.length!==2||!entity.village||!Number.isInteger(entity.village.population)||entity.village.population<100||entity.village.foodProduction<entity.village.foodNeed)add('warning','invalid-generated-village',base,String(entity.id))}
    else if(entity.proceduralCityVillage){generatedCityVillageCount++;const patron=r.localEntities?.find(site=>site.id===entity.sponsor&&site.type==='city_state');if(!patron||entity.type!=='village'||entity.historical!==false||entity.spatialAccuracy!=='fictional_approximate_point'||entity.legalSovereign!==patron?.id||!factionIds.has(entity.lastHostOwner)||entity.lastPatronController!==patron.controller||!Array.isArray(entity.name)||entity.name.length!==2||!entity.village||!Number.isInteger(entity.village.population)||entity.village.population<100||entity.village.population>patron.population||entity.village.foodProduction<entity.village.foodNeed)add('warning','invalid-generated-city-village',base,String(entity.id))}
    else{generatedVillageCount++;const patron=r.localEntities?.find(site=>site.id===entity.sponsor&&site.type==='strongman');if(!patron||entity.type!=='village'||entity.historical!==false||entity.spatialAccuracy!=='fictional_approximate_point'||!factionIds.has(entity.legalSovereign)||!factionIds.has(entity.lastHostOwner)||entity.lastPatronController!==patron.controller||!Array.isArray(entity.name)||entity.name.length!==2||!entity.village||entity.village.population>patron.population||entity.village.foodProduction<entity.village.foodNeed)add('warning','invalid-generated-village',base,String(entity.id))}
   }
   if(entity.resistance!=null&&(!Number.isFinite(entity.resistance)||entity.resistance<0||entity.resistance>100))add('fatal','invalid-local-resistance',`${base}.resistance`,String(entity.resistance));
   if(entity.tradeRights&&(typeof entity.tradeRights!=='object'||Array.isArray(entity.tradeRights)||Object.entries(entity.tradeRights).some(([actor,until])=>!factionIds.has(actor)||!Number.isInteger(until))))add('warning','invalid-local-trade-rights',`${base}.tradeRights`,String(entity.id));
   if(entity.pending?.proposal==='supplies'&&(!['city_state','microstate','tribe'].includes(entity.type)||!factionIds.has(entity.pending.actor)||entity.pending.escrow!==10||!Number.isInteger(entity.pending.remaining)||entity.pending.remaining<1||entity.pending.remaining>2||!Number.isInteger(entity.pending.sentYear)||!Number.isInteger(entity.pending.sentMonth)||entity.pending.sentMonth<1||entity.pending.sentMonth>12||!Number.isInteger(entity.pending.lastAdvancedAt)))add('warning','invalid-local-supply-request',`${base}.pending`,String(entity.id));
   if(entity.pending?.proposal==='incorporation'&&(!['city_state','microstate','tribe'].includes(entity.type)||s.localCampaign?.id!==entity.pending.actor||!factionIds.has(entity.pending.actor)||entity.pending.escrow!==15||!Number.isInteger(entity.pending.remaining)||entity.pending.remaining<1||entity.pending.remaining>3||!Number.isInteger(entity.pending.sentYear)||!Number.isInteger(entity.pending.sentMonth)||entity.pending.sentMonth<1||entity.pending.sentMonth>12))add('warning','invalid-local-incorporation',`${base}.pending`,String(entity.id));
   if(entity.lastOutcome?.proposal==='supplies'&&(typeof entity.lastOutcome.accepted!=='boolean'||entity.lastOutcome.food!==(entity.lastOutcome.accepted?6:0)||entity.lastOutcome.price!==(entity.lastOutcome.accepted?10:0)||!Number.isInteger(entity.lastOutcome.refunded)||entity.lastOutcome.refunded<0||entity.lastOutcome.refunded>10))add('warning','invalid-local-supply-outcome',`${base}.lastOutcome`,String(entity.id));
   if(entity.lastOutcome?.proposal==='incorporation'&&(typeof entity.lastOutcome.accepted!=='boolean'||entity.lastOutcome.payment!==(entity.lastOutcome.accepted?15:0)||![0,15].includes(entity.lastOutcome.refunded)||entity.lastOutcome.payment+entity.lastOutcome.refunded!==15))add('warning','invalid-local-incorporation',`${base}.lastOutcome`,String(entity.id));
   if(entity.incorporatedAt&&(!['city_state','microstate','tribe'].includes(entity.type)||!factionIds.has(entity.incorporatedAt.actor)||entity.incorporatedAt.previousTitle!==entity.id||!Number.isInteger(entity.incorporatedAt.year)||!Number.isInteger(entity.incorporatedAt.month)||entity.incorporatedAt.month<1||entity.incorporatedAt.month>12))add('warning','invalid-local-incorporation',`${base}.incorporatedAt`,String(entity.id));
   if((entity.lastTradePetitionAt||entity.tradePetitionMailId)&&(!autonomousCourtCanPlan(entity)||!Number.isInteger(entity.lastTradePetitionAt?.year)||!Number.isInteger(entity.lastTradePetitionAt?.month)||entity.lastTradePetitionAt.month<1||entity.lastTradePetitionAt.month>12||!s.mail?.messages?.some(mail=>mail.id===entity.tradePetitionMailId&&mail.context?.kind==='local_trade_petition'&&mail.context.polityId===entity.id)))add('warning','invalid-local-trade-petition',`${base}.lastTradePetitionAt`,String(entity.id));
   if(entity.tradePetitionReply&&(!['city_state','microstate','tribe'].includes(entity.type)||entity.tradePetitionReply.letterId!==entity.tradePetitionMailId||typeof entity.tradePetitionReply.accepted!=='boolean'||!Number.isInteger(entity.tradePetitionReply.remaining)||entity.tradePetitionReply.remaining<1||entity.tradePetitionReply.remaining>12||!Number.isInteger(entity.tradePetitionReply.sentYear)||!Number.isInteger(entity.tradePetitionReply.sentMonth)||entity.tradePetitionReply.sentMonth<1||entity.tradePetitionReply.sentMonth>12||!Number.isInteger(entity.tradePetitionReply.lastAdvancedAt)||!Object.hasOwn(FACTIONS,entity.tradePetitionReply.host)))add('warning','invalid-local-trade-reply',`${base}.tradePetitionReply`,String(entity.id));
   if(entity.npcTradeOffer&&(!autonomousCourtCanPlan(entity)||entity.npcTradeOffer.host===s.player||!Object.hasOwn(FACTIONS,entity.npcTradeOffer.host)||!Number.isInteger(entity.npcTradeOffer.remaining)||entity.npcTradeOffer.remaining<1||entity.npcTradeOffer.remaining>2||!Number.isInteger(entity.npcTradeOffer.sentYear)||!Number.isInteger(entity.npcTradeOffer.sentMonth)||entity.npcTradeOffer.sentMonth<1||entity.npcTradeOffer.sentMonth>12||!Number.isInteger(entity.npcTradeOffer.lastAdvancedAt)))add('warning','invalid-local-npc-trade-offer',`${base}.npcTradeOffer`,String(entity.id));
   if(entity.npcProtectorateOffer&&(!autonomousCourtCanPlan(entity)||entity.npcProtectorateOffer.host===s.player||!Object.hasOwn(FACTIONS,entity.npcProtectorateOffer.host)||!Number.isInteger(entity.npcProtectorateOffer.remaining)||entity.npcProtectorateOffer.remaining<1||entity.npcProtectorateOffer.remaining>3||!Number.isInteger(entity.npcProtectorateOffer.sentYear)||!Number.isInteger(entity.npcProtectorateOffer.sentMonth)||entity.npcProtectorateOffer.sentMonth<1||entity.npcProtectorateOffer.sentMonth>12||!Number.isInteger(entity.npcProtectorateOffer.lastAdvancedAt)))add('warning','invalid-local-npc-protectorate-offer',`${base}.npcProtectorateOffer`,String(entity.id));
   if(entity.lastNpcProtectorateAt&&(!Number.isInteger(entity.lastNpcProtectorateAt.year)||!Number.isInteger(entity.lastNpcProtectorateAt.month)||entity.lastNpcProtectorateAt.month<1||entity.lastNpcProtectorateAt.month>12))add('warning','invalid-local-npc-protectorate-date',`${base}.lastNpcProtectorateAt`,String(entity.id));
   if(entity.lastNpcProtectorateOutcome&&(!Object.hasOwn(FACTIONS,entity.lastNpcProtectorateOutcome.host)||typeof entity.lastNpcProtectorateOutcome.accepted!=='boolean'||!Number.isInteger(entity.lastNpcProtectorateOutcome.year)||!Number.isInteger(entity.lastNpcProtectorateOutcome.month)||entity.lastNpcProtectorateOutcome.month<1||entity.lastNpcProtectorateOutcome.month>12))add('warning','invalid-local-npc-protectorate-outcome',`${base}.lastNpcProtectorateOutcome`,String(entity.id));
   if(entity.lastNpcTradeOfferAt&&(!Number.isInteger(entity.lastNpcTradeOfferAt.year)||!Number.isInteger(entity.lastNpcTradeOfferAt.month)||entity.lastNpcTradeOfferAt.month<1||entity.lastNpcTradeOfferAt.month>12))add('warning','invalid-local-npc-trade-date',`${base}.lastNpcTradeOfferAt`,String(entity.id));
   if(entity.lastNpcTradeOutcome&&(!Object.hasOwn(FACTIONS,entity.lastNpcTradeOutcome.host)||typeof entity.lastNpcTradeOutcome.accepted!=='boolean'||!Number.isInteger(entity.lastNpcTradeOutcome.year)||!Number.isInteger(entity.lastNpcTradeOutcome.month)||entity.lastNpcTradeOutcome.month<1||entity.lastNpcTradeOutcome.month>12))add('warning','invalid-local-npc-trade-outcome',`${base}.lastNpcTradeOutcome`,String(entity.id));
   if(entity.lastTrade&&(!factionIds.has(entity.lastTrade.actor)||!Number.isInteger(entity.lastTrade.year)||!Number.isInteger(entity.lastTrade.month)||entity.lastTrade.month<1||entity.lastTrade.month>12||!Number.isInteger(entity.lastTrade.food)||entity.lastTrade.food<1||!Number.isInteger(entity.lastTrade.price)||entity.lastTrade.price<1))add('warning','invalid-local-trade',`${base}.lastTrade`,String(entity.id));
   if(entity.lastCivicBudget&&(!Number.isInteger(entity.lastCivicBudget.year)||!Number.isInteger(entity.lastCivicBudget.month)||entity.lastCivicBudget.month<1||entity.lastCivicBudget.month>12||['production','harvest','civilianNeed','guardNeed','tax','upkeep','storageCap','spoilage','foodShortfall','payShortfall'].some(key=>!Number.isInteger(entity.lastCivicBudget[key])||entity.lastCivicBudget[key]<0)))add('warning','invalid-local-civic-budget',`${base}.lastCivicBudget`,String(entity.id));
   if(entity.civicOfficers&&(['steward','captain'].some(role=>{
      const officer=entity.civicOfficers[role],key=entity.id==='massilia'?'massilia':entity.procedural&&entity.id?.startsWith('generated:')?entity.id.slice('generated:'.length):entity.theater;
      return !officer||officer.id!==`local-officer:${key}:${role}`||!Array.isArray(officer.name)||officer.name.length!==2||officer.name.some(name=>typeof name!=='string'||!name.trim())||!Number.isInteger(officer.skill)||officer.skill<1||officer.skill>5||officer.fictional!==true;
   })||entity.civicOfficers.steward?.name?.[0]===entity.civicOfficers.captain?.name?.[0]))add('warning','invalid-local-civic-officers',`${base}.civicOfficers`,String(entity.id));
   if(entity.lastCivicBudget&&['stewardBenefit','captainBenefit'].some(key=>entity.lastCivicBudget[key]!=null&&(!Number.isInteger(entity.lastCivicBudget[key])||entity.lastCivicBudget[key]<0||entity.lastCivicBudget[key]>2)))add('warning','invalid-local-civic-budget',`${base}.lastCivicBudget`,String(entity.id));
   if(entity.type==='village'){
    const v=entity.village,level=(key,max)=>Number.isInteger(v?.[key])&&v[key]>=0&&v[key]<=max;
    if(!v||!Number.isInteger(v.population)||v.population<0||!Number.isFinite(v.storedFood)||v.storedFood<0||!level('granary',2)||!level('irrigation',2)||!level('agriculture',2)||['market','well','road','wall','shrine','workshop'].some(key=>!level(key,1))||!Number.isFinite(v.marketAccess)||v.marketAccess<0||v.marketAccess>100||!Number.isFinite(v.satisfaction)||v.satisfaction<0||v.satisfaction>100||!Number.isFinite(v.security)||v.security<0||v.security>100)add('fatal','invalid-village',`${base}.village`,String(entity.id));
    if(v?.project&&(!['granary','irrigation','market','well','road','wall','shrine','agriculture','workshop'].includes(v.project.kind)||!Number.isInteger(v.project.remaining)||v.project.remaining<1||!validVillageProjectMaterials(v.project)))add('warning','invalid-village-project',`${base}.village.project`,String(v.project.kind));
    if(v?.lastEvent&&(!['harvest','tax_complaint','merchants','festival','road_request','family_dispute','protection_request','appointment_request','political_dispute','leader_retirement'].includes(v.lastEvent.kind)||!Number.isInteger(v.lastEvent.year)||!Number.isInteger(v.lastEvent.month)||v.lastEvent.month<1||v.lastEvent.month>12))add('warning','invalid-village-event',`${base}.village.lastEvent`,String(v.lastEvent.kind));
    if(entity?.proceduralIndependentVillage&&(!Number.isInteger(v?.leaderBornYear)||v.leaderBornYear>s.year-18||v.leaderRetiredAt&&(!Number.isInteger(v.leaderRetiredAt.year)||!Number.isInteger(v.leaderRetiredAt.month)||v.leaderRetiredAt.month<1||v.leaderRetiredAt.month>12)))add('warning','invalid-village-leader',`${base}.village.leaderBornYear`,String(v?.leaderBornYear));
    if(v?.eventSeed!=null&&(!Number.isInteger(v.eventSeed)||v.eventSeed<0||v.eventSeed>0xffffffff))add('warning','invalid-village-event-seed',`${base}.village.eventSeed`,String(v.eventSeed));
   }
   if(entity?.siege&&(!armyIds.has(entity.siege.armyId)||!factionIds.has(entity.siege.actor)))add('warning','invalid-local-siege',`${base}.siege`,String(entity.siege.armyId));
   if(entity?.siege?.armyMarked&&s.armies.find(army=>army.id===entity.siege.armyId)?.siege?.localEntityId!==entity.id)add('warning','invalid-local-siege-army-link',`${base}.siege`,String(entity.id));
   if(entity.foothold){
    const {owner,level,stockFood,project}=entity.foothold;
    const blocked=entity.type==='wilderness'&&(entity.wilderness?.passability==='impassable'||entity.wilderness?.settlement==='none');
    const limit=blocked?0:maxFootholdLevel(entity);
    if(!factionIds.has(owner)||!Number.isInteger(limit)||limit<0||limit>4||!Number.isInteger(level)||level<0||level>limit||
       !Number.isFinite(stockFood)||stockFood<0||stockFood>footholdStorageCapacity(entity))
     add('warning','invalid-foothold',`${base}.foothold`,String(level));
    if(project&&(project.actor!==owner||!Number.isInteger(project.targetLevel)||project.targetLevel!==level+1||
       project.targetLevel>limit||!Number.isInteger(project.remaining)||project.remaining<1))
     add('warning','invalid-foothold-project',`${base}.foothold.project`,String(project.targetLevel));
   }
   if(entity?.foothold?.project&&!validFootholdProjectMaterials(entity.foothold.project))add('warning','invalid-foothold-materials',`${base}.foothold.project.materials`,String(entity.foothold.project.targetLevel));
   if(entity?.foothold?.shipments){const shipments=entity.foothold.shipments;if(!Array.isArray(shipments))add('warning','invalid-foothold-shipments',`${base}.foothold.shipments`,'Not a shipment list');else{let committed=0;for(const [k,shipment] of shipments.entries()){const path=`${base}.foothold.shipments[${k}]`,route=shipment?.route,legged=shipment?.leg!==undefined||shipment?.legRemaining!==undefined;const invalidLeg=legged&&(!Array.isArray(route)||!Number.isInteger(shipment.leg)||shipment.leg<0||shipment.leg>=route.length||route.length>1&&shipment.leg>=route.length-1||!Number.isInteger(shipment.legRemaining)||shipment.legRemaining<1||shipment.legRemaining>5);if(shipment?.owner!==entity.foothold.owner||!Number.isInteger(shipment.food)||shipment.food<1||!Number.isInteger(shipment.remaining)||shipment.remaining<1||!Array.isArray(route)||!route.length||route.at(-1)!==entity.theater||route.some(id=>!regionIds.has(id))||!Number.isInteger(shipment.blockedMonths)||shipment.blockedMonths<0||shipment.blockedMonths>2||invalidLeg)add('warning','invalid-foothold-shipment',path,String(shipment?.id));committed+=Number.isFinite(shipment?.food)?shipment.food:0}if(entity.foothold.stockFood+committed>footholdStorageCapacity(entity))add('warning','foothold-overcommitted',`${base}.foothold.shipments`,String(committed))}}
  }
  for(const [i,army] of s.armies.entries())if(army.siege?.localEntityId){const site=localById.get(army.siege.localEntityId);if(!site||site.siege?.armyId!==army.id||site.theater!==army.siege.region)add('warning','orphan-local-siege-army',`armies[${i}].siege`,String(army.siege.localEntityId))}
  const assignedSettlementOfficials=new Set();
  for(const [entityId,post] of Object.entries(s.world?.localAdministrators||{})){
   const entity=s.regions.flatMap(region=>region.localEntities||[]).find(site=>site.id===entityId),person=s.world?.characters?.[post?.person],key=`${post?.faction}:${post?.person}`;
   const patron=entity?.proceduralCityVillage&&localById.get(entity.sponsor);
   const cityPost=!!(patron?.type==='city_state'&&patron.id===post.faction&&patron.controller===post.faction&&patron.theater===entity.theater&&entity.legalSovereign===post.faction&&entity.village?.population>=900&&entity.village.market&&entity.village.road&&['steward','captain'].some(role=>patron.civicOfficers?.[role]?.personId===post.person&&patron.civicOfficers[role].active!==false));
   const villageInvalid=entity?.type==='village'&&(!entity.village||!cityPost&&(s.regions.find(region=>region.id===entity.theater)?.owner!==post.faction||entity.foothold?.owner!==post.faction||!Number.isInteger(entity.foothold.level)||entity.foothold.level<1));
   if(!entity||['nomadic','wilderness'].includes(entity.type)||villageInvalid||!factionIds.has(post?.faction)||entity.controller!==post.faction||!person||person.faction!==post.faction||assignedSettlementOfficials.has(key))add('warning','invalid-local-administrator',`world.localAdministrators.${entityId}`,String(post?.person));
   assignedSettlementOfficials.add(key);
  }
  const generation=s.world?.localGeneration;
  if(generation&&(!Number.isInteger(generation.seed)||generation.seed<0||generation.seed>0xffffffff||!LOCAL_GENERATION_BANDS[generation.difficulty]||!Number.isInteger(generation.count)||generation.count!==generatedCount))add('warning','invalid-local-generation','world.localGeneration',String(generation?.count));
  if(generation&&generatedVillageCount!==generatedStrongmanCount)add('warning','invalid-generated-village-count','world.localGeneration',String(generatedVillageCount));
  if(generation?.version>=5&&generation.cityVillageCount!==generatedCityVillageCount)add('warning','invalid-generated-city-village-count','world.localGeneration',String(generatedCityVillageCount));
  if(generation&&((generation.independentVillageCount??0)!==generatedIndependentVillageCount||generation.version>=4&&(!VILLAGE_GENERATION_BANDS[generation.difficulty]||generatedIndependentVillageCount<VILLAGE_GENERATION_BANDS[generation.difficulty][0]||generatedIndependentVillageCount>VILLAGE_GENERATION_BANDS[generation.difficulty][1])))add('warning','invalid-independent-village-count','world.localGeneration',String(generatedIndependentVillageCount));
  if(generation&&(generation.nomadCount??0)!==generatedNomadCount)add('warning','invalid-generated-nomad-count','world.localGeneration',String(generatedNomadCount));
  if(generation&&(generation.wildernessCount??0)!==generatedWildernessCount)add('warning','invalid-generated-wilderness-count','world.localGeneration',String(generatedWildernessCount));
  for(const [viewer,records] of Object.entries(s.localDiscovery||{})){
   if(!factionIds.has(viewer)&&!Object.hasOwn(FACTIONS,viewer)&&!(localById.has(viewer)&&autonomousCourtCanPlan(localById.get(viewer)))||!records||typeof records!=='object'||Array.isArray(records)){add('warning','invalid-local-discovery',`localDiscovery.${viewer}`,'Invalid viewer or record list');continue}
   for(const [id,record] of Object.entries(records)){const entity=s.regions.flatMap(region=>region.localEntities||[]).find(site=>site.id===id);if(!localIds.has(id)||!Number.isInteger(record?.level)||record.level<1||record.level>5||!Number.isInteger(record?.year)||!Number.isInteger(record?.month)||record.month<1||record.month>12||typeof record.source!=='string'||entity?.type==='nomadic'&&(!record.seenTheater||!entity.seasonalRange?.some(camp=>camp.theater===record.seenTheater)))add('warning','invalid-local-discovery',`localDiscovery.${viewer}.${id}`,String(record?.level))}
  }
  if(!s.world?.characters)add('fatal','missing-characters','world.characters','Roman character registry is missing');
  else{
   for(const [id,c] of Object.entries(s.world.characters))if(c?.id!==id)add('warning','unstable-character-id',`world.characters.${id}`,String(c?.id));
   for(const [i,a] of s.armies.entries())if(a.characterId&&!s.world.characters[a.characterId])add('warning','invalid-commander',`armies[${i}].characterId`,String(a.characterId));
  }
  for(const [i,entry] of (s.chronicle?.entries||[]).entries())if(entry.region&&!regionIds.has(entry.region))add('warning','invalid-chronicle-region',`chronicle.entries[${i}].region`,String(entry.region));
 }else{
  if(!s.persons||!s.throne)add('fatal','missing-han-court','throne','Han court state is missing');
  const ruler=s.throne?.orthodox;
  if(ruler&&(!s.persons?.[ruler]||!isLiuClan?.(s,ruler)))add('fatal','non-liu-orthodox','throne.orthodox',String(ruler));
  for(const [id,p] of Object.entries(s.persons||{}))if(p.id!==id)add('warning','unstable-person-id',`persons.${id}`,String(p.id));
 }
 // Han frontier territories can be unclaimed (owner === null).
 // Treasury and food/grain may be negative under the modeled debt and famine
 // rules. This is deliberate; no generic nonnegative assertion is applied.
 return findings;
}
export function startupDiagnostics(s,configuration){
 const findings=inspectState(s,configuration);
 return {fatal:findings.filter(x=>x.severity==='fatal'),warnings:findings.filter(x=>x.severity==='warning'),findings};
}


// A read-only check for the active lesson. UI callers can pass the real DOM
// after rendering; cloud browser tests can then catch missing or hidden targets.
export function inspectTutorial({steps=[],index=0,document:doc=null,available=()=>true}={}){
 const findings=[],add=(code,path,detail)=>findings.push({severity:'warning',code,path,detail}),keys=new Set();
 if(!Array.isArray(steps)||!steps.length){add('tutorial-no-lessons','steps','No lessons defined');return findings}
 if(!Number.isInteger(index)||index<0||index>steps.length)add('tutorial-invalid-index','index',String(index));
 for(const [i,step] of steps.entries()){
  const key=step?.key??step?.[0],title=step?.title??[step?.[1],step?.[2]],target=step?.target??step?.[3];
  if(!key||keys.has(key))add('tutorial-duplicate-action',`steps[${i}]`,String(key));keys.add(key);
  if(!Array.isArray(title)||title.some(value=>typeof value!=='string'||!value.trim()))add('tutorial-missing-translation',`steps[${i}].title`,String(key));
  if(!target||typeof target!=='string')add('tutorial-missing-target',`steps[${i}].target`,String(key));
 }
 if(index<steps.length){const step=steps[index],target=step?.target??step?.[3],key=step?.key??step?.[0];
  if(!available(key))add('tutorial-action-unavailable',`steps[${index}]`,String(key));
  if(doc&&target?.startsWith('#')){let element;try{element=doc.querySelector(target)}catch{add('tutorial-invalid-selector',`steps[${index}].target`,target)}
   if(!element)add('tutorial-target-missing',`steps[${index}].target`,target);
   else if(element.hidden||element.closest?.('[hidden]')||element.getClientRects?.().length===0)add('tutorial-target-hidden',`steps[${index}].target`,target);
  }
 }
 return findings;
}
