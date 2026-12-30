import {knownRelation} from './treaty-observation.js?v=treaty-observation-1';
import {ROUTES} from './data.js?v=world-main-merge-1';
import {reportedControl,observeBorderControl,observePersonalArrival} from './control-intelligence.js?v=world-main-merge-1';
import {specialistRoles} from './civilization.js';
import {initializeWorld, CHARACTER_CATALOG} from './characters.js?v=world-main-merge-1';
import {personTravelRoute} from './person-travel-route.js';
import {nonMilitaryAccessStatus} from './border-access.js?v=world-main-merge-1';
import {addReport,reportedHealthSubjects,reportedPersonName,apparentAgeRange} from './character-system.js?v=world-main-merge-1';
import {officeOf} from './office-system.js?v=world-main-merge-1';
import {fictionalPortraitKey,portraitSeedFor,portraitStation} from './portrait-registry.js?v=world-main-merge-1';
import {isCompletedMeeting,isDeliveredReport,storedCorrespondentName} from './person-knowledge.js?v=world-main-merge-1';
import {personalGrievance,recordedRefuge,refugeFavor} from './social-obligations.js';

const atWar=(s,a,b)=>a!==b&&s.wars.some(w=>w.includes(a)&&w.includes(b));
// A commander in transit has not arrived in a theater where an audience can occur.
const commandingMarch=(s,id)=>s.armies.some(a=>a.characterId===id&&a.move);
const random=s=>{s.world.intelSeed=(Math.imul(s.world.intelSeed,1664525)+1013904223)>>>0;return s.world.intelSeed/4294967296};
// Silence cannot reveal whether the intended recipient was reachable.
export const audiencePublicStatus=status=>status==='no_contact'?'no_reply':status;
// The request keeps its addressed name. Only a completed, delivered meeting
// may expose the separate name observed when both people actually met.
export function audiencePublicRecord(s,m){
 const delivered=isDeliveredReport(s,{year:m.resolvedYear??m.year,month:m.resolvedMonth??m.month});
 const status=m.status==='pending'||!delivered||m.status==='met'&&!isCompletedMeeting(s,m)?'pending':audiencePublicStatus(m.status);
 const requestName=storedCorrespondentName(m.target,m.reportedName),observed=status==='met'&&Array.isArray(m.observedName)&&m.observedName.length===2&&m.observedName.every(x=>typeof x==='string'&&x.length>0)?storedCorrespondentName(m.target,m.observedName):null;
 return {status,requestName,observedName:observed,remaining:status==='pending'&&m.status==='pending'&&Number.isFinite(m.remaining)?m.remaining:null};
}
const log=(s,en,zh)=>{s.log.unshift({year:s.year,month:s.month,en,zh});s.log=s.log.slice(0,80)};

// Credit reflects the sender's own recent contacts, not the foreign person's
// hidden current allegiance, health, location, or negotiating authority.
export function personalDiplomaticCredit(s,actor,target){
 initializeWorld(s);const now=s.year*12+s.month,latest=new Map();
 for(const meeting of s.meetings){
  const sender=meeting.actor===actor&&meeting.targetFaction===target,recipient=meeting.targetFaction===actor&&meeting.actor===target;
  if(meeting.privateAsylum||(!sender&&!recipient)||!isCompletedMeeting(s,meeting))continue;
  const ownId=sender?meeting.person:meeting.target,otherId=sender?meeting.target:meeting.person;
  const year=meeting.resolvedYear??meeting.year,month=meeting.resolvedMonth??meeting.month,age=now-(year*12+month),own=s.world.characters[ownId];
  if(!Number.isFinite(age)||age<0||age>36||!own?.alive||own.missing||own.faction!==actor)continue;
  // Record what the envoy gained at that meeting, not the target's later trust.
  const key=JSON.stringify([ownId,otherId]),credit=Number.isFinite(meeting.contactCredit)?Math.max(0,Math.min(10,Math.floor(meeting.contactCredit))):1,date=year*12+month,previous=latest.get(key);
  if(!previous||date>previous.date)latest.set(key,{date,credit});
 }
 return Math.max(0,...[...latest.values()].map(x=>x.credit));
}

