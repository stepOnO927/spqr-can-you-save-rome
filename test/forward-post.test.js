import test from 'node:test';
import assert from 'node:assert/strict';
import {forwardPostScenario} from '../tools/forward-post-scenario.mjs';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {newGame,tick,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {terminateAgreement} from '../agreements.js?v=world-main-merge-1';
import {validPlayableCampaign} from '../local-campaign-save.js';
import {inspectState} from '../inspector-diagnostics.js?v=world-main-merge-1';
import {transferFieldCommand} from '../expedition-supply.js';

const legion=s=>s.armies.find(a=>a.id==='xiii');
const detail=s=>s.armies.find(a=>a.owner==='caesar'&&a.detachment);
const host=s=>s.regions.find(r=>r.id==='galatia');
const site=s=>host(s).localEntities.find(e=>e.id==='generated:galatia');
const decisions=s=>(s.world.agreementLetters||[]).filter(l=>l.actor==='caesar'&&l.type==='military_access');
function reload(s){
 const saved=JSON.parse(JSON.stringify(s));
 assert.equal(validPlayableCampaign(saved),true);
 const restored=upgradeSave(saved);
 assert.equal(validPlayableCampaign(restored),true);
 assert.ok(!inspectState(restored).some(issue=>issue.severity==='error'||issue.code==='invalid-forward-post'));
 return restored;
}
function advance(s,months){
 for(let i=0;i<months;i++)tick(s);
 return s;
}

test('a court negotiates, detaches, builds, ships and stages from an unprepared frontier',()=>{
 let s=forwardPostScenario();
 assert.equal(site(s).access.caesar,undefined);
 assert.equal(site(s).foothold,undefined);
 assert.equal(decisions(s).length,0);
 const initial=[legion(s).men,legion(s).provisions];
 for(let month=1;month<=25;month++){
  tick(s);
  if([3,7,9,10,12,14,21].includes(month))s=reload(s);
  const army=legion(s),guard=detail(s),camp=site(s).foothold;
  if(month<=6)assert.equal(guard,undefined);
  if(month<=11)assert.ok(!army.move&&!army.expedition);
  if(month===3){
   assert.equal(site(s).lastOutcome.accepted,true);
   assert.ok(site(s).access.caesar>s.year*12+s.month);
   assert.deepEqual(decisions(s).map(l=>[l.target,l.status]),[['galatia','pending']]);
  }
  if(month===7){
   assert.equal(decisions(s)[0].status,'accepted');
   assert.equal(guard.move.to,'galatia');
   assert.deepEqual([guard.men,guard.provisions],[1250,2]);
   assert.deepEqual([army.men+guard.men,army.provisions+guard.provisions],initial);
   assert.equal(guard.expedition.forwardPost,'parthia');
   assert.equal(guard.expedition.localObjectiveId,site(s).id);
   assert.equal(camp,undefined);
  }
  if(month===8){
   assert.deepEqual(decisions(s).map(l=>[l.target,l.status]),[['galatia','accepted'],['armenia','pending']]);
   assert.equal(camp,undefined);
  }
  if(month===9){
   assert.equal(guard.region,'galatia');
   assert.equal(camp.project.targetLevel,1);
   assert.equal(camp.level,0);
  }
  if(month===10||month===11){
   assert.equal(camp.level,1);
   assert.equal(camp.stockFood,0);
   assert.equal(camp.shipments.length,1);
   const cargo=camp.shipments[0];
   assert.deepEqual([cargo.route,cargo.food,cargo.transportCost,cargo.remaining],[['anatolia','galatia'],8,4,12-month]);
  }
  if(month===12){
   assert.deepEqual(decisions(s).map(l=>l.status),['accepted','accepted']);
   assert.equal(camp.stockFood,5);
   assert.deepEqual(army.expedition.nodes,['anatolia','galatia','armenia','parthia']);
   assert.deepEqual(army.expedition.stagingAutoLoad,['galatia']);
  }
  if(month===14){
   assert.equal(army.region,'galatia');
   assert.equal(army.expedition.reason,'staging');
   assert.equal(army.fieldRations,6000);
   assert.equal(camp.stockFood,0);
   assert.equal(army.provisions,10);
  }
  if(month===15){
   assert.equal(army.move.to,'armenia');
   assert.equal(army.fieldRations,12000);
  }
  if(month===24)assert.equal(army.region,'armenia');
  if(month===21){
   assert.equal(guard.move.to,'anatolia');
   assert.equal(site(s).lastFootholdLoss.reason,'abandoned');
  }
  assert.equal(host(s).owner,'galatia');
  assert.equal(site(s).legalSovereign,site(s).id);
 }
 assert.equal(legion(s).region,'parthia');
 assert.equal(legion(s).expedition.reason,'battle');
 assert.ok(legion(s).men<initial[0]-1250);
});

test('both columns pay for departure loads at home, only on their own first march tick',()=>{
 let full=forwardPostScenario(),light=forwardPostScenario();
 legion(light).provisions=10;
 for(let m=1;m<=14;m++){
  tick(full);tick(light);
  if(m===7||m===12)light=reload(light);
  // Everything except the four missing pack units is identical. The detail
  // needs one more than the control on month 8 and its parent three on 13.
  assert.equal(full.factions.caesar.food-light.factions.caesar.food,m<8?0:m<13?1:4);
  if(m===7){
   assert.deepEqual([detail(light).provisions,legion(light).provisions],[1,9]);
   assert.equal(detail(light).move.provisionCost,2);
  }
  if(m===8)assert.equal(detail(light).provisions,3);
  if(m===12){
   assert.deepEqual(decisions(light).map(l=>l.status),['accepted','accepted']);
   assert.equal(site(light).foothold.stockFood,5);
   assert.deepEqual([legion(light).provisions,legion(light).move.provisionCost],[9,10]);
  }
  if(m===13)assert.equal(legion(light).provisions,12);
 }
 assert.deepEqual([legion(light).region,legion(light).expedition.reason],['galatia','staging']);
});

test('an empty train cannot spend the same grain twice or borrow tomorrow’s home capacity',()=>{
 const s=forwardPostScenario();
 legion(s).provisions=0;
 advance(s,6);
 const limited=structuredClone(s);
 limited.regions.find(r=>r.id==='anatolia').supply=8;
 tick(limited);
 assert.equal(detail(limited),undefined);
 assert.equal(legion(limited).men,7200);
 // At dispatch the two empty packs want 4 and 13. Keep 24 in reserve.
 for(const food of [45,46]){
  const branch=structuredClone(s);
  branch.factions.caesar.food=food;
  tick(branch);
  assert.equal(branch.factions.caesar.food,food-5);
  assert.equal(!!detail(branch),food===46);
  assert.equal(legion(branch).provisions,0);
 }
});

test('a delivered shipment cannot substitute for home loading after the road deteriorates',()=>{
 const s=forwardPostScenario();
 legion(s).provisions=0;
 advance(s,11);
 for(const disruption of ['throughput','food']){
  const branch=reload(s);
  const home=branch.regions.find(r=>r.id==='anatolia');
  if(disruption==='throughput')home.supply=8;
  else branch.factions.caesar.food=18;
  tick(branch);
  assert.equal(site(branch).foothold.stockFood,5);
  assert.ok(!legion(branch).move&&!legion(branch).expedition);
  assert.equal(legion(branch).provisions,0);
  home.supply=13;branch.factions.caesar.food=40;
  tick(branch);
  assert.equal(legion(branch).move.to,'galatia');
  assert.equal(legion(branch).expedition.destination,'parthia');
  assert.equal(legion(branch).provisions,0);
  tick(branch);
  assert.equal(legion(branch).provisions,8);
 }
});

test('a forward detachment opens the route to Merv, a second camp receives physical freight, and the army returns',()=>{
 let s=forwardPostScenario();
 const merv=state=>state.regions.find(r=>r.id==='merv');
 const stop=state=>merv(state).localEntities.find(e=>e.id==='generated:merv');
 const path=['anatolia','armenia','parthia','media','hecatompylos','aria','merv'];
 const visited=['anatolia'];
 assert.ok(!stop(s).foothold);
 for(let m=1;m<=120;m++){
  tick(s);
  if([12,25,55,74,75,76,82,88,100,110,120].includes(m))s=reload(s);
  const a=legion(s),r=merv(s),settlement=stop(s),base=settlement.foothold;
  if(a.region!==visited.at(-1))visited.push(a.region);
  if(m===12)assert.equal(site(s).foothold.stockFood,5);
  if(m===43)assert.deepEqual([a.region,r.owner,r.administrativeStatus],['merv','caesar','occupied']);
  if(m>=43)assert.equal(r.legalSovereign,'parthia');
  if(m===75){
   assert.deepEqual([a.region,a.move?.to,settlement.controller],['merv',undefined,'caesar']);
   assert.deepEqual([base.level,base.project.remaining,base.stockFood],[0,1,0]);
  }
  if(m===76){
   assert.equal(a.move.to,'aria');
   assert.equal(base.level,1);
   const cargo=base.shipments[0];
   assert.deepEqual(cargo.route,path);
   assert.deepEqual([cargo.remaining,cargo.food,cargo.transportCost],[12,4,14]);
   const interrupted=reload(s);
   const passage=interrupted.agreements.find(t=>t.type==='military_access'&&t.parties.includes('armenia')&&t.parties.includes('caesar')&&t.status==='active');
   assert.ok(terminateAgreement(interrupted,passage.id,'armenia',{mutual:true}).ok);
   for(let blocked=1;blocked<=2;blocked++){
    tick(interrupted);
    const depot=stop(interrupted).foothold;
    assert.equal(depot.stockFood,0);
    assert.deepEqual([depot.shipments[0].remaining,depot.shipments[0].blockedMonths],[12,blocked]);
   }
   tick(interrupted);
   const cut=stop(interrupted);
   assert.equal(cut.lastShipmentLoss.reason,'route_cut');
   assert.equal(cut.foothold,null);
   assert.equal(cut.lastFootholdLoss.reason,'abandoned');
   assert.equal(cut.lastFootholdLoss.stockFood,0);
   reload(interrupted);
  }
  if(m>=76&&m<88){
   assert.equal(base.stockFood,0);
   assert.equal(base.shipments[0].remaining,88-m);
   assert.equal(base.shipments[0].leg,Math.floor((m-76)/2));
  }
  if(m===88)assert.deepEqual([base.stockFood,base.shipments.length],[4,0]);
  if(m===109)assert.equal(a.region,'anatolia');
  if(m===111){
   assert.equal(settlement.controller,settlement.id);
   assert.ok(!base);
   assert.equal(settlement.lastFootholdLoss.stockFood,4);
  }
 }
 assert.deepEqual(visited,['anatolia','galatia','armenia','parthia','media','hecatompylos','aria','merv',
  'aria','hecatompylos','media','parthia','armenia','anatolia']);
});

for(const event of ['revocation','peace','insolvency'])test('forward detail withdraws after '+event+' and writes off cargo in transit',()=>{
 let s=reload(advance(forwardPostScenario(),10));
 const cargo=site(s).foothold.shipments[0];
 if(event==='revocation'){
  const treaty=s.agreements.find(t=>t.type==='military_access'&&t.parties.includes('galatia')&&t.parties.includes('caesar'));
  assert.ok(terminateAgreement(s,treaty.id,'galatia',{mutual:true}).ok);
 }else if(event==='peace')s.wars=[];
 else s.factions.caesar.treasury=0;
 tick(s);
 assert.equal(detail(s).move.to,'anatolia');
 assert.equal(legion(s).expedition,undefined);
 assert.equal(site(s).foothold,null);
 assert.equal(site(s).lastFootholdLoss.shipmentFood,cargo.food);
 assert.equal(site(s).lastFootholdLoss.stockFood,0);
 assert.equal(site(s).lastFootholdLoss.reason,'abandoned');
 s=reload(advance(s,3));
 assert.equal(detail(s).region,'anatolia');
 assert.equal(site(s).foothold,null);
});

test('local consent alone cannot authorize entry after a refused treaty',()=>{
 const s=forwardPostScenario();
 s.seed=8;
 advance(s,10);
 assert.ok(site(s).access.caesar>s.year*12+s.month);
 assert.equal(decisions(s)[0].status,'refused');
 assert.equal(detail(s),undefined);
 assert.equal(site(s).foothold,undefined);
 assert.equal(legion(s).men,7200);
});

test('an imported post requires a separate objective, land neighbor, real local site and detachment',()=>{
 const s=reload(advance(forwardPostScenario(),7));
 for(const breakOrder of [
  a=>a.detachment=false,
  a=>a.expedition.forwardPost='galatia',
  a=>a.expedition.forwardPost='unknown',
  a=>a.expedition.localObjectiveId='generated:armenia',
  a=>a.expedition.nodes[0]='britannia',
  a=>a.expedition.postSource=a.id,
  a=>a.expedition.postSource={},
  a=>a.expedition.southernPost=true
 ]){
  const bad=structuredClone(s);
  breakOrder(detail(bad));
  assert.equal(validPlayableCampaign(bad),false);
  assert.ok(inspectState(bad).some(issue=>issue.code==='invalid-forward-post'));
 }
 const legacy=structuredClone(s);
 delete detail(legacy).expedition.postSource;
 assert.equal(validPlayableCampaign(legacy),true);
 const guard=detail(s);
 transferFieldCommand(guard,'senate');
 assert.equal(guard.expedition.forwardPost,undefined);
 assert.equal(guard.expedition.postSource,undefined);
});

// Galatia starts with 4,200 men on this map. Give it a war and alternate
// budgets, retaining the original troop count, sites and diplomatic standing.
for(const food of [60,120])test('Galatia keeps 3,000 at home through first delivery with '+food+' starting food',()=>{
 let s=configureStartingDifficulty(newGame('senate',{eurasia:true,seed:5}),'expert',false,{localSeed:5});
 s.wars.push(['galatia','egypt']);
 Object.assign(s.factions.galatia,{treasury:450,food});
 const main=()=>s.armies.find(a=>a.id==='galatiaarmy');
 const column=()=>s.armies.find(a=>a.owner==='galatia'&&a.detachment);
 const stop=()=>s.regions.find(r=>r.id==='anatolia').localEntities.find(e=>e.id==='generated:anatolia');
 assert.equal(main().men,4200);
 assert.ok(!stop().foothold&&!stop().access.galatia);
 for(let month=1;month<=15;month++){
  tick(s,{autoplayPlayer:true});
  if(month===9||month===12)s=reload(s);
  if(month===9){
   const permit=s.world.agreementLetters.find(l=>l.actor==='galatia'&&l.type==='military_access'&&l.status==='accepted');
   assert.equal(permit.target,'senate');
   assert.deepEqual(permit.access.permittedTerritories,['anatolia','syria']);
   assert.equal(column().men,1200);
   assert.equal(column().expedition.postSource,main().id);
   assert.equal(column().expedition.forwardPost,'egypt');
   assert.equal(main().men,3000);
  }
  if(month===12||month===13){
   assert.ok(!main().move);
   assert.equal(main().region,'galatia');
   assert.equal(stop().foothold.stockFood,0);
   assert.equal(stop().foothold.shipments[0].food,8);
   if(food===60)assert.ok(s.factions.galatia.food<25);
  }
  if(month===14){
   assert.equal(stop().foothold.stockFood,5);
   assert.equal(main().move.to,'anatolia');
   if(food===120)assert.deepEqual(main().expedition.nodes,['galatia','anatolia','syria','egypt']);
  }
 }
 assert.equal(main().region,'anatolia');
 assert.equal(main().move.to,'syria');
 assert.equal(s.regions.find(r=>r.id==='anatolia').owner,'senate');
});
