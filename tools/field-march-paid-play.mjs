import assert from 'node:assert/strict';
import {newGrandGame,tick,researchInnovation,adoptIdea,upgradeSave,previewMarch,army,moveArmy} from '../engine.js';
import {development,activeEffects} from '../development.js';

const owner='senate',id='field-march-coordination';
const reload=s=>upgradeSave(JSON.parse(JSON.stringify(s)));
const s=newGrandGame(owner);
for(const key of ['legion-training',id]){
 assert.ok(researchInnovation(s,owner,'idea',key).ok);
 for(let i=0;i<12&&!development(s,owner).knownIdeas.includes(key);i++)tick(s);
 assert.ok(development(s,owner).knownIdeas.includes(key));
}
const control=reload(s),paid=reload(s),initial=paid.factions[owner].treasury;
assert.ok(adoptIdea(paid,owner,id,0).ok);
assert.equal(initial-paid.factions[owner].treasury,15);
for(let i=0;i<12&&!activeEffects(paid,owner).march;i++){tick(paid);tick(control)}
assert.equal(activeEffects(paid,owner).march,1);
assert.equal(activeEffects(control,owner).march||0,0);
function travel(state){
 let save=reload(state);
 const unit='italy',target='roma',start=army(save,unit).region;
 const plan=previewMarch(save,unit,target);
 assert.ok(plan.ok);
 const order=moveArmy(save,unit,target);
 assert.ok(order.ok);
 assert.equal(order.months,plan.months);
 const positions=[];
 for(let i=0;i<plan.months;i++){
  save=reload(save);
  tick(save);
  positions.push(army(save,unit)?.region);
 }
 const result={start,path:plan.path.map(p=>p.id),months:plan.months,positions};
 console.log(JSON.stringify(result));
 assert.equal(positions.indexOf(target)+1,plan.months);
 return result;
}
const normal=travel(control),trained=travel(paid);
assert.equal(trained.start,normal.start);
assert.deepEqual(trained.path,normal.path);
assert.equal(trained.months,normal.months-1);
