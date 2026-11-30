// Operational cells may share an edge, but must not claim the same land.
import assert from 'node:assert/strict';
import polygonClipping from 'polygon-clipping';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const territories=(await import(pathToFileURL(resolve(import.meta.dirname,'..',process.argv[2]||'grand-territory-polygons.js')))).default;

const rings=feature=>feature.geometry.type==='Polygon'?[feature.geometry.coordinates]:feature.geometry.coordinates;
const box=parts=>{const coordinates=parts.flat(2);return [Math.min(...coordinates.map(p=>p[0])),Math.min(...coordinates.map(p=>p[1])),Math.max(...coordinates.map(p=>p[0])),Math.max(...coordinates.map(p=>p[1]))]};
const area=ring=>Math.abs(ring.slice(1).reduce((sum,p,i)=>sum+ring[i][0]*p[1]-p[0]*ring[i][1],0))/2;
const sharedArea=parts=>parts.reduce((sum,polygon)=>sum+area(polygon[0])-polygon.slice(1).reduce((holes,ring)=>holes+area(ring),0),0);
const cells=territories.features.map(feature=>({id:feature.properties.id,parts:rings(feature),bounds:box(rings(feature))}));
let tested=0,max={ids:[],squareDegrees:0};const overlaps=[];
for(let i=0;i<cells.length;i++)for(let j=i+1;j<cells.length;j++){
 const a=cells[i],b=cells[j];
 if(a.bounds[2]<=b.bounds[0]||b.bounds[2]<=a.bounds[0]||a.bounds[3]<=b.bounds[1]||b.bounds[3]<=a.bounds[1])continue;
 tested++;
 const intersection=polygonClipping.intersection(a.parts,b.parts);
 const squareDegrees=sharedArea(intersection);
 if(squareDegrees>max.squareDegrees)max={ids:[a.id,b.id],squareDegrees};
 if(squareDegrees>=1e-8)overlaps.push({ids:[a.id,b.id],squareDegrees});
}
console.log(JSON.stringify({cells:cells.length,nearbyPairs:tested,maxOverlap:max,overlaps}));
assert.deepEqual(overlaps,[],'operational cells must not overlap');
