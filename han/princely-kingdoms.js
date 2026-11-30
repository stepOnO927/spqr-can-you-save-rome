// Western Han kingdoms remain part of the imperial administration. Their
// princes hold a royal household; appointed chancellors govern public affairs.
// Money and loyalty below are game abstractions, not historical accounts.
import {clamp,log,roll} from './util.js?v=world-main-merge-1';
import {isLiuClan} from './dynasty.js?v=world-main-merge-1';

const eligiblePrince=(s,id,region)=>{const person=s.persons[id];return !!(person?.alive&&person.faction==='han'&&person.fief===region&&person.role==='prince'&&isLiuClan(s,id))};
const courtPrince=(s,region)=>Object.values(s.persons).find(person=>eligiblePrince(s,person.id,region))?.id||null;
const monthNumber=s=>s.year*12+s.month;
const validPetitionCandidate=(s,id,region)=>{const p=s.persons[id];return !!(p?.alive&&p.sex==='m'&&p.faction==='han'&&p.role==='prince'&&isLiuClan(s,id)&&!p.fief&&!p.office&&!p.regionalOffice&&p.id!==s.throne.orthodox&&p.id!==s.throne.occupant&&p.id!==s.throne.heir&&s.year-p.birth>=15&&!Object.values(s.princelyKingdoms||{}).some(entry=>entry.region!==region&&(entry.princeId===id||entry.pendingSuccession?.candidateId===id)))};

export function princelySuccessionCandidates(s,regionId){
 const entry=princelyKingdom(s,regionId);if(!entry||entry.princeId)return [];
 const predecessor=entry.previousPrinceId;
 const kinRank=p=>predecessor?(p.father===predecessor?2:p.father&&p.father===s.persons[predecessor]?.father?1:0):0;
 return Object.values(s.persons).filter(p=>validPetitionCandidate(s,p.id,regionId))
  .sort((a,b)=>kinRank(b)-kinRank(a)||a.id.localeCompare(b.id));
}

function ensureHouseholdFactions(s,entry){
 if(!entry.princeId)return;
 const initial=key=>30+Math.floor(roll(s,`princely-household:${entry.region}:${key}`)*41);
 if(!entry.householdFactions||typeof entry.householdFactions!=='object'||Array.isArray(entry.householdFactions))entry.householdFactions={courtStewards:initial('court'),localRetainers:initial('retainers')};
 for(const key of ['courtStewards','localRetainers'])entry.householdFactions[key]=clamp(Number.isFinite(entry.householdFactions[key])?Math.round(entry.householdFactions[key]):initial(key));
}

export function ensurePrincelyKingdoms(s){
 s.princelyKingdoms||={};
 for(const entry of Object.values(s.princelyKingdoms)){
  const site=s.regions.find(region=>region.id===entry.region);
  if(!site||site.kind!=='kingdom'||site.owner!=='han')entry.pendingSuccession=null;
  else if(entry.pendingSuccession){const date=entry.pendingSuccession.requested;
   if(!date||!Number.isInteger(date.year)||!Number.isInteger(date.month)||date.month<1||date.month>12||monthNumber(s)<date.year*12+date.month)entry.pendingSuccession=null;
  }
 }
 for(const site of s.regions.filter(region=>region.kind==='kingdom'&&region.owner==='han')){
  const known=courtPrince(s,site.id),entry=s.princelyKingdoms[site.id];
  if(!entry){const created={region:site.id,princeId:known,imperialCourt:'han',householdTreasury:0,loyalty:known?clamp(s.persons[known].loyalty??site.loyalty):null,recorded:{year:s.year,month:s.month},militaryCommand:'imperial',foreignRelations:'imperial'};s.princelyKingdoms[site.id]=created;ensureHouseholdFactions(s,created);continue}
  if(entry.princeId&&!eligiblePrince(s,entry.princeId,site.id)){entry.previousPrinceId=entry.princeId;entry.princeId=null;entry.vacantSince||={year:s.year,month:s.month}}
  entry.princeId=entry.princeId||known;
  entry.imperialCourt='han';entry.militaryCommand='imperial';entry.foreignRelations='imperial';
  entry.householdTreasury=Math.max(0,Number.isFinite(Number(entry.householdTreasury))?Number(entry.householdTreasury):0);
  entry.loyalty=entry.princeId?clamp(Number.isFinite(entry.loyalty)?entry.loyalty:s.persons[entry.princeId].loyalty??site.loyalty):null;
  ensureHouseholdFactions(s,entry);
 }
 return s.princelyKingdoms;
}

