import test from 'node:test';
import assert from 'node:assert/strict';
import {diplomaticFunds} from '../diplomatic-budget.js';
import {advanceRestitutions,proposeRestitutionsAI,visibleRestitution} from '../three-court-settlement.js';
import {newGame,tick,upgradeSave,diplomacy} from '../engine.js';
import {configureStartingDifficulty} from '../difficulty.js';
import {initializeCursus} from '../cursus-honorum.js';
import {advancePersonalDiplomacy,previewPersonTravel} from '../personal-diplomacy.js';
import {advanceAiSocialGatherings} from '../ai-social-gatherings.js';
import {personalMemoryAdjustment} from '../political-memory.js';
import {visibleSocialLinks} from '../map-lab/social-network.js';
import {createFictionalPerson} from '../dynasties.js';
import {earnedEpithets} from '../legend.js';
import {personalGrievance} from '../social-obligations.js';
import {initializeOffices} from '../office-system.js';
import {sendAgreementProposal} from '../agreement-negotiations.js?v=world-main-merge-1';
import {agreementEndorsers,endorsementCredit} from '../agreement-endorsement.js';
import {organizationContactBias} from '../organization-social-influence.js';
import {advanceCommercialLeagueOffers} from '../commercial-leagues.js?v=city-league-2';
import {advanceCulturalLeagueOffers} from '../cultural-leagues.js';

const date=s=>s.year*12+s.month;
const next=s=>{if(++s.month>12){s.month=1;s.year++}advancePersonalDiplomacy(s);advanceAiSocialGatherings(s)};
function fixture(){
 const s=newGame('caesar'),c=initializeCursus(s),hostId=c.foreignPosts.parthia.administration;
 s.wars=[];s.year=-48;s.month=8;s.factions.egypt.treasury=100;
 s.knowledge=Object.fromEntries(Object.keys(s.knowledge).map(actor=>[actor,{}]));
 c.contacts.push({actor:'egypt',target:'parthia',id:hostId,status:'open',trust:35,relationship:{trust:35,respect:40},nameSnapshot:[...s.world.dynasties.catalog[hostId].name]});
 return {s,hostId};
}
function acceptedInvitation(){
 const s=newGame('caesar');s.wars=[];s.year=-48;s.month=8;s.factions.senate.treasury=300;
 const numidia=s.knowledge.senate.numidia;
 s.knowledge=Object.fromEntries(Object.keys(s.knowledge).map(actor=>[actor,actor==='senate'?{numidia}:{}]));
 advanceAiSocialGatherings(s);
 const event=s.world.aiSocialGatherings[0];
 next(s);next(s);assert.equal(event.status,'scheduled');
 return {s,event};
}

test('two AI courts plan a paid lawful journey, hold a dated gathering and remember it without informing the player',()=>{
 let {s,hostId}=fixture();
 const route=previewPersonTravel(s,'cleopatra','parthia',{actor:'egypt',purpose:'diplomatic'});
 assert.equal(route.ok,true);
 const treasury=s.factions.egypt.treasury,playerTreasury=s.factions.caesar.treasury,hostTreasury=s.factions.parthia.treasury,hostFood=s.factions.parthia.food;
 advanceAiSocialGatherings(s);
 const event=s.world.aiSocialGatherings.find(e=>e.actor==='egypt'&&e.target==='parthia');
 assert.ok(event);assert.equal(event.hostId,hostId);assert.equal(event.guestId,'cleopatra');
 assert.deepEqual(event.hostName,s.world.dynasties.catalog[hostId].name);
 assert.match(event.guestName[0],/Cleopatra/);assert.match(event.guestName[1],/克娄巴特拉/);
 assert.equal(event.venue,'parthia');assert.equal(event.date,date(s)+route.months+2);
 assert.equal(event.mapMarker,'parthia');assert.match(event.reason[0],/foreign envoy/);
 assert.deepEqual(event.activities,['personal_audience','court_introductions']);
 assert.deepEqual(event.courtGuests.map(row=>row.id),['orodes','pacorus']);
 assert.equal(s.factions.egypt.treasury,treasury-route.cost);assert.equal(s.factions.caesar.treasury,playerTreasury);
 assert.ok(s.world.characters.cleopatra.travel);
 s=upgradeSave(structuredClone(s));
 while(date(s)<event.date)next(s);
 const resolved=s.world.aiSocialGatherings.find(e=>e.id===event.id),bond=s.world.personalRelations[[hostId,'cleopatra'].sort().join(':')];
 assert.equal(resolved.status,'held');assert.equal(bond.meetings,1);assert.equal(bond.trust,2);
 assert.deepEqual(resolved.attendedCourtGuests,['orodes','pacorus']);
 assert.deepEqual(resolved.completedActivities,['personal_audience','court_introductions']);
 assert.deepEqual(resolved.outcome,{relationDelta:1,personalMeetings:3});
 assert.equal(s.world.personalRelations['cleopatra:orodes'].meetings,1);
 assert.equal(s.world.personalRelations['cleopatra:pacorus'].meetings,1);
 assert.equal(s.factions.parthia.treasury,hostTreasury-2);assert.equal(s.factions.parthia.food,hostFood-1);
 assert.equal(s.relations['egypt:parthia'],1);
 assert.ok(personalMemoryAdjustment(s,hostId,'egypt')>0);
 assert.equal(s.world.cursus.contacts.find(c=>c.actor==='egypt'&&c.id===hostId).relationship.diplomaticSympathy,4);
 assert.equal(s.world.legend.evidence.some(row=>row.kind==='kept_commitment'&&row.characterId==='cleopatra'),false,'a direct visit made no accepted promise');
 assert.ok(!visibleSocialLinks(s).some(link=>link.from===hostId||link.to===hostId),'the player has no report of this private AI meeting');
 assert.equal(upgradeSave(structuredClone(s)).world.aiSocialGatherings.find(e=>e.id===event.id).status,'held');
});

test('only court guests physically present gain an encounter and memory',()=>{
 const {s}=fixture();advanceAiSocialGatherings(s);
 const event=s.world.aiSocialGatherings.find(row=>row.actor==='egypt'&&row.target==='parthia');
 s.world.characters.pacorus.location='syria';
 while(date(s)<event.date)next(s);
 assert.equal(event.status,'held');assert.deepEqual(event.attendedCourtGuests,['orodes']);
 assert.deepEqual(event.outcome,{relationDelta:1,personalMeetings:2});
 assert.equal(s.world.personalRelations['cleopatra:orodes'].meetings,1);
 assert.equal(s.world.personalRelations['cleopatra:pacorus'],undefined);
 assert.ok(s.world.politicalMemories.some(memory=>memory.person==='orodes'&&memory.kind==='shared_gathering'));
 assert.ok(!s.world.politicalMemories.some(memory=>memory.person==='pacorus'&&memory.kind==='shared_gathering'));
});

