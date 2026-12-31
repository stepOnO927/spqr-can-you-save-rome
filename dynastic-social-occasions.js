import {closeKin} from './social-kinship.js';

// A marching army retains its departure region until the next leg resolves.
// It cannot host a ceremony there while in transit.
export function militaryCeremonyAvailable(state, faction, venue) {
 return state.armies.some(army=>army.owner===faction&&army.region===venue&&army.men>0&&!army.move);
}

// Only dated outcomes may be reported. Earlier saves contain no such record.
export function gatheringActivityResult(event) {
 if(event.status!=='held'||event.privateMeeting)return null;
 if(event.gatheringKind==='religious_festival'&&typeof event.festivalHeld==='boolean')
  return event.festivalHeld?['The officiant led the rites and the community shared a meal.','主祭主持了仪式，民众共享节宴。']:['The public rites and community meal were cancelled.','公共祭仪与节宴取消。'];
 if(event.gatheringKind==='military_ceremony'&&typeof event.militaryCeremonyHeld==='boolean')
  return event.militaryCeremonyHeld?['Military introductions took place.','军中引见已举行。']:['The military ceremony was cancelled.','军中典礼取消。'];
 if(event.gatheringKind==='merchant_audience'&&typeof event.tradeDiscussionHeld==='boolean')
  return event.tradeDiscussionHeld?['The trade discussion took place.','商贸会谈已举行。']:['The trade discussion was cancelled.','商贸会谈取消。'];
 return null;
}

const date=(year,month)=>year*12+month;
const named=value=>Array.isArray(value)&&value.length===2&&value.every(part=>typeof part==='string'&&part.trim());

// An invitation announces a specific officiant, not a transferable office.
// Keep the institution's finances out of both the letter and the calendar.
const mealCost=2;
function willingToHost(o,target,venue){
 return o.region===venue&&o.followers>0&&Number.isFinite(o.wealth)&&o.wealth>=mealCost&&
  (o.relations?.[target]??0)>=-20&&o.leader&&o.council?.includes(o.leader);
}
export function festivalInvitation(s,target,venue,hostId,isPresent,nameOf){
 const o=s.world.religiousInstitutions?.find(row=>willingToHost(row,target,venue)&&row.leader!==hostId&&
  isPresent(row.leader)&&named(row.name)&&named(nameOf(row.leader))&&s.year-s.world.characters[row.leader].birthYear>=16);
 if(!o)return null;
 return {kind:'religious_festival',festival:{institutionId:o.id,officiantId:o.leader},
  reason:[`Religious festival with the ${o.name[0]}`,`与${o.name[1]}共庆宗教节日`],activity:'festival_rites'};
}

export function holdFestival(s,event,target,actor){
 const {institutionId,officiantId}=event.festival||{};
 if(event.status!=='held'||event.privateMeeting||!officiantId||!event.attendedCourtGuests?.includes(officiantId))return false;
 const region=s.regions.find(r=>r.id===event.venue&&r.owner===target);
 const o=s.world.religiousInstitutions?.find(row=>row.id===institutionId);
 if(!region||!o||o.leader!==officiantId||!willingToHost(o,target,event.venue)||
  o.history.some(row=>row.festivalId===event.id))return false;
 o.wealth-=mealCost;
 o.relations[actor]=Math.min(100,(o.relations[actor]||0)+2);
 region.population.satisfaction=Math.min(100,region.population.satisfaction+1);
 o.history.push({action:'festival',festivalId:event.id,authority:officiantId,actor,cost:mealCost,year:s.year,month:s.month});
 o.history=o.history.slice(-30);
 return true;
}
const recent=(eventDate,year,month)=>Number.isInteger(year)&&Number.isInteger(month)&&month>=1&&month<=12&&eventDate-date(year,month)>=0&&eventDate-date(year,month)<=12;

// A wedding or funeral must arise from an actual dated family event. The
// invitation can be sent only while a ceremony remains feasible at its venue.
export function dynasticSocialOccasion(s,target,venue,hostId,eventDate,isPresent,nameOf){
 const marriages=(s.world.dynasties?.marriages||[]).filter(row=>row?.simulated===true&&recent(eventDate,row.year,row.month)&&
  row.a!==row.b&&[row.a,row.b].every(id=>s.world.characters[id]?.faction===target&&isPresent(id)&&named(nameOf(id)))&&
  s.world.characters[row.a].spouse===row.b&&s.world.characters[row.b].spouse===row.a)
  .sort((a,b)=>date(b.year,b.month)-date(a.year,a.month)||a.a.localeCompare(b.a)||a.b.localeCompare(b.b));
 if(marriages.length){const {a,b}=marriages[0];return {kind:'wedding',reason:['Wedding gathering for a newly married couple','新婚夫妇的婚礼聚会'],activity:'wedding_greetings',coupleIds:[a,b]}}
 const deaths=Object.values(s.world.characters).filter(person=>person&&person.faction===target&&person.id!==hostId&&person.alive===false&&person.location===venue&&
  recent(eventDate,person.deathYear,person.deathMonth)&&closeKin(s,hostId,person.id)&&named(nameOf(person.id)))
  .sort((a,b)=>date(b.deathYear,b.deathMonth)-date(a.deathYear,a.deathMonth)||a.id.localeCompare(b.id));
 if(deaths.length){const honoreeId=deaths[0].id;return {kind:'funeral',reason:[`Memorial for ${nameOf(honoreeId)[0]}`.slice(0,100),`纪念${nameOf(honoreeId)[1]}的葬礼`.slice(0,100)],activity:'memorial_observance',honoreeId,honoreeName:[...nameOf(honoreeId)]}}
 return null;
}

export function weddingStillValid(s,coupleIds,target,isPresent){
 if(!Array.isArray(coupleIds)||coupleIds.length!==2||coupleIds[0]===coupleIds[1])return false;
 const [a,b]=coupleIds;
 return [a,b].every(id=>s.world.characters[id]?.faction===target&&isPresent(id))&&
  s.world.characters[a].spouse===b&&s.world.characters[b].spouse===a&&
  (s.world.dynasties?.marriages||[]).some(row=>row.a===a&&row.b===b||row.a===b&&row.b===a);
}

export function funeralStillValid(s,honoreeId,hostId,venue,target){
 const person=s.world.characters[honoreeId];
 return !!(person&&person.faction===target&&person.alive===false&&person.location===venue&&
  Number.isInteger(person.deathYear)&&Number.isInteger(person.deathMonth)&&closeKin(s,hostId,honoreeId));
}
