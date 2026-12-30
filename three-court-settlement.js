import {FACTIONS,ROUTES} from './data.js?v=world-main-merge-1';
import {initializeTerritories,transferTerritory,liftSiege} from './territory.js';
import {localResistanceChange} from './local-resistance.js';
import {localAdministrator,localInterventionThreshold} from './office-system.js?v=world-main-merge-1';
import {isLocalTown} from './local-polities.js';
import {recordLocalDiscovery} from './local-discovery.js?v=world-main-merge-1';
import {abandonFoothold} from './foothold.js';
import {restoreHostVillages} from './local-villages.js';
import {hasDiplomaticSeat,diplomaticCitySite} from './political-seat.js';
import {diplomaticFunds} from './diplomatic-budget.js';
import {sendLetter} from './epistulae.js?v=world-main-merge-1';
import {reportedControl} from './control-intelligence.js?v=world-main-merge-1';

import {CHARACTER_CATALOG} from './characters.js?v=world-main-merge-1';
import {agreementEndorsers,endorsementCredit} from './agreement-endorsement.js';
import {rememberPersonalEvent} from './political-memory.js?v=world-main-merge-1';
import {recordLegendEvidence} from './legend.js?v=world-main-merge-1';

const courierMonths=2,councilInterval=3;
const clock=s=>s.year*12+s.month;
const pair=(a,b)=>[a,b].sort().join(':');
const atWar=(s,a,b)=>(s.wars||[]).some(w=>w.includes(a)&&w.includes(b));
const neighbors=id=>ROUTES.filter(([a,b])=>a===id||b===id).map(([a,b])=>a===id?b:a);
const core=id=>({caesar:'cisalpine',senate:'roma',egypt_claimant:'egypt',parthia_claimant:'parthia'}[id]||id);
const active=c=>c.status==='pending';
// The original region and claimant remain the first term of old saves.
export const restitutionTerms=c=>[{region:c.region,claimant:c.claimant,...(c.town!==undefined?{town:c.town}:{})},...(c.extraTerms||[])];
const termId=term=>term.town===undefined?term.region:'town:'+term.town;
const townIn=(r,id)=>r?.localEntities?.find(e=>e.id===id&&e.theater===r.id&&isLocalTown(e));
export function restitutionPlace(s,term,language){
 const r=s.regions.find(r=>r.id===term.region),i=language==='zh'?1:0;
 const district=r?.name?.[i]||term.region;
 if(term.town===undefined)return district;
 const town=townIn(r,term.town)?.name?.[i]||term.town;
 return language==='zh'?town+'（'+district+'，仅城镇）':town+' ('+district+', town only)';
}
const claimants=c=>[...new Set(restitutionTerms(c).map(term=>term.claimant))];
const recipients=c=>[...new Set([c.opponent,...claimants(c)])];
export const signatories=c=>[c.proposer,...recipients(c)];
const independent=c=>restitutionTerms(c).every(t=>t.claimant!==c.proposer&&(t.town!==undefined||t.claimant!==c.opponent));
const now=s=>({year:s.year,month:s.month});
const compatible=(s,ids)=>ids.every((a,i)=>ids.slice(i+1).every(b=>!atWar(s,a,b)));
const roll=s=>{s.seed=(Math.imul(s.seed>>>0,1664525)+1013904223)>>>0;return s.seed/4294967296};

// A frontier held by one belligerent can be restored to its separate legal
// sovereign, but only after the enemy and every claimant independently agree.
export function restitutionOptions(s,proposer,opponent,{current=false}={}){
 if(!atWar(s,proposer,opponent)||!s.factions[proposer]||!s.factions[opponent]||!hasDiplomaticSeat(s,proposer)||!hasDiplomaticSeat(s,opponent))return [];
 initializeTerritories(s);
 if(s.regions.filter(r=>r.owner===proposer).length<2)return [];
 return s.regions.filter(r=>r.owner===proposer&&r.id!=='roma'&&r.id!==core(proposer)&&r.legalSovereign&&r.legalSovereign!==proposer&&r.legalSovereign!==opponent&&s.factions[r.legalSovereign]&&hasDiplomaticSeat(s,r.legalSovereign)&&!atWar(s,proposer,r.legalSovereign)&&!atWar(s,opponent,r.legalSovereign)&&neighbors(r.id).some(id=>current?s.regions.some(other=>other.id===id&&other.owner===opponent):reportedControl(s,proposer,id)?.owner===opponent));
}

