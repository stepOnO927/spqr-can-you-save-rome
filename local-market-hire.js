// A council can recommend a clerk from its market after an actual delivery.
// The local ruler and officers stay in place. No second character registry:
// a recruit enters the ordinary dynasty, talent and office systems on arrival.
import {ROUTES} from './data.js?v=world-main-merge-1';
import {localClerkProfile} from './local-generation.js?v=world-main-merge-1';
import {localRulerKnown} from './local-discovery.js?v=world-main-merge-1';
import {nonMilitaryAccessStatus} from './border-access.js?v=world-main-merge-1';
import {createFictionalPerson} from './dynasties.js?v=world-main-merge-1';
import {quoteControlReport,reportedControl} from './control-intelligence.js?v=world-main-merge-1';
import {sendLetter} from './epistulae.js?v=world-main-merge-1';

const date=s=>s.year*12+s.month;
const eligible=e=>['city_state','tribe','microstate'].includes(e?.type);
const site=(s,id)=>s.regions.flatMap(r=>r.localEntities||[]).find(e=>e.id===id);
const cost=8;
const term=2;

export function recordMarketIntroduction(s,e,actor){
 if(!eligible(e)||!s.factions[actor]||e.id===actor||e.marketHire?.personId)return;
 const book=e.marketHire??={contacts:{}};
 book.contacts[actor]=date(s);
 // This is a seeded local identity, independent of the diplomacy roll.
 book.clerk??=localClerkProfile(s.world?.localGeneration?.seed??e.seed,e,s.year);
}

function itinerary(s,e,actor){
 const region=s.regions.find(r=>r.id===e.theater);
 if(region?.owner===actor)return {route:[e.theater],months:term,cost};
 // The request originates at the market. Only the escort back to the nearest
 // owned territory is charged in addition to the local two-month audience.
 const path=quoteControlReport(s,e.theater,actor);
 if(!path.ok||!path.route.every(id=>{
  const owner=reportedControl(s,actor,id)?.owner??null;
  return nonMilitaryAccessStatus(s,actor,id,owner,'civilian').allowed;
 }))return null;
 return {route:[...path.route].reverse(),months:term+(path.months-2)/2,cost:cost+(path.cost-3)/2};
}

export function marketHireQuote(s,id,actor=s.player){
 const e=site(s,id),t=date(s);
 if(!eligible(e)||!s.factions[actor]||actor===id||!localRulerKnown(s,actor,e))return {ok:false,reason:'unknown'};
 const book=e.marketHire;
 const fail=reason=>({ok:false,reason});
 if(book?.personId&&book.actor===actor)return {ok:false,reason:'recruited',personId:book.personId};
 if(book?.mission?.actor===actor)return {ok:false,reason:'travel',remaining:book.mission.remaining};
 if(!(e.tradeRights?.[actor]>t))return fail('trade');
 if(!book?.clerk||!Number.isInteger(book.contacts?.[actor])||book.contacts[actor]>t||book.contacts[actor]<e.tradeRights[actor]-24)return fail('delivery');
 if(!(e.access?.[actor]>t||e.overlord===actor))return fail('passage');
 const trip=itinerary(s,e,actor);
 if(!trip)return fail('route');
 if(e.tradeRights[actor]<=t+trip.months||e.overlord!==actor&&e.access[actor]<=t+trip.months)return fail('expiring');
 if(book.personId||book.mission||s.year-book.clerk.birthYear>=65)return fail('unavailable');
 const last=book.replies?.[actor];
 if(last&&t-last.at<12)return {ok:false,reason:'cooldown',remaining:12-(t-last.at)};
 if(s.factions[actor].treasury<trip.cost)return {...fail('resources'),cost:trip.cost};
 return {ok:true,...trip,clerk:{name:[...book.clerk.name],birthYear:book.clerk.birthYear,skill:book.clerk.skill}};
}

export function inviteMarketClerk(s,id,actor=s.player){
 const quote=marketHireQuote(s,id,actor);
 if(!quote.ok)return quote;
 const e=site(s,id);
 s.factions[actor].treasury-=quote.cost;
 if(s.localCampaign?.id===actor)site(s,actor).treasury=s.factions[actor].treasury;
 e.marketHire.mission={actor,sent:date(s),last:date(s),remaining:quote.months,route:quote.route,cost:quote.cost};
 return {ok:true,cost:quote.cost,months:quote.months};
}

function register(s,e,region,actor){
 const book=e.marketHire,clerk=book.clerk;
 const id=createFictionalPerson(s,{faction:actor,location:book.mission.route.at(-1),homeland:region.id,
  name:[...clerk.name],sex:'unknown',birthYear:clerk.birthYear,personalitySeed:clerk.seed,
  ambition:clerk.ambition,origin:'institution_recruit',
  culture:[region.name[0]+' (simulation)',region.name[1]+'（模拟）'],
  role:['Market clerk nominated by '+e.name[0]+' (fictional)',e.name[1]+'举荐的市吏（虚构）']});
 const person=s.world.characters[id];
 person.localOrigin=e.id;person.education=40+clerk.skill*9;person.loyalty=55+clerk.skill*3;
 const talent={id,actor,regionId:region.id,field:'provincial',found:{year:s.year,month:s.month},source:'local market nomination'};
 (s.world.localCareerTalents??=[]).push(talent);
 if(s.world.cursus)(s.world.cursus.talents??=[]).push({...talent});
 book.personId=id;book.actor=actor;
}

