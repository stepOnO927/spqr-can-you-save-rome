import {visitFareLimit,diplomaticFunds} from './diplomatic-budget.js';
import {previewPersonTravel,startPersonTravel} from './personal-diplomacy.js?v=world-main-merge-1';
import {reportedControl} from './control-intelligence.js?v=world-main-merge-1';
import {nonMilitaryAccessStatus} from './border-access.js?v=world-main-merge-1';
import {knownRelation} from './treaty-observation.js?v=treaty-observation-1';
import {rememberPersonalEvent} from './political-memory.js?v=world-main-merge-1';
import {CHARACTER_CATALOG,ageRange} from './characters.js?v=world-main-merge-1';
import {visiblePersonName} from './person-knowledge.js?v=world-main-merge-1';
import {recordLegendEvidence} from './legend.js?v=world-main-merge-1';
import {closeKin} from './social-kinship.js';
import {personalGrievance,recordBrokenVisit,reconcileVisit} from './social-obligations.js';
import {localGovernor,officeOf} from './office-system.js?v=world-main-merge-1';
import {dynasticSocialOccasion,weddingStillValid,funeralStillValid,militaryCeremonyAvailable,festivalInvitation,holdFestival} from './dynastic-social-occasions.js';

const date=s=>s.year*12+s.month;
const pair=(a,b)=>[a,b].sort().join(':');
const atWar=(s,a,b)=>s.wars.some(w=>w.includes(a)&&w.includes(b));
const name=(s,id)=>s.world.dynasties?.catalog?.[id]?.name||CHARACTER_CATALOG[id]?.name;
const validName=value=>Array.isArray(value)&&value.length===2&&value.every(part=>typeof part==='string'&&part.trim()&&part.length<=100);
const adult=(s,id)=>{const person=s.world.characters[id],age=Number.isFinite(person?.birthYear)?s.year-person.birthYear:ageRange(id,s.year)?.[0];return Number.isFinite(age)&&age>=16};
const guests=(s,actor)=>[...new Set([...(s.world.leadership?.[actor]||[]),...Object.values(s.world.characters).filter(person=>person.faction===actor&&!person.institutionalOnly).map(person=>person.id)])];
const occasions=[
 {kind:'diplomatic_reception',reason:['Reception of a foreign envoy','接待外国使节的王廷聚会'],activity:'court_introductions'},
 {kind:'noble_gathering',reason:['Noble gathering for a visiting envoy','为来访使节举办的贵族聚会'],activity:'court_introductions'},
 {kind:'military_ceremony',reason:['Military ceremony for a visiting court','为来访王廷举行的军中典礼'],activity:'military_introductions'},
 {kind:'scholarly_exchange',reason:['Scholarly exchange with a foreign court','与外国王廷进行学术交流'],activity:'scholarly_exchange'},
 {kind:'court_festival',reason:['Court festival welcoming a foreign envoy','欢迎外国使节的宫廷节庆'],activity:'public_greetings'},
 {kind:'merchant_audience',reason:['Merchant audience for a foreign envoy','外国使节出席的商贸会面'],activity:'trade_discussion'},
 {kind:'court_hunt',reason:['Court hunt with a visiting envoy','与来访使节同猎'],activity:'court_hunt'},
 {kind:'civic_ceremony',reason:['Civic ceremony with a foreign delegation','外国使团出席的公民典礼'],activity:'civic_ceremony'}
];
const familyIntroduction={kind:'family_introduction',reason:['Introduction to named host relatives','引见主人具名近亲'],activity:'family_introductions'};
const officialAppointment={kind:'official_appointment',reason:['Introduction of the appointed local administrator','引见获任命的地方行政官'],activity:'office_introductions'};
const provincialVisit={kind:'provincial_visit',reason:['Visit to the host administrator at their assigned theater','拜访任职战区的地方行政官'],activity:'provincial_inspection'};
const receptionActivities=['personal_audience',...new Set(occasions.map(row=>row.activity)),familyIntroduction.activity,officialAppointment.activity,provincialVisit.activity,'wedding_greetings','memorial_observance','festival_rites'];
const merchantAt=(s,target,venue,id)=>(s.markets?.merchants?.[target]||[]).includes(id)&&s.world.characters[id]?.profession==='merchant'&&present(s,id,venue,target);
// Established contacts keep their court calendar. First visits follow
// an individual invitation, not a synchronized three-year world calendar.
// The sealed visit ID and world seed survive reloads. This draw does not
// advance the random sequence for battles or diplomatic offers.
function invitationOccasion(s,event,venue,eventDate){
 const eligible=occasions.filter(row=>{
  if(row.kind==='merchant_audience')return guests(s,event.target).some(id=>
   id!==event.hostId&&validName(name(s,id))&&merchantAt(s,event.target,venue,id));
  if(row.kind==='military_ceremony')return militaryCeremonyAvailable(s,event.target,venue);
  return true;
 });
 let draw=(s.world.localGeneration?.seed??s.world.intelSeed??0)>>>0;
 for(const ch of `${event.id}|${event.guestId}|${venue}|${eventDate}`)draw=Math.imul(draw^ch.charCodeAt(0),16777619)>>>0;
 draw=Math.imul(draw^(draw>>>16),0x7feb352d)>>>0;
 return eligible[((draw^(draw>>>15))>>>0)%eligible.length];
}
const occasionFor=(s,target,venue,hostId,eventDate,invitation=null)=>{
 const familyOccasion=dynasticSocialOccasion(s,target,venue,hostId,eventDate,id=>present(s,id,venue,target),id=>name(s,id));
 if(familyOccasion)return familyOccasion;

 const chosen=invitation?invitationOccasion(s,invitation,venue,eventDate):occasions[Math.abs(s.year)%occasions.length];
 if(chosen.kind==='court_festival'){
  const festival=festivalInvitation(s,target,venue,hostId,id=>present(s,id,venue,target),id=>name(s,id));
  if(festival)return festival;
 }
 if(localGovernor(s,venue)===hostId)return provincialVisit;
 if(chosen.kind==='merchant_audience'&&!guests(s,target).some(id=>merchantAt(s,target,venue,id)))return occasions[0];
 if(chosen.kind==='military_ceremony'&&!militaryCeremonyAvailable(s,target,venue))return occasions[0];
 if(chosen.kind==='noble_gathering'&&guests(s,target).some(id=>id!==hostId&&present(s,id,venue,target)&&validName(name(s,id))&&adult(s,id)&&closeKin(s,hostId,id)))return familyIntroduction;
 if(chosen.kind==='civic_ceremony'){
  const appointeeId=localGovernor(s,venue);
  if(appointeeId&&appointeeId!==hostId&&present(s,appointeeId,venue,target)&&validName(name(s,appointeeId)))return {...officialAppointment,appointeeId};
 }
 return chosen;
};
// A named participant may hold a public post without belonging to the
// general reception list. Invite that person for this occasion only. The
// ordinary presence, capacity and attendance checks still apply.
const courtGuests=(s,target,venue,hostId,guestId,{kind,appointeeId,coupleIds,festival})=>[...new Set([
 ...(festival?[festival.officiantId]:[]),...guests(s,target),
 ...(appointeeId?[appointeeId]:[]),...(coupleIds||[])
])].filter(id=>id!==hostId&&id!==guestId&&present(s,id,venue,target)&&validName(name(s,id)))
 .sort((a,b)=>(kind==='merchant_audience'?Number(merchantAt(s,target,venue,b))-Number(merchantAt(s,target,venue,a)):0)||
  (kind==='family_introduction'?Number(closeKin(s,hostId,b))-Number(closeKin(s,hostId,a)):0)||
  (kind==='official_appointment'?Number(b===appointeeId)-Number(a===appointeeId):0)||
  (kind==='wedding'?Number(coupleIds?.includes(b))-Number(coupleIds?.includes(a)):0))
 .slice(0,2).map(id=>({id,name:[...name(s,id)]}));
