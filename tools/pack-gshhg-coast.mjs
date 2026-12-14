// Encode built GSHHG land/ocean rings as bounded 1e-7-degree deltas.
// Run after build-gshhg-coast.mjs; set SPQR_COAST_PACKED_SHIP=1 to replace
// the tracked modules, otherwise write an ignored trial under outputs/.
import land from '../mediterranean-land.js';
import ocean from '../mediterranean-ocean.js';
import {realCoastline} from '../coastline.js';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';

const root=resolve(import.meta.dirname,'..'),output=process.env.SPQR_COAST_PACKED_SHIP==='1'?root:resolve(root,'outputs','coast-packed');
await mkdir(output,{recursive:true});
const scale=1e7;
const value=n=>{let v=n<0?-n*2-1:n*2,out='';do{let part=v%32;v=Math.floor(v/32);if(v)part+=32;out+=String.fromCharCode(part+63)}while(v);return out};
function ring(points){let lastX=0,lastY=0,text='';for(const [x,y] of points){const nextX=Math.round(x*scale),nextY=Math.round(y*scale);text+=value(nextX-lastX)+value(nextY-lastY);lastX=nextX;lastY=nextY}return text}
function decode(text){let x=0,y=0,index=0,points=[];while(index<text.length){const delta=[];for(let axis=0;axis<2;axis++){let n=0,place=1,part;do{part=text.charCodeAt(index++)-63;n+=(part%32)*place;place*=32}while(part>=32);delta.push(n%2?-(n+1)/2:n/2)}x+=delta[0];y+=delta[1];points.push([x/scale,y/scale])}return points}
for(const [name,data] of [['land',land],['ocean',ocean]]){
 const counts=data.features.map(feature=>feature.geometry.coordinates.length);
 const packed=data.features.flatMap(feature=>feature.geometry.coordinates.map(ring));
 const decoded={type:'FeatureCollection',features:[]};let offset=0,maxError=0;
 for(let i=0;i<data.features.length;i++){
  const coordinates=[];
  for(const original of data.features[i].geometry.coordinates){const recovered=decode(packed[offset++]);if(recovered.length!==original.length)throw Error(`${name}: point count changed`);for(let j=0;j<original.length;j++)for(let axis=0;axis<2;axis++)maxError=Math.max(maxError,Math.abs(recovered[j][axis]-original[j][axis]));if(recovered[0][0]!==recovered.at(-1)[0]||recovered[0][1]!==recovered.at(-1)[1])throw Error(`${name}: polygon ring opened`);coordinates.push(recovered)}
  decoded.features.push({type:'Feature',properties:{id:i},geometry:{type:'Polygon',coordinates}});
 }
 if(maxError>5.01e-8)throw Error(`${name}: excessive coordinate difference ${maxError}`);
 if(name==='land'&&realCoastline(data).features.length!==realCoastline(decoded).features.length)throw Error('Real shoreline fragments changed');
 const module=`// GSHHG 2.3.7 high-resolution L1 ${name}; LGPL-3.0-or-later; see map-lab/SOURCES.md.\nconst lines=${JSON.stringify(packed)};\nconst counts=${JSON.stringify(counts)};\nfunction decode(text){let x=0,y=0,index=0,points=[];while(index<text.length){const delta=[];for(let axis=0;axis<2;axis++){let n=0,place=1,part;do{part=text.charCodeAt(index++)-63;n+=(part%32)*place;place*=32}while(part>=32);delta.push(n%2?-(n+1)/2:n/2)}x+=delta[0];y+=delta[1];points.push([x/${scale},y/${scale}])}return points}\nlet offset=0;export default {type:'FeatureCollection',features:counts.map((count,id)=>({type:'Feature',properties:{id},geometry:{type:'Polygon',coordinates:Array.from({length:count},()=>decode(lines[offset++]))}}))};\n`;
 await writeFile(resolve(output,process.env.SPQR_COAST_PACKED_SHIP==='1'?`mediterranean-${name}.js`:`${name}.js`),module);
 console.log(JSON.stringify({name,features:counts.length,rings:packed.length,maxError,originalBytes:Buffer.byteLength(JSON.stringify(data)),packedBytes:Buffer.byteLength(module),ratio:Number((Buffer.byteLength(module)/Buffer.byteLength(JSON.stringify(data))).toFixed(3))}));
}
