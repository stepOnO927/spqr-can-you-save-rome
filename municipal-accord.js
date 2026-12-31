// A district peace treaty does not convey the towns inside it. Recognition
// requires a vote of each council and a separate release by its sovereign.
import {FACTIONS} from './data.js?v=world-main-merge-1';
import {hasDiplomaticSeat} from './political-seat.js';
import {rememberPoliticalEvent} from './political-memory.js?v=world-main-merge-1';

const now=s=>s.year*12+s.month;
const date=s=>({year:s.year,month:s.month});
const pair=(a,b)=>[a,b].sort().join(':');
const romans=['caesar','senate'];
const phases=['council','outbound','decision','return'];
const done=['concluded','council_refused','refused','unanswered','lapsed'];
const active=c=>phases.includes(c?.phase);
const terms=Object.freeze({fee:2,indemnity:8,grant:4,food:4});
const cost=terms.fee+terms.indemnity+terms.grant;
const succession=(s,id)=>s.world.dynasticGenerations?.[id]||0;
const war=(s,a,b)=>s.world.warGenerations?.[pair(a,b)]||0;
const signature=r=>r.titleTreaty.year*12+r.titleTreaty.month;
function eligible(s,r,t,actor,holder){
 return romans.includes(actor)&&romans.includes(holder)&&actor!==holder&&
  t?.type==='roman_town'&&t.theater===r?.id&&r.owner===actor&&r.legalSovereign===actor&&
  r.administrativeStatus==='integrated'&&r.titleTreaty?.from===holder&&r.titleTreaty.to===actor&&
  Number.isInteger(r.titleTreaty.year)&&r.titleTreaty.month>=1&&r.titleTreaty.month<=12&&signature(r)<=now(s)&&
  t.legalSovereign===holder&&[actor,holder].includes(t.controller)&&!t.overlord&&!t.pending&&!t.siege&&
  !t.administrationProject&&!t.foothold&&!s.armies.some(a=>a.siege?.region===r.id)&&
  !s.wars.some(w=>w.includes(actor)&&w.includes(holder))&&
  hasDiplomaticSeat(s,actor)&&hasDiplomaticSeat(s,holder);
}
function current(s,r,t,c){
 return eligible(s,r,t,c.actor,c.holder)&&t.controller===c.controller&&
  c.revision===(r.controlRevision||0)&&c.treaty===signature(r)&&c.war===war(s,c.actor,c.holder)&&
  c.actorGeneration===succession(s,c.actor)&&c.holderGeneration===succession(s,c.holder);
}

export function municipalQuote(s,r,t,actor=s.player){
 const holder=t?.legalSovereign;
 if(!t||!r?.localEntities?.includes(t)||!s.regions.includes(r)||!eligible(s,r,t,actor,holder))return {ok:false,reason:'unavailable'};
 const c=t.municipalAccord;
 if(active(c))return {ok:false,reason:'pending'};
 if(c&&now(s)<c.closed+12)return {ok:false,reason:'cooldown',months:c.closed+12-now(s)};
 if(r.localEntities.some(site=>active(site.municipalAccord)))return {ok:false,reason:'district_busy'};
 if(!(s.factions[actor].treasury>=cost&&s.factions[actor].food>=terms.food))return {ok:false,reason:'resources'};
 return {ok:true,...terms,treasury:cost,holder};
}
export function proposeMunicipalAccord(s,r,t,actor=s.player){
 const q=municipalQuote(s,r,t,actor);
 if(!q.ok)return q;
 const f=s.factions[actor],holder=q.holder;
 f.treasury-=cost;f.food-=terms.food;
 t.municipalAccord={actor,holder,town:t.id,district:r.id,controller:t.controller,revision:r.controlRevision||0,
  treaty:signature(r),war:war(s,actor,holder),actorGeneration:succession(s,actor),
  holderGeneration:succession(s,holder),phase:'council',sent:now(s)};
 return q;
}
export function considerMunicipalAccord(s,actor){
 if(!romans.includes(actor)||s.factions[actor].food<terms.food+20||
  s.factions[actor].treasury<cost+24||s.regions.some(r=>r.localEntities?.some(t=>
   active(t.municipalAccord)&&t.municipalAccord.actor===actor)))return false;
 const candidates=[];
 for(const r of s.regions){
  if(r.owner!==actor||!r.titleTreaty)continue;
  for(const t of r.localEntities||[])if(municipalQuote(s,r,t,actor).ok)candidates.push({r,t});
 }
 // Settle a divided tax district first, then prefer a stable district.
 const score=({r,t})=>(t.controller===actor?0:(t.fiscalWeight??1)*100)+r.loyalty;
 const [pick]=candidates.sort((a,b)=>score(b)-score(a)||a.t.id.localeCompare(b.t.id));
 return !!pick&&proposeMunicipalAccord(s,pick.r,pick.t,actor).ok;
}

