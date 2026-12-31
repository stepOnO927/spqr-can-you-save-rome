import test from 'node:test';
import assert from 'node:assert/strict';
import {setMarchSupply,army,buyCampRations,campRationQuote,moveArmy,newGame,recoverExpedition,tick,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {observeControl} from '../control-intelligence.js?v=world-main-merge-1';
import {proposeAgreement} from '../agreements.js?v=world-main-merge-1';
import {advanceExpeditionSupply} from '../expedition-supply.js';
import {rationPanel,marchPackOutlook} from '../field-rations-ui.js';
import {validPlayableCampaign} from '../local-campaign-save.js';
import {restructure} from '../field-forces.js';
import {configureStartingDifficulty} from '../difficulty.js';

const actor='senate',id='italy',camp='hanHexi';
const unit=s=>army(s,id),offer=s=>campRationQuote(s,actor,id),buy=s=>buyCampRations(s,actor,id);
const shelf=s=>s.markets.regions[camp].goods.provisions;
const reload=s=>upgradeSave(JSON.parse(JSON.stringify(s)));
function fixture(scope=[camp,'hanGuanzhong']){
 const s=configureStartingDifficulty(newGame(actor,{eurasia:true,seed:230}),'expert',false,{localSeed:230});
 Object.assign(unit(s),{region:camp,men:1900,provisions:0});
 s.relations['han:senate']=80;
 observeControl(s);
 if(scope)assert.ok(proposeAgreement(s,actor,'han','military_access',{access:{permittedParty:actor,permittedTerritories:scope}}).ok);
 shelf(s).stock=12;
 return s;
}

test('camp bid pays the actual host once and leaves the same monthly limit in both views and on reload',()=>{
 const s=fixture(),a=unit(s),cash=s.factions.senate.treasury,revenue=s.factions.han.treasury;
 assert.deepEqual(offer(s),{ok:true,host:'han',region:camp,treasury:6});
 assert.ok(buy(s).ok);
 assert.deepEqual([a.fieldRations,shelf(s).stock,shelf(s).usedForMilitary,s.factions.senate.treasury,s.factions.han.treasury],[6000,11,1,cash-6,revenue+6]);
 const saved=reload(s);
 assert.ok(validPlayableCampaign(saved));
 assert.equal(buy(saved).reason,'monthly_limit');
 assert.match(rationPanel(saved,unit(saved),'zh'),/本月已购粮/);
 assert.match(rationPanel(saved,unit(saved),'en',true),/Already purchased/);
 saved.month++;
 assert.ok(buy(saved).ok);
 assert.equal(unit(saved).fieldRations,12000);
 saved.month++;
 assert.equal(buy(saved).reason,'capacity');
});

test('a public camp bid cannot read foreign stock, sell the protected reserve or charge for stale information',()=>{
 const s=fixture(),a=unit(s),view=()=>[rationPanel(s,a,'en'),rationPanel(s,a,'zh',true),offer(s)];
 const before=view(),cash=s.factions.senate.treasury;
 for(const [production,stock] of [[1,0],[1,4],[3,6]]){
  Object.assign(shelf(s),{production,stock});
  assert.deepEqual(view(),before);
  assert.equal(buy(s).reason,'declined');
  assert.equal(shelf(s).stock,stock);
 }
 shelf(s).stock=71;
 s.regions.find(r=>r.id===camp).owner='egypt';
 assert.deepEqual(view(),before);
 assert.equal(buy(s).reason,'declined');
 assert.equal(shelf(s).stock,71);
 assert.equal(s.factions.senate.treasury,cash);
 assert.equal(a.campPurchaseMonth,undefined);
});

test('commercial access alone cannot supply a visiting army or extend the geographic scope of a permit',()=>{
 for(const s of [fixture(null),fixture(['hanGuanzhong'])])assert.equal(buy(s).reason,'access');
 const s=fixture();
 for(const change of [x=>x.borderPolicies.han.commercial='closed',x=>x.wars.push(['han','senate']),
  x=>unit(x).move={},x=>unit(x).siege={},x=>unit(x).reorg={},x=>x.factions.senate.treasury=5,
  x=>x.defeat=true,x=>unit(x).owner='caesar',x=>x.year+=3]){
  const x=structuredClone(s);change(x);
  const before=JSON.stringify(x);
  assert.equal(buy(x).ok,false);
  assert.equal(JSON.stringify(x),before);
 }
});

test('detaching and rejoining a column cannot duplicate the ration purchase, nor can a future receipt be imported',()=>{
 const s=fixture();
 assert.ok(buy(s).ok);
 const split=restructure(s,id,700);
 assert.ok(split.ok);
 assert.equal(buyCampRations(s,actor,split.id).reason,'monthly_limit');
 assert.ok(restructure(s,split.id,700,id).ok);
 assert.equal(unit(s).fieldRations,6000);
 assert.equal(buy(s).reason,'monthly_limit');
 unit(s).campPurchaseMonth++;
 assert.equal(validPlayableCampaign(s),false);
 assert.throws(()=>reload(s),/Invalid camp purchase/);
});

test('marching on bought rations covers a monthly shortfall exactly once before and after reload',()=>{
 const s=fixture();
 assert.ok(buy(s).ok);
 assert.ok(moveArmy(s,id,'hanGuanzhong').ok);
 tick(s);
 const a=unit(s);
 assert.deepEqual([a.fieldRations,a.provisionsUsed,a.provisions,a.expeditionSupply.status],[4100,1900,0,'full']);
 assert.ok(!a.journeyHistory.some(x=>x.kind==='desertion'));
 const saved=reload(s);
 advanceExpeditionSupply(saved);
 assert.equal(unit(saved).fieldRations,4100);
 tick(saved);
 assert.equal(unit(saved).provisionsUsed,1900+a.men);
});

test('an AI withdrawal can buy while waiting for a scout and still respects money reserved for passage',()=>{
 for(const tight of [true,false]){
  const s=fixture(),a=unit(s);
  s.controlKnowledge.senate.shanshanOasis.year-=2;
  a.expedition={nodes:['hanGuanzhong',camp],destination:camp,nextIndex:1,status:'completed',
    started:{year:-50,month:6},finished:{year:-50,month:10}};
  a.expeditionSupply={status:'cut_off',strainMonths:4};
  const cash=s.factions.senate.treasury;
  assert.ok(recoverExpedition(s,a,tight?cash-50:0));
  assert.equal(s.controlScouts[0].origin,camp);
  assert.equal(cash-s.factions.senate.treasury,tight?7:13);
  assert.equal(a.fieldRations||0,tight?0:6000);
  assert.ok(!a.move);
  if(!tight)assert.equal(unit(reload(s)).expedition.returning,true);
 }
});

function returning(){
 const s=fixture(),a=unit(s);
 a.expedition={returning:true,nodes:['hanGuanzhong',camp],destination:camp,nextIndex:1,status:'completed',
  started:{year:-50,month:6},finished:{year:-50,month:10}};
 s.relations['senate:shanshan']=-40;
 s.relations['qiemo:senate']=-10;
 return s;
}

test('on a return route a dated report supports paid preparation, never passage, and no repeat charge after reload',()=>{
 const s=returning(),before=s.factions.senate.treasury;
 assert.ok(recoverExpedition(s,unit(s)));
 assert.equal(s.relations['senate:shanshan'],-25);
 assert.equal(s.factions.senate.treasury,before-10);
 assert.equal(unit(s).expedition.outreach.count,1);
 const saved=reload(s);
 assert.equal(recoverExpedition(saved,unit(saved)),false);
 assert.equal(saved.factions.senate.treasury,before-10);
 assert.equal(saved.world.agreementLetters?.length||0,0);
 assert.ok(!unit(saved).move);
});

test('preparing the next stop cannot read a sealed reply, spend reserved cash or bypass the outreach cap',()=>{
 for(const reason of ['pending','cap','budget','stale']){
  const s=returning(),a=unit(s),now=s.year*12+s.month;
  const cash=s.factions.senate.treasury;
  if(reason==='pending')s.world.agreementLetters=[{actor, target:'shanshan',type:'military_access',status:'pending',
   phase:'return',sent:{year:s.year,month:1},sealed:{outcome:'accepted'}}];
  if(reason==='cap')a.expedition.outreach={count:4,start:now-8,month:now-2};
  if(reason==='stale'){
   s.controlKnowledge.senate.shanshanOasis.year-=2;
   s.controlKnowledge.senate.qiemo.year-=2;
  }
  recoverExpedition(s,a,reason==='budget'?cash-59:0);
  assert.equal(s.relations['senate:shanshan'],-40,reason);
  assert.equal(s.relations['qiemo:senate'],reason==='pending'?5:-10,reason);
  assert.ok(!a.move);
 }
});

test('march packs stay optional, cost the departure refill and cannot be switched in transit',()=>{
 const s=newGame('caesar'),legion=army(s,'xiii');
 legion.provisions=8;
 assert.equal(setMarchSupply(s,'caesar',legion.id,true),false);
 assert.ok(moveArmy(s,legion.id,'narbo').ok);
 const regular=structuredClone(s);
 assert.match(rationPanel(s,legion,'en'),/Regular march.*data-march-supply="independent"/s);
 assert.equal(setMarchSupply(s,'senate',legion.id,true),false);
 assert.equal(setMarchSupply(s,'caesar',legion.id,1),false);
 assert.ok(setMarchSupply(s,'caesar',legion.id,true));
 assert.match(rationPanel(s,legion,'zh',true),/自给行军.*恢复常规补给/s);
 assert.ok(setMarchSupply(s,'caesar',legion.id,false));
 assert.deepEqual(s,regular);
 assert.ok(setMarchSupply(s,'caesar',legion.id,true));
 const broken=structuredClone(s);
 army(broken,'xiii').move.selfSupply='yes';
 assert.equal(validPlayableCampaign(broken),false);
 assert.throws(()=>reload(broken));
 const saved=reload(s);
 tick(regular);tick(saved);
 const a=army(saved,'xiii'),b=army(regular,'xiii');
 assert.equal(a.provisions,2);
 assert.equal(a.expeditionSupply.marchFed,true);
 assert.ok(b.provisions>a.provisions);
 assert.equal(b.provisions-a.provisions,saved.factions.caesar.food-regular.factions.caesar.food);
 assert.equal(setMarchSupply(saved,'caesar',a.id,false),false);
 assert.doesNotMatch(rationPanel(saved,a,'en',true),/data-march-supply/);
});

test('march packs pay once and never create a supply line, even through an arrival reload',()=>{
 let s=fixture(),a=unit(s);
 const morale=a.morale;
 a.provisions=6; // ceil(1.9 * 2.7), exactly this unit's carrying capacity.
 assert.ok(buy(s).ok);
 tick(s);
 assert.equal(a.fieldRations,4100);
 assert.ok(buy(s).ok);
 assert.ok(moveArmy(s,id,'hanGuanzhong').ok);
 assert.ok(setMarchSupply(s,actor,id,true));
 assert.deepEqual(marchPackOutlook(s,a),{months:5,pack:6,monthly:2,shortfall:0});
 for(let i=1;i<=5;i++){
  tick(s);
  s=reload(s);a=unit(s);
  assert.ok(validPlayableCampaign(s));
  assert.equal(a.provisions,Math.max(0,6-2*i));
  assert.equal(a.fieldRations,10100-1900*Math.max(0,i-3));
  assert.equal(a.morale,morale);
  assert.equal(a.men,1900);
  assert.equal(a.expeditionSupply.marchFed,true);
  assert.equal(a.expeditionSupply.status,'cut_off');
  const snapshot=JSON.stringify(a);
  advanceExpeditionSupply(s);
  assert.equal(JSON.stringify(a),snapshot);
  assert.match(rationPanel(s,a,'zh',true),/本月行军粮已发足。后方补给线仍中断/);
  assert.match(rationPanel(s,a,'en'),/march ration was covered.*still cut off/);
  assert.equal(marchPackOutlook(s,a)?.months,i===5?undefined:5-i);
 }
 assert.equal(a.region,'hanGuanzhong');
 assert.equal(a.provisionsUsed,5700);
 tick(s);
 assert.equal(a.fieldRations,4400);
 assert.equal(a.expeditionSupply.marchFed,undefined);
 assert.doesNotMatch(rationPanel(s,a,'zh'),/本月行军粮已发足/);
});

test('march packs and mixed meals agree with the forecast until real stores run short',()=>{
 const s=fixture(),a=unit(s),morale=a.morale;
 a.provisions=3;
 assert.ok(buy(s).ok);
 assert.ok(moveArmy(s,id,'hanGuanzhong').ok);
 assert.ok(setMarchSupply(s,actor,id,true));
 const before=JSON.stringify(s);
 assert.deepEqual(marchPackOutlook(s,a),{months:7,pack:3,monthly:2,shortfall:6});
 assert.match(rationPanel(s,a,'zh'),/还缺 6 份/);
 assert.match(rationPanel(s,a,'en',true),/shortfall of 6/);
 assert.equal(marchPackOutlook(s,{...a,owner:'han'}),null);
 assert.equal(marchPackOutlook(s,{...a,move:{...a.move,remaining:1e12}}),null);
 for(const flag of ['caravan','paused'])assert.equal(marchPackOutlook(s,{...a,move:{...a.move,[flag]:true}}),null);
 assert.equal(JSON.stringify(s),before);
 for(const left of [6000,5050,3150,1250]){
  tick(s);
  assert.equal(a.fieldRations,left);
  assert.equal(a.morale,morale);
  assert.equal(a.expeditionSupply.marchFed,true);
  assert.equal(marchPackOutlook(s,a).shortfall,6);
 }
 tick(s);
 assert.equal(a.expeditionSupply.marchFed,undefined);
 assert.equal(a.expeditionSupply.status,'cut_off');
 assert.ok(a.morale<morale);
 assert.equal(a.fieldRations,1250);
});

test('a blocked supply line cannot accumulate starvation while the column eats',()=>{
 let s=fixture();
 assert.ok(buy(s).ok);
 assert.ok(moveArmy(s,id,'hanGuanzhong').ok);
 assert.ok(setMarchSupply(s,actor,id,true));
 for(let i=1;i<=3;i++){
  tick(s);s=reload(s);
  assert.equal(unit(s).expeditionSupply.strainMonths,i);
  assert.equal(unit(s).expeditionSupply.marchFed,true);
 }
 tick(s);s=reload(s);
 assert.equal(unit(s).expeditionSupply.unfedMonths,1);
 assert.equal(unit(s).men,1900);
 tick(s);
 assert.equal(unit(s).expeditionSupply.unfedMonths,2);
 assert.equal(unit(s).men,1881);
});

test('march packs protect delivered stock on the road but never feed a paused column',()=>{
 const s=fixture(),a=unit(s);
 a.provisions=6;
 a.landSupplyCargo={stockFood:2,shipments:[]};
 assert.ok(moveArmy(s,id,'hanGuanzhong').ok);
 assert.ok(setMarchSupply(s,actor,id,true));
 tick(s);
 assert.equal(a.landSupplyCargo.stockFood,2);
 assert.equal(a.expeditionSupply.marchFed,true);
 a.move.paused=true;
 tick(s);
 assert.equal(a.provisions,4);
 assert.equal(a.landSupplyCargo.stockFood,1);
 assert.equal(a.expeditionSupply.marchFed,undefined);
});

test('arrival supply spends only one ration allocation even if surplus is available at the landing',()=>{
 const s=fixture(),a=unit(s);
 a.fieldRations=4000;
 advanceExpeditionSupply(s,new Map([[a,a.men]]));
 assert.equal(a.expeditionSupply.status,'full');
 assert.equal(a.fieldRations,4000);
 s.month++;
 advanceExpeditionSupply(s);
 assert.equal(a.fieldRations,2100);
 assert.equal(a.provisionsUsed,1900);
});