const present=(s,id,venue,faction)=>{
 const person=s.world.characters[id];
 return !!(person?.alive&&!person.missing&&!person.travel&&person.faction===faction&&person.location===venue&&
  !['seriously_ill','dying','deceased','incapacitated'].includes(person.health)&&
  !s.armies.some(army=>army.characterId===id&&army.move));
};

// Only newly resolved visits can order a return. Historical visits in an old
// save must never recall a character who has since moved to another post.
function validReturn(s,event){
 const trip=event.returnTrip;
 if(trip===undefined)return true;
 const cancelled=event.status==='lapsed'&&event.retiredCourts?.length>0;
 if(!trip||(!cancelled&&!['held','missed'].includes(event.status))||event.noShow||event.travelCost<=0||
    !['waiting','traveling','home','released'].includes(trip.status)||
    !Number.isSafeInteger(trip.cost)||trip.cost<0||
    !Number.isInteger(event.resolved?.year)||!Number.isInteger(event.resolved.month)||
    event.resolved.month<1||event.resolved.month>12||date(event.resolved)<(cancelled?event.sentYear*12+event.sentMonth:event.date))return false;
 if(trip.status==='traveling'&&trip.cost===0)return false;
 return trip.cost===0?trip.destination===undefined:s.regions.some(r=>r.id===trip.destination);
}