// Towns are separate assets, even when their host district is in the
// same treaty. A return restores an existing legal title. It cannot sell
// another court's town, grant a lease or cede an independent settlement.
export function restitutionSites(s,proposer,opponent,{current=false}={}){
 const options=restitutionOptions(s,proposer,opponent,{current}).map(r=>({
  id:r.id,region:r.id,claimant:r.legalSovereign
 }));
 if(!atWar(s,proposer,opponent)||!s.factions[proposer]||!s.factions[opponent]||
    !hasDiplomaticSeat(s,proposer)||!hasDiplomaticSeat(s,opponent))return options;
 for(const r of s.regions){
  if(r.owner!==proposer||!r.localEntities?.length)continue;
  if(!neighbors(r.id).some(id=>current?s.regions.some(other=>other.id===id&&other.owner===opponent):reportedControl(s,proposer,id)?.owner===opponent))continue;
  for(const t of r.localEntities){
   if(!isLocalTown(t)||t.theater!==r.id||t.controller!==proposer||t.militaryOccupier!==proposer||
      !['occupied','administered'].includes(t.administrativeStatus)||t.overlord||t.pending||t.siege||
      t.administrationProject||t.relief?.status==='pending'||t.foothold&&t.foothold.owner!==proposer||
      ['council','outbound','decision','return'].includes(t.municipalAccord?.phase))continue;
   const claimant=t.legalSovereign;
   if(claimant===proposer||!s.factions[claimant]||!hasDiplomaticSeat(s,claimant))continue;
   if(claimant!==opponent&&(atWar(s,proposer,claimant)||atWar(s,opponent,claimant)))continue;
   options.push({id:'town:'+t.id,region:r.id,town:t.id,claimant});
  }
 }
 return options;
}

// A seal is a dated identification in an actual letter. Never substitute
// the current office holder for a missing or historical signature.
function courtSeal(s,faction){
 for(const id of s.world.leadership?.[faction]||[]){
  const p=s.world.characters[id],name=(s.world.dynasties?.catalog?.[id]||CHARACTER_CATALOG[id])?.name;
  if(p?.alive&&p.faction===faction&&!p.missing&&!p.travel&&!['seriously_ill','dying','deceased'].includes(p.health)&&
    !s.armies.some(a=>a.characterId===id&&a.move)&&validName(name))return {id,name:[...name]};
 }
}
const validName=name=>Array.isArray(name)&&name.length===2&&name.every(v=>typeof v==='string'&&v.trim()&&v.length<=180);
const validSeal=(s,seal)=>seal&&typeof seal.id==='string'&&seal.id.length>0&&seal.id.length<=180&&
 Object.hasOwn(s.world.characters||{},seal.id)&&validName(seal.name);
function validSignatures(s,c){
 const reply=c.responses[c.opponent],proof=c.endorsement;
 if(c.issuer!==undefined&&!validSeal(s,c.issuer))return false;
 if(reply.negotiator!==undefined&&(!validSeal(s,reply.negotiator)||!reply.answered||
   !(reply.phase==='return'&&reply.sealed==='accept'||reply.phase==='done'&&reply.decision==='accept')))return false;
 if(proof===undefined)return true;
 const ids=proof?.visits,when=proof?.last;
 if(!validSeal(s,proof)||!Array.isArray(ids)||!ids.length||ids.length>3||new Set(ids).size!==ids.length||
   !Number.isInteger(when?.year)||!Number.isInteger(when.month)||when.month<1||when.month>12||
   clock(c.sent)<clock(when)||clock(c.sent)-clock(when)>=36)return false;
 // Save integrity uses the sender's dated receipts only. Whether the host
 // still credits a visit is intentionally decided later by its own court.
 const evidence=s.world.legend?.evidence;
 if(!Array.isArray(evidence))return false;
 const references=new Set();
 return ids.every((id,index)=>{
  if(!Number.isSafeInteger(id)||id<1)return false;
  const e=evidence.find(item=>item?.id===id);
  if(e?.kind!=='kept_commitment'||e.characterId!==proof.id||!Array.isArray(e.knownBy)||!e.knownBy.includes(c.proposer)||
    !Number.isInteger(e.year)||!Number.isInteger(e.month)||e.month<1||e.month>12||
    typeof e.reference!=='string'||references.has(e.reference))return false;
  references.add(e.reference);
  return (index?clock(e)<=clock(when):clock(e)===clock(when))&&clock(c.sent)-clock(e)<120;
 });
}

