// Extract a reproducible local full-resolution level-1 GSHHG coast crop.
// Download gshhg-shp-2.3.7.zip from the official GMT release, verify its
// SHA-256, then set SPQR_GSHHG_SHP to the extracted GSHHS_f_L1 path prefix.
import {writeFile,mkdir} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import {resolve,dirname} from 'node:path';
import shapefile from 'shapefile';
import polygonClipping from 'polygon-clipping';

const [name,westArg,southArg,eastArg,northArg,outputArg]=process.argv.slice(2);
const bounds=[westArg,southArg,eastArg,northArg].map(Number);
if(!/^[a-z][a-z0-9-]+$/.test(name||'')||bounds.some(value=>!Number.isFinite(value))||bounds[0]>=bounds[2]||bounds[1]>=bounds[3]){
 throw Error('Usage: node tools/crop-gshhg-full.mjs NAME WEST SOUTH EAST NORTH [OUTPUT]');
}
const source=process.env.SPQR_GSHHG_SHP;
if(!source)throw Error('Set SPQR_GSHHG_SHP to the extracted GSHHS_f_L1 path prefix');
const box=[[[bounds[0],bounds[1]],[bounds[2],bounds[1]],[bounds[2],bounds[3]],[bounds[0],bounds[3]],[bounds[0],bounds[1]]]];
const same=(a,b)=>a[0]===b[0]&&a[1]===b[1];
function clipEdge(points,inside,intersect){
 const out=[];
 for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length],aIn=inside(a),bIn=inside(b);
  if(aIn&&bIn)out.push(b);
  else if(aIn&&!bIn)out.push(intersect(a,b));
  else if(!aIn&&bIn)out.push(intersect(a,b),b);
 }
 return out;
}
function clipRing(ring){
 let points=same(ring[0],ring.at(-1))?ring.slice(0,-1):ring;
 for(const [axis,value,direction] of [[0,bounds[0],1],[0,bounds[2],-1],[1,bounds[1],1],[1,bounds[3],-1]]){
  if(!points.length)return [];
  const inside=p=>direction*(p[axis]-value)>=-1e-10;
  const intersect=(a,b)=>{const t=(value-a[axis])/(b[axis]-a[axis]);return axis===0?[value,a[1]+t*(b[1]-a[1])]:[a[0]+t*(b[0]-a[0]),value]};
  points=clipEdge(points,inside,intersect);
 }
 if(points.length<3)return [];
 const clean=points.filter((p,i)=>i===0||!same(p,points[i-1]));
 if(same(clean[0],clean.at(-1)))clean.pop();
 return clean.length>=3?[...clean,clean[0]]:[];
}
function intersectsBounds(rings){
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 for(const ring of rings)for(const [x,y] of ring){minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y)}
 return maxX>bounds[0]&&minX<bounds[2]&&maxY>bounds[1]&&minY<bounds[3];
}
const reader=await shapefile.open(source+'.shp',source+'.dbf');
const features=[];let examined=0,intersecting=0;
while(true){
 const entry=await reader.read();
 if(entry.done)break;
 examined++;
 const geometry=entry.value.geometry;
 if(!geometry||geometry.type!=='Polygon')throw Error(`Unexpected GSHHG geometry at record ${examined}`);
 const rings=geometry.coordinates;
 if(!intersectsBounds(rings))continue;
 intersecting++;
 const clipped=rings.map(clipRing).filter(ring=>ring.length>=4);
 if(!clipped.length)continue;
 // The linear-time preliminary rectangle clip avoids asking polygon-clipping
 // to queue the million-vertex Eurasian ring. Its small result is then
 // normalized into disjoint polygons with any retained holes.
 const polygons=polygonClipping.intersection(clipped,box);
 for(const coordinates of polygons)features.push({type:'Feature',properties:{id:entry.value.properties.id},geometry:{type:'Polygon',coordinates}});
}
const output=resolve(outputArg||`map-lab/source/gshhg-${name}-full.geojson.gz`);
const result={type:'FeatureCollection',features};
await mkdir(dirname(output),{recursive:true});
await writeFile(output,gzipSync(JSON.stringify(result),{level:9}));
console.log(JSON.stringify({output,examined,intersecting,polygons:features.length,bytes:Buffer.byteLength(JSON.stringify(result))}));
