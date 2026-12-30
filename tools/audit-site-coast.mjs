// Compare modern coastline geometry with the game's approximate site anchors.
// An offshore result is a review lead, not proof an ancient port was misplaced.
// Every currently displayed settlement anchor is land-aligned; a future
// exception needs a sourced shoreline note and a separate map treatment.
import assert from 'node:assert/strict';
import territories from '../grand-territory-polygons.js';
import land from '../mediterranean-land.js';
import {GRAND_SITES} from '../grand-map-data.js';

const parts=feature=>feature.geometry.type==='Polygon'?[feature.geometry.coordinates]:feature.geometry.coordinates;
const landParts=land.features.flatMap(parts);
const rings=landParts.flat();
const inside=(ring,lon,lat)=>{
 let result=false;
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const a=ring[i],b=ring[j];
  if((a[1]>lat)!==(b[1]>lat)&&lon<(b[0]-a[0])*(lat-a[1])/(b[1]-a[1])+a[0])result=!result;
 }
 return result;
};
const segmentKm=(a,b,lon,lat)=>{
 const xScale=111.2*Math.cos(lat*Math.PI/180),yScale=111.2;
 const ax=(a[0]-lon)*xScale,ay=(a[1]-lat)*yScale,bx=(b[0]-lon)*xScale,by=(b[1]-lat)*yScale;
 const dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,-(ax*dx+ay*dy)/(dx*dx+dy*dy||1)));
 return Math.hypot(ax+t*dx,ay+t*dy);
};
const contains=([outer,...holes],lon,lat)=>inside(outer,lon,lat)&&!holes.some(r=>inside(r,lon,lat));
const results=[];
assert.deepEqual(territories.features.map(f=>f.properties.id).sort(),GRAND_SITES.map(s=>s.id).sort());
for(const site of GRAND_SITES){
 const cells=territories.features.filter(f=>parts(f).some(part=>contains(part,site.lon,site.lat)));
 assert.deepEqual(cells.map(f=>f.properties.id),[site.id],site.site[0]+' must be inside only its own operational cell');
 if(landParts.some(part=>contains(part,site.lon,site.lat)))continue;
 let distance=Infinity;
 for(const ring of rings)for(let i=1;i<ring.length;i++)distance=Math.min(distance,segmentKm(ring[i-1],ring[i],site.lon,site.lat));
 results.push({id:site.id,site:site.site[0],lon:site.lon,lat:site.lat,modernCoastKm:Math.round(distance*10)/10});
}
results.sort((a,b)=>b.modernCoastKm-a.modernCoastKm);
console.log(JSON.stringify({sites:GRAND_SITES.length,offModernLand:results.length,results},null,2));
if(results.length)throw new Error('A settlement marker is drawn over the displayed modern sea; review its source point and coastline before release.');
