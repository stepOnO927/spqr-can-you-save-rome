import {identity} from '../identity.js';
// Only draw contacts the two playable polygons actually share. A coastline
// or uncertain gap must never be closed with a guessed straight segment.
export function sharedEdges(features){
 const segments=[],pairs=[];
 for(const {geometry,properties:{id}} of features)for(const polygon of geometry.coordinates){
  for(const [hole,ring] of polygon.entries()){
   let area=0;
   for(let i=1;i<ring.length;i++)area+=ring[i-1][0]*ring[i][1]-ring[i][0]*ring[i-1][1];
   // MapLibre offsets to the right of directed lines. Put each owner on
   // its own side even where a ring comes from a hole in another cell.
   const reverse=(area>0)!==!!hole;
   for(let i=1;i<ring.length;i++){
    const a=ring[i-1],b=ring[i];
    if(a[0]===b[0]&&a[1]===b[1])continue;
    segments.push({id,a,b,reverse,index:segments.length,left:Math.min(a[0],b[0]),right:Math.max(a[0],b[0]),bottom:Math.min(a[1],b[1]),top:Math.max(a[1],b[1])});
   }
  }
 }
 // Clipping can insert a vertex on only one side of a boundary. Sweep
 // longitude to find candidate pairs, then keep only collinear overlap.
 segments.sort((a,b)=>a.left-b.left);
 for(let i=0;i<segments.length;i++){
  const u=segments[i];
  for(let j=i+1;j<segments.length&&segments[j].left<=u.right;j++){
   const v=segments[j];
   if(v.id===u.id||v.bottom>u.top||v.top<u.bottom)continue;
   const edge=u.index>v.index?u:v,peer=edge===u?v:u;
   const {id,a,b,reverse}=edge,dx=b[0]-a[0],dy=b[1]-a[1];
   const axis=Math.abs(dx)>=Math.abs(dy)?0:1;
   const [lo,hi]=a[axis]<b[axis]?[a,b]:[b,a];
   const [p,q]=peer.a[axis]<peer.b[axis]?[peer.a,peer.b]:[peer.b,peer.a];
   const from=lo[axis]>=p[axis]?lo:p,to=hi[axis]<=q[axis]?hi:q;
   if(to[axis]-from[axis]<=1e-10)continue;
   const tolerance=1e-10*Math.max(Math.abs(dx),Math.abs(dy));
   if(Math.abs(dx*(p[1]-a[1])-dy*(p[0]-a[0]))>tolerance||
      Math.abs(dx*(q[1]-a[1])-dy*(q[0]-a[0]))>tolerance)continue;
   const forward=(a===lo)!==reverse;
   if(forward===((peer.a===p)!==peer.reverse))continue;
   const distance=Math.abs(a[axis]-(a===lo?from:to)[axis]);
   pairs.push({index:edge.index,distance,edge:{id,other:peer.id,points:forward?[from,to]:[to,from]}});
  }
 }
 // Preserve the source ring order, including holes, after the spatial sweep.
 return pairs.sort((a,b)=>a.index-b.index||a.distance-b.distance).map(pair=>pair.edge);
}
export function borderLines(edges,owners){
 const features=[];
 for(const {id,other,points} of edges){
  const a=owners.get(id),b=owners.get(other);
  if(!a||!b||a===b)continue;
  for(const [owner,coordinates] of [[a,points],[b,[points[1],points[0]]]]){
   features.push({type:'Feature',properties:{owner,color:identity(owner).primary},geometry:{type:'LineString',coordinates}});
  }
 }
 return {type:'FeatureCollection',features};
}

// Only opposing control on a real, shared edge receives an inward tint.
// Coordinates are pre-clipped to the two cells, so lines cannot fan out
// across an inlet or fill the gap between a port and today's shoreline.
const weights=[.092,.084,.074,.062,.049,.037,.025,.014];
export function frontierInk(strips,owners){
 const features=[];
 for(const [id,other,layers] of strips){
  const sides=[owners.get(id),owners.get(other)];
  if(!sides[0]||!sides[1]||sides[0]===sides[1])continue;
  layers.forEach((pair,index)=>pair.forEach((coordinates,side)=>{
   if(!coordinates.length)return;
   const owner=sides[side];
   features.push({type:'Feature',properties:{owner,color:identity(owner).map,weight:weights[index]},
    geometry:{type:'MultiPolygon',coordinates}});
  }));
 }
 return {type:'FeatureCollection',features};
}
