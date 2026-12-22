// Test every segment, including islands shorter than the old sampling interval.
import test from 'node:test';
import assert from 'node:assert/strict';
import land from '../mediterranean-land.js';
import corridors from '../trade-corridors.js';
const rings=land.features.flatMap(f=>f.geometry.type==='Polygon'?[f.geometry.coordinates[0]]:f.geometry.coordinates.map(p=>p[0]));
function crossings(paths,project){
 const coast=rings.map(r=>{
  const points=r.map(([x,y])=>[x,project(y)]);
  const bounds=points.reduce(([w,s,e,n],[x,y])=>[Math.min(w,x),Math.min(s,y),Math.max(e,x),Math.max(n,y)],[Infinity,Infinity,-Infinity,-Infinity]);
  return {points,bounds};
 });
 const failures=[];
 for(const [id,geometry] of Object.entries(paths)){
  const parts=Array.isArray(geometry[0][0])?geometry:[geometry];
  for(const [part,points] of parts.entries())for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],x=a[0],y=project(a[1]),dx=b[0]-x,dy=project(b[1])-y;
   const left=Math.min(x,x+dx),right=Math.max(x,x+dx),bottom=Math.min(y,y+dy),top=Math.max(y,y+dy);
   const hits=[];
   for(const {points:ring,bounds:[w,s,e,n]} of coast){
    if(left>e||right<w||bottom>n||top<s)continue;
    for(let j=1;j<ring.length;j++){
     const [u,v]=ring[j-1],[p,q]=ring[j];
     if(Math.max(u,p)<left||Math.min(u,p)>right||Math.max(v,q)<bottom||Math.min(v,q)>top)continue;
     const ex=p-u,ey=q-v,det=dx*ey-dy*ex;
     if(!det)continue;
     const t=((u-x)*ey-(v-y)*ex)/det,k=((u-x)*dy-(v-y)*dx)/det;
     if(t>=0&&t<=1&&k>=0&&k<=1)hits.push([+(x+dx*t).toFixed(5),+(v+(q-v)*k).toFixed(5)]);
    }
   }
   if(hits.length)failures.push({id,part,i,a,b,hits});
  }
 }
 return failures;
}
for(const [mode,transform] of [['geographic',y=>y],['mercator',y=>Math.asinh(Math.tan(y*Math.PI/180))*180/Math.PI]]){

 test('Merchant lanes clear coastline edges in '+mode,()=>{
  const failures=crossings({...corridors,maltaGap:[[14.35,36],[14.2,35.9]],aegeanGap:[[25,38.5],[25.7,36.95]]},transform);
  assert.deepEqual(failures.filter(f=>Object.hasOwn(corridors,f.id)),[]);
  assert.ok(failures.some(f=>f.id==='maltaGap'));
  assert.equal(failures.some(f=>f.id==='aegeanGap'),mode==='mercator');
 });
}
