import assert from 'node:assert/strict';
import land from '../mediterranean-land.js';
import corridors from '../trade-corridors.js';
import {newGrandGame} from '../engine.js';

const routes=newGrandGame('senate').naval.routes;
assert.deepEqual(Object.keys(corridors).sort(),[...new Set(routes.map(route=>route.id))].sort(),'every starting merchant route needs a lane');
const rings=land.features.flatMap(feature=>feature.geometry.type==='Polygon'?[feature.geometry.coordinates[0]]:feature.geometry.coordinates.map(polygon=>polygon[0])).map(points=>({points,bounds:[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))]}));
function onLand(x,y){for(const {points,bounds} of rings){if(x<bounds[0]||x>bounds[2]||y<bounds[1]||y>bounds[3])continue;let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[i],b=points[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside}if(inside)return true}return false}
const failures=[];
for(const [id,geometry] of Object.entries(corridors)){
 const paths=Array.isArray(geometry[0][0])?geometry:[geometry];
 for(const [part,points] of paths.entries()){
  assert.ok(points.length>=2,`${id}: lane needs a sea segment`);
  for(let segment=0;segment<points.length-1;segment++){
   const a=points[segment],b=points[segment+1],km=Math.hypot((b[0]-a[0])*Math.cos((a[1]+b[1])/2*Math.PI/180),b[1]-a[1])*111.2,steps=Math.max(1,Math.ceil(km/2));let inland=0;
   for(let i=0;i<steps;i++){const t=(i+.5)/steps;if(onLand(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t))inland+=km/steps}
   if(inland>1)failures.push({id,part,segment,from:a,to:b,inlandKm:Number(inland.toFixed(1))});
  }
 }
}
console.log(JSON.stringify({tradeRoutes:routes.length,invalidSegments:failures.length,failures},null,2));
assert.equal(failures.length,0,'merchant lanes must stay on the modern water mask');
