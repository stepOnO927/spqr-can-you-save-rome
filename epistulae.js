import {REGIONS,ROUTES,FACTIONS} from './data.js?v=world-main-merge-1';
import {answerMunicipalAccord} from './municipal-accord.js';
import {isCouncilInvite,councilEnvelope,inviteToCouncil,resolveCouncilVisit,closeCouncilVisit} from './local-court-visits.js';
import {COMMODITIES} from './market-goods.js?v=world-main-merge-1';
import {sendAgreementProposal,adoptReturnedAgreement} from './agreement-negotiations.js?v=world-main-merge-1';
import {knownRelation,knownAlliance,knownTreatyDocuments,recordedAgreement} from './treaty-observation.js?v=treaty-observation-1';
import {reportedControl} from './control-intelligence.js?v=world-main-merge-1';
import {CHARACTER_CATALOG,ageRange} from './characters.js?v=world-main-merge-1';
import {AGREEMENT_TYPES,checkAgreement,neutralityConflicts,neutralityBlocksAid} from './agreements.js?v=world-main-merge-1';
import {formatChronicleEntry} from './chronicle.js?v=world-main-merge-1';
import {campaignDate} from './campaign-date.js?v=world-main-merge-1';
import {initializePersonnel,applyWarPersonnel} from './epistulae-personnel.js?v=world-main-merge-1';
import {fictionalPortraitKey,observedFictionalPortrait} from './portrait-registry.js?v=world-main-merge-1';
import {rememberPoliticalEvent,rememberPersonalEvent} from './political-memory.js?v=world-main-merge-1';
import {recordLegendEvidence} from './legend.js?v=world-main-merge-1';
import {canMediate,knownDiplomaticTargets,requestMediation} from './civil-war.js?v=world-main-merge-1';
import {voteCoalitionMotion} from './coalition-motions.js?v=world-main-merge-1';
import {voteCommercialLeagueMotion,answerCommercialLeagueAdmission} from './commercial-league-politics.js?v=city-league-1';
import {answerCulturalLeagueOffer} from './cultural-leagues.js';
import {answerCulturalLeagueAdmission,voteCulturalLeagueMotion} from './cultural-league-politics.js';
import {storedCorrespondentName} from './person-knowledge.js?v=world-main-merge-1';
import {initializeCursus} from './cursus-honorum.js?v=world-main-merge-1';
import {earnedEpithets,legendName} from './legend.js?v=world-main-merge-1';
import {answerCoalitionAidRequest,COALITION_AID} from './coalition-assistance.js?v=world-main-merge-1';
import {peaceTermsText,peaceTitleTermsText,peaceWarIsCurrent} from './peace-terms.js?v=world-main-merge-1';
import {transferTerritory} from './territory.js';
import {answerLocalLeagueOffer,localLeagueEntity} from './local-leagues.js';
import {answerLocalLeagueAdmission,voteLocalLeagueMotion} from './local-league-governance.js';
import {closeKin} from './social-kinship.js';
import {personTravelRoute} from './person-travel-route.js';
import {nonMilitaryAccessStatus} from './border-access.js?v=world-main-merge-1';
import {recordBrokenVisit,reconcileVisit} from './social-obligations.js';
import {officeCandidates,officeOf,appointOffice,localGovernor} from './office-system.js?v=world-main-merge-1';
import {dynasticSocialOccasion,weddingStillValid,funeralStillValid,militaryCeremonyAvailable,gatheringActivityResult,festivalInvitation,holdFestival} from './dynastic-social-occasions.js';
import {banquetInvitation,composeLetter,composeReply} from './living-letters.js?v=living-letters-1';
import {previewPersonTravel,startPersonTravel,personTravelChoices} from './personal-diplomacy.js?v=world-main-merge-1';

const monthIndex = (year, month) => year * 12 + month;
const pair = (a, b) => [a, b].sort().join(':');
const atWar = (s, a, b) => (s.wars || []).some(w => w.includes(a) && w.includes(b));
// A stored theater is the last known position while a person travels or marches.
// It must not be treated as physical attendance at a gathering.
function presentAtGathering(s,person,venue,faction=s.player){
  return !!venue&&!!person?.alive&&person.faction===faction&&!person.missing&&!person.travel&&
    !['seriously_ill','dying','deceased','incapacitated'].includes(person.health)&&person.location===venue&&
    !(s.armies||[]).some(a=>a.characterId===person.id&&a.move);
}
const name = id => CHARACTER_CATALOG[id]?.name || FACTIONS[id]?.short || [id, id];
// A court without a named author must never inherit a person's identity from a faction ID.
const factionName = id => FACTIONS[id]?.name || ["Unknown faction","未知势力"];
const home = (s, faction) => s.regions.find(r => r.owner === faction)?.id || null;
const historicalPortraits=new Set(['caesar','pompey','cleopatra','arsinoe','orodes','artavasdes','ptolemy','juba','bocchus','bogud','pacorus','antony','cato','scipio','labienus','cicero','lepidus','deiotarus','pharnaces']);
const portrait=(s,id)=>!id?null:historicalPortraits.has(id)?id:id.startsWith('fictional:')?(s.world.characters[id]?.faction===s.player?fictionalPortraitKey(s,id):observedFictionalPortrait(s,id)):null;
// A stable per-letter roll does not consume battle or diplomacy randomness.
// The sender is not told whether a missing letter or answer was lost.
function courierLost(s,m,leg='outbound'){
  if(m.senderFaction===m.recipient||!Number.isFinite(m.courierSeed))return false;
  let h=((m.courierSeed??0)^0x9e3779b9)>>>0;
  for(const c of `${m.id}:${leg}`)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;
  h^=h>>>16;h=Math.imul(h,0x7feb352d)>>>0;h^=h>>>15;
  return (h>>>0)/4294967296 < (m.courierRisk??.08);
}

export function initializeMail(s) {
  if (!s.mail || typeof s.mail !== 'object') s.mail = {};
  s.mail.messages ||= [];
  s.mail.nextId ||= 1;
  s.mail.generated ||= {};
  s.mail.preferences ||= {muteRoutine:false, pauseCritical:false, autoArchiveRoutine:false};
  s.mail.warPolicies ||= {};
  s.mail.events ||= [];
  s.mail.venues ||= {};
  initializePersonnel(s);
  return s.mail;
}

// A theater route is an operational approximation, never an instant courier.
export function courierMonths(s, source, destination, urgent = false) {
  if (!source || !destination) return urgent ? 2 : 4;
  if (source === destination) return 1;
  const queue = [[source, 0]], best = new Map([[source,0]]);
  while (queue.length) {
    queue.sort((a,b)=>a[1]-b[1]);
    const [place, distance] = queue.shift();
    if(distance!==best.get(place))continue;
    if(place===destination)return Math.max(1,urgent?Math.ceil(distance/2):distance);
    for (const [a, b, kind] of ROUTES) {
      const next = a === place ? b : b === place ? a : null;
      if (!next) continue;
      const cost = distance + (kind === 'sea' ? 2 : 1);
      if(cost >= (best.get(next)??Infinity))continue;
      best.set(next,cost);queue.push([next,cost]);
    }
  }
  return urgent ? 2 : 4;
}

// A promise and a paid departure are separate decisions. Only quote roads
// known to the traveler. Actual control is checked again at each crossing.
function invitationJourney(s,m,person,available){
  if(!presentAtGathering(s,person,person.location))return {reason:'unavailable'};
  if(person.location===m.context.region)return {reason:'present'};
  if(atWar(s,s.player,m.senderFaction))return {reason:'war'};
  const routes=personTravelChoices(s,person.id,m.context.region,'diplomatic');
  if(!routes.length)return {reason:'unavailable'};
  const timely=routes.filter(route=>route.months<=available);
  if(!timely.length)return {reason:'late'};
  const route=timely.find(row=>row.affordable);
  if(!route)return {reason:'treasury',cost:timely.at(-1).cost};
  // Bind the click to this traveler, origin, letter, deadline and exact route.
  const ticket=JSON.stringify([m.id,m.context.date,person.id,person.location,route]);
  return {cost:route.cost,months:route.months,unconfirmed:route.unconfirmed.length,ticket,route};
}

// Only the player's own known, stationary people are offered as delegates.
// Recompute at confirmation so a stale selection cannot silently switch people.
export function gatheringPlan(s,m){
  if(!['banquet','foreign_gathering'].includes(m?.context?.kind)||m.recipient!==s.player)return null;
  const foreign=m.context.foreign===true||m.context.kind==='foreign_gathering';
  if(!foreign&&m.senderFaction!==s.player)return null;
  if(foreign&&(m.senderFaction===s.player||!s.regions.some(r=>r.id===m.context.region)||!Number.isInteger(m.context.date)||m.context.date<=monthIndex(s.year,s.month)))return null;
  const host=s.world?.characters?.[m.senderId],guest=s.world?.characters?.[m.context.leader];
  const knownLocation=p=>p?.alive&&p.faction===s.player&&!p.missing&&!p.travel&&p.location&&
    !(s.armies||[]).some(a=>a.characterId===p.id&&a.move);
  // A received foreign invitation discloses its venue, not the host's present position.
  if((!foreign&&!knownLocation(host))||!knownLocation(guest)||(!foreign&&host.id===guest.id)||!s.regions.some(r=>r.id===guest.location))return null;
  const venue=foreign?m.context.region:host.location;
  if(!s.regions.some(r=>r.id===venue))return null;
  const date=foreign?m.context.date:m.context.eventDate??monthIndex(s.year,s.month)+courierMonths(s,guest.location,venue);
  const council=isCouncilInvite(m),interactive=council||!foreign&&Number.isFinite(m.context.eventDate);
  const travelFor=p=>p.location===venue?{ok:!council||presentAtGathering(s,p,venue),months:0,cost:0}:previewPersonTravel(s,p.id,venue,{purpose:council?'diplomatic':'civilian'});
  const travel=travelFor(guest),available=date-monthIndex(s.year,s.month)-1;
  const identified=p=>{const id=p?.id,entry=CHARACTER_CATALOG[id],saved=s.world?.dynasties?.catalog?.[id];return typeof id==='string'&&Array.isArray(entry?.name)&&entry.name.length>=2&&entry.name.every(x=>typeof x==='string'&&x.trim())&&(!id.startsWith('fictional:')||(saved?.fictional&&Array.isArray(saved.name)&&JSON.stringify(saved.name)===JSON.stringify(entry.name)))};
  const oldEnough=p=>{if(p.id.startsWith('fictional:')){const birth=s.world.dynasties?.catalog?.[p.id]?.birth;return Number.isFinite(p.birthYear)&&Array.isArray(birth)&&birth.length===2&&birth.every(Number.isFinite)&&s.year-Math.max(...birth)-1>=16}const age=ageRange(p.id,s.year);return age?age[0]>=16:true};
  const candidates=Object.values(s.world.characters).filter(p=>p.id!==guest.id&&p.id!==m.senderId&&identified(p)&&oldEnough(p)&&presentAtGathering(s,p,guest.location)&&(!interactive||(travelFor(p).ok&&travelFor(p).months<=available))&&
    !(s.mail?.events||[]).some(e=>e.status==='scheduled'&&e.date===date&&e.participantId===p.id)).map(p=>p.id);
  const canAttend=!interactive||(travel.ok&&travel.months<=available&&(!council||presentAtGathering(s,guest,guest.location)));
  if(interactive&&(available<0||(!canAttend&&!candidates.length)))return null;
  const delegateTrips=council?Object.fromEntries(candidates.map(id=>{const {cost,months}=travelFor(s.world.characters[id]);return [id,{cost,months}]})):null;
  const departures=foreign&&!council?Object.fromEntries([guest.id,...candidates].map(id=>
    [id,invitationJourney(s,m,s.world.characters[id],available)])):null;
  return {date,venue,candidates,canAttend,...(departures?{departures}:{}),...(council?{delegateTrips}:{}),travel:interactive&&canAttend?{months:travel.months,cost:travel.cost}:null};
}

export function sendLetter(s, spec) {
  const mail = initializeMail(s);
  const {senderId, senderInstitution, senderFaction, recipient, category = 'personal'} = spec;
  // A sealed aid reply can outlive the court that dispatched it; its arrival
  // must not disclose that court's subsequent hidden disappearance.
  // A dispatched institutional letter can outlive its sending court; arrival
  // must not disclose a later, undiscovered disappearance.
  const formerInstitutionalSender=['aid_result','coalition_offer','coalition_result','commercial_league_offer','commercial_league_result','commercial_league_admission','commercial_league_admission_result','commercial_league_motion','commercial_league_motion_result','cultural_league_offer','cultural_league_result','cultural_league_admission','cultural_league_admission_result','cultural_league_motion','cultural_league_motion_result','coalition_defense_call','coalition_aid_result','agreement_offer','agreement_confirmation','agreement_result','border_explanation_result','border_policy_notice','border_protest','territorial_claim_notice','territorial_claim_protest','territorial_claim_result','asylum_result','family_marriage_result','family_accord_result','agent_release_request','official_inquiry','peace','inquiry_result','personal_audience_result','treaty_notice'].includes(spec.context?.kind)&&!senderId&&senderInstitution===senderFaction&&!!FACTIONS[senderFaction];
  const localLeagueSender=['local_league_invitation','local_league_admission','local_league_motion'].includes(spec.context?.kind)&&!senderId&&senderInstitution===senderFaction&&localLeagueEntity(s,senderFaction)?.controller===senderFaction;
  if (((!s.factions?.[senderFaction]&&!formerInstitutionalSender&&!localLeagueSender) || (!s.factions?.[recipient]&&!(spec.recipientKnown&&FACTIONS[recipient])))&&!councilEnvelope(s,spec) || (senderFaction === recipient && category === 'diplomatic')) return {ok:false, reason:'faction'};
  if (senderId && (!s.world?.characters?.[senderId]||!s.world.characters[senderId].alive||s.world.characters[senderId].faction!==senderFaction)) return {ok:false, reason:'sender'};
  if (!senderId && senderInstitution !== senderFaction) return {ok:false, reason:'sender'};
  if(spec.context?.kind==='war'&&!atWar(s,senderFaction,recipient))return {ok:false,reason:'war'};
  if(spec.context?.kind==='banquet'&&!spec.context.foreign&&spec.context.venueId){
    const venue=mail.venues?.[spec.context.venueId];
    if(!venue||!s.regions.some(r=>r.id===venue.territoryId)||!Number.isFinite(spec.context.eventDate)||spec.context.eventDate<=monthIndex(s.year,s.month)||
      !(spec.context.guestIds||[]).every(id=>s.world.characters[id]?.alive&&CHARACTER_CATALOG[id]))return {ok:false,reason:'event'};
  }
  const source = spec.source || (senderId ? s.world.characters[senderId].location : null) || home(s, senderFaction);
  const destination = spec.destinationKnown===false ? null : spec.destination || home(s, recipient);
  const sent = monthIndex(s.year, s.month);
  const travel = courierMonths(s, source, destination, spec.priority === 'critical');
  const id = 'mail:' + mail.nextId++;
  const letter = {
    id, threadId:spec.threadId || id, senderId:senderId || null, senderInstitution:senderInstitution || null,
    senderFaction, recipient, senderName:senderId && category==='personal' && senderFaction===recipient && earnedEpithets(s,senderId,recipient).length ? [legendName(s,senderId,'en',recipient),legendName(s,senderId,'zh',recipient)] : senderId ? name(senderId) : [...factionName(senderFaction)],
    senderPortrait:portrait(s,senderId),
    subject:spec.subject, body:composeLetter(s,spec), category, priority:spec.priority || 'routine',
    created:{year:s.year, month:s.month}, arrival:sent + travel, courierSeed:(s.seed??0)>>>0,
    courierRisk:atWar(s,senderFaction,recipient)?.16:.08,
    source, destination, delivery:'traveling', read:false, archived:false,
    responses:[], options:spec.options || [], eventId:spec.eventId || null,
    context:spec.context || null, confidentiality:spec.confidentiality || 'ordinary',
    confidence:spec.confidence || null, expires:spec.expires || null,
    politicalState:spec.politicalState || null, recipientId:spec.recipientId || null
  };
  mail.messages.push(letter);
  return {ok:true, letter};
}

// A peace between two courts cannot extinguish a third court's title. The
// claimant learns of the change only when this dated courier actually arrives.
export function syncTerritorialClaimLetters(s){
 for(const claim of s.world?.territorialClaimNotices||[]){
  if(claim.noticeMailId!==null||claim.status!=='pending')continue;
  const place=s.regions.find(r=>r.id===claim.region),controller=factionName(claim.to);
  const result=sendLetter(s,{senderInstitution:claim.from,senderFaction:claim.from,recipient:claim.claimant,category:'diplomatic',priority:'important',source:home(s,claim.from),destination:home(s,claim.claimant),subject:['Peace transferred disputed control','议和移交争议地区控制权'],body:[`A peace dated ${campaignDate(claim.issued.month,claim.issued.year,'en')} transferred control of ${place?.name?.[0]||claim.region} to ${controller[0]}. Your legal claim was not signed away. This notice may arrive after later changes.`,`一项日期为${campaignDate(claim.issued.month,claim.issued.year,'zh')}的议和协议将${place?.name?.[1]||claim.region}控制权交予${controller[1]}。本方未签署放弃法理主张；信件送达时局势可能已有变化。`],options:['claim_protest','claim_reserve'],context:{kind:'territorial_claim_notice',claimId:claim.id,region:claim.region}});
  claim.noticeMailId=result.ok?result.letter.id:'unavailable';
 }
}
export function syncLocalLeagueLetters(s){
 for(const offer of s.world?.localLeagueOffers||[]){
  if(offer.status!=='awaiting_decision'||offer.humanRecipient!==s.player||offer.mailId)continue;
  const founder=localLeagueEntity(s,offer.founder),recipient=localLeagueEntity(s,s.player);
  if(!founder||!recipient)continue;
  const result=sendLetter(s,{senderInstitution:offer.founder,senderFaction:offer.founder,recipient:s.player,category:'diplomatic',priority:'important',source:founder.theater,destination:recipient.theater,subject:['Invitation to a regional league','区域地方同盟邀请'],body:[`${founder.name[0]} invites your city and ${offer.memberNames[offer.parties.find(id=>id!==offer.founder&&id!==s.player)]?.[0]} to a three-court regional defense league. Each invited member contributes 2 treasury only if both accept and their replies arrive; the founder has already committed 3. Sovereignty and armies remain separate. Members pay up to 1 treasury per quarter and may send limited, lawful food and militia aid to a besieged member. Your reply takes two months and may be lost.`,` ${founder.name[1]}邀请本城与${offer.memberNames[offer.parties.find(id=>id!==offer.founder&&id!==s.player)]?.[1]}组成三方区域防卫同盟。两名受邀方都接受且回信送达后，各出2国库；发起方已出3国库。各方主权与军队独立。成员每季最多缴1国库，可在合法通路上向被围成员提供有限粮食与民兵支援。本方回信需两个月，也可能遗失。`],options:['accept_local_league','refuse'],context:{kind:'local_league_invitation',offerId:offer.id}});
  if(result.ok){offer.mailId=result.letter.id;result.letter.senderName=[...founder.name];result.letter.created={...offer.sent};result.letter.arrival=monthIndex(s.year,s.month);result.letter.delivery='received'}
 }
}
export function syncLocalLeagueAdmissionLetters(s){
 for(const item of s.world?.localLeagueAdmissions||[]){
  if(item.status!=='pending'||item.phase!=='awaiting_decision'||item.humanRecipient!==s.player||item.mailId)continue;
  const c=s.world.localLeagues.find(league=>league.id===item.leagueId),sender=localLeagueEntity(s,item.leader),recipient=localLeagueEntity(s,s.player);
  if(!c||!sender||!recipient)continue;
  const result=sendLetter(s,{senderInstitution:item.leader,senderFaction:item.leader,recipient:s.player,category:'diplomatic',priority:'important',source:sender.theater,destination:recipient.theater,subject:['Regional league membership invitation','区域地方同盟入盟邀请'],body:[`${sender.name[0]} invites your court to join ${c.name[0]} after a vote by its members. Your city retains its sovereignty and army. If your acceptance reaches the league while its charter remains active, you contribute 2 treasury and up to 1 per quarter. The reply takes two months and can be lost.`,`经成员表决，${sender.name[1]}邀请本城加入${c.name[1]}。本城仍保有主权和军队。若同意书在章程有效期内送达，本城缴纳2国库，此后每季最多缴1国库。回信需两个月，途中也可能遗失。`],options:['accept_local_league_admission','refuse'],context:{kind:'local_league_admission',invitationId:item.id}});
  if(result.ok){item.mailId=result.letter.id;result.letter.senderName=[...sender.name];result.letter.created={...item.sent};result.letter.arrival=monthIndex(s.year,s.month);result.letter.delivery='received'}
 }
}
export function syncLocalLeagueMotionLetters(s){
 for(const motion of s.world?.localLeagueMotions||[]){
  if(motion.status!=='voting'||!motion.electorate.includes(s.player)||motion.votes[s.player]||motion.mailId||s.year*12+s.month<motion.noticeAt)continue;
  const sender=localLeagueEntity(s,motion.sponsor),recipient=localLeagueEntity(s,s.player),target=localLeagueEntity(s,motion.target);
  if(!sender||!recipient||!target||sender.id===s.player)continue;
  const labels={admission:['admit','接纳'],expulsion:['expel','逐出'],leadership:['elect as leader','选为盟主'],dissolution:['dissolve the league','解散同盟'],dues:['set quarterly dues to','将每季会费调整为'],renewal:['renew the charter for three years','将盟约续期三年']},label=labels[motion.kind],subject=motion.kind==='dues'?[`${motion.dues} treasury`,`${motion.dues}国库`]:['dissolution','renewal'].includes(motion.kind)?['','']:target.name;
  const result=sendLetter(s,{senderInstitution:sender.id,senderFaction:sender.id,recipient:s.player,category:'diplomatic',priority:'important',source:sender.theater,destination:recipient.theater,subject:['Regional league ballot','地方同盟成员表决'],body:[`${sender.name[0]} proposes to ${label[0]} ${subject[0]}. The recorded electorate has ${motion.electorate.length} courts. You can vote until the ballot closes; sovereignty and armies remain separate.`,` ${sender.name[1]}提议${label[1]}${subject[1]}。本次表决有${motion.electorate.length}个成员政权。请于截止前投票；各方仍保有主权与军队。`],options:['yes','no','abstain'],context:{kind:'local_league_motion',motionId:motion.id}});
  if(result.ok){motion.mailId=result.letter.id;result.letter.senderName=[...sender.name];result.letter.arrival=monthIndex(s.year,s.month);result.letter.delivery='received'}
 }
}
function respondTerritorialClaim(s,claim,choice){
 if(!claim||claim.status!=='notified'||!['claim_protest','claim_reserve'].includes(choice))return {ok:false,reason:'changed_state'};
 claim.response={choice,year:s.year,month:s.month};
 if(choice==='claim_reserve'){claim.status='reserved';return {ok:true}}
 const place=s.regions.find(r=>r.id===claim.region),name=place?.name||[claim.region,claim.region];
 const result=sendLetter(s,{senderInstitution:claim.claimant,senderFaction:claim.claimant,recipient:claim.to,category:'diplomatic',priority:'important',source:home(s,claim.claimant),destination:home(s,claim.to),subject:['Formal territorial protest','领土法理正式抗议'],body:[`We retain legal title to ${name[0]} and protest your court's control under a peace to which we were not a party. Restore control or state your refusal. This is our dated claim, not proof of current control.`,`本方仍主张${name[1]}的法理归属，反对贵方依据本方未参与的议和协议控制该地。请返还控制权或明确拒绝。此为有日期的主张，并不证明当前控制状况。`],options:['claim_restore','claim_reject'],context:{kind:'territorial_claim_protest',claimId:claim.id,region:claim.region}});
 claim.status=result.ok?'protested':'protest_failed';claim.protestMailId=result.ok?result.letter.id:null;
 return result.ok?{ok:true}:{ok:false,reason:result.reason};
}
function answerTerritorialProtest(s,claim,choice){
 if(!claim||claim.status!=='protested'||!['claim_restore','claim_reject'].includes(choice))return {ok:false,reason:'changed_state'};
 const place=s.regions.find(r=>r.id===claim.region);
 if(choice==='claim_restore'&&(place?.owner!==claim.to||place.legalSovereign!==claim.claimant||atWar(s,claim.to,claim.claimant)))return {ok:false,reason:'changed_state'};
 if(choice==='claim_restore'){
  const result=transferTerritory(s,claim.region,claim.claimant,'restoration');if(!result.ok)return result;
  (s.world.territorialControlSettlements||=[]).push({claimId:claim.id,asset:{kind:'theater',id:claim.region},from:claim.to,to:claim.claimant,kind:'claim_restoration',year:s.year,month:s.month});
  for(const army of s.armies||[])if(army.siege?.region===claim.region&&!atWar(s,army.owner,claim.claimant)){army.siege=null;army.order=null}
 }
 claim.status=choice==='claim_restore'?'restored':'rejected';claim.decision={choice,year:s.year,month:s.month};
 const name=place?.name||[claim.region,claim.region],restored=choice==='claim_restore';
 const result=sendLetter(s,{senderInstitution:claim.to,senderFaction:claim.to,recipient:claim.claimant,category:'diplomatic',priority:'important',source:home(s,claim.to),destination:home(s,claim.claimant),subject:restored?['Disputed control restored','争议地区控制权返还']:['Territorial protest rejected','领土抗议遭拒'],body:restored?[`Our court restored control of ${name[0]} on ${campaignDate(s.month,s.year,'en')}. Your earlier claim remains the legal title.`,`本朝于${campaignDate(s.month,s.year,'zh')}返还${name[1]}控制权；贵方原有法理主张保持有效。`]:[`Our court refuses to restore control of ${name[0]}. This does not extinguish your legal claim.`,`本朝拒绝返还${name[1]}控制权；此决定不消灭贵方法理主张。`],options:[],context:{kind:'territorial_claim_result',claimId:claim.id,decision:choice}});
 claim.resultMailId=result.ok?result.letter.id:null;
 return {ok:true};
}