test('AI festival invitations retain the named council leader without exposing the visit to a third court',()=>{
 for(const attended of [true,false]){
  const {s}=fixture();s.year=-36;
  const o=s.world.religiousInstitutions.find(row=>row.id==='syrian_association');
  o.region='parthia';const leader=s.world.characters[o.leader];leader.location=o.region;leader.faction='parthia';
  advanceAiSocialGatherings(s);
  const event=s.world.aiSocialGatherings.find(row=>row.actor==='egypt'&&row.target==='parthia');
  assert.equal(event.kind,'religious_festival');assert.equal(event.courtGuests[0].id,leader.id);
  const forged=structuredClone(s);forged.world.aiSocialGatherings.find(row=>row.id===event.id).festival.officiantId=event.hostId;
  assert.throws(()=>upgradeSave(forged),/Invalid AI gathering ledger/);
  if(!attended)leader.location='syria';
  const before=o.wealth;
  while(date(s)<event.date)next(s);
  assert.equal(event.status,'held');
  assert.equal(event.completedActivities.includes('festival_rites'),attended);
  assert.equal(o.wealth,before-(attended?2:0));assert.equal(event.outcome.respectDelta,attended?1:undefined);
  assert.ok(!s.mail.messages.some(m=>m.context?.festival?.institutionId===o.id));
  assert.deepEqual(upgradeSave(structuredClone(s)).world.aiSocialGatherings.find(row=>row.id===event.id),event);
 }
});

test('a merchant audience needs a named local trader and rewards only a real discussion',()=>{
 for(const merchantStays of [true,false]){
  const {s,hostId}=fixture();s.year=-45;
  const trader=createFictionalPerson(s,{name:['Nefru the Trader','商人涅弗鲁'],faction:'parthia',birthYear:-80,location:'parthia',origin:'market_merchant'});
  s.world.characters[trader].profession='merchant';(s.markets.merchants.parthia||=[]).push(trader);
  advanceAiSocialGatherings(s);
  const event=s.world.aiSocialGatherings.find(row=>row.actor==='egypt'&&row.target==='parthia');
  assert.equal(event.kind,'merchant_audience');assert.equal(event.courtGuests[0].id,trader);
  assert.deepEqual(event.activities,['personal_audience','trade_discussion']);
  if(!merchantStays)s.world.characters[trader].location='syria';
  while(date(s)<event.date)next(s);
  assert.equal(event.status,'held');
  assert.equal(event.completedActivities.includes('trade_discussion'),merchantStays);
  assert.equal(event.outcome.professionalDelta,merchantStays?2:undefined);
  const bond=s.world.personalRelations[[hostId,'cleopatra'].sort().join(':')];
  assert.equal(bond.professional,merchantStays?2:undefined);
  assert.equal(upgradeSave(structuredClone(s)).world.aiSocialGatherings.find(row=>row.id===event.id).status,'held');
 }
});

test('AI family introductions require a named spouse at the venue and produce no benefit after departure',()=>{
 for(const spouseStays of [true,false]){
  const {s,hostId}=fixture();s.year=-33;
  const spouseId=createFictionalPerson(s,{name:['Host spouse','主人配偶'],faction:'parthia',birthYear:-82,location:'parthia'});
  s.world.characters[hostId].spouse=spouseId;s.world.characters[spouseId].spouse=hostId;
  advanceAiSocialGatherings(s);
  const event=s.world.aiSocialGatherings.find(row=>row.actor==='egypt'&&row.target==='parthia');
  assert.equal(event.kind,'family_introduction');assert.equal(event.courtGuests[0].id,spouseId);
  assert.deepEqual(event.activities,['personal_audience','family_introductions']);
  if(!spouseStays)s.world.characters[spouseId].location='syria';
  while(date(s)<event.date)next(s);
  assert.equal(event.status,'held');
  assert.deepEqual(event.introducedFamilyGuests,spouseStays?[spouseId]:[]);
  assert.equal(event.completedActivities.includes('family_introductions'),spouseStays);
  assert.equal(event.outcome.familyObligationDelta,spouseStays?2:undefined);
  assert.equal(s.world.cursus.contacts.find(row=>row.actor==='egypt'&&row.id===hostId).relationship.obligation,spouseStays?2:undefined);
  assert.equal(s.world.cursus.contacts.find(row=>row.actor==='egypt'&&row.id===hostId).relationship.familyObligation,spouseStays?2:undefined);
  assert.equal(upgradeSave(structuredClone(s)).world.cursus.contacts.find(row=>row.actor==='egypt'&&row.id===hostId).relationship.familyObligation,spouseStays?2:undefined);
  assert.deepEqual(upgradeSave(structuredClone(s)).world.aiSocialGatherings.find(row=>row.id===event.id).introducedFamilyGuests,event.introducedFamilyGuests);
 }
 const {s,hostId}=fixture();s.year=-33;
 createFictionalPerson(s,{name:['Young host child','主人幼子'],faction:'parthia',birthYear:-43,location:'parthia',parents:[hostId]});
 advanceAiSocialGatherings(s);
 assert.equal(s.world.aiSocialGatherings.find(row=>row.actor==='egypt'&&row.target==='parthia').kind,'noble_gathering','a minor relative cannot host a formal family introduction');
});

test('a military ceremony loses its special outcome when the host army departs',()=>{
 const {s,hostId}=fixture();s.year=-42;
 const army=s.armies.find(row=>row.owner==='parthia');assert.ok(army);army.region='parthia';army.men=1000;
 advanceAiSocialGatherings(s);
 const event=s.world.aiSocialGatherings.find(row=>row.actor==='egypt'&&row.target==='parthia');
 assert.equal(event.kind,'military_ceremony');assert.deepEqual(event.activities,['personal_audience','military_introductions']);
 army.region='syria';
 while(date(s)<event.date)next(s);
 assert.equal(event.status,'held');assert.deepEqual(event.completedActivities,['personal_audience']);
 assert.equal(event.outcome.respectDelta,undefined);
 assert.equal(s.world.personalRelations[[hostId,'cleopatra'].sort().join(':')].respect,undefined);
});