const activeReturn=event=>['waiting','traveling'].includes(event.returnTrip?.status);

function returnVisitor(s,event){
 const {actor,guestId,returnTrip:trip}=event,person=s.world.characters[guestId];
 if(!person.alive||person.missing||person.faction!==actor||officeOf(s,actor,guestId)||
    s.armies.some(army=>army.characterId===guestId)||
    s.markets?.shipments?.some(row=>row.merchantId===guestId&&['traveling','blocked'].includes(row.status))){
  trip.status='released';
  return;
 }
 if(person.travel){
  // An outbound guest may still be on the road when the occasion closes.
  if(person.travel.purpose!=='diplomatic'||person.travel.destination!==(trip.destination||event.venue))trip.status='released';
  return;
 }
 const homes=s.regions.filter(region=>region.owner===actor);
 if(homes.some(region=>region.id===person.location)){
  trip.status='home';
  return;
 }
 trip.status='waiting';
 if(person.health==='incapacitated'||!homes.length)return;
 const options={actor,purpose:'diplomatic',maxFare:diplomaticFunds(s,actor,event)};
 // Fall back to the fastest affordable friendly theater after a conquest,
 // border refusal or treasury shortfall. The usual travel engine checks
 // reported control in planning and actual access at each arrival.
 let best;
 for(const region of homes){
  const route=previewPersonTravel(s,guestId,region.id,options);
  // The four coins kept back for contingencies at departure can fund
  // repatriation. Requiring that reserve twice can strand a solvent court.
  if(!route.ok)continue;
  if(!best||route.months<best.months||route.months===best.months&&route.cost<best.cost)
   best={destination:region.id,months:route.months,cost:route.cost};
 }
 if(!best)return;
 const sent=startPersonTravel(s,guestId,best.destination,options);
 if(!sent.ok)return;
 trip.status='traveling';
 trip.destination=best.destination;
 trip.cost+=sent.cost;
}

// A claimant or an armed movement may dissolve between invitation and
// arrival. Keep the original parties and the historical visit. A later
// government using the same faction ID cannot inherit that meeting.
function temporaryCourt(s,id){
 return /^(egypt|parthia|caesar|senate)_claimant$/.test(id)||
  (typeof id==='string'&&id.startsWith('movement_force:')&&Object.hasOwn(s.world.movementFactionCatalog||{},id));
}
function validParties(s,event){
 const closed=event.retiredCourts;
 if(closed!==undefined&&(!Array.isArray(closed)||!closed.length||closed.length>2||
    new Set(closed).size!==closed.length||closed.some(id=>!temporaryCourt(s,id)||id!==event.actor&&id!==event.target)))return false;
 return [event.actor,event.target].every(id=>{
  if(Object.hasOwn(s.factions,id)&&!closed?.includes(id))return true;
  if(!temporaryCourt(s,id))return false;
  if(id.startsWith('movement_force:'))return true;
  // Saves written immediately after a peace or defeat predate the next
  // gathering tick. Require the campaign's recorded resolution.
  const history=s.world.disputeHistory||[];
  // The dispute journal retains only the latest thirty entries.
  if(closed?.includes(id)&&history.length===30&&history.every(row=>date(row)>=event.sentYear*12+event.sentMonth))return true;
  return history.some(row=>row.faction+'_claimant'===id&&
   ['civil_war_defeat','civil_war_victory','negotiated_settlement'].includes(row.outcome)&&
   date(row)>=event.sentYear*12+event.sentMonth&&date(row)<=date(s));
 });
}
function closeVisit(s,event){
 const closed=[event.actor,event.target].filter(id=>!Object.hasOwn(s.factions,id)||event.retiredCourts?.includes(id));
 if(!closed.length)return;
 event.retiredCourts=closed;
 if(event.status==='inviting'||event.status==='scheduled'){
  const traveler=event.status==='scheduled'&&event.travelCost>0;
  event.status='lapsed';
  event.resolved={year:s.year,month:s.month};
  if(traveler)event.returnTrip={status:'waiting',cost:0};
 }
 if(closed.includes(event.actor)&&activeReturn(event))event.returnTrip.status='released';
}

