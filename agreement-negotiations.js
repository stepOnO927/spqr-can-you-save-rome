import {FACTIONS} from './data.js?v=world-main-merge-1';
import {recordedAgreement,knownAlliance,rememberTreatyCopy,treatyDocument,receiveSignedTreatyCopy} from './treaty-observation.js?v=treaty-observation-1';
import {AGREEMENT_TYPES,fullAllianceTerms,neutralityOfferProblem,neutralityConflicts,agreementCredentials,checkAgreement,validPassageScope,proposeAgreement} from './agreements.js?v=world-main-merge-1';
import {SUBJECT_TYPES} from './suzerainty.js?v=world-main-merge-1';
import {rememberPoliticalEvent} from './political-memory.js?v=world-main-merge-1';
import {hasDiplomaticSeat,diplomaticCitySite} from './political-seat.js';

import {diplomaticFunds} from './diplomatic-budget.js';
import {agreementEndorsers} from './agreement-endorsement.js';

export const COURIER_COST=2;
const proposalDefinition=type=>type==='full_alliance'?{cost:0}:AGREEMENT_TYPES[type];
const knownCommitment=(s,viewer,other,type)=>type==='full_alliance'?knownAlliance(s,viewer,other):recordedAgreement(s,viewer,other,type);
const passageOverlaps=(prior,next,actor)=>Array.isArray(prior?.permittedTerritories)&&prior.permittedTerritories.length&&(!next?.permittedParty||['both',actor].includes(next.permittedParty))&&(!Array.isArray(next?.permittedTerritories)||prior.permittedTerritories.some(id=>next.permittedTerritories.includes(id)));
function roll(letter,salt){let h=((letter.seed??0)^salt)>>>0;for(const c of `${letter.id}:${letter.sent.year}:${letter.sent.month}:${letter.actor}:${letter.target}`)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;h^=h>>>16;h=Math.imul(h,0x7feb352d)>>>0;h^=h>>>15;h=Math.imul(h,0x846ca68b)>>>0;h^=h>>>16;return (h>>>0)/4294967296}

function nextProposalId(s){
 let id=Math.max(1,s.world.nextAgreementLetter||1,...(s.world.agreementLetters||[]).map(x=>(Number.isSafeInteger(x.id)?x.id:0)+1));
 for(const r of Object.values(s.world.diplomaticKnowledge||{}))for(const d of Object.values(r||{})){const m=/^agreement-letter:(\d+)$/.exec(d.reference||'');if(m)id=Math.max(id,Number(m[1])+1)}
 s.world.nextAgreementLetter=id+1;return id;
}

