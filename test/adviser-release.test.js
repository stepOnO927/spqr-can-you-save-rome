import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,upgradeSave} from '../engine.js';
import {figureStatus,recruitFigure,releaseFigure,advanceFigures,figureActive} from '../great-figures.js';
import {ideaAdoptionPlan,adoptIdea} from '../development.js';

function appoint(){
 const s=newGrandGame('senate'),before=s.factions.senate.treasury;
 const order=recruitFigure(s,'senate','cato');
 assert.ok(order.ok);
 assert.equal(releaseFigure(s,'senate','cato').ok,false);
 for(let i=0;i<order.months;i++)advanceFigures(s);
 assert.ok(figureActive(s,'senate','statesman'));
 assert.equal(s.factions.senate.treasury,before-20);
 return s;
}
test('release frees a suspended specialist seat across reload without recalling the missing person or refunding travel',()=>{
 const s=appoint(),p=s.world.characters.cato;
 p.missing=true;
 assert.equal(figureActive(s,'senate','statesman'),false);
 assert.equal(figureStatus(s,'senate','lepidus').postFilled,true);
 const balance=s.factions.senate.treasury;
 assert.equal(releaseFigure(s,'caesar','cato').ok,false);
 assert.equal(releaseFigure(s,'senate','lepidus').ok,false);
 assert.ok(releaseFigure(s,'senate','cato').ok);
 assert.equal(releaseFigure(s,'senate','cato').ok,false);
 const restored=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.equal(restored.factions.senate.treasury,balance);
 assert.equal(restored.world.characters.cato.missing,true);
 assert.equal(figureStatus(restored,'senate','lepidus').reason,'diplomacy');
 assert.equal(figureStatus(restored,'senate','cato').reason,'unavailable');
});
test('a released statesman no longer advises new reforms, while paid work keeps its schedule',()=>{
 const s=appoint(),d=s.development.senate,id='senatorial-consultation';
 if(!d.knownIdeas.includes(id))d.knownIdeas.push(id);
 const plan=()=>ideaAdoptionPlan(s,'senate',id);
 const months=plan().months;
 assert.ok(plan().adviserActive);
 assert.ok(adoptIdea(s,'senate',id).ok);
 const underway=structuredClone(d.adoption);
 assert.ok(releaseFigure(s,'senate','cato').ok);
 assert.deepEqual(d.adoption,underway);
 assert.equal(plan().months,months+1);
 const balance=s.factions.senate.treasury;
 const order=recruitFigure(s,'senate','cato');
 assert.ok(order.ok);
 assert.equal(s.factions.senate.treasury,balance-20);
 assert.equal(plan().adviserActive,false);
 for(let i=0;i<order.months;i++)advanceFigures(s);
 assert.ok(plan().adviserActive);
});
test('duplicate saved appointments cannot grant expertise in unrelated disciplines',()=>{
 const s=appoint();
 s.greatFigures.assignments.senate.engineer='cato';
 assert.equal(figureActive(s,'senate','engineer'),false);
 assert.ok(figureActive(s,'senate','statesman'));
});