// A border declaration takes effect at its own court immediately. The dated
// notice is addressed only to governments neighboring it when it was issued.
// Its arrival does not promise that the policy is still current.
export function syncBorderPolicyLetters(s){
 const kinds={civilian:['civilian travel','民用旅行'],commercial:['commercial entry','商业通行'],diplomatic:['diplomatic travel','外交使团通行']};
 for(const notice of s.world?.borderPolicyNotices||[]){
  if(!notice?.owner||!kinds[notice.kind]||!['open','closed'].includes(notice.mode)||!Array.isArray(notice.recipients))continue;
  notice.mailIds||={};
  for(const recipient of notice.recipients){
   if(Object.prototype.hasOwnProperty.call(notice.mailIds,recipient))continue;
   const closed=notice.mode==='closed',label=kinds[notice.kind];
   const result=sendLetter(s,{senderInstitution:notice.owner,senderFaction:notice.owner,recipient,category:'diplomatic',priority:closed?'important':'routine',subject:closed?['Border closure declared','边境关闭公告']:['Border reopened','边境重开公告'],body:[`Our court has declared ${label[0]} ${closed?'closed':'open'}. This policy took effect when this dated notice was issued; it may have changed before arrival. ${notice.kind==='commercial'?'An active trade treaty may separately permit merchants.':'This declaration does not grant military passage.'}`,`本朝已宣布${label[1]}${closed?'关闭':'开放'}。政策自此公告所载日期生效；信件抵达时情况可能已有变化。${notice.kind==='commercial'?'有效贸易条约仍可能单独允许商人通行。':'此公告不授予军队通行权。'}`],options:[],confidence:'unverified',context:{kind:'border_policy_notice',noticeId:notice.id,policyKind:notice.kind,mode:notice.mode,effective:notice.effective}});
   notice.mailIds[recipient]=result.ok?result.letter.id:null;
   if(result.ok&&Number.isInteger(notice.effective?.year)&&Number.isInteger(notice.effective?.month))result.letter.created={...notice.effective};
  }
 }
}

export function receivedMail(s, recipient = s.player) {
  return initializeMail(s).messages.filter(m => m.recipient === recipient && m.delivery === 'received');
}
export function unreadCount(s) {
  return receivedMail(s).filter(m => !m.read && !m.archived).length;
}
export function markRead(s, id) {
  const m = receivedMail(s).find(x => x.id === id);
  if (!m) return false;
  m.read = true; return true;
}
export function archiveLetter(s, id) {
  const m = receivedMail(s).find(x => x.id === id);
  if (!m) return false;
  m.archived = true; m.read = true; return true;
}
export function markAllRead(s) {
  for (const m of receivedMail(s)) m.read = true;
}

function senderFor(s, faction) {
  const ids = s.world?.leadership?.[faction] || [];
  return ids.find(id => s.world.characters[id]?.alive && CHARACTER_CATALOG[id]) || null;
}
// Preserve the author as known when the letter is written. An old pending
// offer without a snapshot safely falls back to the sending institution.
export function strategicLetterSenderSnapshot(s,faction){
  const id=senderFor(s,faction);return id?{id,name:[...name(id)],portrait:portrait(s,id)}:null;
}
function replyNotice(s, original, subject, body, priority = 'routine') {
  const senderId=original.senderFaction===original.recipient&&s.world.characters[original.senderId]?.alive?original.senderId:senderFor(s,original.senderFaction);
  return sendLetter(s, {
    senderId,senderInstitution:senderId?null:original.senderFaction,
    senderFaction:original.senderFaction, recipient:original.recipient, category:original.category,
    priority, subject, body, threadId:original.threadId, context:{replyTo:original.id}
  });
}