test('a posted administrator outside the regular guest list survives the Syria invitation and reload',()=>{
 let s=configureStartingDifficulty(newGame('egypt',{eurasia:true,seed:1}),'expert',false,{localSeed:1});
 s.wars=[['senate','han']];
 // Replay the original unstaffed orders. With new missions the visitor
 // instead seeks Pompey in Anatolia and Illyricum before month 93.
 // The serving local governor is not part of the regular court roster.
 const meeting=state=>state.world.aiSocialGatherings.find(e=>e.actor==='yuezhi'&&e.target==='senate'&&
  e.venue==='syria'&&e.kind==='official_appointment');
 for(let month=1;month<=120;month++){
  tick(s);
  if(month===3){
   const columns=s.armies.filter(a=>a.expedition?.advance);
   assert.deepEqual(columns.map(a=>a.owner).sort(),['han','senate']);
   for(const a of columns)delete a.expedition.advance.staffed;
  }
  if(month%12===0||month===93)s=upgradeSave(JSON.parse(JSON.stringify(s)));
  if(month===93){
   const event=meeting(s);
   assert.ok(event,'Expected the Yuezhi appointment invitation in Syria');
   assert.equal(event.status,'scheduled');
   assert.equal(event.appointeeId,s.world.localGovernors.syria.person);
   assert.equal(s.world.characters[event.appointeeId].institutionalOnly,true);
   assert.equal(event.courtGuests[0].id,event.appointeeId);
   assert.equal(new Set(event.courtGuests.map(row=>row.id)).size,2);
   const broken=structuredClone(s);
   meeting(broken).courtGuests.shift();
   assert.throws(()=>upgradeSave(broken),/Invalid AI gathering ledger/);
  }
 }
 const event=meeting(s);
 assert.equal(event.status,'held');
 assert.equal(event.completedActivities?.includes('office_introductions')===true,
  event.outcome?.professionalDelta===2);
});

test('an AI appointment meeting names the actual local administrator and rewards only a current attended post',()=>{
 for(const change of ['present','absent','dismissed']){
  const s=newGame('caesar');s.wars=[];s.year=-39;s.month=8;s.factions.egypt.treasury=300;
  initializeOffices(s);s.world.localGovernors.roma={faction:'senate',person:'cicero'};
  const cursus=initializeCursus(s);
  cursus.contacts.push({actor:'egypt',target:'senate',id:'pompey',status:'open',trust:35,relationship:{trust:35},nameSnapshot:['Pompey','庞培']});
  s.knowledge.egypt={senate:s.knowledge.egypt.senate};
  advanceAiSocialGatherings(s);
  const event=s.world.aiSocialGatherings.find(row=>row.actor==='egypt'&&row.target==='senate');
  assert.equal(event.venue,'roma');assert.equal(event.kind,'official_appointment');
  assert.equal(event.appointeeId,'cicero');assert.equal(event.courtGuests[0].id,'cicero');
  assert.deepEqual(event.activities,['personal_audience','office_introductions']);
  assert.equal(upgradeSave(structuredClone(s)).world.aiSocialGatherings.find(row=>row.id===event.id).appointeeId,'cicero');
  if(change==='present'){
   const forged=structuredClone(s);forged.world.aiSocialGatherings.find(row=>row.id===event.id).appointeeId='missing';
   assert.throws(()=>upgradeSave(forged),/Invalid AI gathering ledger/);
  }
  if(change==='absent')s.world.characters.cicero.location='syria';
  if(change==='dismissed')delete s.world.localGovernors.roma;
  while(date(s)<event.date)next(s);
  assert.equal(event.status,'held');
  assert.equal(event.completedActivities.includes('office_introductions'),change==='present');
  assert.equal(event.outcome.professionalDelta,change==='present'?2:undefined);
  assert.equal(s.world.personalRelations['cleopatra:pompey'].professional,change==='present'?2:undefined);
  assert.equal(s.world.personalRelations['cicero:cleopatra']?.meetings,change==='absent'?undefined:1);
  assert.equal(s.world.personalRelations['cicero:cleopatra']?.professional,change==='present'?2:undefined);
 }
 const fallback=newGame('caesar');fallback.wars=[];fallback.year=-39;fallback.month=8;fallback.factions.egypt.treasury=300;
 initializeCursus(fallback).contacts.push({actor:'egypt',target:'senate',id:'pompey',status:'open',trust:35,relationship:{trust:35},nameSnapshot:['Pompey','庞培']});
 fallback.knowledge.egypt={senate:fallback.knowledge.egypt.senate};advanceAiSocialGatherings(fallback);
 assert.equal(fallback.world.aiSocialGatherings.find(row=>row.actor==='egypt'&&row.target==='senate').kind,'civic_ceremony');
});

test('AI wedding and funeral occasions require dated named family events and actual attendance',()=>{
 for(const [kind,change,posted] of [['wedding',false],['wedding',true],['wedding',false,true],['funeral',false],['funeral',true]]){
  const {s,hostId}=fixture();let coupleIds=[],honoreeId=null;
  if(kind==='wedding'){
   const first=createFictionalPerson(s,{name:['Dama of Parthia','帕提亚的达玛'],faction:'parthia',birthYear:-80,location:'parthia',sex:'male'});
   const second=createFictionalPerson(s,{name:['Nysa of Parthia','帕提亚的妮萨'],faction:'parthia',birthYear:-79,location:'parthia',sex:'female'});
   if(posted)for(const id of [first,second])s.world.characters[id].institutionalOnly=true;
   s.world.characters[first].spouse=second;s.world.characters[second].spouse=first;coupleIds=[first,second];
   s.world.dynasties.marriages.push({a:first,b:second,reportedNames:[[...s.world.dynasties.catalog[first].name],[...s.world.dynasties.catalog[second].name]],year:s.year,month:s.month,simulated:true});
  }else{
   honoreeId=createFictionalPerson(s,{name:['Lost Parthian spouse','已故帕提亚配偶'],faction:'parthia',birthYear:-81,location:'parthia',sex:'female'});
   s.world.characters[hostId].spouse=honoreeId;s.world.characters[honoreeId].spouse=hostId;
   Object.assign(s.world.characters[honoreeId],{alive:false,health:'deceased',deathYear:s.year,deathMonth:s.month});
  }
  advanceAiSocialGatherings(s);
  const event=s.world.aiSocialGatherings.find(row=>row.actor==='egypt'&&row.target==='parthia');
  assert.equal(event.kind,kind);
  if(kind==='wedding'){assert.deepEqual(event.coupleIds,coupleIds);assert.deepEqual(event.courtGuests.map(row=>row.id),coupleIds)}
  else{assert.equal(event.honoreeId,honoreeId);assert.deepEqual(event.honoreeName,s.world.dynasties.catalog[honoreeId].name)}
  assert.equal(upgradeSave(structuredClone(s)).world.aiSocialGatherings.find(row=>row.id===event.id).kind,kind);
  if(change&&kind==='wedding')s.world.characters[coupleIds[1]].location='syria';
  if(change&&kind==='funeral'){s.world.characters[hostId].spouse=null;s.world.characters[honoreeId].spouse=null}
  while(date(s)<event.date)next(s);
  assert.equal(event.status,'held');
  assert.equal(event.completedActivities.includes(kind==='wedding'?'wedding_greetings':'memorial_observance'),!change);
  assert.equal(event.outcome.respectDelta,change?undefined:1);
  assert.equal(s.world.personalRelations[[hostId,'cleopatra'].sort().join(':')].respect,change?undefined:1);
 }
});