export function initializeAiSocialGatherings(s){
 const events=s.world.aiSocialGatherings;
 if(events==null){s.world.aiSocialGatherings=[];return s.world.aiSocialGatherings}
 if(!Array.isArray(events)||events.length>2000||events.some(event=>!event||typeof event.id!=='string'||!event.id.startsWith('ai-gathering:')||event.id.length>180||
  !validReturn(s,event)||
  event.actor===s.player||event.target===s.player||event.actor===event.target||
  !validParties(s,event)||!s.world.characters[event.hostId]||!s.world.characters[event.guestId]||
  !s.regions.some(region=>region.id===event.venue)||!validName(event.hostName)||!validName(event.guestName)||
  !Number.isInteger(event.date)||!Number.isInteger(event.sentYear)||event.date<=event.sentYear*12+event.sentMonth||
  !Number.isInteger(event.sentMonth)||event.sentMonth<1||event.sentMonth>12||!['inviting','scheduled','held','missed','declined','lapsed'].includes(event.status)||
  !Number.isFinite(event.travelCost)||event.travelCost<0||
  (event.status==='inviting'&&(!Number.isInteger(event.replyAt)||event.replyAt<=event.sentYear*12+event.sentMonth||event.replyAt>=event.date||event.travelCost!==0))||
  (event.invitationCost!=null&&(!Number.isFinite(event.invitationCost)||event.invitationCost<0))||
  (event.journeyInterrupted!=null&&(event.journeyInterrupted!==true||event.noShow!=null||!(event.travelCost>0)||(!['scheduled','held','missed'].includes(event.status)&&!(event.status==='lapsed'&&event.retiredCourts?.length))))||
  (event.noShow!=null&&(event.noShow!=='guest'||event.status!=='missed'||!(event.invitationCost>0)))||
  (event.kind!=null&&![...occasions,familyIntroduction,officialAppointment,provincialVisit].some(row=>row.kind===event.kind)&&!['wedding','funeral','religious_festival'].includes(event.kind))||
  (event.kind==='religious_festival'?(!event.festival||!s.world.religiousInstitutions?.some(o=>o.id===event.festival.institutionId)||event.activities?.[1]!=='festival_rites'||
   !Array.isArray(event.courtGuests)||!event.courtGuests.some(row=>row?.id===event.festival.officiantId)||
   event.festival.officiantId===event.hostId||event.festival.officiantId===event.guestId||
   (event.completedActivities?.includes('festival_rites')&&(event.status!=='held'||!event.attendedCourtGuests?.includes(event.festival.officiantId)))):
   (event.festival!=null||event.activities?.includes('festival_rites')||event.completedActivities?.includes('festival_rites')))||
  (event.appointeeId!=null&&(event.kind!=='official_appointment'||!s.world.characters[event.appointeeId]||!event.courtGuests?.some(row=>row.id===event.appointeeId)))||
  (event.kind==='official_appointment'&&!event.appointeeId)||
  (event.coupleIds!=null&&(event.kind!=='wedding'||!Array.isArray(event.coupleIds)||event.coupleIds.length!==2||event.coupleIds[0]===event.coupleIds[1]||event.coupleIds.some(id=>!s.world.characters[id]||id!==event.hostId&&!event.courtGuests?.some(row=>row.id===id))))||
  (event.kind==='wedding'&&!event.coupleIds)||
  (event.honoreeId!=null&&(event.kind!=='funeral'||!s.world.characters[event.honoreeId]||!validName(event.honoreeName)))||
  (event.kind==='funeral'&&!event.honoreeId)||
  (event.reason!=null&&!validName(event.reason))||
  (event.activities!=null&&(!Array.isArray(event.activities)||event.activities.length>2||event.activities.some(activity=>!receptionActivities.includes(activity))))||
  (event.mapMarker!=null&&event.mapMarker!==event.venue)||
  (event.courtGuests!=null&&(!Array.isArray(event.courtGuests)||event.courtGuests.length>2||event.courtGuests.some(row=>!row||!s.world.characters[row.id]||!validName(row.name))))||
  (event.attendedCourtGuests!=null&&(!Array.isArray(event.attendedCourtGuests)||event.attendedCourtGuests.length>2||event.attendedCourtGuests.some(id=>!event.courtGuests?.some(row=>row.id===id))))||
  (event.introducedFamilyGuests!=null&&(!Array.isArray(event.introducedFamilyGuests)||event.introducedFamilyGuests.length>2||event.introducedFamilyGuests.some(id=>!event.attendedCourtGuests?.includes(id))))||
  (event.completedActivities!=null&&(!Array.isArray(event.completedActivities)||event.completedActivities.some(activity=>!receptionActivities.includes(activity))))||
  (event.outcome!=null&&(!Number.isInteger(event.outcome.relationDelta)||event.outcome.relationDelta<0||event.outcome.relationDelta>1||!Number.isInteger(event.outcome.personalMeetings)||event.outcome.personalMeetings<1||event.outcome.personalMeetings>3||
   (event.outcome.professionalDelta!=null&&(!Number.isInteger(event.outcome.professionalDelta)||event.outcome.professionalDelta<0||event.outcome.professionalDelta>2))||
   (event.outcome.respectDelta!=null&&(!Number.isInteger(event.outcome.respectDelta)||event.outcome.respectDelta<0||event.outcome.respectDelta>2))||
   (event.outcome.familyObligationDelta!=null&&(!Number.isInteger(event.outcome.familyObligationDelta)||event.outcome.familyObligationDelta<0||event.outcome.familyObligationDelta>2))))))throw new Error('Invalid AI gathering ledger');
 for(const event of events)closeVisit(s,event);
 return events;
}

