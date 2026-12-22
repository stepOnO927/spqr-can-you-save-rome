import test from 'node:test';
import assert from 'node:assert/strict';
import {tick,cancelMarch,upgradeSave} from '../engine.js';
import {fleet,landingCover} from '../naval.js';
import {afterActionHtml} from '../recon-ui.js';
import {landingDrill} from '../tools/adriatic-convoy.mjs';

for(const scenario of ['neutral','weak'])test('aborted landing keeps survivors on their ships until docking: '+scenario,()=>{
 const {s,armyId,convoy,escort,unit}=landingDrill({scenario});
 tick(s);
 assert.equal(unit.move.returning,true);
 assert.equal(unit.attackIntel,null);
 assert.equal(fleet(s,convoy).order.armyId,armyId);
 assert.equal(fleet(s,convoy).port,null);
 assert.equal(fleet(s,escort).order.kind,'screen');
 const t=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.equal(cancelMarch(t,armyId).ok,false);
 tick(t);
 const survivor=t.armies.find(x=>x.id===armyId);
 assert.equal(survivor.move,null);
 assert.equal(survivor.region,'italiaS');
 assert.equal(fleet(t,convoy).port,survivor.region);
 assert.equal(fleet(t,escort).order,null);
});

test('escorts at contact improve landing power once, with private bilingual evidence after reload',()=>{
 const fight=options=>{
  const {s}=landingDrill(options);
  tick(s);
  return upgradeSave(JSON.parse(JSON.stringify(s))).battles.find(x=>x.region==='epirus');
 };
 const solo=fight({screen:false}),screen=fight({}),both=fight({organic:true}),organic=fight({organic:true,screen:false});
 assert.deepEqual(screen.landingSupport,{total:1,covered:1});
 assert.equal(solo.landingSupport.covered,0);
 assert.ok(Math.abs(screen.landingFactor-solo.landingFactor-.05)<1e-8);
 assert.ok(screen.attacker.power>solo.attacker.power);
 assert.equal(screen.landingFactor,both.landingFactor);
 assert.equal(screen.landingFactor,organic.landingFactor);
 assert.match(afterActionHtml(screen,'senate','en'),/covered 1 of 1/);
 assert.match(afterActionHtml(screen,'senate','zh'),/1\/1 支得到战舰掩护/);
 assert.doesNotMatch(afterActionHtml(screen,'caesar','en'),/landing factor|Operational warships/);
 assert.doesNotMatch(afterActionHtml(screen,'caesar','zh'),/登陆战力系数|战舰掩护/);
});

test('distant, depleted, unrelated and inactive squadrons give no landing support',()=>{
 const {s,escort,unit,target}=landingDrill();
 const screen=fleet(s,escort);
 assert.equal(landingCover(s,unit,target),true);
 for(const change of [{port:'italiaS'},{zone:'ionian'},{supply:19},{sailors:0},{hull:19},{reserve:true},{mobilizing:1},{owner:'caesar'},{order:{...screen.order,protecting:'other'}}]){
  const before=structuredClone(screen);
  Object.assign(screen,change);
  assert.equal(landingCover(s,unit,target),false,JSON.stringify(change));
  Object.assign(screen,before);
 }
});
