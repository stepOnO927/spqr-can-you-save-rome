// Exercise the paid research/adoption/save path for every national idea.
// Native cultural bases and the private-library gate are supplied where required;
// each idea still pays its own displayed research and adoption price.
import assert from 'node:assert/strict';
import {newGrandGame,tick,researchInnovation,adoptIdea,upgradeSave} from '../engine.js';
import {IDEAS,development,activeEffects,researchTerms,ideaAdoptionPlan} from '../development.js';
import {ideasPanel} from '../development-ui.js';
const failed=[];
for(const idea of IDEAS){
 const owner=idea.origin==='hellenic'?'senate':idea.origin||'senate',s=newGrandGame(owner),d=development(s,owner);s.factions[owner].treasury=10000;
 if(idea.requiresBuilding)s.regions.find(r=>r.id==='roma'&&r.owner===owner).buildings.push(idea.requiresBuilding);
 d.knownIdeas.push(...idea.prerequisites);
 const researchCost=researchTerms(s,owner,'idea',idea.id).cost,beforeResearch=s.factions[owner].treasury;
 const studied=researchInnovation(s,owner,'idea',idea.id);
 if(!studied.ok){failed.push({id:idea.id,stage:'research',reason:studied.reason});continue}
 assert.equal(s.factions[owner].treasury,beforeResearch-researchCost,`${idea.id}: research payment`);
 for(let i=0;i<12&&!d.knownIdeas.includes(idea.id);i++)tick(s);
 if(!d.knownIdeas.includes(idea.id)){failed.push({id:idea.id,stage:'finish'});continue}
 const adoptionCost=ideaAdoptionPlan(s,owner,idea.id,0).cost,beforeAdoption=s.factions[owner].treasury;
 const adopted=adoptIdea(s,owner,idea.id,0);
 if(!adopted.ok){failed.push({id:idea.id,stage:'adopt',reason:adopted.reason});continue}
 assert.equal(s.factions[owner].treasury,beforeAdoption-adoptionCost,`${idea.id}: adoption payment`);
 for(let i=0;i<12&&!d.slots[idea.category].includes(idea.id);i++)tick(s);
 const restored=upgradeSave(JSON.parse(JSON.stringify(s))),effects=activeEffects(restored,owner);
 if(!development(restored,owner).slots[idea.category].includes(idea.id)||Object.entries(idea.effects).some(([key,value])=>effects[key]!==value))failed.push({id:idea.id,stage:'effect',effects});
 for(const [lang,index] of [['en',0],['zh',1]]){
  const html=ideasPanel(restored,lang),card=html.match(new RegExp(`<article id="tech-${idea.id}"[\\s\\S]*?<\\/article>`))?.[0];
  assert.ok(card,`${idea.id}: ${lang} card missing`);
  assert.ok(card.includes(idea.name[index]),`${idea.id}: ${lang} name missing`);
  assert.match(card,/<span class="dev-effect /,`${idea.id}: ${lang} effect missing`);
  assert.ok(card.includes(idea.source.url),`${idea.id}: ${lang} source missing`);
  assert.doesNotMatch(card,/\b(?:undefined|NaN)\b/,`${idea.id}: ${lang} malformed card`);
 }
}
assert.deepEqual(failed,[]);
console.log(JSON.stringify({count:IDEAS.length,paid:IDEAS.length,saveReloaded:IDEAS.length,bilingualCards:IDEAS.length*2,failed}));
