// Build every catalog building at a legal Senate-owned site with the ordinary
// construction order. Existing road/port gates are supplied for dependent works.
import assert from 'node:assert/strict';
import {newGrandGame,tick,constructionCheck,startConstruction,upgradeSave,nationalBudget} from '../engine.js';
import {BUILDINGS,MATERIALS,development,materialProduction} from '../development.js';
import {constructionPanel} from '../development-ui.js';

const results=[];
for(const building of BUILDINGS){
 const owner='senate',s=newGrandGame(owner),d=development(s,owner);
 s.wars=[];
 s.factions[owner].treasury=10000;
 d.knownMaterial=MATERIALS.map(item=>item.id);
 d.materials={stone:100,timber:100,metal:100};
 let target=null,quote=null;
 for(const site of s.regions.filter(site=>site.owner===owner)){
  const prerequisite=building.id==='shipyard'?'port':building.id==='milestone'?'road':null;
  if(prerequisite)site.buildings.push(prerequisite);
  const check=constructionCheck(s,owner,site.id,building.id);
  if(check.ok){target=site;quote=check;break}
  if(prerequisite)site.buildings.pop();
 }
 assert.ok(target,`${building.id}: no legal owned site`);
 for(const [lang,index] of [['en',0],['zh',1]]){
  const panel=constructionPanel(s,lang,target);
  assert.ok(panel.includes(building.name[index]),`${building.id}: ${lang} name missing`);
  assert.ok(panel.includes(`data-build="${building.id}"`),`${building.id}: ${lang} order missing`);
 }
 const beforeTreasury=s.factions[owner].treasury,beforeMaterials={...d.materials};
 const order=startConstruction(s,owner,target.id,building.id,building.id==='monument'?'SENATVS POPVLVSQVE ROMANVS':'');
 assert.equal(order.ok,true,`${building.id}: order failed`);
 assert.equal(s.factions[owner].treasury,beforeTreasury-quote.cost,`${building.id}: treasury charge`);
 for(const [kind,amount] of Object.entries(building.materials))assert.equal(d.materials[kind],beforeMaterials[kind]-amount,`${building.id}: ${kind} charge`);
 const duration=target.construction.remaining;
 assert.ok(duration>=1&&duration<=building.months,`${building.id}: invalid build duration`);
 const queued=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.equal(queued.regions.find(site=>site.id===target.id).construction?.buildingId,building.id,`${building.id}: queue lost on reload`);
 for(let month=0;month<duration;month++)tick(queued);
 const finished=queued.regions.find(site=>site.id===target.id);
 assert.ok(finished.buildings.includes(building.id),`${building.id}: unfinished after ${duration} months`);
 assert.equal(finished.construction,null,`${building.id}: queue not cleared`);
 const restored=upgradeSave(JSON.parse(JSON.stringify(queued)));
 assert.ok(restored.regions.find(site=>site.id===target.id).buildings.includes(building.id),`${building.id}: building lost after reload`);
 assert.equal(constructionCheck(restored,owner,target.id,building.id).reason,'queue',`${building.id}: duplicate build accepted`);
 const control=upgradeSave(JSON.parse(JSON.stringify(restored))),controlSite=control.regions.find(site=>site.id===target.id),activeSite=restored.regions.find(site=>site.id===target.id);
 controlSite.buildings.splice(controlSite.buildings.indexOf(building.id),1);
 const activeBudget=nationalBudget(restored,owner),controlBudget=nationalBudget(control,owner),expectedIncome=building.effects.treasury||0;
 const expectedFood=building.id==='grain-mill'?Math.min(building.effects.food,Math.max(0,activeSite.food||0)):building.effects.food||0;
 assert.equal(activeBudget.buildingUpkeep-controlBudget.buildingUpkeep,building.upkeep,`${building.id}: upkeep`);
 assert.equal(activeBudget.buildingIncome-controlBudget.buildingIncome,expectedIncome,`${building.id}: income`);
 assert.equal(activeBudget.buildingFood-controlBudget.buildingFood,expectedFood,`${building.id}: food`);
 assert.equal(activeBudget.foodNet-controlBudget.foodNet,expectedFood,`${building.id}: food balance`);
 assert.equal(activeBudget.foodCapacity-controlBudget.foodCapacity,building.effects.foodCapacity||0,`${building.id}: food capacity`);
 assert.equal(activeBudget.stability-controlBudget.stability,building.effects.stability||0,`${building.id}: stability`);
 assert.equal(activeBudget.legitimacy-controlBudget.legitimacy,building.effects.legitimacy||0,`${building.id}: legitimacy`);
 assert.equal(activeBudget.projectedNet-controlBudget.projectedNet,expectedIncome-building.upkeep,`${building.id}: treasury balance`);
 if(building.id==='quarry'||building.id==='mine'){
  const kind=building.id==='quarry'?'stone':'metal',expected=building.id==='quarry'?2:activeSite.population>=6000?2:activeSite.population>=3000?1:0;
  assert.equal(materialProduction(restored,owner).total[kind]-materialProduction(control,owner).total[kind],expected,`${building.id}: material output`);
 }
 if(building.effects.loyalty||building.effects.integration){
  for(const site of [activeSite,controlSite]){site.loyalty=50;site.civicSatisfaction=50;site.integration=60}
  tick(restored);tick(control);
  assert.equal(activeSite.loyalty-controlSite.loyalty,building.effects.loyalty||0,`${building.id}: local loyalty`);
  assert.equal(activeSite.civicSatisfaction-controlSite.civicSatisfaction,building.effects.loyalty||0,`${building.id}: local satisfaction`);
  assert.equal(activeSite.integration-controlSite.integration,building.effects.integration||0,`${building.id}: local integration`);
 }
 results.push({id:building.id,site:target.id,duration});
}
console.log(JSON.stringify({count:results.length,paid:results.length,queueReloads:results.length,completed:results.length,finishedReloads:results.length,bilingualPanels:results.length*2,budgetComparisons:results.length,sites:[...new Set(results.map(result=>result.site))].length}));