export function replyToLetter(s, id, choice, actions, details={}) {
  const m = receivedMail(s).find(x => x.id === id);
  if (!m || m.recipient !== s.player || m.responses.some(r=>!['ask_guests','send_gift','ask_qualifications'].includes(r.choice)) || !m.options.includes(choice) || m.responses.some(r=>r.choice===choice)) return {ok:false, reason:'unavailable'};
  if (m.expires !== null && monthIndex(s.year, s.month) > m.expires) return {ok:false, reason:'expired'};
  if (['war_council','view_location','review_budget'].includes(choice)) {
    m.read=true;
    return {ok:true,open:choice==='war_council'?'military':choice==='review_budget'?'government':m.context?.region};
  }
  if(m.context?.kind==='local_contact_result'&&choice!=='acknowledge'){
    const result=actions?.answerLocalRefusal?.(s,m,choice);
    if(!result?.ok)return result||{ok:false,reason:'unavailable'};
    m.read=true;
    m.responses.push({choice,year:s.year,month:s.month,body:result.body,arrival:null,resolved:true});
    return {ok:true};
  }
  let ok = true,selectedRepresentative=null;
  if(m.context?.kind==='council_visit_scene'){
    const event=s.mail.events.find(e=>e.id===m.context.eventId&&e.sceneId===m.id);
    if(!closeCouncilVisit(s,event,choice,sendLetter))return {ok:false,reason:'unavailable'};
  }else if (m.context?.kind === 'wheels_finance') {
    const chain=s.historyWheels?.chains?.find(c=>c.id===m.context.chainId&&c.status==='active');
    if(!chain)return {ok:false,reason:'changed_state'};
    const beforeTax=s.factions[s.player].tax;
    if(choice==='finance_high_tax'||choice==='finance_low_tax'){
      const level=choice==='finance_high_tax'?'high':'low';
      if(s.factions[s.player].tax===level)return {ok:false,reason:'already_policy'};
      if(!actions.setTax?.(s,s.player,level))return {ok:false,reason:'conditions'};
    }
    ok=actions.financeDecision?.(s,chain.id,choice,beforeTax)===true;
  } else if (m.context?.kind === 'wheels_commander') {
    ok=actions.commanderDecision?.(s,m.context.chainId,choice)===true;
  } else if (m.context?.kind === 'strategic_offer') {
    const answer=actions.answerStrategicOffer?.(s,m.context.offerId,choice);if(answer?.reason==='neutrality')return answer;ok=answer?.ok===true;
  } else if (m.context?.kind === 'agent_release_request') {
    const request=(s.releaseRequests||[]).find(r=>r.mailId===m.id&&r.holder===s.player&&r.status==='awaiting_decision');
    if(!request)return {ok:false,reason:'unavailable'};
    if(choice!=='ignore')ok=actions.answerAgentRelease?.(s,request.captiveId,choice==='release_agent'?'release':choice).ok===true;
  } else if (['border_incident','border_protest'].includes(m.context?.kind)) {
    const incident=(s.borderIncidents||[]).find(item=>item.id===m.context.incidentId);
    if(choice!=='acknowledge'){
      if(!incident||!['open','protested'].includes(incident.status)||![incident.attacker,incident.defender].includes(s.player)||m.context.kind==='border_protest'&&incident.attacker!==s.player)return {ok:false,reason:'changed_state'};
      const action={border_withdraw:'withdraw',border_compensate:'compensate',border_request_access:'request_access',border_protest:'protest',border_tolerate:'tolerate',border_escalate:'escalate'}[choice];
      const answer=actions.answerBorderIncident?.(s,incident.id,s.player,action);
      if(!answer?.ok)return {ok:false,reason:answer?.reason||'conditions'};
    }
  } else if (m.context?.kind === 'agreement_offer') {
    const answer=actions.answerAgreementProposal?.(s,m.context.proposalId,choice);if(['neutrality','neutrality_offer'].includes(answer?.reason))return answer;ok=answer?.ok===true;
  } else if (m.context?.kind === 'agreement_result' && choice === 'offer_passage_compensation') {
    const previous=(s.world?.agreementLetters||[]).find(x=>x.id===m.context.proposalId&&x.actor===s.player&&x.target===m.senderFaction&&x.type==='military_access'&&x.status==='refused'&&!x.compensation&&x.access?.permittedTerritories?.length);
    if(!previous)return {ok:false,reason:'changed_state'};
    const counter=sendAgreementProposal(s,s.player,previous.target,'military_access',{access:previous.access,compensation:10});
    if(!counter.ok)return {ok:false,reason:counter.reason};
    previous.counterproposalId=counter.id;
  } else if (m.context?.kind === 'agreement_result' && choice === 'request_border_explanation') {
    const previous=(s.world?.agreementLetters||[]).find(x=>x.id===m.context.proposalId&&x.actor===s.player&&x.target===m.senderFaction&&x.type==='military_access'&&x.status==='refused'&&x.access?.permittedTerritories?.length);
    if(!previous)return {ok:false,reason:'changed_state'};
    const inquiry=actions.sendInquiry?.(s,s.player,previous.target,'border_access_reason',{proposalId:previous.id,sourceMailId:m.id});
    if(!inquiry?.ok)return {ok:false,reason:inquiry?.reason||'conditions'};
  } else if (m.context?.kind === 'agreement_result' && choice === 'propose_border_nonaggression') {
    const previous=(s.world?.agreementLetters||[]).find(x=>x.id===m.context.proposalId&&x.actor===s.player&&x.target===m.senderFaction&&x.type==='military_access'&&x.status==='refused'&&!x.compensation&&x.access?.permittedTerritories?.length);
    if(!previous)return {ok:false,reason:'changed_state'};
    const alternative=sendAgreementProposal(s,s.player,previous.target,'non_aggression');
    if(!alternative.ok)return {ok:false,reason:alternative.reason};
    previous.alternativeProposalId=alternative.id;
  } else if (m.context?.kind === 'agreement_result' && choice === 'abandon_passage_request') {
    const previous=(s.world?.agreementLetters||[]).find(x=>x.id===m.context.proposalId&&x.actor===s.player&&x.target===m.senderFaction&&x.type==='military_access'&&x.status==='refused'&&!x.compensation&&x.access?.permittedTerritories?.length);
    if(!previous)return {ok:false,reason:'changed_state'};
    previous.abandonedAt={year:s.year,month:s.month};previous.abandonedUntil=s.year*12+s.month+3;
  } else if (m.context?.kind === 'coalition_offer') {
    const answer=actions.answerCoalitionInvitation?.(s,m.context.invitationId,choice);if(answer?.reason==='coalition_conflict')return answer;ok=answer?.ok===true;
  } else if (m.context?.kind === 'official_inquiry') {
    const request=(s.inquiries||[]).find(r=>r.mailId===m.id&&r.target===s.player&&r.status==='awaiting_decision'&&r.subject===m.context.subject);
    if(!request)return {ok:false,reason:'unavailable'};
    if(choice!=='ignore')ok=actions.answerOfficialInquiry?.(s,request.actor,request.subject,choice).ok===true;
  } else if (m.context?.kind === 'commercial_league_offer') {
    ok = actions.answerCommercialLeagueOffer?.(s,m.context.offerId,choice).ok === true;
  } else if (m.context?.kind === 'commercial_league_admission') {
    ok = answerCommercialLeagueAdmission(s,m.context.admissionId,choice).ok === true;
  } else if (m.context?.kind === 'commercial_league_motion') {
    ok = voteCommercialLeagueMotion(s,m.context.motionId,s.player,choice).ok === true;
  } else if (m.context?.kind === 'cultural_league_offer') {
    ok = answerCulturalLeagueOffer(s,m.context.offerId,choice==='accept_cultural_league'?'accept':choice).ok === true;
  } else if (m.context?.kind === 'cultural_league_admission') {
    ok = answerCulturalLeagueAdmission(s,m.context.admissionId,choice==='accept_cultural_admission'?'accept':choice).ok === true;
  } else if (m.context?.kind === 'cultural_league_motion') {
    ok = voteCulturalLeagueMotion(s,m.context.motionId,s.player,choice).ok === true;
  } else if (m.context?.kind === 'coalition_admission') {
    ok = actions.answerCoalitionAdmission?.(s,m.context.admissionId,choice).ok === true;
  } else if (m.context?.kind === 'coalition_motion') {
    ok = voteCoalitionMotion(s,m.context.motionId,s.player,choice).ok === true;
  } else if (m.context?.kind === 'coalition_aid_request') {
    ok = answerCoalitionAidRequest(s,m.context.requestId,choice).ok === true;
  } else if (m.context?.kind === 'territorial_claim_notice') {
    const claim=(s.world?.territorialClaimNotices||[]).find(x=>x.id===m.context.claimId&&x.claimant===s.player&&x.noticeMailId===m.id);
    const answer=respondTerritorialClaim(s,claim,choice);if(!answer.ok)return answer;
  } else if (m.context?.kind === 'territorial_claim_protest') {
    const claim=(s.world?.territorialClaimNotices||[]).find(x=>x.id===m.context.claimId&&x.to===s.player&&x.protestMailId===m.id);
    const answer=answerTerritorialProtest(s,claim,choice);if(!answer.ok)return answer;
  } else if (m.context?.kind === 'local_league_invitation') {
    const offer=s.world?.localLeagueOffers?.find(x=>x.id===m.context.offerId&&x.mailId===m.id);
    const answer=answerLocalLeagueOffer(s,offer?.id,choice);if(!answer.ok)return answer;
  } else if (m.context?.kind === 'local_league_admission') {
    const item=s.world?.localLeagueAdmissions?.find(x=>x.id===m.context.invitationId&&x.mailId===m.id);
    const answer=answerLocalLeagueAdmission(s,item?.id,choice);if(!answer.ok)return answer;
  } else if (m.context?.kind === 'local_league_motion') {
    const motion=s.world?.localLeagueMotions?.find(x=>x.id===m.context.motionId&&x.mailId===m.id);
    const answer=voteLocalLeagueMotion(s,motion?.id,s.player,choice);if(!answer.ok)return answer;
  } else if (m.context?.kind === 'municipal_vote') {
    ok=answerMunicipalAccord(s,m,choice);
  } else if (m.context?.kind === 'three_court_restitution') {
    const c=(s.world?.restitutionConferences||[]).find(x=>x.id===m.context.conferenceId&&x.status==='pending'&&x.responses?.[s.player]?.mailId===m.id);
    if(!c)return {ok:false,reason:'unavailable'};
    ok=actions.answerRestitution?.(s,c.id,s.player,choice).ok===true;
  } else if (m.context?.kind === 'peace') {
    const request=(s.inquiries||[]).find(x=>x.mailId===m.id&&x.actor===m.senderFaction&&x.target===s.player&&x.subject==='peace'&&x.status==='awaiting_decision'&&peaceWarIsCurrent(s,x));
    if(!request)return {ok:false,reason:'unavailable'};
    ok = actions.answerPeaceOffer?.(s,m.senderFaction,choice).ok === true;
  } else if (['treaty','full_alliance'].includes(m.context?.kind)&&choice==='accept') {
    const type=m.context.kind==='full_alliance'?'full_alliance':m.context.treatyType;
    if(atWar(s,m.recipient,m.senderFaction))return {ok:false,reason:'conditions'};
    if(neutralityConflicts(s,m.recipient,m.senderFaction,type,{provider:m.senderFaction}))return {ok:false,reason:'neutrality'};
  } else if (m.context?.kind === 'war' && choice === 'negotiate') {
    ok = actions.sendInquiry(s, s.player, m.senderFaction, 'peace').ok;
  } else if (m.context?.kind === 'war' && choice === 'condemn') {
    const key = pair(m.senderFaction, m.recipient);
    s.relations[key] = Math.max(-100, (s.relations[key] || 0) - 5);
    s.factions[s.player].legitimacy=Math.min(100,s.factions[s.player].legitimacy+1);
    rememberPoliticalEvent(s,m.senderFaction,s.player,'formal_condemnation',-3);
    s.log.unshift({year:s.year,month:s.month,en:`Our court formally condemned ${factionName(m.senderFaction)[0]}'s declaration of war.`,zh:`本朝正式谴责${factionName(m.senderFaction)[1]}的宣战。`,other:m.senderFaction});
  } else if (m.context?.kind === 'war' && choice === 'seek_allies') {
    const allies=knownTreatyDocuments(s,s.player,'alliance').map(a=>a.parties.find(id=>id!==s.player));
    if(!allies.length)return {ok:false,reason:'no_allies'};
    const ally=allies[0],leader=senderFor(s,s.player);
    sendLetter(s,{senderId:leader,senderInstitution:leader?null:s.player,senderFaction:s.player,recipient:ally,
      recipientKnown:true,destination:s.regions.find(r=>reportedControl(s,s.player,r.id)?.owner===ally)?.id||null,destinationKnown:s.regions.some(r=>reportedControl(s,s.player,r.id)?.owner===ally),
      category:'diplomatic',priority:'important',subject:['Request for allied support','请求盟友支持'],
      body:[`Our court requests support against ${factionName(m.senderFaction)[0]}.`,`本朝请求援助，对抗${factionName(m.senderFaction)[1]}。`],
      context:{kind:'allied_support',enemy:m.senderFaction,original:m.id},threadId:m.threadId});
  } else if (m.context?.kind === 'chronicle' && choice === 'request_reinforcements') {
    const place=m.context.region;
    if(!place||!s.regions.some(r=>r.id===place&&r.owner===s.player))return {ok:false,reason:'region'};
    ok=actions.recruit?.(s,place,s.player)===true;
  } else if (m.context?.kind === 'chronicle' && choice === 'contact_governor') {
    const place=m.context.region;
    if(!place||!s.regions.some(r=>r.id===place&&r.owner===s.player))return {ok:false,reason:'region'};
    s.mail.events.push({id:'governor:'+m.id,letterId:m.id,type:'governor',region:place,date:monthIndex(s.year,s.month)+2,status:'scheduled'});
  } else if (m.context?.kind === 'personal_age') {
    const leader=s.world.characters[m.context.leader],sender=s.world.characters[m.senderId];
    if (!leader?.alive || !sender?.alive) return {ok:false,reason:'unavailable'};
    if (choice === 'truth' && !ageRange(m.context.leader,s.year)) return {ok:false,reason:'unknown_age'};
    const key=pair(m.senderId,m.context.leader),bond=s.world.personalRelations[key]||{trust:0,meetings:0};
    bond.trust=Math.max(-100,Math.min(100,bond.trust+({truth:3,polite:0,humor:2,ask_why:1,ignore:-2}[choice]||0)));
    s.world.personalRelations[key]=bond;
  } else if(m.context?.kind==='personal_flavor'){
    const sender=s.world.characters[m.senderId],leader=s.world.characters[m.context.leader];
    if(!sender?.alive||!leader?.alive)return {ok:false,reason:'unavailable'};
    const key=pair(m.senderId,m.context.leader),bond=s.world.personalRelations[key]||{trust:0,meetings:0};
    if(choice==='grant_favor'){
      if(s.factions[s.player].treasury<3)return {ok:false,reason:'treasury'};
      s.factions[s.player].treasury-=3;sender.loyalty=Math.min(100,(sender.loyalty||50)+3);
    }
    if(choice==='grant_audience'){
      if(!sender.location||sender.location!==leader.location)return {ok:false,reason:'location'};
      const date=monthIndex(s.year,s.month)+1;
      if(s.mail.events.some(e=>e.status==='scheduled'&&e.date===date&&e.participantId===leader.id))return {ok:false,reason:'commitment'};
      s.mail.events.push({id:'audience:'+m.id,letterId:m.id,hostId:m.senderId,guestId:leader.id,participantId:leader.id,
        privateMeeting:true,date,status:'scheduled',venue:sender.location});
    }
    bond.trust=Math.max(-100,Math.min(100,bond.trust+({respond_warmly:2,respond_formally:0,grant_favor:3,grant_audience:1,ignore:-1}[choice]||0)));
    s.world.personalRelations[key]=bond;
  } else if(m.context?.kind==='provincial_relief'){
    const place=s.regions.find(r=>r.id===m.context.region&&r.owner===s.player),officer=s.world.characters[m.senderId],f=s.factions[s.player];
    if(!place||!officer?.alive||officer.faction!==s.player)return {ok:false,reason:'changed_state'};
    const cost=choice==='full_relief'?12:choice==='limited_relief'?5:0;
    if(f.treasury<cost)return {ok:false,reason:'treasury'};
    const before={treasury:f.treasury,loyalty:place.loyalty};
    if(choice==='request_report')s.mail.events.push({id:'governor:'+m.id,letterId:m.id,type:'governor',region:place.id,date:monthIndex(s.year,s.month)+2,status:'scheduled'});
    else {f.treasury-=cost;place.loyalty=Math.max(0,Math.min(100,place.loyalty+(choice==='full_relief'?7:choice==='limited_relief'?3:-1)));officer.loyalty=Math.max(0,Math.min(100,(officer.loyalty||50)+(cost?2:-1)))}
    s.log.unshift({year:s.year,month:s.month,en:`${place.name[0]} relief decision: treasury ${before.treasury} → ${f.treasury}, loyalty ${before.loyalty} → ${place.loyalty}.`,zh:`${place.name[1]}赈济决策：国库 ${before.treasury} → ${f.treasury}，忠诚度 ${before.loyalty} → ${place.loyalty}。`,region:place.id});
    s.log=s.log.slice(0,80);
  } else if (m.context?.kind === 'village_petition') {
    const place=s.regions.find(r=>r.id===m.context.region);
    const entity=place?.localEntities?.find(e=>e.id===m.context.villageId&&e.type==='village'&&e.controller===s.player&&
      (place.owner===s.player||e.proceduralCityVillage&&e.sponsor===s.player&&e.legalSovereign===s.player&&s.localCampaign?.id===s.player&&
        place.localEntities.some(city=>city.id===s.player&&city.type==='city_state'&&city.controller===s.player)));
    const village=entity?.village;
    if(!village || village.localIssue!==m.context.issue)return {ok:false,reason:'changed_state'};
    if(choice==='fund_village_road') {
      if(m.context.issue!=='road_request')return {ok:false,reason:'unavailable'};
      const project=actions.startVillageProject?.(s,entity.id,'road',s.player);
      if(!project?.ok)return {ok:false,reason:project?.reason||'conditions'};
    } else if(choice==='fund_village_wall') {
      if(m.context.issue!=='protection_request')return {ok:false,reason:'unavailable'};
      const project=actions.startVillageProject?.(s,entity.id,'wall',s.player);
      if(!project?.ok)return {ok:false,reason:project?.reason||'conditions'};
    } else if(choice==='appoint_village_official') {
      if(m.context.issue!=='appointment_request'||!m.context.candidateId)return {ok:false,reason:'unavailable'};
      if(village.population<900||!village.market||!village.road||s.world.localAdministrators?.[entity.id])return {ok:false,reason:'changed_state'};
      const appointment=actions.appointLocalAdministrator?.(s,entity.id,m.context.candidateId,s.player);
      if(!appointment?.ok)return {ok:false,reason:appointment?.reason||'conditions'};
      village.localIssue=null;
    } else if(choice==='relieve_village_tax') {
      if(m.context.issue!=='tax_complaint')return {ok:false,reason:'unavailable'};
      if(s.factions[s.player].treasury<5)return {ok:false,reason:'treasury'};
      s.factions[s.player].treasury-=5;
      village.satisfaction=Math.min(100,village.satisfaction+8);
      village.localIssue=null;
    } else if(choice==='mediate_village_dispute') {
      if(m.context.issue!=='family_dispute')return {ok:false,reason:'unavailable'};
      if(s.factions[s.player].treasury<4)return {ok:false,reason:'treasury'};
      s.factions[s.player].treasury-=4;
      village.satisfaction=Math.min(100,village.satisfaction+8);
      village.security=Math.min(100,village.security+6);
      village.localIssue=null;
    } else if(choice==='fund_village_assembly') {
      if(m.context.issue!=='political_dispute')return {ok:false,reason:'unavailable'};
      if(entity.legalSovereign===s.player||!['occupied','administered'].includes(entity.administrativeStatus)||(entity.resistance||0)<=25)return {ok:false,reason:'changed_state'};
      if(s.factions[s.player].treasury<6)return {ok:false,reason:'treasury'};
      s.factions[s.player].treasury-=6;
      entity.resistance=Math.max(0,(entity.resistance||0)-10);
      village.satisfaction=Math.min(100,village.satisfaction+4);
      village.security=Math.min(100,village.security+2);
      village.localIssue=null;
    } else if(choice==='decline') village.satisfaction=Math.max(0,village.satisfaction-2);
    if(entity.proceduralCityVillage&&s.localCampaign?.id===s.player){
      const city=place.localEntities.find(site=>site.id===s.player&&site.type==='city_state');
      if(city){city.treasury=s.factions[s.player].treasury;city.food=s.factions[s.player].food}
    }
  } else if (m.context?.kind === 'strongman_charter_request') {
    const place=s.regions.find(r=>r.id===m.source&&r.owner===s.player&&r.owner===m.context.host);
    const chief=place?.localEntities?.find(entity=>entity.id===m.context.polityId&&entity.type==='strongman'&&entity.controller===entity.id);
    if(!chief||chief.siege||chief.localCharter?.active||chief.allegiance&&chief.allegiance!==s.player)return {ok:false,reason:'changed_state'};
    if(choice==='grant_local_charter'){
      if(s.factions[s.player].treasury<5)return {ok:false,reason:'treasury'};
      s.factions[s.player].treasury-=5;
      chief.localCharter={host:s.player,active:true,granted:{year:s.year,month:s.month},arrears:0,lastPayment:null};
      chief.administrativeStatus='chartered_household';
      const village=place.localEntities.find(site=>site.sponsor===chief.id)?.village;
      if(village)village.satisfaction=Math.min(100,village.satisfaction+3);
    }
  } else if (m.context?.kind === 'local_trade_petition') {
    const entity=s.regions.flatMap(region=>region.localEntities||[]).find(site=>site.id===m.context.polityId);
    if(!entity||m.context.host!==s.player||entity.tradePetitionMailId!==m.id||entity.tradePetitionReply)return {ok:false,reason:'changed_state'};
    entity.tradePetitionReply={host:s.player,accepted:choice==='accept_local_trade',remaining:courierMonths(s,m.destination,m.source),letterId:m.id,sentYear:s.year,sentMonth:s.month,lastAdvancedAt:monthIndex(s.year,s.month)};
  } else if(m.context?.kind==='aid_request'){
    if(choice==='send_aid'){
      if(s.factions[s.player].treasury<5)return {ok:false,reason:'treasury'};
      s.factions[s.player].treasury-=5;
    }
  } else if(m.context?.kind==='ultimatum'){
    if(choice==='concede'){
      if(s.factions[s.player].treasury<6)return {ok:false,reason:'treasury'};
      s.factions[s.player].treasury-=6;
    }
  } else if(m.context?.kind==='mediation'&&choice==='mediate'){
    ok=requestMediation(s,s.player,m.senderFaction).ok===true;
  } else if(m.context?.kind==='appointment_request'){
    const candidate=s.world.characters[m.senderId],office=m.context.office;
    if(!candidate?.alive||candidate.faction!==s.player)return {ok:false,reason:'unavailable'};
    if(choice==='appoint'&&!appointOffice(s,office,candidate.id,s.player).ok)return {ok:false,reason:'office'};
    if(choice==='ask_qualifications')replyNotice(s,m,['Service record','任职资料'],[
      `${name(candidate.id)[0]} currently has influence ${candidate.influence} and education ${candidate.education??0}; the court has not yet made an appointment.`,
      `${name(candidate.id)[1]}目前影响力为 ${candidate.influence}，教育程度为 ${candidate.education??0}；朝廷尚未作出任命。`]);
  } else if (m.context?.kind === 'banquet_scene') {
    const event=s.mail.events.find(e=>e.id===m.context.eventId);
    if(!event||event.status!=='awaiting_choice')return {ok:false,reason:'event'};
    const host=s.world.characters[event.hostId],participant=s.world.characters[event.participantId];
    if(!host?.alive||!participant?.alive)return {ok:false,reason:'unavailable'};
    const guestId=event.attendees?.find(id=>id!==event.hostId&&id!==event.participantId);
    if(choice==='meet_guest'&&!guestId)return {ok:false,reason:'guest'};
    const target=choice==='meet_guest'?guestId:event.hostId;
    const key=pair(target,participant.id),bond=s.world.personalRelations[key]||{trust:0,meetings:0};
    const delta={speak_host:2,meet_guest:1,discuss_issue:1,join_activity:2,leave_early:0}[choice]??0;
    bond.trust=Math.max(-100,Math.min(100,bond.trust+delta));bond.meetings++;
    s.world.personalRelations[key]=bond;
    if(choice==='discuss_issue'&&host.faction===s.player)host.loyalty=Math.min(100,(host.loyalty||50)+1);
    event.status='completed';event.choice=choice;event.outcome={targetId:target,trust:delta};
    const targetName=name(target),venue=s.mail.venues?.[event.venueId],place=venue?.name||s.regions.find(r=>r.id===event.venue)?.name||[event.venue,event.venue];
    sendLetter(s,{senderId:host.id,senderFaction:host.faction,recipient:s.player,category:'personal',priority:'routine',threadId:event.threadId,
      subject:['After our gathering','宴后致意'],
      body:[`Thank you for coming to ${place[0]}. ${choice==='leave_early'?'I understood that your duties called you away.':choice==='meet_guest'?`I hope your conversation with ${targetName[0]} continues.`:choice==='discuss_issue'?'Our discussion deserves another day.':'Your company made the evening warmer.'} I shall remember the meeting. Respectfully, ${name(host.id)[0]}`,
        `感谢莅临${place[1]}。${choice==='leave_early'?'我理解您因公务提前离席。':choice==='meet_guest'?`愿您与${targetName[1]}继续往来。`:choice==='discuss_issue'?'席间议题值得改日再谈。':'有您在席，今夜更为欢畅。'}此次会面我会记在心中。谨上，${name(host.id)[1]}`],
      options:['acknowledge'],context:{kind:'banquet_followup',eventId:event.id,region:event.venue,venueId:event.venueId}});
  } else if (['banquet','foreign_gathering'].includes(m.context?.kind)) {
    const foreign=m.context.foreign===true||m.context.kind==='foreign_gathering';
    const host=s.world.characters[m.senderId],guest=s.world.characters[m.context.leader];
    if ((!foreign&&!host?.alive) || !guest?.alive) return {ok:false,reason:'unavailable'};
    if (choice === 'accept' || choice === 'representative' || choice==='private_meeting') {
      const plan=gatheringPlan(s,m);if(!plan)return {ok:false,reason:'location'};
      if(choice!=='representative'&&!plan.canAttend)return {ok:false,reason:'travel'};
      const participant=choice==='representative'&&plan?.candidates.includes(details.representativeId)?s.world.characters[details.representativeId]:choice==='representative'?null:guest;
      if(!participant)return {ok:false,reason:'representative'};
      const date=plan.date;
      if((s.mail.events||[]).some(e=>e.status==='scheduled'&&e.date===date&&e.participantId===participant.id))return {ok:false,reason:'commitment'};
      let departure;
      if(details.departureTicket!==undefined){
        const offer=plan.departures?.[participant.id];
        if(!offer?.ticket||offer.ticket!==details.departureTicket)return {ok:false,reason:'travel'};
        const trip=startPersonTravel(s,participant.id,plan.venue,{purpose:'diplomatic',maxFare:offer.cost,expected:offer.route});
        if(!trip.ok)return {ok:false,reason:'travel'};
        departure={cost:trip.cost,months:trip.months,year:s.year,month:s.month};
      }
      if(isCouncilInvite(m)&&participant.location!==plan.venue){
        const trip=startPersonTravel(s,participant.id,plan.venue,{purpose:'diplomatic'});
        if(!trip.ok)return {ok:false,reason:'travel'};
      }
      if(!foreign&&m.context.venueId&&participant.location!==host.location){
        const journey=previewPersonTravel(s,participant.id,host.location);
        if(!journey.ok||journey.months>date-monthIndex(s.year,s.month)-1)return {ok:false,reason:'travel'};
        if(!startPersonTravel(s,participant.id,host.location).ok)return {ok:false,reason:'travel'};
      }
      selectedRepresentative=choice==='representative'?{id:participant.id,name:[...CHARACTER_CATALOG[participant.id].name]}:null;
      if(foreign||!m.context.venueId){
      s.mail.events.push({id:'invitation:'+m.id,letterId:m.id,hostId:isCouncilInvite(m)?m.context.rulerId:m.senderId,guestId:m.context.leader,
        ...(isCouncilInvite(m)?{visitingFaction:s.player}:{}),...(departure?{departure}:{}),
        participantId:participant.id,hostFaction:m.senderFaction,representative:choice === 'representative',representativeName:selectedRepresentative?.name||null,privateMeeting:choice==='private_meeting',date,status:'scheduled',venue:plan.venue,
        gatheringKind:foreign?m.context.gatheringKind||null:null,appointeeId:foreign&&m.context.gatheringKind==='official_appointment'?m.context.appointeeId||null:null,
        ...(foreign&&m.context.gatheringKind==='religious_festival'&&choice!=='private_meeting'?{festival:{...m.context.festival}}:{}),
        coupleIds:foreign&&m.context.gatheringKind==='wedding'?[...(m.context.coupleIds||[])]:null,
        honoreeId:foreign&&m.context.gatheringKind==='funeral'?m.context.honoreeId||null:null,
        courtGuests:foreign&&Array.isArray(m.context.courtGuests)?m.context.courtGuests.filter(row=>row&&typeof row.id==='string'&&Array.isArray(row.name)&&row.name.length===2).map(row=>({id:row.id,name:[...row.name]})):[],attendedCourtGuests:[],introducedFamilyGuests:[]});
      }else{
      const event=s.mail.events.find(e=>e.id==='invitation:'+m.id);
      const scheduled={id:'invitation:'+m.id,letterId:m.id,threadId:m.threadId,hostId:m.senderId,guestId:m.context.leader,
        participantId:participant.id,representative:choice === 'representative',representativeName:selectedRepresentative?.name||null,
        privateMeeting:choice==='private_meeting',date,day:m.context.day||15,time:m.context.time||['at dusk','黄昏'],
        venueId:m.context.venueId||null,guestIds:m.context.guestIds||[],guestRsvps:event?.guestRsvps||Object.fromEntries((m.context.guestIds||[]).map(id=>[id,'invited'])),purpose:m.context.purpose||null,
        status:'scheduled',venue:host.location};
      if(event)Object.assign(event,scheduled);else s.mail.events.push(scheduled);
    }
    }
    if(choice==='decline'){
      const event=s.mail.events.find(e=>e.id==='invitation:'+m.id);if(event)event.status='declined';
    }
    if(choice==='send_gift'){
      if(s.factions[s.player].treasury<2)return {ok:false,reason:'treasury'};
      s.factions[s.player].treasury-=2;
      const key=pair(m.senderId,m.context.leader),bond=s.world.personalRelations[key]||{trust:0,meetings:0};
      bond.trust=Math.min(100,bond.trust+1);s.world.personalRelations[key]=bond;
    }
    if(choice==='ask_guests'){
      const invited=(m.context.guestIds||[]).filter(id=>s.world.characters[id]?.alive&&CHARACTER_CATALOG[id]);
      replyNotice(s,m,['Those invited','受邀宾客'],[
        invited.length?`I invited ${invited.map(id=>name(id)[0]).join(', ')}; none has yet confirmed.`:'No other guest has yet confirmed.',
        invited.length?`已邀请${invited.map(id=>name(id)[1]).join('、')}；目前尚无人确认。`:'其余宾客目前尚未确认。']);
    }
    if (choice === 'decline'&&!foreign&&host.faction===s.player&&!host.missing) host.loyalty=Math.max(0,(host.loyalty||50)-1);
  } else if (m.context?.kind === 'treasury' && choice === 'audit') {
    if (s.factions[s.player].treasury < 3) return {ok:false,reason:'treasury'};
    s.factions[s.player].treasury -= 3;
    s.mail.events.push({id:'audit:'+m.id,letterId:m.id,type:'audit',date:monthIndex(s.year,s.month)+2,status:'scheduled'});
  } else if (m.context?.kind === 'treasury' && choice === 'consult_official') {
    s.mail.events.push({id:'consult:'+m.id,letterId:m.id,type:'consult',date:monthIndex(s.year,s.month)+1,status:'scheduled'});
  }
  if (!ok) return {ok:false, reason:'conditions'};
  m.read = true;
  const ages=m.context?.kind === 'personal_age' ? ageRange(m.context.leader,s.year) : null;
  const ageText=ages ? (ages[0]===ages[1] ? String(ages[0]) : `${ages[0]}–${ages[1]}`) : null;
  const responseBody=m.context?.kind==='agreement_result'&&choice==='offer_passage_compensation'?['A new scoped passage offer was sent with ten treasury promised only if the treaty is signed. The courier costs two treasury now.','已再次寄出限区通行提议；仅在条约签署时支付十国库补偿，现在支付两国库信使费。']:m.context?.kind==='agreement_result'&&choice==='request_border_explanation'?['A formal inquiry about the refused theater was sent. Its reply takes time and may be lost or declined.','已就被拒绝的战区寄出正式询问信；回信需要时间，也可能遗失或被拒答。']:m.context?.kind==='agreement_result'&&choice==='propose_border_nonaggression'?['A non-aggression offer was sent with the ordinary two-treasury courier. It grants no passage, and only a later accepted reply can establish the pact.','已付通常的两国库信使费，寄出互不侵犯提议。它不授予通行权；只有日后收到接受答复，协定才可能成立。']:m.context?.kind==='agreement_result'&&choice==='abandon_passage_request'?['This limited-passage request was abandoned. Passage offers for the same theater are paused for three months; no treaty, passage or courier was created.','已放弃本次限区通行请求；该战区的通行提议暂停三个月。没有成立条约、取得通行权或派出新信使。']:m.context?.kind === 'personal_age' ? ({
    truth:[`My age is about ${ageText} years, by the records of this court.`,`据本朝记录，我约${ageText}岁。`],
    polite:['I prefer to keep that matter private.','此事还请见谅，暂不相告。'],
    humor:['The years are fewer than my burdens, I hope.','但愿岁月尚不及肩上重担之多。'],
    ask_why:['Why do you inquire?','不知何故问起？'],
    ignore:['No answer was sent.','未寄出答复。']
  })[choice] : m.context?.kind==='banquet'&&m.context.foreign===true ? ({
    accept:['I shall attend the gathering at the appointed place and date.','我将于约定日期到场出席。'],
    representative:selectedRepresentative?[`${selectedRepresentative.name[0]} will attend as my named representative.`,`${selectedRepresentative.name[1]}将作为我的具名代表出席。`]:null,
    private_meeting:['I shall attend and request a private conversation with the host.','我将出席，并请求与主人私下交谈。'],
    decline:['I cannot attend the gathering. Please accept my regrets.','我无法出席聚会，谨致歉意。']
  })[choice]||null : composeReply(s,m,choice,selectedRepresentative?.name);
  const delayed=choice!=='ignore'&&['treaty','full_alliance','aid_request','ultimatum','complaint','greeting'].includes(m.context?.kind);
  m.responses.push({choice, year:s.year, month:s.month,
    body:responseBody,
    ...(selectedRepresentative?{representativeId:selectedRepresentative.id,representativeName:selectedRepresentative.name}:{}),
    arrival:delayed ? monthIndex(s.year,s.month) + courierMonths(s,m.destination,m.source) : null,
    resolved:!delayed});
  if(m.context?.kind==='personal_age'&&choice==='ask_why')replyNotice(s,m,['Why I asked','为何相问'],['I wished to know you better, and meant no offense.','只盼多了解阁下，并无冒犯之意。']);
  if(m.context?.kind==='personal_flavor'&&choice==='grant_favor')replyNotice(s,m,['A note of thanks','致谢短笺'],['I am grateful for the court’s assistance.','承蒙朝廷资助，谨致谢意。']);
  if(!['ignore','acknowledge','seek_allies'].includes(choice)&&!['coalition_offer','commercial_league_offer','cultural_league_offer','cultural_league_admission','cultural_league_motion','agreement_offer','agreement_result','agent_release_request','official_inquiry','three_court_restitution','municipal_vote','territorial_claim_notice','territorial_claim_protest','local_league_invitation','local_league_admission','local_league_motion'].includes(m.context?.kind)){
    const leader=senderFor(s,s.player),to=m.senderFaction;
    const phrase={accept:['We accept the proposed accord.','本朝接受所议协定。'],join_war:['We have agreed to enter the war.','本朝同意加入战争。'],send_war_aid:['We have dispatched treasury and food in support.','本朝已派出国库和粮食援助。'],refuse:['We decline the request.','本朝谢绝此项请求。'],reject:['We decline the proposed accord.','本朝谢绝所议协定。'],negotiate:['We request further negotiations.','本朝请求继续商议。'],condemn:['We condemn this declaration.','本朝谴责此项宣战。'],apologize:['We regret the strain between our courts.','两国关系紧张，本朝深表遗憾。'],defend:['Our court maintains its position.','本朝坚持原有立场。'],welcome:['We welcome this correspondence.','本朝欣然收到来函。'],send_aid:['We have committed five treasury units in support.','本朝决定提供五单位国库援助。'],concede:['We accept the requested settlement.','本朝同意所请和解。']}[choice]||[choice.replaceAll('_',' '),choice];
    if(to!==s.player){const sent=sendLetter(s,{senderId:leader,senderInstitution:leader?null:s.player,senderFaction:s.player,recipient:to,source:m.destination,destination:m.source,
      category:m.category,priority:m.priority,subject:[`Re: ${m.subject[0]}`,`复：${m.subject[1]}`],
      body:responseBody||phrase,threadId:m.threadId,
      context:m.context?.kind==='strategic_offer'?{kind:'strategic_reply',replyTo:m.id,offerId:m.context.offerId}:m.context?.kind==='peace'?{kind:'peace_reply',replyTo:m.id}:{kind:'reply',replyTo:m.id}});if(sent.ok&&m.context?.kind==='strategic_offer'){const offer=s.world.strategicOffers.find(o=>o.id===m.context.offerId);if(offer){offer.replyMailId=sent.letter.id;sent.letter.arrival=monthIndex(s.year,s.month)+offer.remaining}}else if(sent.ok&&m.context?.kind==='peace'){const inquiry=(s.inquiries||[]).find(x=>x.mailId===m.id&&x.status==='pending'&&x.phase==='return');if(inquiry){inquiry.replyMailId=sent.letter.id;sent.letter.arrival=monthIndex(s.year,s.month)+inquiry.remaining}}else if(sent.ok&&m.responses.at(-1).arrival!==null){m.responses.at(-1).replyMailId=sent.letter.id;sent.letter.arrival=m.responses.at(-1).arrival}}
  }
  return {ok:true, open:choice === 'war_council' ? 'military' : choice === 'view_location' ? m.context?.region : null};
}

