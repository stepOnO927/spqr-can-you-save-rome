import {contains} from '../geo-contains.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import historical from '../historical-territories.js';
import {REGIONS} from '../data.js';
import {MARCH_POINTS} from '../march-geography.js';
import {contextAreas,contextById} from '../context-areas.js';

test('operational districts supplement uncovered theaters and contain their navigation points',()=>{
 const mapped=new Set(historical.features.flatMap(f=>f.properties.regions));
 assert.deepEqual(new Set(contextById.keys()),new Set(REGIONS.map(r=>r.id).filter(id=>!mapped.has(id))));
 assert.equal(contextById.size,contextAreas.features.length);
 for(const {properties:p,geometry:g} of contextAreas.features){
  assert.ok(p.source&&p.en&&p.zh&&p.url.startsWith('https://')&&!p.regions);
  const [x,y]=MARCH_POINTS[p.id];
  assert.equal(p.kind,'operational');
  assert.equal(p.historicalBoundary,false);
  assert.ok(contains({geometry:g},x,y),p.id);
  for(const [ring] of g.coordinates){
   assert.deepEqual(ring[0],ring.at(-1));
   assert.ok(ring.length>=7&&ring.every(([u,v])=>Math.abs(u)<=180&&Math.abs(v)<=90));
   assert.ok(ring.slice(1).reduce((sum,[u,v],i)=>sum+ring[i][0]*v-ring[i][1]*u,0)>0);
   for(let i=0;i<ring.length-1;i++)for(let j=i+2;j<ring.length-1;j++){
    if(i===0&&j===ring.length-2)continue;
    const side=([a,b],[c,d],[e,f])=>Math.sign((c-a)*(f-b)-(d-b)*(e-a));
    const [a,b,c,d]=[ring[i],ring[i+1],ring[j],ring[j+1]];
    assert.ok(side(a,b,c)*side(a,b,d)>0||side(c,d,a)*side(c,d,b)>0,p.id);
   }
  }
 }
});

test('operational boundaries preserve detached islands and oasis gaps without claiming the desert',()=>{
 const hits=(x,y)=>contextAreas.features.filter(f=>contains(f,x,y)).map(f=>f.properties.id);
 assert.equal(contextById.size,11);
 for(const id of contextById.keys())assert.deepEqual(hits(...MARCH_POINTS[id]),[id]);
 for(const point of [[16.18,43.06],[16.49,43.54]])assert.deepEqual(hits(...point),['illyricum']);
 for(const point of [[94.66,40.14],[98.5,39.74],[100.45,38.93],[102.64,37.93]])assert.deepEqual(hits(...point),['hanHexi']);
 for(const point of [[96.6,40],[16.25,43.28],[89,39.9],[82,39]])assert.deepEqual(hits(...point),[]);
});
