import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,tick,upgradeSave,surveyPostOpportunity} from '../engine.js?v=world-main-merge-1';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {validPlayableCampaign} from '../local-campaign-save.js';
import {inspectState} from '../inspector-diagnostics.js?v=world-main-merge-1';
import {localDiscoveryLevel} from '../local-discovery.js?v=world-main-merge-1';
import {transferFieldCommand} from '../expedition-supply.js';
import {terminateAgreement} from '../agreements.js?v=world-main-merge-1';
import {setBorderPolicy} from '../border-access.js?v=world-main-merge-1';
import {considerPostGuides} from '../local-guides.js';
import {quoteNeighborIntroduction,advanceNeighborIntroductions} from '../neighbor-introductions.js';

const open=(seed=41)=>configureStartingDifficulty(newGame('senate',{eurasia:true,seed}),'expert',false,{localSeed:seed});
const theater=(s,id)=>s.regions.find(r=>r.id===id);
const place=s=>theater(s,'syria').localEntities.find(e=>e.id==='generated:syria:emesa-vicinity');
const force=s=>s.armies.find(a=>a.owner==='egypt'&&a.detachment);
const donor=s=>s.armies.find(a=>a.owner==='egypt'&&!a.detachment);
const paper=s=>s.world.agreementLetters?.find(l=>l.actor==='egypt'&&l.type==='military_access');
const guide=s=>s.world.localGuideMissions?.find(m=>m.actor==='egypt');
const letter=s=>s.world.neighborIntroductions?.find(m=>m.actor==='egypt');
const step=s=>tick(s,{autoplayPlayer:true});
function advance(months,seed){
 const s=open(seed);
 for(let i=0;i<months;i++)step(s);
 return s;
}
function reload(s){
 const raw=JSON.parse(JSON.stringify(s));
 assert.ok(validPlayableCampaign(raw));
 const state=upgradeSave(raw);
 assert.ok(validPlayableCampaign(state));
 assert.ok(!inspectState(state).some(i=>i.severity==='error'||i.code==='invalid-forward-post'));
 return state;
}

test('an ordinary opening funds a real Egyptian survey station, verifies a lead and packs for the return',()=>{
 let s=open();
 assert.ok(!place(s).foothold&&!place(s).access.egypt&&!paper(s));
 const men=donor(s).men,stores=donor(s).provisions;
 for(let month=1;month<=26;month++){
  step(s);s=reload(s);
  const site=place(s),guard=force(s),base=site.foothold;
  assert.equal(theater(s,'syria').owner,'senate');
  assert.equal(site.controller,site.id);
  assert.equal(site.legalSovereign,site.id);
  if(month===1)assert.equal(site.pending.actor,'egypt');
  if(month===3)assert.ok(site.access.egypt>s.year*12+s.month);
  if(month===6)assert.equal(paper(s).status,'pending');
  if(month<10)assert.ok(!guard);
  if(month===10){
   assert.equal(paper(s).status,'accepted');
   assert.deepEqual(paper(s).access.permittedTerritories,['syria']);
   assert.equal(guard.expedition.surveyPost,'anatolia');
   assert.equal(guard.expedition.postSource,donor(s).id);
   assert.equal(guard.men+donor(s).men,men);
   assert.equal(guard.provisions+donor(s).provisions,stores);
   assert.deepEqual([guard.men,guard.provisions,guard.move.provisionCost],[1250,3,4]);
  }
  if(month===14)assert.ok(base.project&&base.level===0);
  if(month===15||month===16){
   assert.deepEqual([base.stockFood,base.shipments[0].food],[0,12]);
   assert.ok(!guide(s));
  }
  if(month===17){
   assert.equal(guard.provisions,4);
   assert.deepEqual([guide(s).origin,guide(s).destination,guide(s).cost,guide(s).postFood],['syria','anatolia',5,1]);
   assert.equal(base.stockFood,4);
  }
  if(month===20){
   assert.equal(guide(s).status,'complete');
   assert.equal(localDiscoveryLevel(s,'egypt',guide(s).found),2);
   assert.equal(letter(s).status,'pending');
  }
  if(month===22){
   assert.equal(letter(s).status,'complete');
   assert.equal(letter(s).found,guide(s).found);
   assert.equal(localDiscoveryLevel(s,'egypt',guide(s).found),3);
   assert.equal(guard.move.to,'egypt');
   assert.equal(guard.provisions,guard.move.provisionCost);
   assert.ok(!base);
  }
  if(month===26){
   assert.equal(guard.region,'egypt');
   assert.equal(guard.provisions,0);
   assert.ok(!guard.expedition?.surveyPost);
  }
 }
});

test('the survey planner uses known markets, real home reserves and no hidden destination roster',()=>{
 const s=open();
 const plan=state=>surveyPostOpportunity(state,'egypt');
 const copy=structuredClone(s);
 theater(copy,'anatolia').localEntities=[];
 assert.equal(plan(s).surveyPost,'anatolia');
 assert.equal(plan(s).site.id,plan(copy).site.id);
 for(const change of [
  x=>x.difficulty='standard',x=>x.wars.push(['egypt','parthia']),
  x=>x.factions.egypt.treasury=20,x=>donor(x).men=3999,
  x=>setBorderPolicy(x,'senate','commercial','closed'),
  x=>delete x.localDiscovery.egypt[place(x).id],
  x=>x.borderIncidents=[{attacker:'egypt',defender:'senate',status:'protested'}]
 ]){
  const state=structuredClone(s);change(state);
  assert.equal(plan(state),null);
 }
});