// A human invitation arrives only after its outbound courier; the outcome is
// visible only after a further confirmation reaches the consenting player.
// The inbound request has already survived its courier journey. Its reply and
// any handover are resolved by advanceAgentRequests, never by a second letter roll.
export function syncAgentReleaseLetters(s){
 initializeMail(s);
 for(const r of s.releaseRequests||[]){
  if(r.holder!==s.player||r.status!=='awaiting_decision'||r.mailId)continue;
  const sender=FACTIONS[r.actor]?.short||['Another faction','另一势力'];
  const result=sendLetter(s,{senderInstitution:r.actor,senderFaction:r.actor,recipient:s.player,category:'diplomatic',priority:'important',
   subject:['Request to release an agent','释放情报人员请求'],
   body:[`${sender[0]} requests the release of an agent held by your government. Answer within six months; a reply and any handover take about two months and may be lost.`,` ${sender[1]}请求释放本方扣押的一名情报人员。请在六个月内答复；回信及可能的交接约需两个月，也可能遗失。`],
   options:['release_agent','refuse','ignore'],expires:monthIndex(s.year,s.month)+Math.max(0,r.remaining-1),context:{kind:'agent_release_request',captiveId:r.captiveId}});
  if(result.ok){result.letter.senderName=[...(FACTIONS[r.actor]?.name||['Another faction','另一势力'])];r.mailId=result.letter.id;result.letter.created={year:r.year,month:r.month};result.letter.arrival=monthIndex(s.year,s.month);result.letter.delivery='received'}
 }
}

function recordSignedDispatch(message,stamp){
 if(Number.isFinite(stamp?.year)&&Number.isInteger(stamp.month)&&stamp.month>=1&&stamp.month<=12)message.created={year:stamp.year,month:stamp.month};
 else message.sentDateKnown=false;
}

export function syncCoalitionLetters(s){
 const mail=initializeMail(s);
 for(const x of s.world?.coalitionInvitations||[]){
  if(x.humanRecipient!==s.player)continue;
  if(x.status==='pending'&&x.phase==='awaiting_player'&&!x.mailId){
   const leader=factionName(x.leader),target=factionName(x.target),other=factionName(x.members.find(id=>id!==s.player)),offensive=x.kind==='offensive',political=x.kind==='political',confederal=x.kind==='confederal',federal=x.kind==='federal',organization=x.name||(federal?'a federation':confederal?'a confederation':political?'a political league':offensive?'an offensive coalition':'a defensive coalition');
   const result=sendLetter(s,{senderId:null,senderInstitution:x.leader,senderFaction:x.leader,recipient:s.player,category:'diplomatic',priority:'important',
    subject:federal?['Diplomatic federation charter invitation','外交联邦章程邀请']:confederal?['Confederation charter invitation','邦联章程邀请']:political?['Political league invitation','政治联盟邀请']:offensive?['Offensive coalition invitation','进攻联军邀请']:['Defensive coalition invitation','防御联盟邀请'],
    body:federal?[`${leader[0]} invites this court to a diplomatic federation. Joining costs 5 treasury only after the signed charter arrives. A two-thirds council vote binds the external stance of every member, including dissenters; it adjusts relations toward the shared focus without declaring war. Every court keeps its own government, territory, treasury and armies.`,`${leader[1]}邀请本方加入外交联邦。签署章程送达后才支付5国库。议会三分之二赞成后，共同外交立场约束全体成员，包括反对者；仅调整对共同议题的关系，不自动宣战。各国仍保有政府、领土、国库和军队。`]:confederal?[`${leader[0]} invites us and ${other[0]} to form ${organization}, a sovereign confederation with a diplomatic focus on ${target[0]}. Accepting sends a reply; a signed charter must arrive before joining and paying 5 treasury. Each court keeps its own government and armies. Eligible members pay 1 treasury every quarter to a common reserve, capped at 60; majority votes can grant 6 treasury to a member. No war or military duty follows.`,`${leader[1]}邀请本方与${other[1]}成立“${organization}”，就${target[1]}共同议事。接受仅寄出回信，签署章程送达后才加入并支付5国库。各国保有政府与军队；符合条件的成员每季缴1国库，公库上限60，过半数表决可向成员拨款6国库。不产生战争或军事义务。`]:political?[`${leader[0]} invites us and ${other[0]} to form ${organization} to coordinate diplomacy concerning ${target[0]}. Accepting sends a reply; our court pays 5 treasury and joins only after receiving a signed charter. Members vote on diplomatic positions; only approving courts enact them. The league creates no military duty or war. Letters may be lost.`,`${leader[1]}邀请本方与${other[1]}成立“${organization}”，协调针对${target[1]}的外交政策。接受仅寄出回信；签署章程送达后才支付5国库并加入。外交立场须表决，只有赞成国家执行；联盟不产生军事义务或战争。信件可能遗失。`]:offensive?[`${leader[0]} invites us and ${other[0]} to form ${organization} against ${target[0]}. Accepting sends a reply; our court pays 5 treasury and joins only if a signed charter reaches us. If the leader fights the target, each member receives a separate call to arms and may refuse. Accepting does not declare war now. Letters may be lost.`,`${leader[1]}邀请本方与${other[1]}成立“${organization}”，共同针对${target[1]}。接受仅寄出回信；签署章程送达后才支付5国库并加入。盟主对目标开战时，各成员另行收到参战请求，仍可拒绝。接受邀请不会立即宣战；信件可能遗失。`]:[`${leader[0]} invites us and ${other[0]} to form ${organization} against ${target[0]}. Accepting sends a reply; our court pays 5 treasury and joins only if a signed charter reaches us. Members are obliged to defend each other if the named threat attacks; accepting does not declare war now. Letters may be lost.`,`${leader[1]}邀请本方与${other[1]}成立“${organization}”，共同防范${target[1]}。接受仅寄出回信；签署的章程送达本方后，才支付5国库并加入。若该威胁攻击成员，各方负有防御义务；接受本身不会立即宣战。信件可能遗失。`],
    options:['accept_coalition','refuse','ignore'],expires:monthIndex(s.year,s.month)+Math.max(0,x.remaining-1),context:{kind:'coalition_offer',invitationId:x.id}});
   if(result.ok){x.mailId=result.letter.id;result.letter.created={...x.sent};result.letter.arrival=monthIndex(s.year,s.month);result.letter.delivery='received';mail.generated['coalition-offer:'+x.id]=true}
  }
  if(x.phase==='delivered'&&x.playerDecision==='accepted'&&['accepted','lapsed'].includes(x.status)&&(x.status==='lapsed'||x.signedCopies?.[s.player]?.status==='received'&&x.signedCopies[s.player].outcome==='signed')&&!x.resultMailId&&!mail.generated['coalition-result:'+x.id]){
   const target=factionName(x.target),accepted=x.status==='accepted',organization=x.name||(x.kind==='federal'?'federation':x.kind==='confederal'?'confederation':x.kind==='political'?'political league':`${x.kind==='offensive'?'offensive':'defensive'} coalition`);
   const result=sendLetter(s,{senderId:null,senderInstitution:x.leader,senderFaction:x.leader,recipient:s.player,category:'diplomatic',priority:'important',
    subject:accepted?[x.kind==='federal'?'Federation concluded':x.kind==='confederal'?'Confederation concluded':x.kind==='political'?'Political league concluded':x.kind==='offensive'?'Offensive coalition concluded':'Defensive coalition concluded',x.kind==='federal'?'外交联邦已成立':x.kind==='confederal'?'邦联已成立':x.kind==='political'?'政治联盟已成立':x.kind==='offensive'?'进攻联军已成立':'防御联盟已成立']:['Coalition not concluded','联盟未能成立'],
    body:accepted?[`${organization} against ${target[0]} has been concluded. The agreed 5-treasury membership cost has been paid.`, `针对${target[1]}的“${organization}”已经成立，约定的5国库会费已支付。`]:[`The proposed ${organization} could not be concluded; no membership cost was paid.`,`拟议中的“${organization}”未能成立；没有支付会费。`],
    options:[],context:{kind:'coalition_result',invitationId:x.id}});
   if(result.ok){x.resultMailId=result.letter.id;recordSignedDispatch(result.letter,x.ratified||x.signedCopies[s.player].document.start);result.letter.arrival=monthIndex(s.year,s.month);result.letter.delivery='received';mail.generated['coalition-result:'+x.id]=true}
  }
 }
}

export function syncCommercialLeagueLetters(s){
 const mail=initializeMail(s);
 for(const o of s.world?.commercialLeagueOffers||[]){
  if(o.humanRecipient!==s.player)continue;
  if(o.status==='pending'&&o.phase==='awaiting_player'&&!o.mailId){
   const founder=name(o.leader),other=name(o.members.find(id=>id!==s.player));
   const result=sendLetter(s,{senderInstitution:o.leader,senderFaction:o.leader,recipient:s.player,category:'diplomatic',priority:'important',subject:['Commercial league invitation','商业同盟邀请'],body:[`${founder[0]} invites us and ${other[0]} to join ${o.name}. Replying does not form the league. If all parties agree and confirmation arrives, each pays 3 treasury. Members retain their own armies and governments. Every three months, a member with at least 35 food may sell 3 food for 2 treasury to a member with at most 24 food; members may instead prioritize a measured civilian market good from real stock at the origin market price. The league reserve pays transport.`,`${founder[1]}邀请本方与${other[1]}加入“${o.name}”。回信不会立即成立同盟；须全体同意并送达确认后，各方才支付3国库。成员保留自己的军队与政权。每三个月，粮食不少于35的成员可向粮食不多于24的成员出售3粮食，买方支付2国库；成员也可指定民用市场货物优先采购，按产地市价从实际库存发运一批。同盟储备支付运输费。`],options:['accept_commercial_league','refuse','ignore'],expires:monthIndex(s.year,s.month)+Math.max(0,o.remaining-1),context:{kind:'commercial_league_offer',offerId:o.id}});
   if(result.ok){o.mailId=result.letter.id;result.letter.created={...o.sent};result.letter.arrival=monthIndex(s.year,s.month);result.letter.delivery='received';mail.generated['commercial-offer:'+o.id]=true}
  }
  if(o.phase==='delivered'&&o.playerDecision==='accepted'&&!o.resultMailId){
   const accepted=o.status==='accepted',result=sendLetter(s,{senderInstitution:o.leader,senderFaction:o.leader,recipient:s.player,category:'diplomatic',priority:'important',subject:accepted?['Commercial league formed','商业同盟已成立']:['Commercial league not formed','商业同盟未成立'],body:accepted?[`${o.name} is active. The agreed 3-treasury membership contribution was collected.`,`“${o.name}”已成立，约定的3国库会费已划拨。`]:[`${o.name} did not form; no membership contribution was collected.`,`“${o.name}”未能成立，没有扣除会费。`],options:[],context:{kind:'commercial_league_result',offerId:o.id}});
   if(result.ok){o.resultMailId=result.letter.id;result.letter.arrival=monthIndex(s.year,s.month);result.letter.delivery='received';mail.generated['commercial-result:'+o.id]=true}
  }
 }
}

// Only a party receives a dated account of a completed shipment. The letter
// describes its own trade; it never reports another member's hidden stock.
export function syncCommercialLeagueCargoLetters(s){
 if(!s.factions?.[s.player])return;
 const current=monthIndex(s.year,s.month);
 for(const league of s.world?.commercialLeagues||[])for(const cargo of league.transfers||[]){
  if(!['delivered','lost'].includes(cargo.status)||cargo.mailId||cargo.from!==s.player&&cargo.to!==s.player)continue;
  const event=cargo.status==='delivered'?cargo.delivered:cargo.ended;
  if(!event||monthIndex(event.year,event.month)!==current||cargo.lastAdvancedAt!==current)continue;
  const other=cargo.from===s.player?cargo.to:cargo.from;
  if(!s.factions[other])continue;
  const names=factionName(other),good=COMMODITIES[cargo.commodity]?.name||['food','粮食'];
  const quantity=cargo.commodity?cargo.quantity:cargo.food,delivered=cargo.status==='delivered',buyer=cargo.to===s.player;
  const amount=`${quantity} ${good[0].toLowerCase()}`,amountZh=`${quantity}${good[1]}`;
  const body=delivered?
   [buyer?`${amount} from ${names[0]} reached our market. We prepaid ${cargo.price} treasury; the seller is now paid.`:`Our ${amount} reached ${names[0]}. The prepaid ${cargo.price} treasury has been paid to us.`,buyer?`来自${names[1]}的${amountZh}已抵达本方市场；预付的${cargo.price}国库现已支付给卖方。`:`本方发运的${amountZh}已抵达${names[1]}；现已收到预付的${cargo.price}国库。`]:
   [buyer?`${amount} from ${names[0]} was lost en route.${cargo.blockedMonths>=3?` Our ${cargo.price} treasury prepayment was refunded.`:''}`:`Our ${amount} bound for ${names[0]} was lost en route; the loaded stock cannot be recovered.`,buyer?`来自${names[1]}的${amountZh}在途中损失。${cargo.blockedMonths>=3?`预付的${cargo.price}国库已退回本方。`:''}`:`本方发往${names[1]}的${amountZh}在途中损失；已装运的库存无法收回。`];
  const result=sendLetter(s,{senderInstitution:other,senderFaction:other,recipient:s.player,category:'diplomatic',priority:'routine',subject:delivered?['League cargo delivered','同盟货物抵达']:['League cargo lost','同盟货物损失'],body,options:[],context:{kind:'commercial_league_cargo_report',leagueId:league.id,from:cargo.from,to:cargo.to,year:cargo.year,month:cargo.month}});
  if(result.ok)cargo.mailId=result.letter.id;
 }
}

export function syncCommercialLeagueAdmissionLetters(s){
 const mail=initializeMail(s);
 for(const x of s.world?.commercialLeagueAdmissions||[]){
  if(x.humanRecipient!==s.player)continue;
  const c=s.world.commercialLeagues.find(item=>item.id===x.leagueId),label=c?.name||x.leagueId,leader=factionName(x.leader);
  if(x.status==='pending'&&x.phase==='awaiting_player'&&!x.mailId){
   const result=sendLetter(s,{senderInstitution:x.leader,senderFaction:x.leader,recipient:s.player,category:'diplomatic',priority:'important',subject:['Commercial league membership invitation','商业同盟增员邀请'],body:[`${leader[0]} invites us to join ${label}. Replying does not enroll us: membership needs a later confirmation and costs 3 treasury only if concluded. Each member retains its own government, armies and territory.`,`${leader[1]}邀请本方加入“${label}”。回信不会立即加入：须等待确认，最终加入时才支付3国库。各成员保留自己的政权、军队和领土。`],options:['accept_commercial_admission','refuse','ignore'],expires:monthIndex(s.year,s.month)+Math.max(0,x.remaining-1),context:{kind:'commercial_league_admission',admissionId:x.id}});
   if(result.ok){x.mailId=result.letter.id;result.letter.created={...x.sent};result.letter.arrival=monthIndex(s.year,s.month);result.letter.delivery='received';mail.generated['commercial-admission:'+x.id]=true}
  }
  if(x.phase==='delivered'&&x.playerDecision==='accepted'&&!x.resultMailId){
   const accepted=x.status==='accepted',result=sendLetter(s,{senderInstitution:x.leader,senderFaction:x.leader,recipient:s.player,category:'diplomatic',priority:'important',subject:accepted?['Commercial league membership confirmed','商业同盟成员资格已确认']:['Commercial league membership not concluded','未能加入商业同盟'],body:accepted?[`Membership in ${label} is confirmed; 3 treasury was paid.`,`本方加入“${label}”已获确认，支付了3国库。`]:[`The invitation to ${label} did not conclude; no membership fee was paid.`,`加入“${label}”的邀请未能达成协议，没有扣除会费。`],options:[],context:{kind:'commercial_league_admission_result',admissionId:x.id}});
   if(result.ok){x.resultMailId=result.letter.id;result.letter.arrival=monthIndex(s.year,s.month);result.letter.delivery='received';mail.generated['commercial-admission-result:'+x.id]=true}
  }
 }
}

export function syncCommercialLeagueMotionLetters(s){
 const mail=initializeMail(s);
 for(const m of s.world?.commercialLeagueMotions||[]){
  if(!m.electorate.includes(s.player))continue;
  const c=s.world.commercialLeagues.find(item=>item.id===m.leagueId),label=c?.name||m.leagueId,who=name(m.target);
  const issue={admission:[`inviting ${who[0]} to join, subject to its own consent`,`邀请${who[1]}加入，仍须对方同意`],leadership:[`appointing ${who[0]} as coordinator`,`由${who[1]}担任召集者`],expulsion:[`expelling ${who[0]}`,`将${who[1]}除名`],dissolution:['dissolving the league','解散同盟'],dues:[`changing quarterly dues from ${m.previousQuarterlyDues} to ${m.quarterlyDues} treasury per member`,`将每人每季度会费从${m.previousQuarterlyDues}改为${m.quarterlyDues}国库`] }[m.kind];
  if(m.status==='voting'&&monthIndex(s.year,s.month)>=m.noticeAt&&!m.votes[s.player]&&!m.mailId){
   const threshold=m.kind==='admission'?m.electorate.length:m.kind==='leadership'?Math.floor(m.electorate.length/2)+1:Math.ceil(m.electorate.length*2/3);
   const result=sendLetter(s,{senderInstitution:m.sponsor,senderFaction:m.sponsor,recipient:s.player,category:'diplomatic',priority:'important',subject:['Commercial league council ballot','商业同盟成员表决'],body:[`${label} votes on ${issue[0]}. ${threshold} of ${m.electorate.length} members must approve. Vote before the deadline; silence counts as abstention.`,`${label}就${issue[1]}表决。${m.electorate.length}名成员中须${threshold}名赞成；截止前投票，未答复按弃权处理。`],options:['yes','no','abstain'],expires:m.closesAt-1,context:{kind:'commercial_league_motion',motionId:m.id}});
   if(result.ok){m.mailId=result.letter.id;result.letter.created={...m.opened};result.letter.arrival=monthIndex(s.year,s.month);result.letter.delivery='received';mail.generated['commercial-motion:'+m.id]=true}
  }
  if(m.status!=='voting'&&!m.resultMailId){
   const sender=m.sponsor===s.player?m.electorate.find(id=>id!==s.player&&s.factions[id]):m.sponsor;
   if(!sender)continue;
   const yes=Object.values(m.votes).filter(v=>v==='yes').length,result=sendLetter(s,{senderInstitution:sender,senderFaction:sender,recipient:s.player,category:'diplomatic',priority:'important',subject:['Commercial league council decision','商业同盟议事结果'],body:[`${label}: the ${m.kind} motion ${m.status==='passed'?'passed':m.status==='lapsed'?'lapsed':'failed'}; ${yes} of ${m.electorate.length} approved.${m.kind==='admission'&&m.status==='passed'?' An invitation was sent; membership still depends on the recipient.':''}`,`${label}：${{admission:'增员',leadership:'改选',expulsion:'除名',dissolution:'解散',dues:'季度会费'}[m.kind]}议案${m.status==='passed'?'通过':m.status==='lapsed'?'失效':'未通过'}；${m.electorate.length}名成员中${yes}名赞成。${m.kind==='admission'&&m.status==='passed'?'邀请已寄出，成员资格仍须受邀方同意。':''}`],options:[],context:{kind:'commercial_league_motion_result',motionId:m.id}});
   if(result.ok){m.resultMailId=result.letter.id;result.letter.arrival=monthIndex(s.year,s.month);result.letter.delivery='received';mail.generated['commercial-motion-result:'+m.id]=true}
  }
 }
}

export function syncCoalitionDefenseLetters(s){
 const mail=initializeMail(s);
 for(const call of s.world?.coalitionDefenseCalls||[]){
  if(call.member!==s.player||call.status!=='awaiting_player'||call.mailId||mail.generated['coalition-defense:'+call.id])continue;
  const coalition=(s.coalitions||[]).find(c=>c.id===call.coalitionId),defender=name(call.defender),aggressor=name(call.aggressor),offensive=call.kind==='offensive';
  const result=sendLetter(s,{senderInstitution:call.defender,senderFaction:call.defender,recipient:s.player,category:'diplomatic',priority:'important',subject:offensive?['Coalition campaign request','联盟参战请求']:['Coalition defense request','联盟协防请求'],body:offensive?[`${defender[0]} asks us to join its campaign against ${aggressor[0]} under ${coalition?.name||'the coalition'} charter. Decide in the coalition council by the deadline. No war begins for us unless we agree; our armies remain under our command.`,`${defender[1]}依“${coalition?.name||'联盟'}”章程请求本方加入对${aggressor[1]}的战役。请在截止前于联盟议事中决定；未经同意本方不会参战，军队仍由本方指挥。`]:[`${defender[0]} asks us to join its defense against ${aggressor[0]} under ${coalition?.name||'the coalition'} charter. Decide in the coalition council by the deadline. Our armies and territory remain under our own command.`,`${defender[1]}依“${coalition?.name||'联盟'}”章程请求本方协防，对抗${aggressor[1]}。请在截止前于联盟议事中决定。本方军队和领土仍由本方指挥。`],options:['acknowledge'],expires:call.expiresAt,context:{kind:'coalition_defense_call',callId:call.id}});
  if(result.ok){call.mailId=result.letter.id;result.letter.created={...call.sent};result.letter.arrival=monthIndex(s.year,s.month);result.letter.delivery='received';mail.generated['coalition-defense:'+call.id]=true}
 }
}

export function syncCoalitionAdmissionLetters(s){
 const mail=initializeMail(s);
 for(const x of s.world?.coalitionAdmissions||[]){
  if(x.humanRecipient!==s.player)continue;
  const coalition=(s.coalitions||[]).find(c=>c.id===x.coalitionId),label=coalition?.name||x.coalitionId,leader=factionName(x.leader),threat=factionName(coalition?.target||'unknown threat'),offensive=coalition?.kind==='offensive',political=coalition?.kind==='political',confederal=coalition?.kind==='confederal',federal=coalition?.kind==='federal';
  if(x.status==='pending'&&x.phase==='awaiting_player'&&!x.mailId){
   const result=sendLetter(s,{senderId:null,senderInstitution:x.leader,senderFaction:x.leader,recipient:s.player,category:'diplomatic',priority:'important',subject:['Coalition membership invitation','联盟成员邀请'],body:federal?[`${leader[0]} invites this court to a diplomatic federation. Joining costs 5 treasury only after the signed charter arrives. A two-thirds council vote binds the external stance of every member, including dissenters; it adjusts relations toward the shared focus without declaring war. Every court keeps its own government, territory, treasury and armies.`,`${leader[1]}邀请本方加入外交联邦。签署章程送达后才支付5国库。议会三分之二赞成后，共同外交立场约束全体成员，包括反对者；仅调整对共同议题的关系，不自动宣战。各国仍保有政府、领土、国库和军队。`]:confederal?[`${leader[0]} invites us to join ${label}, a sovereign confederation focused on ${threat[0]}. Accepting sends a reply; confirmation is required before paying 5 treasury. We keep our court and armies, and pay 1 treasury quarterly to the common reserve when able. The council may vote to grant 6 treasury to a member; no war duty is created.`,`${leader[1]}邀请本方加入${label}自治邦联，共议${threat[1]}。接受仅寄出回信；确认后支付5国库。各国保有政府与军队；财力允许时每季向公库缴1国库，议会可表决向成员拨款6国库，不产生战争义务。`]:political?[`${leader[0]} invites us to join ${label} for diplomacy concerning ${threat[0]}. Accepting sends a reply; five treasury is due only after confirmation. Members keep their own government and armies. League positions require a vote, and only approving courts act; no military duty is created.`,`${leader[1]}邀请本方加入${label}，就${threat[1]}协调外交。接受仅寄出回信，确认后才支付5国库。各国保有政府和军队；联盟立场须表决，仅赞成国家执行，不产生军事义务。`]:offensive?[`${leader[0]} invites us to join ${label} against ${threat[0]}. Accepting sends a reply; membership requires a later confirmation and costs 5 treasury only if concluded. If the leader already fights the target, a separate call to arms follows; we may refuse and retain command of our armies.`,`${leader[1]}邀请本方加入${label}，共同针对${threat[1]}。接受只是寄出回信；成员资格须经后续确认，成立时才支付5国库。若盟主已对目标开战，本方会另收参战请求，仍可拒绝并保有军队指挥权。`]:[`${leader[0]} invites us to join ${label} against ${threat[0]}. Accepting sends a reply; membership requires a later confirmation and costs 5 treasury only if concluded. Our government and armies remain independent.`,`${leader[1]}邀请本方加入${label}，共同防范${threat[1]}。接受只是寄出回信；成员资格须经后续确认，最终成立时才支付5国库。本方政府与军队继续独立。`],options:['accept_admission','refuse','ignore'],expires:monthIndex(s.year,s.month)+Math.max(0,x.remaining-1),context:{kind:'coalition_admission',admissionId:x.id}});
   if(result.ok){x.mailId=result.letter.id;result.letter.created={...x.sent};result.letter.arrival=monthIndex(s.year,s.month);result.letter.delivery='received';mail.generated['coalition-admission:'+x.id]=true}
  }
  if(x.phase==='delivered'&&x.playerDecision==='accepted'&&!x.resultMailId&&!mail.generated['coalition-admission-result:'+x.id]){
   const accepted=x.status==='accepted',result=sendLetter(s,{senderId:null,senderInstitution:x.leader,senderFaction:x.leader,recipient:s.player,category:'diplomatic',priority:'important',subject:accepted?['Coalition membership confirmed','联盟成员资格已确认']:['Coalition membership not concluded','未能加入联盟'],body:accepted?[`Our membership in ${label} is confirmed. Five treasury was paid.`,`本方加入${label}已获确认，支付了5国库。`]:['The membership invitation did not conclude; no membership cost was paid.','成员邀请未能达成协议；没有支付会费。'],options:[],context:{kind:'coalition_admission_result',admissionId:x.id}});
   if(result.ok){x.resultMailId=result.letter.id;result.letter.arrival=monthIndex(s.year,s.month);result.letter.delivery='received';mail.generated['coalition-admission-result:'+x.id]=true}
  }
 }
}