const roll=t=>((t.seed=(Math.imul(t.seed,1664525)+1013904223)>>>0)/4294967296);
const chance=p=>Math.max(.1,Math.min(.9,p));
function councilConsents(s,r,t,c){
 const relieved=t.relief?.actor===c.actor&&['active','expired','broken'].includes(t.relief.status)&&
  t.relief.until>=c.treaty&&c.treaty>=t.relief.sent+2;
 return roll(t)<chance(.45+(r.loyalty-50)/200+(t.submissionAffinity?.[c.actor]||0)+
  (relieved?.15:0)+(t.food<9?.1:0)-(t.resistance||0)/200-(s.factions[c.actor].tax==='high'?.15:0));
}
function courtConsents(s,t,c){
 const standing=s.relations[pair(c.actor,c.holder)]||0;
 const garrison=s.armies.some(a=>a.owner===c.holder&&a.region===t.theater&&!a.move&&a.men>=t.militia);
 return roll(t)<chance(.62+standing/200+(s.factions[c.holder].treasury<18?.15:0)-
  (garrison?.25:0)-(t.fort>=2?.12:0));
}
function putInInbox(s,sendLetter,spec){
 if(!sendLetter)return null;
 const {letter}=sendLetter(s,{recipient:s.player,priority:'important',...spec});
 // Transit is accounted for by the negotiation clock.
 if(letter){letter.delivery='received';letter.arrival=now(s)}
 return letter;
}
function askHolder(s,r,t,c,sendLetter){
 const letter=putInInbox(s,sendLetter,{senderInstitution:c.actor,senderFaction:c.actor,category:'diplomatic',
  source:r.id,options:['accept','refuse'],expires:now(s)+5,
  eventId:'municipal-vote:'+t.id+':'+c.sent,
  subject:[t.name[0]+' · Release of municipal title',t.name[1]+' · 城镇归属表决'],
  body:[`${t.name[0]} in ${r.name[0]} has voted to join ${FACTIONS[c.actor].short[0]}. Release your title and control of this town for 8 gold? The council keeps its militia and receives 4 gold and 4 food. Only this town is covered. Your reply takes two months.`,
   `${r.name[1]}的${t.name[1]}议事会已表决同意加入${FACTIONS[c.actor].short[1]}。是否接受 8 金补偿，转让本城法理与控制权？该城保留民兵，获得 4 金和 4 粮。本次表决仅涉及这一城。回信需两个月。`],
  context:{kind:'municipal_vote',polityId:t.id,region:r.id,sent:c.sent}});
 if(!letter)return false;
 c.phase='decision';c.mailId=letter.id;
 return true;
}
export function answerMunicipalAccord(s,letter,choice){
 const r=s.regions.find(x=>x.id===letter.context.region);
 const t=r?.localEntities?.find(x=>x.id===letter.context.polityId),c=t?.municipalAccord;
 if(c?.phase!=='decision'||c.mailId!==letter.id||letter.context.sent!==c.sent||
  c.holder!==s.player||letter.senderFaction!==c.actor||now(s)>=c.sent+10||
  !current(s,r,t,c)||!['accept','refuse'].includes(choice))return false;
 c.phase='return';c.decision=choice;c.answered=now(s);
 return true;
}
function finish(s,r,t,c,phase,sendLetter){
 c.closed=now(s);c.phase=phase;
 const {actor,holder}=c;
 if(phase==='concluded'){
  s.factions[holder].treasury+=terms.indemnity;
  t.treasury+=terms.grant;t.food+=terms.food;
  t.controller=actor;t.legalSovereign=actor;t.militaryOccupier=null;t.administrativeStatus='integrated';
  t.resistance=Math.max(0,(t.resistance||0)-15);
  t.titleTreaty={from:holder,to:actor,...date(s)};
  (s.world.territorialSettlements||=[]).push({asset:{kind:'local',id:t.id},kind:'municipal_accord',
   ...t.titleTreaty,signatories:[actor,holder,t.id],indemnity:terms.indemnity,grant:terms.grant,food:terms.food});
  if(s.world.localAdministrators?.[t.id]?.faction===holder)delete s.world.localAdministrators[t.id];
  rememberPoliticalEvent(s,holder,actor,'municipal_accord',2);
  rememberPoliticalEvent(s,actor,holder,'municipal_accord',2);
 }else{
  s.factions[actor].treasury+=terms.indemnity+terms.grant;
  s.factions[actor].food+=terms.food;
 }
 if(s.player!==actor&&(s.player!==holder||!c.mailId))return;
 const result={
  concluded:['Both parties consented. The district government now holds the town and its title. The former sovereign received 8 gold. The council received 4 gold and 4 food and kept its militia.','双方同意。战区政府取得该城控制权和法理，原政权获得 8 金，议事会收到 4 金及 4 粮并保留民兵。'],
  council_refused:['The council voted against joining.','地方议事会否决加入。'],
  refused:['The former sovereign withheld consent.','原政权拒绝转让。'],
  unanswered:['No reply arrived in time.','未能按时收到回信。'],
  lapsed:['The political or military situation changed.','政局或军事形势发生变化。']
 }[phase];
 const refunded=phase!=='concluded'&&s.player===actor;
 putInInbox(s,sendLetter,{senderInstitution:s.player,senderFaction:s.player,category:'government',
  source:r.id,options:['acknowledge'],eventId:'municipal-report:'+t.id+':'+c.sent,
  subject:[t.name[0]+' · Municipal settlement',t.name[1]+' · 城镇归属报告'],
  body:[result[0]+(refunded?' 12 gold and 4 food returned. The courier fee is spent.':''),
   result[1]+(refunded?' 已退回 12 金和 4 粮，信使费不退。':'')],
  context:{kind:'municipal_result',polityId:t.id,outcome:phase}});
}

