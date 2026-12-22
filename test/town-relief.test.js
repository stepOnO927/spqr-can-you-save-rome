import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,upgradeSave,tick,isWar,diplomacy} from '../engine.js?v=world-main-merge-1';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {localEntity,advanceLocalEntities,localSubmissionQuote,localSiegeQuote,localEntityRevenue} from '../local-polities.js?v=world-main-merge-1';
import {offerRelief,localTruce,considerRelief,reliefQuote} from '../town-relief.js';
import {transferTerritory} from '../territory.js';
import {districtPolicy,order,yieldQuote,advanceLiving,turn} from '../living.js';
import {receivedMail} from '../epistulae.js?v=world-main-merge-1';
import {validPlayableCampaign} from '../local-campaign-save.js';

function occupation(){
 const s=newGame('caesar');
 const r=s.regions.find(r=>r.id==='italiaN'),t=localEntity(s,'ariminum');
 assert.ok(transferTerritory(s,r.id,s.player).ok);
 t.seed=1;r.loyalty=38;
 return {s,r,t,f:s.factions.caesar};
}
function month(s){
 if(++s.month>12){s.month=1;s.year++}
 advanceLocalEntities(s);
}
const restore=s=>upgradeSave(JSON.parse(JSON.stringify(s)));
test('an unpopulated theater below 60 loyalty never corrupts next month tax revenue',()=>{
 const s=configureStartingDifficulty(newGame('caesar'),'travel',false,{localSeed:137});
 s.seed=137;s.world.intelSeed=137;
 const r=s.regions.find(r=>r.id==='hispaniaN');
 delete r.localEntities;r.loyalty=38;
 for(let i=0;i<16;i++){
  tick(s,{autoplayPlayer:true});
  for(const territory of s.regions)assert.ok(Number.isFinite(territory.loyalty),territory.id);
  for(const [id,f] of Object.entries(s.factions))assert.ok(Number.isFinite(f.treasury),id);
 }
});
test('a council accepts relief without ending a war, disarming, transferring title, or giving up control',()=>{
 const {s,r,t,f}=occupation(),treasury=f.treasury,food=f.food,stores=t.food,men=t.militia;
 const revenue=localEntityRevenue(s,'caesar'),army=s.armies.find(a=>a.id==='xiii');
 army.region=r.id;
 assert.ok(offerRelief(s,r,t).ok);
 assert.ok(!offerRelief(s,r,t).ok);
 assert.equal(f.treasury,treasury-2);assert.equal(f.food,food-4);
 assert.equal(localSubmissionQuote(s,t.id).reason,'municipal_truce');
 assert.equal(localSiegeQuote(s,t.id,army.id).reason,'municipal_truce');
 month(s);assert.equal(t.relief.status,'pending');assert.equal(t.food,stores);
 const saved=restore(s);month(saved);
 const town=localEntity(saved,t.id),region=saved.regions.find(a=>a.id===r.id);
 assert.ok(localTruce(saved,region,town));assert.ok(validPlayableCampaign(saved));
 assert.equal(town.food,stores+4);assert.equal(town.militia,men);
 assert.deepEqual([town.controller,town.legalSovereign,region.owner,region.legalSovereign],['senate','senate','caesar','senate']);
 assert.ok(isWar(saved,'caesar','senate'));
 assert.equal(localEntityRevenue(saved,'caesar'),revenue+1);
 assert.equal(localSubmissionQuote(saved,town.id).reason,'municipal_truce');
 assert.equal(localSiegeQuote(saved,town.id,army.id).reason,'municipal_truce');
 advanceLocalEntities(saved);assert.equal(town.food,stores+4);
 const reports=receivedMail(saved).filter(l=>l.context?.kind==='town_relief');
 assert.equal(reports.length,1);assert.deepEqual(reports[0].body.map(t=>/four food|四粮/.test(t)),[true,true]);
 for(let i=0;i<11;i++)month(saved);
 assert.ok(localTruce(saved,region,town));
 month(saved);assert.equal(town.relief.status,'expired');assert.equal(localTruce(saved,region,town),false);
 assert.equal(localEntityRevenue(saved,'caesar'),revenue);
 assert.ok(localSubmissionQuote(saved,town.id).ok);
 assert.equal(receivedMail(saved).filter(l=>l.context?.kind==='town_relief').length,2);
});
test('a refusal or an invalidated mission returns exactly four food once and never refunds couriers',()=>{
 for(const reason of ['refused','peace','control','recapture','war','siege']){
  const {s,r,t,f}=occupation(),gold=f.treasury,food=f.food,local=t.food;
  assert.ok(offerRelief(s,r,t).ok);month(s);
  if(reason==='refused')t.seed=1500;
  if(reason==='peace')s.wars=[];
  if(reason==='control')t.controller='caesar';
  if(reason==='recapture')for(const owner of ['senate','caesar'])assert.ok(transferTerritory(s,r.id,owner).ok);
  if(reason==='war')s.world.warGenerations={'caesar:senate':2};
  if(reason==='siege')t.siege={actor:'egypt',armyId:'none'};
  month(s);advanceLocalEntities(s);
  assert.equal(t.relief.status,reason==='refused'?'refused':'cancelled',reason);
  assert.deepEqual([f.treasury,f.food,t.food],[gold-2,food,local]);
  if(reason==='refused')assert.equal(reliefQuote(s,r,t).reason,'cooldown');
 }
});
test('the relief compact is local to one district and cannot be farmed by changing control',()=>{
 const {s,r,t}=occupation();
 assert.ok(offerRelief(s,r,t).ok);month(s);month(s);
 assert.equal(districtPolicy(s,r.id).limit,3);
 assert.equal(districtPolicy(s,'gaul').limit,4);
 const stores=t.food;
 for(const side of ['senate','caesar'])transferTerritory(s,r.id,side);
 assert.equal(localTruce(s,r,t),false);
 assert.equal(districtPolicy(s,r.id).limit,2);
 month(s);assert.equal(t.relief.status,'broken');assert.equal(t.food,stores);
});
test('unadministered districts cap crews and preserve local stocks before public projects resume',()=>{
 const {s,r}=occupation(),id=r.id,item=s.markets.regions[id].goods.iron;
 item.stock=9;item.consumption=2;
 assert.equal(yieldQuote(s,id,24,3).teams,2);
 assert.equal(order(s,'build',{id,i:0}),false);
 assert.ok(order(s,'collect',{id,g:24}));assert.equal(item.stock,8);
 assert.equal(order(s,'collect',{id,g:24}),false);
 r.administrativeStatus='administered';
 assert.equal(yieldQuote(s,id,24,3).teams,3);
 assert.ok(order(s,'collect',{id,g:24}));assert.equal(item.stock,6);
 assert.ok(order(s,'build',{id,i:0}));
 r.administrativeStatus='disputed';month(s);advanceLiving(s);
 assert.equal(s.living.works[0].left,4);assert.ok(s.living.works[0].halted);
 assert.equal(yieldQuote(s,id,24,3).teams,1);
});
test('a same-month recapture interrupts booked production, old unversioned jobs still settle',()=>{
 for(const legacy of [false,true]){
  const s=newGame(),f=s.factions.caesar,start=f.manpower;
  assert.ok(order(s,'work',{id:'gaul',g:24}));
  if(legacy)delete s.living.jobs[0].revision;
  else for(const side of ['senate','caesar'])transferTerritory(s,'gaul',side);
  const copy=restore(s);month(copy);advanceLiving(copy);advanceLiving(copy);
  assert.equal(copy.factions.caesar.manpower,start);
  assert.equal((copy.living.stock[24]||0)>0,legacy);
  assert.equal(copy.living.lesson.stage,legacy?'stock':'lost');
 }
});
test('a lost tutorial shipment can be retried and sold after recapture and reload',()=>{
 const s=newGame();
 assert.ok(order(s,'work',{id:'gaul',g:24}));
 for(const owner of ['senate','caesar'])transferTerritory(s,'gaul',owner);
 month(s);advanceLiving(s);
 assert.equal(s.living.lesson.stage,'lost');
 assert.ok(order(s,'work',{id:'gaul',g:24}));
 const copy=restore(s);
 assert.equal(copy.living.lesson.stage,'crew');
 month(copy);advanceLiving(copy);
 assert.equal(copy.living.lesson.stage,'stock');
 const before=copy.factions.caesar.treasury;
 assert.ok(order(copy,'sell',{g:24}));
 assert.equal(copy.living.lesson.stage,'sold');
 assert.equal(copy.living.lesson.cash,copy.factions.caesar.treasury-before);
 assert.equal(restore(copy).living.lesson.stage,'sold');
});
test('AI offers only funded terms, respects player turns and avoids duplicating a mission',()=>{
 const {s,r,t,f}=occupation();
 assert.ok(!considerRelief(s,'caesar'));
 s.difficulty='expert';const food=f.food;f.food=23;assert.ok(!considerRelief(s,'caesar'));
 f.food=food;assert.ok(considerRelief(s,'caesar'));
 assert.equal(r.localEntities.filter(x=>x.relief).length,1);
 const q=occupation();q.s.difficulty='expert';q.s.month=3;tick(q.s);
 assert.equal(q.t.relief,undefined);
 assert.equal(turn(s),t.relief.sent);
});
test('a general peace ends municipal negotiations before the save button is used',()=>{
 const {s,r,t,f}=occupation(),food=f.food;
 assert.ok(offerRelief(s,r,t).ok);
 assert.ok(diplomacy(s,'caesar','senate','peace',{acceptedTerms:true}));
 assert.equal(t.relief.status,'cancelled');
 assert.equal(f.food,food);
 assert.ok(validPlayableCampaign(s));assert.equal(localEntity(restore(s),t.id).relief.status,'cancelled');
});
test('an expert AI turn handles a town with no national seat through its own council',()=>{
 const s=newGame('senate');s.difficulty='expert';s.month=3;
 const r=s.regions.find(r=>r.id==='italiaN'),t=localEntity(s,'ariminum');
 for(const place of s.regions.filter(place=>place.owner==='senate'))transferTerritory(s,place.id,'caesar');
 for(const army of s.armies)if(army.owner==='caesar')army.region='gaul';
 for(const place of s.regions)place.loyalty=80;
 r.loyalty=25;s.factions.caesar.treasury=200;s.factions.caesar.food=120;
 tick(s);
 assert.ok(r.localEntities.some(e=>e.relief?.actor==='caesar'&&e.relief.status==='pending'));
 assert.equal(t.controller,'senate');assert.equal(r.owner,'caesar');
 assert.ok(isWar(s,'caesar','senate'));
});
test('save transfer and engine both reject bogus relief clocks, crews and construction progress',()=>{
 const {s,r,t}=occupation();
 offerRelief(s,r,t);order(s,'work',{id:'gaul',g:24});order(s,'build',{id:'narbo',i:0});
 assert.ok(validPlayableCampaign(s));
 for(const edit of [
  x=>localEntity(x,t.id).relief.sent++,
  x=>localEntity(x,t.id).relief.revision=-1,
  x=>localEntity(x,t.id).relief.status='active',
  x=>x.living.jobs[0].crew=100000,
  x=>x.living.jobs[0].qty=100000,
  x=>x.living.jobs.push(x.living.jobs[0]),
  x=>x.living.works[0].left=10000
 ]){
  const bad=structuredClone(s);edit(bad);
  assert.equal(validPlayableCampaign(bad),false);assert.throws(()=>restore(bad),/truce|ledger/);
 }
});