export function princelyKingdom(s,regionId){
 const site=s.regions.find(region=>region.id===regionId);
 return site?.kind==='kingdom'&&site.owner==='han'?s.princelyKingdoms?.[regionId]||null:null;
}

export function advancePrincelyKingdoms(s){
 ensurePrincelyKingdoms(s);
 for(const site of s.regions.filter(region=>region.kind==='kingdom'&&region.owner==='han')){
  const entry=s.princelyKingdoms[site.id];
  if(entry.pendingSuccession){
   const petition=entry.pendingSuccession;
   if(monthNumber(s)-petition.requested.year*12-petition.requested.month>=3){
    entry.pendingSuccession=null;
    if(!entry.princeId&&validPetitionCandidate(s,petition.candidateId,site.id)){
     const p=s.persons[petition.candidateId];p.fief=site.id;entry.princeId=p.id;entry.loyalty=clamp(p.loyalty??site.loyalty);entry.invested={year:s.year,month:s.month};entry.vacantSince=null;ensureHouseholdFactions(s,entry);
     log(s,['The Han court invests %NAME% as prince of %REGION%.','汉廷册封%NAME%为%REGION%王。'],{who:p.id,region:site.id,kind:'court'});
    }else log(s,['The succession petition for %REGION% lapses; the throne remains vacant.','%REGION%的请封未成，王位继续空缺。'],{region:site.id,kind:'court'});
   }
  }
  if(!entry.princeId)continue;
  const grant=Math.min(2,Math.max(0,Math.round(site.tax*(0.4+site.loyalty/150)*0.12)));
  if(grant>0&&s.factions.han.treasury>=grant){s.factions.han.treasury-=grant;entry.householdTreasury+=grant}
  // Royal loyalty responds to the health of its own fief, independently of
  // the centrally appointed chancellor's competence.
  const factions=entry.householdFactions;
  const factionDrift=factions.courtStewards-factions.localRetainers>=20?1:factions.localRetainers-factions.courtStewards>=20&&(s.persons[entry.princeId]?.ambition??0)>=45?-1:0;
  const drift=(site.loyalty<45?-1:site.loyalty>75?1:0)+factionDrift;
  entry.loyalty=clamp(entry.loyalty+drift);
  factions.courtStewards=clamp(factions.courtStewards+(entry.loyalty>75?1:entry.loyalty<35?-1:0));
  factions.localRetainers=clamp(factions.localRetainers+(site.loyalty>75?1:site.loyalty<35?-1:0));
 }
}

export function supportPrincelyHousehold(s,regionId,faction){
 if(s.finalized||s.player!=='han')return {ok:false,reason:'authority'};
 const entry=princelyKingdom(s,regionId),site=s.regions.find(region=>region.id===regionId);
 if(!entry?.princeId||!s.persons[entry.princeId]?.alive)return {ok:false,reason:'vacant'};
 if(!['courtStewards','localRetainers'].includes(faction))return {ok:false,reason:'faction'};
 if(entry.lastHouseholdSupport&&monthNumber(s)-entry.lastHouseholdSupport.year*12-entry.lastHouseholdSupport.month<3)return {ok:false,reason:'recent'};
 const treasury=faction==='courtStewards'?s.factions.han:entry,cost=faction==='courtStewards'?8:3,key=faction==='courtStewards'?'treasury':'householdTreasury';
 if(treasury[key]<cost)return {ok:false,reason:key};
 treasury[key]-=cost;const groups=entry.householdFactions,other=faction==='courtStewards'?'localRetainers':'courtStewards';
 groups[faction]=clamp(groups[faction]+12);groups[other]=clamp(groups[other]-4);
 if(faction==='courtStewards')entry.loyalty=clamp(entry.loyalty+2);
 else{site.loyalty=clamp(site.loyalty+5);entry.loyalty=clamp(entry.loyalty-2)}
 entry.lastHouseholdSupport={year:s.year,month:s.month,faction};
 log(s,faction==='courtStewards'?['The court strengthens its stewards in %REGION%; the prince turns toward the capital.','朝廷扶持%REGION%的王室谒者，诸侯王更亲近京师。']:['%NAME% funds local retainers in %REGION%; local support rises as court influence recedes.','%NAME%在%REGION%资助地方门客；地方拥戴提高，朝廷影响减弱。'],{who:entry.princeId,region:regionId,kind:'court'});
 return {ok:true,cost,faction};
}