// An absent ledger is normal in older campaigns. Never manufacture a
// delivery, a mission or a recruit when an old world is loaded.
export function validMarketHire(s,e){
 const b=e.marketHire;
 if(b===undefined)return true;
 const t=date(s),c=b?.clerk,m=b?.mission;
 if(!eligible(e)||!Array.isArray(c?.name)||c.name.length!==2||!c.name.every(v=>typeof v==='string'&&v.trim())||
  !Number.isInteger(c.seed)||c.seed<0||c.seed>0xffffffff||!Number.isInteger(c.birthYear)||c.birthYear>s.year-25||
  !Number.isInteger(c.skill)||c.skill<1||c.skill>5||!Number.isInteger(c.ambition)||c.ambition<25||c.ambition>80)return false;
 if(!b.contacts||typeof b.contacts!=='object'||Array.isArray(b.contacts)||!Object.keys(b.contacts).length||
  Object.entries(b.contacts).some(([id,at])=>!id||!Number.isInteger(at)||at>t))return false;
 if(m&&(!s.factions[m.actor]||b.personId||!Number.isInteger(b.contacts[m.actor])||!Number.isInteger(m.sent)||!Number.isInteger(m.last)||
  m.sent>m.last||m.last>t||!Number.isInteger(m.remaining)||m.remaining<1||!Number.isInteger(m.cost)||m.cost<cost||
  !Array.isArray(m.route)||m.route[0]!==e.theater||new Set(m.route).size!==m.route.length||
  !m.route.every((id,i)=>s.regions.some(r=>r.id===id)&&(!i||ROUTES.some(([a,b])=>
    a===id&&b===m.route[i-1]||b===id&&a===m.route[i-1])))))return false;
 if(b.replies&&Object.entries(b.replies).some(([actor,r])=>!Number.isInteger(r?.at)||r.at>t||
   !['refused','accepted','interrupted'].includes(r.outcome)||r.outcome==='accepted'&&(!b.personId||actor!==b.actor)))return false;
 if(!b.personId)return !b.actor;
 return b.replies?.[b.actor]?.outcome==='accepted'&&s.world?.characters?.[b.personId]?.localOrigin===e.id&&
  s.world?.localCareerTalents?.filter(x=>x.id===b.personId&&x.actor===b.actor&&x.source==='local market nomination').length===1;
}

export function advanceMarketHire(s,e,region,tradeOpen,roll){
 const book=e.marketHire,m=book?.mission,t=date(s);
 if(!m||m.last>=t)return;
 if(!s.factions[m.actor]){delete book.mission;return}
 if(!validMarketHire(s,e))return;
 const {actor}=m;
 // Use actual borders only when resolving travel, never for a remote preview.
 // A closure during any month interrupts the journey even if it reopens.
 m.last=t;
 const valid=eligible(e)&&s.factions[actor]&&!book.personId&&book.clerk&&
  e.controller===e.id&&!e.siege&&(!e.overlord||e.overlord===actor)&&
  e.tradeRights?.[actor]>t&&(e.access?.[actor]>t||e.overlord===actor)&&
  tradeOpen(s,e,actor)&&s.regions.some(r=>r.id===m.route.at(-1)&&r.owner===actor)&&
  m.route.every(id=>nonMilitaryAccessStatus(s,actor,id,undefined,'civilian').allowed&&nonMilitaryAccessStatus(s,actor,id,undefined,'commercial').allowed);
 if(!valid)m.interrupted=true;
 if(--m.remaining>0)return;
 const personality=e.ruler?.personality;
 const chance=.62+(e.overlord===actor ? .12 : 0)+(personality==='pragmatic' ? .1 : personality==='cautious' ? -.1 : 0)
  -(e.strategy||2)*.03+(book.clerk.ambition-50)/500;
 const outcome=m.interrupted?'interrupted':roll(e)<chance?'accepted':'refused';
 if(outcome==='accepted')register(s,e,region,actor);
 delete book.mission;
 (book.replies??={})[actor]={outcome,at:t};
 if(actor!==s.player)return;
 const message=outcome==='accepted'
  ?[book.clerk.name[0]+' has arrived for service. The council retains its officers and land.',book.clerk.name[1]+'已抵达本方领地。地方原有官员和领地归属不变。']
  :outcome==='refused'?['The council declined the nomination. You may ask again in a year.','地方议事会拒绝举荐。一年后可以再议。']
  :['The journey was interrupted. Check local agreements and travel conditions before trying again in a year.','旅途受阻。请核对地方协定与通行条件，一年后可以再议。'];
 const subject=['Market nomination · '+e.name[0],'地方举荐 · '+e.name[1]];
 const letter=sendLetter(s,{senderFaction:actor,senderInstitution:actor,recipient:actor,category:'government',source:region.id,priority:'routine',subject,
  body:[message[0]+' The escort spent '+m.cost+' treasury.',message[1]+'护送已花费 '+m.cost+' 国库。'],options:['acknowledge'],
  eventId:'market-hire:'+e.id+':'+m.sent,context:{kind:'market_hire',polityId:e.id,outcome}});
 if(letter.ok){letter.letter.arrival=t;letter.letter.delivery='received'}
}