// The council notice reaches members one month after the sponsor opens debate.
// Human votes remain explicit; silence is an abstention when the ballot closes.
export function syncCoalitionMotionLetters(s){
 const mail=initializeMail(s);
 for(const m of s.world?.coalitionMotions||[]){
  if(!m.electorate.includes(s.player))continue;
  const c=(s.coalitions||[]).find(x=>x.id===m.coalitionId),label=c?.name||m.coalitionId,who=name(m.target),sponsor=name(m.sponsor);
  const subjects={leadership:['Coalition leadership ballot','联盟盟主改选'],expulsion:['Coalition expulsion ballot','联盟除名表决'],admission:['Coalition membership ballot','联盟增员表决'],contribution:['Coalition contribution ballot','联盟责任调整'],position:['Council diplomatic position ballot','议会外交立场表决'],grant:['Confederation reserve grant ballot','邦联公库拨款表决'],dues:['Confederation reserve dues ballot','邦联公库会费表决'],dissolution:['Coalition dissolution ballot','联盟解散表决']};
  const subject=subjects[m.kind]||['Coalition council ballot','联盟议事表决'];
  const policies={military:['military support','军事支持'],funding:['funding','资金支持'],supplies:['supplies','粮食支持'],diplomacy:['diplomacy','外交支持']};
  const issue={leadership:[`appointing ${who[0]} as leader`,`由${who[1]}担任盟主`],expulsion:[`expelling ${who[0]}`,`将${who[1]}除名`],admission:[`inviting ${who[0]} to join; the court must still consent`,`邀请${who[1]}加入；受邀国仍须同意`],contribution:[`changing ${sponsor[0]}'s contribution to ${policies[m.policy]?.[0]||m.policy}`,`将${sponsor[1]}的承担责任改为${policies[m.policy]?.[1]||m.policy}`],position:[`${m.policy==='oppose'?'opposing':'conciliating with'} ${who[0]}; ${c?.kind==='federal'?'a two-thirds vote binds all members':'only approving courts adopt the position'}`,`对${who[1]}采取${m.policy==='oppose'?'反对':'和解'}立场；${c?.kind==='federal'?'三分之二赞成后约束全体成员':'仅赞成国家执行'}`],grant:[`granting ${m.amount} treasury from the common reserve to ${who[0]}`,`从邦联公库拨${m.amount}国库给${who[1]}`],dues:[`changing quarterly dues from ${m.previousQuarterlyDues} to ${m.quarterlyDues} treasury per court`,`将每国每季度会费从${m.previousQuarterlyDues}改为${m.quarterlyDues}国库`],dissolution:['dissolving the coalition','解散联盟']}[m.kind]||[m.kind,m.kind];
  if(m.status==='voting'&&monthIndex(s.year,s.month)>=m.noticeAt&&!m.votes[s.player]&&!m.mailId){
   const threshold=m.kind==='dissolution'||m.kind==='position'&&c?.kind==='federal'?Math.ceil(m.electorate.length*2/3):Math.floor(m.electorate.length/2)+1;
   const result=sendLetter(s,{senderId:null,senderInstitution:m.sponsor,senderFaction:m.sponsor,recipient:s.player,category:'diplomatic',priority:'important',subject,body:[`${label} has opened a member ballot on ${issue[0]}. ${threshold} of ${m.electorate.length} members must approve. Vote before the council closes; silence counts as abstention.`,`${label}发起成员表决：${issue[1]}。${m.electorate.length}名成员中须${threshold}名赞成；截止前投票，未答复按弃权处理。`],options:['yes','no','abstain'],expires:m.closesAt-1,context:{kind:'coalition_motion',motionId:m.id}});
   if(result.ok){m.mailId=result.letter.id;result.letter.created={...m.opened};result.letter.arrival=monthIndex(s.year,s.month);result.letter.delivery='received';mail.generated['coalition-motion:'+m.id]=true}
  }
  if(m.status!=='voting'&&!m.resultMailId){
   const sender=m.sponsor===s.player?m.electorate.find(id=>id!==s.player&&s.factions[id]):m.sponsor;
   if(!sender)continue;
   const passed=m.status==='passed',result=sendLetter(s,{senderId:null,senderInstitution:sender,senderFaction:sender,recipient:s.player,category:'diplomatic',priority:'important',subject:['Coalition council decision','联盟议事结果'],body:[`${label}: the ${m.kind} motion ${passed?'passed':m.status==='lapsed'?'lapsed':'failed'}. ${Object.values(m.votes).filter(x=>x==='yes').length} of ${m.electorate.length} members voted yes.${m.kind==='admission'&&passed?' An invitation was sent; membership still depends on the recipient.':''}${m.kind==='position'&&passed?c?.kind==='federal'?' The council position now binds every member; no war was declared.':' Only approving courts adopted the diplomatic stance; no war was declared.':''}${m.kind==='grant'&&passed?` ${m.amount} treasury was paid from the common reserve to ${who[0]}.`:''}`,`${label}：${({leadership:'盟主改选',expulsion:'除名',admission:'增员',contribution:'责任调整',position:'外交立场',grant:'公库拨款',dues:'季度会费',dissolution:'解散'})[m.kind]||m.kind}议案${passed?'通过':m.status==='lapsed'?'失效':'未通过'}；${m.electorate.length}名成员中${Object.values(m.votes).filter(x=>x==='yes').length}名赞成。${m.kind==='admission'&&passed?'邀请已寄出，成员资格仍待受邀方答复。':''}${m.kind==='position'&&passed?c?.kind==='federal'?'议会立场现约束全体成员；未因此宣战。':'仅赞成国家执行外交立场；未因此宣战。':''}${m.kind==='grant'&&passed?` 已从公库向${who[1]}拨款${m.amount}国库。`:''}`],options:[],context:{kind:'coalition_motion_result',motionId:m.id}});
   if(result.ok){m.resultMailId=result.letter.id;result.letter.arrival=monthIndex(s.year,s.month);result.letter.delivery='received';mail.generated['coalition-motion-result:'+m.id]=true}
  }
 }
}

export function syncCoalitionAidLetters(s){
 const mail=initializeMail(s);
 for(const x of s.world?.coalitionAidRequests||[]){
  if(x.humanRecipient===s.player&&x.status==='pending'&&x.phase==='awaiting_player'&&!x.mailId){
   const asker=name(x.requester),c=(s.coalitions||[]).find(y=>y.id===x.coalitionId);
   const result=sendLetter(s,{senderId:null,senderInstitution:x.requester,senderFaction:x.requester,recipient:s.player,category:'diplomatic',priority:'important',subject:['Coalition ally requests supplies','联盟盟友请求援助'],body:[`${asker[0]} requests ${COALITION_AID.treasury} treasury and ${COALITION_AID.food} food through ${c?.name||'the coalition'}. Accepting commits the resources now; the return shipment takes two months and may be lost. Our own court decides.`,`${asker[1]}通过${c?.name||'联盟'}请求${COALITION_AID.treasury}国库和${COALITION_AID.food}粮食。接受即划拨物资；运输还需两个月且可能遗失。本朝自行决定。`],options:['send_coalition_aid','refuse','ignore'],expires:monthIndex(s.year,s.month)+Math.max(0,x.remaining-1),context:{kind:'coalition_aid_request',requestId:x.id}});
   if(result.ok){x.mailId=result.letter.id;result.letter.created={...x.sent};result.letter.arrival=monthIndex(s.year,s.month);result.letter.delivery='received';mail.generated['coalition-aid-request:'+x.id]=true}
  }
  if(x.phase==='delivered'&&(x.requester===s.player||x.recipient===s.player&&x.decision==='accepted')&&!x.resultMailId){
   const sender=x.requester===s.player?x.recipient:x.requester,accepted=x.status==='accepted';
   const en=accepted?`Coalition aid reached ${x.requester===s.player?'our court':name(x.requester)[0]}.`:`Coalition aid did not arrive: ${x.status.replaceAll('_',' ')}.`;
   const zh=accepted?`联盟援助已抵达${x.requester===s.player?'本朝':name(x.requester)[1]}。`:`联盟援助未能抵达：${x.status==='refused'?'遭拒':x.status==='no_reply'?'未收到回信或运输遗失':'请求失效'}。`;
   const result=sendLetter(s,{senderId:null,senderInstitution:sender,senderFaction:sender,recipient:s.player,category:'diplomatic',priority:'important',subject:['Coalition aid outcome','联盟援助结果'],body:[en,zh],options:[],context:{kind:'coalition_aid_result',requestId:x.id}});
   if(result.ok){x.resultMailId=result.letter.id;result.letter.arrival=monthIndex(s.year,s.month);result.letter.delivery='received';mail.generated['coalition-aid-result:'+x.id]=true}
  }
 }
}

// A proposal's two journeys have already completed; do not roll a second delivery.
// The family courier has already returned. Unknown composition dates stay unknown.
export function syncAsylumReplies(s){
 const mail=initializeMail(s);
 for(const x of s.world?.dynasties?.asylumRequests||[]){
  if(x.host!==s.player||!['accepted','declined'].includes(x.status)||x.resolvedYear!==s.year||x.resolvedMonth!==s.month||x.replyMailId||mail.generated['asylum-result:'+x.id])continue;
  const person=storedCorrespondentName(x.claimant,x.reportedName),accepted=x.status==='accepted';
  const place=accepted&&s.regions.find(r=>r.id===x.reception)?.name;
  const protection=place?[
   ' Reception took place in '+place[0]+'.'+(x.signerName?' '+x.signerName[0]+' signed the offer. The guest may remember this favor for three years.':'')+' Private audiences carry no authority from the former court.',
   ' 接待地点为'+place[1]+'。'+(x.signerName?'庇护信由'+x.signerName[1]+'签署。受庇护者在三年内可能念及这份恩情。':'')+'私人会面不代表原宫廷。'
  ]:['',''];
  const result=sendLetter(s,{senderId:null,senderInstitution:x.reportedFaction,senderFaction:x.reportedFaction,recipient:x.host,category:'diplomatic',priority:'important',subject:accepted?['Asylum offer accepted','庇护提议获接受']:['Asylum offer declined','庇护提议遭拒'],body:accepted?[`${person[0]} accepted the offer and arrived under protection.${protection[0]}`,`${person[1]}接受庇护提议，已抵达并受到保护。${protection[1]}`]:[`${person[0]} declined the asylum offer.`,`${person[1]}回信拒绝了庇护提议。`],options:[],context:{kind:'asylum_result',requestId:x.id}});
  if(result.ok){x.replyMailId=result.letter.id;result.letter.sentDateKnown=false;result.letter.arrival=monthIndex(s.year,s.month);result.letter.delivery='received';mail.generated['asylum-result:'+x.id]=true}
 }
}

// Family envoys already completed their journeys when these results were set.
// Old completed records do not gain newly invented letters on save upgrade.
export function syncFamilyReplies(s){
 syncAsylumReplies(s);const mail=initializeMail(s),d=s.world?.dynasties;
 for(const x of d?.marriageOffers||[]){
  const host=x.host??s.world.characters[x.own]?.faction;
  if(host!==s.player||!['accepted','declined'].includes(x.status)||x.resolvedYear!==s.year||x.resolvedMonth!==s.month||x.replyMailId||mail.generated['marriage-result:'+x.id])continue;
  const person=storedCorrespondentName(x.foreign,x.reportedName),accepted=x.status==='accepted';
  const result=sendLetter(s,{senderId:null,senderInstitution:x.reportedFaction,senderFaction:x.reportedFaction,recipient:host,category:'diplomatic',priority:'important',subject:accepted?['Marriage proposal accepted','婚姻提议获接受']:['Marriage proposal declined','婚姻提议遭拒'],body:accepted?[`The proposal concerning ${person[0]} was accepted; the marriage is recorded.`,`与${person[1]}有关的提议获接受，婚姻已登记。`]:[`The proposal concerning ${person[0]} was declined.`,`与${person[1]}有关的婚姻提议遭到拒绝。`],options:[],context:{kind:'family_marriage_result',offerId:x.id}});
  if(result.ok){x.replyMailId=result.letter.id;result.letter.sentDateKnown=false;result.letter.arrival=monthIndex(s.year,s.month);result.letter.delivery='received';mail.generated['marriage-result:'+x.id]=true}
 }
 for(const x of d?.familyAccords||[]){
  if(x.host!==s.player||!['active','declined'].includes(x.status)||x.resolvedYear!==s.year||x.resolvedMonth!==s.month||x.replyMailId||mail.generated['family-accord-result:'+x.id])continue;
  const person=storedCorrespondentName(x.contact,x.reportedName),accepted=x.status==='active',ward=x.kind==='wardship';
  const subject=accepted?(ward?['Wardship proposal accepted','外交监护提议获接受']:['Family guarantee accepted','家族互保获接受']):(ward?['Wardship proposal declined','外交监护提议遭拒']:['Family guarantee declined','家族互保遭拒']);
  const body=accepted?(ward?[`The proposal concerning ${person[0]} was accepted. Education improves; legal custody stays local.`,`与${person[1]}有关的提议获接受。子女教育提高，法定监护仍留在本地。`]:[`The guarantee concerning ${person[0]} was accepted for two years; it creates no alliance.`,`与${person[1]}有关的互保获接受，期限两年；没有建立同盟。`]):[`The proposal concerning ${person[0]} was declined.`,`与${person[1]}有关的家族提议遭到拒绝。`];
  const result=sendLetter(s,{senderId:null,senderInstitution:x.target,senderFaction:x.target,recipient:x.host,category:'diplomatic',priority:'important',subject,body,options:[],context:{kind:'family_accord_result',accordId:x.id}});
  if(result.ok){x.replyMailId=result.letter.id;result.letter.sentDateKnown=false;result.letter.arrival=monthIndex(s.year,s.month);result.letter.delivery='received';mail.generated['family-accord-result:'+x.id]=true}
 }
}

function militaryAccessOfferScope(s,proposal){
 const access=proposal.access,territories=(access?.permittedTerritories||[]).map(id=>s.regions.find(r=>r.id===id)?.name||[id,id]);
 const party=access?.permittedParty||'both',participant=party==='both'?['Both courts','双方军队']:factionName(party);
 if(!territories.length)return [` Proposed scope: ${participant[0]} may cross the signatories' territories.`,`提议范围：${participant[1]}可通行缔约双方的战区。`];
 return [` Proposed scope: ${participant[0]} may enter ${territories.map(name=>name[0]).join(', ')} only; no passage elsewhere.`,`提议范围：仅允许${participant[1]}进入${territories.map(name=>name[1]).join('、')}，不授予其他战区通行权。`];
}

export function syncAgreementLetters(s){
  const mail=initializeMail(s),types={full_alliance:['Full alliance','全面同盟'],non_aggression:['Non-aggression pact','互不侵犯条约'],military_access:['Military access','军事通行权'],trade:['Trade agreement','贸易协定'],intelligence:['Intelligence sharing','情报共享'],defensive:['Defensive alliance','防御同盟'],offensive:['Offensive alliance','进攻同盟'],military_support:['Wartime aid agreement','战时援助协定'],political:['Political cooperation','政治合作'],guarantee:['Independence guarantee','独立保障'],protectorate:['Protectorate treaty','保护关系条约'],client_kingdom:['Client kingdom treaty','附属王国条约'],puppet_government:['Puppet court charter','傀儡宫廷特许状']};
 const descriptions={full_alliance:['The alliance can involve both sides in wars.','同盟可能使双方卷入战争。'],non_aggression:['Both parties promise not to declare war on each other.','双方承诺互不宣战。'],military_access:['The agreed territories and parties receive military passage.','条约指定的地区和缔约方获得军事通行权。'],trade:['Each side receives one treasury per month while eligible.','条件满足时双方每月各增1国库。'],intelligence:['The agreement permits requests to share existing intelligence.','协议允许请求共享已有情报。'],defensive:['A defensive obligation may bring us into war if the partner is attacked.','若对方遭攻击，防御义务可能使本方参战。'],offensive:['If the partner declares war, this agreement may bring us into that war unless other commitments prevent it.','若对方宣战，此协议可能使本方参战；其他承诺可能阻止参战。'],military_support:['The sender offers wartime treasury and food, subject to its reserves.','来信方将在条件允许时提供战时国库和粮食援助。'],political:['Each side may pay one treasury every six months for stability.','双方可能每半年各支付1国库以提高稳定度。'],guarantee:['The sender guarantees our independence and may defend us.','来信方保障本方独立，并可能提供防御。'],protectorate:['The treaty creates a limited protection relationship with defined rights.','条约建立权利明确的有限保护关系。'],client_kingdom:['The treaty creates a client kingdom relationship with defined obligations.','条约建立义务明确的附属王国关系。'],puppet_government:['The existing local ruler retains the court under a foreign garrison and supervised diplomacy.','原在任统治者保留宫廷，外交受到外国驻军监督。']};
 types.neutrality=['Named-war neutrality','特定战争中立承诺'];
 for(const x of s.world?.agreementLetters||[]){
  if(x.target!==s.player||x.actor===s.player)continue;const label=types[x.type]||['Diplomatic agreement','外交条约'],detail=x.type==='neutrality'?[`Our court is asked to remain neutral toward ${factionName(x.actor)[0]} and ${factionName(x.enemy)[0]} for 12 months after conclusion: no direct declaration, military aid or new military access to either. The signatories promise not to attack each other. Trade, independent self-defense and other fronts remain allowed; the fixed term continues if the original war ends. Existing belligerency or conflicting military obligations can prevent acceptance. Unilateral breach costs 20 credibility and 20 bilateral relations. Existing marching orders and dispatched supplies are not recalled automatically.`,`本朝被请求在条约成立后12个月内对${factionName(x.actor)[1]}与${factionName(x.enemy)[1]}保持中立：不直接向双方宣战、提供直接军援或新授予军事通行。签约双方互不宣战；贸易、独立自卫及其他战线仍可进行，原战争结束不会自动解除固定期限的承诺。已有参战或冲突军事义务可能阻止接受；单方违约降低20信誉和20双边关系；在途命令及已经派出的物资不会自动撤回。`]:descriptions[x.type]||['Conditions are described in the proposal.','条件以提议为准。'];
  const scope=x.type==='military_access'?militaryAccessOfferScope(s,x):['',''];
  const compensation=x.type==='military_access'&&x.compensation?[` The requester will pay ${x.compensation} treasury to your court only if the treaty is signed.`,` 条约签署后，请求方才向本朝支付${x.compensation}国库补偿。`]:['',''];
  if(x.status==='pending'&&x.phase==='awaiting_player'&&!x.incomingMailId){
   const result=sendLetter(s,{threadId:x.threadId||x.incomingMailId,senderId:null,senderInstitution:x.actor,senderFaction:x.actor,recipient:s.player,category:'diplomatic',priority:'important',subject:['Agreement proposal','条约提议'],body:[`${factionName(x.actor)[0]} proposes ${label[0]}. ${detail[0]}${scope[0]}${compensation[0]} Accepting sends a reply; the agreement takes effect only after a later confirmation. Letters may be lost. The sender pays the treaty cost.`,`${factionName(x.actor)[1]}提出${label[1]}。${detail[1]}${scope[1]}${compensation[1]}接受仅寄出答复；须收到后续确认才会生效。书信可能遗失，条约费用由来信方支付。`],options:['accept_agreement','refuse','ignore'],confidentiality:x.secret?'secret':'ordinary',expires:monthIndex(s.year,s.month)+Math.max(0,x.remaining-1),context:{kind:'agreement_offer',proposalId:x.id}});
   if(result.ok){x.incomingMailId=result.letter.id;result.letter.created={...x.sent};result.letter.arrival=monthIndex(s.year,s.month);result.letter.delivery='received'}
  }
  if(x.signedCopy?.status==='received'&&!x.confirmationMailId){
   const accepted=x.status==='accepted',result=sendLetter(s,{threadId:x.threadId||x.incomingMailId,senderId:null,senderInstitution:x.actor,senderFaction:x.actor,recipient:s.player,category:'diplomatic',priority:'important',subject:accepted?['Agreement confirmed','条约已确认']:['Agreement not concluded','条约未能成立'],body:accepted?[`A signed copy of the proposed ${label[0]} has arrived.${x.compensation?` Your court received ${x.compensation} treasury upon ratification.`:''} It records the sender’s dated commitment, not a fresh guarantee of the remote situation.`,`收到${label[1]}的正式副本。${x.compensation?`本朝在条约签署时收到${x.compensation}国库补偿。`:''}这是来信方在签署时作出的承诺，并非对远方现状的最新保证。`]:[`The proposed ${label[0]} could not be concluded under current conditions.`,`${label[1]}未能在当前条件下成立。`],options:[],confidentiality:x.secret?'secret':'ordinary',context:{kind:'agreement_confirmation',proposalId:x.id}});
   if(result.ok){x.confirmationMailId=result.letter.id;recordSignedDispatch(result.letter,x.ratified||x.signedCopy.document.start||x.signedCopy.document.terms?.start);result.letter.arrival=monthIndex(s.year,s.month);result.letter.delivery='received'}
  }
 }
 for(const x of s.world?.agreementLetters||[]){if(x.actor!==s.player||x.phase!=='delivered'||!['accepted','refused'].includes(x.status)||x.mailId||mail.generated['agreement-result:'+x.id])continue;
  const terms=types[x.type]||['Diplomatic agreement','外交条约'],accepted=x.status==='accepted',passageDeclined=x.type==='military_access'&&!accepted&&!x.compensation&&x.access?.permittedTerritories?.length;
  const options=passageDeclined?['request_border_explanation','offer_passage_compensation','propose_border_nonaggression','war_council','abandon_passage_request']:[];
  const result=sendLetter(s,{threadId:x.threadId||x.incomingMailId,senderId:null,senderInstitution:x.target,senderFaction:x.target,recipient:s.player,category:'diplomatic',priority:'important',subject:accepted?['Agreement concluded','条约已达成']:['Agreement declined','条约遭拒'],body:accepted?[`The dated acceptance of ${terms[0]} has arrived. Our court ratified it and paid the treaty cost${x.compensation?` and ${x.compensation} treasury compensation`:''}; a signed copy is being posted. Its arrival is not independently confirmed.`,`收到${terms[1]}的有日期接受答复。本方已签署并支付条约费用${x.compensation?`及${x.compensation}国库补偿`:''}，正式副本正在寄出；尚未独立确认对方收件。`]:[`The proposed ${terms[0]} was declined; no treaty cost was paid.${passageDeclined?' You may ask for a dated explanation, promise ten treasury upon signing for the same limited passage, offer a non-aggression pact that grants no passage, reconsider the route in War Council, or abandon this request and pause passage talks for this theater for three months. A new treaty courier costs two treasury and may still be refused.':''}`,`提出的${terms[1]}遭到拒绝，未支付条约费用。${passageDeclined?'可请求有日期的正式解释、承诺签署时支付十国库以重新申请相同的限区通行、提出不授予通行权的互不侵犯协定、到战争会议修改路线，或放弃本次请求并暂停该战区通行谈判三个月。新条约信使花费两国库，仍可能遭拒。':''}`],options,confidentiality:x.secret?'secret':'ordinary',context:{kind:'agreement_result',proposalId:x.id}});
  if(result.ok){x.mailId=result.letter.id;result.letter.created=x.answered||{...x.delivered};result.letter.arrival=monthIndex(s.year,s.month);result.letter.delivery='received';mail.generated['agreement-result:'+x.id]=true}
 }
}

