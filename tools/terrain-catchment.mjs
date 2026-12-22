import {readFileSync} from 'node:fs';
import {decodePng} from './terrarium.mjs';

// Only the supplementary gameplay area is adjusted. The historical outline,
// geographic anchor and land mask remain independent inputs.
export function terrainCatchment(site,radius,xScale,relative=false){
 const tiles=new Map(),size=256*2**9;
 function height(lon,lat){
  const x=Math.floor((lon+180)/360*size);
  const y=Math.floor((1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)*size/2);
  const key=Math.floor(x/256)+'/'+Math.floor(y/256);
  if(!tiles.has(key))tiles.set(key,decodePng(readFileSync(new URL('../map-lab/terrain/9/'+key+'.png',import.meta.url))));
  const pixels=tiles.get(key),i=3*((y%256)*256+x%256);
  return Math.max(0,pixels[i]*256+pixels[i+1]+pixels[i+2]/256-32768);
 }
 // Sample a roughly 2 km neighborhood to avoid individual peaks and noise.
 function elevation(lon,lat){
  let sum=0;
  for(const dx of [-.012,0,.012])for(const dy of [-.009,0,.009])sum+=height(lon+dx,lat+dy);
  return sum/9;
 }
 const bearings=144,step=.005;
 const offsets=Array.from({length:bearings},(_,i)=>{
  const angle=i*2*Math.PI/bearings;
  return [Math.cos(angle)/xScale,Math.sin(angle)];
 });
 const origin=relative?elevation(site.lon,site.lat):0;
 const distances=offsets.map(([dx,dy])=>{
  // The cost is a visual modeling rule, not an army movement calculation.
  // A high ridge consumes the remaining radius faster than flat lowlands.
  let remaining=radius,d=0,prior=origin;
  while(remaining>0){
   const z=elevation(site.lon+dx*d,site.lat+dy*d);
   // Highland towns can reach their own plateau. Penalize ascents and
   // broken ground, without treating absolute altitude as a barrier.
   const weight=relative?1+Math.max(0,z-origin-80)/380+Math.min(2,Math.abs(z-prior)/65):1+Math.max(0,z-120)/100;
   prior=z;
   d+=Math.min(step,remaining/weight);
   remaining-=step*weight;
  }
  return d;
 });
 return offsets.map(([dx,dy],i)=>{
  const d=(distances[(i+bearings-1)%bearings]+2*distances[i]+distances[(i+1)%bearings])/4;
  return [site.lon+dx*d,site.lat+dy*d];
 });
}