// Sending a proposal cannot inspect the recipient's hidden decision. The
// courier fee is paid now; the treaty's own cost is paid only if concluded.
export function sendAgreementProposal(s,actor,target,type,{secret=false,access=null,enemy=null,compensation=0,endorser=null}={}){
 if(secret&&SUBJECT_TYPES.includes(type))return {ok:false,reason:'public_required'};
 if(!Number.isInteger(compensation)||compensation<0||compensation>20||compensation&&type!=='military_access')return {ok:false,reason:'invalid'};
 const def=proposalDefinition(type),f=s.factions?.[actor];if(!def||!f||!s.factions?.[target]||actor===target||actor==='rebels'||target==='rebels')return {ok:false,reason:'invalid'};
 if(type!=='full_alliance'){const check=checkAgreement(s,actor,target,type,{evaluateRecipient:false,access,enemy,senderOnly:true,compensation});if(!check.ok)return check}
 if(type==='military_access'&&(s.world?.agreementLetters||[]).some(x=>x.actor===actor&&x.target===target&&x.type===type&&x.status==='refused'&&Number.isInteger(x.abandonedUntil)&&x.abandonedUntil>s.year*12+s.month&&passageOverlaps(x.access,access,actor)))return {ok:false,reason:'abandoned'};
 if(!(type==='full_alliance'?hasDiplomaticSeat(s,actor)&&hasDiplomaticSeat(s,target):s.regions.some(r=>r.owner===actor))||s.wars.some(w=>w.includes(actor)&&w.includes(target)))return {ok:false,reason:'unavailable'};
 if(knownCommitment(s,actor,target,type))return {ok:false,reason:'existing'};
 s.world.agreementLetters||=[];if(s.world.agreementLetters.some(x=>x.actor===actor&&x.target===target&&x.status==='pending'))return {ok:false,reason:'pending'};
 // Keep a visiting court's share of committed expenses out of new bids.
 // Courts without an appointment retain their normal treaty policy.
 const committed=s.world.aiSocialGatherings?.some(e=>e.status==='scheduled'&&(e.actor===actor||e.target===actor)||
  e.actor===actor&&e.returnTrip?.status==='waiting');
 const available=committed?diplomaticFunds(s,actor):f.treasury;
 if(available<COURIER_COST+def.cost+compensation)return {ok:false,reason:'treasury'};
 if(type==='neutrality'){const reason=neutralityOfferProblem(s,actor,target,enemy);if(reason)return {ok:false,reason}}
 if(neutralityConflicts(s,actor,target,type))return {ok:false,reason:'neutrality'};
 // AI courts use their own best available witness only when the additional
 // filing fee leaves enough for the treaty. Player signatures are opt-in.
 const auto=actor!==s.player&&endorser===null&&available>=COURIER_COST+def.cost+compensation+1;
 const candidates=auto||endorser!==null?agreementEndorsers(s,actor,target,type):[];
 const endorsement=auto?candidates[0]:candidates.find(row=>row.id===endorser);
 if(endorser!==null&&!endorsement)return {ok:false,reason:'endorser'};
 const cost=COURIER_COST+(endorsement?1:0);
 if(available<cost+def.cost+compensation)return {ok:false,reason:'treasury'};
 const id=nextProposalId(s);f.treasury-=cost;
 const city=diplomaticCitySite(s,actor);if(city)city.treasury=f.treasury;
 const letter={id,actor,target,type,secret:!!secret,access:access?structuredClone(access):null,...(compensation?{compensation}:{}),...(type==='neutrality'?{enemy,warGeneration:s.world.warGenerations?.[[actor,enemy].sort().join(':')]||0}:{}),...(endorsement?{endorsement}:{}),credentials:agreementCredentials(s,actor),status:'pending',phase:'outbound',remaining:2,sent:{year:s.year,month:s.month},seed:(s.seed??0)>>>0};s.world.agreementLetters.push(letter);
 if(s.world.agreementLetters.length>100){const i=s.world.agreementLetters.findIndex(x=>x.status!=='pending');if(i>=0)s.world.agreementLetters.splice(i,1)}
 return {ok:true,id,cost,months:4};
}

// The recipient's evaluation is sealed while the answer returns. Both legs
// can fail; no private reason is exposed when a letter never arrives.
export function answerAgreementProposal(s,id,decision){
 const letter=(s.world?.agreementLetters||[]).find(x=>x.id===id&&x.status==='pending'&&x.phase==='awaiting_player'&&x.target===s.player);
 if(!letter||!['accept_agreement','refuse','ignore'].includes(decision))return {ok:false,reason:'unavailable'};
 if(decision==='accept_agreement'&&knownCommitment(s,letter.target,letter.actor,letter.type))return {ok:false,reason:'existing'};
 if(decision==='accept_agreement'&&letter.type==='military_access'&&!validPassageScope(s,letter.actor,letter.target,letter.access))return {ok:false,reason:'invalid'};
 if(decision==='accept_agreement'&&letter.type==='neutrality'&&neutralityOfferProblem(s,letter.actor,letter.target,letter.enemy,{recipientReview:true}))return {ok:false,reason:'neutrality_offer'};
 if(decision==='accept_agreement'&&neutralityConflicts(s,letter.target,letter.actor,letter.type,{provider:letter.actor}))return {ok:false,reason:'neutrality'};
 const outcome=decision==='accept_agreement'?'accepted':decision==='refuse'?'refused':'no_reply';
 letter.playerDecision=outcome;letter.sealed={outcome,year:s.year,month:s.month};letter.phase='return';letter.remaining=2;return {ok:true};
}

