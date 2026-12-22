import assert from 'node:assert/strict';
import {newGrandGame,tick,upgradeSave,recruitFigure} from '../engine.js';
import {researchInnovation,adoptIdea,ideaAdoptionPlan,activeEffects} from '../development.js';
import {releaseFigure,figureActive} from '../great-figures.js';

const owner='senate',id='senatorial-consultation';
function month(s){
 tick(s);
 return upgradeSave(JSON.parse(JSON.stringify(s)));
}
let s=newGrandGame(owner);
s.difficulty='standard';
const start=s.factions.senate.treasury;
assert.ok(recruitFigure(s,owner,'cato').ok);
assert.equal(s.factions.senate.treasury,start-20);
assert.ok(researchInnovation(s,owner,'idea',id).ok);
assert.ok(s.factions.senate.treasury<start-20);
s=month(s);
assert.equal(figureActive(s,owner,'statesman'),false);
s=month(s);
assert.ok(figureActive(s,owner,'statesman'));
for(const when of ['retain','before','after']){
 let run=structuredClone(s);
 const funds=run.factions.senate.treasury;
 if(when==='before')assert.ok(releaseFigure(run,owner,'cato').ok);
 const plan=ideaAdoptionPlan(run,owner,id);
 assert.equal(plan.months,when==='before'?2:1);
 assert.ok(adoptIdea(run,owner,id).ok);
 if(when==='after')assert.ok(releaseFigure(run,owner,'cato').ok);
 assert.equal(funds-run.factions.senate.treasury,12);
 let activated;
 for(let i=1;i<=10;i++){
  run=month(run);
  const active=run.development.senate.slots.government.includes(id);
  assert.equal(active,i>=plan.months);
  if(active)activated??=run.month;
  assert.equal(!!activeEffects(run,owner).consultationSupport,active);
  assert.equal(figureActive(run,owner,'statesman'),when==='retain');
 }
 console.log(JSON.stringify({when,activated,monthsPlayed:12,treasury:run.factions.senate.treasury,stability:run.factions.senate.stability}));
}