// The strategic courier has already completed its outbound journey. Create a
// single received letter without running a second, unrelated delivery roll.
export function syncStrategicOfferLetters(s){
 const mail=initializeMail(s);
 for(const offer of s.world?.strategicOffers||[]){
  if(offer.actor===s.player&&offer.kind==='request_aid'&&offer.phase==='delivered'&&['accepted','refused'].includes(offer.status)&&!offer.resultMailId&&!mail.generated['aid-result:'+offer.id]){
   const donor=factionName(offer.recipient),enemy=factionName(offer.target),accepted=offer.status==='accepted';
   const result=sendLetter(s,{senderId:null,senderInstitution:offer.recipient,senderFaction:offer.recipient,recipient:s.player,category:'diplomatic',priority:'important',
    subject:accepted?['Wartime aid delivered','战时物资已送达']:['Wartime aid declined','战时物资请求遭拒'],
    body:accepted?[`${donor[0]} sent 12 treasury and 8 food for the war against ${enemy[0]}. The shipment has arrived.`,`${donor[1]}为对${enemy[1]}的战争运来12国库和8粮食，物资已经送达。`]:[`${donor[0]} declined the request for supplies for the war against ${enemy[0]}.`,`${donor[1]}拒绝了为对${enemy[1]}的战争提供物资的请求。`],
    options:[],context:{kind:'aid_result',offerId:offer.id}});
   if(result.ok){offer.resultMailId=result.letter.id;result.letter.created={year:offer.answeredYear??s.year,month:offer.answeredMonth??s.month};result.letter.arrival=monthIndex(s.year,s.month);result.letter.delivery='received';mail.generated['aid-result:'+offer.id]=true}
  }
  const previous=offer.mailId&&mail.messages.find(m=>m.id===offer.mailId);
  if(previous&&Number.isInteger(offer.year)&&Number.isInteger(offer.month)&&offer.month>=1&&offer.month<=12)previous.created={year:offer.year,month:offer.month};
  if(offer.recipient!==s.player||offer.status!=='awaiting_decision'||offer.mailId)continue;
  // Create the letter through the institution, then use its dated author
  // snapshot; a change of leadership in transit must not rewrite the sender.
  const target=factionName(offer.target),aid=offer.kind==='request_aid';
  const result=sendLetter(s,{senderId:null,senderInstitution:offer.actor,senderFaction:offer.actor,recipient:s.player,category:'diplomatic',priority:'critical',
   subject:aid?['Request for wartime supplies','请求战时物资']:['Request for military cooperation','请求军事协作'],
   body:aid?[`${factionName(offer.actor)[0]} requests 12 treasury and 8 food for its war against ${target[0]}. Sending aid does not declare war. The shipment takes time and may be lost.`,`${factionName(offer.actor)[1]}请求12国库和8粮食，以支援其对${target[1]}的战争。提供物资不会宣战；运输需要时间且可能遗失。`]:[`${factionName(offer.actor)[0]} asks us to join its war against ${target[0]}. Accepting declares war immediately unless we are already at war; alliances may involve other states. A reply takes time and may be lost.`,` ${factionName(offer.actor)[1]}请求本方加入其对${target[1]}的战争。接受将立即宣战（若尚未交战），同盟可能使其他国家卷入。回信需要时间且可能遗失。`],
   options:aid?['send_war_aid','refuse','ignore']:['join_war','refuse','ignore'],expires:monthIndex(s.year,s.month)+Math.max(0,offer.remaining-1),context:{kind:'strategic_offer',offerId:offer.id}});
  if(result.ok){if(typeof offer.senderSnapshot?.id==='string'&&Array.isArray(offer.senderSnapshot.name)){result.letter.senderId=offer.senderSnapshot.id;result.letter.senderInstitution=null;result.letter.senderName=[...offer.senderSnapshot.name];result.letter.senderPortrait=offer.senderSnapshot.portrait||null}offer.mailId=result.letter.id;if(Number.isInteger(offer.year)&&Number.isInteger(offer.month)&&offer.month>=1&&offer.month<=12)result.letter.created={year:offer.year,month:offer.month};result.letter.arrival=monthIndex(s.year,s.month);result.letter.delivery='received';mail.generated['strategic:'+offer.id]=true}
 }
}

// Only a courier that reached the player's court creates an inquiry letter.
// A reply shares the authoritative inquiry's return trip and loss roll.
export function syncOfficialInquiryLetters(s){
 initializeMail(s);const subjects={leaders:['Who leads your government?','谁领导贵方政府？'],successor:['Who is the recognized successor?','谁是认可的继任人选？'],availability:['Is your government available for an audience?','贵方是否愿意安排会面？'],representative:['Who may represent your government?','谁可以代表贵方政府？'],clashes:['Are there reports of local fighting?','是否有地方武装冲突报告？'],treaty_status:['What does your court record about our dated commitment? A limited reply shares only your own record of this commitment.','贵方如何记录双方的有日期承诺？有限答复仅分享本方对这项承诺的记录。'],border_access_reason:['Why was our limited military passage refused in this theater?','为何拒绝本方在这一战区的有限军事通行？']};
 for(const request of s.inquiries||[]){
  if(request.target!==s.player||request.actor===s.player||request.subject==='peace'||request.status!=='awaiting_decision'||request.mailId)continue;
  const subject=subjects[request.subject];if(!subject)continue;const sender=FACTIONS[request.actor]?.name||['Another faction','另一势力'];
  const place=s.regions.find(r=>r.id===request.theaterId)?.name||[request.theaterId,request.theaterId];
  const where=request.subject==='border_access_reason'?[` The request concerns ${place[0]}.`,` 所问战区为${place[1]}。`]:['',''];
  const result=sendLetter(s,{senderInstitution:request.actor,senderFaction:request.actor,recipient:s.player,category:'diplomatic',priority:'important',subject:['Official inquiry','政府询问信'],body:[sender[0]+' asks: '+subject[0]+where[0]+' A reply takes time and may be lost.',sender[1]+'来信询问：'+subject[1]+where[1]+' 回信需要时间，也可能遗失。'],options:request.subject==='leaders'?['disclose_leaders','answer_limited','refuse','ignore']:['answer_limited','refuse','ignore'],expires:monthIndex(s.year,s.month)+Math.max(0,(request.remaining||1)-1),context:{kind:'official_inquiry',subject:request.subject}});
  if(result.ok){result.letter.senderName=[...sender];request.mailId=result.letter.id;if(Number.isInteger(request.sentYear)&&Number.isInteger(request.sentMonth)&&request.sentMonth>=1&&request.sentMonth<=12)result.letter.created={year:request.sentYear,month:request.sentMonth};result.letter.arrival=monthIndex(s.year,s.month);result.letter.delivery='received'}
 }
 for(const request of s.inquiries||[]){
  if(request.actor!==s.player||request.subject!=='border_access_reason'||!['answered','refused'].includes(request.status)||request.resultMailId)continue;
  const previous=s.mail.messages.find(m=>m.id===request.sourceMailId),claim=request.status==='answered'&&Array.isArray(request.claim)?request.claim:['The court declined to give a formal explanation.','对方宫廷拒绝给出正式解释。'];
  const result=sendLetter(s,{threadId:previous?.threadId,senderInstitution:request.target,senderFaction:request.target,recipient:s.player,category:'diplomatic',priority:'important',subject:request.status==='answered'?['Border explanation received','边境解释回信']:['Border explanation declined','边境解释遭拒'],body:[`${claim[0]} This is the court's dated statement, not independent proof of current conditions.`,`${claim[1]}这是对方宫廷当时的声明，并非对现状的独立证实。`],options:[],confidence:'unverified',context:{kind:'border_explanation_result',proposalId:request.proposalId}});
  if(result.ok){request.resultMailId=result.letter.id;result.letter.created={year:request.responseYear||request.resolvedYear||s.year,month:request.responseMonth||request.resolvedMonth||s.month};result.letter.arrival=monthIndex(s.year,s.month);result.letter.delivery='received'}
 }
}

export function syncPeaceLetters(s) {
  const mail=initializeMail(s);
  for (const inquiry of s.inquiries || []) {
    if(inquiry.subject!=='peace'||inquiry.target!==s.player)continue;
    const previous=inquiry.mailId&&mail.messages.find(m=>m.id===inquiry.mailId);
    if(previous){
      if(Number.isInteger(inquiry.sentYear)&&Number.isInteger(inquiry.sentMonth)&&inquiry.sentMonth>=1&&inquiry.sentMonth<=12)previous.created={year:inquiry.sentYear,month:inquiry.sentMonth};
      if(previous.expires==null&&inquiry.status==='awaiting_decision'&&Number.isFinite(inquiry.remaining))previous.expires=monthIndex(s.year,s.month)+Math.max(0,inquiry.remaining-1);
      // Older saves created a separate generic reply without linking its courier.
      // Reconnect the exact thread while the authoritative reply is still in flight.
      if(inquiry.status==='pending'&&inquiry.phase==='return'&&!inquiry.replyMailId){
        const reply=mail.messages.find(m=>m.context?.replyTo===previous.id&&m.senderFaction===s.player&&m.recipient===inquiry.actor&&m.context?.kind==='reply');
        if(reply){inquiry.replyMailId=reply.id;reply.context.kind='peace_reply';reply.delivery='traveling';reply.arrival=monthIndex(s.year,s.month)+Math.max(1,inquiry.remaining||1)}
      }
    }
    if (inquiry.status !== 'awaiting_decision' || inquiry.mailId) continue;
    // Peace inquiries have no recorded personal author. Resolve the sender
    // as an institution, never from the foreign court's live leadership.
    const sender=FACTIONS[inquiry.actor]?.name||['Another faction','另一势力'];
    const result=sendLetter(s,{senderInstitution:inquiry.actor,senderFaction:inquiry.actor,
      recipient:s.player,category:'diplomatic',priority:'important',
      subject:['Peace proposal','议和提议'],
      body:[`${sender[0]} requests an end to the present war. The war continues until an acceptance reaches the sender. ${inquiry.titleAsset?peaceTitleTermsText(s,inquiry,'en'):peaceTermsText(inquiry,'en')}`,`${sender[1]}请求结束当前战争。接受书送达发信方之前，战争仍将继续。${inquiry.titleAsset?peaceTitleTermsText(s,inquiry,'zh'):peaceTermsText(inquiry,'zh')}`],
      options:['accept','refuse','war_council'],expires:monthIndex(s.year,s.month)+Math.max(0,(inquiry.remaining||1)-1),context:{kind:'peace'}});
    if (result.ok) {
      result.letter.senderName=[...sender];
      inquiry.mailId=result.letter.id;
      if(Number.isInteger(inquiry.sentYear)&&Number.isInteger(inquiry.sentMonth)&&inquiry.sentMonth>=1&&inquiry.sentMonth<=12)result.letter.created={year:inquiry.sentYear,month:inquiry.sentMonth};
      result.letter.arrival=monthIndex(s.year,s.month);
      result.letter.delivery='received';
      mail.generated['peace:'+result.letter.id]=true;
    }
  }
}

// An open, named foreign contact may host one dated social occasion each year.
// The letter is the player's source for the venue; later movements stay hidden.
function foreignGatheringInvitation(s){
  if(s.month!==6)return;
  const mail=initializeMail(s),key=`foreign-gathering:${s.year}:${s.player}`;
  if(mail.generated[key])return;
  const leader=senderFor(s,s.player),guest=s.world.characters[leader];
  if(!guest?.alive||!guest.location)return;
  const contacts=(s.world.cursus?.contacts||[]).filter(c=>c.actor===s.player&&c.target!==s.player&&c.status==='open'&&!atWar(s,s.player,c.target));
  const candidates=contacts.map(c=>({contact:c,host:s.world.characters[c.id]})).filter(({contact,host})=>host?.alive&&host.faction===contact.target&&!host.missing&&!host.travel&&host.location&&s.regions.some(r=>r.id===host.location&&r.owner===contact.target));
  candidates.sort((a,b)=>(b.contact.trust||0)-(a.contact.trust||0)||a.host.id.localeCompare(b.host.id));
  const selected=candidates[0];if(!selected)return;
  const {contact,host}=selected,venue=s.regions.find(r=>r.id===host.location),now=monthIndex(s.year,s.month);
  const arrival=now+courierMonths(s,host.location,guest.location),date=arrival+2*courierMonths(s,guest.location,host.location)+4;
  const eventYear=Math.floor((date-1)/12),eventMonth=date-eventYear*12;
  const merchantIds=(s.markets?.merchants?.[contact.target]||[]).filter(id=>s.world.characters[id]?.profession==='merchant'&&presentAtGathering(s,s.world.characters[id],venue.id,contact.target));
  const occasions=[
    {kind:'court_supper',subject:['Invitation to a court supper','宫廷晚宴邀请'],activity:['Supper and private conversation','晚宴与私人交谈']},
    {kind:'civic_ceremony',subject:['Invitation to a civic ceremony','公民典礼邀请'],activity:['Ceremony and diplomatic conversation','典礼与外交交谈']},
    {kind:'scholarly_exchange',subject:['Invitation to a scholarly gathering','学术聚会邀请'],activity:['Scholarly exchange and introductions','学术交流与引见']},
    {kind:'merchant_audience',subject:['Invitation to a merchant audience','商贸会面邀请'],activity:['Trade discussion with a named merchant','与具名商人商议贸易'],available:merchantIds.length>0},
    {kind:'noble_gathering',subject:['Invitation to a noble gathering','贵族聚会邀请'],activity:['Court introductions and conversation','王廷引见与交谈']},
    {kind:'court_hunt',subject:['Invitation to a court hunt','宫廷狩猎邀请'],activity:['Hunt and conversation with the host','与主人同猎并交谈']},
    {kind:'court_festival',subject:['Invitation to a court festival','宫廷节庆邀请'],activity:['Festival and public greetings','节庆与公开问候']},
    {kind:'military_ceremony',subject:['Invitation to a military ceremony','军中典礼邀请'],activity:['Ceremony and military introductions','典礼与军中引见'],available:militaryCeremonyAvailable(s,contact.target,venue.id)}
  ],chosenOccasion=occasions[Math.abs(s.year)%occasions.length],familyAvailable=Object.values(s.world.characters).some(p=>{
      const entry=s.world.dynasties?.catalog?.[p.id]||CHARACTER_CATALOG[p.id],age=Number.isFinite(p.birthYear)?s.year-p.birthYear:ageRange(p.id,s.year)?.[0];
      return p.id!==host.id&&presentAtGathering(s,p,venue.id,contact.target)&&closeKin(s,host.id,p.id)&&
        Array.isArray(entry?.name)&&entry.name.length===2&&entry.name.every(x=>typeof x==='string'&&x.trim())&&Number.isFinite(age)&&age>=16;
    }),
    appointeeId=chosenOccasion.kind==='civic_ceremony'?localGovernor(s,venue.id):null,
    appointmentAvailable=appointeeId&&appointeeId!==host.id&&presentAtGathering(s,s.world.characters[appointeeId],venue.id,contact.target),
    provincialVisitAvailable=localGovernor(s,venue.id)===host.id,
    localName=id=>s.world.dynasties?.catalog?.[id]?.name||CHARACTER_CATALOG[id]?.name,
    festival=chosenOccasion.kind==='court_festival'&&festivalInvitation(s,contact.target,venue.id,host.id,
      id=>presentAtGathering(s,s.world.characters[id],venue.id,contact.target),localName),
    officiant=festival&&localName(festival.festival.officiantId),
    dynastyOccasion=dynasticSocialOccasion(s,contact.target,venue.id,host.id,date,id=>presentAtGathering(s,s.world.characters[id],venue.id,contact.target),id=>s.world.dynasties?.catalog?.[id]?.name||CHARACTER_CATALOG[id]?.name),
    occasion=dynastyOccasion?{...dynastyOccasion,subject:dynastyOccasion.kind==='wedding'?['Invitation to a wedding','婚礼邀请']:[...dynastyOccasion.reason],activity:dynastyOccasion.kind==='wedding'?['Wedding greetings with the named couple','向具名新婚夫妇致贺']:['Memorial observance with the host family','与主人家族共同悼念']}:
      festival?{...festival,subject:festival.reason,activity:[`Public rites led by ${officiant[0]} and a community meal`,`由${officiant[1]}主祭，民众共享节宴`]}:
      provincialVisitAvailable?{kind:'provincial_visit',subject:['Invitation to visit a local administration','地方行政巡视邀请'],activity:['Inspection with the assigned theater administrator','与任职战区的地方行政官共同巡视']}:
      appointmentAvailable?{kind:'official_appointment',subject:['Invitation to meet a local administrator','会见地方行政官的邀请'],activity:['Introduction to the appointed administrator','引见获任命的地方行政官']}:
      chosenOccasion.available===false?occasions[0]:chosenOccasion.kind==='noble_gathering'&&familyAvailable?
      {kind:'family_introduction',subject:['Invitation to meet the host family','拜会主人家族的邀请'],activity:['Introductions to named close relatives','引见具名近亲']}:chosenOccasion,
    hostName=name(host.id),guestName=name(guest.id);
  // Seal the announced guest list in the invitation. Later foreign movements
  // must neither rewrite it nor expose anyone who was not named in the letter.
  const courtGuests=Object.values(s.world.characters).filter(p=>p.id!==host.id&&p.faction===contact.target&&p.alive&&!p.missing&&!p.travel&&p.location===venue.id&&
    !['seriously_ill','dying','deceased','incapacitated'].includes(p.health)&&!(s.armies||[]).some(a=>a.characterId===p.id&&a.move)).map(p=>{
      const entry=s.world.dynasties?.catalog?.[p.id]||CHARACTER_CATALOG[p.id],age=Number.isFinite(p.birthYear)?s.year-p.birthYear:ageRange(p.id,s.year)?.[0];
      return entry?.name?.length===2&&entry.name.every(x=>typeof x==='string'&&x.trim())&&Number.isFinite(age)&&age>=16?{id:p.id,name:[...entry.name]}:null;
    }).filter(Boolean).sort((a,b)=>(occasion.kind==='merchant_audience'?Number(merchantIds.includes(b.id))-Number(merchantIds.includes(a.id)):0)||
      (occasion.kind==='family_introduction'?Number(closeKin(s,host.id,b.id))-Number(closeKin(s,host.id,a.id)):0)||
      (occasion.kind==='official_appointment'?Number(b.id===appointeeId)-Number(a.id===appointeeId):0)||
      (occasion.festival?Number(b.id===occasion.festival.officiantId)-Number(a.id===occasion.festival.officiantId):0)||
      (occasion.kind==='wedding'?Number(occasion.coupleIds.includes(b.id))-Number(occasion.coupleIds.includes(a.id)):0)||a.id.localeCompare(b.id)).slice(0,3);
  const namedGuests=courtGuests.map(row=>row.name[0]).join(', '),namedGuestsZh=courtGuests.map(row=>row.name[1]).join('、');
  const result=sendLetter(s,{senderId:host.id,senderFaction:contact.target,recipient:s.player,category:'invitations',priority:'routine',source:host.location,destination:guest.location,
    subject:occasion.subject,body:[`${hostName[0]} invites ${guestName[0]} to ${venue.name[0]} on ${campaignDate(eventMonth,eventYear,'en')}. Guests: the host${namedGuests?`, ${namedGuests}`:''} and your ruler, or one named delegate. Activity: ${occasion.activity[0]}. You may arrange travel with your reply or separately.`,`${hostName[1]}邀请${guestName[1]}于${campaignDate(eventMonth,eventYear,'zh')}到${venue.name[1]}。宾客：主人${namedGuestsZh?`、${namedGuestsZh}`:''}与贵方统治者，或一名具名代表。活动：${occasion.activity[1]}。可在回信时安排出发，也可另行安排。`],
    options:['accept','representative','private_meeting','decline','ignore'],expires:arrival+3,context:{kind:'banquet',foreign:true,leader:guest.id,region:venue.id,date,gatheringKind:occasion.kind,appointeeId:occasion.kind==='official_appointment'?appointeeId:null,
      ...(occasion.festival?{festival:occasion.festival}:{}),
      coupleIds:occasion.coupleIds?[...occasion.coupleIds]:null,honoreeId:occasion.honoreeId||null,honoreeName:occasion.honoreeName?[...occasion.honoreeName]:null,activity:occasion.activity,courtGuests}});
  if(result.ok)mail.generated[key]=true;
}

