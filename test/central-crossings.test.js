import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {newGrandGame,army,region,previewMarch,moveArmy,tick,upgradeSave} from '../engine.js';
import {grandRouteCoordinates,GRAND_ROUTES} from '../grand-map-data.js';
import {edgeMonths} from '../grand-operations.js';

const links=[
 ['anatolia','t089',['Büyük Menderes'],1],
 ['anatolia','t091',['Büyük Menderes'],1],
 ['roma','t014',['Tevere','Tevere'],0],
 ['t025','t023',['Ofanto'],1],
 ['t074','epirus',['Drin'],1],
 ['t074','t077',['Drin'],1],
 ['t049','t002',['Po','Ticino'],2],
 ['t049','t004',[],0]
];
test('Mediterranean road geometry crosses the intended channels in either direction',()=>{
 const audit=JSON.parse(execFileSync(process.execPath,['tools/river-link-audit.mjs'],{encoding:'utf8'}));
 for(const [a,b,rivers] of links){
  const path=grandRouteCoordinates(a,b);
  assert.ok(path.length>3);
  assert.deepEqual(path,grandRouteCoordinates(b,a).reverse());
  const entry=[...audit.marked,...audit.unmarked].find(r=>[r.from,r.to].includes(a)&&[r.from,r.to].includes(b));
  assert.deepEqual(entry?.hits.map(h=>h.name).sort()??[],rivers);
 }
});

for(const [a,b,rivers,delay] of links)test(a+' to '+b+' respects the road and existing bridge capacity',()=>{
 const s=newGrandGame('senate');
 const edge=GRAND_ROUTES.find(([x,y])=>[x,y].includes(a)&&[x,y].includes(b))[3];
 assert.equal(edge.river,rivers.length>0);
 for(const [from,to] of [[a,b],[b,a]]){
  const origin=region(s,from),target=region(s,to);
  const base=edgeMonths(edge,target,origin);
  for(const count of [1,2]){
   const start={...origin,buildings:['bridge']},end={...target,buildings:count===2?['bridge']:[]};
   assert.equal(edgeMonths(edge,end,start),base-Math.min(count,delay));
  }
 }
});

test('the two Tiber passages are usable without new construction after save restoration',()=>{
 let s=newGrandGame('senate');
 const plan=previewMarch(s,'pompey','t014');
 assert.equal(plan.path[0].existingBridges,2);
 assert.equal(plan.path[0].riverDelay,0);
 assert.equal(moveArmy(s,'pompey','t014').months,1);
 s=upgradeSave(JSON.parse(JSON.stringify(s)));
 tick(s);
 assert.equal(army(s,'pompey').region,'t014');
});

test('Carian marches turn south east of the gulf and retain the crossing after a reload',()=>{
 for(const id of ['t089','t091']){
  let s=newGrandGame('senate');
  army(s,'italy').region='anatolia';
  for(const site of ['anatolia',id])region(s,site).owner='senate';
  const points=grandRouteCoordinates('anatolia',id);
  assert.ok(points.some(([x,y])=>x>27.7&&y<37.55));
  assert.ok(points.filter(([x])=>x<27.5).every(([,y])=>y>37.85||y<37.54));
  const [leg]=previewMarch(s,'italy',id).path;
  assert.deepEqual(leg.riverName,['Maeander','迈安德河']);
  assert.equal(leg.riverDelay,1);
  assert.equal(moveArmy(s,'italy',id).months,2);
  tick(s);
  s=upgradeSave(JSON.parse(JSON.stringify(s)));
  assert.notEqual(army(s,'italy').region,id);
  tick(s);
  assert.equal(army(s,'italy').region,id);
 }
});
