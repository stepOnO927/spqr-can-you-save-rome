import {previewPersonTravel,startPersonTravel} from './personal-diplomacy.js?v=world-main-merge-1';
import {reportedControl} from './control-intelligence.js?v=world-main-merge-1';
import {nonMilitaryAccessStatus} from './border-access.js?v=world-main-merge-1';
import {knownRelation} from './treaty-observation.js?v=treaty-observation-1';
import {rememberPersonalEvent} from './political-memory.js?v=world-main-merge-1';
import {CHARACTER_CATALOG} from './characters.js?v=world-main-merge-1';
import {visiblePersonName} from './person-knowledge.js?v=world-main-merge-1';

const date=s=>s.year*12+s.month;
const pair=(a,b)=>[a,b].sort().join(':');
const atWar=(s,a,b)=>s.wars.some(w=>w.includes(a)&&w.includes(b));
const name=(s,id)=>s.world.dynasties?.catalog?.[id]?.name||CHARACTER_CATALOG[id]?.name;
const validName=value=>Array.isArray(value)&&value.length===2&&value.every(part=>typeof part==='string'&&part.trim()&&part.length<=100);
const guests=(s,actor)=>[...new Set([...(s.world.leadership?.[actor]||[]),...Object.values(s.world.characters).filter(person=>person.faction===actor&&!person.institutionalOnly).map(person=>person.id)])];
const receptionReason=['Reception of a foreign envoy','接待外国使节的王廷聚会'];
const receptionActivities=['personal_audience','court_introductions'];
const courtGuests=(s,target,venue,hostId,guestId)=>guests(s,target).filter(id=>id!==hostId&&id!==guestId&&present(s,id,venue,target)&&validName(name(s,id))).slice(0,2).map(id=>({id,name:[...name(s,id)]}));
const present=(s,id,venue,faction)=>{
 const person=s.world.characters[id];
 return !!(person?.alive&&!person.missing&&!person.travel&&person.faction===faction&&person.location===venue&&
  !['seriously_ill','dying','deceased','incapacitated'].includes(person.health)&&
  !s.armies.some(army=>army.characterId===id&&army.move));
};