test('an AI provincial visit requires its named host to retain the theater appointment',()=>{
 for(const change of ['held','dismissed']){
  const s=newGame('caesar');s.wars=[];s.year=-39;s.month=8;s.factions.egypt.treasury=300;
  initializeOffices(s);s.world.localGovernors.roma={faction:'senate',person:'cicero'};
  initializeCursus(s).contacts.push({actor:'egypt',target:'senate',id:'cicero',status:'open',trust:35,relationship:{trust:35},nameSnapshot:['Marcus Tullius Cicero','马库斯·图利乌斯·西塞罗']});
  s.knowledge.egypt={senate:s.knowledge.egypt.senate};advanceAiSocialGatherings(s);
  const event=s.world.aiSocialGatherings.find(row=>row.actor==='egypt'&&row.target==='senate');
  assert.equal(event.hostId,'cicero');assert.equal(event.venue,'roma');assert.equal(event.mapMarker,'roma');
  assert.equal(event.kind,'provincial_visit');assert.deepEqual(event.activities,['personal_audience','provincial_inspection']);
  assert.equal(upgradeSave(structuredClone(s)).world.aiSocialGatherings.find(row=>row.id===event.id).kind,'provincial_visit');
  if(change==='dismissed')delete s.world.localGovernors.roma;
  while(date(s)<event.date)next(s);
  assert.equal(event.status,'held');assert.equal(event.completedActivities.includes('provincial_inspection'),change==='held');
  assert.equal(event.outcome.professionalDelta,change==='held'?2:undefined);
  assert.equal(s.world.personalRelations['cicero:cleopatra'].professional,change==='held'?2:undefined);
 }
});

test('special court occasions fall back when the necessary local people or army are absent',()=>{
 for(const year of [-45,-42]){
  const {s}=fixture();s.year=year;
  for(const army of s.armies.filter(row=>row.owner==='parthia'))army.region='syria';
  advanceAiSocialGatherings(s);
  const event=s.world.aiSocialGatherings.find(row=>row.actor==='egypt'&&row.target==='parthia');
  assert.equal(event.kind,'diplomatic_reception');
  assert.deepEqual(event.activities,['personal_audience','court_introductions']);
 }
 const {s}=fixture();s.year=-27;advanceAiSocialGatherings(s);
 const scholarly=s.world.aiSocialGatherings.find(row=>row.actor==='egypt'&&row.target==='parthia');
 assert.equal(scholarly.kind,'scholarly_exchange');
 while(date(s)<scholarly.date)next(s);
 assert.equal(scholarly.status,'held');
 for(const id of [scholarly.hostId,scholarly.guestId]){
  const evidence=s.world.legend.evidence.find(row=>row.characterId===id&&row.kind==='scholarship'&&row.reference.includes(scholarly.id));
  assert.deepEqual(evidence?.knownBy,['egypt','parthia']);
 }
 assert.deepEqual(earnedEpithets(s,scholarly.guestId,'caesar'),[]);
});

test('a moved host or revoked access makes an AI gathering miss without a free relation gain',()=>{
 for(const cause of ['host_moved','war']){
  const {s,hostId}=fixture();advanceAiSocialGatherings(s);
  const event=s.world.aiSocialGatherings.find(e=>e.actor==='egypt'&&e.target==='parthia');assert.ok(event);
  if(cause==='host_moved')s.world.characters[hostId].location='syria';
  else s.wars.push(['egypt','parthia']);
  while(date(s)<event.date)next(s);
  assert.equal(event.status,'missed',cause);
  assert.equal(s.world.personalRelations[[hostId,event.guestId].sort().join(':')]?.meetings,undefined,cause);
  assert.equal(s.relations['egypt:parthia']||0,0,cause);
 }
});

test('AI cannot fund a foreign gathering from the player treasury',()=>{
 const {s}=fixture();s.factions.egypt.treasury=2;
 advanceAiSocialGatherings(s);
 assert.equal(s.world.aiSocialGatherings.length,0);
 assert.equal(s.factions.caesar.treasury,90);
});

test('the ordinary campaign month schedules AI social diplomacy',()=>{
 const {s}=fixture();s.month=7;
 tick(s);
 assert.equal(s.month,8);
 const event=s.world.aiSocialGatherings.find(event=>event.actor==='egypt'&&event.target==='parthia');
 assert.equal(event?.status,'scheduled');
 while(date(s)<event.date)tick(s);
 assert.equal(event.status,'held');
 assert.equal(s.world.characters.cleopatra.location,'parthia');
});

function endVisit({miss=false}={}){
 const {s,hostId}=fixture();
 advanceAiSocialGatherings(s);
 const event=s.world.aiSocialGatherings.find(row=>row.actor==='egypt');
 if(miss)s.world.characters[hostId].location='syria';
 while(date(s)<event.date)next(s);
 assert.equal(event.status,miss?'missed':'held');
 assert.deepEqual(event.returnTrip,{status:'waiting',cost:0});
 return {s,event,person:s.world.characters[event.guestId]};
}

test('guests return on paid diplomatic legs after either an audience or an absent host, including across reload',()=>{
 for(const miss of [false,true]){
  const {s,event,person}=endVisit({miss});
  const funds=s.factions.egypt.treasury,host=s.factions.parthia.treasury,player=s.factions.caesar.treasury;
  advanceAiSocialGatherings(s);
  assert.equal(person.travel,undefined);
  next(s);
  assert.equal(person.location,'parthia');
  assert.equal(person.travel.purpose,'diplomatic');
  assert.deepEqual(event.returnTrip,{status:'traveling',cost:3,destination:'egypt'});
  assert.equal(s.factions.egypt.treasury,funds-3);
  const copy=upgradeSave(JSON.parse(JSON.stringify(s)));
  next(copy);next(copy);
  assert.equal(copy.world.characters.cleopatra.location,'syria');
  next(copy);next(copy);next(copy);
  assert.equal(copy.world.characters.cleopatra.location,'egypt');
  assert.equal(copy.world.characters.cleopatra.travel,undefined);
  const record=copy.world.aiSocialGatherings.find(row=>row.id===event.id);
  assert.equal(record.returnTrip.status,'home');
  assert.equal(record.status,event.status);
  assert.equal(copy.factions.egypt.treasury,funds-3);
  assert.equal(copy.factions.caesar.treasury,player);
  assert.equal(copy.factions.parthia.treasury,host);
  assert.deepEqual(copy.world.personalRelations,s.world.personalRelations);
  assert.ok(!visibleSocialLinks(copy).some(link=>link.from===event.hostId||link.to===event.hostId));
 }
});

