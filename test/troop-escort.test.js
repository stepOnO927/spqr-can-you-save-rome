import test from 'node:test';
import assert from 'node:assert/strict';
import {moveArmy,tick,cancelMarch,upgradeSave} from '../engine.js';
import {advanceNaval,orderFleet,fleet,portZone,troopConvoys} from '../naval.js';
import {adriaticConvoy,intercept} from '../tools/adriatic-convoy.mjs';

test('paid Adriatic escort shares one interception and its damage after reload',()=>{
 const {s,escort,convoy}=adriaticConvoy();
 intercept(s);
 const alone=structuredClone(s);
 tick(alone);
 const baseline=alone.naval.reports.find(r=>r.kind==='battle'&&r.participants.includes(convoy));
 assert.ok(orderFleet(s,'senate',escort,'screen',convoy).ok);
 const t=upgradeSave(JSON.parse(JSON.stringify(s)));
 tick(t);
 const battles=t.naval.reports.filter(r=>r.kind==='battle'&&r.participants.includes(convoy));
 assert.equal(battles.length,1);
 const [report]=battles;
 assert.ok(report.coordinated);
 assert.deepEqual(report.participants.slice().sort(),['caesar-adriatic',escort,convoy].sort());
 assert.ok(report.damage[escort]>0&&report.damage[convoy]<baseline.damage[convoy]);
 assert.equal(report.winner,'caesar');
 assert.equal(fleet(t,convoy).order.kind,'return');
});

test('escort follows only a friendly embarked force and releases on cancellation or landing',()=>{
 const {s,escort,convoy,armyId}=adriaticConvoy();
 assert.equal(troopConvoys(s,'caesar').length,0);
 for(const [id,target] of [['market-africa',convoy],[escort,'caesar-adriatic'],[convoy,convoy],[escort,'market-africa']])
  assert.equal(orderFleet(s,'senate',id,'screen',target).ok,false);
 assert.ok(orderFleet(s,'senate',escort,'screen',convoy).ok);
 const aborted=structuredClone(s);
 assert.ok(cancelMarch(aborted,armyId).ok);
 assert.equal(fleet(aborted,escort).order,null);
 tick(s);tick(s);
 assert.equal(s.armies.find(a=>a.id===armyId).region,'epirus');
 assert.equal(fleet(s,escort).order,null);
 assert.equal(troopConvoys(s,'senate').length,0);
});

test('an escort beyond reach cannot project protection across the Mediterranean',()=>{
 const {s,escort,convoy}=adriaticConvoy();
 const far=fleet(s,escort);far.port='t070';far.zone=portZone(far.port);
 intercept(s);
 const order=orderFleet(s,'senate',escort,'screen',convoy);
 assert.ok(order.ok&&order.months>1);
 tick(s);
 assert.notEqual(far.zone,'adriatic');
 assert.ok(!s.naval.reports.find(r=>r.kind==='battle'&&r.participants.includes(convoy)).participants.includes(escort));
});

test('AI assigns available warships to a crossing on fresh route reports only',()=>{
 const {s,escort,convoy}=adriaticConvoy();
 s.player='caesar';
 for(const [age,zone,expected] of [[0,'adriatic',true],[4,'adriatic',false],[0,'atlantic',false]]){
  const t=structuredClone(s);
  t.naval.intel.senate={contact:{zone,source:'recon',owner:'caesar',year:t.year,month:t.month-age,range:[2,6],warshipRange:[1,3]}};
  advanceNaval(t);
  const order=fleet(t,escort).order;
  assert.equal(order?.kind==='screen',expected);
  if(expected)assert.equal(order.target,convoy);
 }
});

test('a light squadron waits for each convoy leg instead of outrunning slower transports',()=>{
 const {s,escort,convoy,armyId}=adriaticConvoy();
 assert.ok(cancelMarch(s,armyId).ok);
 const unit=s.armies.find(a=>a.id==='spain');
 unit.region='t016';unit.men=2400;
 for(const id of [escort,convoy]){
  const vessel=fleet(s,id);vessel.port='t016';vessel.zone=portZone('t016');
 }
 s.naval.pirates=[];
 assert.ok(moveArmy(s,unit.id,'africa').ok);
 const legs=[...fleet(s,convoy).order.path];
 assert.ok(legs.length>=2);
 assert.ok(orderFleet(s,'senate',escort,'screen',convoy).ok);
 for(const zone of legs){
  advanceNaval(s);
  assert.equal(fleet(s,convoy).zone,zone);
  assert.equal(fleet(s,escort).zone,zone);
 }
});
