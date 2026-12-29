import {campaignDate} from './campaign-date.js?v=world-main-merge-1';
import {localRulerKnown,autonomousCourtCanPlan} from './local-discovery.js?v=world-main-merge-1';
import {nonMilitaryAccessStatus} from './border-access.js?v=world-main-merge-1';

const now=s=>s.year*12+s.month;
const roles=['steward','captain'];
const topics={market_talk:'steward',gate_talk:'captain'};
const named=n=>Array.isArray(n)&&n.length===2&&n.every(v=>typeof v==='string'&&v.trim().length>0&&v.length<=150);
const guestList=(guests,i)=>guests.map(g=>(g.role==='steward'?['Steward ','财务官']:['Guard captain ','守备官'])[i]+g.name[i]).join(i?'、':', ');
const seats=s=>s.regions.flatMap(r=>r.localEntities||[]);
const war=(s,id)=>s.wars.some(w=>w.includes(s.player)&&w.includes(id));
const canHost=(s,e)=>autonomousCourtCanPlan(e)&&e.id!==s.player&&e.controller===e.id&&e.legalSovereign===e.id&&
 !e.militaryOccupier&&!e.overlord&&!e.siege&&!war(s,e.id)&&e.food>=5&&e.treasury>=3&&
 s.world.localRulers?.[e.ruler?.id]?.alive===true;
const activeOfficer=(seat,role)=>{
 const officer=seat.civicOfficers?.[role];
 return officer?.id&&officer.active!==false&&named(officer.name)?officer:null;
};
export const isCouncilInvite=m=>m?.context?.kind==='banquet'&&m.context.gatheringKind==='council_visit'&&m.context.foreign===true;

// The partner knows who signed its own pact. Only identified local courts may
// send a named invitation. The invitation discloses no garrison or finances.
export function inviteToCouncil(s,guest,guestName,courierMonths,sendLetter){
 if(s.month!==9||!guest?.alive||!guest.location||!named(guestName))return;
 const mail=s.mail,key='local-reception:'+s.player;
 if(mail.generated[key]===s.year)return;
 const recent=new Map();
 for(const m of mail.messages){
  if(!isCouncilInvite(m)||m.recipient!==s.player)continue;
  const declined=m.responses[0]?.choice==='decline'&&mail.messages.some(r=>r.context?.replyTo===m.id&&r.recipient===m.senderFaction&&r.delivery==='received');
  recent.set(m.senderFaction,m.context.date+(declined?24:12));
 }
 const candidates=seats(s).filter(e=>canHost(s,e)&&localRulerKnown(s,s.player,e)&&named(e.ruler.name)&&
  (e.access?.[s.player]>now(s)||e.tradeRights?.[s.player]>now(s))&&roles.some(role=>activeOfficer(e,role))&&
  (recent.get(e.id)??-Infinity)<=now(s));
 candidates.sort((a,b)=>(recent.get(a.id)??-Infinity)-(recent.get(b.id)??-Infinity)||b.strategy-a.strategy||a.id.localeCompare(b.id));
 const seat=candidates[0];if(!seat)return;
 const courtGuests=roles.flatMap(role=>{
  const p=activeOfficer(seat,role);
  return p?[{role,id:p.id,name:[...p.name]}]:[];
 });
 const arrival=now(s)+courierMonths(s,seat.theater,guest.location);
 const date=arrival+2*courierMonths(s,guest.location,seat.theater)+4;
 const year=Math.floor((date-1)/12),month=date-year*12;
 const list=i=>guestList(courtGuests,i);
 const host=seat.ruler;
 const result=sendLetter(s,{senderInstitution:seat.id,senderFaction:seat.id,recipient:s.player,
  category:'invitations',priority:'routine',source:seat.theater,destination:guest.location,
  subject:[`Council supper in ${seat.name[0]}`,`${seat.name[1]}议事会晚宴`],
  body:[`${guestName[0]}, please join me at the council hall in ${seat.name[0]} on ${campaignDate(month,year,'en')}. I have invited ${list(0)} to review our pact. You or a delegate may speak with one attending officer about markets or passage. Confirming a visit starts the journey and pays its cost. The council retains the final vote. — ${host.name[0]}`,
   `${guestName[1]}阁下，诚邀您或一名代表于${campaignDate(month,year,'zh')}到${seat.name[1]}议事厅赴宴。我已邀请${list(1)}共同商议两地往来。您可选择一位到场官员商谈贸易或通行。确认赴约即支付旅费并启程，协定仍须另行议决。——${host.name[1]}`],
  options:['accept','representative','decline','ignore'],expires:arrival+3,
  context:{kind:'banquet',foreign:true,gatheringKind:'council_visit',leader:guest.id,region:seat.theater,date,
   rulerId:host.id,seatName:[...seat.name],courtGuests,activity:['Discuss markets or passage with one attending officer','选择一位在场官员商议贸易或通行']}});
 if(result.ok){result.letter.senderName=[...host.name];mail.generated[key]=s.year}
}

