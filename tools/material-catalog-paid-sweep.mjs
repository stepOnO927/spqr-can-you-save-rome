// Exercise every material invention's normal research and save path. Grain
// Storage is starting knowledge for every playable court, so check it as such.
import assert from 'node:assert/strict';
import {newGrandGame,tick,researchInnovation,upgradeSave} from '../engine.js';
import {MATERIALS,development,researchTerms} from '../development.js';
import {developmentPanel} from '../development-ui.js';

const failed=[],starting=[];let paid=0;
for(const invention of MATERIALS){
 const owner=['roadmaking','port-facilities','shipyard-craft'].includes(invention.id)?'egypt':'senate',s=newGrandGame(owner),d=development(s,owner);
 s.factions[owner].treasury=10000;
 if(d.knownMaterial.includes(invention.id)){
  starting.push(invention.id);
  assert.equal(researchInnovation(s,owner,'material',invention.id).reason,'unavailable');
 }else{
  d.knownMaterial.push(...invention.prerequisites.filter(id=>!d.knownMaterial.includes(id)));
  const terms=researchTerms(s,owner,'material',invention.id),before=s.factions[owner].treasury;
  const started=researchInnovation(s,owner,'material',invention.id);
  if(!started.ok){failed.push({id:invention.id,stage:'start',reason:started.reason});continue}
  assert.equal(s.factions[owner].treasury,before-terms.cost,`${invention.id}: payment`);
  assert.equal(d.research?.remaining,terms.months,`${invention.id}: duration`);
  for(let month=0;month<15&&!d.knownMaterial.includes(invention.id);month++)tick(s);
  if(!d.knownMaterial.includes(invention.id)){failed.push({id:invention.id,stage:'completion'});continue}
  paid++;
 }
 const restored=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.ok(development(restored,owner).knownMaterial.includes(invention.id),`${invention.id}: save upgrade`);
 for(const [lang,index] of [['en',0],['zh',1]]){
  const html=developmentPanel(restored,lang,'material'),card=html.match(new RegExp(`<article id="tech-${invention.id}"[\\s\\S]*?<\\/article>`))?.[0];
  assert.ok(card,`${invention.id}: ${lang} card missing`);
  assert.ok(card.includes(invention.name[index]),`${invention.id}: ${lang} name missing`);
  assert.ok(card.includes(invention.source.url),`${invention.id}: ${lang} source missing`);
  assert.doesNotMatch(card,/\b(?:undefined|NaN)\b/,`${invention.id}: ${lang} malformed card`);
 }
}
assert.deepEqual(failed,[]);
assert.equal(paid+starting.length,MATERIALS.length);
console.log(JSON.stringify({count:MATERIALS.length,paid,starting,bilingualCards:MATERIALS.length*2,failed}));