function settle(s,event){
 const region=s.regions.find(r=>r.id===event.venue);
 const held=region?.owner===event.target&&!atWar(s,event.actor,event.target)&&
  s.factions[event.target]?.stability>=30&&s.factions[event.target].treasury>=2&&s.factions[event.target].food>=1&&
  knownRelation(s,event.target,event.actor)>=-10&&
  nonMilitaryAccessStatus(s,event.actor,event.venue,region.owner,'diplomatic').allowed&&
  present(s,event.hostId,event.venue,event.target)&&present(s,event.guestId,event.venue,event.actor);
 event.status=held?'held':'missed';event.resolved={year:s.year,month:s.month};
 if(!held){
  // The host can blame a visitor only for an accepted invitation whose
  // journey was voluntarily abandoned. War, host absence, blocked passage,
  // illness, death, or an unfinished journey are not a broken promise.
  const visitor=s.world.characters[event.guestId];
  const returnRoute=visitor?.alive&&!visitor.missing&&!visitor.travel&&visitor.faction===event.actor&&visitor.location!==event.venue?
   previewPersonTravel(s,event.guestId,event.venue,{actor:event.actor,purpose:'diplomatic'}):null;
  const routeOpen=returnRoute?.ok&&returnRoute.legs.every(leg=>{
   const owner=s.regions.find(place=>place.id===leg.to)?.owner;
   return nonMilitaryAccessStatus(s,event.actor,leg.to,owner,'diplomatic').allowed;
  });
  const noShow=!event.journeyInterrupted&&event.invitationCost>0&&region?.owner===event.target&&!atWar(s,event.actor,event.target)&&
   present(s,event.hostId,event.venue,event.target)&&knownRelation(s,event.target,event.actor)>=-10&&
   nonMilitaryAccessStatus(s,event.actor,event.venue,region.owner,'diplomatic').allowed&&
   visitor?.alive&&!visitor.missing&&!visitor.travel&&visitor.faction===event.actor&&visitor.location!==event.venue&&
   routeOpen&&
   !['seriously_ill','dying','deceased','incapacitated'].includes(visitor.health);
  if(noShow){
   event.noShow='guest';
   rememberPersonalEvent(s,event.hostId,event.actor,'unmet_gathering_commitment',-2);
   recordBrokenVisit(s,event.hostId,event.guestId);
   const contact=s.world.cursus?.contacts?.findLast(row=>row.actor===event.target&&row.target===event.actor&&row.id===event.guestId&&row.status==='open');
   if(contact){contact.relationship||={trust:contact.trust||0};contact.relationship.grievances=Math.min(100,(contact.relationship.grievances||0)+8)}
  }
  return;
 }
 s.factions[event.target].treasury-=2;s.factions[event.target].food-=1;
 event.attendedCourtGuests=(event.courtGuests||[]).filter(row=>present(s,row.id,event.venue,event.target)).map(row=>row.id);
 event.introducedFamilyGuests=event.kind==='family_introduction'?event.attendedCourtGuests.filter(id=>adult(s,id)&&closeKin(s,event.hostId,id)):[];
 const activity=event.activities?.[1]||'court_introductions';
 const activityHappened=activity==='court_introductions'?event.attendedCourtGuests.length>0:
  activity==='festival_rites'?holdFestival(s,event,event.target,event.actor):
  activity==='trade_discussion'?event.attendedCourtGuests.some(id=>merchantAt(s,event.target,event.venue,id)):
  activity==='wedding_greetings'?weddingStillValid(s,event.coupleIds,event.target,id=>present(s,id,event.venue,event.target)):
  activity==='memorial_observance'?funeralStillValid(s,event.honoreeId,event.hostId,event.venue,event.target):
  activity==='provincial_inspection'?localGovernor(s,event.venue)===event.hostId:
  activity==='office_introductions'?event.attendedCourtGuests.includes(event.appointeeId)&&localGovernor(s,event.venue)===event.appointeeId:
  activity==='military_introductions'?militaryCeremonyAvailable(s,event.target,event.venue):true;
 const familyActivity=activity==='family_introductions'&&event.introducedFamilyGuests.length>0;
 event.completedActivities=['personal_audience',...((activity==='family_introductions'?familyActivity:activityHappened)?[activity]:[])];
 event.outcome={relationDelta:1,personalMeetings:1+event.attendedCourtGuests.length};
 if(activityHappened&&['trade_discussion','scholarly_exchange','office_introductions','provincial_inspection'].includes(activity))event.outcome.professionalDelta=2;
 if(activityHappened&&['military_introductions','court_hunt'].includes(activity))event.outcome.respectDelta=2;
 if(activityHappened&&['wedding_greetings','memorial_observance','festival_rites'].includes(activity))event.outcome.respectDelta=1;
 if(familyActivity)event.outcome.familyObligationDelta=2;
 const key=pair(event.hostId,event.guestId),bond=s.world.personalRelations[key]||{trust:0,meetings:0};
 bond.trust=Math.max(-100,Math.min(100,(bond.trust||0)+2));bond.meetings=(bond.meetings||0)+1;
 if(event.outcome.professionalDelta)bond.professional=Math.min(100,(bond.professional||0)+event.outcome.professionalDelta);
 if(event.outcome.respectDelta)bond.respect=Math.min(100,(bond.respect||0)+event.outcome.respectDelta);
 bond.lastYear=s.year;bond.lastMonth=s.month;s.world.personalRelations[key]=bond;
 reconcileVisit(s,event.hostId,event.guestId);
 const diplomatic=pair(event.actor,event.target);s.relations[diplomatic]=Math.max(-100,Math.min(100,(s.relations[diplomatic]||0)+1));
 rememberPersonalEvent(s,event.hostId,event.actor,'shared_gathering',1);
 rememberPersonalEvent(s,event.guestId,event.target,'shared_gathering',1);
 for(const id of event.attendedCourtGuests){
  const other=pair(id,event.guestId),tie=s.world.personalRelations[other]||{trust:0,meetings:0};
  tie.trust=Math.max(-100,Math.min(100,(tie.trust||0)+1));tie.meetings=(tie.meetings||0)+1;
  if(id===event.appointeeId&&event.completedActivities.includes('office_introductions'))tie.professional=Math.min(100,(tie.professional||0)+2);
  tie.lastYear=s.year;tie.lastMonth=s.month;s.world.personalRelations[other]=tie;
  rememberPersonalEvent(s,id,event.actor,'shared_gathering',1);
 }
 const venueName=region.name||[event.venue,event.venue],audiences=[event.actor,event.target];
 if(event.invitationCost>0)recordLegendEvidence(s,event.guestId,'kept_commitment',{
  reference:`${event.id}:promise`,audiences,
  detail:[`Kept a promised visit at ${venueName[0]}.`,`在${venueName[1]}履行赴约承诺。`]});
 if(event.completedActivities.includes('scholarly_exchange'))for(const id of [event.hostId,event.guestId])recordLegendEvidence(s,id,'scholarship',{
  reference:`${event.id}:scholarship:${id}`,audiences,
  detail:[`Shared scholarly work at ${venueName[0]}.`,`在${venueName[1]}参加学术交流。`]});
 const contact=s.world.cursus?.contacts?.findLast(row=>row.actor===event.actor&&row.target===event.target&&row.id===event.hostId&&row.status==='open');
 if(contact){contact.relationship||={trust:contact.trust||0};contact.relationship.diplomaticSympathy=Math.min(100,(contact.relationship.diplomaticSympathy||0)+4);
  if(event.outcome.professionalDelta)contact.relationship.professional=Math.min(100,(contact.relationship.professional||0)+event.outcome.professionalDelta);
  if(event.outcome.respectDelta)contact.relationship.respect=Math.min(100,(contact.relationship.respect||0)+event.outcome.respectDelta)}
 if(contact&&event.outcome.familyObligationDelta){contact.relationship.obligation=Math.min(100,(contact.relationship.obligation||0)+event.outcome.familyObligationDelta);contact.relationship.familyObligation=Math.min(100,(contact.relationship.familyObligation||0)+event.outcome.familyObligationDelta);contact.relationship.familiarity=Math.min(100,(contact.relationship.familiarity||0)+3)}
}

