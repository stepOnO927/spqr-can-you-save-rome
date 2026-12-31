// Long-campaign regression evidence for selected four-brief world invariants.
// Report observed AI choices; do not manufacture a successful diplomatic event.
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {newGame,tick,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {newHanGame,tick as tickHan,loadHanSave} from '../han/engine.js?v=world-main-merge-1';
import {isLiuClan,eligibility} from '../han/dynasty.js?v=world-main-merge-1';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {LOCAL_GENERATION_BANDS} from '../local-generation.js?v=world-main-merge-1';
import {inspectState} from '../inspector-diagnostics.js';
import {validLandSupplyCargo,validLandSupplyPlan,validSeaSupplyCargo,validSeaSupplyPlan} from '../expedition-supply.js';
import {ROUTES} from '../data.js?v=world-main-merge-1';

import {SUBJECT_TYPES,subjectRelation} from '../suzerainty.js?v=world-main-merge-1';
import {validateRelief,localTruce} from '../town-relief.js';
const date=s=>s.year*12+s.month;
const entities=s=>s.regions.flatMap(region=>region.localEntities||[]);
const polities=s=>entities(s).filter(entity=>entity.procedural&&['city_state','microstate','tribe','strongman'].includes(entity.type));
const villages=s=>entities(s).filter(entity=>Number.isFinite(entity.village?.population));
const unique=(items,label)=>assert.equal(new Set(items).size,items.length,`duplicate ${label}`);
const stableIds=(opening,current,label)=>assert.deepEqual([...current].sort(),[...opening].sort(),`${label} changed without an explicit world-generation step`);
const seriousFindingFree=(s,mode='roman')=>{
 const serious=inspectState(s,mode==='han'?{mode,isLiuClan}:{}).filter(item=>['error','fatal'].includes(item.severity));
 assert.deepEqual(serious,[],`${mode} Inspector found an error or fatal campaign state`);
};
const organizationMembers=s=>[
 ...(s.coalitions||[]).map(row=>['coalition',row.id,row.parties]),
 ...(s.world?.commercialLeagues||[]).map(row=>['commercial',row.id,row.parties]),
 ...(s.world?.culturalLeagues||[]).map(row=>['cultural',row.id,row.parties]),
 ...(s.world?.localLeagues||[]).map(row=>['local_defensive',row.id,row.members])
];
const activeOrganizations=s=>[
 ...(s.coalitions||[]),
 ...(s.world?.commercialLeagues||[]),
 ...(s.world?.culturalLeagues||[]),
 ...(s.world?.localLeagues||[])
].filter(row=>row.status==='active'&&(row.parties||row.members)?.length>=2);
const worldActivity=s=>({
 activeSubjects:(s.agreements||[]).filter(row=>row.status==='active'&&SUBJECT_TYPES.includes(row.type)).length,
 activeAccess:(s.agreements||[]).filter(row=>row.status==='active'&&row.type==='military_access').length,
 activeOrganizations:activeOrganizations(s).length,
 organizationInvitations:(s.world.coalitionInvitations||[]).length+(s.world.commercialLeagueOffers||[]).length+(s.world.culturalLeagueOffers||[]).length+(s.world.localLeagueOffers||[]).length+(s.world.localLeagueAdmissions||[]).length,
 organizationsFormed:(s.coalitions||[]).length+(s.world.commercialLeagues||[]).length+(s.world.culturalLeagues||[]).length+(s.world.localLeagues||[]).length,
 activeLocalLeagues:(s.world.localLeagues||[]).filter(row=>row.status==='active').length,
 localLeagueSiegeAid:(s.world.localLeagues||[]).reduce((count,row)=>count+(row.aidLedger||[]).length,0),
 stockedFootholds:entities(s).filter(entity=>entity.foothold?.level>=1&&entity.foothold.stockFood>0).length,
 discoveredCommunities:Object.values(s.localDiscovery||{}).reduce((total,records)=>total+Object.keys(records||{}).length,0),
 autonomousCourtReports:Object.entries(s.localDiscovery||{}).filter(([viewer])=>!s.factions[viewer]).reduce((total,[,records])=>total+Object.values(records||{}).filter(row=>row.source==='local_court_scout').length,0),
 autonomousCourtContacts:Object.entries(s.localDiscovery||{}).filter(([viewer])=>!s.factions[viewer]).reduce((total,[,records])=>total+Object.values(records||{}).filter(row=>['peer_envoy','league_envoy'].includes(row.source)).length,0),
 borderIncidents:(s.borderIncidents||[]).length,
 heldAiGatherings:(s.world.aiSocialGatherings||[]).filter(event=>event.status==='held').length
});

function checkRouteGraph(s){
 const ids=new Set(s.regions.map(region=>region.id)),neighbors=new Map([...ids].map(id=>[id,new Set()]));
 // The shared route catalog also includes the separate Han starting theater.
 for(const [a,b] of ROUTES){if(!ids.has(a)||!ids.has(b))continue;neighbors.get(a).add(b);neighbors.get(b).add(a)}
 const reached=new Set([s.regions[0].id]),queue=[s.regions[0].id];
 for(const id of queue)for(const next of neighbors.get(id))if(!reached.has(next)){reached.add(next);queue.push(next)}
 assert.equal(reached.size,ids.size,'a main-map theater became topologically isolated');
}

function roman(mode,seed){
 let s=configureStartingDifficulty(newGame('caesar'),mode,false,{localSeed:seed});
 s.seed=seed;s.world.intelSeed=seed;
 const openingRegions=s.regions.map(region=>region.id),openingPolities=polities(s).map(entity=>entity.id),openingVillagePopulation=new Map(villages(s).map(entity=>[entity.id,entity.village.population]));
 const openingFactions=Object.keys(s.factions),band=LOCAL_GENERATION_BANDS[mode].count,actions=new Set(),courtReviews=new Set(),owners=new Map(s.regions.map(region=>[region.id,region.owner]));
 const openingActivity=worldActivity(s);
 const openingTreaties=new Set(s.agreements.map(a=>a.id)),subjects=new Map();
 assert.ok(openingPolities.length>=band[0]&&openingPolities.length<=band[1],`${mode} generated count is outside its difficulty band`);
 assert.equal(openingPolities.length,s.world.localGeneration.count);
 checkRouteGraph(s);seriousFindingFree(s);
 let maxFactions=openingFactions.length,ownerChanges=0,peakTickMs=0,totalTickMs=0;
 const activeLeagueSieges=new Set(),municipalOffers=new Set(),municipalTruces=new Set();
 let activeTownMonths=0;
 const activityPeaks=Object.fromEntries(Object.keys(worldActivity(s)).map(key=>[key,0]));
 for(let month=1;month<=120;month++){
  const before=date(s),start=performance.now();tick(s,{autoplayPlayer:true});const elapsed=performance.now()-start;peakTickMs=Math.max(peakTickMs,elapsed);totalTickMs+=elapsed;
  assert.equal(date(s),before+1,`${mode} month ${month} did not advance`);
  stableIds(openingRegions,s.regions.map(region=>region.id),'main theater IDs');
  assert.ok(validateRelief(s),'invalid municipal negotiation');
  // Only count an enforceable dependency. A letter, a wartime suspension
  // or an unexpired paper alone cannot establish an effective relationship.
  for(const court of Object.keys(s.factions)){
   const agreement=subjectRelation(s,court);
   if(!agreement||openingTreaties.has(agreement.id))continue;
   const {suzerain,subject}=agreement.terms.subject;
   assert.ok(subject===court&&suzerain!==court&&s.factions[suzerain]);
   assert.ok(agreement.parties.includes(subject)&&agreement.parties.includes(suzerain));
   const entry=subjects.get(agreement.id)??{id:agreement.id,type:agreement.type,suzerain,subject,firstMonth:month,monthsActive:0};
   entry.monthsActive++;
   subjects.set(agreement.id,entry);
  }
  for(const region of s.regions)for(const town of region.localEntities||[]){
   const c=town.relief;
   if(!c)continue;
   const key=[town.id,c.actor,c.sent].join('/');
   municipalOffers.add(key);
   if(c.status!=='active')continue;
   assert.ok(localTruce(s,region,town));
   assert.equal(town.controller,c.controller);
   assert.equal(town.legalSovereign,c.controller);
   assert.equal(region.owner,c.actor);
   assert.ok(s.wars.some(w=>w.includes(c.actor)&&w.includes(c.controller)));
   municipalTruces.add(key);activeTownMonths++;
  }
  for(const army of s.armies){
   assert.ok(validLandSupplyCargo(s,army)&&validLandSupplyPlan(army),`${mode} month ${month} invalid land supply for ${army.id}`);
   assert.ok(validSeaSupplyCargo(s,army)&&validSeaSupplyPlan(army),`${mode} month ${month} invalid maritime supply for ${army.id}`);
  }
  stableIds(openingPolities,polities(s).map(entity=>entity.id),'seeded small-polity IDs');
  assert.equal(s.world.localGeneration.count,openingPolities.length,'an autonomous turn regenerated small states');
  maxFactions=Math.max(maxFactions,Object.keys(s.factions).length);
  for(const region of s.regions){if(owners.get(region.id)!==region.owner)ownerChanges++;owners.set(region.id,region.owner)}
  for(const row of organizationMembers(s)){assert.ok(Array.isArray(row[2]),`${row[0]} ${row[1]} lost its roster`);unique(row[2],`${row[0]} ${row[1]} members`)}
  const leagueMembers=new Set();
  for(const league of (s.world.localLeagues||[]).filter(row=>row.status==='active'))for(const id of league.members){
   assert.ok(!leagueMembers.has(id),`${id} belongs to two active local leagues`);leagueMembers.add(id);
   const site=entities(s).find(entity=>entity.id===id);
   assert.equal(site?.controller,id,`${id} stayed in a league after losing local control`);
   assert.equal(site?.legalSovereign,id,`${id} stayed in a league after losing local title`);
  }
  for(const site of entities(s))if(site.siege&&(s.world.localLeagues||[]).some(row=>row.status==='active'&&row.members.includes(site.id)))activeLeagueSieges.add(site.id);
  for(const [actor,plan] of Object.entries(s.world.multipolarPlans||{})){if(plan.opportunities)courtReviews.add(actor);if(plan.lastAction)actions.add(plan.lastAction.kind)}
  for(const [key,value] of Object.entries(worldActivity(s)))activityPeaks[key]=Math.max(activityPeaks[key],value);
  seriousFindingFree(s);
  if(month===60){s=upgradeSave(structuredClone(s));stableIds(openingPolities,polities(s).map(entity=>entity.id),'reloaded small-polity IDs');seriousFindingFree(s)}
 }
 s=upgradeSave(structuredClone(s));seriousFindingFree(s);checkRouteGraph(s);
 const finalVillagePopulation=new Map(villages(s).map(entity=>[entity.id,entity.village.population]));
 const changedVillages=[...openingVillagePopulation].filter(([id,population])=>finalVillagePopulation.get(id)!==population).length;
 for(const entity of villages(s))assert.ok(entity.village.population>=0&&entity.village.population<100000,`implausible village population at ${entity.id}`);
 const strongmen=entities(s).filter(entity=>entity.type==='strongman').length;
 assert.ok(maxFactions<=openingFactions.length+strongmen+4,'uncontrolled faction multiplication in ten years');
 assert.ok(changedVillages>0,'no village population changed in ten years');
 assert.ok(courtReviews.size>0,'no autonomous court reviewed a strategic opportunity');
 const organizationOutcomes={};
 for(const offer of [...(s.world.coalitionInvitations||[]),...(s.world.commercialLeagueOffers||[]),...(s.world.culturalLeagueOffers||[]),...(s.world.localLeagueOffers||[]),...(s.world.localLeagueAdmissions||[])])organizationOutcomes[offer.status]=(organizationOutcomes[offer.status]||0)+1;
 const survivingCouncils=(s.world.commercialLeagues||[]).filter(c=>c.status==='active').map(c=>({
  id:c.id,deliveredCargo:(c.transfers||[]).filter(t=>t.status==='delivered').length,
  passedMotions:(c.motions||[]).filter(m=>m.status==='passed').length
 }));
 const commercialLeagueEvidence={survivingCouncils,active:(s.world.commercialLeagues||[]).filter(c=>c.status==='active').length,
  deliveredCargo:(s.world.commercialLeagues||[]).flatMap(c=>c.transfers||[]).filter(cargo=>cargo.status==='delivered').length,
  passedMotions:(s.world.commercialLeagues||[]).flatMap(c=>c.motions||[]).filter(motion=>motion.status==='passed').length};
 const localLeagueEvidence={formed:(s.world.localLeagues||[]).length,
  active:(s.world.localLeagues||[]).filter(c=>c.status==='active').length,
  acceptedOffers:(s.world.localLeagueOffers||[]).filter(o=>o.status==='formed').length,
  duesCollected:(s.world.localLeagues||[]).reduce((sum,c)=>sum+Object.values(c.financialCommitments||{}).reduce((total,amount)=>total+amount,0)-7-(c.admissions||[]).filter(row=>row.status==='accepted').length*2,0),
  fundedSiegeAid:(s.world.localLeagues||[]).reduce((sum,c)=>sum+(c.aidLedger||[]).length,0),
  besiegedMembers:activeLeagueSieges.size,
  renewedTerms:(s.world.localLeagues||[]).reduce((sum,c)=>sum+(c.renewals||[]).length,0),
  passedMotions:(s.world.localLeagueMotions||[]).filter(m=>m.status==='passed').length};
 const activityGains=Object.fromEntries(Object.entries(activityPeaks).map(([key,peak])=>[key,peak-openingActivity[key]]));
 return {mode,seed,months:120,generatedPolities:openingPolities.length,openingFactions:openingFactions.length,maxFactions,
  villages:openingVillagePopulation.size,changedVillages,ownerChanges,courtsReviewed:courtReviews.size,strategicActions:[...actions].sort(),
  municipalRelief:{offers:municipalOffers.size,accepted:municipalTruces.size,activeTownMonths},
  openingActivity,activityPeaks,activityGains,effectiveSubjects:[...subjects.values()],organizationOutcomes,commercialLeagueEvidence,localLeagueEvidence,averageTickMs:+(totalTickMs/120).toFixed(1),peakTickMs:+peakTickMs.toFixed(1)};
}

function han(seed){
 let s=newHanGame('han',{seed});const openingRegions=s.regions.map(region=>region.id),openingFactions=Object.keys(s.factions),openingPersons=Object.keys(s.persons).length;
 seriousFindingFree(s,'han');let maxFactions=openingFactions.length,peakTickMs=0,totalTickMs=0;
 for(let month=1;month<=120;month++){
  const before=date(s),start=performance.now();tickHan(s);const elapsed=performance.now()-start;peakTickMs=Math.max(peakTickMs,elapsed);totalTickMs+=elapsed;
  assert.equal(date(s),before+1,`Han month ${month} did not advance`);
  stableIds(openingRegions,s.regions.map(region=>region.id),'Han region IDs');
  maxFactions=Math.max(maxFactions,Object.keys(s.factions).length);
  if(s.throne.orthodox){assert.equal(isLiuClan(s,s.throne.orthodox),true,'non-Liu orthodox emperor');assert.equal(eligibility(s,s.throne.orthodox).ok,true,'ineligible orthodox emperor')}
  seriousFindingFree(s,'han');
  if(month===60){s=loadHanSave(structuredClone(s));seriousFindingFree(s,'han')}
 }
 s=loadHanSave(structuredClone(s));seriousFindingFree(s,'han');
 const orthodox=s.throne?.orthodox;if(orthodox)assert.equal(eligibility(s,orthodox).ok,true,'the orthodox Han throne has an ineligible occupant');
 return {seed,months:120,regions:openingRegions.length,openingFactions:openingFactions.length,maxFactions,
  openingPersons,finalPersons:Object.keys(s.persons).length,orthodox:orthodox||null,
  averageTickMs:+(totalTickMs/120).toFixed(1),peakTickMs:+peakTickMs.toFixed(1)};
}

const modes=['travel','beginner','standard','hard','expert'];
// Keep the original openings and pair consecutive hard and expert seeds. A new
// frontier war, a successful vote and a delivered shipment need not all
// originate from the same political situation.
const cohort=Array.from({length:12},(_,i)=>i+1);
const report={roman:[...modes.map(mode=>roman(mode,137)),roman('expert',271),
 ...['expert','hard'].flatMap(mode=>cohort.map(seed=>roman(mode,seed)))],han:[han(137),han(271)]};
for(const mode of ['hard','expert']){
 assert.ok(report.roman.some(row=>row.mode===mode&&row.effectiveSubjects.some(a=>a.monthsActive>1)),mode+' never sustained a new dependency');
}
for(let i=1;i<modes.length;i++)assert.ok(report.roman[i].generatedPolities>report.roman[i-1].generatedPolities,`${modes[i]} generated no more small powers than ${modes[i-1]}`);
assert.ok(report.roman.some(row=>row.activityPeaks.heldAiGatherings>0),'no AI court attended a foreign gathering in the long campaigns');
assert.ok(report.roman.some(row=>row.activityPeaks.organizationInvitations>0),'no AI court attempted an organization invitation in the long campaigns');
for(const [field,description] of [['activeSubjects','subject treaty'],['activeAccess','military-access treaty'],['stockedFootholds','stocked frontier foothold'],['discoveredCommunities','new community discovery']])assert.ok(report.roman.some(row=>row.activityGains[field]>0),`no AI court gained a ${description} beyond opening state`);
assert.ok(report.roman.some(row=>row.ownerChanges>0),'no territorial control changed in the long campaigns');
assert.ok(report.roman.some(row=>row.strategicActions.includes('frontier_war')),'no autonomous strategic frontier action occurred in the long campaigns');
const organicLeague=report.roman.find(row=>row.mode==='expert'&&row.seed===1);
assert.ok(organicLeague.activityPeaks.activeOrganizations>0,'no AI organization became active in the organic-formation campaign');
assert.ok(organicLeague.commercialLeagueEvidence.active>0,'the AI commercial league did not survive its saved long campaign');
assert.ok(organicLeague.commercialLeagueEvidence.deliveredCargo>0,'the AI commercial league delivered no cargo');
// The original seed 4 still needs a living trading organization. A vote in
// one league and a delivery in another cannot satisfy the council test.
const tradingCourt=report.roman.find(row=>row.mode==='expert'&&row.seed===4);
assert.ok(tradingCourt.commercialLeagueEvidence.survivingCouncils.some(c=>c.deliveredCargo>0),'seed 4 lost its trading league');
for(const mode of ['hard','expert']){
 assert.ok(report.roman.some(row=>row.mode===mode&&row.commercialLeagueEvidence.survivingCouncils.some(c=>c.deliveredCargo>0&&c.passedMotions>0)),
  mode+' has no surviving AI commercial league with both delivered cargo and a passed motion');
}
assert.ok(report.roman.some(row=>row.localLeagueEvidence.formed>0),'no local court formed a league in the long campaigns');
assert.ok(report.roman.some(row=>row.localLeagueEvidence.duesCollected>0),'no local league collected real quarterly dues');
// Whether an active member is besieged depends on unrelated AI campaigns.
// The dedicated local-league test asserts the finite siege transfer when it occurs.
assert.ok(report.roman.some(row=>row.localLeagueEvidence.passedMotions>0),'no local league amended its charter in the long campaigns');
assert.ok(report.roman.some(row=>row.localLeagueEvidence.renewedTerms>0),'no local league renewed its term in the long campaigns');
assert.ok(report.roman.some(row=>row.activityPeaks.autonomousCourtReports>0),'no independent local court explored a neighboring theater');
console.log(JSON.stringify(report,null,2));