function signAcceptance(s,c,recipient,response){
 if(recipient!==c.opponent||response.sealed!=='accept')return;
 const signer=courtSeal(s,recipient);
 if(signer)response.negotiator=signer;
}

// One public act per person and conference, never one per town or claimant.
// Only the two belligerents exchange seals. A witness is not appointed to
// office. Repeated settlements refresh a personal memory instead of stacking.
function rememberRatification(s,c){
 const actors=[c.proposer,c.opponent];
 const seen=new Set();
 for(const [signer,home,other] of [[c.issuer,...actors],[c.endorsement,...actors],[c.responses[c.opponent].negotiator,c.opponent,c.proposer]]){
  if(!signer||seen.has(signer.id))continue;
  const id=signer.id,p=s.world.characters[id];
  if(!p?.alive||p.missing||p.faction!==home)continue;
  seen.add(id);
  const memories=s.world.politicalMemories||[];
  s.world.politicalMemories=memories.filter(m=>m.kind!=='negotiated_peace'||m.observer!==home||m.subject!==other||m.person!==id);
  rememberPersonalEvent(s,id,other,'negotiated_peace',2);
  const place=restitutionTerms(c)[0];
  recordLegendEvidence(s,id,'ratified_peace',{reference:c.id,audiences:actors,
   detail:['Ratified peace covering '+restitutionPlace(s,place,'en')+'.','参与缔结涉及'+restitutionPlace(s,place,'zh')+'的和约。']});
 }
}

export function restitutionQuote(s,proposer,opponent,regionId,additional=[],endorser=null){
 if(!Array.isArray(additional)||additional.length>=s.regions.length+s.regions.reduce((n,r)=>n+(r.localEntities?.length||0),0))return {ok:false,reason:'terms'};
 const selected=[regionId,...additional];
 if(new Set(selected).size!==selected.length)return {ok:false,reason:'terms'};
 const available=restitutionSites(s,proposer,opponent);
 const terms=[];
 for(const key of selected){
  const option=available.find(p=>p.id===key);
  if(!option)return {ok:false,reason:'terms'};
  const {id,...term}=option;
  terms.push(term);
 }
 if(terms.filter(t=>!t.town).length>=s.regions.filter(r=>r.owner===proposer).length)return {ok:false,reason:'last_seat'};
 const courts=[...new Set(terms.map(t=>t.claimant))];
 if(!compatible(s,courts))return {ok:false,reason:'hostile_claimants'};
 const parties=[...new Set([proposer,opponent,...courts])];
 const endorsement=endorser===null?null:agreementEndorsers(s,proposer,opponent,'restitution').find(row=>row.id===endorser);
 if(endorser!==null&&!endorsement)return {ok:false,reason:'endorser'};
 const fee=2*(parties.length-1)+(endorsement?1:0);
 if((s.world.restitutionConferences||[]).some(c=>active(c)&&signatories(c).some(id=>parties.includes(id))))
  return {ok:false,reason:'pending',fee};
 if(!(diplomaticFunds(s,proposer)>=fee))return {ok:false,reason:'treasury',fee};
 return {ok:true,terms,parties,fee,...(endorsement?{endorsement}:{})};
}