test('a guest waits for funds, stops at a newly closed frontier and pays for a fresh journey on reopening',()=>{
 const {s,event,person}=endVisit();
 s.factions.egypt.treasury=2;
 next(s);assert.equal(person.travel,undefined);
 assert.equal(event.returnTrip.cost,0);
 s.factions.egypt.treasury=6;
 next(s);assert.equal(s.factions.egypt.treasury,3);
 s.borderPolicies||={};
 for(const owner of Object.keys(s.factions))if(owner!=='egypt')s.borderPolicies[owner]={diplomatic:'closed'};
 next(s);next(s);
 assert.equal(person.location,'parthia');
 assert.equal(person.travel,undefined);
 assert.equal(event.returnTrip.status,'waiting');
 next(s);
 assert.equal(s.factions.egypt.treasury,3);
 s.borderPolicies={};
 next(s);
 assert.equal(event.returnTrip.cost,6);
 assert.equal(s.factions.egypt.treasury,0);
 for(let i=0;i<4;i++)next(s);
 assert.equal(event.returnTrip.status,'home');
 assert.equal(person.location,'egypt');
});

test('loss of the destination reroutes a visitor to remaining friendly land',()=>{
 const {s,event,person}=endVisit();
 s.regions.find(r=>r.id==='egypt').owner='senate';
 next(s);
 assert.equal(person.travel.destination,'egyptUpper');
 for(let i=0;i<12&&person.travel;i++)next(s);
 assert.equal(event.returnTrip.status,'home');
 assert.equal(person.location,'egyptUpper');
});

test('old records cannot recall visitors and a new assignment or change of allegiance cancels the order',()=>{
 for(const cause of ['legacy','office','faction','missing','death']){
  const {s,event,person}=endVisit();
  if(cause==='legacy')delete event.returnTrip;
  if(cause==='office'){initializeOffices(s);s.world.localGovernors.egypt={faction:'egypt',person:person.id}}
  if(cause==='faction')person.faction='parthia';
  if(cause==='missing')person.missing=true;
  if(cause==='death')person.alive=false;
  const copy=cause==='legacy'?upgradeSave(structuredClone(s)):s;
  next(copy);
  const trip=copy.world.aiSocialGatherings.find(row=>row.id===event.id).returnTrip;
  assert.equal(trip?.status,cause==='legacy'?undefined:'released',cause);
  assert.equal(copy.world.characters[person.id].travel,undefined);
 }
});

test('save loading rejects invented return destinations, costs and orders on pending invitations',()=>{
 const {s,event}=endVisit();
 next(s);
 for(const change of [
  e=>e.status='inviting',e=>e.returnTrip.cost=-1,e=>e.returnTrip.destination='missing',
  e=>e.returnTrip.status='teleport',e=>delete e.resolved,e=>e.returnTrip.cost=0
 ]){
  const copy=structuredClone(s);
  change(copy.world.aiSocialGatherings.find(row=>row.id===event.id));
  assert.throws(()=>upgradeSave(copy),/Invalid AI gathering ledger/);
 }
});

test('120 autonomous campaign months hold AI visits without opening a political panel',()=>{
 const s=newGame('caesar');
 assert.equal(s.world.cursus,undefined);
 for(let month=0;month<120;month++)tick(s,{autoplayPlayer:true});
 assert.equal(s.world.cursus,undefined,'AI social outreach must not start unrelated political systems');
 const visits=s.world.aiSocialGatherings.filter(event=>event.status==='held');
 assert.ok(visits.length>=1,'dated AI invitations should lead to at least one paid and attended visit');
 assert.ok(visits.every(event=>event.actor!==s.player&&event.target!==s.player&&event.travelCost>0&&event.resolved&&event.hostId&&event.guestId));
 assert.equal(upgradeSave(structuredClone(s)).world.aiSocialGatherings.filter(event=>event.status==='held').length,visits.length);
});

test('a paid first visit varies by world seed and keeps its occasion across courier and calendar reloads',()=>{
 const kinds=new Set();
 for(let seed=1;seed<=16;seed++){
  const s=configureStartingDifficulty(newGame('caesar'),'standard',false,{localSeed:seed});
  s.wars=[];s.month=8;s.year=-48;s.factions.senate.treasury=300;
  const numidia=s.knowledge.senate.numidia;
  s.knowledge=Object.fromEntries(Object.keys(s.knowledge).map(id=>[id,id==='senate'?{numidia}:{}]));
  advanceAiSocialGatherings(s);
  const letter=s.world.aiSocialGatherings.find(e=>e.actor==='senate'&&e.target==='numidia');
  assert.equal(letter.status,'inviting');
  const saved=upgradeSave(JSON.parse(JSON.stringify(s)));
  const outcome=state=>{
   const before=state.seed;
   next(state);next(state);
   assert.equal(state.seed,before);
   const e=state.world.aiSocialGatherings.find(e=>e.id===letter.id);
   assert.equal(e.status,'scheduled');
   assert.ok(e.travelCost>0);
   if(e.kind==='merchant_audience')assert.ok(e.courtGuests.some(g=>state.markets.merchants.numidia?.includes(g.id)));
   return [e.kind,e.date,e.reason,e.activities,e.courtGuests,e.travelCost];
  };
  const result=outcome(s);
  kinds.add(result[0]);
  assert.deepEqual(outcome(saved),result);
  const booked=upgradeSave(JSON.parse(JSON.stringify(saved)));
  assert.equal(booked.world.aiSocialGatherings.find(e=>e.id===letter.id).kind,result[0]);
 }
 assert.ok(kinds.size>=4,'different campaign seeds should not force one reception worldwide');
});

