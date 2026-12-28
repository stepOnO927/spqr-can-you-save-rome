import {endorsementCredit} from './agreement-endorsement.js';
import {reportedControl} from './control-intelligence.js?v=world-main-merge-1';
import {rememberPoliticalEvent,politicalMemoryAdjustment} from './political-memory.js?v=world-main-merge-1';
import {hasNationalIdea} from './national-ideas.js?v=world-main-merge-1';
import {ROUTES,FACTIONS} from './data.js?v=world-main-merge-1';
import {rememberTreatyCopy,treatyDocument,knownTreatyDocuments,knownRelation,knownNeutralityBlocksWar,knownNeutralityBlocksAid,knownNeutralityConflict,knownAlliance,recordedAgreement,knownAgreementToRenounce,announceTreatyChange} from './treaty-observation.js?v=treaty-observation-1';
import {reportedDiplomacy} from './diplomatic-knowledge.js?v=world-main-merge-1';
import {nonMilitaryAccessStatus} from './border-access.js?v=world-main-merge-1';
import {SUBJECT_TYPES,subjectRelation,mayBecomeSubject,puppetGovernmentCandidate,subjectTerms,advanceSubjectTreaty,advanceSubjectAidShipments} from './suzerainty.js?v=world-main-merge-1';
// Agreements supplement the existing full-alliance pairs; they do not copy them.
// All effects are derived from the active agreement itself, so expiration or a
// breach immediately removes its privileges.
export const AGREEMENT_TYPES = {
 non_aggression:{threshold:0,cost:4,duration:36,obligations:['no_war'],benefits:['security']},
 neutrality:{threshold:10,cost:6,duration:12,obligations:['neutral_in_named_conflict','no_direct_military_aid','no_new_military_access','respect_neutral_party'],benefits:['temporary_non_intervention']},
 military_access:{threshold:20,cost:5,duration:36,obligations:['mutual_access'],benefits:['movement']},
 trade:{threshold:10,cost:6,duration:36,obligations:['open_trade'],benefits:['market_access']},
 intelligence:{threshold:25,cost:6,duration:36,obligations:['share_reports'],benefits:['reports']},
 defensive:{threshold:30,cost:8,duration:36,obligations:['defend'],benefits:['security']},
 offensive:{threshold:40,cost:8,duration:24,obligations:['offensive_support'],benefits:['support']},
 military_support:{threshold:25,cost:6,duration:24,obligations:['quarterly_wartime_aid'],benefits:['food_and_funds']},
 political:{threshold:30,cost:7,duration:36,obligations:['joint_civic_effort'],benefits:['stability']},
 guarantee:{threshold:25,cost:6,duration:36,obligations:['defend_recipient'],benefits:['security']},
 protectorate:{threshold:25,cost:6,duration:48,obligations:['protect_subject'],benefits:['external_security']},
 client_kingdom:{threshold:40,cost:8,duration:48,obligations:['protect_subject','quarterly_tribute','requested_aid'],benefits:['suzerainty_access','commercial_privilege']},
 puppet_government:{threshold:40,cost:9,duration:48,obligations:['maintain_garrison','protect_subject','quarterly_tribute','supervise_diplomacy'],benefits:['suzerainty_access','commercial_privilege']}
};
const date=s=>s.year*12+s.month;
const key=(a,b)=>[a,b].sort().join(':');
const atWar=(s,a,b)=>s.wars.some(w=>w.includes(a)&&w.includes(b));
const agreementKey=t=>`${t.type}:${key(...t.parties)}`;
export function fullAllianceTerms(s,{legacy=false}={}){return {type:'full',start:legacy?null:{year:s.year,month:s.month},duration:null,obligations:['mutual_defense','mutual_offense','intelligence_exchange'],benefits:['military_support','reports'],termination:'until broken or a party ceases to exist',diplomaticCost:0,breachPenalty:20}}
export function initializeAgreements(s){s.agreements||=[];s.tradeCargo||=[];s.nextTradeCargoId||=1;s.subjectAidShipments||=[];s.nextSubjectAidId||=1;const used=new Set([...s.agreements,...Object.values(s.world?.diplomaticKnowledge||{}).flatMap(r=>Object.values(r||{}))].map(t=>t.id).filter(Boolean));let next=Math.max(1,s.nextAgreementId||1);for(const t of s.agreements)if(!t.id){while(used.has('agreement:'+next))next++;t.id='agreement:'+next++;used.add(t.id)}while(used.has('agreement:'+next))next++;s.nextAgreementId=next;s.diplomaticCredibility||={};for(const pair of s.alliances||[])if(pair.length===2){pair.push(fullAllianceTerms(s,{legacy:true}));rememberTreatyCopy(s,treatyDocument(pair,'alliance'),pair.slice(0,2),{source:'legacy_copy'})}for(const t of s.agreements){const def=AGREEMENT_TYPES[t.type];if(!t.terms&&def)t.terms=SUBJECT_TYPES.includes(t.type)?{subject:subjectTerms(t.type,t.parties[0],t.parties[1],t.start||{year:s.year,month:s.month},s)}:['military_support','guarantee'].includes(t.type)?{provider:t.parties[0],recipient:t.parties[1]}:{kind:t.type,obligations:[...def.obligations],benefits:[...def.benefits]};if(t.type==='trade'){t.terms.marketAccess=true;t.terms.benefits=['market_access'];t.benefits=['market_access']}}return s}
export function activeAgreement(s,a,b,type){
 return (s.agreements||[]).find(t=>t.status==='active'&&t.type===type&&t.parties.includes(a)&&t.parties.includes(b)&&date(s)<t.expiresAt&&!atWar(s,a,b));
}