function committed(events,id){
 return events.some(event=>event.status==='scheduled'&&(event.guestId===id||event.hostId===id)||
  event.guestId===id&&activeReturn(event));
}

// The recipient checks its own venue and calendar. A foreign sender may
// have paid a courier on stale intelligence and learns no new ownership.
function canReceive(s,target,hostId,venue,when){
 const court=s.factions[target];
 if(!s.regions.some(r=>r.id===venue&&r.owner===target)||court.stability<30)return false;
 const scheduled=s.world.aiSocialGatherings.filter(e=>e.status==='scheduled'&&e.target===target);
 return diplomaticFunds(s,target)>=2&&court.food>=scheduled.length+1&&
  !scheduled.some(e=>e.hostId===hostId&&e.date===when);
}

function plan(s,events,actor){
 if(events.some(event=>event.actor===actor&&(event.sentYear===s.year||event.status==='scheduled')))return;
 const court=s.factions[actor];if(!court||court.stability<35)return;
 const contacts=(s.world.cursus?.contacts||[]).filter(row=>row.actor===actor&&row.target!==actor&&row.target!==s.player&&row.status==='open'&&s.factions[row.target]&&s.world.characters[row.id]&&
  !atWar(s,actor,row.target)&&knownRelation(s,actor,row.target)>=-10);
 contacts.sort((a,b)=>knownRelation(s,actor,b.target)-knownRelation(s,actor,a.target)||a.target.localeCompare(b.target)||a.id.localeCompare(b.id));
 for(const contact of contacts){
  const hostName=validName(contact.nameSnapshot)?contact.nameSnapshot:name(s,contact.id);
  if(!validName(hostName))continue;
  const venues=s.regions.filter(region=>present(s,contact.id,region.id,contact.target)&&reportedControl(s,actor,region.id)?.owner===contact.target).map(region=>region.id);
  for(const venue of new Set(venues)){
   if(!s.regions.some(region=>region.id===venue))continue;
   for(const guestId of guests(s,actor)){
    if(committed(events,guestId))continue;
    const guestName=name(s,guestId);if(!validName(guestName))continue;
    const options={actor,purpose:'diplomatic',maxFare:visitFareLimit(s,actor,guestId,venue)};
    const route=previewPersonTravel(s,guestId,venue,options);
    if(!route.ok)continue;
    if(!canReceive(s,contact.target,contact.id,venue,date(s)+route.months+2))continue;
    const sent=startPersonTravel(s,guestId,venue,options);
    if(!sent.ok)continue;
    const eventDate=date(s)+sent.months+2,occasion=occasionFor(s,contact.target,venue,contact.id,eventDate);
    events.push({id:`ai-gathering:${s.year}:${actor}:${contact.target}:${contact.id}`,actor,target:contact.target,hostId:contact.id,guestId,
     hostName:[...hostName],guestName:[...guestName],
     venue,mapMarker:venue,kind:occasion.kind,reason:[...occasion.reason],activities:['personal_audience',occasion.activity],courtGuests:courtGuests(s,contact.target,venue,contact.id,guestId,occasion),
     ...(occasion.festival?{festival:occasion.festival}:{}),
     ...(occasion.appointeeId?{appointeeId:occasion.appointeeId}:{}),
     ...(occasion.coupleIds?{coupleIds:[...occasion.coupleIds]}:{}),
     ...(occasion.honoreeId?{honoreeId:occasion.honoreeId,honoreeName:[...occasion.honoreeName]}:{}),
     date:eventDate,travelCost:sent.cost,sentYear:s.year,sentMonth:s.month,status:'scheduled'});
    return;
   }
  }
 }
}