test('a reported foreign ruler receives a paid invitation before an AI visitor travels',()=>{
 const s=newGame('caesar');s.wars=[];s.year=-48;s.month=8;s.factions.senate.treasury=300;
 const numidia=s.knowledge.senate.numidia;
 s.knowledge=Object.fromEntries(Object.keys(s.knowledge).map(actor=>[actor,actor==='senate'?{numidia}:{}]));
 advanceAiSocialGatherings(s);
 const event=s.world.aiSocialGatherings[0],funds=s.factions.senate.treasury;
 assert.equal(event.hostId,'juba');assert.equal(event.status,'inviting');assert.equal(event.invitationCost,2);
 assert.equal(event.travelCost,0);assert.equal(s.world.characters[event.guestId].travel,undefined);
 assert.deepEqual(upgradeSave(structuredClone(s)).world.aiSocialGatherings[0],event);
 next(s);assert.equal(event.status,'inviting');assert.equal(s.factions.senate.treasury,funds);
 next(s);assert.equal(event.status,'scheduled');assert.ok(event.travelCost>0);
 assert.equal(s.factions.senate.treasury,funds-event.travelCost);
 assert.ok(s.world.characters[event.guestId].travel);
 while(date(s)<event.date)next(s);
 assert.equal(event.status,'held');
 const promise=s.world.legend.evidence.find(row=>row.characterId===event.guestId&&row.kind==='kept_commitment'&&row.reference.includes(event.id));
 assert.deepEqual(promise?.knownBy,['senate','numidia']);
 assert.ok(!promise.knownBy.includes(s.player));
 assert.deepEqual(earnedEpithets(s,event.guestId,s.player),[]);
 assert.ok(upgradeSave(structuredClone(s)).world.legend.evidence.some(row=>row.id===promise.id));
});

test('town peace a paid AI visit can back an offer without spending the return fare or deciding the vote',()=>{
 const {s,event}=acceptedInvitation();
 while(date(s)<event.date)next(s);
 assert.equal(event.status,'held');
 assert.equal(s.month%3,0);
 // Alternate control after the visit. No conference, witness or vote is supplied.
 const utica=state=>state.regions.find(r=>r.id==='africa').localEntities.find(t=>t.id==='utica');
 Object.assign(utica(s),{legalSovereign:'numidia',militaryOccupier:'senate',controller:'senate',
  administrativeStatus:'occupied',resistance:30});
 for(const a of s.armies)if(a.owner==='senate'&&a.region==='africa')a.region='sicilia';
 s.wars.push(['senate','numidia']);
 Object.assign(s.factions.senate,{food:100,stability:80});
 const last=state=>state.world.restitutionConferences?.[0];
 for(const [gold,cost] of [[12,0],[13,2],[14,3]]){
  const state=structuredClone(s);
  state.factions.senate.treasury=gold;
  assert.equal(diplomaticFunds(state,'senate'),gold-3);
  proposeRestitutionsAI(state);
  assert.equal(state.factions.senate.treasury,gold-cost);
  assert.equal(!!last(state),cost>0);
  assert.equal(last(state)?.endorsement?.id,cost===3?event.guestId:undefined);
  assert.ok(diplomaticFunds(state,'senate')>=8);
 }
 s.factions.senate.treasury=20;
 proposeRestitutionsAI(s);
 assert.equal(last(s).town,'utica');
 assert.equal(last(s).endorsement.id,event.guestId);
 assert.equal(s.factions.senate.treasury,17);
 const outcomes=new Set();
 // Vary the courier stream after dispatch. The meeting, war and terms stay fixed.
 for(let seed=1;seed<=12;seed++){
  let state=structuredClone(s);state.seed=seed;
  for(let i=1;i<=4;i++){
   if(++state.month>12){state.month=1;state.year++}
   advanceRestitutions(state,{settlePeace:(s,a,b)=>diplomacy(s,a,b,'peace',{acceptedTerms:true})});
   state=upgradeSave(JSON.parse(JSON.stringify(state)));
   assert.equal(visibleRestitution(last(state),'caesar'),false);
   assert.equal(state.regions.find(r=>r.id==='africa').owner,'senate');
   if(i<4)assert.equal(utica(state).controller,'senate');
  }
  const status=last(state).status,agreed=status==='concluded';
  outcomes.add(status);
  assert.equal(utica(state).controller,agreed?'numidia':'senate');
  assert.equal(state.wars.length,agreed?0:1);
  const memory=state.world.politicalMemories?.filter(m=>m.kind==='negotiated_peace'&&m.person===event.guestId)||[];
  assert.equal(memory.length,agreed?1:0);
 }
 assert.deepEqual(outcomes,new Set(['refused','concluded','no_reply']));
});

test('a Senate guest can countersign a proposal for Numidia without revealing the visit to Caesar',()=>{
 const {s,event}=acceptedInvitation();
 while(date(s)<event.date)next(s);
 assert.equal(event.status,'held');
 const candidates=agreementEndorsers(s,'senate','numidia','intelligence');
 assert.equal(candidates[0]?.id,event.guestId);
 assert.deepEqual(agreementEndorsers(s,'caesar','numidia','intelligence'),[]);
 const copy=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.equal(sendAgreementProposal(copy,'senate','numidia','intelligence').cost,3);
 const letter=copy.world.agreementLetters.at(-1);
 assert.equal(endorsementCredit(copy,letter),1);
 assert.equal(endorsementCredit(copy,{...letter,target:'egypt'}),0);
 // Three coins still belong to the return from Numidia to Africa.
 s.factions.senate.treasury=8;
 assert.equal(sendAgreementProposal(s,'senate','numidia','intelligence').reason,'treasury');
 assert.equal(s.factions.senate.treasury,8);
 s.factions.senate.treasury=11;
 assert.equal(sendAgreementProposal(s,'senate','numidia','intelligence').cost,2);
 assert.equal(s.world.agreementLetters.at(-1).endorsement,undefined);
});

test('only an attended audience gives the two courts a short, private and non-stacking introduction',()=>{
 const {s,event}=acceptedInvitation();
 const bias=state=>organizationContactBias(state,event.target,event.actor);
 assert.equal(bias(s),0);
 while(date(s)<event.date)next(s);
 assert.equal(event.status,'held');
 const copy=upgradeSave(structuredClone(s));
 assert.equal(bias(copy),2);
 assert.equal(organizationContactBias(copy,event.actor,event.target),2);
 assert.equal(organizationContactBias(copy,'egypt',event.actor),0);
 assert.equal(organizationContactBias(copy,'caesar',event.target),0);
 assert.equal(copy.world.cursus?.contacts?.length||0,0);
 for(const change of [
  x=>x.world.aiSocialGatherings[0].status='missed',
  x=>x.world.aiSocialGatherings[0].resolved.year++,
  x=>x.world.aiSocialGatherings[0].completedActivities=[],
  x=>x.world.personalRelations={},
  x=>x.world.characters[event.guestId].alive=false,
  x=>x.world.characters[event.hostId].faction='egypt',
  x=>x.year++
 ]){
  const stale=structuredClone(copy);change(stale);assert.equal(bias(stale),0);
 }
 copy.world.aiSocialGatherings.push(structuredClone(event));
 assert.equal(bias(copy),2);
 initializeCursus(copy).contacts.push({actor:event.target,target:event.actor,id:event.guestId,status:'open',relationship:{grievances:16}});
 assert.equal(bias(copy),-4);
});