export function neutralityTerms(actor,target,enemy){return {requester:actor,neutral:target,warParties:[actor,enemy],selfDefense:true}}
export function activeNeutralities(s){
 return (s.agreements||[]).filter(t=>t.type==='neutrality'&&t.status==='active'&&date(s)<t.expiresAt&&Array.isArray(t.parties)&&!atWar(s,...t.parties)&&t.terms?.neutral&&Array.isArray(t.terms.warParties)&&t.terms.warParties.length===2);
}
export function neutralityBlocksWar(s,actor,target){
 return knownNeutralityBlocksWar(s,actor,target);
}
export function neutralityBlocksAid(s,provider,recipient){
 return knownNeutralityBlocksAid(s,provider,recipient);
}
export function neutralityConflicts(s,owner,partner,type,options={}){return knownNeutralityConflict(s,owner,partner,type,options)}
export function neutralityOfferProblem(s,actor,target,enemy,{recipientReview=false}={}){
 if(!FACTIONS[enemy]||new Set([actor,target,enemy]).size!==3||enemy==='rebels')return 'invalid';
 // The requester knows its own war. A recipient judges the dated proposal
 // as a claim, without inspecting a remote war that may already have ended.
 if(!recipientReview&&!atWar(s,actor,enemy))return 'war';
 if(recipientReview){
  if(atWar(s,target,enemy)||atWar(s,actor,target))return 'belligerent';
  for(const other of [actor,enemy]){
   if(knownAlliance(s,target,other))return 'obligations';
   if(['defensive','offensive','military_access'].some(type=>recordedAgreement(s,target,other,type)))return 'obligations';
   if(['guarantee','military_support'].some(type=>{const t=recordedAgreement(s,target,other,type);return t&&(t.terms?.provider||t.parties[0])===target}))return 'obligations';
  }
 }
 return null;
}