export function proposeRestitution(s,proposer,opponent,regionId,additional=[],endorser=null){
 const quote=restitutionQuote(s,proposer,opponent,regionId,additional,endorser);
 if(!quote.ok)return quote;
 const {fee,terms,parties}=quote;
 const conferences=s.world.restitutionConferences||=[];
 s.factions[proposer].treasury-=fee;
 const city=diplomaticCitySite(s,proposer);
 if(city)city.treasury=s.factions[proposer].treasury;
 const id=`restitution:${s.world.nextRestitutionId||1}`;
 s.world.nextRestitutionId=(s.world.nextRestitutionId||1)+1;
 const c={id,proposer,opponent,...terms[0],...(terms.length>1?{extraTerms:terms.slice(1)}:{}),
  ...(terms.some(t=>t.town!==undefined)?{townRevisions:Object.fromEntries(terms.filter(t=>t.town!==undefined)
    .map(t=>[t.town,townIn(s.regions.find(r=>r.id===t.region),t.town).controlRevision??0]))}:{}),
  controlRevisions:Object.fromEntries(terms.map(t=>[t.region,s.regions.find(r=>r.id===t.region).controlRevision||0])),
  warGeneration:s.world.warGenerations?.[pair(proposer,opponent)]||0,
  generations:Object.fromEntries(parties.map(f=>[f,s.world.dynasticGenerations?.[f]||0])),
  sent:now(s),status:'pending',responses:{}};
 const issuer=courtSeal(s,proposer);
 if(issuer)c.issuer=issuer;
 if(quote.endorsement)c.endorsement=quote.endorsement;
 for(const recipient of recipients(c))c.responses[recipient]={phase:'outbound',remaining:courierMonths};
 conferences.unshift(c);
 if(conferences.length>40)s.world.restitutionConferences=conferences.filter(active).concat(conferences.filter(x=>!active(x)).slice(0,30));
 return {ok:true,conference:c};
}

export function answerRestitution(s,id,recipient,decision){
 const c=(s.world?.restitutionConferences||[]).find(x=>x.id===id&&active(x));
 const response=c?.responses?.[recipient];
 if(!c||!recipients(c).includes(recipient)||recipient!==s.player||!['accept','refuse'].includes(decision)||!response||response.phase!=='awaiting_decision')return {ok:false,reason:'unavailable'};
 response.phase='return';response.remaining=courierMonths;response.sealed=decision;response.answered=now(s);
 signAcceptance(s,c,recipient,response);
 return {ok:true};
}

export function syncRestitutionLetters(s){
 for(const c of s.world?.restitutionConferences||[]){
  if(!active(c))continue;
  const response=c.responses?.[s.player];
  if(response?.phase!=='awaiting_decision'||response.mailId)continue;
  const terms=restitutionTerms(c);
  const summary=lang=>terms.map(term=>{
   const place=restitutionPlace(s,term,lang?'zh':'en');
   return place+' → '+(FACTIONS[term.claimant]?.short?.[lang]||term.claimant);
  }).join(lang?'、':', ');
  const enemy=FACTIONS[c.opponent]?.short||[c.opponent,c.opponent];
  const hasTowns=terms.some(t=>t.town!==undefined);
  const subject=hasTowns?['Peace and town restitution','议和与城镇归还提议']:terms.length>1?['Joint frontier settlement','多地联合归还提议']:['Three-court restitution proposal','三方领土归还提议'];
  const seals=lang=>s.player!==c.opponent?'':[c.issuer&&(lang?' 签署人是':' Signed by ')+c.issuer.name[lang]+(lang?'。':'.'),
   c.endorsement&&(lang?' 赴约联署人是':' Co-signed by ')+c.endorsement.name[lang]+(lang?'。':'.')].filter(Boolean).join('');
  const sent=sendLetter(s,{senderInstitution:c.proposer,senderFaction:c.proposer,recipient:s.player,
   category:'diplomatic',priority:'important',subject,body:[
    `The sender proposes peace with ${enemy[0]}. Restitution terms: ${summary(0)}. Your reply covers the entire treaty. All ${recipients(c).length} replies must arrive in agreement. A change of control voids the settlement.${hasTowns?' Only listed towns are returned. Occupation depots and their cargo are lost. No transit rights are granted.':''}${seals(0)}`,
    `发信方提议与${enemy[1]}议和。归还条款为${summary(1)}。你的答复针对整份和约。${recipients(c).length} 封同意回信全部送达后方可生效。任一标的易手将使整份提议失效。${hasTowns?'只归还列名城镇，撤销占领方军站并损失库存和在途军粮，不授予通行权。':''}${seals(1)}`
   ],options:['accept','refuse'],expires:clock(s)+response.remaining-1,
   context:{kind:'three_court_restitution',conferenceId:c.id,region:c.region}});
  if(!sent.ok)continue;
  sent.letter.created={...c.sent};sent.letter.delivery='received';sent.letter.arrival=clock(s);response.mailId=sent.letter.id;
 }
}