test('founding replies can reflect a recent audience but still require funds, peace and a delivered offer',()=>{
 const {s,event}=acceptedInvitation();
 while(date(s)<event.date)next(s);
 assert.equal(event.status,'held');
 for(const [kind,advance,threshold] of [['commercial',advanceCommercialLeagueOffers,.64],['cultural',advanceCulturalLeagueOffers,.61]]){
  // Isolate the decision on delivery. Formation and eligibility are checked by the league suites.
  function reply(change=()=>{},draw=threshold){
   const copy=structuredClone(s);
   copy.relations['numidia:senate']=20;copy.factions.numidia.treasury=20;
   const offer={id:1,leader:'senate',members:['numidia','egypt'],phase:'outbound',status:'pending',remaining:1};
   copy.world[kind+'LeagueOffers']=[offer];
   change(copy);advance(copy,()=>draw);
   assert.equal(offer.phase,'return');assert.equal(offer.status,'pending');
   return (offer.sealed||offer).replies[0];
  }
  assert.equal(reply(),'accepted');
  assert.equal(reply(x=>x.world.aiSocialGatherings=[]),'refused');
  assert.equal(reply(x=>x.factions.numidia.treasury=2),'refused');
  assert.equal(reply(x=>x.wars.push(['senate','numidia'])),'refused');
  assert.equal(reply(x=>x.relations['numidia:senate']=-10),'refused');
  assert.equal(reply(undefined,.01),'no_reply');
  assert.equal(reply(x=>x.relations['numidia:senate']=100,kind==='commercial'?.88:.9),'refused');
 }
});

test('an accepted AI invitation abandoned by a healthy visitor leaves only the host with a broken-promise memory',()=>{
 const {s,event}=acceptedInvitation(),visitor=s.world.characters[event.guestId];
 const contact={actor:event.target,target:event.actor,id:event.guestId,status:'open',trust:30,relationship:{trust:30,grievances:0}};
 initializeCursus(s).contacts.push(contact);
 delete visitor.travel;visitor.location='africa';
 while(date(s)<event.date)next(s);
 assert.equal(event.status,'missed');assert.equal(event.noShow,'guest');
 assert.ok(personalMemoryAdjustment(s,event.hostId,event.actor)<0);
 assert.equal(contact.relationship.grievances,8);
 assert.equal(personalGrievance(s,event.hostId,event.guestId),8);
 assert.equal(personalGrievance(s,event.guestId,event.hostId),0);
 assert.equal(personalMemoryAdjustment(s,event.guestId,event.target),0);
 assert.equal(s.world.personalRelations[[event.hostId,event.guestId].sort().join(':')]?.meetings,undefined);
 assert.ok(!visibleSocialLinks(s).some(link=>link.from===event.hostId||link.to===event.hostId));
 const loaded=upgradeSave(structuredClone(s));
 assert.equal(loaded.world.aiSocialGatherings.find(row=>row.id===event.id).noShow,'guest');
 assert.equal(personalGrievance(loaded,event.hostId,event.guestId),8);
 assert.equal(personalGrievance(loaded,event.guestId,event.hostId),0);
 assert.ok(personalMemoryAdjustment(loaded,event.hostId,event.actor)<0);
});

test('a host can privately refuse a league offer after a broken promise without an open correspondence channel',()=>{
 const {s,event}=acceptedInvitation(),visitor=s.world.characters[event.guestId];
 delete visitor.travel;visitor.location='africa';
 while(date(s)<event.date)next(s);
 const copy=upgradeSave(JSON.parse(JSON.stringify(s)));
 const bias=state=>organizationContactBias(state,event.target,event.actor);
 assert.equal(bias(copy),-2);
 assert.equal(organizationContactBias(copy,event.actor,event.target),0);
 assert.equal(organizationContactBias(copy,'egypt',event.actor),0);
 assert.equal(organizationContactBias(copy,'caesar',event.actor),0);
 for(const change of [
  x=>x.year++,x=>x.world.characters[event.hostId].missing=true,
  x=>x.world.characters[event.guestId].faction='egypt',
  x=>delete x.world.aiSocialGatherings[0].noShow,
  x=>x.world.aiSocialGatherings[0].resolved.year++,
  x=>x.world.personalRelations={}
 ]){
  const stale=structuredClone(copy);change(stale);assert.equal(bias(stale),0);
 }
 for(const [kind,advance,threshold] of [['commercial',advanceCommercialLeagueOffers,.62],['cultural',advanceCulturalLeagueOffers,.59]]){
  function reply(remember,draw=threshold){
   const state=structuredClone(copy);
   state.relations['numidia:senate']=20;state.factions.numidia.treasury=20;
   if(!remember)state.world.aiSocialGatherings=[];
   const offer={id:1,leader:'senate',members:['numidia','egypt'],phase:'outbound',status:'pending',remaining:1};
   state.world[kind+'LeagueOffers']=[offer];
   advance(state,()=>draw);
   assert.equal(offer.phase,'return');assert.equal(offer.status,'pending');
   return (offer.sealed||offer).replies[0];
  }
  assert.equal(reply(false),'accepted');
  assert.equal(reply(true),'refused');
  assert.equal(reply(true,.4),'accepted');
 }
});

test('a host remembers a broken visit personally but national interests can still permit a later invitation',()=>{
 const {s,event}=acceptedInvitation(),visitor=s.world.characters[event.guestId];
 delete visitor.travel;visitor.location='africa';
 while(date(s)<event.date)next(s);
 assert.equal(personalGrievance(s,event.hostId,event.guestId),8);
 const retry=relation=>{
  const copy=upgradeSave(structuredClone(s));
  copy.relations['numidia:senate']=relation;
  const invitation={...event,id:`${event.id}:retry`,sentYear:copy.year,sentMonth:copy.month,replyAt:date(copy)+1,
   date:date(copy)+10,status:'inviting',travelCost:0,invitationCost:2};
  delete invitation.noShow;delete invitation.resolved;
  copy.world.aiSocialGatherings.push(invitation);
  next(copy);
  return {copy,invitation};
 };
 assert.equal(retry(0).invitation.status,'declined');
 const {copy,invitation}=retry(30);
 assert.equal(invitation.status,'scheduled');
 while(date(copy)<invitation.date)next(copy);
 assert.equal(invitation.status,'held');
 assert.equal(personalGrievance(copy,invitation.hostId,invitation.guestId),6);
 assert.equal(organizationContactBias(copy,event.target,event.actor),2);
 copy.world.aiSocialGatherings.reverse();
 assert.equal(organizationContactBias(copy,event.target,event.actor),2);
});

