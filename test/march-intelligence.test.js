import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,army,moveArmy,previewMarch,tick,upgradeSave,cancelMarch} from '../engine.js';
import {marchAssessment} from '../reconnaissance.js';
import {afterActionHtml} from '../recon-ui.js';
import {marchFixture} from '../tools/march-fixture.mjs';

const start=()=>marchFixture(newGrandGame('senate'));
const reload=s=>upgradeSave(JSON.parse(JSON.stringify(s)));
test('a report delivered on the road cannot rewrite the four-month order',()=>{
 let s=start();
 const plan=previewMarch(s,'italy','cisalpine');
 assert.equal(plan.months,4);
 const intel=marchAssessment(s,'italy','cisalpine',plan);
 assert.equal(intel.report,null);
 assert.ok(moveArmy(s,'italy','cisalpine').ok);
 for(let n=0;n<4;n++){
  const a=army(s,'italy');
  if(n<3){
   assert.equal(a.attackIntel,null);
   assert.equal(a.move.routeBriefing.regionId,'cisalpine');
  }else assert.deepEqual(a.attackIntel,intel);
  tick(s);s=reload(s);
 }
 const b=s.battles[0];
 assert.equal(b.preBattleIntel.travelMonths,4);
 assert.equal(b.preBattleIntel.report,null);
 assert.equal(b.preBattleIntel.enRouteReport.arrivalMonth,3);
 const en=afterActionHtml(b,'senate','en'),zh=afterActionHtml(b,'senate','zh');
 assert.match(en,/Order issued.*enemy strength unknown.*planned travel 4 months.*ordered with incomplete intelligence.*Received on the march.*4,000–6,000/s);
 assert.match(zh,/下令日期.*敌军兵力未知.*预计行军 4 个月.*行军途中收到.*4,000–6,000/s);
 assert.doesNotMatch(en+zh,/21,000|24,000/);
 assert.doesNotMatch(afterActionHtml(b,'caesar','en'),/Received on the march/);
});

test('cancelled orders release their briefing and legacy movements do not invent a decision',()=>{
 let s=start();
 assert.ok(moveArmy(s,'italy','cisalpine').ok);
 assert.ok(cancelMarch(s,'italy').ok);
 assert.equal(army(s,'italy').move,null);
 assert.ok(moveArmy(s,'italy','cisalpine').ok);
 delete army(s,'italy').move.routeBriefing;
 s=reload(s);
 for(let i=0;i<4;i++)tick(s);
 const b=s.battles[0];
 assert.ok(b.preBattleIntel.automaticLeg);
 assert.match(afterActionHtml(b,'senate','zh'),/自动续行时的情报/);
 assert.doesNotMatch(afterActionHtml(b,'senate','en'),/Order issued|attack was ordered/);
});

test('a hostile crossing records the treasury seen before paying the passage',()=>{
 const s=newGrandGame('senate'),a=army(s,'italy');
 a.region='italiaS';
 s.regions.find(r=>r.id==='epirus').owner='caesar';
 const before=s.factions.senate.treasury;
 assert.ok(moveArmy(s,a.id,'epirus').ok);
 assert.equal(a.attackIntel.landing,true);
 assert.equal(a.attackIntel.campaignBudget.treasury,before);
 assert.equal(s.factions.senate.treasury,before-8);
});

test('the first hostile assessment survives a change of era and later corroboration',()=>{
 const s=start();
 s.year=-1;s.month=12;
 const seen={owner:'senate',regionId:'cisalpine',source:'probe',year:-1,month:12,min:4500,max:7500};
 s.militaryRecon=[seen,{...seen,source:'scouts',arrivalYear:1,arrivalMonth:1}];
 assert.ok(moveArmy(s,'italy','cisalpine').ok);
 for(let i=0;i<4;i++)tick(s);
 const b=s.battles[0],intel=b.preBattleIntel;
 assert.equal(intel.report.confidence,'unverified');
 assert.equal(intel.enRouteReport.confidence,'highly credible');
 assert.match(afterActionHtml(b,'senate','en'),/Order issued 12\/1 BCE.*Delivered 1\/1 CE/s);
 assert.match(afterActionHtml(b,'senate','zh'),/下令日期 公元前1年12月.*送达 公元1年1月/s);
});