function localCorrespondence(s) {
  const mail=initializeMail(s),leader=senderFor(s,s.player);
  if (!leader) return;
  const senderId=Object.keys(s.world.characters).find(id=>id.startsWith('fictional:')&&s.world.characters[id].alive&&s.world.characters[id].faction===s.player&&id!==leader&&CHARACTER_CATALOG[id]);
  if (!senderId) return;
  const sender=s.world.characters[senderId],recipient=s.world.characters[leader];
  if (s.month===4 && !mail.generated[`age:${s.year}:${s.player}`]) {
    mail.generated[`age:${s.year}:${s.player}`]=true;
    const known=ageRange(leader,s.year),address=known ? 'Your age is the subject of courtly curiosity.' : 'Your years are a subject of courtly curiosity.';
    sendLetter(s,{senderId,senderFaction:s.player,recipient:s.player,category:'personal',
      subject:['A personal question','一件私事'],body:[`Your Excellency, if it is not improper, may I ask your age? ${address}`,'阁下，若不冒犯，可否请教您的年岁？'],options:['truth','polite','humor','ask_why','ignore'],context:{kind:'personal_age',leader}});
  }
  if(s.month===7&&!mail.generated[`office_request:${s.year}:${senderId}`]&&sender.ambition>=55&&!officeOf(s,s.player,senderId)){
    const office=['finance','supply','administration'].find(id=>!s.world.offices?.[s.player]?.[id]&&officeCandidates(s,s.player,id).includes(senderId));
    if(office){
      const title={finance:['finance assignment','财务职务'],supply:['supply assignment','粮秣职务'],administration:['administrative assignment','行政职务']}[office];
      if(sendLetter(s,{senderId,senderFaction:s.player,recipient:s.player,category:'government',priority:'routine',
        subject:['A request for public service','请求任职'],body:['I would like to serve where the court has need.','愿在朝廷需要之处效劳。'],
        options:['appoint','decline','ask_qualifications','ignore'],context:{kind:'appointment_request',office,officeName:title}}).ok)
        mail.generated[`office_request:${s.year}:${senderId}`]=true;
    }
  }
  if (s.month===8 && sender.location && recipient.location && sender.location===recipient.location && !mail.generated[`banquet:${s.year}:${s.player}`]) {
    const invitation=banquetInvitation(s,senderId,leader);
    if(invitation){
      const sent=sendLetter(s,{senderId,senderFaction:s.player,recipient:s.player,category:'invitations',priority:'routine',
        subject:['An invitation to gather','相聚宴请'],
        body:invitation.body,
        options:['accept','decline','representative','ask_guests','private_meeting','send_gift','ignore'],
        context:{kind:'banquet',leader,region:invitation.region,venueId:invitation.venue.id,eventDate:invitation.date,
          day:invitation.day,time:invitation.time,guestIds:invitation.guestIds,activity:invitation.activity,
          food:invitation.food,purpose:invitation.purpose,invitation},
        expires:invitation.date-1,eventId:`invitation:pending:${s.year}:${s.player}`});
      if(sent.ok){sent.letter.eventId=`invitation:${sent.letter.id}`;
        mail.events.push({id:sent.letter.eventId,letterId:sent.letter.id,threadId:sent.letter.threadId,
          hostId:senderId,guestId:leader,participantId:leader,venueId:invitation.venue.id,venue:invitation.region,
          guestIds:invitation.guestIds,guestRsvps:Object.fromEntries(invitation.guestIds.map(id=>[id,'invited'])),date:invitation.date,day:invitation.day,time:invitation.time,purpose:invitation.purpose,status:'invited'});
        mail.generated[`banquet:${s.year}:${s.player}`]=true}
    }
  }
  if(s.month===10&&!mail.generated[`flavor:${s.year}:${s.player}`]){
    const seed=sender.personalitySeed||0,war=(s.wars||[]).some(w=>w.includes(s.player));
    const subjects=[
      [['A courtly greeting','宫廷问候'],['Your Excellency, I send greetings and hope this season finds the court at peace.','阁下，谨致问候，愿本季宫廷安宁。'],['respond_warmly','respond_formally','ignore']],
      [['A few verses','诗笺数行'],['A quiet morning brought a few verses to mind; I offer them for your amusement.','清晨偶得诗句数行，谨呈阁下闲览。'],['respond_warmly','respond_formally','ignore']],
      [['A matter of counsel','请教一事'],['May I ask how you judge the temper of our court this season?','敢问阁下如何看待本季朝中人心？'],['respond_warmly','respond_formally','ignore']],
      [['A request for audience','请求觐见'],['If the court allows, I would ask for a brief audience while we are in the same city.','若朝廷允许，愿趁同城之便求见片刻。'],['grant_audience','respond_formally','ignore']],
      [['A modest favor','一项小小请求'],['I ask for a modest grant from the court; I know its coffers have other demands.','谨请求朝廷小额资助，亦知国库另有重任。'],['grant_favor','respond_formally','ignore']],
      [['A family matter','家事问安'],['My household sends its respects and hopes your family is well.','家中谨致敬意，愿阁下家人平安。'],['respond_warmly','respond_formally','ignore']]
    ];
    if(war)subjects.push([['News from the court','宫廷近讯'],['Your Excellency, the court awaits news of our forces and hopes for steadiness in your counsel.','阁下，宫中盼望前线音讯，也盼您持重筹谋。'],['respond_warmly','respond_formally','ignore']]);
    if(recipient.health!=='healthy')subjects.push([['Concern for your health','问候身体'],['The court has heard that you are unwell and hopes for your recovery.','宫中闻阁下身体欠安，谨祝早日康复。'],['respond_warmly','respond_formally','ignore']]);
    const [subject,body,options]=subjects[Math.abs(seed+s.year)%subjects.length];
    if(sendLetter(s,{senderId,senderFaction:s.player,recipient:s.player,category:'personal',subject,body,
      options,context:{kind:'personal_flavor',leader}}).ok)mail.generated[`flavor:${s.year}:${s.player}`]=true;
  }
}

function foreignCourtNotes(s){
  const mail=initializeMail(s);
  if(s.month!==6)return;
  const candidates=Object.keys(s.factions).filter(id=>id!==s.player&&id!=='rebels'&&s.regions.some(r=>r.owner===id)&&!atWar(s,id,s.player));
  let routine=0;
  for(const faction of candidates){
    const relation=knownRelation(s,faction,s.player);
    const key=`court:${s.year}:${faction}`;
    if(mail.generated[key])continue;
    const senderId=senderFor(s,faction);
    const base={senderId,senderInstitution:senderId?null:faction,senderFaction:faction,recipient:s.player,category:'diplomatic'};
    const war=(s.wars||[]).find(w=>w.includes(faction)&&!w.includes(s.player));
    const allied=knownAlliance(s,faction,s.player);
    let offer=null;
    if(s.world.disputes?.[faction]?.war&&relation>=0)offer={priority:'important',subject:['Request for mediation','请求调停'],
      body:[`${factionName(faction)[0]} asks your court to consider mediation in its dynastic conflict.`,` ${factionName(faction)[1]}请求本朝考虑调停其王朝争端。`],
      options:['mediate','decline','ignore'],context:{kind:'mediation'}};
    else if(war&&relation>=20)offer={priority:'important',subject:['Request for support','请求援助'],
      body:[`${factionName(faction)[0]} requests five treasury units in its ongoing war.`,` ${factionName(faction)[1]}请求在当前战争中获得五单位国库援助。`],
      options:['send_aid','decline','ignore'],context:{kind:'aid_request',enemy:war.find(id=>id!==faction)}};
    else if(relation<=-45)offer={priority:'important',subject:['Demand for satisfaction','要求交涉'],
      body:[`${factionName(faction)[0]} demands a settlement of six treasury units to ease the present dispute.`,` ${factionName(faction)[1]}要求以六单位国库达成和解，缓解当前争端。`],
      options:['concede','reject','ignore'],context:{kind:'ultimatum'}};
    else if(relation<=-25)offer={priority:'important',subject:['A diplomatic complaint','外交申诉'],
      body:[`${factionName(faction)[0]}'s court objects to the current strain in relations and asks for an answer.`,` ${factionName(faction)[1]}宫廷对当前紧张关系表示不满，请求答复。`],
      options:['apologize','defend','ignore'],context:{kind:'complaint',relationAtSending:relation}};
    else if(relation>=40&&!allied){if(treatyLetter(s,faction,s.player,'full_alliance').ok)mail.generated[key]=true;continue}
    else if(routine<2){
      const known=mail.messages.some(m=>m.senderFaction===faction&&m.recipient===s.player);
      offer={priority:'routine',subject:known?['Greetings from the court','宫廷问候']:['Formal introduction','正式致意'],
        body:known?[`${factionName(faction)[0]} sends a courteous greeting to your court.`,` ${factionName(faction)[1]}谨向本朝致以问候。`]:[`${factionName(faction)[0]} introduces its court and opens correspondence.`,` ${factionName(faction)[1]}正式致函，愿开启往来。`],
        options:['welcome','formal_reply','ignore'],context:{kind:'greeting'}};
      routine++;
    }
    if(offer&&sendLetter(s,{...base,...offer,expires:monthIndex(s.year,s.month)+18}).ok)mail.generated[key]=true;
  }
}

export function treatyLetter(s,senderFaction,recipient,treatyType='non_aggression',options={}){
  if((s.mail?.accessRestrictions?.[senderFaction]??-Infinity)>monthIndex(s.year,s.month))return {ok:false,reason:'unavailable'};
  return sendAgreementProposal(s,senderFaction,recipient,treatyType,options);
}

export function warLetters(s, before) {
  const mail = initializeMail(s), prior = new Set(before.map(w => pair(w[0], w[1])));
  for (const war of s.wars) {
    const key = pair(war[0], war[1]);
    if (prior.has(key)) continue;
    const eventId = `war:${key}:${s.year}:${s.month}`;
    if (mail.generated[eventId]) continue;
    mail.generated[eventId] = true;
    applyWarPersonnel(s,war,eventId);
    for (const [senderFaction, recipient] of [[war[0], war[1]], [war[1], war[0]]]) {
      if (senderFaction !== war[0]) continue;
      const senderId = senderFor(s, senderFaction);
      sendLetter(s, {
        senderId, senderInstitution:senderId ? null : senderFaction, senderFaction, recipient,
        category:'diplomatic', priority:'critical', eventId,
        subject:['Declaration of war','宣战文书'],
        body:[`${factionName(senderFaction)[0]} has declared war. Hostilities are already in effect; this dispatch confirms the decision.`,`${factionName(senderFaction)[1]}已宣战。敌对状态现已生效；此书正式告知该决定。`],
        options:['negotiate','condemn','seek_allies','war_council','ignore'], context:{kind:'war',other:senderFaction}
      });
    }
  }
}

// Chronicle entries contain only events the player is entitled to know.
// A letter records that observation once, with the original event as its source.
export function chronicleLetters(s, entries) {
  const mail=initializeMail(s);
  mail.activeSieges||={};
  const underway=new Set((s.armies||[]).filter(a=>a.owner===s.player&&a.siege).map(a=>`${a.id}:${a.siege.region}`));
  for(const key of Object.keys(mail.activeSieges))if(!underway.has(key))delete mail.activeSieges[key];
  for(const e of entries||[]){
    if(e.kind==='economy'||e.kind==='movement'||e.kind==='diplomacy'&&e.change==='war')continue;
    const visibleText=`${e.en||''} ${e.zh||''}`;
    const institutionalEvent=e.kind==='dispatch'&&/election|elected|选举|当选|corruption|贪腐|腐败/i.test(visibleText);
    const recognitionEvent=e.kind==='dispatch'&&/recognition|recognized|承认/i.test(visibleText);
    if(e.priority==='routine'&&e.kind!=='intelligence'&&!institutionalEvent&&!recognitionEvent)continue;
    if(e.kind==='siege'){
      const key=`${e.armyId}:${e.region}`;
      if(mail.activeSieges[key])continue;
      mail.activeSieges[key]=true;
    }
    const eventId=`chronicle:${e.id}`;
    if(mail.generated[eventId])continue;
    const category=['territory','battle','army','siege'].includes(e.kind)?'military'
      :e.kind==='character'?'personal':e.kind==='intelligence'?'government'
      :e.kind==='government'||e.topic==='economy'||institutionalEvent?'government':e.topic==='battle'||e.topic==='siege'?'military':'diplomatic';
    const commander=e.ownArmyId&&s.armies.find(a=>a.id===e.ownArmyId)?.commanderId;
    const senderId=(commander&&s.world.characters[commander]?.alive?commander:null)||
      (e.characterId&&s.world.characters[e.characterId]?.alive?e.characterId:null);
    const subject=institutionalEvent?(/election|elected|选举|当选/i.test(visibleText)?['Election result','选举结果']:['Corruption report','腐败报告']):recognitionEvent?['Recognition notice','承认通报']:({territory:['Provincial dispatch','行省急报'],battle:['Battle report','战斗报告'],army:['Army report','军情报告'],siege:['Siege report','围城报告'],government:['Government notice','政务通报'],character:['Court notice','宫廷通报'],intelligence:['Intelligence report','情报报告']}[e.kind]||['Campaign dispatch','战役通报']);
    const options=category==='military'?(e.region?['view_location','war_council','request_reinforcements','contact_governor','acknowledge']:['war_council','acknowledge'])
      :category==='government'?['review_budget','acknowledge']:['acknowledge'];
    const result=sendLetter(s,{senderId,senderInstitution:senderId?null:s.player,senderFaction:s.player,recipient:s.player,
      category,priority:e.priority==='critical'?'critical':e.priority==='major'?'important':'routine',eventId,
      subject,body:[formatChronicleEntry(e,'en'),formatChronicleEntry(e,'zh')],
      source:e.region||home(s,s.player),destination:home(s,s.player),
      options,context:{kind:'chronicle',region:e.region||null,entryId:e.id},
      confidence:e.kind==='intelligence'?'unverified':null,
      politicalState:{kind:e.kind,topic:e.topic||null}});
    if(result.ok)mail.generated[eventId]=true;
  }
}

