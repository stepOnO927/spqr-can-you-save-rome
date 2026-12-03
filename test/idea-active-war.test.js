import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,army,region,resolveBattle,recruit} from '../engine.js';

const trained=state=>{
 const copy=structuredClone(state),ideas=copy.development.caesar;
 ideas.knownIdeas.push('legion-training');ideas.slots.military[0]='legion-training';
 return copy;
};

const borderDefense=state=>{
 const copy=structuredClone(state),ideas=copy.development.caesar;
 ideas.knownIdeas.push('frontier-defense');ideas.slots.military[0]='frontier-defense';
 return copy;
};

test('prepared border defense trades attack power for defense in actual battles',()=>{
 const opening=newGrandGame('caesar');
 const run=(state,attackerId,defenderId,targetId)=>{
  const attacker=army(state,attackerId),target=region(state,targetId);
  attacker.move={to:targetId,remaining:1};
  resolveBattle(state,attacker,army(state,defenderId),target);
  return state.battles[0];
 };
 const plainDefense=run(structuredClone(opening),'italy','xiii','cisalpine');
 const preparedDefense=run(borderDefense(opening),'italy','xiii','cisalpine');
 assert.equal(preparedDefense.roll,plainDefense.roll);
 assert.equal(preparedDefense.attacker.power,plainDefense.attacker.power);
 assert.ok(Math.abs(preparedDefense.defender.power/plainDefense.defender.power-1.09)<.001);

 const plainAttack=run(structuredClone(opening),'xiii','italy','italiaN');
 const preparedAttack=run(borderDefense(opening),'xiii','italy','italiaN');
 assert.equal(preparedAttack.roll,plainAttack.roll);
 assert.equal(preparedAttack.defender.power,plainAttack.defender.power);
 assert.ok(Math.abs(preparedAttack.attacker.power/plainAttack.attacker.power-.98)<.001);
});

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
