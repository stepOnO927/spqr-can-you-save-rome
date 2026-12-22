// Generate nested strips inside each operational cell. Shared edges alone
// seed the strips. Clip both ends to the land polygon, including its holes.
import clip from 'polygon-clipping';
import {writeFile} from 'node:fs/promises';
import territories from '../grand-territory-polygons.js';
import {sharedEdges} from '../map-lab/control-borders.js';
import assert from 'node:assert/strict';
const sites=new Map(territories.features.map(f=>[f.properties.id,f.geometry.coordinates]));
const pairs=new Map();
for(const {id,other,points} of sharedEdges(territories.features)){
 const key=id+'|'+other;
 if(!pairs.has(key))pairs.set(key,{id,other,segments:[]});
 pairs.get(key).segments.push(points);
}
// A local metric approximation controls only the width of the ink.
function capsule([[x,y],[u,v]],km){
 const sy=111.2,sx=sy*Math.cos((y+v)*Math.PI/360);
 const angle=Math.atan2((v-y)*sy,(u-x)*sx);
 const ring=[];
 for(const [a,b,start] of [[u,v,angle-Math.PI/2],[x,y,angle+Math.PI/2]]){
  for(let i=0;i<=6;i++){
   const theta=start+i*Math.PI/6;
   ring.push([a+km*Math.cos(theta)/sx,b+km*Math.sin(theta)/sy]);
  }
 }
 ring.push(ring[0]);
 return [ring];
}
const result=[];
for(const {id,other,segments} of pairs.values()){
 const layers=[];
 for(const km of [.5,1,1.55,2.2,3,3.9,5,6.3]){
  const near=clip.union(...segments.map(line=>capsule(line,km)));
  layers.push([id,other].map(site=>clip.intersection(sites.get(site),near)));
 }
 result.push([id,other,layers]);
}
const text=JSON.stringify(result,(_,value)=>typeof value==='number'?+value.toFixed(7):value);
console.log(result.length,text.length);
const file=new URL('../map-lab/frontier-ink.json',import.meta.url);
if(process.argv.includes('--write'))await writeFile(file,text+'\n');
else{
 const {readFile}=await import('node:fs/promises');
 assert.ok((await readFile(file,'utf8')).trim()===text,'Rebuild frontier ink for the current operational cells');
}
