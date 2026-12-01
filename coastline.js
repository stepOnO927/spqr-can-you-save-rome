// A shared crop boundary for the full-resolution central-Greece shoreline.
export const ATTICA_BOUNDS=[21.8,37,25,39.3];

const near=(a,b)=>Math.abs(a-b)<1e-8;
function cropEdge(a,b){
 const [west,south,east,north]=ATTICA_BOUNDS;
 return ((near(a[0],west)&&near(b[0],west))||(near(a[0],east)&&near(b[0],east)))&&a[1]>=south-1e-8&&a[1]<=north+1e-8&&b[1]>=south-1e-8&&b[1]<=north+1e-8
  ||((near(a[1],south)&&near(b[1],south))||(near(a[1],north)&&near(b[1],north)))&&a[0]>=west-1e-8&&a[0]<=east+1e-8&&b[0]>=west-1e-8&&b[0]<=east+1e-8;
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
