// Compare paid military-slot choices in the same player-commanded front.
// First run the real UI route with SPQR_RESERVE_SAVE_PATH set to the file below.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {upgradeSave,recruit,moveArmy,previewMarch,tick} from '../engine.js';

const savePath=resolve(import.meta.dirname,'..',process.env.SPQR_RESERVE_SAVE_PATH||'outputs/reserve-mobilization-paid-save.json');
const saved=JSON.parse(await readFile(savePath,'utf8'));
assert.equal(saved.player,'senate');
assert.equal(saved.development.senate.slots.military[0],'reserve-mobilization');

for(const seed of [101,503,2027,8191]){
 const outcomes=[];
 for(const policy of ['reserve-mobilization','legion-training',null]){
  const state=upgradeSave(structuredClone(saved));
  state.seed=seed;
  state.development.senate.slots.military[0]=policy;
  const ids=[];
  for(let n=0;n<3;n++){
   assert.equal(recruit(state,'t014','senate'),true);
   ids.push(state.armies.at(-1).id);
  }
  const startingMorale=ids.map(id=>state.armies.find(unit=>unit.id===id).morale);
  for(const id of ids){
   assert.equal(previewMarch(state,id,'t012').ok,true);
   assert.equal(moveArmy(state,id,'t012').ok,true);
  }
  tick(state);
  const battle=state.battles.find(entry=>entry.meeting&&entry.defender.owner==='senate'&&entry.defender.formations?.some(unit=>ids.includes(unit.id)));
  assert.ok(battle,'the three ordered armies should meet Caesar in a real battle');
  assert.deepEqual(new Set(battle.defender.formations.map(unit=>unit.id)),new Set(ids));
  outcomes.push({policy:policy||'none',startingMorale,combatPower:battle.defender.power,casualties:battle.lossD,winner:battle.attackerWins?battle.attacker.owner:battle.defender.owner});
 }
 console.log(JSON.stringify({seed,outcomes}));
}