test('one missing month in either lease or host permit rules out a candidate even when the camp could be built',()=>{
 const s=advance(9);
 const active=advance(10).agreements.find(t=>t.type==='military_access'&&t.parties.includes('egypt')&&t.parties.includes('senate'));
 const now=s.year*12+s.month;
 const candidate=state=>surveyPostOpportunity(state,'egypt');
 for(const mode of ['lease','permit']){
  const copy=structuredClone(s);
  const host={...active,expiresAt:now+17};
  copy.agreements.push(host);
  place(copy).access.egypt=now+17;
  assert.equal(candidate(copy)?.site.id,place(copy).id);
  if(mode==='lease')place(copy).access.egypt--;
  else host.expiresAt--;
  assert.notEqual(candidate(copy)?.site.id,place(copy).id);
 }
 // The ordinary reply arrives next month. Losing one month before then
 // must also prevent a launch to that station when the courier returns.
 place(s).access.egypt--;
 step(s);
 assert.notEqual(force(s)?.expedition?.localObjectiveId,place(s).id);
});

test('expiring permissions, reassignment and forged roads cannot sustain an overseas station',()=>{
 const s=advance(16);
 for(const patch of [{surveyPost:'gaul'},{surveyPost:'egypt'},{forwardPost:'parthia'},{postSource:null},{southernPost:true}]){
  const bad=structuredClone(s);
  Object.assign(force(bad).expedition,patch);
  assert.equal(validPlayableCampaign(bad),false);
  assert.ok(inspectState(bad).some(i=>i.code==='invalid-forward-post'));
 }
 const reassigned=structuredClone(s),detail=force(reassigned);
 transferFieldCommand(detail,'senate');
 assert.ok(!detail.expedition?.surveyPost&&!detail.expedition?.postSource);
 for(const mode of ['revoked','expired','war','bankrupt']){
  const state=reload(s);
  if(mode==='revoked'){
   const treaty=state.agreements.find(t=>t.type==='military_access'&&t.parties.includes('egypt')&&t.parties.includes('senate'));
   assert.ok(terminateAgreement(state,treaty.id,'senate',{mutual:true}).ok);
  }else if(mode==='expired')place(state).access.egypt=state.year*12+state.month+1;
  else if(mode==='war')state.wars.push(['egypt','parthia']);
  else state.factions.egypt.treasury=0;
  step(state);
  assert.ok(!place(state).foothold,mode);
  assert.ok(!guide(state),mode);
  reload(state);
 }
});

test('a guide follow-up prefers the delivered lead even when a random introduction would name another place',()=>{
 const s=advance(20),m=guide(s);
 const other=theater(s,'anatolia').localEntities.find(e=>e.type==='village'&&e.id!==m.found);
 assert.ok(other);
 const q=structuredClone(s);
 q.world.neighborIntroductions=[];
 assert.equal(quoteNeighborIntroduction(q,m.source,m.destination,'egypt').guided,true);
 guide(q).actor='parthia';
 assert.ok(!quoteNeighborIntroduction(q,m.source,m.destination,'egypt').guided);
 for(const seed of [1,3456,98765]){
  const state=structuredClone(s);state.world.intelSeed=seed;
  advanceNeighborIntroductions(state);advanceNeighborIntroductions(state);
  assert.equal(letter(state).found,m.found);
  assert.equal(localDiscoveryLevel(state,'egypt',other.id),0);
 }
});

test('a retreating survey buys a real Syrian market batch only for the uncovered march',()=>{
 for(const seed of [8,13,14]){
  let s=open(seed);
  for(const id of ['egypt','parthia','galatia','mauretania'])s.factions[id].treasury=160;
  const depart=seed===13?16:17;
  const guard=()=>s.armies.find(a=>a.detachment&&a.owner==='parthia');
  for(let month=1;month<depart;month++)step(s);
  s=reload(s);
  assert.equal(guard().region,'syria');
  assert.ok(!guard().fieldRations);
  const noStock=structuredClone(s);
  noStock.markets.regions.syria.goods.provisions.stock=0;
  step(noStock);
  const empty=noStock.armies.find(a=>a.detachment&&a.owner==='parthia');
  assert.equal(empty.move.to,'parthia');
  assert.equal(empty.fieldRations??0,0);
  step(s);
  assert.equal(guard().move.to,'parthia');
  assert.equal(guard().move.provisionCost,seed===13?4:10);
  assert.equal(guard().provisions,seed===13?0:4);
  assert.equal(guard().fieldRations,6000);
  assert.equal(guard().campPurchaseMonth,s.year*12+s.month);
  assert.equal(s.factions.parthia.treasury,noStock.factions.parthia.treasury-6);
  assert.equal(s.factions.senate.treasury,noStock.factions.senate.treasury+6);
  const travel=guard().move.remaining;
  for(let i=0;i<travel;i++){
   s=reload(s);step(s);
   assert.equal(guard().fieldRations+(guard().provisionsUsed??0),6000);
   if(seed!==13&&i<2)assert.equal(guard().fieldRations,6000);
  }
  assert.equal(guard().region,'parthia');
  assert.ok(!guard().journeyHistory.some(x=>x.kind==='desertion'));
 }
});

test('a second army still approaching the depot reserves its rations',()=>{
 const s=advance(16);
 place(s).foothold.stockFood=8;
 donor(s).move={to:'syria'};
 assert.equal(considerPostGuides(s,'egypt'),undefined);
 assert.ok(!guide(s));
});
