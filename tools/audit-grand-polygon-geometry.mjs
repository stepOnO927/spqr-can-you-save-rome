// Find malformed operational cells before treating them as historical geography.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {GRAND_SITES} from '../grand-map-data.js';

const polygons=(await import(pathToFileURL(resolve(import.meta.dirname,'..',process.env.SPQR_GRAND_POLYGON_AUDIT_INPUT||'grand-territory-polygons.js')))).default;
assert.equal(polygons.features.length,GRAND_SITES.length,'one operational cell per settlement');
assert.equal(new Set(polygons.features.map(feature=>feature.properties.id)).size,GRAND_SITES.length,'operational cell IDs must be unique');

const sites=new Map(GRAND_SITES.map(site=>[site.id,site]));
const close=(a,b)=>Math.abs(a[0]-b[0])<1e-7&&Math.abs(a[1]-b[1])<1e-7;
const orientation=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
function properCross(a,b,c,d){
 if(close(a,c)||close(a,d)||close(b,c)||close(b,d))return false;
 const p=orientation(a,b,c),q=orientation(a,b,d),r=orientation(c,d,a),s=orientation(c,d,b);
 return p*q< -1e-12&&r*s< -1e-12;
}
function contains([x,y],ring){let inside=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside}return inside}
function distanceKm(point,a,b){const scale=Math.cos(point[1]*Math.PI/180),x=(point[0]-a[0])*scale,y=point[1]-a[1],dx=(b[0]-a[0])*scale,dy=b[1]-a[1],t=Math.max(0,Math.min(1,(x*dx+y*dy)/(dx*dx+dy*dy||1)));return Math.hypot(x-t*dx,y-t*dy)*111.2}
const report=[];
for(const feature of polygons.features){
 const site=sites.get(feature.properties.id),issues=[];
 const parts=feature.geometry.type==='Polygon'?[feature.geometry.coordinates]:feature.geometry.coordinates;
 const anchor=[site.lon,site.lat];
 const anchorInside=parts.some(part=>contains(anchor,part[0])&&!part.slice(1).some(hole=>contains(anchor,hole)));
 if(!anchorInside)issues.push('anchor outside cell');
 for(let partIndex=0;partIndex<parts.length;partIndex++)for(let ringIndex=0;ringIndex<parts[partIndex].length;ringIndex++){
  const ring=parts[partIndex][ringIndex],n=ring.length-1;
  if(!close(ring[0],ring.at(-1)))issues.push(`open ring ${partIndex}/${ringIndex}`);
  for(let i=0;i<n;i++)if(close(ring[i],ring[i+1]))issues.push(`zero edge ${partIndex}/${ringIndex}/${i}`);
  for(let i=0;i<n;i++)for(let j=i+2;j<n;j++){
   if(i===0&&j===n-1)continue;
   if(properCross(ring[i],ring[i+1],ring[j],ring[j+1]))issues.push(`self crossing ${partIndex}/${ringIndex}/${i}/${j}`);
  }
 }
 if(issues.length){
  let nearest=Infinity;
  for(const polygon of parts)for(const ring of polygon)for(let i=0;i<ring.length-1;i++)nearest=Math.min(nearest,distanceKm(anchor,ring[i],ring[i+1]));
  const otherCells=anchorInside?[]:polygons.features.filter(other=>other!==feature&&other.geometry.coordinates.some(polygon=>contains(anchor,polygon[0])&&!polygon.slice(1).some(hole=>contains(anchor,hole)))).map(other=>other.properties.id);
  report.push({id:site.id,site:site.site[0],parts:parts.length,nearestCellKm:Math.round(nearest*10)/10,otherCells,issues:issues.slice(0,8),issueCount:issues.length});
 }
}
const malformed=report.filter(item=>item.issues.some(issue=>!issue.startsWith('anchor outside')));
const offAnchor=report.filter(item=>item.issues.includes('anchor outside cell'));
console.log(JSON.stringify({cells:polygons.features.length,malformedCells:malformed.length,offAnchorCells:offAnchor.length,report},null,2));
assert.equal(malformed.length,0,'operational polygons must have closed, non-crossing, nonzero rings');