// Four months is the earliest full courier round trip. Bound the risk
// under both supply outcomes rather than looking through foreign fog.
export function townPeaceOutlook(s,actor,term){
 if(!term?.town)return null;
 const region=s.regions.find(r=>r.id===term.region),town=townIn(region,term.town);
 if(!town||region.owner!==actor||town.controller!==actor||town.militaryOccupier!==actor||
    town.legalSovereign!==term.claimant||!s.factions[actor])return null;
 const garrison=s.armies.some(a=>a.owner===actor&&a.region===region.id&&!a.move&&a.men>=1000);
 const relief=s.armies.some(a=>a.owner===actor&&a.move?.to===region.id&&!a.move.paused&&a.men>=1000);
 const months=2*courierMonths;
 const resistance=town.resistance??(town.administrativeStatus==='occupied'?20:0);
 const project=(connected,horizon=months)=>Math.max(0,Math.min(100,resistance+
  horizon*localResistanceChange(s,town,{garrison,connected})));
 return {months,resistance,low:project(true),high:project(false),deferred:project(true,months+councilInterval),garrison,relief,
  invested:!!town.foothold||!!localAdministrator(s,town.id)};
}

// A solvent court may bargain away one unguarded town to keep its
// surrounding district. It cannot offer a third party's separate title
// under this policy. A refusal gets a year of respite in the same war.
function threatenedTown(s,actor,opponent){
 const generation=s.world.warGenerations?.[pair(actor,opponent)]||0;
 const offers=s.world.restitutionConferences||[];
 if(offers.some(c=>c.proposer===actor&&c.opponent===opponent&&c.warGeneration===generation&&
   (active(c)||c.resolved&&clock(s)-clock(c.resolved)<12)))return;
 const candidates=[];
 for(const term of restitutionSites(s,actor,opponent)){
  if(!term.town||term.claimant!==opponent)continue;
  const risk=townPeaceOutlook(s,actor,term);
  // If we wait until the next quarterly council, even an open route
  // would leave the town at the threshold for administrative intervention
  // before the reply. Do not pay when revolt may beat today's courier.
  if(!risk||risk.garrison||risk.relief||risk.invested||risk.deferred<localInterventionThreshold||risk.high>=100)continue;
  candidates.push({id:term.id,low:risk.low});
 }
 return candidates.sort((a,b)=>b.low-a.low||a.id.localeCompare(b.id))[0];
}

