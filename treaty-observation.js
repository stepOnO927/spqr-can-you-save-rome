import {campaignDate} from './campaign-date.js?v=world-main-merge-1';
import {FACTIONS} from './data.js?v=world-main-merge-1';
import {reportedControl} from './control-intelligence.js?v=world-main-merge-1';
import {rememberPoliticalEvent} from './political-memory.js?v=world-main-merge-1';
import {diplomaticCitySite} from './political-seat.js';

const now=s=>s.year*12+s.month;
const pair=(a,b)=>[a,b].sort().join(':');
const copy=x=>structuredClone(x);
const kinds=new Set(['agreement','alliance','coalition']);
export function coalitionTypeLabel(type){
 switch(type){
  case 'offensive':return ['offensive coalition','进攻联军'];
  case 'political':return ['political league','政治联盟'];
  case 'federal':return ['diplomatic federation','外交联邦'];
  case 'confederal':return ['confederation','邦联'];
  default:return ['defensive coalition','防御联盟'];
 }
}
const treatyNames={non_aggression:['non-aggression agreement','互不侵犯条约'],neutrality:['named-war neutrality','特定战争中立承诺'],military_access:['military access','军事通行协议'],trade:['trade agreement','贸易条约'],intelligence:['intelligence agreement','情报共享协议'],defensive:['defensive agreement','防御条约'],offensive:['offensive agreement','进攻合作条约'],military_support:['military support','军事援助协议'],political:['political cooperation','政治合作协议'],guarantee:['guarantee','保障协议'],protectorate:['protectorate','保护关系'],client_kingdom:['client kingdom treaty','附属王国条约'],puppet_government:['puppet court charter','傀儡宫廷特许状']};
function records(s,viewer){s.world.diplomaticKnowledge||={};return s.world.diplomaticKnowledge[viewer]||={}}
export function treatyDocument(t,kind='agreement'){
 if(kind==='alliance')return {id:'alliance:'+t.slice(0,2).sort().join('|'),kind,type:'full',parties:t.slice(0,2),terms:copy(t[2]||{}),reference:t[2]?.reference||null,status:'active'};
 return {...copy(t),kind,type:kind==='coalition'?(t.kind||'defensive'):t.type};
}
export function rememberTreatyCopy(s,document,viewers=document.parties,{source='signed_copy'}={}){
 const d=copy(document);
 if(d.kind==='alliance'&&!d.reference){const pact=(s.alliances||[]).find(p=>p.slice(0,2).every(id=>d.parties.includes(id)));d.reference=pact?.[2]?.reference||'alliance-record:'+(s.world.nextAllianceRecord||1);s.world.nextAllianceRecord=(s.world.nextAllianceRecord||1)+1;d.terms||={};d.terms.reference=d.reference;if(pact?.[2])pact[2].reference=d.reference}
 for(const viewer of viewers||[]){
  if(!viewer||!d.id)continue;
  records(s,viewer)[d.id]={...copy(d),year:s.year,month:s.month,source,participantCopy:true,receivedYear:s.year,receivedMonth:s.month};
 }
}
export function initializeTreatyObservations(s){
 if(s.world.treatyObservationVersion===1)return s;
 s.world.diplomaticKnowledge||={};
 // These are copies the previous version already exposed. Pending offers do
 // not create a signed document. Migration runs once, never during rendering.
 for(const t of s.agreements||[])if(t.status==='active')rememberTreatyCopy(s,treatyDocument(t),t.parties,{source:'legacy_copy'});
 for(const a of s.alliances||[])rememberTreatyCopy(s,treatyDocument(a,'alliance'),a.slice(0,2),{source:'legacy_copy'});
 for(const c of s.coalitions||[])if(c.status==='active')rememberTreatyCopy(s,treatyDocument(c,'coalition'),c.parties,{source:'legacy_copy'});
 s.world.treatyObservationVersion=1;return s;
}
function holdsActivePaper(s,viewer,d,kind){
 const date=now(s);return d.participantCopy&&(!Number.isFinite(d.receivedYear*12+d.receivedMonth)||d.receivedYear*12+d.receivedMonth<=date)&&(!Number.isFinite(d.year*12+d.month)||d.year*12+d.month<=date)&&kinds.has(d.kind)&&(!kind||d.kind===kind)&&d.parties?.includes(viewer)&&d.status==='active'&&(!Number.isFinite(d.expiresAt)||date<d.expiresAt)&&!(d.parties.length===2&&(s.wars||[]).some(w=>w.includes(viewer)&&d.parties.every(p=>w.includes(p))));
}
export function knownTreatyDocuments(s,viewer,kind=null){return Object.values(s.world?.diplomaticKnowledge?.[viewer]||{}).filter(d=>holdsActivePaper(s,viewer,d,kind)).map(copy)}
export function recordedAgreement(s,viewer,partner,type){const d=Object.values(s.world?.diplomaticKnowledge?.[viewer]||{}).find(t=>t.type===type&&t.parties?.includes(partner)&&holdsActivePaper(s,viewer,t,'agreement'));return d?copy(d):undefined}
export function knownAgreement(s,viewer,partner,type){const paper=recordedAgreement(s,viewer,partner,type);return type==='military_access'&&paper?.passageRefusal?undefined:paper}
export function knownAlliance(s,viewer,partner){return Object.values(s.world?.diplomaticKnowledge?.[viewer]||{}).some(t=>t.parties?.includes(partner)&&holdsActivePaper(s,viewer,t,'alliance'))}
export function knownRelation(s,viewer,other){
 const held=s.world?.diplomaticKnowledge?.[viewer]?.['standing:'+other]?.held||{};
 return Math.max(-100,Math.min(100,(s.relations[pair(viewer,other)]??0)+Object.values(held).reduce((n,x)=>n+(Number.isFinite(x)?x:0),0)));
}
function changeStanding(s,actor,other,delta,id){
 const key=pair(actor,other),before=s.relations[key]??0,after=Math.max(-100,Math.min(100,before+delta));s.relations[key]=after;
 const r=records(s,other)['standing:'+actor]||={kind:'private_standing',held:{}};r.held||={};r.held[id]=(r.held[id]||0)+before-after;
}
function dateText(d,lang='en'){return campaignDate(d.month,d.year,lang)}
export function announceTreatyChange(s,document,actor,{relationPenalty=0,memoryKind='broken_treaty',memoryWeight=-12,viewers=null}={}){
 const prior=records(s,actor)[document.id],signatories=[...new Set(viewers||prior?.parties||document.parties||[])],id='treaty-notice:'+(s.world.nextTreatyNotice||1);
 s.world.nextTreatyNotice=(s.world.nextTreatyNotice||1)+1;
 const d={...copy(document),ended:copy(document.ended||{year:s.year,month:s.month,actor})};
 rememberTreatyCopy(s,d,[actor],{source:'own_decision'});
 s.mail||={};s.mail.events||=[];
 const ownHome=s.regions.find(r=>r.owner===actor)?.id||diplomaticCitySite(s,actor)?.theater||null;
 for(const recipient of signatories.filter(p=>p!==actor)){
  const noticeId=id+':'+recipient;
  if(relationPenalty)changeStanding(s,actor,recipient,-Math.abs(relationPenalty),noticeId);
  const destination=s.regions.find(r=>reportedControl(s,actor,r.id)?.owner===recipient)?.id||diplomaticCitySite(s,recipient)?.theater||null,names=(document.parties||[]).map(p=>FACTIONS[p]?.short||[p,p]);
  const actorName=FACTIONS[actor]?.short||[actor,actor],label=document.kind==='alliance'?['full alliance','全面同盟']:document.kind==='coalition'?coalitionTypeLabel(document.type):(treatyNames[document.type]||['agreement','条约']);
  s.mail.events.push({type:'treaty_notice',status:'scheduled',date:now(s),noticeId,spec:{senderInstitution:actor,senderFaction:actor,recipient,category:'diplomatic',priority:'critical',source:ownHome,destination,destinationKnown:!!destination,subject:['Diplomatic commitment notice','外交承诺变更通知'],body:[actorName[0]+(document.kind==='coalition'?' withdraws from the ':' renounces the ')+label[0]+' involving '+names.map(n=>n[0]).join(', ')+'. This is the dated notice '+dateText(d.ended)+'; later events may differ.',actorName[1]+(document.kind==='coalition'?'宣布退出':'宣布放弃')+'涉及'+names.map(n=>n[1]).join('、')+'的'+label[1]+'。这是'+dateText(d.ended,'zh')+'发出的书面通知，后续情况可能不同。'],options:[],confidentiality:document.secret?'secret':'ordinary',context:{kind:'treaty_notice',noticeId,document:copy(d),signatories:[...signatories],memoryKind,memoryWeight}}});
 }
 return {ok:true,noticeId:id};
}
export function receiveTreatyNotice(s,m){
 const x=m.context,d=x?.document;if(x?.kind!=='treaty_notice'||m.delivery!=='received'||Number.isFinite(m.arrival)&&m.arrival>now(s)||!d?.id||!x.signatories?.includes(m.recipient)||!x.signatories.includes(m.senderFaction))return false;
 const r=records(s,m.recipient),old=r[d.id];if(!old?.participantCopy||!old.parties?.includes(m.senderFaction))return false;
 // A late notice cannot revive an observer's own withdrawal or overwrite a
 // newer received document. Its original date and receipt date stay separate.
 const stamp=d.ended?.year*12+d.ended?.month;if(Number.isFinite(stamp)&&stamp>now(s))return false;const previous=old.ended?.year*12+old.ended?.month;
 if((!old.reference||!d.reference||old.reference===d.reference)&&old.source!=='own_decision'&&old.source!=='own_hostilities'&&(!Number.isFinite(previous)||!Number.isFinite(stamp)||stamp>=previous)){
  const next=copy(d);if(d.kind==='coalition'&&x.memoryKind==='coalition_departure'){next.parties=old.parties.filter(p=>p!==m.senderFaction);next.status=next.parties.length<3?'dissolved':'active';next.leader=old.leader===m.senderFaction?next.parties[0]:old.leader}
  rememberTreatyCopy(s,next,[m.recipient],{source:'received_notice'});
 }
 const standing=r['standing:'+m.senderFaction];if(standing?.held)delete standing.held[x.noticeId];
 const receipts=r['standing:'+m.senderFaction]||={kind:'private_standing',held:{}};receipts.notices||={};
 if(!m.treatyNoticeApplied&&!receipts.notices[x.noticeId]){rememberPoliticalEvent(s,m.recipient,m.senderFaction,x.memoryKind||'broken_treaty',x.memoryWeight??-12);m.treatyNoticeApplied=true;receipts.notices[x.noticeId]=true;
  if(m.recipient===s.player){const names=FACTIONS[m.senderFaction]?.short||[m.senderFaction,m.senderFaction];s.log.unshift({year:s.year,month:s.month,en:'A dated notice from '+names[0]+' reports a change to our diplomatic commitment; its recorded terms may be outdated.',zh:'收到'+names[1]+'发来的外交承诺变更通知；这是有日期的记录，条款可能过时。'});s.log=s.log.slice(0,80)}
 }
 return true;
}
export function knownAgreementToRenounce(s,id,actor){return knownTreatyDocuments(s,actor,'agreement').find(t=>t.id===id)}

