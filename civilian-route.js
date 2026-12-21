import {ROUTES} from './data.js';
import {GRAND_ROUTES} from './grand-map-data.js?v=20261215j';

// A sender at war with another faction can still pass through its own provinces.
export const atWarWith=(s,a,b)=>a!==b&&s.wars.some(w=>w.includes(a)&&w.includes(b));
export function civilianRoute(s,origin,destination,partner){
 if(!s.regions.some(r=>r.id===origin)||!s.regions.some(r=>r.id===destination))return null;
 const regions=new Map(s.regions.map(r=>[r.id,r])),links=s.grandMap?GRAND_ROUTES:ROUTES,neighbors=new Map();
 for(const [a,b,kind,detail] of links){
  if(!regions.has(a)||!regions.has(b))continue;
  const from=regions.get(a),to=regions.get(b),distance=detail?.distance||Math.hypot(from.x-to.x,from.y-to.y),cost=Math.max(1,distance)*(kind==='sea'?1.1:1);
  for(const [start,end] of [[a,b],[b,a]]){if(!neighbors.has(start))neighbors.set(start,[]);neighbors.get(start).push({id:end,cost})}
 }
 const queue=[{id:origin,weight:0,path:[origin]}],best=new Map([[origin,0]]);
 while(queue.length){
  queue.sort((a,b)=>a.weight-b.weight);const current=queue.shift();if(current.weight!==best.get(current.id))continue;
  if(current.id===destination)return current.path;
  for(const next of neighbors.get(current.id)||[]){
   const ruler=regions.get(next.id)?.owner;
   // Civilian passage follows the sending court's relations, not the host's
   // military access. A war involving the sender closes that transit route.
   if(next.id!==destination&&(ruler==='rebels'||atWarWith(s,partner,ruler)))continue;
   const weight=current.weight+next.cost;if(weight>= (best.get(next.id)??Infinity))continue;
   best.set(next.id,weight);queue.push({id:next.id,weight,path:[...current.path,next.id]});
  }
 }
 return null;
}
