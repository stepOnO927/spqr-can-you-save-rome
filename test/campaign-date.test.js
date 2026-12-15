import test from 'node:test';
import assert from 'node:assert/strict';
import {campaignYear,campaignDate} from '../campaign-date.js?v=world-main-merge-1';
import {newGame,sendInquiry,tick,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {formatChronicleEntry} from '../chronicle.js?v=world-main-merge-1';
import {newHanGame,tick as tickHan,loadHanSave,serialize} from '../han/engine.js?v=world-main-merge-1';
import {attachHanWorld,advanceHanWorld,hanWorld} from '../han/world.js?v=world-main-merge-1';
import {dateLabel,usesContinuousHanCalendar,monthIndex,advanceDate} from '../han/util.js?v=world-main-merge-1';

test('continuous save years display without a historical year zero',()=>{
 assert.equal(campaignDate(12,-1,'zh'),'公元前1年12月');
 assert.equal(campaignDate(1,0,'zh'),'公元1年1月');
 assert.equal(campaignDate(1,0),'1/1 CE');
 assert.equal(campaignYear(1),'2 CE');
 assert.equal(campaignYear(NaN),'Unknown year');
});

test('letters remain delayed across the era boundary and through a save',()=>{
 let s=newGame('caesar');s.year=-1;s.month=12;
 assert.equal(sendInquiry(s,'caesar','egypt').ok,true);
 tick(s);assert.equal(s.year,0);assert.equal(s.month,1);assert.equal(s.inquiries[0].remaining,3);
 s=upgradeSave(JSON.parse(JSON.stringify(s)));tick(s);
 assert.equal(s.year,0);assert.equal(s.month,2);assert.equal(s.inquiries[0].remaining,2);
});

test('standalone and attached Han advance one continuous month and display 1 CE',()=>{
 const standalone=newHanGame('han');
 standalone.year=-1;standalone.month=12;
 const before=monthIndex(standalone);
 tickHan(standalone);
 const loaded=loadHanSave(serialize(standalone));
 assert.equal(loaded.year,0);
 assert.equal(monthIndex(loaded),before+1);
 assert.equal(dateLabel(loaded.year,loaded.month,0,usesContinuousHanCalendar(loaded)),'1/1 CE');
 assert.equal(dateLabel(loaded.year,loaded.month,1,usesContinuousHanCalendar(loaded)),'公元1年1月');
 const roman=newGame('caesar');
 attachHanWorld(roman);
 roman.year=0;roman.month=1;
 advanceHanWorld(roman);
 const attached=hanWorld(roman).state;
 assert.equal(attached.year,roman.year);
 assert.equal(attached.month,roman.month);
 assert.equal(dateLabel(attached.year,attached.month,1,true),'公元1年1月');
});

test('old positive Han saves keep their historical CE dates and existing deadlines',()=>{
 const state=newHanGame('han');delete state.calendar;
 state.year=1;state.month=1;
 const before=monthIndex(state);
 const loaded=loadHanSave(serialize(state));
 assert.equal(usesContinuousHanCalendar(loaded),false);
 assert.equal(monthIndex(loaded),before);
 assert.equal(dateLabel(loaded.year,loaded.month,0,usesContinuousHanCalendar(loaded)),'1/1 CE');
 advanceDate(loaded);
 assert.equal(monthIndex(loaded),before+1);
});

test('intelligence chronicle dates do not mislabel the new era',()=>{
 const entry={kind:'intelligence',place:['Egypt','埃及'],reportedOwner:['Egypt','埃及'],source:'travelers',observationMonth:1,observationYear:0};
 assert.match(formatChronicleEntry(entry,'en'),/1\/1 CE/);
 assert.doesNotMatch(formatChronicleEntry(entry,'en'),/0 BCE/);
});