export function advanceMunicipalAccords(s,sendLetter,{autoplayPlayer=false,reconcileOnly=false}={}){
 for(const r of s.regions)for(const t of r.localEntities||[]){
  const c=t.municipalAccord;
  if(!active(c))continue;
  if(!current(s,r,t,c)){finish(s,r,t,c,'lapsed',sendLetter);continue}
  if(reconcileOnly)continue;
  const age=now(s)-c.sent;
  if(c.phase==='council'&&age>=2){
   if(!councilConsents(s,r,t,c)){finish(s,r,t,c,'council_refused',sendLetter);continue}
   c.phase='outbound';
  }
  if(c.phase==='outbound'&&age>=4){
   if(c.holder===s.player&&!autoplayPlayer){
    if(!askHolder(s,r,t,c,sendLetter))finish(s,r,t,c,'lapsed',sendLetter);
    continue;
   }
   c.phase='return';c.answered=now(s);c.automated=true;
   c.decision=roll(t)<.08?'lost':courtConsents(s,t,c)?'accept':'refuse';
  }
  if(c.phase==='decision'&&age>=10)finish(s,r,t,c,'unanswered',sendLetter);
  else if(c.phase==='return'&&now(s)>=c.answered+2)
   finish(s,r,t,c,c.decision==='accept'?'concluded':c.decision==='refuse'?'refused':'unanswered',sendLetter);
 }
}

export function validMunicipalAccords(s){
 const seen=new Set();
 for(const r of s.regions)for(const t of r.localEntities||[]){
  const c=t.municipalAccord;
  if(c===undefined)continue;
  if(!c||Array.isArray(c)||t.type!=='roman_town'||t.theater!==r.id||c.town!==t.id||c.district!==r.id||
   !romans.includes(c.actor)||!romans.includes(c.holder)||c.actor===c.holder||
   ![c.holder,c.actor].includes(c.controller)||!s.factions[c.actor]||!s.factions[c.holder]||
   ![c.revision,c.war,c.actorGeneration,c.holderGeneration].every(x=>Number.isSafeInteger(x)&&x>=0)||
   !Number.isSafeInteger(c.sent)||!Number.isSafeInteger(c.treaty)||c.treaty>c.sent||c.sent>now(s))return false;
  if(!active(c)){
   if(!done.includes(c.phase)||!Number.isSafeInteger(c.closed)||c.closed<c.sent||c.closed>now(s))return false;
   if(c.phase==='concluded'&&(c.decision!=='accept'||c.answered+2!==c.closed||
    !s.world.territorialSettlements?.some(x=>x.kind==='municipal_accord'&&x.asset?.kind==='local'&&x.asset.id===t.id&&
      x.from===c.holder&&x.to===c.actor&&x.year*12+x.month===c.closed)))return false;
   continue;
  }
  if(c.closed!==undefined||seen.has(r.id)||!current(s,r,t,c))return false;
  seen.add(r.id);
  const age=now(s)-c.sent;
  if(c.phase==='council'?age>=2:c.phase==='outbound'?age<2||age>=4:age<4||age>10)return false;
  if(c.phase!=='return'&&c.automated!==undefined)return false;
  if(c.phase==='return'){
   if(!['accept','refuse','lost'].includes(c.decision)||!Number.isSafeInteger(c.answered)||
     c.answered<c.sent+4||c.answered>=c.sent+10||c.answered>now(s)||now(s)-c.answered>=2)return false;
  }else if(c.answered!==undefined||c.decision!==undefined)return false;
  if(c.phase==='decision'||c.mailId!==undefined){
   const m=s.mail?.messages?.find(m=>m.id===c.mailId);
   if(!m||c.automated!==undefined||c.holder!==s.player||m.context?.kind!=='municipal_vote'||m.context.sent!==c.sent||
    m.context.polityId!==t.id||m.context.region!==r.id||m.senderFaction!==c.actor||
    m.recipient!==c.holder||m.delivery!=='received'||m.expires!==c.sent+9||
    m.arrival!==c.sent+4||!Array.isArray(m.responses))return false;
   if(c.phase==='decision'){
    if(age>=10||m.responses.length)return false;
   }else if(c.phase!=='return'||m.responses.length!==1||m.responses[0].choice!==c.decision||
    m.responses[0].year*12+m.responses[0].month!==c.answered)return false;
  }else if(c.phase==='return'&&(c.answered!==c.sent+4||c.automated!==true))return false;
 }
 return true;
}
