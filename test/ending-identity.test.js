import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,upgradeSave,endCampaign} from '../engine.js';
import {normalizeProfile,recordCampaign,campaignReceipt,exportProfile,importProfile} from '../legacy/legacy-core.js';
import {campaignEndingHtml} from '../achievement-ui.js';

function branch(campaign,region){
 const s=structuredClone(campaign);
 s.year=-48;s.month=1;
 s.campaignEvents=[{year:s.year,month:1,type:'control',regionId:region,newOwner:s.player,previousOwner:'caesar'}];
 s.factions[s.player].treasury=region==='roma'?45:99;
 endCampaign(s,'retired');
 return s;
}
for(const player of ['senate','egypt'])test(player+' same-month branches cannot merge stories or collect again',()=>{
 const start=newGrandGame(player),first=branch(start,'roma'),other=branch(start,'narbo');
 assert.equal(first.legacyRunId,other.legacyRunId);
 assert.notEqual(first.achievementState.endingId,other.achievementState.endingId);
 const p=normalizeProfile({});
 assert.equal(campaignReceipt(p,start),null);
 assert.equal(campaignEndingHtml(start,'en',{status:'recorded',coins:80}),'');
 assert.equal(campaignReceipt(p,first).status,'unsaved');
 const coins=p.coins;
 recordCampaign(p,first);
 const saved=importProfile(exportProfile(p));
 const receipt=campaignReceipt(saved,first);
 assert.equal(receipt.status,'recorded');
 assert.ok(receipt.coins>0);
 assert.equal(receipt.coins,p.coins-coins);
 const before=structuredClone(saved);
 assert.deepEqual(recordCampaign(saved,upgradeSave(structuredClone(other))),[]);
 assert.deepEqual(saved,before);
 assert.equal(campaignReceipt(saved,other).status,'alternate');
 assert.match(campaignEndingHtml(other,'en',campaignReceipt(saved,other)),/Another ending/);
 const reloaded=upgradeSave(JSON.parse(JSON.stringify(first)));
 assert.deepEqual(recordCampaign(saved,reloaded),[]);
 assert.deepEqual(campaignReceipt(saved,reloaded),receipt);
 assert.equal(saved.coins,before.coins);
 saved.archive=[];
 assert.equal(campaignReceipt(saved,reloaded).status,'archived');
 assert.deepEqual(recordCampaign(saved,reloaded),[]);
 assert.equal(saved.coins,before.coins);
});
test('older endings without an identity reject conflicting witnessed events but still restore missing pages',()=>{
 const p=normalizeProfile({}),start=newGrandGame('egypt'),a=branch(start,'roma'),b=branch(start,'narbo');
 delete a.achievementState.endingId;delete b.achievementState.endingId;
 recordCampaign(p,a);
 const saved=structuredClone(p);
 recordCampaign(p,b);
 assert.deepEqual(p,saved);
 delete p.archive[0].chronicle;
 recordCampaign(p,a);
 assert.deepEqual(p.archive[0].chronicle,saved.archive[0].chronicle);
 assert.equal(p.coins,saved.coins);
});