// Ratification is an action at the sender's own court, on receiving the
// dated acceptance. It cannot return a refusal derived from a foreign event.
function ratify(s,letter,checkAlliance){
 const {actor,target,type}=letter,def=proposalDefinition(type),f=s.factions[actor],compensation=letter.compensation||0;
 if(!def)return false;
 if(!f||!(type==='full_alliance'?hasDiplomaticSeat(s,actor)&&hasDiplomaticSeat(s,target):s.regions.some(r=>r.owner===actor))||s.wars.some(w=>w.includes(actor)&&w.includes(target))||f.treasury<def.cost+compensation)return false;
 if(knownCommitment(s,actor,target,type))return false;
 if(neutralityConflicts(s,actor,target,type,{provider:actor}))return false;
 if(type==='neutrality'&&(neutralityOfferProblem(s,actor,target,letter.enemy)||(s.world.warGenerations?.[[actor,letter.enemy].sort().join(':')]||0)!==(letter.warGeneration||0)))return false;
 const reference='agreement-letter:'+letter.id;let document;
 if(type==='full_alliance'){
  const pact=[actor,target,{...fullAllianceTerms(s),reference}],legal=checkAlliance(s,actor,target,{priorConsent:true});
  document={...treatyDocument(pact,'alliance'),paperSequence:letter.id};
  if(legal&&!s.alliances.some(p=>p[0]!==p[1]&&p.slice(0,2).includes(actor)&&p.slice(0,2).includes(target)))s.alliances.push(pact);
  rememberTreatyCopy(s,document,[actor],{source:'own_ratification'});
  rememberPoliticalEvent(s,actor,target,'negotiated_agreement',2);
 }else{
  const result=proposeAgreement(s,actor,target,type,{secret:letter.secret,priorConsent:true,access:letter.access,enemy:letter.enemy,compensation,ratification:{reference,sequence:letter.id}});
  if(!result.ok)return false;document=result.agreement;
 }
 letter.agreement=document.id;letter.ratified={year:s.year,month:s.month};
 letter.signedCopy={document:structuredClone(document),remaining:2,status:'traveling',warGeneration:s.world.warGenerations?.[[actor,target].sort().join(':')]||0};
 return true;
}

function advanceSignedCopy(s,letter){
 const c=letter.signedCopy;if(c?.status!=='traveling'||--c.remaining>0)return;
 if(roll(letter,0x2195b3c7)<.1){c.status='lost';return}
 if(!s.factions[letter.target]||!(letter.type==='full_alliance'?hasDiplomaticSeat(s,letter.target):s.regions.some(r=>r.owner===letter.target))){c.status='undeliverable';return}
 c.status='received';c.received={year:s.year,month:s.month};
 if(letter.compensation&&!c.compensationDelivered){s.factions[letter.target].treasury+=letter.compensation;c.compensationDelivered=true}
 receiveSignedTreatyCopy(s,c.document,letter.target,{sender:letter.actor,warGeneration:c.warGeneration});
}

// Migration bridge for native treaty mail already dispatched by older saves.
// Its offer and response use their existing physical couriers. Only after
// that response really arrives do we enter the ordinary local ratification
// and signed-copy protocol; no fee is invented for the old dispatch.
export function adoptReturnedAgreement(s,message,response,{checkAlliance=()=>false}={}){
 if(!['treaty','full_alliance'].includes(message.context?.kind)||response.choice!=='accept'||message.delivery!=='received'||response.lost||!Number.isFinite(response.arrival)||response.arrival>s.year*12+s.month)return {ok:false,reason:'unavailable'};
 s.world.agreementLetters||=[];
 const existing=s.world.agreementLetters.find(x=>x.legacyMailId===message.id);if(existing)return {ok:existing.status==='accepted',id:existing.id};
 const type=message.context.kind==='full_alliance'?'full_alliance':message.context.treatyType;if(!proposalDefinition(type))return {ok:false,reason:'invalid'};
 const id=nextProposalId(s);
 const letter={id,actor:message.senderFaction,target:message.recipient,type,secret:message.confidentiality==='secret',credentials:structuredClone(message.context.credentials||{}),sent:structuredClone(message.created),seed:message.courierSeed??s.seed??0,legacyMailId:message.id,threadId:message.threadId,status:'pending',phase:'return',answered:{year:response.year,month:response.month},...(message.recipient===s.player?{playerDecision:'accepted'}:{})};
 letter.status=ratify(s,letter,checkAlliance)?'accepted':'lapsed';letter.phase='delivered';letter.delivered={year:s.year,month:s.month};s.world.agreementLetters.push(letter);message.context.agreementProposalId=id;
 return {ok:letter.status==='accepted',id};
}