export function petitionPrincelySuccession(s,regionId,candidateId){
 if(s.finalized||s.player!=='han')return {ok:false,reason:'authority'};
 const entry=princelyKingdom(s,regionId);
 if(!entry)return {ok:false,reason:'kingdom'};
 if(entry.princeId||entry.pendingSuccession)return {ok:false,reason:'occupied_or_pending'};
 if(!validPetitionCandidate(s,candidateId,regionId))return {ok:false,reason:'candidate'};
 if(s.factions.han.treasury<8)return {ok:false,reason:'treasury'};
 s.factions.han.treasury-=8;
 entry.pendingSuccession={candidateId,requested:{year:s.year,month:s.month}};
 log(s,['The court receives a petition to invest %NAME% in %REGION%; deliberation will take three months.','朝廷受理请封%NAME%为%REGION%王的奏请；三个月后议定。'],{who:candidateId,region:regionId,kind:'court'});
 return {ok:true,cost:8,months:3,candidateId};
}

export function grantPrincelyPatronage(s,regionId){
 if(s.finalized||s.player!=='han')return {ok:false,reason:'authority'};
 const entry=princelyKingdom(s,regionId),site=s.regions.find(region=>region.id===regionId);
 if(!entry?.princeId||!s.persons[entry.princeId]?.alive)return {ok:false,reason:'vacant'};
 if(entry.lastPatronage&&s.year*12+s.month-entry.lastPatronage.year*12-entry.lastPatronage.month<3)return {ok:false,reason:'recent'};
 if(s.factions.han.treasury<12)return {ok:false,reason:'treasury'};
 s.factions.han.treasury-=12;entry.householdTreasury+=6;entry.loyalty=clamp(entry.loyalty+7);site.loyalty=clamp(site.loyalty+3);
 entry.lastPatronage={year:s.year,month:s.month};
 log(s,['The court grants support to %NAME% in %REGION%; the royal household and local confidence improve.','朝廷赐予%REGION%的%NAME%；王室经费及地方拥戴上升。'],{who:entry.princeId,region:regionId,kind:'court'});
 return {ok:true,cost:12,princeId:entry.princeId};
}

export function fundPrincelyRelief(s,regionId){
 if(s.finalized||s.player!=='han')return {ok:false,reason:'authority'};
 const entry=princelyKingdom(s,regionId),site=s.regions.find(region=>region.id===regionId);
 if(!entry?.princeId||!s.persons[entry.princeId]?.alive)return {ok:false,reason:'vacant'};
 if(entry.lastRelief&&s.year*12+s.month-entry.lastRelief.year*12-entry.lastRelief.month<3)return {ok:false,reason:'recent'};
 if(entry.householdTreasury<3)return {ok:false,reason:'household_treasury'};
 entry.householdTreasury-=3;site.loyalty=clamp(site.loyalty+6);entry.loyalty=clamp(entry.loyalty+2);
 entry.lastRelief={year:s.year,month:s.month};
 log(s,['%NAME% funds local relief from the royal household in %REGION%.','%NAME%在%REGION%以王室经费赈济乡里。'],{who:entry.princeId,region:regionId,kind:'court'});
 return {ok:true,cost:3,princeId:entry.princeId};
}