// An AI court can approach a ruler already named in its own reports. The
// invitation costs a courier, then the host decides after delivery. No visitor
// moves or gains a relationship merely because the letter was sent.
function planOutreach(s,events,actor){
 if(events.some(event=>event.actor===actor&&(event.sentYear===s.year||['inviting','scheduled'].includes(event.status))))return;
 const court=s.factions[actor];if(!court||court.stability<35||court.treasury<8)return;
 const targets=Object.keys(s.knowledge?.[actor]||{}).filter(target=>target!==actor&&target!==s.player&&s.factions[target]&&
  !atWar(s,actor,target)&&knownRelation(s,actor,target)>=0).sort((a,b)=>knownRelation(s,actor,b)-knownRelation(s,actor,a)||a.localeCompare(b));
 for(const target of targets){
  const reported=s.knowledge[actor][target]?.reportedLeaders||[];
  for(const hostId of reported){
   const hostName=visiblePersonName(s,actor,hostId);if(!validName(hostName)||!s.world.characters[hostId])continue;
   for(const venue of s.regions.filter(region=>reportedControl(s,actor,region.id)?.owner===target).map(region=>region.id)){
    for(const guestId of guests(s,actor)){
     if(committed(events,guestId))continue;
     const guestName=name(s,guestId),maxFare=visitFareLimit(s,actor,guestId,venue,2);
     const route=validName(guestName)&&previewPersonTravel(s,guestId,venue,{actor,purpose:'diplomatic',maxFare});
     if(!route?.ok)continue;
     court.treasury-=2;
     events.push({id:`ai-gathering:${s.year}:${actor}:${target}:${hostId}`,actor,target,hostId,guestId,hostName:[...hostName],guestName:[...guestName],venue,mapMarker:venue,
      reason:[...occasions[0].reason],activities:['personal_audience',occasions[0].activity],courtGuests:[],
      sentYear:s.year,sentMonth:s.month,replyAt:date(s)+2,date:date(s)+route.months+6,status:'inviting',invitationCost:2,travelCost:0});
     return;
    }
   }
  }
 }
}