// This is the frozen paper that actually arrived, not today's foreign court.
// Its legal effect may differ from the receiver's resulting understanding.
export function receiveSignedTreatyCopy(s,document,viewer,{sender,warGeneration=0,source='received_signed_copy',rememberAcceptance=true,observation=null}={}){
 const d=copy(document);if(!d?.id||!d.parties?.includes(viewer)||!d.parties.includes(sender)||viewer===sender)return false;
 const stamp=(d.start||d.terms?.start),signed=stamp?.year*12+stamp?.month;
 if(Number.isFinite(signed)&&signed>now(s))return false;
 const old=records(s,viewer)[d.id],oldStamp=old?.start||old?.terms?.start,previous=oldStamp?.year*12+oldStamp?.month;
 if(old?.participantCopy&&(previous>signed||previous===signed&&(old.paperSequence||0)>(d.paperSequence||0)))return false;
 if(old?.participantCopy&&old.reference===d.reference&&(source==='received_signed_copy'&&old.source==='received_signed_copy'||old.status!=='active'))return false;
 const ownEnd=old?.ended?.year*12+old?.ended?.month;
 if(old?.participantCopy&&['own_decision','own_hostilities'].includes(old.source)&&(old.reference===d.reference||ownEnd>=signed))return false;
 if((s.wars||[]).some(w=>w.includes(viewer)&&w.includes(sender))||(s.world.warGenerations?.[pair(viewer,sender)]||0)!==warGeneration){d.status='ended_by_war';d.ended={year:s.year,month:s.month,actor:viewer}}
 const refused=old?.passageRefusal,refusalDate=refused?.year*12+refused?.month,observedDate=observation?.year*12+observation?.month;
 if(refused&&(!Number.isFinite(observedDate)||observedDate<=refusalDate))d.passageRefusal=copy(refused);
 rememberTreatyCopy(s,d,[viewer],{source:d.status==='ended_by_war'?'own_hostilities':source});
 if(rememberAcceptance)rememberPoliticalEvent(s,viewer,sender,'negotiated_agreement',2);
 return true;
}