// Civilian journeys use the campaign theater graph, not precise historical roads.
function quoteJourney(s,id,destination,{purpose='civilian',actor=s.player,maxFare=Infinity}={}){
 initializeWorld(s);const c=s.world.characters[id],owner=actor;
 if(!['civilian','diplomatic','scholarly'].includes(purpose))return {ok:false,reason:'purpose'};
 if(!s.factions[owner]||!c||c.faction!==owner||!c.alive||c.missing||!c.location||c.travel||officeOf(s,owner,id)||['seriously_ill','dying','deceased'].includes(c.health)||s.armies.some(a=>a.characterId===id)||s.markets?.shipments?.some(x=>x.merchantId===id&&['traveling','blocked'].includes(x.status)))return {ok:false,reason:'unavailable'};
 if(purpose==='scholarly'&&!specialistRoles(s,id).includes('scholar'))return {ok:false,reason:'scholar'};
 if(c.location===destination||!s.regions.some(r=>r.id===destination))return {ok:false,reason:'destination'};
 const route=personTravelRoute(s,c,owner,destination,purpose==='scholarly'?'civilian':purpose,maxFare-(purpose==='scholarly'?6:0));if(!route)return {ok:false,reason:'route'};
 const cost=route.cost+(purpose==='scholarly'?6:0),months=route.months+(purpose==='scholarly'?2:0);
 return {ok:true,...route,cost,months,purpose};
}

export function previewPersonTravel(s,id,destination,options={}){
 const quote=quoteJourney(s,id,destination,options);
 if(quote.ok&&s.factions[options.actor??s.player].treasury<quote.cost)return {ok:false,reason:'treasury'};
 return quote;
}

// Each alternative must cost strictly less than the previous one. Keep
// unaffordable fares visible so a player can compare time against cost.
export function personTravelChoices(s,id,destination,purpose='civilian'){
 const choices=[];
 let quote=quoteJourney(s,id,destination,{purpose});
 while(quote.ok){
  choices.push({...quote,affordable:s.factions[s.player].treasury>=quote.cost,
   unconfirmed:quote.legs.filter(leg=>!reportedControl(s,s.player,leg.to)?.owner).map(leg=>leg.to)});
  quote=quoteJourney(s,id,destination,{purpose,maxFare:quote.cost-1});
 }
 return choices;
}