export function proposeRestitutionsAI(s,{autoplayPlayer=false,strategicRoll}={}){
 if(s.month%councilInterval!==0)return;
 for(const [left,right] of s.wars||[]){
  for(const actor of [left,right]){
   if(actor===s.player&&!autoplayPlayer)continue;
   const opponent=actor===left?right:left,f=s.factions[actor];
   if(!f||f.treasury<10)continue;
   // Pending treaty obligations and a visitor's fare are already spoken for.
   const available=diplomaticFunds(s,actor);
   if(available<10)continue;
   const national=available>=12&&(f.stability<55||f.food<20);
   const options=national?restitutionOptions(s,actor,opponent):[];
   // A court short of food can give up an exposed occupation, without
   // treating an operating depot or an invested garrison as expendable.
   const exposed=national&&f.food<20?restitutionSites(s,actor,opponent).filter(term=>{
    if(!term.town)return false;
    const town=townIn(s.regions.find(r=>r.id===term.region),term.town);
    return !town.foothold&&!s.armies.some(a=>a.owner===actor&&a.region===term.region&&!a.move&&a.men>=1000);
   }):[];
   const choices=options.length?options:exposed;
   if(choices.length&&strategicRoll?.(s,actor,933)>.25)continue;
   const chosen=choices.length?choices[Math.floor((strategicRoll?.(s,actor,934)||0)*choices.length)]:
     threatenedTown(s,actor,opponent);
   if(!chosen)continue;
   const additional=[];
   if(['hard','expert'].includes(s.difficulty)&&f.food<20){
    for(const place of [...options,...exposed]){
     if(place.id===chosen.id||!place.town&&!['occupied','disputed'].includes(place.administrativeStatus))continue;
     const candidate=restitutionQuote(s,actor,opponent,chosen.id,[...additional,place.id]);
     if(candidate.ok&&available-candidate.fee>=8)additional.push(place.id);
    }
   }
   const witness=agreementEndorsers(s,actor,opponent,'restitution')[0];
   const signed=witness&&restitutionQuote(s,actor,opponent,chosen.id,additional,witness.id);
   proposeRestitution(s,actor,opponent,chosen.id,additional,signed?.ok&&available-signed.fee>=8?witness.id:null);
  }
 }
}

function stillValid(s,c){
 if((s.world.warGenerations?.[pair(c.proposer,c.opponent)]||0)!==c.warGeneration
    ||!signatories(c).every(id=>(s.world.dynasticGenerations?.[id]||0)===c.generations[id])
    ||!compatible(s,claimants(c)))return false;
 const terms=restitutionTerms(c);
 if(terms.filter(t=>!t.town).length>=s.regions.filter(r=>r.owner===c.proposer).length)return false;
 const options=restitutionSites(s,c.proposer,c.opponent,{current:true});
 return terms.every(term=>{
  const r=s.regions.find(place=>place.id===term.region);
  return options.some(site=>site.id===termId(term)&&site.region===term.region&&site.claimant===term.claimant)&&
    (!c.controlRevisions||(r.controlRevision||0)===c.controlRevisions[r.id])&&
    (!term.town||c.controlRevisions&&(townIn(r,term.town).controlRevision??0)===c.townRevisions?.[term.town]);
 });
}

function restoreTown(s,c,r,term){
 const town=townIn(r,term.town);
 // The occupier withdraws its right to a military facility. Cargo is
 // accounted for once by the usual abandonment rules, never refunded.
 if(town.foothold)abandonFoothold(s,town.id,c.proposer);
 if(s.world.localAdministrators)delete s.world.localAdministrators[town.id];
 town.controlRevision=(town.controlRevision??0)+1;
 town.controller=term.claimant;
 recordLocalDiscovery(s,term.claimant,town.id,5,'own_control');
 town.militaryOccupier=null;
 town.administrativeStatus='integrated';
 town.resistance=Math.min(town.resistance??0,35);
 town.lastOutcome={actor:term.claimant,proposal:'restitution',conferenceId:c.id,accepted:true,...now(s)};
 (s.world.territorialSettlements||=[]).push({asset:{kind:'local',id:town.id},region:r.id,from:c.proposer,
  to:term.claimant,signatories:signatories(c),conferenceId:c.id,...now(s)});
}

function restoreTerms(s,c){
 // The complete set has passed stillValid. These synchronous transfers have
 // distinct targets, live sovereigns and no further decisions or rolls.
 for(const term of restitutionTerms(c)){
  const {region,claimant}=term;
  const r=s.regions.find(place=>place.id===region);
  if(term.town){restoreTown(s,c,r,term);continue}
  transferTerritory(s,region,claimant,'restoration');
  restoreHostVillages(s,r,c.proposer);
  r.titleTreaty={from:c.proposer,to:claimant,...now(s)};
  (s.world.territorialSettlements||=[]).push({asset:{kind:'theater',id:region},from:c.proposer,
   to:claimant,signatories:signatories(c),conferenceId:c.id,...now(s)});
  if(s.world.localGovernors?.[region]&&s.world.localGovernors[region].faction!==claimant)delete s.world.localGovernors[region];
  for(const army of s.armies)if(army.siege?.region===region&&!atWar(s,army.owner,claimant)){
   liftSiege(s,army);
  }
 }
}

