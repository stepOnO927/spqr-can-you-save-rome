// Shared crop boundaries for locally refined modern Mediterranean shorelines.
export const ATTICA_BOUNDS=[21.8,37,25,39.3];
export const ITALY_BOUNDS=[10.7,39.5,19.2,44.5];
export const SICILY_BOUNDS=[11.5,35.5,16.5,39.5];
export const EAST_AEGEAN_BOUNDS=[25,35.5,31,41];
export const EAST_FRONTIER_BOUNDS=[58,18,70,58];
const rectangularCrop=([west,south,east,north])=>[[[west,south],[east,south],[east,north],[west,north],[west,south]]];
// The Adriatic edge stays offshore and west of the Croatian and Albanian
// islands; refining Italy must not silently change those other shores.
export const ITALY_CROP=[[[10.7,39.5],[19.2,39.5],[18.4,40.5],[17,41.5],[15.8,42.5],[14.7,43.5],[13.8,44.5],[10.7,44.5],[10.7,39.5]]];
export const FULL_COAST_CROPS=[
 {name:'attica',bounds:ATTICA_BOUNDS,shape:rectangularCrop(ATTICA_BOUNDS),features:438},
 {name:'east-aegean',bounds:EAST_AEGEAN_BOUNDS,shape:rectangularCrop(EAST_AEGEAN_BOUNDS),features:971},
 {name:'italy',bounds:ITALY_BOUNDS,shape:ITALY_CROP,features:765},
 {name:'sicily',bounds:SICILY_BOUNDS,shape:rectangularCrop(SICILY_BOUNDS),features:114},
 {name:'east-frontier',bounds:EAST_FRONTIER_BOUNDS,shape:rectangularCrop(EAST_FRONTIER_BOUNDS),features:246}
];

const near=(a,b)=>Math.abs(a-b)<1e-8;
const onSegment=(point,a,b)=>near((point[0]-a[0])*(b[1]-a[1])-(point[1]-a[1])*(b[0]-a[0]),0)
 &&point[0]>=Math.min(a[0],b[0])-1e-8&&point[0]<=Math.max(a[0],b[0])+1e-8
 &&point[1]>=Math.min(a[1],b[1])-1e-8&&point[1]<=Math.max(a[1],b[1])+1e-8;
function cropEdge(a,b){
 return FULL_COAST_CROPS.some(({shape})=>shape[0].some((start,i)=>i<shape[0].length-1&&onSegment(a,start,shape[0][i+1])&&onSegment(b,start,shape[0][i+1])));
}

// Clipping a land polygon to the crop creates straight artificial borders.
// Draw only its real shoreline, reusing the land coordinates already loaded.
export function realCoastline(land){
 const lines=[];
 for(const feature of land.features){
  const polygons=feature.geometry.type==='Polygon'?[feature.geometry.coordinates]:feature.geometry.coordinates;
  for(const polygon of polygons)for(const ring of polygon){
   const count=ring.length-1;if(count<2)continue;
   const artificial=Array.from({length:count},(_,i)=>cropEdge(ring[i],ring[i+1]));
   if(!artificial.some(Boolean)){lines.push(ring);continue}
   const first=artificial.findIndex(Boolean);let line=[];
   for(let offset=1;offset<=count;offset++){
    const i=(first+offset)%count;
    if(artificial[i]){if(line.length>=2)lines.push(line);line=[];continue}
    if(!line.length)line.push(ring[i]);
    line.push(ring[i+1]);
   }
   if(line.length>=2)lines.push(line);
  }
 }
 return {type:'FeatureCollection',features:lines.map((coordinates,id)=>({type:'Feature',properties:{id},geometry:{type:'LineString',coordinates}}))};
}
