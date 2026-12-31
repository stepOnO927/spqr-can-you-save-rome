import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,nationalBudget,upgradeSave} from '../engine.js';

test('the two-front reserve is paid once on taking a new Caesarian command',()=>{
 const s=newGrandGame('caesar'),ai=newGrandGame('senate');
 assert.equal(ai.factions.caesar.treasury,180);
 assert.equal(s.factions.caesar.treasury,180+3*24);
 assert.equal(nationalBudget(s,'caesar').projectedNet,-13);
 for(const cash of [180,19,-12]){
  s.factions.caesar.treasury=cash;
  assert.equal(upgradeSave(JSON.parse(JSON.stringify(s))).factions.caesar.treasury,cash);
 }
});

test('home dues fund training, still charge military expansion, and end with occupation',()=>{
 for(const [id,dues] of Object.entries({egypt:1,numidia:3,mauretania:3,armenia:3,parthia:2,galatia:4,bosporus:4})){
  const s=newGrandGame(id),d=s.development[id],budget=()=>nationalBudget(s,id);
  assert.equal(budget().homeIncome,dues);
  assert.equal(budget().homeFood,id==='egypt'?0:2);
  assert.equal(budget().projectedNet,2);
  d.knownIdeas.push('legion-training');
  d.slots.military[0]='legion-training';
  assert.equal(budget().projectedNet,0);
  s.armies.find(a=>a.owner===id).men+=3000;
  assert.ok(budget().projectedNet<0);
  s.regions.find(r=>r.id===id).owner='senate';
  assert.equal(budget().homeIncome,0);
  assert.equal(budget().homeFood,0);
 }
});
