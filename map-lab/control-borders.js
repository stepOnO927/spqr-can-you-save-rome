import {identity} from '../identity.js';
// Only draw contacts the two playable polygons actually share. A coastline
// or uncertain gap must never be closed with a guessed straight segment.
export function sharedEdges(features){
 const seen=new Map(),pairs=[];
 for(const {geometry,properties:{id}} of features)for(const polygon of geometry.coordinates){
  for(const [hole,ring] of polygon.entries()){
   let area=0;
   for(let i=1;i<ring.length;i++)area+=ring[i-1][0]*ring[i][1]-ring[i][0]*ring[i-1][1];
   // MapLibre offsets to the right of directed lines. Put each owner on
   // its own side even where a ring comes from a hole in another cell.
   const reverse=(area>0)!==!!hole;
   for(let i=1;i<ring.length;i++){
    const a=ring[i-1],b=ring[i],u=a.join(','),v=b.join(',');
    if(u===v)continue;
    const key=u<v?u+'|'+v:v+'|'+u;
    const other=seen.get(key);
    if(!other)seen.set(key,id);
    else if(other!==id)pairs.push({id,other,points:reverse?[b,a]:[a,b]});
   }
  }
 }
 return pairs;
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
