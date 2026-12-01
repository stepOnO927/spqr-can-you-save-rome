import {test} from 'node:test';
import assert from 'node:assert/strict';
import rawRivers from '../mediterranean-rivers.js';
import {physicalStyle} from '../map-lab/physical-style.js';
import {FULL_COAST_CROPS} from '../coastline.js';

test('Nile close map omits only the sparse unnamed western delta line',()=>{
 const shown=physicalStyle.sources.rivers.data.features;
 assert.equal(rawRivers.features.length-shown.length,1);
 const omitted=rawRivers.features.filter(feature=>!shown.includes(feature));
 assert.equal(omitted[0].properties.name,null);
 assert.deepEqual(omitted[0].geometry.coordinates[0],[30.75488,30.76435]);
 assert.deepEqual(omitted[0].geometry.coordinates.at(-1),[29.95825,31.24938]);
 for(const name of ['Rosetta Branch','Damietta Branch'])assert.ok(shown.some(feature=>feature.properties.name===name),`${name} remains on the map`);
});

test('the sourced Caspian polygon reads as inland water at overview and close zoom',()=>{
 const caspian=physicalStyle.sources.caspian;
 assert.match(caspian.attribution,/Natural Earth/);
 assert.equal(caspian.data.features[0].properties.name,'Caspian Sea');
 assert.ok(caspian.data.features[0].geometry.coordinates[0].length>300);
 const ocean=physicalStyle.layers.find(layer=>layer.id==='sea-final');
 const inland=physicalStyle.layers.find(layer=>layer.id==='caspian-water');
 const shore=physicalStyle.layers.find(layer=>layer.id==='caspian-shore');
 assert.equal(inland.paint['fill-color'],ocean.paint['fill-color']);
 assert.equal(inland.source,'caspian');
 assert.equal(shore.source,'caspian');
 assert.ok(physicalStyle.layers.indexOf(inland)>physicalStyle.layers.indexOf(ocean));
});

test('full-resolution crop edges are filled but never drawn as false coastlines',()=>{
 const rings=physicalStyle.sources.land.data.features.flatMap(feature=>feature.geometry.type==='Polygon'?feature.geometry.coordinates:feature.geometry.coordinates.flat());
 const lines=physicalStyle.sources.coastline.data.features.map(feature=>feature.geometry.coordinates);
 assert.ok(lines.length>1000);
 for(const {name,shape} of FULL_COAST_CROPS){
  const onCut=(a,b)=>{
   const near=(x,y)=>Math.abs(x-y)<1e-8;
   const belongs=(p,start,end)=>near((p[0]-start[0])*(end[1]-start[1])-(p[1]-start[1])*(end[0]-start[0]),0)
    &&p[0]>=Math.min(start[0],end[0])-1e-8&&p[0]<=Math.max(start[0],end[0])+1e-8
    &&p[1]>=Math.min(start[1],end[1])-1e-8&&p[1]<=Math.max(start[1],end[1])+1e-8;
   return shape[0].some((point,i)=>i<shape[0].length-1&&belongs(a,point,shape[0][i+1])&&belongs(b,point,shape[0][i+1]));
  };
  assert.ok(rings.some(ring=>ring.some((point,i)=>i>0&&onCut(ring[i-1],point))),`${name} land fill contains a crop edge`);
  assert.ok(lines.every(line=>line.every((point,i)=>i===0||!onCut(line[i-1],point))),`${name} crop edge stays invisible`);
 }
 assert.equal(physicalStyle.layers.find(layer=>layer.id==='coastline-finish').source,'coastline');
});
