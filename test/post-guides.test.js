import test from 'node:test';
import assert from 'node:assert/strict';
import {postGuideScenario} from '../tools/post-guide-scenario.mjs';
import {tick,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {terminateAgreement} from '../agreements.js?v=world-main-merge-1';
import {validPlayableCampaign} from '../local-campaign-save.js';
import {localDiscoveryLevel} from '../local-discovery.js?v=world-main-merge-1';
import {setBorderPolicy} from '../border-access.js?v=world-main-merge-1';
import {quoteLocalGuide,requestLocalGuide,considerPostGuides} from '../local-guides.js';

const source='generated:africa',dest='numidia',lead='generated:numidia';
const site=s=>s.regions.find(r=>r.id==='africa').localEntities.find(e=>e.id===source);
const guard=s=>s.armies.find(a=>a.id==='xiii');
const mission=s=>s.world.localGuideMissions.find(m=>m.actor==='caesar');
const level=s=>localDiscoveryLevel(s,'caesar',lead);
function reload(s){
 const raw=JSON.parse(JSON.stringify(s));
 assert.equal(validPlayableCampaign(raw),true);
 const restored=upgradeSave(raw);
 assert.equal(validPlayableCampaign(restored),true);
 return restored;
}

test('a garrison pays one local ration for one delayed private lead across a land border',()=>{
 let s=postGuideScenario();
 const before=s.factions.caesar.treasury;
 const observer=structuredClone(s.localDiscovery.senate[lead]);
 assert.equal(level(s),0);
 assert.equal(quoteLocalGuide(s,source,'sicilia').reason,'route');
 const q=requestLocalGuide(s,source,dest);
 assert.deepEqual([q.cost,q.months,q.postFood],[4,2,1]);
 assert.equal(requestLocalGuide(s,source,dest).reason,'pending');
 assert.deepEqual([site(s).foothold.stockFood,s.factions.caesar.treasury],[9,before-q.cost]);
 tick(s);s=reload(s);
 assert.equal(level(s),0);
 tick(s);s=reload(s);
 assert.deepEqual([mission(s).status,mission(s).found,level(s)],['complete',lead,1]);
 assert.deepEqual(s.localDiscovery.senate[lead],observer);
 assert.equal(site(s).controller,source);
});

test('the quote cannot read a hidden destination or spend from a blocked or unstaffed post',()=>{
 const s=postGuideScenario();
 delete s.controlKnowledge.caesar.numidia;
 const b=structuredClone(s);
 Object.assign(b.regions.find(r=>r.id===dest),{owner:'egypt',localEntities:[]});
 setBorderPolicy(b,'egypt','civilian','closed');
 assert.deepEqual(quoteLocalGuide(s,source,dest),quoteLocalGuide(b,source,dest));
 for(const [change,reason] of [
  [s=>guard(s).men=999,'guard'],[s=>guard(s).move={to:'sicilia'},'guard'],
  [s=>site(s).foothold.stockFood=0,'rations'],[s=>site(s).foothold.level=0,'source'],
  [s=>site(s).access.caesar=s.year*12+s.month,'route_cut'],[s=>setBorderPolicy(s,'senate','civilian','closed'),'access']
 ]){
  const copy=structuredClone(s);change(copy);
  assert.equal(requestLocalGuide(copy,source,dest).reason,reason);
  assert.equal(copy.factions.caesar.treasury,s.factions.caesar.treasury);
 }
});

test('withdrawal, a revoked permit, a lost post or closure prevent delivery even after reload',()=>{
 for(const cut of [
  s=>guard(s).region='sicilia',s=>site(s).foothold=null,
  s=>setBorderPolicy(s,'numidia','civilian','closed'),
  s=>assert.ok(terminateAgreement(s,s.agreements.find(a=>a.type==='military_access').id,'senate',{mutual:true}).ok)
 ]){
  let s=postGuideScenario();
  assert.ok(requestLocalGuide(s,source,dest).ok);
  cut(s);tick(s);s=reload(s);
  guard(s).region='africa';
  tick(s);
  assert.deepEqual([mission(s).status,level(s)],['no_reply',0]);
  reload(s);
 }
});

test('invalid provisions, source and elapsed time fail save checks',()=>{
 const s=postGuideScenario();
 requestLocalGuide(s,source,dest);
 for(const patch of [{postFood:0},{postFood:true},{remaining:1},{source:lead},{interrupted:'yes'}]){
  const copy=structuredClone(s);Object.assign(mission(copy),patch);
  assert.equal(validPlayableCampaign(copy),false);
 }
});

test('AI uses a guide and a separate introduction before addressing the unknown tribe',()=>{
 let s=postGuideScenario('senate');
 for(let month=1;month<=5;month++){
  tick(s);s=reload(s);
  assert.equal(mission(s).status,month<3?'pending':'complete');
  assert.equal(level(s),month<3?0:month<5?1:3);
  assert.equal(s.world.neighborIntroductions?.find(m=>m.actor==='caesar')?.status,month<3?undefined:month<5?'pending':'complete');
 }
 assert.equal(s.localDiscovery.caesar[lead].source,'neighbor_introduction');
 assert.equal(s.world.localGuideMissions.filter(m=>m.actor==='caesar').length,1);
});

test('AI budgets guard rations, avoids inbound armies and cannot see whether a trip will pay off',()=>{
 const s=postGuideScenario('senate');
 const empty=structuredClone(s);
 empty.regions.find(r=>r.id===dest).localEntities=[];
 for(const change of [
  s=>s.difficulty='normal',s=>s.factions.caesar.treasury=40,s=>site(s).foothold.stockFood=6,
  s=>s.armies.find(a=>a.id==='viii').move={to:'africa'}
 ]){
  const copy=structuredClone(s);change(copy);
  assert.equal(considerPostGuides(copy,'caesar'),undefined);
 }
 for(const world of [s,empty])assert.equal(considerPostGuides(world,'caesar'),'guide');
 assert.deepEqual(mission(s),mission(empty));
});
