// A municipal council can make a local truce. It cannot sign for a state.
const date=s=>s.year*12+s.month;
const revision=r=>r.controlRevision||0;
const atWar=(s,a,b)=>s.wars.some(w=>w.includes(a)&&w.includes(b));
const war=(s,a,b)=>s.world.warGenerations?.[[a,b].sort().join(':')]||0;
const validSides=(s,r,t,actor)=>t.type==='roman_town'&&t.theater===r.id&&r.owner===actor&&
 actor!==t.controller&&t.controller===t.legalSovereign&&s.factions[actor]&&s.factions[t.controller]&&
 atWar(s,actor,t.controller)&&!t.pending&&!t.siege;
const current=(s,r,t,c)=>c&&validSides(s,r,t,c.actor)&&c.controller===t.controller&&
 revision(r)===c.revision&&war(s,c.actor,c.controller)===c.war;

export function localTruce(s,r,t){
 const c=t?.relief;
 return !!(r&&c?.status==='active'&&date(s)<c.until&&current(s,r,t,c));
}
export function reliefQuote(s,r,t,actor=s.player){
 if(!r||!t||!['caesar','senate'].includes(actor)||!r.localEntities?.includes(t)||!s.regions.includes(r)||!validSides(s,r,t,actor))return {ok:false,reason:'unavailable'};
 const c=t.relief;
 if(c?.status==='pending'||localTruce(s,r,t))return {ok:false,reason:'busy'};
 if(c?.actor===actor&&date(s)<c.sent+6)return {ok:false,reason:'cooldown'};
 if(s.factions[actor].treasury<2||s.factions[actor].food<4)return {ok:false,reason:'resources'};
 return {ok:true,treasury:2,food:4,months:2,duration:12};
}
export function offerRelief(s,r,t,actor=s.player){
 const q=reliefQuote(s,r,t,actor);
 if(!q.ok)return q;
 const f=s.factions[actor];
 f.treasury-=q.treasury;f.food-=q.food;
 t.relief={actor,controller:t.controller,sent:date(s),revision:revision(r),war:war(s,actor,t.controller),status:'pending'};
 return q;
}
export function considerRelief(s,actor){
 const f=s.factions[actor];
 if(!['caesar','senate'].includes(actor)||!['hard','expert'].includes(s.difficulty)||s.month%3!==1||!f||f.treasury<14||f.food<24)return false;
 const choices=[];
 for(const r of s.regions){
  if(r.owner!==actor||r.loyalty>=75)continue;
  for(const t of r.localEntities||[]){
   if(!reliefQuote(s,r,t,actor).ok)continue;
   // A strong garrison already has the option to seek submission.
   if(s.armies.some(a=>a.owner===actor&&a.region===r.id&&!a.move&&a.men>=Math.max(1000,t.militia)))continue;
   choices.push({r,t});
  }
 }
 const first=choices.sort((a,b)=>a.r.loyalty-b.r.loyalty||a.t.id.localeCompare(b.t.id))[0];
 return !!first&&offerRelief(s,first.r,first.t,actor).ok;
}
function notify(s,r,t,c,sendLetter){
 if(!sendLetter||![c.actor,c.controller].includes(s.player))return;
 const text={
  active:['The council received four food. The occupier pledges twelve months without siege or demands for submission. The town keeps its militia, allegiance and title.','议事会收下四粮。占领方承诺十二个月内不围城、不要求归降。城镇保留守军、效忠对象和法理归属。'],
  refused:['The council declined the offer. Four food returned to the sender.','议事会拒绝了提议，四粮退还派遣方。'],
  cancelled:['Conditions changed before delivery. Four food returned to the sender.','送达前局势改变，四粮退还派遣方。'],
  broken:['The local truce ended early after conditions changed.','局势改变，地方停战提前结束。'],
  expired:['The twelve-month municipal truce has expired.','十二个月的地方停战已期满。']
 }[c.status];
 const {letter}=sendLetter(s,{senderInstitution:s.player,senderFaction:s.player,recipient:s.player,source:r.id,category:'government',
  subject:[t.name[0]+' · Council report',t.name[1]+' · 地方议事会报告'],body:text,options:['acknowledge'],
  eventId:'town-relief:'+t.id+':'+c.sent+':'+c.status,context:{kind:'town_relief',polityId:t.id,outcome:c.status}});
 // A two-month negotiation includes the return of the field report.
 if(letter){letter.arrival=date(s);letter.delivery='received'}
}
export function advanceRelief(s,r,t,sendLetter){
 const c=t.relief,now=date(s);
 if(!c||!['pending','active'].includes(c.status))return;
 if(c.status==='active'){
  if(!current(s,r,t,c))c.status='broken';
  else if(now>=c.until)c.status='expired';
  else return;
 }else{
  if(!current(s,r,t,c))c.status='cancelled';
  else if(now<c.sent+2)return;
  else{
   // Resolve against local reserves and troops on arrival, never for an AI preview.
   const relief=s.armies.some(a=>a.owner===t.controller&&a.region===r.id&&!a.move&&a.men>=t.militia);
   const chance=.55+(t.food<9?.2:0)+(r.loyalty<40?.05:0)-(relief?.3:0);
   t.seed=(Math.imul(t.seed,1664525)+1013904223)>>>0;
   c.status=t.seed/4294967296<chance?'active':'refused';
  }
  if(c.status==='active'){
   c.until=c.sent+14;t.food+=4;
  }else if(s.factions[c.actor])s.factions[c.actor].food+=4;
 }
 notify(s,r,t,c,sendLetter);
}
// Campaign movement, diplomacy or occupation can change after local production.
export function reconcileRelief(s,sendLetter){
 for(const r of s.regions)for(const t of r.localEntities||[]){
  const c=t.relief;
  if(c&&['pending','active'].includes(c.status)&&!current(s,r,t,c))advanceRelief(s,r,t,sendLetter);
 }
}
export function validateRelief(s){
 for(const r of s.regions)for(const t of r.localEntities||[]){
  const c=t.relief;
  if(c===undefined)continue;
  if(!c||Array.isArray(c)||t.type!=='roman_town'||t.theater!==r.id||!['caesar','senate'].includes(c.actor)||
    typeof c.controller!=='string'||c.controller===c.actor||!Object.hasOwn(s.factions,c.controller)||
    !Number.isSafeInteger(c.sent)||c.sent>date(s)||![c.war,c.revision].every(n=>Number.isSafeInteger(n)&&n>=0)||
    !['pending','active','refused','cancelled','expired','broken'].includes(c.status))return false;
  if(c.status==='pending'&&(date(s)-c.sent>2||c.until!==undefined))return false;
  if(['pending','active'].includes(c.status)&&!current(s,r,t,c))return false;
  if(c.status==='active'&&(!Number.isSafeInteger(c.until)||c.until!==c.sent+14||c.until>date(s)+12||c.until<=date(s)))return false;
 }
 return true;
}
