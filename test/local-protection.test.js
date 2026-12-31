import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectState} from '../inspector-diagnostics.js?v=world-main-merge-1';
import {newGame,tick,upgradeSave} from '../engine.js';
import {configureStartingDifficulty} from '../difficulty.js';
import {playableLocalCities,startLocalCampaign,localCampaignCity,localProtectionOffer,localIndependenceOffer,advanceLocalCampaign} from '../local-campaign.js';
import {localCouncilHtml} from '../local-campaign-ui.js';
import {advanceLocalEntities,localEntity,localTradeOpen,besiegeLocalEntity} from '../local-polities.js';
import {validPlayableCampaign} from '../local-campaign-save.js';
import {localProtection,protectionSummary,settleLocalProtection,signLocalProtection} from '../local-protection.js';
function start(){
 const s=configureStartingDifficulty(newGame('caesar'),'standard',false,{localSeed:2});
 const city=playableLocalCities(s).find(e=>e.procedural);
 const owner=s.regions.find(r=>r.id===city.theater).owner;
 startLocalCampaign(s,city.id);return {s,city,owner,host:s.factions[owner]};
}

const reload=s=>upgradeSave(JSON.parse(JSON.stringify(s)));
function negotiated(plan='grain'){
 const row=start(),{s,city,owner}=row;
 assert.ok(localProtectionOffer(s,plan));
 assert.equal(localProtectionOffer(s),false);
 for(let i=0;i<3;i++)tick(s);
 assert.equal(city.overlord,owner);
 return row;
}

test('a city can negotiate a provisioned charter through ordinary turns and save its December receipts',()=>{
 let {s,city,owner}=negotiated();
 const p=localProtection(s,city);
 assert.equal(p.subject,city.id);assert.equal(p.protector,owner);
 assert.equal(p.established,-49*12+4);assert.equal(p.basis,'city_petition');
 assert.equal(p.access,'site_only');assert.equal(p.military,'no_levy');
 assert.equal(p.commerce,'separate_agreement');assert.equal(p.internal,'self_governing');
 assert.equal(p.diplomacy,'independent');assert.equal(p.tribute,2);assert.equal(p.grain,2);
 assert.ok(!city.tradeRights?.[owner]);
 assert.match(localCouncilHtml(s),/only on delivery of 2 food/);
 assert.match(localCouncilHtml(s,'zh'),/收到2粮/);
 for(let i=0;i<8;i++){
  tick(s);assert.ok(validPlayableCampaign(s));s=reload(s);
 }
 city=localCampaignCity(s);
 assert.deepEqual(city.protection.lastSettlement,{year:-49,status:'paid',paid:2,food:2});
 assert.equal(city.controller,city.id);assert.equal(city.legalSovereign,city.id);
 assert.equal(s.factions[city.id].treasury,city.treasury);
 assert.equal(s.factions[city.id].food,city.food);
 assert.equal(city.protection.loyalty,p.loyalty+4);
 assert.equal(city.protection.independence,p.independence-4);
 assert.match(localCouncilHtml(s),/tribute 2 · grain 2/);
});

test('annual charter payments conserve resources and cannot be collected again after reload',()=>{
 for(const plan of ['ordinary','grain']){
  const {s,city,host}=negotiated(plan);s.month=12;
  const funds=host.treasury+city.treasury,food=host.food+city.food;
  const fee=host.treasury,stores=host.food;
  settleLocalProtection(s,city,localTradeOpen);
  assert.equal(host.treasury-fee,plan==='ordinary'?1:2);
  assert.equal(stores-host.food,plan==='ordinary'?0:2);
  assert.equal(host.treasury+city.treasury,funds);
  assert.equal(host.food+city.food,food);
  const loaded=reload(s),copy=localCampaignCity(loaded),before=structuredClone(loaded);
  settleLocalProtection(loaded,copy,localTradeOpen);assert.deepEqual(loaded,before);
 }
});

test('the grain clause cannot spend the protector reserve or bypass a closed commercial route',()=>{
 for(const mode of ['reserve','closed','empty','siege','poor']){
  const {s,city,host}=negotiated();s.month=12;
  if(mode==='reserve')host.food=9;
  if(mode==='empty')city.treasury=0;
  if(mode==='poor')city.treasury=1;
  if(mode==='siege')city.siege={};
  const before=host.treasury,food=host.food;
  settleLocalProtection(s,city,()=>mode!=='closed');
  const {paid,status}=city.protection.lastSettlement;
  assert.equal(paid,['empty','siege'].includes(mode)?0:1);
  assert.equal(status,({empty:'unfunded',siege:'suspended',poor:'paid'})[mode]||'undelivered');
  assert.equal(host.treasury,before+paid);assert.equal(host.food,food);
  assert.ok(city.treasury>=0);
 }
});

