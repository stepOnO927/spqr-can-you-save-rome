import test from 'node:test';
import assert from 'node:assert/strict';
import historical from '../historical-territories.js';
import {REGIONS} from '../data.js';
import {MARCH_POINTS} from '../march-geography.js';
import {contextAreas,contextById} from '../context-areas.js';

test('schematic areas supplement uncovered theaters and contain their navigation points',()=>{
 const mapped=new Set(historical.features.flatMap(f=>f.properties.regions));
 assert.deepEqual(new Set(contextById.keys()),new Set(REGIONS.map(r=>r.id).filter(id=>!mapped.has(id))));
 assert.equal(contextById.size,contextAreas.features.length);
 for(const {properties:p,geometry:g} of contextAreas.features){
  assert.ok(p.source&&p.en&&p.zh&&p.url.startsWith('https://')&&!p.regions);
  const [x,y]=MARCH_POINTS[p.id];
  let inside=false;
  for(const [ring] of g.coordinates){
   assert.deepEqual(ring[0],ring.at(-1));
   assert.ok(ring.length>=4&&ring.every(([u,v])=>Math.abs(u)<=180&&Math.abs(v)<=90));
   const edges=ring.slice(1).map(([u,v],i)=>{
    const [a,b]=ring[i];
    return (u-a)*(y-b)-(v-b)*(x-a);
   });
   assert.ok(edges.reduce((a,b)=>a+b,0)>0);
   if(edges.every(c=>c>=0))inside=true;
  }
  assert.ok(inside,p.id);
 }
});
