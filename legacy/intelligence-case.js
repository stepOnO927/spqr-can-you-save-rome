import {claimReward} from './legacy-core.js?v=20261213';

export const HARBOR_DOSSIER='harbor-seal';
export const HARBOR_COSTS={registry:20,informant:30,corroboration:15};
const verdictEffects={
 audit:{checked:{people:3,reputation:3,corruption:-3},unchecked:{people:1,reputation:-2,corruption:-1}},
 accuse:{checked:{people:4,aristocrats:-3,reputation:-1},unchecked:{people:2,aristocrats:-4,reputation:-5}},
 close:{checked:{aristocrats:2,people:-3,reputation:-3,corruption:2},unchecked:{aristocrats:2,people:-2,reputation:1,corruption:2}}
};
const now=()=>new Date().toISOString();
export function harborDossier(profile){return (profile.intelligenceDossiers||[]).find(item=>item?.id===HARBOR_DOSSIER)||null}

export function beginHarborDossier(profile,route){
 const cost=route==='registry'||route==='informant'?HARBOR_COSTS[route]:0;
 if(!profile.buildings?.includes('intelligence')||!cost||harborDossier(profile))return {ok:false,reason:'unavailable'};
 if(profile.coins<cost)return {ok:false,reason:'coins'};
 profile.coins-=cost;
 const dossier={id:HARBOR_DOSSIER,status:'open',route,startedAt:now(),evidence:[route==='registry'?'registry-copy':'dockhand-claim'],corroborated:false};
 (profile.intelligenceDossiers||=[]).push(dossier);
 return {ok:true,cost,dossier};
}

export function corroborateHarborDossier(profile){
 const dossier=harborDossier(profile);
 if(!dossier||dossier.status!=='open'||!Array.isArray(dossier.evidence)||dossier.corroborated||!profile.buildings?.includes('intelligence'))return {ok:false,reason:'unavailable'};
 if(profile.coins<HARBOR_COSTS.corroboration)return {ok:false,reason:'coins'};
 profile.coins-=HARBOR_COSTS.corroboration;
 dossier.corroborated=true;dossier.corroboratedAt=now();
 dossier.evidence.push(dossier.route==='registry'?'dockhand-claim':'registry-copy');
 return {ok:true,cost:HARBOR_COSTS.corroboration,dossier};
}

export function closeHarborDossier(profile,verdict){
 const dossier=harborDossier(profile),outcomes=Object.hasOwn(verdictEffects,verdict)?verdictEffects[verdict]:null;
 if(!dossier||dossier.status!=='open'||!outcomes||!profile.buildings?.includes('intelligence'))return {ok:false,reason:'unavailable'};
 const effects=outcomes[dossier.corroborated?'checked':'unchecked'];
 for(const [key,change] of Object.entries(effects))profile.politics[key]=Math.max(0,Math.min(100,(profile.politics[key]||0)+change));
 dossier.status='closed';dossier.verdict=verdict;dossier.closedAt=now();dossier.effects={...effects};
 const awarded=claimReward(profile,`dossier:${HARBOR_DOSSIER}`,50);
 dossier.coinsClaimed=awarded?50:0;
 profile.collectibles||=[];
 if(!profile.collectibles.includes('harbor-seal-dossier'))profile.collectibles.push('harbor-seal-dossier');
 return {ok:true,coins:dossier.coinsClaimed,dossier};
}

export const COURIER_CASE='harbor-courier';
export const COURIER_FEE=10;
export const agents={
 clerk:{
  name:['Tertia · copyist','特尔提娅 · 抄写员'],
  access:['Knows the fee register. Her employer holds the collection contract.','熟悉收费簿，雇主正是承包征费的商人。'],
  report:['Two slips share the same invoice number and amount. The second bears a dispatch mark. No second payment appears in the ledger.','两张凭条编号和金额相同，第二张有发件记号。账上只记过一笔收款。']
 },
 boatman:{
  name:['Felix · ferryman','费利克斯 · 渡船人'],
  access:['Carries the night dispatches. He cannot read the accounts.','负责运送夜间公文，不识账目。'],
  report:['A courier boarded with one purse and two tablets. He handed one tablet to the quay guard and took the other upriver. The purse stayed tied.','信使带一只钱袋和两块蜡板上船。一块交给码头守卫，一块带往上游。钱袋一直扎着口。']
 }
};
export const courierRulings={
 trace:['Follow the documents','追查文书去向'],
 money:['Accuse the courier of taking a second fee','指控信使重复收费'],
 seal:['Protect the sources and seal the file','保护线人并封卷']
};
export const courierFile=p=>p.intelligenceDossiers?.find(d=>d?.id===COURIER_CASE);
export function investigateCourier(p,action){
 const parent=harborDossier(p),file=courierFile(p);
 if(!p.buildings?.includes('intelligence')||parent?.status!=='closed'||typeof action!=='string')return false;
 if(!file){
  if(!Object.hasOwn(agents,action))return false;
  p.intelligenceDossiers.push({id:COURIER_CASE,status:'open',first:action,startedAt:now(),publicInquiry:parent.verdict==='accuse'});
  return true;
 }
 if(file.status!=='open'||!Object.hasOwn(agents,file.first))return false;
 if(action==='compare'){
  if(file.comparedAt||!Number.isFinite(p.coins)||p.coins<COURIER_FEE)return false;
  p.coins-=COURIER_FEE;
  file.comparedAt=now();
  return true;
 }
 if(!Object.hasOwn(courierRulings,action))return false;
 // A purse is not a second payment. Only the clerk saw the dispatch mark.
 const paper=file.first==='clerk'||!!file.comparedAt;
 const effects=action==='trace'?
  (paper?{corruption:file.comparedAt?-4:-2,reputation:2}:{reputation:-1}):
  action==='money'?{people:1,reputation:file.publicInquiry?-5:-3}:
  {reputation:1,corruption:1};
 file.effects={};
 for(const [key,value] of Object.entries(effects)){
  const before=p.politics[key];
  p.politics[key]=Math.max(0,Math.min(100,before+value));
  file.effects[key]=p.politics[key]-before;
 }
 Object.assign(file,{status:'closed',verdict:action,closedAt:now()});
 return true;
}
