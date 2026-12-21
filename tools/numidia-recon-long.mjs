// Normal opening resources. This measures the opportunity cost in peacetime.
// The paired scouting tests exercise contact with an explicitly hostile neighbor.
import assert from 'node:assert/strict';
import {newGrandGame,tick,researchInnovation,adoptIdea,upgradeSave} from '../engine.js';
import {development,activeEffects} from '../development.js';
for(const seed of [14,2027]){
 for(const idea of [null,'field-reconnaissance','numidian-mounted-scouts']){
  let s=newGrandGame('numidia');
  const owner=s.player;
  s.seed=seed;
  const opening=s.factions[owner].treasury;
  if(idea)assert.ok(researchInnovation(s,owner,'idea',idea).ok);
  let activeMonths=0,deficitMonths=0;
  for(let i=0;i<36;i++){
   const d=development(s,owner);
   if(idea&&d.knownIdeas.includes(idea)&&!d.adoption&&d.slots.military[0]!==idea)assert.ok(adoptIdea(s,owner,idea,0).ok);
   tick(s);
   if(activeEffects(s,owner).scoutReliability)activeMonths++;
   if(s.factions[owner].treasury<0)deficitMonths++;
   if(i===17)s=upgradeSave(JSON.parse(JSON.stringify(s)));
  }
  assert.equal(s.year,-46);
  assert.equal(s.month,1);
  assert.equal(development(s,owner).slots.military[0],idea);
  console.log(JSON.stringify({seed,idea,opening,activeMonths,deficitMonths,treasury:s.factions[owner].treasury,food:s.factions[owner].food}));
 }
}