export function initializeAiSocialGatherings(s){
 const events=s.world.aiSocialGatherings;
 if(events==null){s.world.aiSocialGatherings=[];return s.world.aiSocialGatherings}
 if(!Array.isArray(events)||events.length>2000||events.some(event=>!event||typeof event.id!=='string'||!event.id.startsWith('ai-gathering:')||event.id.length>180||
  event.actor===s.player||event.target===s.player||event.actor===event.target||
  !s.factions[event.actor]||!s.factions[event.target]||!s.world.characters[event.hostId]||!s.world.characters[event.guestId]||
  !s.regions.some(region=>region.id===event.venue)||!validName(event.hostName)||!validName(event.guestName)||
  !Number.isInteger(event.date)||!Number.isInteger(event.sentYear)||event.date<=event.sentYear*12+event.sentMonth||
  !Number.isInteger(event.sentMonth)||event.sentMonth<1||event.sentMonth>12||!['inviting','scheduled','held','missed','declined','lapsed'].includes(event.status)||
  !Number.isFinite(event.travelCost)||event.travelCost<0||
  (event.status==='inviting'&&(!Number.isInteger(event.replyAt)||event.replyAt<=event.sentYear*12+event.sentMonth||event.replyAt>=event.date||event.travelCost!==0))||
  (event.invitationCost!=null&&(!Number.isFinite(event.invitationCost)||event.invitationCost<0))||
  (event.reason!=null&&!validName(event.reason))||
  (event.activities!=null&&(!Array.isArray(event.activities)||event.activities.length>2||event.activities.some(activity=>!receptionActivities.includes(activity))))||
  (event.mapMarker!=null&&event.mapMarker!==event.venue)||
  (event.courtGuests!=null&&(!Array.isArray(event.courtGuests)||event.courtGuests.length>2||event.courtGuests.some(row=>!row||!s.world.characters[row.id]||!validName(row.name))))||
  (event.attendedCourtGuests!=null&&(!Array.isArray(event.attendedCourtGuests)||event.attendedCourtGuests.length>2||event.attendedCourtGuests.some(id=>!event.courtGuests?.some(row=>row.id===id))))||
  (event.completedActivities!=null&&(!Array.isArray(event.completedActivities)||event.completedActivities.some(activity=>!receptionActivities.includes(activity))))||
  (event.outcome!=null&&(!Number.isInteger(event.outcome.relationDelta)||event.outcome.relationDelta<0||event.outcome.relationDelta>1||!Number.isInteger(event.outcome.personalMeetings)||event.outcome.personalMeetings<1||event.outcome.personalMeetings>3))))throw new Error('Invalid AI gathering ledger');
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
 if(!held)return;
 s.factions[event.target].treasury-=2;s.factions[event.target].food-=1;
 event.attendedCourtGuests=(event.courtGuests||[]).filter(row=>present(s,row.id,event.venue,event.target)).map(row=>row.id);
 event.completedActivities=['personal_audience',...(event.attendedCourtGuests.length?['court_introductions']:[])];
 event.outcome={relationDelta:1,personalMeetings:1+event.attendedCourtGuests.length};
 const key=pair(event.hostId,event.guestId),bond=s.world.personalRelations[key]||{trust:0,meetings:0};
 bond.trust=Math.max(-100,Math.min(100,(bond.trust||0)+2));bond.meetings=(bond.meetings||0)+1;
 bond.lastYear=s.year;bond.lastMonth=s.month;s.world.personalRelations[key]=bond;
 const diplomatic=pair(event.actor,event.target);s.relations[diplomatic]=Math.max(-100,Math.min(100,(s.relations[diplomatic]||0)+1));
 rememberPersonalEvent(s,event.hostId,event.actor,'shared_gathering',1);
 rememberPersonalEvent(s,event.guestId,event.target,'shared_gathering',1);
 for(const id of event.attendedCourtGuests){
  const other=pair(id,event.guestId),tie=s.world.personalRelations[other]||{trust:0,meetings:0};
  tie.trust=Math.max(-100,Math.min(100,(tie.trust||0)+1));tie.meetings=(tie.meetings||0)+1;
  tie.lastYear=s.year;tie.lastMonth=s.month;s.world.personalRelations[other]=tie;
  rememberPersonalEvent(s,id,event.actor,'shared_gathering',1);
 }
 const contact=s.world.cursus?.contacts?.findLast(row=>row.actor===event.actor&&row.target===event.target&&row.id===event.hostId&&row.status==='open');
 if(contact){contact.relationship||={trust:contact.trust||0};contact.relationship.diplomaticSympathy=Math.min(100,(contact.relationship.diplomaticSympathy||0)+4)}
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
  const venues=s.regions.filter(region=>reportedControl(s,actor,region.id)?.owner===contact.target).map(region=>region.id);
  for(const venue of new Set(venues)){
   if(!s.regions.some(region=>region.id===venue))continue;
   for(const guestId of guests(s,actor)){
    const guestName=name(s,guestId);if(!validName(guestName))continue;
    const route=previewPersonTravel(s,guestId,venue,{actor,purpose:'diplomatic'});
    if(!route.ok||court.treasury<route.cost+4)continue;
    const sent=startPersonTravel(s,guestId,venue,{actor,purpose:'diplomatic'});
    if(!sent.ok)continue;
    events.push({id:`ai-gathering:${s.year}:${actor}:${contact.target}:${contact.id}`,actor,target:contact.target,hostId:contact.id,guestId,
     hostName:[...hostName],guestName:[...guestName],
     venue,mapMarker:venue,reason:[...receptionReason],activities:[...receptionActivities],courtGuests:courtGuests(s,contact.target,venue,contact.id,guestId),
     date:date(s)+sent.months+2,travelCost:sent.cost,sentYear:s.year,sentMonth:s.month,status:'scheduled'});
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
     const guestName=name(s,guestId),route=validName(guestName)&&previewPersonTravel(s,guestId,venue,{actor,purpose:'diplomatic'});
     if(!route?.ok||court.treasury<route.cost+6)continue;
     court.treasury-=2;
     events.push({id:`ai-gathering:${s.year}:${actor}:${target}:${hostId}`,actor,target,hostId,guestId,hostName:[...hostName],guestName:[...guestName],venue,mapMarker:venue,
      reason:[...receptionReason],activities:[...receptionActivities],courtGuests:[],
      sentYear:s.year,sentMonth:s.month,replyAt:date(s)+2,date:date(s)+route.months+6,status:'inviting',invitationCost:2,travelCost:0});
     return;
    }
   }
  }
 }
}

function resolveInvitation(s,event){
 const host=s.world.characters[event.hostId],court=s.factions[event.actor],venue=host?.location;
 const reached=host?.alive&&!host.missing&&host.faction===event.target&&venue&&
  reportedControl(s,event.actor,venue)?.owner===event.target&&present(s,event.hostId,venue,event.target);
 if(!reached){event.status='lapsed';event.resolved={year:s.year,month:s.month};return}
 const willing=!atWar(s,event.actor,event.target)&&knownRelation(s,event.target,event.actor)>=0&&
  s.factions[event.target]?.stability>=30&&s.factions[event.target].treasury>=2&&s.factions[event.target].food>=1;
 if(!willing){event.status='declined';event.resolved={year:s.year,month:s.month};return}
 const route=previewPersonTravel(s,event.guestId,venue,{actor:event.actor,purpose:'diplomatic'});
 if(!route.ok||court.treasury<route.cost+4){event.status='lapsed';event.resolved={year:s.year,month:s.month};return}
 const sent=startPersonTravel(s,event.guestId,venue,{actor:event.actor,purpose:'diplomatic'});
 if(!sent.ok){event.status='lapsed';event.resolved={year:s.year,month:s.month};return}
 event.status='scheduled';event.venue=venue;event.mapMarker=venue;event.courtGuests=courtGuests(s,event.target,venue,event.hostId,event.guestId);
 event.date=date(s)+sent.months+2;event.travelCost=sent.cost;
}

// Only AI courts with their own open contacts, reported destination and paid legal
// travel can hold these meetings. The player learns nothing from this ledger.
export function advanceAiSocialGatherings(s){
 const events=initializeAiSocialGatherings(s);
 for(const event of events)if(event.status==='inviting'&&event.replyAt<=date(s))resolveInvitation(s,event);
 for(const event of events)if(event.status==='scheduled'&&event.date<=date(s))settle(s,event);
 if(s.month!==8||Math.abs(s.year)%3!==0)return;
 for(const actor of Object.keys(s.factions).sort())if(actor!==s.player){plan(s,events,actor);planOutreach(s,events,actor)}
}