function heldPaper(s,viewer,reference){
 return Object.values(s.world?.diplomaticKnowledge?.[viewer]||{}).find(d=>d.participantCopy&&kinds.has(d.kind)&&(d.reference||d.id)===reference&&(!Number.isFinite(d.receivedYear*12+d.receivedMonth)||d.receivedYear*12+d.receivedMonth<=now(s))&&(!Number.isFinite(d.year*12+d.month)||d.year*12+d.month<=now(s)));
}
export function canInquireTreaty(s,actor,target,reference){
 const d=heldPaper(s,actor,reference);return !!(d?.parties?.includes(actor)&&d.parties.includes(target)&&actor!==target);
}
export function composeTreatyStatusReply(s,responder,requester,reference){
 const held=heldPaper(s,responder,reference);
 if(!held||!held.parties?.includes(requester))return {claim:['Our records provide no clear confirmation of this reference.','本方记录未能对该编号提供明确确认。'],report:{kind:'treaty_status',reference,value:'unknown',observationYear:s.year,observationMonth:s.month}};
 // Share a paper claim, never internal receipt bookkeeping or world truth.
 const keys=['id','kind','type','parties','terms','reference','status','start','duration','expiresAt','obligations','benefits','termination','diplomaticCost','breachPenalty','secret','ended','leader','target','objective','cohesion','trust','contributions','departures','jointPlan','disagreements','paperSequence'];
 const d=Object.fromEntries(keys.filter(k=>held[k]!==undefined).map(k=>[k,copy(held[k])]));
 if(Number.isFinite(d.expiresAt)&&now(s)>=d.expiresAt&&d.status==='active')d.status='expired';
 const active=d.status==='active'&&d.parties.includes(responder);
 const label=d.kind==='alliance'?['full alliance','全面同盟']:d.kind==='coalition'?coalitionTypeLabel(d.type):(treatyNames[d.type]||['commitment','承诺']),parties=(d.parties||[]).map(p=>FACTIONS[p]?.short||[p,p]);
 const subject=[label[0]+' involving '+parties.map(p=>p[0]).join(', '),'涉及'+parties.map(p=>p[1]).join('、')+'的'+label[1]];
 const notice=!active&&(s.mail?.events||[]).findLast(e=>e.type==='treaty_notice'&&e.spec?.senderFaction===responder&&e.spec.recipient===requester&&(e.spec.context.document.reference||e.spec.context.document.id)===reference);
 return {claim:active?['Our court still records the '+subject[0]+'. This is a dated statement, not independent proof of the other parties’ position.','本方仍记录'+subject[1]+'。此为有日期的本方说法，并非对其他签约方立场的独立证明。']:['Our court no longer records the '+subject[0]+' as active. This dated answer may arrive after later developments.','本方已不再将'+subject[1]+'记录为有效。这份有日期的答复送达时，局势可能再次变化。'],report:{kind:'treaty_status',reference,value:active?'recorded':'ended',observationYear:s.year,observationMonth:s.month,document:d,...(notice?{noticeContext:copy(notice.spec.context)}:{})}};
}
export function receiveTreatyStatusReply(s,viewer,sender,report){
 const observed=report?.observationYear*12+report?.observationMonth;if(Number.isFinite(observed)&&observed>now(s))return false;
 if(report?.kind!=='treaty_status'||!report.document||!canInquireTreaty(s,viewer,sender,report.reference))return false;
 if(report.noticeContext){const c=report.noticeContext;if(c.kind!=='treaty_notice'||(c.document?.reference||c.document?.id)!==report.reference)return false;return receiveTreatyNotice(s,{recipient:viewer,senderFaction:sender,delivery:'received',arrival:now(s),context:c})}
 return receiveSignedTreatyCopy(s,report.document,viewer,{sender,warGeneration:s.world.warGenerations?.[pair(viewer,sender)]||0,source:'received_status_reply',rememberAcceptance:false,observation:{year:report.observationYear,month:report.observationMonth}});
}