export function advanceMail(s, actions = {}) {
  const mail = initializeMail(s), now = monthIndex(s.year, s.month);
  syncTerritorialClaimLetters(s);
  const last=mail.generated.lastReliefMonth??-Infinity;
  if(now-last>=8&&!mail.messages.some(m=>m.context?.kind==='provincial_relief'&&m.delivery!=='lost'&&!m.responses.length)){
    const place=s.regions.filter(r=>r.owner===s.player&&r.loyalty<55).sort((a,b)=>a.loyalty-b.loyalty)[0];
    const officer=place&&Object.values(s.world.characters).find(p=>p.alive&&p.faction===s.player&&p.location===place.id&&p.id!==senderFor(s,s.player));
    if(place&&officer){const result=sendLetter(s,{senderId:officer.id,senderFaction:s.player,recipient:s.player,category:'government',priority:place.loyalty<35?'important':'routine',source:place.id,subject:[`Relief request from ${place.name[0]}`,`${place.name[1]}赈济请求`],body:[`Local loyalty is ${place.loyalty}. I ask for provincial relief: full aid costs 12 treasury, limited aid costs 5; alternatively request a report or decline.`,`当地忠诚度为 ${place.loyalty}。请考虑赈济：全额花费12国库，有限援助花费5；亦可索取报告或拒绝。`],options:['full_relief','limited_relief','request_report','decline'],context:{kind:'provincial_relief',region:place.id}});if(result.ok)mail.generated.lastReliefMonth=now}
  }
  for (const event of mail.events) {
    if(event.gatheringKind==='council_visit'){
      if(event.status==='scheduled'&&event.date<=now){
        const letter=mail.messages.find(m=>m.id===event.letterId);
        resolveCouncilVisit(s,event,letter,presentAtGathering(s,s.world.characters[event.participantId],event.venue),sendLetter);
      }else if(event.status==='held'&&!event.councilChoice&&event.date<now)closeCouncilVisit(s,event,'no_reply',sendLetter);
      continue;
    }
    if(event.status==='invited'&&event.date<=now){event.status='expired';continue}
    if(event.status==='awaiting_choice'&&now>event.date+2){event.status='completed';event.choice='no_reply';event.outcome={trust:0};continue}
    if (event.status !== 'scheduled' || event.date > now) continue;
    if(event.type==='treaty_notice'){const result=sendLetter(s,event.spec);event.status=result.ok?'completed':'failed';if(result.ok)event.mailId=result.letter.id;continue}
    if (event.type === 'audit') {
      event.status='completed';
      const f=s.factions[s.player];
      sendLetter(s,{senderInstitution:s.player,senderFaction:s.player,recipient:s.player,category:'government',priority:'important',
        subject:['Requested treasury audit','受命国库审计'],
        body:[`At completion of the audit: treasury ${f.treasury}, food ${f.food}, manpower ${f.manpower}.`,`审计完成时：国库 ${f.treasury}，粮食 ${f.food}，兵源 ${f.manpower}。`],
        options:['review_budget','acknowledge'],threadId:mail.messages.find(m=>m.id===event.letterId)?.threadId,context:{kind:'treasury'}});
      continue;
    }
    if(event.type==='governor'||event.type==='consult'){
      event.status='completed';
      const place=s.regions.find(r=>r.id===event.region),f=s.factions[s.player];
      sendLetter(s,{senderInstitution:s.player,senderFaction:s.player,recipient:s.player,category:event.type==='consult'?'government':'military',priority:'routine',
        subject:event.type==='consult'?['Financial consultation','财政磋商']:['Governor response','总督回函'],
        body:event.type==='consult'?[`The current treasury holds ${f.treasury}; the next budget remains subject to changing events.`,`当前国库存有 ${f.treasury}；下期预算仍受局势变化影响。`]:[
          `${place?.name?.[0]||event.region}: ${place?.owner===s.player?`loyalty ${place.loyalty}, fortification ${place.fort}`:'the province is no longer under our authority'}.`,
          `${place?.name?.[1]||event.region}：${place?.owner===s.player?`忠诚度 ${place.loyalty}，防御等级 ${place.fort}`:'此地已不受本方管辖'}。`],
        threadId:mail.messages.find(m=>m.id===event.letterId)?.threadId,options:['acknowledge'],context:{kind:'report'}});
      continue;
    }
    const host=s.world.characters[event.hostId],participant=s.world.characters[event.participantId||event.guestId],hostFaction=event.hostFaction||s.player,foreign=hostFaction!==s.player;
    const original=mail.messages.find(m=>m.id===event.letterId);
    const hostPresent=presentAtGathering(s,host,event.venue,hostFaction),guestPresent=presentAtGathering(s,participant,event.venue);
    event.status=hostPresent&&guestPresent&&host.id!==participant.id&&(!foreign||!atWar(s,s.player,hostFaction))?'held':'missed';
    // The host can remember an unmet promise only after the acceptance reached
    // that court. A lost reply, absent host, or intervening war is not a snub.
    const healthyAbsent=foreign&&!event.journeyInterrupted&&event.status==='missed'&&hostPresent&&!guestPresent&&participant?.alive&&!participant.missing&&
      participant.faction===s.player&&!participant.travel&&participant.location!==event.venue&&
      !['seriously_ill','dying','deceased','incapacitated'].includes(participant.health)&&
      !officeOf(s,s.player,participant.id)&&
      !(s.armies||[]).some(army=>army.characterId===participant.id&&army.move);
    const returnRoute=healthyAbsent?personTravelRoute(s,participant,s.player,event.venue,'diplomatic'):null;
    const openRoute=returnRoute?.legs.every(leg=>{
      const owner=s.regions.find(region=>region.id===leg.to)?.owner;
      return nonMilitaryAccessStatus(s,s.player,leg.to,owner,'diplomatic').allowed;
    });
    if(healthyAbsent&&returnRoute&&openRoute&&!atWar(s,s.player,hostFaction)&&
      ['accept','representative','private_meeting'].includes(original?.responses?.[0]?.choice)&&
      mail.messages.some(reply=>reply.context?.replyTo===event.letterId&&reply.senderFaction===s.player&&reply.recipient===hostFaction&&reply.delivery==='received')){
      event.noShow='guest';
      rememberPersonalEvent(s,host.id,s.player,'unmet_gathering_commitment',-2);
      recordBrokenVisit(s,host.id,participant.id);
      const contact=s.world.cursus?.contacts?.findLast(c=>c.actor===s.player&&c.target===hostFaction&&c.id===host.id&&c.status==='open');
      if(contact){contact.relationship||={trust:contact.trust||0};contact.relationship.grievances=Math.min(100,(contact.relationship.grievances||0)+8)}
    }
    if(!foreign&&event.venueId&&event.id?.startsWith('invitation:')&&event.status==='held'){
      const eligible=event.privateMeeting?[]:(event.guestIds||[]).filter(id=>id!==event.participantId&&id!==event.hostId&&presentAtGathering(s,s.world.characters[id],event.venue));
      event.guestRsvps||={};for(const id of event.guestIds||[])event.guestRsvps[id]=eligible.includes(id)?'attended':'absent';
      event.attendees=[event.hostId,event.participantId,...eligible];
      event.status='awaiting_choice';
      const venue=mail.venues?.[event.venueId],place=venue?.name||s.regions.find(r=>r.id===event.venue)?.name||[event.venue,event.venue];
      const others=eligible.map(id=>name(id));
      const original=mail.messages.find(m=>m.id===event.letterId);
      // A private gift still counts with the recipient. Only a banquet with
      // another witness can make the donor publicly known for generosity.
      if(!event.privateMeeting&&!event.representative&&eligible.length&&participant.id===event.guestId&&
        original?.delivery==='received'&&original.senderFaction===s.player&&original.recipient===s.player&&
        original.responses.some(r=>r.choice==='send_gift'&&monthIndex(r.year,r.month)<event.date)){
        recordLegendEvidence(s,participant.id,'generosity',{reference:'banquet:'+event.id+':gift',audiences:[s.player],
         detail:[`Presented a gift from the treasury at ${place[0]}.`,`在${place[1]}以国库资金赠礼。`]});
      }
      const scene=sendLetter(s,{senderId:event.hostId,senderFaction:host.faction,recipient:s.player,category:'invitations',priority:'important',
        subject:['The gathering begins','宴会开始'],
        body:[`At ${place[0]}, ${name(event.hostId)[0]} receives ${name(event.participantId)[0]} at dusk. ${others.length?`Also present: ${others.map(x=>x[0]).join(', ')}.`:'The other invitees have not arrived.'} Bread and conversation are offered; the host is ready to speak. What will you do?`,
          `黄昏，${name(event.hostId)[1]}在${place[1]}迎接${name(event.participantId)[1]}。${others.length?`在场宾客：${others.map(x=>x[1]).join('、')}。`:'其他受邀者尚未到场。'}席间备有饮食，主人愿意交谈。您将如何行动？`],
        threadId:original?.threadId,options:['speak_host',...(others.length?['meet_guest']:[]),'discuss_issue','join_activity','leave_early'],
        context:{kind:'banquet_scene',eventId:event.id,region:event.venue,venueId:event.venueId},source:event.venue,destination:event.venue,expires:now+2});
      if(scene.ok){scene.letter.arrival=now;scene.letter.delivery='received'}
      continue;
    }
    if(event.status==='held'){
      const key=pair(event.hostId,participant.id),bond=s.world.personalRelations[key]||{trust:0,meetings:0};
      bond.trust=Math.min(100,(bond.trust||0)+(event.representative?1:event.privateMeeting?3:2));bond.meetings=(bond.meetings||0)+1;bond.lastYear=s.year;bond.lastMonth=s.month;s.world.personalRelations[key]=bond;
      reconcileVisit(s,event.hostId,participant.id);
      event.attendedCourtGuests=event.privateMeeting?[]:(event.courtGuests||[]).filter(row=>row?.id!==host.id&&row.id!==participant.id&&presentAtGathering(s,s.world.characters[row.id],event.venue,hostFaction)).map(row=>row.id);
      const publicKind=foreign&&!event.privateMeeting
        ? event.gatheringKind||(original?.context?.activity?.[0]?.startsWith('Scholarly')?'scholarly_exchange':null)
        : null;
      if(publicKind==='military_ceremony')event.militaryCeremonyHeld=militaryCeremonyAvailable(s,hostFaction,event.venue);
      if(publicKind==='religious_festival'){
        const announced=original?.context?.festival;
        event.festivalHeld=!!announced&&announced.institutionId===event.festival?.institutionId&&announced.officiantId===event.festival?.officiantId&&
          original.context.courtGuests?.some(row=>row.id===announced.officiantId)&&holdFestival(s,event,hostFaction,s.player);
        if(event.festivalHeld)bond.respect=Math.min(100,(bond.respect||0)+1);
      }
      if(publicKind==='merchant_audience')event.tradeDiscussionHeld=event.attendedCourtGuests.some(id=>
        (s.markets?.merchants?.[hostFaction]||[]).includes(id)&&s.world.characters[id]?.profession==='merchant');
      event.introducedFamilyGuests=foreign&&event.gatheringKind==='family_introduction'&&!event.privateMeeting?
        event.attendedCourtGuests.filter(id=>closeKin(s,host.id,id)):[];
      event.introducedOfficialId=foreign&&event.gatheringKind==='official_appointment'&&!event.privateMeeting&&
        event.attendedCourtGuests.includes(event.appointeeId)&&localGovernor(s,event.venue)===event.appointeeId?event.appointeeId:null;
      const weddingHeld=foreign&&event.gatheringKind==='wedding'&&!event.privateMeeting&&
        (event.coupleIds||[]).every(id=>id===host.id||event.attendedCourtGuests.includes(id))&&
        weddingStillValid(s,event.coupleIds,hostFaction,id=>presentAtGathering(s,s.world.characters[id],event.venue,hostFaction));
      const funeralHeld=foreign&&event.gatheringKind==='funeral'&&!event.privateMeeting&&
        funeralStillValid(s,event.honoreeId,host.id,event.venue,hostFaction);
      event.completedFamilyOccasion=weddingHeld?'wedding':funeralHeld?'funeral':null;
      event.completedProvincialVisit=!!(foreign&&event.gatheringKind==='provincial_visit'&&!event.privateMeeting&&localGovernor(s,event.venue)===host.id);
      if(foreign){
        const ownName=s.world.dynasties?.catalog?.[participant.id]?.name||CHARACTER_CATALOG[participant.id]?.name;
        // A held gathering is a dated personal contact, without a second
        // audience request, courier, or claim about later foreign conditions.
        const recordContact=(id,reportedName)=>{
          if(!Array.isArray(reportedName)||reportedName.length!==2||s.meetings.some(m=>m.sourceEvent===event.id&&m.target===id))return;
          s.meetings.push({actor:s.player,person:participant.id,target:id,targetFaction:hostFaction,source:'gathering',sourceEvent:event.id,
            reportedName:[...reportedName],observedName:[...reportedName],...(Array.isArray(ownName)&&ownName.length===2?{observedPersonName:[...ownName]}:{}),
            location:event.venue,status:'met',year:s.year,month:s.month,resolvedYear:s.year,resolvedMonth:s.month,contactCredit:1});
          // A real encounter becomes a personal lead for later, paid introductions.
          const networks=initializeCursus(s).networks;
          networks[participant.id]||=[];
          if(!networks[participant.id].includes(id))networks[participant.id].push(id);
        };
        recordContact(host.id,original?.senderName||name(host.id));
        if(!event.privateMeeting)for(const id of event.attendedCourtGuests)recordContact(id,event.courtGuests.find(row=>row.id===id)?.name);
      }
      if(!event.privateMeeting)for(const id of event.attendedCourtGuests){
        const otherKey=pair(id,participant.id),otherBond=s.world.personalRelations[otherKey]||{trust:0,meetings:0};
        otherBond.trust=Math.min(100,(otherBond.trust||0)+1);otherBond.meetings=(otherBond.meetings||0)+1;otherBond.lastYear=s.year;otherBond.lastMonth=s.month;s.world.personalRelations[otherKey]=otherBond;
        rememberPersonalEvent(s,id,s.player,'shared_gathering',1);
        rememberPersonalEvent(s,participant.id,hostFaction,'shared_gathering',1);
      }
      if(event.introducedOfficialId){
        const officeBond=s.world.personalRelations[pair(event.introducedOfficialId,participant.id)];
        officeBond.professional=Math.min(100,(officeBond.professional||0)+2);
      }
      if(event.completedFamilyOccasion==='wedding')for(const id of event.coupleIds){
        const weddingBond=s.world.personalRelations[pair(id,participant.id)];
        weddingBond.respect=Math.min(100,(weddingBond.respect||0)+1);
      }
      if(event.completedFamilyOccasion==='funeral')bond.respect=Math.min(100,(bond.respect||0)+1);
      if(event.completedProvincialVisit)bond.professional=Math.min(100,(bond.professional||0)+2);
      if(foreign){
        const relation=pair(s.player,hostFaction);s.relations[relation]=Math.min(100,(s.relations[relation]||0)+2);
        rememberPersonalEvent(s,host.id,s.player,'shared_gathering',2);
        rememberPersonalEvent(s,participant.id,hostFaction,'shared_gathering',2);
        // An accepted promise is witnessed only if its answer reached the host
        // and the named guest actually appeared. Reputation stays audience-bound.
        if(['accept','representative','private_meeting'].includes(original?.responses?.[0]?.choice)&&
          mail.messages.some(reply=>reply.context?.replyTo===event.letterId&&reply.senderFaction===s.player&&reply.recipient===hostFaction&&reply.delivery==='received')){
          const venue=s.regions.find(r=>r.id===event.venue)?.name||[event.venue,event.venue];
          recordLegendEvidence(s,participant.id,'kept_commitment',{reference:`gathering:${event.id}:promise`,audiences:[hostFaction,s.player],detail:[`Kept a promised visit at ${venue[0]}.`,`在${venue[1]}履行赴约承诺。`]});
        }
        if(publicKind==='scholarly_exchange'){
          const venue=s.regions.find(r=>r.id===event.venue)?.name||[event.venue,event.venue];
          recordLegendEvidence(s,host.id,'scholarship',{reference:`gathering:${event.id}:host`,audiences:[hostFaction,s.player],detail:[`Hosted a scholarly exchange at ${venue[0]}.`,`在${venue[1]}主持学术交流。`]});
          recordLegendEvidence(s,participant.id,'scholarship',{reference:`gathering:${event.id}:guest`,audiences:[hostFaction,s.player],detail:[`Attended a scholarly exchange at ${venue[0]}.`,`在${venue[1]}出席学术交流。`]});
        }
        const contact=(s.world.cursus?.contacts||[]).findLast(c=>c.actor===s.player&&c.target===hostFaction&&c.id===host.id&&c.status==='open');
        if(contact){
          const previousTrust=contact.trust||0,reported=contact.relationship;
          contact.trust=Math.min(80,previousTrust+2);
          if(reported){
            const gain=(value,fallback,amount)=>Math.min(100,Math.max(0,(Number.isFinite(value)?value:fallback)+amount));
            reported.trust=contact.trust;
            reported.diplomaticSympathy=gain(reported.diplomaticSympathy,0,event.privateMeeting?4:6);
            reported.grievances=Math.max(0,(reported.grievances||0)-1);
            reported.familiarity=gain(reported.familiarity,previousTrust+10,3);
            reported.respect=gain(reported.respect,40,1);
            if(event.privateMeeting)reported.alignment=gain(reported.alignment,30,2);
            const kind=publicKind;
            if(kind==='scholarly_exchange')reported.professional=gain(reported.professional,20,2);
            if(kind==='merchant_audience'&&event.tradeDiscussionHeld)reported.professional=gain(reported.professional,20,4);
            if(kind==='official_appointment'&&event.introducedOfficialId)reported.professional=gain(reported.professional,20,2);
            if(kind==='provincial_visit'&&event.completedProvincialVisit)reported.professional=gain(reported.professional,20,2);
            if(kind==='wedding'&&event.completedFamilyOccasion==='wedding')reported.familiarity=gain(reported.familiarity,previousTrust+10,2);
            if(kind==='funeral'&&event.completedFamilyOccasion==='funeral')reported.respect=gain(reported.respect,40,1);
            if(kind==='noble_gathering'||kind==='court_festival')reported.familiarity=gain(reported.familiarity,previousTrust+13,2);
            if(kind==='court_hunt')reported.respect=gain(reported.respect,41,3);
            if(kind==='religious_festival'&&event.festivalHeld)reported.respect=gain(reported.respect,41,1);
            if(kind==='military_ceremony'&&event.militaryCeremonyHeld){reported.respect=gain(reported.respect,41,2);reported.professional=gain(reported.professional,20,2)}
            if(kind==='family_introduction'&&event.introducedFamilyGuests.length){reported.familiarity=gain(reported.familiarity,previousTrust+13,3);reported.obligation=gain(reported.obligation,0,2);reported.familyObligation=gain(reported.familyObligation,0,2)}
          }
        }
      }
    }
    const resultSender=!foreign&&presentAtGathering(s,host,event.venue)?event.hostId:null;
    const delegate=event.representative&&Array.isArray(event.representativeName)?event.representativeName:null;
    const metNames=(event.attendedCourtGuests||[]).map(id=>(event.courtGuests||[]).find(row=>row.id===id)?.name).filter(Boolean);
    const metText=event.status==='held'&&metNames.length&&!event.privateMeeting?[
      ` Other announced guests met: ${metNames.map(row=>row[0]).join(', ')}.`,
      `另与已公布宾客${metNames.map(row=>row[1]).join('、')}会面。`]:['',''];
    const activityResult=gatheringActivityResult(event);
    if(activityResult){metText[0]+=' '+activityResult[0];metText[1]+=activityResult[1]}
    if(original)sendLetter(s,{senderId:resultSender,senderInstitution:resultSender?null:s.player,senderFaction:s.player,recipient:s.player,category:'invitations',priority:'routine',
      subject:event.status==='held'?['The gathering was held','宴会已举行']:['The gathering was missed','宴会未能举行'],
      body:event.status==='held'?(delegate?[`${delegate[0]} attended as your representative and met the host.${metText[0]}${event.introducedFamilyGuests?.length?' A host relative was introduced.':''}${foreign?' Diplomatic relations improved by 2.':''}`,`${delegate[1]}作为代表出席并与主人会面。${metText[1]}${event.introducedFamilyGuests?.length?' 主人亲属获正式引见。':''}${foreign?'两国关系提高2。':''}`]:[`The invited guest and host met as arranged.${metText[0]}${event.introducedFamilyGuests?.length?' A host relative was introduced.':''}${foreign?' Diplomatic relations improved by 2.':''}`,`受邀者与主人如约会面。${metText[1]}${event.introducedFamilyGuests?.length?' 主人亲属获正式引见。':''}${foreign?'两国关系提高2。':''}`]):(delegate?[`${delegate[0]} and the host could not meet at the appointed place.`,`${delegate[1]}与主人未能在约定地点会面。`]:['The invited guest and host could not meet at the appointed place.','受邀者与主人未能在约定地点会面。']),
      threadId:original.threadId,options:['acknowledge'],context:{kind:'invitation_result'}});
  }
  for (const m of [...mail.messages]) for (const response of m.responses) {
    if (response.resolved || response.arrival === null || response.arrival > now) continue;
    response.resolved = true;
    const reply=response.replyMailId?mail.messages.find(x=>x.id===response.replyMailId):null;
    if(courierLost(s,reply||m,reply?'outbound':'return')){response.outcome='lost';continue}
    if(m.context?.kind==='complaint'||m.context?.kind==='greeting'){
      const key=pair(m.senderFaction,m.recipient);
      const delta=m.context.kind==='complaint'?({apologize:4,defend:-2}[response.choice]||0):(response.choice==='welcome'?2:0);
      s.relations[key]=Math.max(-100,Math.min(100,(s.relations[key]||0)+delta));
      if(m.context.kind==='complaint')rememberPoliticalEvent(s,m.senderFaction,m.recipient,'complaint_answer',delta);
      response.outcome='delivered';
      continue;
    }
    if(m.context?.kind==='full_alliance'){
      const result=response.choice==='accept'?adoptReturnedAgreement(s,m,response,{checkAlliance:actions.checkAlliance}):null;
      response.outcome=result?.ok?'accept':response.choice==='accept'?'failed':response.choice;
      if(response.choice==='reject')rememberPoliticalEvent(s,m.senderFaction,m.recipient,'alliance_refused',-2);
      if(m.recipient===s.player&&!result?.ok)replyNotice(s,m,['Alliance negotiations ended.','结盟商议已结束。'],['No alliance was ratified at our court.','本方未能签署同盟。']);
      continue;
    }
    if(m.context?.kind==='aid_request'||m.context?.kind==='ultimatum'){
      const accepted=response.choice===(m.context.kind==='aid_request'?'send_aid':'concede'),amount=m.context.kind==='aid_request'?5:6;
      if(accepted&&s.factions[m.senderFaction])s.factions[m.senderFaction].treasury+=amount;
      const key=pair(m.senderFaction,m.recipient);
      s.relations[key]=Math.max(-100,Math.min(100,(s.relations[key]||0)+(accepted?(m.context.kind==='aid_request'?4:8):-1)));
      rememberPoliticalEvent(s,m.senderFaction,m.recipient,accepted?'aid_or_settlement':'request_refused',accepted?3:-1);
      response.outcome=accepted?'accepted':'refused';
      if(m.recipient===s.player)replyNotice(s,m,accepted?['Your answer was received.','贵方答复已送达。']:['The request was declined.','所请遭到拒绝。'],accepted?['The court acknowledges the delivered settlement.','本朝确认所议物资已送达。']:['The court has recorded your refusal.','本朝已记下贵方拒绝。']);
      continue;
    }
    if(m.context?.kind!=='treaty')continue;
    let result = response.choice;
    if (result === 'accept') {
      const accepted = adoptReturnedAgreement(s,m,response,{checkAlliance:actions.checkAlliance}).ok;
      result = accepted ? 'accept' : 'failed';
    }
    if (result === 'negotiate' && !atWar(s,m.senderFaction,m.recipient)) {
      const key=pair(m.senderFaction,m.recipient);s.relations[key]=Math.min(100,(s.relations[key]||0)+2);
    }
    if (result === 'reject') {
      const key=pair(m.senderFaction,m.recipient);s.relations[key]=Math.max(-100,(s.relations[key]||0)-2);
      rememberPoliticalEvent(s,m.senderFaction,m.recipient,'proposal_refused',-2);
    }
    response.outcome = result;
    const words = result === 'accept' ? [['The treaty has been sealed.','条约已经缔结。'],['Your acceptance is recorded at our court.','贵方的接受已载入本朝记录。']]
      : result === 'reject' ? [['The proposal is withdrawn.','提议已经撤回。'],['Your refusal has reached our court.','贵方的拒绝已送达本朝。']]
      : result === 'failed' ? [['The accord could not be concluded.','协定未能缔结。'],['Circumstances have changed before your answer arrived.','贵方答复送达前局势已经变化。']]
      : [['Further terms are under consideration.','正在考虑进一步条款。'],['We shall consider your proposed changes.','我们将考虑贵方的修改意见。']];
    if (m.recipient === s.player&&result!=='accept') replyNotice(s,m,words[0],words[1]);
  }
  for (const m of mail.messages) {
    if (m.delivery !== 'traveling' || m.arrival > now || ['strategic_reply','peace_reply'].includes(m.context?.kind)) continue;
    if(m.context?.kind==='allied_support'&&!s.factions[m.recipient]){m.delivery='expired';continue}
    if(courierLost(s,m)){m.delivery='lost';continue}
    m.delivery = 'received';
    if(m.context?.kind==='reply'&&m.recipient!==s.player&&m.senderFaction===s.player){
      const invitation=mail.messages.find(original=>original.id===m.context.replyTo&&original.context?.kind==='banquet'&&original.context.foreign===true&&original.senderFaction===m.recipient&&original.recipient===s.player);
      const decision=invitation?.responses?.[0]?.choice,host=s.world.characters[invitation?.senderId];
      if(host?.alive&&host.faction===m.recipient&&['accept','representative','private_meeting','decline'].includes(decision))
        rememberPersonalEvent(s,host.id,s.player,decision==='decline'?'invitation_declined':'invitation_accepted',decision==='decline'?-1:1);
    }
    if(m.context?.kind==='treaty_notice')actions.receiveTreatyNotice?.(s,m);
    if(m.context?.kind==='territorial_claim_notice'){
      const claim=(s.world?.territorialClaimNotices||[]).find(x=>x.id===m.context.claimId&&x.noticeMailId===m.id&&x.claimant===m.recipient);
      if(claim?.status==='pending'){
        claim.status='notified';claim.received={year:s.year,month:s.month};
        rememberPoliticalEvent(s,claim.claimant,claim.to,'third_party_control_transfer',-4);
        if(m.recipient!==s.player)respondTerritorialClaim(s,claim,knownRelation(s,claim.claimant,claim.to)>45?'claim_reserve':'claim_protest');
      }
    }
    if(m.context?.kind==='territorial_claim_protest'){
      const claim=(s.world?.territorialClaimNotices||[]).find(x=>x.id===m.context.claimId&&x.protestMailId===m.id&&x.to===m.recipient);
      if(claim?.status==='protested'){
        claim.protestReceived={year:s.year,month:s.month};rememberPoliticalEvent(s,claim.to,claim.claimant,'territorial_protest',-3);
        if(m.recipient!==s.player)answerTerritorialProtest(s,claim,knownRelation(s,claim.to,claim.claimant)>35&&s.factions[claim.to]?.stability<45?'claim_restore':'claim_reject');
      }
    }
    if(m.recipient===s.player&&m.context?.kind==='support_result'&&m.context.transfer>0){s.factions[s.player].treasury+=m.context.transfer;m.context.transfer=0}
    if(m.recipient!==s.player&&m.context?.kind==='allied_support'){
      const enemy=m.context.enemy,ally=m.recipient,relation=knownRelation(s,ally,m.senderFaction);
      if(!s.factions[ally]){m.delivery='expired';continue}
      const help=!!FACTIONS[enemy]&&knownAlliance(s,ally,m.senderFaction)&&relation>=20&&s.factions[ally].treasury>=12&&!neutralityBlocksAid(s,ally,m.senderFaction);
      if(help)s.factions[ally].treasury-=5;
      const senderId=senderFor(s,ally);
      sendLetter(s,{senderId,senderInstitution:senderId?null:ally,senderFaction:ally,recipient:s.player,
        category:'diplomatic',priority:'important',threadId:m.threadId,
        subject:help?['Support dispatched','援助已送出']:['Support declined','援助请求遭拒'],
        body:help?['The allied court has sent 5 treasury units in support.','盟邦已送出 5 单位国库援助。']:['The allied court cannot offer support at present.','盟邦目前无法提供援助。'],options:['acknowledge'],context:{kind:'support_result',transfer:help?5:0}});
    }
    if(m.recipient!==s.player&&['treaty','full_alliance'].includes(m.context?.kind)){
      const type=m.context.kind==='full_alliance'?'full_alliance':m.context.treatyType;
      if(!s.factions[m.recipient]||!s.regions.some(r=>r.owner===m.recipient)||type!=='full_alliance'&&!AGREEMENT_TYPES[type]){m.delivery='expired';continue}
      const willing=type==='full_alliance'?actions.checkAlliance?.(s,m.senderFaction,m.recipient,{recipientReview:true}):checkAgreement(s,m.senderFaction,m.recipient,type,{recipientReview:true,credentials:m.context.credentials||{}}).ok;
      m.responses.push({choice:willing?'accept':'reject',year:s.year,month:s.month,ai:true,arrival:now+courierMonths(s,m.destination,m.source),resolved:false});
    }
    if (m.recipient === s.player && m.priority === 'routine' && mail.preferences.autoArchiveRoutine) {
      m.archived = true; m.read = true;
    }
  }
  // One distinct proposal per foreign court each year, bounded for long campaigns.
  const factions = Object.keys(s.factions).filter(id => id !== 'rebels' && s.regions.some(r => r.owner === id));
  // A simulated player court has the same proposal budget as its peers.
  if (s.month === 2) for (const sender of factions.filter(id=>actions.autoplayPlayer||id!==s.player)) {
    if(actions.reserveEnvoy?.(sender))continue;
    // Leave funds for a court's planned expedition before routine outreach.
    const reserve=actions.courtReserve?.(sender)||0;
    const senderKey='accord-sender:'+s.year+':'+sender;if(mail.generated[senderKey])continue;
    const candidates=knownDiplomaticTargets(s,sender,[...new Set(REGIONS.map(r=>r.owner))]).filter(id=>id!=='rebels'&&!atWar(s,sender,id)).sort((a,b)=>knownRelation(s,sender,b)-knownRelation(s,sender,a)||(actions.autoplayPlayer?0:a===s.player?-1:b===s.player?1:0));
    for(const target of candidates){
      const relation=knownRelation(s,sender,target);
      const types=relation>=35?['defensive','trade','military_access','non_aggression']:relation>=20?['trade','military_access','non_aggression']:['non_aggression'];
      const type=types.find(t=>relation>=AGREEMENT_TYPES[t].threshold&&s.factions[sender].treasury>=reserve+2+AGREEMENT_TYPES[t].cost&&!recordedAgreement(s,sender,target,t));
      if(type&&treatyLetter(s,sender,target,type).ok){mail.generated[`accord:${s.year}:${sender}:${target}`]=true;mail.generated[senderKey]=true;break}
    }
  }
  if (s.month === 1 && s.year !== -49) {
    const id = `treasury:${s.year}:${s.player}`;
    if (!mail.generated[id]) {
      mail.generated[id] = true;
      const f = s.factions[s.player];
      // The ledger is captured when written; it never invents revenue.
      const m = sendLetter(s, {senderInstitution:s.player, senderFaction:s.player, recipient:s.player,
        category:'government', priority:'routine', eventId:id,
        subject:['Annual treasury ledger','年度国库报告'],
        body:[`Treasury: ${f.treasury}; food: ${f.food}; manpower: ${f.manpower}.`,`国库：${f.treasury}；粮食：${f.food}；兵源：${f.manpower}。`],
        options:['review_budget','audit','consult_official','acknowledge'], context:{kind:'treasury'},source:home(s,s.player), destination:home(s,s.player)});
      // Government institutions may address their own court.
      if (!m.ok) delete mail.generated[id];
    }
  }
  localCorrespondence(s);
  foreignGatheringInvitation(s);
  if(s.month===9){
    const leader=senderFor(s,s.player);
    if(leader)inviteToCouncil(s,s.world.characters[leader],name(leader),courierMonths,sendLetter);
  }
  foreignCourtNotes(s);
  return mail;
}
