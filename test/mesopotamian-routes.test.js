import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,region,moveArmy,previewMarch,tick,upgradeSave} from '../engine.js';
import {development,constructionCheck,startConstruction} from '../development.js';
import {grandRouteCoordinates} from '../grand-map-data.js';

function opening(){
 const s=newGrandGame('parthia');
 development(s,'parthia').knownMaterial.push('bridge-engineering');
 return s;
}
const unit=s=>s.armies.find(a=>a.id==='parthiaarmy');

test('Seleucia roads name the Tigris and the Arbela route uses the same bend in either direction',()=>{
 const s=opening();
 for(const id of ['t118','t119','t120']){
  const path=previewMarch(s,unit(s).id,id).path;
  assert.deepEqual(path.map(step=>step.id),[id]);
  assert.deepEqual(path[0].riverName,['Tigris','底格里斯河']);
  assert.equal(path[0].riverDelay,1);
 }
 const north=grandRouteCoordinates('parthia','t119');
 assert.ok(north.length>2);
 assert.deepEqual(grandRouteCoordinates('t119','parthia'),north.toReversed());
 region(s,'t119').buildings.push('bridge');
 region(s,'parthia').buildings.push('bridge');
 assert.equal(previewMarch(s,unit(s).id,'t119').months,1);
 assert.equal(previewMarch(s,unit(s).id,'t119').path[0].riverDelay,0);
});

for(const west of ['syria','t115'])test('paid works at each end shorten the double crossing from Arbela to '+west,()=>{
 let s=opening();
 region(s,west).owner='parthia';
 unit(s).region='t119';
 const check=(delay)=>{
  const plan=previewMarch(s,unit(s).id,west);
  assert.deepEqual(plan.path.map(step=>step.id),[west]);
  assert.equal(plan.months,3+delay);
  assert.equal(plan.path[0].riverCount,2);
  assert.equal(plan.path[0].riverDelay,delay);
  assert.deepEqual(plan.path[0].riverName,['Tigris and Euphrates','底格里斯河与幼发拉底河']);
 };
 check(2);
 for(const [site,remaining] of [['t119',1],[west,0]]){
  const before=s.factions.parthia.treasury;
  const quote=constructionCheck(s,'parthia',site,'bridge');
  assert.ok(startConstruction(s,'parthia',site,'bridge').ok);
  assert.equal(s.factions.parthia.treasury,before-quote.cost);
  check(remaining+1);
  for(let i=0;i<4;i++)tick(s);
  assert.ok(region(s,site).buildings.includes('bridge'));
  s=upgradeSave(JSON.parse(JSON.stringify(s)));
  check(remaining);
 }
 assert.equal(moveArmy(s,unit(s).id,west).months,3);
 tick(s);
 s=upgradeSave(JSON.parse(JSON.stringify(s)));
 tick(s);
 assert.equal(unit(s).region,'t119');
 tick(s);
 assert.equal(unit(s).region,west);
 assert.equal(previewMarch(s,unit(s).id,'t119').months,3);
});
