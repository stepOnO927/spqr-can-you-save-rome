import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,upgradeSave} from '../engine.js';
import {endCampaign} from '../achievement-system.js';
import {advanceObservedMonth,observationEnd} from '../tools/observed-month.mjs';

test('observer clock stops on formal closure, including after a reload',()=>{
 const s=newGrandGame('parthia');
 assert.ok(advanceObservedMonth(s));
 endCampaign(s,'retired');
 const loaded=upgradeSave(JSON.parse(JSON.stringify(s)));
 const before=JSON.stringify(loaded);
 assert.equal(advanceObservedMonth(loaded),false);
 assert.equal(JSON.stringify(loaded),before);
 const result=observationEnd(loaded,120,1);
 assert.equal(result.fullHorizon,false);
 assert.ok(result.terminal);
 assert.equal(result.lastMonth,2);
});

test('observer clock counts a terminal defeat once and does not stop for an unrelated Roman settlement',()=>{
 const s=newGrandGame('parthia');
 s.civilWarOutcome={kind:'settlement',winner:'senate',loser:'caesar',year:s.year,month:s.month};
 assert.ok(advanceObservedMonth(s));
 for(const r of s.regions)if(r.owner===s.player)r.owner='egypt';
 s.armies=s.armies.filter(a=>a.owner!==s.player);
 assert.ok(advanceObservedMonth(s));
 assert.equal(s.achievementState.result,'defeat');
 assert.equal(advanceObservedMonth(s),false);
 assert.equal(observationEnd(s,2,2).fullHorizon,true);
 assert.equal(observationEnd(s,120,2).observerResult,'defeat');
});

test('observer clock advances directly from December 1 BCE to January 1 CE',()=>{
 const s=newGrandGame('parthia');s.year=-1;s.month=12;
 assert.ok(advanceObservedMonth(s));
 assert.deepEqual([s.year,s.month],[1,1]);
});
