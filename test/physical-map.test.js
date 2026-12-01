import {test} from 'node:test';
import assert from 'node:assert/strict';
import rawRivers from '../mediterranean-rivers.js';
import {physicalStyle} from '../map-lab/physical-style.js';
import {ATTICA_BOUNDS} from '../coastline.js';

test('Nile close map omits only the sparse unnamed western delta line',()=>{
 const shown=physicalStyle.sources.rivers.data.features;
 assert.equal(rawRivers.features.length-shown.length,1);
 const omitted=rawRivers.features.filter(feature=>!shown.includes(feature));
 assert.equal(omitted[0].properties.name,null);
 assert.deepEqual(omitted[0].geometry.coordinates[0],[30.75488,30.76435]);
 assert.deepEqual(omitted[0].geometry.coordinates.at(-1),[29.95825,31.24938]);
 for(const name of ['Rosetta Branch','Damietta Branch'])assert.ok(shown.some(feature=>feature.properties.name===name),`${name} remains on the map`);
});

test('Attica crop edges are filled but never drawn as a false coastline',()=>{
 const [west,south,east,north]=ATTICA_BOUNDS;
 const onCut=(a,b)=>{
  const near=(x,y)=>Math.abs(x-y)<1e-8;
  return ((near(a[0],west)&&near(b[0],west))||(near(a[0],east)&&near(b[0],east)))&&a[1]>=south&&a[1]<=north&&b[1]>=south&&b[1]<=north
   ||((near(a[1],south)&&near(b[1],south))||(near(a[1],north)&&near(b[1],north)))&&a[0]>=west&&a[0]<=east&&b[0]>=west&&b[0]<=east;
 };
 const rings=physicalStyle.sources.land.data.features.flatMap(feature=>feature.geometry.type==='Polygon'?feature.geometry.coordinates:feature.geometry.coordinates.flat());
 assert.ok(rings.some(ring=>ring.some((point,i)=>i>0&&onCut(ring[i-1],point))),'the land fill contains a crop edge');
 const lines=physicalStyle.sources.coastline.data.features.map(feature=>feature.geometry.coordinates);
 assert.ok(lines.length>1000);
 assert.ok(lines.every(line=>line.every((point,i)=>i===0||!onCut(line[i-1],point))));
 assert.equal(physicalStyle.layers.find(layer=>layer.id==='coastline-finish').source,'coastline');
});