export function councilEnvelope(s,spec){
 const c=spec.context;
 if(!spec.senderId&&spec.senderInstitution===spec.senderFaction&&spec.recipient===s.player&&
  (isCouncilInvite(spec)||c?.kind==='council_visit_result'||c?.kind==='local_refusal_explanation'&&
   s.mail.messages.some(m=>m.id===c.replyTo&&m.threadId===spec.threadId&&m.recipient===s.player&&m.delivery==='received'&&
    m.context?.kind==='local_contact_result'&&m.context.proposal==='access'&&m.context.accepted===false&&
    m.context.polityId===spec.senderFaction&&m.context.rulerId===c.rulerId))){
  return seats(s).some(e=>e.id===spec.senderFaction&&e.ruler?.id===c.rulerId&&e.theater===spec.source&&e.controller===e.id);
 }
 return c?.kind==='reply'&&spec.senderFaction===s.player&&s.mail.messages.some(m=>m.id===c.replyTo&&
  isCouncilInvite(m)&&m.senderFaction===spec.recipient&&m.recipient===s.player&&m.delivery==='received'&&m.threadId===spec.threadId);
}

export function councilVisitResult(event){
 if(event.gatheringKind!=='council_visit')return null;
 const result=event.councilChoice;
 if(result==='market_talk')return ['The steward will speak for trade and supply proposals for twelve months.','财务官将在十二个月内为贸易和采购提案说情。'];
 if(result==='gate_talk')return ['The captain will speak for a passage request for twelve months.','守备官将在十二个月内为通行请求说情。'];
 if(result==='leave_early'||result==='no_reply')return ['The supper ended without a recommendation.','晚宴结束，未获得举荐。'];
 if(event.status==='held')return ['Choose a conversation in the mailbox this month.','本月可在信箱中选择交谈对象。'];
 if(event.status==='missed')return ['The meeting did not take place.','未能会面。'];
 return null;
}

// A public meeting is settled at the appointed month, never at RSVP time.
// The sealed invitation fixes the leadership and officer identities.
export function resolveCouncilVisit(s,event,letter,available,sendLetter){
 const seat=seats(s).find(e=>e.id===event.hostFaction);
 const region=s.regions.find(r=>r.id===event.venue);
 const held=!!(isCouncilInvite(letter)&&event.date===now(s)&&seat&&canHost(s,seat)&&
  seat.ruler.id===event.hostId&&event.venue===seat.theater&&region&&
  nonMilitaryAccessStatus(s,s.player,event.venue,region.owner,'diplomatic').allowed&&available);
 event.status=held?'held':'missed';
 const threadId=letter?.threadId;
 if(!held){
  sendLetter(s,{senderInstitution:s.player,senderFaction:s.player,recipient:s.player,category:'invitations',
   source:event.venue,threadId,subject:['Council visit missed','议事会之行未能成行'],
   body:['The visit could not take place. No agreement or introduction was secured.','此次未能会面，未促成协定或引见。'],
   options:['acknowledge'],context:{kind:'council_visit_report',eventId:event.id}});
  return;
 }
 seat.food--;seat.treasury-=2;
 const present=letter.context.courtGuests.filter(g=>activeOfficer(seat,g.role)?.id===g.id);
 event.attendedCourtGuests=present.map(g=>g.id);
 const choices=Object.keys(topics).filter(choice=>present.some(g=>g.role===topics[choice]));
 const list=i=>guestList(present,i);
 const scene=sendLetter(s,{senderInstitution:s.player,senderFaction:s.player,recipient:s.player,category:'invitations',
  priority:'important',source:event.venue,destination:event.venue,threadId,expires:now(s),
  subject:[`At the table in ${seat.name[0]}`,`${seat.name[1]}的宴席`],
  body:[`${letter.senderName[0]} welcomes you. ${present.length?'Present: '+list(0)+'. Choose one conversation before the month ends. A recommendation can help a later proposal, but grants no rights.':'Neither officer is present.'}`,
   `${letter.senderName[1]}在席间迎接来宾。${present.length?'在场官员有'+list(1)+'。请在本月内选择一人交谈。举荐有助于日后的提案，仍须另行申请。':'受邀官员均未到场。'}`],
  options:[...choices,'leave_early'],context:{kind:'council_visit_scene',eventId:event.id,region:event.venue}});
 if(scene.ok){scene.letter.delivery='received';scene.letter.arrival=now(s);event.sceneId=scene.letter.id}
}

