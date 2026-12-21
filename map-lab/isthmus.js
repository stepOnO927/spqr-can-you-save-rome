// Presentation correction only. Keep the modern lake basins as geographic
// references. Suppress the connecting cuts, not the entire Suez isthmus.
export const cuts=[
 [32.30,30.598,32.36,31.185],
 [32.30,30.425,32.38,30.55],
 [32.53,29.96,32.62,30.181]
];

// Clip each crossing of a band at its latitude limits. No synthetic link
// between the disconnected coasts is drawn by the coastline stroke layers.
export function omitCanalBanks(collection){
 const features=[];
 for(const feature of collection.features){
  const points=feature.geometry.coordinates;
  if(!points.some(([x,y])=>x>32.29&&x<32.63&&y>29.95&&y<31.2)){
   features.push(feature);continue;
  }
  let part=[points[0]];
  const finish=()=>{
   if(part.length>1)features.push({...feature,geometry:{type:'LineString',coordinates:part}});
   part=[];
  };
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i];
   const band=cuts.find(([w,s,e,n])=>a[0]>=w&&a[0]<=e&&b[0]>=w&&b[0]<=e&&Math.min(a[1],b[1])<n&&Math.max(a[1],b[1])>s);
   if(!band){part.push(b);continue}
   const [,south,,north]=band;
   const cap=p=>p[1]>=north?north:p[1]<=south?south:null;
   const at=y=>[a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]),y];
   if(cap(a)!==null&&cap(a)!==a[1])part.push(at(cap(a)));
   finish();
   if(cap(b)!==null){
    if(cap(b)!==b[1])part.push(at(cap(b)));
    part.push(b);
   }
  }
  finish();
 }
 return {...collection,features};
}