function resolveInvitation(s,event){
 const host=s.world.characters[event.hostId],venue=host?.location;
 const reached=host?.alive&&!host.missing&&host.faction===event.target&&venue&&
  reportedControl(s,event.actor,venue)?.owner===event.target&&present(s,event.hostId,venue,event.target);
 if(!reached){event.status='lapsed';event.resolved={year:s.year,month:s.month};return}
 const willing=!atWar(s,event.actor,event.target)&&knownRelation(s,event.target,event.actor)>=Math.min(20,Math.ceil(personalGrievance(s,event.hostId,event.guestId)/2))&&
  s.factions[event.target]?.stability>=30&&s.factions[event.target].treasury>=2&&s.factions[event.target].food>=1;
 if(!willing){event.status='declined';event.resolved={year:s.year,month:s.month};return}
 if(committed(s.world.aiSocialGatherings,event.guestId)){
  event.status='lapsed';event.resolved={year:s.year,month:s.month};return;
 }
 const options={actor:event.actor,purpose:'diplomatic',maxFare:visitFareLimit(s,event.actor,event.guestId,venue)};
 const route=previewPersonTravel(s,event.guestId,venue,options);
 if(!route.ok){event.status='lapsed';event.resolved={year:s.year,month:s.month};return}
 if(!canReceive(s,event.target,event.hostId,venue,date(s)+route.months+2)){
  event.status='declined';event.resolved={year:s.year,month:s.month};return;
 }
 const sent=startPersonTravel(s,event.guestId,venue,options);
 if(!sent.ok){event.status='lapsed';event.resolved={year:s.year,month:s.month};return}
 const eventDate=date(s)+sent.months+2,occasion=occasionFor(s,event.target,venue,event.hostId,eventDate,event);
 event.status='scheduled';event.venue=venue;event.mapMarker=venue;event.kind=occasion.kind;event.reason=[...occasion.reason];event.activities=['personal_audience',occasion.activity];event.courtGuests=courtGuests(s,event.target,venue,event.hostId,event.guestId,occasion);
 if(occasion.festival)event.festival=occasion.festival;else delete event.festival;
 if(occasion.appointeeId)event.appointeeId=occasion.appointeeId;else delete event.appointeeId;
 if(occasion.coupleIds)event.coupleIds=[...occasion.coupleIds];else delete event.coupleIds;
 if(occasion.honoreeId){event.honoreeId=occasion.honoreeId;event.honoreeName=[...occasion.honoreeName]}else{delete event.honoreeId;delete event.honoreeName}
 event.date=eventDate;event.travelCost=sent.cost;
}

// Only AI courts with their own open contacts, reported destination and paid legal
// travel can hold these meetings. The player learns nothing from this ledger.
export function advanceAiSocialGatherings(s){
 const events=initializeAiSocialGatherings(s);
 for(const event of events)if(event.status==='inviting'&&event.replyAt<=date(s))resolveInvitation(s,event);
 for(const event of events)if(activeReturn(event)&&date(event.resolved)<date(s))returnVisitor(s,event);
 for(const event of events)if(event.status==='scheduled'&&event.date<=date(s)){
  settle(s,event);
  const guest=s.world.characters[event.guestId];
  if(event.travelCost>0&&!event.noShow&&guest.alive&&!guest.missing&&guest.faction===event.actor&&
     (guest.travel||!s.regions.some(r=>r.id===guest.location&&r.owner===event.actor)))
   event.returnTrip={status:'waiting',cost:0};
 }
 if(s.month!==8||Math.abs(s.year)%3!==0)return;
 for(const actor of Object.keys(s.factions).sort())if(actor!==s.player){plan(s,events,actor);planOutreach(s,events,actor)}
}
