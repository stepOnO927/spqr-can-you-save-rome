import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {AGREEMENT_TYPES,activeAgreement,proposeAgreement,terminateAgreement,visibleAgreements} from '../agreements.js?v=world-main-merge-1';
import {validPlayableCampaign} from '../local-campaign-save.js';
import {SUBJECT_TYPES,subjectRelation} from '../suzerainty.js?v=world-main-merge-1';
import {militaryAccessStatus} from '../border-access.js?v=world-main-merge-1';

const types=Object.keys(AGREEMENT_TYPES);
const actor='caesar',partner='egypt';
const fresh=()=>{
 const s=newGame(actor);
 s.wars=[[actor,'senate']];
 s.relations['caesar:egypt']=85;
 // A real named local ruler and stationary foreign garrison are required
 // for the puppet case. Reuse a field army without changing control.
 s.armies.find(a=>a.owner===actor).region='egypt';
 return s;
};
const signature=s=>s.regions.map(r=>[r.id,r.owner,r.legalSovereign]);
const reload=s=>{
 const raw=JSON.parse(JSON.stringify(s));
 assert.ok(validPlayableCampaign(raw));
 const copy=upgradeSave(raw);
 assert.deepEqual(signature(copy),signature(s));
 return copy;
};
const options=type=>type==='neutrality'?{enemy:'senate'}:type==='military_access'?
 {access:{permittedParty:actor,permittedTerritories:['egypt']}}:{};
const propose=(s,type,opts=options(type))=>proposeAgreement(s,actor,partner,type,opts);
const active=(s,type)=>activeAgreement(s,actor,partner,type);

for(const first of types){
 test('treaty lifecycle / '+first+' / refusal, cost, secrecy, breach, mutual release and expiry',()=>{
  const s=fresh(),def=AGREEMENT_TYPES[first],money=s.factions[actor].treasury;
  const rejected=structuredClone(s);
  rejected.relations['caesar:egypt']=-100;
  assert.equal(propose(rejected,first).ok,false);
  assert.equal(rejected.factions[actor].treasury,money);
  assert.ok(!active(rejected,first));
  const broke=structuredClone(s);
  broke.factions[actor].treasury=def.cost-1;
  assert.equal(propose(broke,first).ok,false);
  const fighting=structuredClone(s);
  fighting.wars.push([actor,partner]);
  assert.equal(propose(fighting,first).ok,false);
  const secret=structuredClone(s);
  const hidden=propose(secret,first,{...options(first),secret:true});
  assert.equal(hidden.ok,!SUBJECT_TYPES.includes(first));
  if(hidden.ok)assert.ok(!visibleAgreements(reload(secret),'armenia').some(t=>t.id===hidden.agreement.id));
  const deal=propose(s,first);
  assert.ok(deal.ok,first+' '+deal.reason);
  const id=deal.agreement.id;
  assert.equal(s.factions[actor].treasury,money-def.cost);
  assert.equal(active(reload(s),first)?.id,id);
  if(SUBJECT_TYPES.includes(first))assert.equal(subjectRelation(s,partner)?.id,id);
  if(first==='military_access'){
   assert.ok(militaryAccessStatus(s,actor,'egypt',partner).allowed);
   assert.ok(!militaryAccessStatus(s,actor,'egyptUpper',partner).allowed);
  }
  for(const mutual of [true,false]){
   const copy=reload(s),before=copy.diplomaticCredibility[actor]??100;
   assert.equal(terminateAgreement(copy,id,'armenia').ok,false);
   assert.equal(terminateAgreement(copy,id,actor,{mutual}).ok,true);
   assert.equal(copy.diplomaticCredibility[actor]??100,before-(mutual?0:deal.agreement.breachPenalty));
   assert.ok(!active(reload(copy),first));
  }
  const last=deal.agreement.expiresAt;
  for(const offset of [-1,0]){
   const at=last+offset;
   s.year=Math.floor((at-1)/12);s.month=at-s.year*12;
   assert.equal(!!active(s,first),offset<0);
  }
 });
 test('treaty combinations / '+first+' then every registered agreement',()=>{
  const start=fresh(),initial=signature(start);
  assert.ok(propose(start,first).ok);
  for(const second of types){
   const s=structuredClone(start),money=s.factions[actor].treasury;
   const outcome=propose(s,second);
   const incompatible=first===second||SUBJECT_TYPES.includes(first)&&SUBJECT_TYPES.includes(second)||
    [first,second].includes('neutrality')&&[first,second].some(t=>['military_access','offensive','defensive'].includes(t));
   assert.equal(outcome.ok,!incompatible,first+' / '+second);
   assert.equal(s.factions[actor].treasury,money-(outcome.ok?AGREEMENT_TYPES[second].cost:0));
   assert.deepEqual(signature(s),initial);
   const restored=reload(s);
   assert.equal(active(restored,first)?.id,active(start,first).id);
   if(first!==second)assert.equal(!!active(restored,second),outcome.ok);
   if(first!==second)assert.equal(!!active(s,second),outcome.ok);
   assert.equal(s.agreements.filter(t=>t.status==='active'&&t.parties.includes(actor)&&t.parties.includes(partner)).length,outcome.ok?2:1);
  }
 });
}