export function knownNeutralityBlocksWar(s,actor,target){return knownTreatyDocuments(s,actor,'agreement').filter(t=>t.type==='neutrality').some(t=>t.parties.includes(target)||t.terms?.neutral===actor&&t.terms?.warParties?.includes(target))}
export function knownNeutralityBlocksAid(s,actor,target){return knownTreatyDocuments(s,actor,'agreement').some(t=>t.type==='neutrality'&&t.terms?.neutral===actor&&t.terms?.warParties?.includes(target))}
export function knownNeutralityConflict(s,owner,partner,type,{provider=owner}={}){
 if(type==='military_support')return provider===owner&&knownNeutralityBlocksAid(s,owner,partner);
 if(!['full_alliance','defensive','offensive','guarantee','military_access'].includes(type)||type==='guarantee'&&provider!==owner)return false;
 return knownTreatyDocuments(s,owner,'agreement').some(t=>t.type==='neutrality'&&t.terms?.neutral===owner&&t.terms?.warParties?.includes(partner));
}

export function observeOwnBilateralWar(s,a,b){
 for(const viewer of [a,b]){
  const r=s.world?.diplomaticKnowledge?.[viewer];if(!r)continue;
  const other=viewer===a?b:a;
  if(r['standing:'+other])r['standing:'+other].held={};
  for(const d of Object.values(r))if(d.participantCopy&&d.status==='active'&&['agreement','alliance'].includes(d.kind)&&d.parties.includes(a)&&d.parties.includes(b)){d.status='ended_by_war';d.ended={year:s.year,month:s.month};d.source='own_hostilities';d.receivedYear=s.year;d.receivedMonth=s.month}
 }
}