export function closeCouncilVisit(s,event,choice,sendLetter){
 if(!event||event.gatheringKind!=='council_visit'||event.status!=='held'||event.councilChoice)return false;
 const seat=seats(s).find(e=>e.id===event.hostFaction),letter=s.mail.messages.find(m=>m.id===event.letterId);
 if(!isCouncilInvite(letter))return false;
 const officer=letter.context.courtGuests.find(g=>g.role===topics[choice]&&event.attendedCourtGuests.includes(g.id));
 if(choice!=='no_reply'&&choice!=='leave_early'&&(!officer||now(s)!==event.date))return false;
 event.councilChoice=choice;
 if(officer)event.endorserId=officer.id;
 const outcome=councilVisitResult(event);
 const fromHost=seat?.ruler?.id===event.hostId&&seat.controller===seat.id&&s.world.localRulers?.[event.hostId]?.alive;
 const sender=fromHost?seat.id:s.player;
 const signed=officer&&fromHost;
 const invitation=signed?[' You may ask this officer for one neighboring introduction through the social calendar. Allow two months before the pledge ends and pay five treasury.','您可在社交日历中请这位官员引荐一处邻近社群。须花费5国库，并在举荐期内留足两个月往返。']:['',''];
 const result=sendLetter(s,{senderInstitution:sender,senderFaction:sender,recipient:s.player,source:event.venue,category:'invitations',
  threadId:letter.threadId,subject:[`After the supper in ${letter.context.seatName[0]}`,`${letter.context.seatName[1]}宴后回函`],
  body:officer?[`${officer.name[0]} heard the delegation. ${outcome[0]} No pact has been signed.${invitation[0]}`,`${officer.name[1]}听取了来宾的陈述。${outcome[1]}尚未签署协定。${invitation[1]}`]:outcome,
  options:['acknowledge'],context:{kind:'council_visit_result',rulerId:event.hostId,eventId:event.id,
   ...(signed?{officerId:officer.id,visitorId:event.participantId}:{})}});
 if(result.ok&&fromHost)result.letter.senderName=[...letter.senderName];
 return true;
}

// One year, one topic, no stacking. A successor does not inherit the pledge.
export function councilRecommendation(s,seat,actor,proposal){
 if(!s.mail?.events||!seat.civicOfficers)return 0;
 const role=proposal==='access'?'captain':['trade','supplies'].includes(proposal)?'steward':null;
 const officer=role&&activeOfficer(seat,role);
 if(!officer||seat.controller!==seat.id||seat.overlord||seat.siege||seat.militaryOccupier||
  seat.legalSovereign!==seat.id||!s.world.localRulers?.[seat.ruler?.id]?.alive||
  s.wars.some(w=>w.includes(actor)&&w.includes(seat.id)))return 0;
 return s.mail.events.some(e=>e.gatheringKind==='council_visit'&&e.status==='held'&&e.hostFaction===seat.id&&
  e.hostId===seat.ruler.id&&e.visitingFaction===actor&&e.endorserId===officer.id&&topics[e.councilChoice]===role&&
  e.attendedCourtGuests.includes(officer.id)&&now(s)>=e.date&&now(s)<e.date+12&&
  s.world.characters[e.participantId]?.alive&&s.world.characters[e.participantId].faction===actor)?0.08:0;
}

