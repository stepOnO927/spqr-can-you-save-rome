import {tick,upgradeSave} from '../engine.js';
import {orderFleet} from '../naval.js';
import {adriaticConvoy,intercept} from '../tools/adriatic-convoy.mjs';
import {endCampaign} from '../achievement-system.js';
import {normalizeProfile,recordCampaign,exportProfile,importProfile} from '../legacy/legacy-core.js';

function encounter(){
 const {s,escort,convoy}=adriaticConvoy();
 intercept(s);
 assert.ok(orderFleet(s,'senate',escort,'screen',convoy).ok);
 tick(s);
 const b=s.naval.reports.find(r=>r.kind==='battle'&&r.participants.includes(convoy));
 assert.ok(b);
 return {s,b};
}
import test from 'node:test';
import assert from 'node:assert/strict';
import {archivePanelHtml} from '../legacy/archive-ui.js';
import {navalJournal,recordNavalEntry} from '../naval-journal.js';

test('escorted interception survives save, retirement and profile backup without enemy manifest or duplicate coins',()=>{
 const {s}=encounter(),p=normalizeProfile({});
 recordCampaign(p,s);
 assert.equal(p.archive.length,0);
 const loaded=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.deepEqual(navalJournal(loaded),navalJournal(s));
 assert.ok(endCampaign(loaded,'retired').ok);
 recordCampaign(p,loaded);
 const coins=p.coins;
 recordCampaign(p,loaded);
 assert.equal(p.coins,coins);
 assert.equal(p.archive.length,1);
 const restored=importProfile(exportProfile(p)),log=restored.archive[0].navalHistory;
 assert.deepEqual(log,navalJournal(s));
 assert.equal(log.total,1);
 assert.equal(log.sailors,216);
 assert.equal(log.troops,274);
 assert.deepEqual(log.recent[0].observedSailors,[50,200]);
 assert.doesNotMatch(JSON.stringify(log),/caesar|126|levy1/);
 assert.match(archivePanelHtml(restored),/Adriatic Sea[\s\S]*50–200/);
 assert.match(archivePanelHtml(restored,'zh'),/亚得里亚海[\s\S]*水手伤亡 216/);
});
test('old saves retain surviving engagements once and unrelated encounters are excluded',()=>{
 const {s,b}=encounter();
 delete s.naval.playerJournal;
 s.naval.nextReport+=100;
 recordNavalEntry(s,{kind:'trade'});
 s.naval.reports=[];
 recordNavalEntry(s,{...b,participants:['caesar-adriatic']});
 assert.equal(navalJournal(s).total,1);
 assert.ok(navalJournal(s).partial);
});
test('rolling history keeps totals beyond the detail limit',()=>{
 const {s,b}=encounter();
 for(let i=0;i<80;i++)recordNavalEntry(s,{...b,year:-i-1,id:'sample'+i});
 const log=navalJournal(s);
 assert.equal(log.total,81);
 assert.equal(log.recent.length,24);
 assert.equal(log.recent[0].year,-80);
 assert.equal(log.sailors,81*216);
 assert.equal(log.troops,81*274);
});
