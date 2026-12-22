import assert from 'node:assert/strict';
import {newGrandGame,tick,nationalBudget} from '../engine.js';
import {researchInnovation,adoptIdea,removeIdea,expandIdeaSlot,activeEffects} from '../development.js';
import {importCampaign,exportCampaign} from '../save-files.js';

const standard=['rhetorical-education','central-administration','diplomatic-accommodation','public-works','legion-training'];
for(const side of ['senate','egypt']){
 const ideas=side==='egypt'?['tax-farming','hardline-diplomacy','central-administration','rhetorical-education','legion-training']:standard;
 let s=newGrandGame(side),elapsed=0;
 const d=()=>s.development[side],f=()=>s.factions[side];
 function advance(){
  tick(s);elapsed++;
  assert.ok(elapsed<=60&&!s.terminalResult,JSON.stringify({side,elapsed,cash:f().treasury,net:nationalBudget(s,side).projectedNet}));
  const before=d(),cash=f().treasury,net=nationalBudget(s,side).projectedNet;
  s=importCampaign(exportCampaign(s));
  assert.deepEqual(d(),before);
  assert.equal(f().treasury,cash);
  assert.equal(nationalBudget(s,side).projectedNet,net);
 }
 function pay(action,...args){
  for(;;){
   const cash=f().treasury,legitimacy=f().legitimacy,result=action(s,side,...args);
   if(result.ok){
    if(result.emergency){
     assert.equal(action,removeIdea);
     assert.equal(f().treasury,cash);
     assert.equal(f().legitimacy,legitimacy-5);
     console.log({side,elapsed,emergency:true,cash});
    }else assert.ok(f().treasury<cash);
    return;
   }
   assert.equal(result.reason,'treasury',args.join(' '));
   advance();
  }
 }
 for(const id of ideas){
  const effects=activeEffects(s,side);
  pay(researchInnovation,'idea',id);
  while(d().research)advance();
  assert.deepEqual(activeEffects(s,side),effects);
  pay(adoptIdea,id);
  while(d().adoption)advance();
  assert.notDeepEqual(activeEffects(s,side),effects);
 }
 assert.deepEqual(Object.values(d().slots).flat().sort(),[...ideas].sort());
 const filled=elapsed;
 assert.equal(expandIdeaSlot(s,side,'military').reason,'knowledge');
 pay(researchInnovation,'idea','frontier-defense');
 while(d().research)advance();
 pay(expandIdeaSlot,'military');
 pay(removeIdea,'military');
 while(d().adoption||d().expansion)advance();
 assert.deepEqual(d().slots.military,[null,null]);
 pay(adoptIdea,'legion-training',1);
 while(d().adoption||elapsed<36)advance();
 assert.deepEqual(d().slots.military,[null,'legion-training']);
 assert.equal(activeEffects(s,side).recruitMorale,6);
 console.log({side,filled,elapsed,treasury:f().treasury,net:nationalBudget(s,side).projectedNet});
}
