import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,tick,upgradeSave,estimatedStrength} from '../engine.js';
import {assessment,sendScouts,reconReports} from '../reconnaissance.js';
import {addReport,refreshReportConfidence} from '../character-system.js';
import {leadershipIntelligence} from '../map-lab/intelligence-summary.js';

test('a December patrol crosses into 1 CE and ages from observation after reloading',()=>{
 const s=newGame('senate');
 Object.assign(s,{year:-1,month:12});
 assert.ok(sendScouts(s,'italy','cisalpine').ok);
 const restored=upgradeSave(JSON.parse(JSON.stringify(s)));
 tick(restored);
 assert.deepEqual([restored.year,restored.month],[1,1]);
 const report=()=>reconReports(restored,'senate','cisalpine').find(r=>r.source==='scouts');
 assert.equal(report().age,1);
 assert.deepEqual([report().observationYear,report().arrivalYear],[-1,1]);
 restored.month=6;
 assert.notEqual(report().confidence,'outdated');
 restored.month=7;
 assert.equal(report().confidence,'outdated');
});

test('late intelligence cannot replace a newer contact or disclose undelivered evidence',()=>{
 const s=newGame('senate'),regionId='cisalpine';
 Object.assign(s,{year:1,month:3});
 const base={regionId,owner:'senate',year:1,month:2,source:'battle',min:3000,max:6000,positions:'enemy formations suspected in theater'};
 s.militaryRecon=[
  {...base,source:'scouts',observationYear:-1,observationMonth:12,arrivalYear:1,arrivalMonth:3,min:8000,max:10000},
  {...base,source:'probe',arrivalYear:1,arrivalMonth:4,min:9000,max:12000,defensive:{fort:7}},
  base
 ];
 const view=()=>assessment(s,'italy',regionId);
 assert.deepEqual(view().reports.map(r=>r.source),['battle','scouts']);
 assert.equal(view().report.age,1);
 assert.equal(view().fort,null);
 assert.equal(view().report.disputed,false);
 s.month=4;
 assert.equal(view().fort,7);
 assert.equal(view().report.disputed,true);
 s.militaryRecon=[];
 s.knowledge.senate.caesar.sightings={first:{region:regionId,year:-1,month:12},next:{region:regionId,year:1,month:2},future:{region:regionId,year:1,month:5}};
 assert.equal(view().sighting.age,2);
});

test('foreign intelligence and AI strength estimates use the same 24-month window across eras',()=>{
 const s=newGame('caesar');
 Object.assign(s,{year:-1,month:12});
 for(const source of ['spy','envoy','travelers'])addReport(s,'caesar','egypt',{kind:'leaders',leaders:['ptolemy'],source,confidence:'unverified'});
 addReport(s,'caesar','egypt',{kind:'strength',value:22000,source:'spy',confidence:'unverified'});
 Object.assign(s,{year:2,month:12});
 refreshReportConfidence(s);
 assert.equal(leadershipIntelligence(s,'caesar','egypt').confidence,'confirmed');
 assert.equal(estimatedStrength(s,'caesar','egypt'),22000);
 Object.assign(s,{year:3,month:1});
 assert.equal(leadershipIntelligence(s,'caesar','egypt').confidence,'outdated');
 assert.ok(estimatedStrength(s,'caesar','egypt')<22000);
});

test('impossible delivery dates cannot expose strength or forts after import',()=>{
 const s=newGame('senate'),regionId='cisalpine';
 Object.assign(s,{year:1,month:3});
 const base={owner:'senate',regionId,year:1,month:1,source:'scouts',min:10000,max:12000,defensive:{fort:9}};
 s.militaryRecon=[
  {...base,arrivalYear:0,arrivalMonth:1},
  {...base,arrivalYear:1,arrivalMonth:13},
  {...base,arrivalYear:-1,arrivalMonth:12},
  {owner:'senate',regionId,source:'battle',year:-1,month:12,min:1000,max:2000}
 ];
 const saved=upgradeSave(JSON.parse(JSON.stringify(s)));
 const reports=reconReports(saved,'senate',regionId);
 assert.equal(reports.length,1);
 assert.equal(reports[0].age,3);
 const view=assessment(saved,'italy',regionId);
 assert.equal(view.fort,null);
 assert.equal(view.report.max,2000);
});