export function startPersonTravel(s,id,destination,{purpose='civilian',actor=s.player,maxFare=Infinity,expected=null}={}){
 const p=previewPersonTravel(s,id,destination,{purpose,actor,maxFare});
 if(!p.ok)return p;
 if(expected&&(expected.cost!==p.cost||expected.months!==p.months||expected.purpose!==p.purpose||
    expected.legs.length!==p.legs.length||p.legs.some((leg,i)=>leg.to!==expected.legs[i].to||
     leg.months!==expected.legs[i].months||leg.sea!==expected.legs[i].sea)))return {ok:false,reason:'changed'};
 s.factions[actor].treasury-=p.cost;
 s.world.characters[id].travel={destination,legs:p.legs,remaining:p.legs[0].months,purpose,...(purpose==='scholarly'?{studyRemaining:2}:{})};
 return p;
}
export function validScholarlyJourneys(s){
 const regions=new Set(s.regions?.map(region=>region.id));
 for(const person of Object.values(s.world?.characters||{})){
  const journey=person?.travel;if(journey?.purpose!=='scholarly'&&journey?.studyRemaining===undefined)continue;
  if(journey?.purpose!=='scholarly'||!regions.has(journey.destination)||!regions.has(person.location)||!Array.isArray(journey.legs)||journey.legs.length>regions.size||!Number.isInteger(journey.studyRemaining)||journey.studyRemaining<1||journey.studyRemaining>2||!Number.isInteger(journey.remaining)||journey.remaining<0||journey.remaining>5)return false;
  if(journey.legs.length===0&&journey.remaining!==0||journey.legs.length>0&&journey.remaining<1)return false;
  let from=person.location;
  for(const leg of journey.legs){
   if(!regions.has(leg?.to)||!Number.isInteger(leg.months)||leg.months<1||leg.months>5||typeof leg.sea!=='boolean'||!ROUTES.some(([a,b,kind])=>((a===from&&b===leg.to)||(b===from&&a===leg.to))&&(kind==='sea')===leg.sea))return false;
   from=leg.to;
  }
  if(from!==journey.destination)return false;
 }
 return true;
}
// An order cannot teleport a traveler back to the last recorded theater. They
// finish the current leg, then halt, unless its controller prevents entry.
export function setJourneyHalt(s,id,halt){
 initializeWorld(s);const c=s.world.characters[id],t=c?.travel;
 if(!c||c.faction!==s.player||!c.alive||c.missing||['seriously_ill','dying','deceased'].includes(c.health)||!t||!Array.isArray(t.legs)||t.legs.length<2||typeof halt!=='boolean')return {ok:false,reason:'unavailable'};
 if(!!t.haltAfterLeg===halt)return {ok:false,reason:'unchanged'};
 t.haltAfterLeg=halt;
 const name=CHARACTER_CATALOG[id]?.name||['A person','一位人物'];
 log(s,halt?`${name[0]} was ordered to stop after the current leg; travel costs are not refunded.`:`${name[0]}'s stop order was withdrawn; the original journey continues.`,halt?`已命${name[1]}完成当前路段后停下；旅费不予退还。`:`已撤回${name[1]}的停下命令，原行程继续。`);
 return {ok:true};
}
export function requestPersonalMeeting(s,id,target,targetFaction){
 initializeWorld(s);const c=s.world.characters[id];
 // Address reported leaders or claimants, even when those reports are stale or wrong.
 // The recipient's actual allegiance is checked only when the request resolves.
 const reported=Object.keys(s.knowledge[s.player]||{}).filter(f=>f!==s.player&&reportedHealthSubjects(s,s.player,f).includes(target));
 const court=targetFaction??(reported.length===1?reported[0]:null);
 if(!c||c.faction!==s.player||!c.alive||c.missing||!c.location||c.travel||commandingMarch(s,id)||['seriously_ill','dying','deceased'].includes(c.health)||!CHARACTER_CATALOG[target]||!court||!reported.includes(court))return {ok:false,reason:'unavailable'};
 if(s.meetings.some(m=>m.person===id&&m.status==='pending'))return {ok:false,reason:'pending'};if(s.factions[s.player].treasury<3)return {ok:false,reason:'treasury'};
 const reportedName=reportedPersonName(s,s.player,court,target)?.name,personName=s.world.dynasties?.catalog?.[id]?.name||CHARACTER_CATALOG[id]?.name;
 s.factions[s.player].treasury-=3;s.meetings.unshift({actor:s.player,person:id,target,targetFaction:court,reportedName,...(Array.isArray(personName)&&personName.length===2?{personName:[...personName]}:{}),location:c.location,status:'pending',remaining:2,year:s.year,month:s.month});return {ok:true};
}
// A forced stop is not a voluntary no-show, even if the road reopens
// or the traveler recovers before the appointment. An ordered halt is different.
function noteForcedStop(s,c){
 const trip=c.travel;
 if(trip?.purpose!=='diplomatic')return;
 const now=s.year*12+s.month;
 const matches=e=>e.status==='scheduled'&&e.venue===trip.destination&&e.date>=now;
 for(const e of s.mail?.events||[]){
  if(matches(e)&&e.participantId===c.id&&e.hostFaction&&e.hostFaction!==s.player)e.journeyInterrupted=true;
 }
 for(const e of s.world.aiSocialGatherings||[]){
  if(matches(e)&&e.travelCost>0&&e.guestId===c.id&&e.actor===c.faction)e.journeyInterrupted=true;
 }
}
function interruptJourney(s,c){
 noteForcedStop(s,c);
 delete c.travel;
 if(c.faction!==s.player)return;
 const name=CHARACTER_CATALOG[c.id]?.name||['A person','一位人物'];
 if(c.missing)log(s,`${name[0]}'s journey ended after contact was lost; their present location is unknown.`,`${name[1]}失联，行程已中止；目前位置不明。`);
 else if(!c.alive||c.health==='deceased')log(s,`${name[0]}'s journey ended following their death in the simulation.`,`${name[1]}在模拟中去世，行程已结束。`);
 else log(s,`${name[0]}'s journey was interrupted by serious illness; the last recorded theater does not establish their exact location.`,`${name[1]}因重病中止行程；最后记录的战区不代表其确切位置。`);
}
export function advancePersonalDiplomacy(s){
 initializeWorld(s);
 for(const c of Object.values(s.world.characters)){
  const t=c.travel;if(!t)continue;
  if(!c.alive||c.missing||['seriously_ill','dying','deceased'].includes(c.health)){interruptJourney(s,c);continue}
  if(t.purpose==='scholarly'&&t.legs?.length===0){
   const host=s.regions.find(region=>region.id===c.location);
   if(!host||!nonMilitaryAccessStatus(s,c.faction,c.location,host.owner,'civilian').allowed){
    delete c.travel;
    if(c.faction===s.player)log(s,'A scholarly study ended when local access was lost.','因当地通行权发生变化，学者考察中止。');
    continue;
   }
   if(--t.studyRemaining>0)continue;
   const site=observePersonalArrival(s,c.faction,c.location,true);
   delete c.travel;
   if(c.faction===s.player)log(s,site?'A scholarly journey documented one local site.':'A scholarly journey ended without a new local finding.',site?'学者考察记录了一处地方地点。':'学者考察结束，没有发现新的地方地点。');
   continue;
  }
  const next=t.legs?.[0],r=s.regions.find(x=>x.id===next?.to);
  if(!r){delete c.travel;continue}
  if(--t.remaining>0)continue;
  if(!nonMilitaryAccessStatus(s,c.faction,next.to,r.owner,t.purpose==='scholarly'?'civilian':t.purpose||'civilian').allowed){
   noteForcedStop(s,c);observeBorderControl(s,c.faction,next.to);delete c.travel;
   if(c.faction===s.player)log(s,'A personal journey stopped on arrival: entry is no longer permitted.','人物抵达途中核实了战区控制与边境政策；因无法安全进入而中止行程。');
   continue;
  }
  c.location=next.to;observePersonalArrival(s,c.faction,next.to);t.legs.shift();
  if(t.haltAfterLeg){delete c.travel;if(c.faction===s.player)log(s,`${CHARACTER_CATALOG[c.id].name[0]} stopped in ${r.name[0]} as ordered.`,`${CHARACTER_CATALOG[c.id].name[1]}按命令在${r.name[1]}停下。`)}
  else if(t.legs.length)t.remaining=t.legs[0].months;
  else if(t.purpose==='scholarly'){t.remaining=0;if(c.faction===s.player)log(s,`${CHARACTER_CATALOG[c.id].name[0]} arrived in ${r.name[0]} and began a two-month study.`,`${CHARACTER_CATALOG[c.id].name[1]}抵达${r.name[1]}，开始为期两个月的考察。`)}
  else{delete c.travel;if(c.faction===s.player)log(s,`${CHARACTER_CATALOG[c.id].name[0]} arrived in ${r.name[0]}.`,`${CHARACTER_CATALOG[c.id].name[1]}抵达${r.name[1]}。`)}
 }
 for(const m of s.meetings){
  if(m.status!=='pending'||--m.remaining>0)continue;
  const a=s.world.characters[m.person],b=s.world.characters[m.target],q=random(s),personKey=[m.person,m.target].sort().join(':'),factionKey=[m.actor,m.targetFaction].sort().join(':'),trust=s.world.personalRelations[personKey]?.trust||0,relations=knownRelation(s,m.targetFaction,m.actor),grievance=personalGrievance(s,m.target,m.person);
  const refuge=recordedRefuge(s,m.actor,m.targetFaction,m.target);
  // Check the recipient's actual status only on arrival. A private audience
  // in exile is no channel to the court the claimant fled.
  const protectedGuest=!!refuge&&b?.asylumHost===m.actor;
  const favor=protectedGuest?refugeFavor(s,refuge,m.person):0;
  const declineLimit=Math.max(.25,Math.min(.7,.45-trust*.002-relations*.001+grievance*.006-favor));
  // Silence is possible regardless of the recipient's hidden condition.

  if(q<.2)m.status='no_reply';
  else if(!a?.alive||a.missing||a.faction!==m.actor||a.travel||commandingMarch(s,m.person)||a.location!==m.location||['seriously_ill','dying','deceased'].includes(a.health)||!b?.alive||b.missing||b.faction!==m.targetFaction||b.travel||commandingMarch(s,m.target)||b.location!==m.location||
          a.asylumHost||((refuge||b.asylumHost)&&!protectedGuest)||atWar(s,m.actor,m.targetFaction))m.status='no_contact';
  else if(q<declineLimit||['seriously_ill','dying','deceased'].includes(b.health)){
   m.status='declined';
   if(protectedGuest)m.privateAsylum=true;
  }
  else{m.status='met';const ownName=s.world.dynasties?.catalog?.[m.person]?.name||CHARACTER_CATALOG[m.person]?.name;if(Array.isArray(ownName)&&ownName.length===2&&ownName.every(x=>typeof x==='string'&&x.trim()))m.observedPersonName=[...ownName];const observed=s.world.dynasties?.catalog?.[m.target]?.name||CHARACTER_CATALOG[m.target]?.name;if(Array.isArray(observed)&&observed.length===2&&observed.every(x=>typeof x==='string'&&x.trim()))m.observedName=[...observed];const portrait=fictionalPortraitKey(s,m.target);if(portrait)m.portraitKey=portrait;else if(s.world.dynasties?.catalog?.[m.target]?.fictional){const person=s.world.characters[m.target];m.portraitSeed=Number.isInteger(person.portraitSeed)?person.portraitSeed:portraitSeedFor(m.target,person,s.world.dynasties.catalog[m.target]);m.portraitFaction=person.faction;m.portraitStation=portraitStation(s,m.target,person)}const rel=s.world.personalRelations[personKey]||{trust:0,meetings:0};rel.trust=Math.min(100,(rel.trust||0)+5);rel.meetings=(rel.meetings||0)+1;rel.lastYear=s.year;rel.lastMonth=s.month;s.world.personalRelations[personKey]=rel;
   if(protectedGuest){
    m.privateAsylum=true;m.contactCredit=0;
    if(favor)m.protectionRemembered=refuge.id;
   }else{
    m.contactCredit=Math.max(0,Math.min(10,Math.floor(rel.trust/5)));
    s.relations[factionKey]=Math.min(100,relations+3);
   }
   const observedIdentity=m.observedName?{peopleNames:{[m.target]:[...m.observedName]},identityObserved:true}:{};addReport(s,m.actor,m.targetFaction,{...observedIdentity,kind:'location',character:m.target,value:m.location,source:'meeting',confidence:'unverified',reliability:'moderate'});const stance=relations<0&&trust<15?'guarded':relations>=30||trust>=15?'receptive':'noncommittal';addReport(s,m.actor,m.targetFaction,{...observedIdentity,kind:'stance',character:m.target,value:stance,source:'meeting',confidence:'unverified',reliability:'low'});const age=apparentAgeRange(m.target,s.year,s);if(age)addReport(s,m.actor,m.targetFaction,{...observedIdentity,kind:'age',character:m.target,value:age,source:'meeting',confidence:'unverified',reliability:'low'});addReport(s,m.actor,m.targetFaction,{...observedIdentity,kind:'health',character:m.target,value:b.health==='wounded'?'wounded':'unknown',source:'meeting',confidence:'unverified',reliability:'low'});const personPortrait=fictionalPortraitKey(s,m.person);if(personPortrait)m.personPortraitKey=personPortrait;else if(s.world.dynasties?.catalog?.[m.person]?.fictional){m.personPortraitSeed=Number.isInteger(a.portraitSeed)?a.portraitSeed:portraitSeedFor(m.person,a,s.world.dynasties.catalog[m.person]);m.personPortraitFaction=a.faction;m.personPortraitStation=portraitStation(s,m.person,a)}
   // A protected visitor cannot file reports with the former court.
   if(!protectedGuest){
   const visitorIdentity=m.observedPersonName?{peopleNames:{[m.person]:[...m.observedPersonName]},identityObserved:true}:{};addReport(s,m.targetFaction,m.actor,{...visitorIdentity,kind:'location',character:m.person,value:m.location,source:'meeting',confidence:'unverified',reliability:'moderate'});const visitorAge=apparentAgeRange(m.person,s.year,s);if(visitorAge)addReport(s,m.targetFaction,m.actor,{...visitorIdentity,kind:'age',character:m.person,value:visitorAge,source:'meeting',confidence:'unverified',reliability:'low'});addReport(s,m.targetFaction,m.actor,{...visitorIdentity,kind:'health',character:m.person,value:a.health==='wounded'?'wounded':'unknown',source:'meeting',confidence:'unverified',reliability:'low'})}
    }
  m.resolvedYear=s.year;m.resolvedMonth=s.month;
  if(m.actor===s.player&&m.status==='met'&&m.privateAsylum){
   log(s,'A private meeting under asylum improved personal trust. State relations did not change.','庇护期间的私人会面增进了个人信任，两国关系不变。');
  }else if(m.actor===s.player){const status=audiencePublicStatus(m.status);log(s,`Personal audience: ${status.replace('_',' ')}.`,({no_reply:'个人会面请求没有收到答复。',declined:'个人会面请求被拒绝。',met:'双方在同一战区举行了个人会面，关系有所改善。'})[status])}
 }
}