test('a failed delivery can support an independence petition but cannot bypass the host vote',()=>{
 for(const delivered of [true,false]){
  const {s,city,owner}=negotiated();s.month=12;
  settleLocalProtection(s,city,()=>delivered);
  s.relations[[city.id,owner].sort().join(':')]=21;
  s.factions[city.id].stability=65;
  assert.ok(localIndependenceOffer(s));assert.equal(city.overlord,owner);
  for(let i=1;i<=2;i++){s.year=-48;s.month=i;advanceLocalCampaign(s)}
  assert.equal(city.overlord,delivered?owner:null);
  if(!delivered){
   assert.equal(city.lastProtectorateEnd.reason,'release');assert.ok(!city.protection);
   assert.equal(localProtection(s,city),null);
  }
 }
});

test('only signatories see the terms and only the city sees its own political pressure',()=>{
 const {s,city,owner}=negotiated();
 assert.match(protectionSummary(s,city,false),/independence pressure/);
 s.player=owner;
 assert.match(protectionSummary(s,city,true),/地方自治/);
 assert.doesNotMatch(protectionSummary(s,city,false),/loyalty|pressure/);
 s.player='egypt';assert.equal(protectionSummary(s,city,true),'');
});

test('an old protector link keeps its original obligation and unknown start date',()=>{
 const {s,city,owner}=start();city.overlord=owner;
 assert.ok(validPlayableCampaign(s));
 assert.match(protectionSummary(s,city,false),/Date unrecorded/);
 s.month=12;advanceLocalEntities(s);
 assert.equal(city.protection.established,null);assert.equal(city.protection.lastSettlement.paid,1);
 const loaded=reload(s);assert.equal(localCampaignCity(loaded).protection.basis,'legacy');
 s.wars.push([owner,city.id]);advanceLocalEntities(s);
 assert.equal(city.overlord,null);assert.ok(!city.protection);
 assert.equal(city.lastProtectorateEnd.reason,'war');
});

test('December signatures do not levy tribute retrospectively and a fallen city loses protection',()=>{
 const s=newGame('caesar'),city=localEntity(s,'massilia');
 s.month=12;signLocalProtection(s,city,'senate','protector_offer');
 advanceLocalEntities(s);assert.equal(city.protection.lastSettlement,null);
 assert.ok(besiegeLocalEntity(s,city.id,'viii').ok);
 for(let i=0;i<3;i++)advanceLocalEntities(s);
 assert.equal(city.controller,'caesar');assert.equal(city.overlord,null);assert.ok(!city.protection);
 assert.equal(city.lastProtectorateEnd.reason,'conquest');
});

test('a hungry autonomous court seeks the grain clause only from a provisioned host',()=>{
 for(const [stock,reserve,plan] of [[3,30,'grain'],[20,30,'ordinary'],[3,9,'ordinary']]){
  const s=configureStartingDifficulty(newGame('caesar'),'expert',false,{localSeed:8});
  const site=s.regions.flatMap(r=>r.localEntities||[]).find(e=>e.procedural&&['city_state','microstate','tribe'].includes(e.type));
  const region=s.regions.find(r=>r.id===site.theater),host='senate';
  region.owner=host;site.treasury=20;site.strategy=5;
  Object.assign(s.factions[host],{stability:80,treasury:100,food:30});
  s.localDiscovery[host][site.id]={level:3,year:s.year,month:s.month,source:'frontier'};
  s.armies=s.armies.filter(a=>a.region!==region.id);s.armies.push({id:'border-threat',owner:'egypt',region:site.theater,men:site.militia+10000,move:null});
  s.wars=[[host,'egypt']];
  for(s.month=4;s.month<=7;s.month++){site.food=stock;if(s.month===7)s.factions.senate.food=reserve;advanceLocalEntities(s)}
  assert.equal(site.protection?.basis,'frontier_petition');
  assert.equal(site.protection.plan,plan);
  assert.equal(protectionSummary(s,site,false),'');
  assert.equal(site.legalSovereign,site.id);
  assert.equal(localEntity(reload(s),site.id).protection.plan,plan);
 }
});

test('a protector may refuse a grain request and edited terms cannot create a future receipt',()=>{
 const {s,city,host}=start();
 assert.equal(localProtectionOffer(s,'unknown'),false);
 assert.ok(localProtectionOffer(s,'grain'));
 const bad=structuredClone(s);bad.localCampaign.protectionOffer.plan='unknown';
 assert.equal(validPlayableCampaign(bad),false);
 host.food=9;
 for(let i=0;i<3;i++)advanceLocalCampaign(s);
 assert.equal(city.overlord,null);
 const active=negotiated();active.s.month=12;settleLocalProtection(active.s,active.city,localTradeOpen);
 for(const alter of [p=>p.protector='egypt',p=>p.subject='massilia',p=>p.basis='legacy',p=>p.established+=12,p=>p.plan='ordinary',p=>p.loyalty=101,p=>p.independence=-1,p=>p.lastSettlement.paid=0,p=>p.lastSettlement.year++]){
  const copy=structuredClone(active.s);alter(localCampaignCity(copy).protection);
  assert.equal(validPlayableCampaign(copy),false);
  assert.ok(inspectState(copy).some(x=>x.code==='invalid-local-protection'));
  assert.throws(()=>reload(copy),/Invalid local protection/);
 }
});