export function visibleAgreements(s,viewer){return (s.agreements||[]).filter(t=>!t.secret||t.parties.includes(viewer))}
// Monthly treaty revenue requires a real connected corridor. This is an
// internal settlement check over actual control, not a player intelligence view.
export function commercialCorridor(s,actor,target){
 const owned=s.regions.filter(r=>r.owner===actor).map(r=>r.id),destinations=new Set(s.regions.filter(r=>r.owner===target).map(r=>r.id));
 if(!owned.length||!destinations.size)return {ok:false,reason:'no_territory'};
 const regions=new Map(s.regions.map(r=>[r.id,r])),queue=owned.map(id=>({id,path:[id],seaLegs:0})),seen=new Set(owned);
 for(let i=0;i<queue.length;i++){
  const current=queue[i];if(destinations.has(current.id))return {ok:true,path:current.path,seaLegs:current.seaLegs};
  for(const edge of ROUTES){const next=edge[0]===current.id?edge[1]:edge[1]===current.id?edge[0]:null;if(!next||seen.has(next)||!regions.has(next))continue;
   if(!nonMilitaryAccessStatus(s,actor,next,regions.get(next).owner,'commercial').allowed)continue;
   seen.add(next);queue.push({id:next,path:[...current.path,next],seaLegs:current.seaLegs+(edge[2]==='sea'?1:0)});
  }
 }
 return {ok:false,reason:'blocked'};
}
function tradeLegMonths(s,from,to){
 const edge=ROUTES.find(route=>route[0]===from&&route[1]===to||route[1]===from&&route[0]===to);
 const terrain=s.regions.find(region=>region.id===to)?.terrain;
 // Winter storms and difficult overland terrain add travel time.
 return 1+(edge?.[2]==='sea'?1:0)+(['hills','desert'].includes(terrain)?1:0)+([12,1,2].includes(s.month)&&(edge?.[2]==='sea'||terrain==='hills')?1:0);
}
function winterTradeHazard(s,cargo,from,to){
 if(![12,1,2].includes(cargo.legStarted.month))return false;
 const edge=ROUTES.find(route=>route[0]===from&&route[1]===to||route[1]===from&&route[0]===to);
 const divisor=edge?.[2]==='sea'?16:s.regions.find(region=>region.id===to)?.terrain==='hills'?32:0;
 if(!divisor)return false;
 let hash=2166136261;
 for(const char of `${cargo.id}:${cargo.leg}:${cargo.legStarted.year}:${cargo.legStarted.month}`)hash=Math.imul(hash^char.charCodeAt(0),16777619);
 return (hash>>>0)%divisor===0;
}
function advanceTradeCargo(s){
 for(const cargo of s.tradeCargo){
  if(cargo.status!=='transit')continue;
  const treaty=s.agreements.find(item=>item.id===cargo.agreementId);
  const active=activeAgreement(s,cargo.from,cargo.to,'trade');
  if(!treaty||!s.factions[cargo.from]||!s.factions[cargo.to]||!active||!(treaty.status==='active'&&date(s)<treaty.expiresAt||active.id===treaty.supersededBy)){
   cargo.status='lost';cargo.reason='treaty_ended';cargo.ended={year:s.year,month:s.month};continue;
  }
  if(cargo.remaining>0){cargo.remaining--;if(cargo.remaining>0)continue}
  const next=cargo.path[cargo.leg+1];
  if(!next){cargo.status='delivered';cargo.delivered={year:s.year,month:s.month};s.factions[cargo.to].treasury+=cargo.value;continue}
  if(winterTradeHazard(s,cargo,cargo.path[cargo.leg],next)){cargo.status='lost';cargo.reason='winter_hazard';cargo.ended={year:s.year,month:s.month};continue}
  const owner=s.regions.find(region=>region.id===next)?.owner;
  if(next===cargo.path.at(-1)&&owner!==cargo.to||!nonMilitaryAccessStatus(s,cargo.from,next,owner,'commercial').allowed){
   cargo.blockedMonths++;if(cargo.blockedMonths>=3){cargo.status='lost';cargo.reason='blocked';cargo.ended={year:s.year,month:s.month}}continue;
  }
  cargo.blockedMonths=0;cargo.leg++;
  if(cargo.leg===cargo.path.length-1){cargo.status='delivered';cargo.delivered={year:s.year,month:s.month};s.factions[cargo.to].treasury+=cargo.value}
  else{cargo.remaining=tradeLegMonths(s,next,cargo.path[cargo.leg+1]);cargo.legStarted={year:s.year,month:s.month}}
 }
 // Retain a short audit trail without growing saves forever.
 const settled=s.tradeCargo.filter(cargo=>cargo.status!=='transit');
 if(settled.length>80){const keep=new Set(settled.slice(-80));s.tradeCargo=s.tradeCargo.filter(cargo=>cargo.status==='transit'||keep.has(cargo))}
}
function dispatchTradeCargo(s,t,from,to){
 const route=commercialCorridor(s,from,to);if(!route.ok||route.path.length<2)return;
 s.tradeCargo.push({id:`trade:${s.nextTradeCargoId++}`,agreementId:t.id,from,to,value:1,path:route.path,leg:0,remaining:tradeLegMonths(s,route.path[0],route.path[1]),blockedMonths:0,dispatched:{year:s.year,month:s.month},legStarted:{year:s.year,month:s.month},status:'transit'});
}
export function agreementCredentials(s,actor){return {diplomacy:hasNationalIdea(s,actor,'diplomacy')?4:0,credibility:Math.max(0,Math.min(100,s.diplomaticCredibility?.[actor]??100))}}
// The sender drafts from dated reports. Only the receiving court can
// establish whether the requested passage is still theirs to grant.
export function validPassageScope(s,actor,target,access,{senderOnly=false}={}){
 if(!access)return true;
 const {permittedParty,permittedTerritories:ids}=access;
 if(permittedParty&&!['both',actor,target].includes(permittedParty))return false;
 if(ids==null)return true;
 return Array.isArray(ids)&&ids.length>0&&ids.every(id=>{
  const owner=senderOnly?reportedControl(s,actor,id)?.owner:s.regions.find(r=>r.id===id)?.owner;
  if(permittedParty===actor)return owner===target;
  if(permittedParty===target)return owner===actor;
  return owner===actor||owner===target;
 });
}

