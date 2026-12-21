import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,army,aiTurn,upgradeSave,region} from '../engine.js';
import {probePositions} from '../reconnaissance.js';
import {beginBriefing,finishBriefing} from '../campaign-reports.js';
import {notificationsHtml,briefingHtml,chronicleHtml} from '../reports-ui.js';

test('a defending player sees only a dated local contact once in the briefing, inbox and chronicle',()=>{
 const s=newGrandGame('senate'),before=beginBriefing(s);
 for(const id of ['xiii','viii']){
  army(s,id).region='cisalpine';
  army(s,id).men=11987;
  s.reconSeed=2;
  assert.equal(probePositions(s,id,'italiaN','caesar').enemyDetected,true);
 }
 finishBriefing(s,before);
 const restored=upgradeSave(JSON.parse(JSON.stringify(s)));
 const alarms=restored.campaignEvents.filter(e=>e.type==='probeAlert');
 assert.equal(alarms.length,1);
 assert.equal(alarms[0].regionId,'italiaN');
 assert.equal(alarms[0].month,s.month);
 assert.equal(alarms[0].observedFrom,undefined);
 for(const lang of ['en','zh']){
  for(const html of [notificationsHtml(restored,lang),briefingHtml(restored,lang),chronicleHtml(restored,lang,{type:'probeAlert'})]){
   assert.ok(html.includes(region(s,'italiaN').name[lang==='zh'?1:0]));
   assert.match(html,lang==='zh'?/发现敌方试探/:/Enemy probe detected/);
   assert.doesNotMatch(html.slice(html.indexOf('<article')),/11,?987|xiii|viii|cisalpine/i);
  }
 }
});
test('an unnoticed probe or a third-party force alone cannot produce a garrison alert',()=>{
 for(const bystander of [false,true]){
  const s=newGrandGame('senate');
  s.reconSeed=bystander?2:4;
  if(bystander)army(s,'italy').owner='egypt';
  const probe=probePositions(s,'xiii','italiaN','caesar');
  assert.equal(probe.enemyDetected,false);
  assert.ok(!s.campaignEvents.some(e=>e.type==='probeAlert'));
 }
});
test('simultaneous alerts protect both garrisons and only fund affordable responses',()=>{
 for(const funds of [200,40]){
  const s=newGrandGame('caesar');
  s.month=4;
  army(s,'pompey').men=4100;
  Object.assign(s.factions.senate,{treasury:funds,food:100,manpower:30000});
  s.militaryAlerts=['italiaN','italiaN','roma'].map(regionId=>({owner:'senate',regionId,year:s.year,month:s.month}));
  aiTurn(s,'senate');
  assert.equal(army(s,'italy').reconPending?.kind,'reinforce');
  assert.equal(army(s,'pompey').reconPending?.kind,funds===200?'reinforce':undefined);
  assert.ok(!army(s,'pompey').move);
  assert.equal(s.armies.filter(a=>a.owner==='senate'&&a.reconPending?.kind==='reinforce').length,funds===200?2:1);
 }
});
