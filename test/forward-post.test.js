import test from 'node:test';
import assert from 'node:assert/strict';
import {forwardPostScenario} from '../tools/forward-post-scenario.mjs';
import {tick,upgradeSave} from '../engine.js?v=world-main-merge-1';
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
 for(let month=1;month<=24;month++){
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
   assert.equal(army.move.to,'armenia');
   assert.equal(camp.stockFood,0);
   assert.equal(army.provisions,10);
  }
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
  a=>a.expedition.southernPost=true
 ]){
  const bad=structuredClone(s);
  breakOrder(detail(bad));
  assert.equal(validPlayableCampaign(bad),false);
  assert.ok(inspectState(bad).some(issue=>issue.code==='invalid-forward-post'));
 }
 const guard=detail(s);
 transferFieldCommand(guard,'senate');
 assert.equal(guard.expedition.forwardPost,undefined);
});
