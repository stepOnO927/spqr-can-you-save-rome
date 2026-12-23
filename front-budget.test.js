import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,previewMarch,previewRoute,moveArmy} from './engine.js?v=world-main-merge-1';

test('a deficit does not charge a nonexistent road toll',()=>{
 const s=newGame('caesar');s.factions.caesar.treasury=-45;
 assert.equal(previewMarch(s,'xiii','narbo').ok,true);
 assert.equal(previewRoute(s,'xiii',['narbo']).ok,true);
 assert.equal(moveArmy(s,'xiii','narbo').ok,true);
 assert.equal(s.factions.caesar.treasury,-45);
});
test('shipping must still be paid for in a deficit',()=>{
 const s=newGame('senate');s.factions.senate.treasury=-5;
 s.armies.find(a=>a.id==='pompey').region='italiaS';
 assert.equal(previewMarch(s,'pompey','epirus').reason,'transport');
});