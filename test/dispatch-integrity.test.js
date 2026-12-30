import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,newGrandGame,moveArmy,tick,upgradeSave,region} from '../engine.js';
import {addReport} from '../character-system.js';
import {beginBriefing,finishBriefing,recordControl,initializeReports,recordEvent} from '../campaign-reports.js';
import {eventCard} from '../reports-ui.js';

test('full old dossier still alerts once per target, without disclosing AI mail',()=>{
 const s=newGame(),k=s.knowledge.caesar.senate;
 while(k.reports.length<30)addReport(s,'caesar','senate',{kind:'army'});
 delete k.receivedCount;
 const before=beginBriefing(s);
 for(let i=0;i<2;i++)addReport(s,'caesar','senate',{kind:'army'});
 addReport(s,'senate','egypt',{kind:'army'});
 finishBriefing(s,before);
 assert.equal(k.reports.length,30);
 const saved=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.equal(saved.knowledge.caesar.senate.receivedCount,32);
 finishBriefing(saved,beginBriefing(saved));
 assert.deepEqual(saved.campaignEvents.filter(e=>e.type==='intelligence').map(e=>e.targetFactionId),['senate']);
});

test('conquest inherits buildings but only actual construction creates a dispatch',()=>{
 const s=newGame();
 region(s,'italiaN').buildings=['granary'];
 region(s,'narbo').construction={buildingId:'fort',owner:s.player,remaining:1};
 assert.ok(moveArmy(s,'xiii','italiaN').ok);
 tick(s);
 assert.equal(region(s,'italiaN').owner,s.player);
 assert.deepEqual(s.campaignEvents.filter(e=>e.type==='construction').map(e=>[e.regionId,e.buildingId]),[['narbo','fort']]);
});

test('cession names the treaty, retains friendly snapshot and links only own armies',()=>{
 const s=newGrandGame('egypt'),r=region(s,'egypt');
 const unit=s.armies.find(a=>a.owner===s.player);
 unit.region=r.id;
 const enemy=s.armies.find(a=>a.owner==='senate');
 r.owner='senate';
 const e=recordControl(s,r,'egypt','settlement',{armyId:enemy.id});
 assert.ok(e.consequences.objectiveAffected);
 const total=e.remainingFriendly.reduce((n,a)=>n+a.men,0);
 unit.men=0;
 for(const lang of ['zh','en']){
   const html=eventCard(s,e,lang);
   assert.match(html,lang==='zh'?/和约/:/peace agreement/);
   assert.ok(html.includes(String(total)));
   assert.match(html,/data-report-army-list/);
   assert.doesNotMatch(html,/data-report-army=|occupied|部队占领/);
 }
});

test('legacy saves allocate unique IDs above all surviving links',()=>{
 const s={campaignEvents:[{id:'ev-12'}],battles:[{},{id:'legacy-battle-1'},{id:'battle-7'}]};
 initializeReports(s);
 assert.equal(s.battles[0].id,'legacy-battle-8');
 assert.equal(s.nextBattle,9);
 assert.equal(recordEvent(s,{type:'construction'}).id,'ev-13');
});
