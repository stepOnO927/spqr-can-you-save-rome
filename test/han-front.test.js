import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,army,moveArmy,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {drawMap,mapPoint} from '../map.js?v=world-main-merge-1';
import {hanCamera} from '../han-front.js';
import {initializeExperience,tutorialStep} from '../experience.js?v=world-main-merge-1';

test('Han campaign renders five distinct seats, legal roads and real army orders',()=>{
 const s=newGame('han');
 initializeExperience(s,{guided:true,openingLetter:true});
 assert.match(tutorialStep(s).title[1],/汉朝/);
 assert.ok(JSON.stringify(s).includes('长安军情初报'));
 const ids=['hanGuanzhong','hanHenan','hanShu','hanHexi','shanshanOasis'];
 assert.equal(new Set(ids.map(id=>mapPoint(id).join())).size,5);
 for(const width of [390,800,1120,1440]){
  const view=hanCamera(width),[x,y,w,h]=view;
  for(const id of ids){
   const [u,v]=mapPoint(id);
   assert.ok(u>x&&u<x+w&&v>y&&v<y+h,id);
  }
  for(const mode of ['terrain','political']){
   const svg=drawMap(s,{view,mode,lang:'zh',worldW:2709});
   for(const id of ids)assert.ok(svg.includes('data-map-group="'+id+'"'));
   assert.equal(svg.match(/data-han-road=/g)?.length,4);
   for(const a of s.armies.filter(a=>a.owner==='han'))assert.ok(svg.includes('data-army="'+a.id+'"'));
   assert.doesNotMatch(svg,/NaN/);
  }
 }
 assert.ok(moveArmy(s,'hanCapitalGuard','hanHenan').ok);
 const copy=JSON.parse(JSON.stringify(s));
 upgradeSave(copy);
 assert.equal(army(copy,'hanCapitalGuard').move.to,'hanHenan');
});
test('Roman opening does not render Han overlays',()=>{
 const svg=drawMap(newGame(),{view:[0,0,1200,650],lang:'en',mode:'political'});
 assert.doesNotMatch(svg,/han-town|data-han-road/);
});
