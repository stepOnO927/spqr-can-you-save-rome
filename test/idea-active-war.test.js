import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,army,region,resolveBattle,recruit} from '../engine.js';

const trained=state=>{
 const copy=structuredClone(state),ideas=copy.development.caesar;
 ideas.knownIdeas.push('legion-training');ideas.slots.military[0]='legion-training';
 return copy;
};

test('adopted legion training changes a real civil-war attack and a later levy',()=>{
 const opening=newGrandGame('caesar'),plain=structuredClone(opening),equipped=trained(opening);
 for(const state of [plain,equipped]){
  const attacker=army(state,'xiii');
  attacker.move={to:'italiaN',remaining:1};
  resolveBattle(state,attacker,army(state,'italy'),region(state,'italiaN'));
 }
 const without=plain.battles[0],withIdea=equipped.battles[0];
 assert.equal(withIdea.roll,without.roll,'the same campaign opening and random draw isolate the active idea');
 assert.equal(withIdea.defender.power,without.defender.power);
 assert.ok(Math.abs(withIdea.attacker.power/without.attacker.power-1.06)<.001);
 assert.ok(withIdea.lossA<=without.lossA);

 const untrainedLevy=structuredClone(opening),trainedLevy=trained(opening);
 assert.equal(recruit(untrainedLevy,'cisalpine','caesar'),true);
 assert.equal(recruit(trainedLevy,'cisalpine','caesar'),true);
 assert.equal(trainedLevy.armies.at(-1).morale-untrainedLevy.armies.at(-1).morale,6);
});
