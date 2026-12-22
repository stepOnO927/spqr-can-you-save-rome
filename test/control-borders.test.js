import test from 'node:test';
import assert from 'node:assert/strict';
import {sharedEdges,borderLines} from '../map-lab/control-borders.js';
import {identity} from '../identity.js';
import territories from '../grand-territory-polygons.js';
import {newGrandGame} from '../engine.js';

const cell=(id,...rings)=>({properties:{id},geometry:{type:'MultiPolygon',coordinates:[rings]}});
const west=[[0,0],[1,0],[1,1],[0,1],[0,0]];
const east=west.map(([x,y])=>[x+1,y]);

test('opposing strokes face their own side, independent of winding or feature order',()=>{
 const owners=new Map([['w','senate'],['e','caesar']]);
 for(const w of [west,west.toReversed()])for(const e of [east,east.toReversed()]){
  const pair=[cell('w',w),cell('e',e)];
  for(const cells of [pair,pair.toReversed()]){
   const lines=borderLines(sharedEdges(cells),owners).features;
   assert.equal(lines.length,2);
   assert.deepEqual(lines.find(l=>l.properties.owner==='senate').geometry.coordinates,[[1,1],[1,0]]);
   assert.deepEqual(lines.find(l=>l.properties.owner==='caesar').geometry.coordinates,[[1,0],[1,1]]);
  }
 }
});

test('same-owner cells, missing owners, gaps and coasts do not gain borders',()=>{
 const edges=sharedEdges([cell('w',west),cell('e',east)]);
 assert.equal(edges.length,1);
 assert.equal(borderLines(edges,new Map([['w','senate']])).features.length,0);
 assert.equal(borderLines(edges,new Map([['w','senate'],['e','senate']])).features.length,0);
 assert.equal(sharedEdges([cell('w',west),cell('e',east.map(([x,y])=>[x+.001,y]))]).length,0);
});

test('an enclave retains its inside color when the surrounding ring is a hole',()=>{
 const outer=[[-1,-1],[2,-1],[2,2],[-1,2],[-1,-1]];
 const edges=sharedEdges([cell('w',west),cell('e',outer,west)]);
 const inside=borderLines(edges,new Map([['w','senate'],['e','caesar']])).features.filter(l=>l.properties.owner==='senate');
 assert.deepEqual(inside.map(l=>l.geometry.coordinates),west.slice(1).map((p,i)=>[p,west[i]]));
});

test('campaign borders update without mutating geometry or showing unit information',()=>{
 const state=newGrandGame('caesar'),owners=new Map(state.regions.map(r=>[r.id,r.owner]));
 const edges=sharedEdges(territories.features),before=borderLines(edges,owners);
 assert.ok(before.features.length>0);
 for(const line of before.features)assert.deepEqual(line.properties,{owner:line.properties.owner,color:identity(line.properties.owner).primary});
 owners.set('roma','caesar');
 assert.notDeepEqual(borderLines(edges,owners),before);
 owners.set('roma','senate');
 assert.deepEqual(borderLines(edges,owners),before);
});

test('every generated strip follows a current shared edge and changes sides with ownership',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {frontierInk}=await import('../map-lab/control-borders.js');
 const strips=JSON.parse(await readFile(new URL('../map-lab/frontier-ink.json',import.meta.url)));
 const expected=new Set(sharedEdges(territories.features).map(e=>e.id+'|'+e.other));
 assert.equal(strips.length,expected.size);
 for(const [id,other,layers] of strips){
  assert.ok(expected.delete(id+'|'+other));
  const pair=[[id,other,layers]],owners=new Map([[id,'senate']]);
  assert.equal(frontierInk(pair,owners).features.length,0);
  owners.set(other,'senate');
  assert.equal(frontierInk(pair,owners).features.length,0);
  for(const [a,b] of [['senate','caesar'],['caesar','senate']]){
   owners.set(id,a);owners.set(other,b);
   const result=frontierInk(pair,owners).features;
   assert.equal(result.length,2*layers.length);
   result.forEach(({properties:p,geometry:g},i)=>{
    assert.equal(p.owner,i%2?b:a);
    assert.equal(p.color,identity(p.owner).map);
    assert.ok(p.weight>0&&p.weight<.1);
    assert.equal(g.coordinates,layers[Math.floor(i/2)][i%2]);
   });
  }
 }
 assert.equal(expected.size,0);
});