// Later events in the monthly tick can remove a claimant after the couriers
// have advanced. Expire the offer without charging or advancing them again.
export function lapseChangedRestitutions(s){
 for(const c of s.world?.restitutionConferences||[]){
  if(active(c)&&!stillValid(s,c)){c.status='lapsed';c.resolved=now(s)}
 }
}

export function advanceRestitutions(s,{autoplayPlayer=false,settlePeace,log}={}){
 for(const c of s.world?.restitutionConferences||[]){
  if(!active(c))continue;
  if(!stillValid(s,c)){c.status='lapsed';c.resolved={year:s.year,month:s.month};continue}
  for(const recipient of recipients(c)){
   const response=c.responses[recipient];
   if(response.phase==='done')continue;
   if(response.phase==='awaiting_decision'){
    if(autoplayPlayer){response.phase='return';response.remaining=courierMonths;response.sealed=recipient!==c.opponent?'accept':'refuse';response.answered={year:s.year,month:s.month}}
    else if(--response.remaining<=0){response.phase='done';response.decision='no_reply'}
    continue;
   }
   if(--response.remaining>0)continue;
   if(response.phase==='outbound'){
    if(roll(s)<.08){response.phase='done';response.decision='no_reply';continue}
    // Only the named sites are disclosed on delivery. A letter is not a
    // military survey of the district or its other communities.
    for(const t of restitutionTerms(c))if(t.town)recordLocalDiscovery(s,recipient,t.town,3,'treaty_letter');
    if(recipient===s.player&&!autoplayPlayer){response.phase='awaiting_decision';response.remaining=6;if(log)log(s,'A territorial restitution proposal has arrived and awaits your decision.','领土归还提议已送达，等待你的决定。');continue}
    const f=s.factions[recipient],relation=s.relations?.[pair(c.proposer,recipient)]||0;
    const recovered=restitutionTerms(c).filter(t=>t.town&&t.claimant===recipient).length;
    const credit=recipient===c.opponent&&c.endorsement?endorsementCredit(s,{
     actor:c.proposer,target:recipient,type:'restitution',sent:c.sent,endorsement:c.endorsement
    }):0;
    const threshold=.55-Math.min(.24,recovered*.08)-credit*.01;
    const agrees=recipient!==c.opponent?relation>-55&&f.stability>15:relation>-80&&(f.stability<55||f.food<20||f.treasury<15||roll(s)>threshold);
    response.phase='return';response.remaining=courierMonths;response.sealed=agrees?'accept':'refuse';response.answered=now(s);
    signAcceptance(s,c,recipient,response);continue;
   }
   if(response.phase==='return'){
    response.phase='done';response.decision=roll(s)<.08?'no_reply':response.sealed;
    if(response.decision==='no_reply')delete response.negotiator;
    delete response.sealed;
   }
  }
  const replies=recipients(c).map(id=>c.responses[id]);
  if(replies.some(reply=>reply.phase!=='done'))continue;
  if(replies.some(reply=>reply.decision==='refuse'))c.status='refused';
  else if(!replies.every(reply=>reply.decision==='accept'))c.status='no_reply';
  else if(!stillValid(s,c)||!settlePeace?.(s,c.proposer,c.opponent))c.status='lapsed';
  else {restoreTerms(s,c);c.status='concluded';rememberRatification(s,c)}
  c.resolved=now(s);
  if(log&&visibleRestitution(c,s.player))log(s,
   c.status==='concluded'?'All signatories ratified the settlement. Peace and restitution have taken effect.':'The proposed restitution did not take effect.',
   c.status==='concluded'?'各方均已批准和约，停战与领土归还同时生效。':'领土归还提议未生效。');
 }
}