// The dated correspondence, not the current council roster, is what a
// visitor can see. Keep the same evidence usable for historical save checks.
export function councilIntroduction(s,eventId,actor,by=now(s)){
 if(typeof eventId!=='string'||!Array.isArray(s.mail?.events)||!Array.isArray(s.mail.messages))return null;
 const e=s.mail.events.find(row=>row?.id===eventId);
 if(e?.gatheringKind!=='council_visit'||e.status!=='held'||e.visitingFaction!==actor||
    !Object.hasOwn(topics,e.councilChoice)||!Number.isInteger(e.date)||e.date>by||
    !Array.isArray(e.attendedCourtGuests)||!e.attendedCourtGuests.includes(e.endorserId))return null;
 const letter=s.mail.messages.find(m=>m?.id===e.letterId);
 const scene=s.mail.messages.find(m=>m?.id===e.sceneId);
 const officer=Array.isArray(letter?.context?.courtGuests)&&letter.context.courtGuests.find(g=>
  g?.id===e.endorserId&&g.role===topics[e.councilChoice]);
 const response=scene?.responses?.[0],rsvp=letter?.responses?.[0];
 if(!officer||!named(officer.name)||!isCouncilInvite(letter)||e.id!=='invitation:'+letter.id||
    letter.delivery!=='received'||letter.recipient!==actor||letter.senderFaction!==e.hostFaction||
    e.guestId!==letter.context.leader||!s.world?.characters?.[e.participantId]||
    (e.representative?rsvp?.choice!=='representative'||rsvp.representativeId!==e.participantId:
      rsvp?.choice!=='accept'||e.participantId!==letter.context.leader)||
    letter.context.rulerId!==e.hostId||letter.context.region!==e.venue||letter.context.date!==e.date||
    scene?.context?.kind!=='council_visit_scene'||scene.context.eventId!==e.id||scene.threadId!==letter.threadId||
    scene.recipient!==actor||scene.delivery!=='received'||scene.arrival!==e.date||
    response?.choice!==e.councilChoice||response.year*12+response.month!==e.date)return null;
 const signed=s.mail.messages.some(m=>m?.context?.kind==='council_visit_result'&&m.context.eventId===e.id&&
  m.context.rulerId===e.hostId&&m.context.officerId===officer.id&&m.context.visitorId===e.participantId&&
  m.senderFaction===e.hostFaction&&m.senderInstitution===e.hostFaction&&m.source===e.venue&&
  m.threadId===letter.threadId&&m.recipient===actor&&m.delivery==='received'&&
  m.created?.year*12+m.created?.month===e.date&&Number.isInteger(m.arrival)&&m.arrival>=e.date&&m.arrival<=by);
 return signed?{eventId,source:e.hostFaction,origin:e.venue,host:e.hostId,visitor:e.participantId,
  officer:officer.id,name:[...officer.name],role:officer.role,expires:e.date+12}:null;
}

// Recheck people and political control only when the messenger arrives.
// Refusing to quote on a hidden change would itself disclose the change.
export function honorsIntroduction(s,seat,actor,referral){
 const visitor=s.world.characters[referral.visitor];
 return now(s)<referral.expires&&seat.id===referral.source&&seat.theater===referral.origin&&
  seat.ruler?.id===referral.host&&s.world.localRulers?.[referral.host]?.alive&&
  activeOfficer(seat,referral.role)?.id===referral.officer&&visitor?.alive&&visitor.faction===actor&&
  seat.controller===seat.id&&seat.legalSovereign===seat.id&&!seat.overlord&&!seat.siege&&!seat.militaryOccupier&&
  !s.wars.some(w=>w.includes(actor)&&w.includes(seat.id));
}