export function advanceAgreementProposals(s,{checkAlliance=()=>false,autoplayPlayer=false}={}){
 for(const letter of s.world?.agreementLetters||[]){
  // Old saves may have an acceptance already back at the sender but still
  // waiting for confirmation. Preserve that consent and the remaining leg;
  // do not invent an earlier payment or an already delivered signed copy.
  if(letter.status==='pending'&&letter.phase==='confirmation'){
   const remaining=Math.max(1,letter.remaining||1);
   letter.status=ratify(s,letter,checkAlliance)?'accepted':'lapsed';letter.phase='delivered';letter.delivered={year:s.year,month:s.month};
   if(letter.signedCopy)letter.signedCopy.remaining=remaining;
   continue;
  }
  if(letter.status!=='pending'){advanceSignedCopy(s,letter);continue}
  if(letter.status==='pending'&&letter.phase==='awaiting_player'){
   if(--letter.remaining<=0){letter.playerDecision='no_reply';letter.sealed={outcome:'no_reply',year:s.year,month:s.month};letter.phase='return';letter.remaining=2}continue;
  }
  if(letter.status!=='pending'||--letter.remaining>0)continue;
  if(letter.phase==='outbound'){
   if(roll(letter,0x349a61f3)<.1){letter.sealed={outcome:'no_reply',year:s.year,month:s.month};letter.phase='return';letter.remaining=2;continue}
   if(!autoplayPlayer&&letter.target===s.player&&letter.actor!==s.player){letter.phase='awaiting_player';letter.remaining=6;continue}
   const result=letter.type==='full_alliance'?{ok:checkAlliance(s,letter.actor,letter.target,{recipientReview:true}),reason:'declined'}:checkAgreement(s,letter.actor,letter.target,letter.type,{recipientReview:true,proposal:letter,credentials:letter.credentials,access:letter.access,enemy:letter.enemy,compensation:letter.compensation||0});
   const outcome=!result.ok?(result.reason==='declined'?'refused':'unavailable'):roll(letter,0x92f03d41)<.15?'refused':'accepted';
   letter.sealed={outcome,year:s.year,month:s.month};letter.phase='return';letter.remaining=2;continue;
  }
  const outcome=roll(letter,0x8de729b5)<.1?'no_reply':letter.sealed?.outcome||'no_reply';
  if(outcome==='accepted')letter.status=ratify(s,letter,checkAlliance)?'accepted':'lapsed';
  else letter.status=outcome==='refused'?'refused':'no_reply';
  letter.answered=letter.sealed?{year:letter.sealed.year,month:letter.sealed.month}:null;delete letter.sealed;letter.phase='delivered';letter.delivered={year:s.year,month:s.month};
  if(letter.actor===s.player){const texts={accepted:['A diplomatic agreement was concluded.','外交条约已达成。'],refused:['The other court declined the proposed agreement.','对方拒绝了条约提议。'],lapsed:['The proposed agreement could not be concluded under current conditions.','当前条件下无法最终达成条约。'],no_reply:['No agreement reply arrived; a letter may have been lost.','未收到条约回信；书信可能遗失。']};const [en,zh]=texts[letter.status];s.log.unshift({year:s.year,month:s.month,en,zh});s.log=s.log.slice(0,80)}
 }
}