// An undelivered proposal never appears in the receiving court's panel.
export function visibleRestitution(c,viewer){
 if(viewer===c.proposer)return true;
 const reply=c.responses?.[viewer];
 return !!reply&&(reply.phase==='awaiting_decision'||!!reply.mailId||!!reply.answered);
}

function validReply(x){
 if(!x||!['outbound','awaiting_decision','return','done'].includes(x.phase))return false;
 if(x.mailId!==undefined&&(typeof x.mailId!=='string'||x.mailId.length>50))return false;
 if(x.phase==='done')return ['accept','refuse','no_reply'].includes(x.decision)&&x.sealed===undefined;
 if(!Number.isInteger(x.remaining)||x.remaining<1||x.remaining>6||x.decision!==undefined)return false;
 return x.phase==='return'?['accept','refuse'].includes(x.sealed):x.sealed===undefined;
}

export function validRestitutionConferences(s){
 const list=s.world?.restitutionConferences,next=s.world?.nextRestitutionId;
 if(next!==undefined&&(!Number.isInteger(next)||next<1||next>1000000))return false;
 if(list===undefined)return true;
 if(!Array.isArray(list)||list.length>40)return false;
 const ids=new Set(),busy=new Set();
 for(const c of list){
  if(!c||typeof c.id!=='string'||!/^restitution:\d+$/.test(c.id)||c.id.length>40||ids.has(c.id)
    ||!['pending','concluded','refused','no_reply','lapsed'].includes(c.status)
    ||!Number.isInteger(c.warGeneration)||c.warGeneration<0||!Number.isInteger(c.sent?.year)
    ||!Number.isInteger(c.sent?.month)||c.sent.month<1||c.sent.month>12||c.sent.year*12+c.sent.month>clock(s)
    ||!c.generations||!c.responses||Array.isArray(c.responses))return false;
  ids.add(c.id);
  if(c.extraTerms!==undefined&&(!Array.isArray(c.extraTerms)||!c.extraTerms.length||
    !c.controlRevisions||c.extraTerms.some(t=>!t||typeof t!=='object'||Array.isArray(t))))return false;
  const terms=restitutionTerms(c),parties=signatories(c);
  const towns=terms.filter(t=>t.town!==undefined),regions=new Set(terms.map(t=>t.region));
  if(c.proposer===c.opponent||!independent(c)||new Set(terms.map(termId)).size!==terms.length||
    terms.some(t=>typeof t.region!=='string'||!s.regions.some(r=>r.id===t.region)))return false;
  if(towns.length){
   if(!c.controlRevisions||!c.townRevisions||Array.isArray(c.townRevisions)||
     Object.keys(c.townRevisions).length!==towns.length)return false;
   for(const t of towns){
    const town=townIn(s.regions.find(r=>r.id===t.region),t.town);
    if(typeof t.town!=='string'||!t.town||!town||!Object.hasOwn(c.townRevisions,t.town)||
      !Number.isSafeInteger(c.townRevisions[t.town])||c.townRevisions[t.town]<0||
      !Number.isSafeInteger(town.controlRevision??0)||(town.controlRevision??0)<c.townRevisions[t.town])return false;
   }
  }else if(c.townRevisions!==undefined)return false;
  if(c.controlRevisions!==undefined&&(!c.controlRevisions||Array.isArray(c.controlRevisions)
    ||Object.keys(c.controlRevisions).length!==regions.size
    ||terms.some(t=>!Number.isSafeInteger(c.controlRevisions[t.region])||c.controlRevisions[t.region]<0)))return false;
  if(parties.some(id=>typeof id!=='string'||!id.length||id.length>100||!Number.isInteger(c.generations[id])
    ||c.generations[id]<0||active(c)&&(!Object.hasOwn(s.factions,id)||busy.has(id))))return false;
  if(Object.keys(c.responses).length!==recipients(c).length||recipients(c).some(id=>!Object.hasOwn(c.responses,id)||!validReply(c.responses[id])))return false;
  if(!validSignatures(s,c))return false;
  if(c.status==='concluded'&&recipients(c).some(id=>c.responses[id].decision!=='accept'))return false;
  if(active(c))for(const id of parties)busy.add(id);
 }
 return true;
}
