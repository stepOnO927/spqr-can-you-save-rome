import {closeKin} from './social-kinship.js';

const date=(year,month)=>year*12+month;
const named=value=>Array.isArray(value)&&value.length===2&&value.every(part=>typeof part==='string'&&part.trim());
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