export function checkAgreement(s,actor,target,type,{evaluateRecipient=true,recipientReview=false,proposal=null,credentials=null,access=null,enemy=null,senderOnly=false,compensation=0}={}){
 initializeAgreements(s);const def=AGREEMENT_TYPES[type];
 if(!Number.isInteger(compensation)||compensation<0||compensation>20||compensation&&type!=='military_access')return {ok:false,reason:'invalid'};
 if(!def||actor===target||actor==='rebels'||target==='rebels'||!FACTIONS[actor]||(!recipientReview&&!s.factions[actor])||!s.factions[target])return {ok:false,reason:'invalid'};
 const scopedLetter=senderOnly&&type==='military_access'&&access?.permittedTerritories?.length;
 if((!recipientReview&&!s.regions.some(r=>r.owner===actor))||(!scopedLetter&&!s.regions.some(r=>r.owner===target))||atWar(s,actor,target))return {ok:false,reason:'unavailable'};
 if(recordedAgreement(s,recipientReview?target:actor,recipientReview?actor:target,type))return {ok:false,reason:'existing'};
 if(type==='neutrality'){const reason=neutralityOfferProblem(s,actor,target,enemy,{recipientReview})||(!recipientReview&&!senderOnly?neutralityOfferProblem(s,actor,target,enemy,{recipientReview:true}):null);if(reason)return {ok:false,reason}}
 if(!senderOnly&&neutralityConflicts(s,target,actor,type,{provider:actor})||!recipientReview&&neutralityConflicts(s,actor,target,type,{provider:actor}))return {ok:false,reason:'neutrality'};
 if(!recipientReview&&SUBJECT_TYPES.includes(type)&&!mayBecomeSubject(s,actor,target))return {ok:false,reason:'existing'};
 if(type==='puppet_government'&&!puppetGovernmentCandidate(s,actor,target,{requireRuler:!senderOnly}))return {ok:false,reason:'unavailable'};
 const actorSubject=!recipientReview&&subjectRelation(s,actor)?.terms.subject;
 if(actorSubject?.diplomaticAutonomy==='supervised'&&actorSubject.suzerain!==target)return {ok:false,reason:'autonomy'};
 if(actorSubject?.diplomaticAutonomy==='limited'&&actorSubject.suzerain!==target&&['defensive','offensive','guarantee','military_support',...SUBJECT_TYPES].includes(type))return {ok:false,reason:'autonomy'};
 if(type==='military_access'&&!validPassageScope(s,actor,target,access,{senderOnly}))return {ok:false,reason:'invalid'};
 if(!recipientReview&&s.factions[actor].treasury<def.cost)return {ok:false,reason:'treasury'};
 const relation=knownRelation(s,recipientReview?target:actor,recipientReview?actor:target),offer=recipientReview?(credentials||{}):agreementCredentials(s,actor);
 const credibility=Number.isFinite(offer.credibility)?Math.max(0,Math.min(100,offer.credibility)):100,credit=offer.diplomacy===4?4:0;
 // A received offer carries dated credentials. Missing legacy credentials
 // give no diplomacy bonus; never reconstruct them from foreign live policy.
 // Sender funding and existence are checked when its own court concludes,
 // not used as remote intelligence while the recipient decides.
 const passageCredit=type==='military_access'?Math.min(10,compensation*.8):0;
 const witnessed=recipientReview&&proposal?.actor===actor&&proposal.target===target&&proposal.type===type?endorsementCredit(s,proposal):0;
 if(evaluateRecipient&&relation-(100-credibility)*.4+politicalMemoryAdjustment(s,target,actor)+credit+passageCredit+witnessed<def.threshold)return {ok:false,reason:'declined'};
 if(evaluateRecipient&&!recipientReview&&SUBJECT_TYPES.includes(type)){
  const protectorStrength=s.armies.filter(a=>a.owner===actor).reduce((sum,a)=>sum+Math.max(0,a.men),0);
  const subjectStrength=s.armies.filter(a=>a.owner===target).reduce((sum,a)=>sum+Math.max(0,a.men),0);
  if(protectorStrength<subjectStrength*.75||s.factions[actor].stability<35)return {ok:false,reason:'declined'};
 }
 return {ok:true};
}
export function proposeAgreement(s,actor,target,type,{secret=false,priorConsent=false,access=null,enemy=null,ratification=null,compensation=0}={}){
 if(secret&&SUBJECT_TYPES.includes(type))return {ok:false,reason:'public_required'};
 if(!Number.isInteger(compensation)||compensation<0||compensation>20||compensation&&type!=='military_access')return {ok:false,reason:'invalid'};
 if(ratification){const f=s.factions?.[actor],def=AGREEMENT_TYPES[type];if(!def||!f||f.treasury<def.cost+compensation||!s.regions.some(r=>r.owner===actor)||atWar(s,actor,target)||recordedAgreement(s,actor,target,type)||neutralityConflicts(s,actor,target,type,{provider:actor}))return {ok:false,reason:'unavailable'}}
 const check=checkAgreement(s,actor,target,type,{evaluateRecipient:!priorConsent,access,enemy,compensation});
 // A courier's earlier acceptance cannot authorize a newly circular or
 // multiply held dependency. Ordinary ratifications still preserve sealed
 // consent when only the recipient's private opinion has changed.
 if(!check.ok&&(compensation>0||!ratification||SUBJECT_TYPES.includes(type)))return check;
 const existing=activeAgreement(s,actor,target,type);
 if(existing&&!ratification)return {ok:false,reason:'existing'};
 const def=AGREEMENT_TYPES[type];
 if(s.factions[actor].treasury<def.cost+compensation)return {ok:false,reason:'treasury'};
 s.factions[actor].treasury-=def.cost+compensation;
 // Ratified offers carry compensation with the signed copy. A remote player
 // must not learn that the sender signed from an early treasury increase.
 if(compensation&&!ratification)s.factions[target].treasury+=compensation;
 const t={id:`agreement:${s.nextAgreementId||1}`,type,parties:[actor,target],start:{year:s.year,month:s.month},duration:def.duration,expiresAt:date(s)+def.duration,obligations:[...def.obligations],benefits:[...def.benefits],terms:type==='neutrality'?neutralityTerms(actor,target,enemy):['military_support','guarantee'].includes(type)?{provider:actor,recipient:target}:{kind:type,obligations:[...def.obligations],benefits:[...def.benefits],...(type==='trade'?{marketAccess:true}:{})},termination:'expiry, mutual consent, or breach',diplomaticCost:def.cost,breachPenalty:20,secret:!!secret,status:'active'};
 if(type==='military_access'&&access)t.terms.access={permittedParty:access.permittedParty||'both',permittedTerritories:access.permittedTerritories?[...new Set(access.permittedTerritories)]:null,restrictions:Array.isArray(access.restrictions)?[...access.restrictions]:[]};
 if(compensation)t.terms.compensation={from:actor,to:target,treasury:compensation};
 if(SUBJECT_TYPES.includes(type))t.terms={subject:subjectTerms(type,actor,target,t.start,s)};
 s.nextAgreementId=(s.nextAgreementId||1)+1;
 if(ratification){
  t.reference=ratification.reference;t.paperSequence=ratification.sequence;
  const paper=treatyDocument(t);
  // A returned acceptance still produces the same local paper. Crossing
  // signatures do not create a second set of world-level obligations.
  if(check.ok&&!existing)s.agreements.push(t);
  rememberTreatyCopy(s,paper,[actor],{source:'own_ratification'});rememberPoliticalEvent(s,actor,target,'negotiated_agreement',2);return {ok:true,agreement:paper};
 }
 s.agreements.push(t);rememberTreatyCopy(s,treatyDocument(t));rememberPoliticalEvent(s,target,actor,'negotiated_agreement',2);return {ok:true,agreement:t};
}
export function terminateAgreement(s,id,actor,{mutual=false}={}){
 initializeAgreements(s);const known=knownAgreementToRenounce(s,id,actor),t=s.agreements.find(x=>x.id===id);
 if(!known)return {ok:false,reason:'unavailable'};
 const ended={year:s.year,month:s.month,actor},status=mutual?'terminated':'breached';
 if(t?.status==='active'&&t.parties.includes(actor)){t.status=status;t.ended=ended}
 const document={...known,status,ended};
 if(!mutual)s.diplomaticCredibility[actor]=Math.max(0,(s.diplomaticCredibility[actor]??100)-(known.breachPenalty??20));
 announceTreatyChange(s,document,actor,{relationPenalty:mutual?0:20,memoryWeight:mutual?0:-12});
 return {ok:true};
}
export function advanceAgreements(s){
 initializeAgreements(s);
 // This function is also used by previews and tests. A month settles once.
 const settleLogistics=s.tradeCargoLastAdvancedAt!==date(s);
 if(settleLogistics){s.tradeCargoLastAdvancedAt=date(s);advanceTradeCargo(s);advanceSubjectAidShipments(s)}
 const activeKeys=new Map();
 for(const t of s.agreements){
  if(t.status!=='active')continue;
  if(date(s)>=t.expiresAt||t.parties.some(p=>!s.factions[p])){t.status='expired';t.ended={year:s.year,month:s.month};continue}
  if(atWar(s,t.parties[0],t.parties[1])){t.status='ended_by_war';t.ended={year:s.year,month:s.month};continue}
  const treatyKey=agreementKey(t);
  if(activeKeys.has(treatyKey)){t.status='superseded';t.supersededBy=activeKeys.get(treatyKey);t.ended={year:s.year,month:s.month};continue}
  activeKeys.set(treatyKey,t.id);
  if(settleLogistics&&t.type==='trade')for(const [from,to] of [[t.parties[0],t.parties[1]],[t.parties[1],t.parties[0]]])dispatchTradeCargo(s,t,from,to);
  if(settleLogistics&&SUBJECT_TYPES.includes(t.type)){
   advanceSubjectTreaty(s,t);
   if(t.status!=='active'&&['renounced','ended_by_ruler_change'].includes(t.status))announceTreatyChange(s,treatyDocument(t),t.terms.subject.subject,{relationPenalty:0,memoryWeight:0});
  }
 }
 // A court pays according to its own dated paper and reported wars. A remote
 // withdrawal or collapse cannot silently rewrite the decision before news arrives.
 s.world.agreementExecution||={};
 for(const actor of Object.keys(s.factions)){
  const f=s.factions[actor];
  const papers=knownTreatyDocuments(s,actor,'agreement');
  const executionKey=t=>`${agreementKey(t)}:${actor}:${date(s)}`;
  for(const t of papers)if(s.world.agreementExecution[`${t.id}:${actor}:${date(s)}`])s.world.agreementExecution[executionKey(t)]=true;
  for(const t of papers){
   const paidKey=executionKey(t);
   if(s.world.agreementExecution[paidKey])continue;
   if(t.type==='military_support'&&s.month%3===0&&(t.terms?.provider||t.parties[0])===actor){
    const destination=t.terms?.recipient||t.parties[1],recipient=s.factions[destination];
    const knownWar=reportedDiplomacy(s,actor).some(r=>r.kind==='war'&&r.status==='active'&&r.parties.includes(destination)&&Number.isFinite(r.year*12+r.month)&&r.year*12+r.month<=date(s));
    if(knownWar&&!neutralityBlocksAid(s,actor,destination)&&f.treasury>=12&&f.food>=12){f.treasury-=2;f.food-=2;s.world.agreementExecution[paidKey]=true;if(recipient){recipient.treasury+=2;recipient.food+=2;rememberPoliticalEvent(s,destination,actor,'military_aid',1)}}
   }
   if(t.type==='political'&&s.month%6===0&&f.treasury>=10){f.treasury--;f.stability=Math.min(100,f.stability+1);s.world.agreementExecution[paidKey]=true}
  }
 }
 if(Object.keys(s.world.agreementExecution).length>500){for(const key of Object.keys(s.world.agreementExecution))if(Number(key.split(':').at(-1))<date(s)-12)delete s.world.agreementExecution[key]}
 // Reputation fades slowly; a record of the actual breach remains in the treaty.
 if(settleLogistics&&s.month===1)for(const actor of Object.keys(s.diplomaticCredibility))s.diplomaticCredibility[actor]=Math.min(100,s.diplomaticCredibility[actor]+1);
}