test('host absence, war, blocked passage, illness and unfinished travel cannot become an AI no-show grievance',()=>{
 for(const cause of ['host_moved','war','closed','ill','traveling']){
  const {s,event}=acceptedInvitation(),visitor=s.world.characters[event.guestId];
  if(cause==='traveling')visitor.travel.remaining+=12;
  else{delete visitor.travel;visitor.location='africa'}
  if(cause==='host_moved')s.world.characters[event.hostId].location='africa';
  if(cause==='war')s.wars.push([event.actor,event.target]);
  if(cause==='closed')s.borderPolicies[event.target].diplomatic='closed';
  if(cause==='ill')visitor.health='seriously_ill';
  while(date(s)<event.date)next(s);
  assert.equal(event.status,'missed',cause);assert.equal(event.noShow,undefined,cause);
  assert.equal(personalGrievance(s,event.hostId,event.guestId),0,cause);
  assert.equal(personalMemoryAdjustment(s,event.hostId,event.actor),0,cause);
 }
});

test('an AI visitor forced to stop and then recovered before the event is not a voluntary absentee',()=>{
 const {s,event}=acceptedInvitation(),visitor=s.world.characters[event.guestId];
 visitor.health='seriously_ill';
 advancePersonalDiplomacy(s);
 assert.equal(event.journeyInterrupted,true);
 visitor.health='healthy';
 const copy=upgradeSave(JSON.parse(JSON.stringify(s)));
 while(date(copy)<event.date)next(copy);
 const result=copy.world.aiSocialGatherings.find(e=>e.id===event.id);
 assert.equal(result.status,'missed');
 assert.equal(result.noShow,undefined);
 assert.equal(personalGrievance(copy,event.hostId,event.guestId),0);
 assert.equal(organizationContactBias(copy,event.target,event.actor),0);
});

test('a stale report can cost a courier but the host cannot invite a guest into lost territory',()=>{
 const s=newGame('caesar');s.wars=[];s.year=-48;s.month=8;s.factions.senate.treasury=300;
 const numidia=s.knowledge.senate.numidia;
 s.knowledge=Object.fromEntries(Object.keys(s.knowledge).map(actor=>[actor,actor==='senate'?{numidia}:{}]));
 advanceAiSocialGatherings(s);
 const e=s.world.aiSocialGatherings[0],report=structuredClone(s.controlKnowledge.senate.numidia);
 assert.equal(e.status,'inviting');
 assert.equal(report.owner,'numidia');
 s.regions.find(r=>r.id==='numidia').owner='egypt';
 next(s);next(s);
 assert.equal(e.status,'declined');
 assert.equal(s.factions.senate.treasury,298);
 assert.equal(e.travelCost,0);
 assert.equal(s.world.characters[e.guestId].travel,undefined);
 assert.deepEqual(s.controlKnowledge.senate.numidia,report);
 assert.equal(upgradeSave(structuredClone(s)).world.aiSocialGatherings[0].status,'declined');
});

test('a named host cannot double book or promise more receptions than the court can fund',()=>{
 for(const cause of ['date','food','treasury','separate']){
  const {s,hostId}=fixture();
  const venue='parthia',route=previewPersonTravel(s,'cleopatra',venue,{actor:'egypt',purpose:'diplomatic'});
  const booked=date(s)+route.months+2+(cause==='date'?0:1);
  s.world.aiSocialGatherings=[{id:'ai-gathering:prior',actor:'senate',target:'parthia',guestId:'cato',hostId,venue,
   guestName:['Cato','加图'],hostName:[...s.world.dynasties.catalog[hostId].name],date:booked,
   sentYear:s.year,sentMonth:7,travelCost:3,status:'scheduled'}];
  s.factions.parthia.food=cause==='food'?1:2;
  s.factions.parthia.treasury=cause==='treasury'?3:4;
  advanceAiSocialGatherings(s);
  assert.equal(s.world.aiSocialGatherings.some(e=>e.actor==='egypt'),cause==='separate',cause);
  assert.equal(s.factions.egypt.treasury,cause==='separate'?100-route.cost:100);
 }
});

test('war before invitation delivery produces a refusal without free travel or friendship',()=>{
 const s=newGame('caesar');s.wars=[];s.year=-48;s.month=8;s.factions.senate.treasury=300;
 const numidia=s.knowledge.senate.numidia;
 s.knowledge=Object.fromEntries(Object.keys(s.knowledge).map(actor=>[actor,actor==='senate'?{numidia}:{}]));
 advanceAiSocialGatherings(s);
 const event=s.world.aiSocialGatherings[0];s.wars.push(['senate','numidia']);
 next(s);next(s);
 assert.equal(event.status,'declined');assert.equal(event.travelCost,0);
 assert.equal(s.factions.senate.treasury,298);
 assert.equal(s.world.characters[event.guestId].travel,undefined);
 assert.equal(s.world.personalRelations[[event.hostId,event.guestId].sort().join(':')]?.meetings,undefined);
 assert.equal(s.world.legend.evidence.some(row=>row.characterId===event.guestId&&row.kind==='kept_commitment'),false);
});

test('older saves acquire an empty AI gathering ledger and malformed imported events are rejected',()=>{
 const {s}=fixture();delete s.world.aiSocialGatherings;
 assert.deepEqual(upgradeSave(structuredClone(s)).world.aiSocialGatherings,[]);
 s.world.aiSocialGatherings=[{id:'forged',actor:'egypt',target:'parthia',hostId:'missing',guestId:'cleopatra',venue:'parthia',date:0,sentYear:-48,sentMonth:8,status:'held',travelCost:0}];
 assert.throws(()=>upgradeSave(structuredClone(s)),/Invalid AI gathering ledger/);
 const {s:valid}=fixture();advanceAiSocialGatherings(valid);
 valid.world.aiSocialGatherings.find(row=>row.actor==='egypt'&&row.target==='parthia').courtGuests=[{id:'missing',name:['Unknown','未知']}];
 assert.throws(()=>upgradeSave(structuredClone(valid)),/Invalid AI gathering ledger/);
 const {s:forged}=acceptedInvitation();forged.world.aiSocialGatherings[0].noShow='guest';
 assert.throws(()=>upgradeSave(structuredClone(forged)),/Invalid AI gathering ledger/);
 const {s:family}=fixture();advanceAiSocialGatherings(family);
 const invented=family.world.aiSocialGatherings.find(row=>row.actor==='egypt'&&row.target==='parthia');
 invented.kind='wedding';invented.coupleIds=['missing','orodes'];
 assert.throws(()=>upgradeSave(structuredClone(family)),/Invalid AI gathering ledger/);
});