// Counteroffers must point back to the delivered refusal and the exact response.
// A subsequent change of ruler is a valid game state, settled at the vote.
export function validLocalCounteroffers(s){
 for(const region of s.regions||[])for(const seat of Array.isArray(region?.localEntities)?region.localEntities:[]){
  const p=seat?.pending;
  if(p?.localReplyTo===undefined)continue;
  const sent=p.sentYear*12+p.sentMonth;
  const m=Array.isArray(s.mail?.messages)&&s.mail.messages.find(x=>x?.id===p.localReplyTo);
  const c=m?.context,r=m?.responses?.[0],choice=p.proposal==='trade'?'local_trade_instead':'local_compensate';
  if(!['city_state','microstate','tribe'].includes(seat.type)||!['access','trade'].includes(p.proposal)||
   typeof p.localReplyTo!=='string'||!m||!Object.hasOwn(s.factions||{},p.actor)||p.actor!==m.recipient||m.senderFaction!==p.actor||
   m.delivery!=='received'||m.source!==seat.theater||!Number.isInteger(m.arrival)||m.arrival>sent||m.expires!==m.arrival+3||sent>m.expires||
   c?.kind!=='local_contact_result'||c.proposal!=='access'||c.accepted!==false||c.replyTo||!c.rulerId||c.polityId!==seat.id||
   !Array.isArray(m.options)||!m.options.includes(choice)||!Array.isArray(m.responses)||m.responses.length!==1||
   r?.choice!==choice||r.year!==p.sentYear||r.month!==p.sentMonth||!Number.isInteger(p.sentYear)||!Number.isInteger(p.sentMonth)||
   p.sentMonth<1||p.sentMonth>12||![1,2].includes(p.remaining)||p.escrow!==undefined||
   p.lastAdvancedAt!==sent+2-p.remaining||p.lastAdvancedAt>now(s)||p.lastAdvancedAt<now(s)-1||seat.lastOfferAt?.[p.actor]!==sent)return false;
 }
 return true;
}

export function validCouncilVisits(s){
 const seen=new Set();
 for(const letter of s.mail?.messages||[]){
  if(!isCouncilInvite(letter))continue;
  const c=letter.context;
  if(!named(letter.senderName)||!named(c.seatName)||!s.world.localRulers?.[c.rulerId]||
   s.world.localRulers[c.rulerId].polityId!==letter.senderFaction||!s.world.characters[c.leader]||
   !Number.isInteger(c.date)||!seats(s).some(site=>site.id===letter.senderFaction&&site.theater===c.region)||
   !Array.isArray(c.courtGuests)||!c.courtGuests.length||c.courtGuests.length>2||
   c.courtGuests.some(p=>!p||!named(p.name)||!roles.includes(p.role)||typeof p.id!=='string')||
   new Set(c.courtGuests.map(p=>p.id)).size!==c.courtGuests.length||
   new Set(c.courtGuests.map(p=>p.role)).size!==c.courtGuests.length)return false;
 }
 for(const e of s.mail?.events||[]){
  if(e.gatheringKind!=='council_visit')continue;
  const letter=s.mail.messages.find(m=>m.id===e.letterId),c=letter?.context;
  if(!isCouncilInvite(letter)||letter.delivery!=='received'||e.id!=='invitation:'+letter.id||seen.has(e.id)||
   e.visitingFaction!==letter.recipient||letter.senderFaction!==e.hostFaction||e.hostId!==c.rulerId||
   e.guestId!==c.leader||
   (e.representative?letter.responses[0]?.choice!=='representative'||letter.responses[0].representativeId!==e.participantId:
     letter.responses[0]?.choice!=='accept'||e.participantId!==c.leader)||
   !s.world.characters[e.participantId]||e.date!==c.date||e.venue!==c.region||
   !['scheduled','held','missed'].includes(e.status)||
   !Array.isArray(e.attendedCourtGuests)||new Set(e.attendedCourtGuests).size!==e.attendedCourtGuests.length||
   e.attendedCourtGuests.some(id=>e.status!=='held'||!c.courtGuests.some(p=>p.id===id)))return false;
  seen.add(e.id);
  if(e.status!=='held'&&(e.councilChoice||e.sceneId||e.endorserId))return false;
  if(e.status==='held'){
   const scene=s.mail.messages.find(m=>m.id===e.sceneId&&m.context?.kind==='council_visit_scene'&&m.context.eventId===e.id);
   if(!scene||scene.threadId!==letter.threadId||!['market_talk','gate_talk','leave_early','no_reply',undefined].includes(e.councilChoice)||
    scene.responses[0]?.choice!==(e.councilChoice==='no_reply'?undefined:e.councilChoice))return false;
   const role=topics[e.councilChoice];
   if(role?(!e.attendedCourtGuests.includes(e.endorserId)||!c.courtGuests.some(p=>p.id===e.endorserId&&p.role===role)):!!e.endorserId)return false;
  }
 }
 return true;
}
