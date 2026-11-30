// Western Han kingdoms remain part of the imperial administration. Their
// princes hold a royal household; appointed chancellors govern public affairs.
// Money and loyalty below are game abstractions, not historical accounts.
import {clamp,log} from './util.js?v=world-main-merge-1';
import {isLiuClan} from './dynasty.js?v=world-main-merge-1';

const eligiblePrince=(s,id,region)=>{const person=s.persons[id];return !!(person?.alive&&person.faction==='han'&&person.fief===region&&person.role==='prince'&&isLiuClan(s,id))};
const courtPrince=(s,region)=>Object.values(s.persons).find(person=>eligiblePrince(s,person.id,region))?.id||null;

export function ensurePrincelyKingdoms(s){
 s.princelyKingdoms||={};
 for(const site of s.regions.filter(region=>region.kind==='kingdom'&&region.owner==='han')){
  const known=courtPrince(s,site.id),entry=s.princelyKingdoms[site.id];
  if(!entry){s.princelyKingdoms[site.id]={region:site.id,princeId:known,imperialCourt:'han',householdTreasury:0,loyalty:known?clamp(s.persons[known].loyalty??site.loyalty):null,recorded:{year:s.year,month:s.month},militaryCommand:'imperial',foreignRelations:'imperial'};continue}
  entry.princeId=eligiblePrince(s,entry.princeId,site.id)?entry.princeId:known;
  entry.imperialCourt='han';entry.militaryCommand='imperial';entry.foreignRelations='imperial';
  entry.householdTreasury=Math.max(0,Number(entry.householdTreasury)||0);
  entry.loyalty=entry.princeId?clamp(Number.isFinite(entry.loyalty)?entry.loyalty:s.persons[entry.princeId].loyalty??site.loyalty):null;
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
  if(!entry.princeId)continue;
  const grant=Math.min(2,Math.max(0,Math.round(site.tax*(0.4+site.loyalty/150)*0.12)));
  if(grant>0&&s.factions.han.treasury>=grant){s.factions.han.treasury-=grant;entry.householdTreasury+=grant}
  // Royal loyalty responds to the health of its own fief, independently of
  // the centrally appointed chancellor's competence.
  const drift=site.loyalty<45?-1:site.loyalty>75?1:0;
  entry.loyalty=clamp(entry.loyalty+drift);
 }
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
