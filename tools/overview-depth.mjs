// Bake a continuous modern depth field before cropping individual panels.
// Decode Terrarium heights before interpolation so byte rollover cannot create ridges.
import {readFileSync,existsSync} from 'node:fs';
import {decodePng} from './terrarium.mjs';
import {deflateSync} from 'node:zlib';

export async function prepareDepth(page){
 const cache=new Map(),counts={};
 function height(x,y){
  for(let z=7;z>=4;z--,x>>=1,y>>=1){
   const id=z+'/'+(x>>8)+'/'+(y>>8);
   if(!cache.has(id)){
    const url=new URL('../map-lab/terrain/'+id+'.png',import.meta.url);
    const tile=existsSync(url)?decodePng(readFileSync(url)):null;
    if(tile)counts[z]=(counts[z]||0)+1;
    cache.set(id,tile);
   }
   const tile=cache.get(id);
   if(!tile)continue;
   const i=3*((y&255)*256+(x&255));
   return tile[i]*256+tile[i+1]+tile[i+2]/256-32768;
  }
  throw Error('Missing seabed tile');
 }
 const world=32768,merc=lat=>world*(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2;
 const left=160*world/360,top=merc(58),w=8192,h=merc(18)-top;
 const x0=Math.floor(left),y0=Math.floor(top);
 const width=w+2,rows=Math.ceil(h)+2;
 await page.evaluate(({width,rows})=>{
  const c=window.depth=document.createElement('canvas');
  c.width=width;c.height=rows;
 },{width,rows});
 // Use the same hue progression as the close atlas, reserving dark ink for abyssal water.
 const stops=[[0,[107,158,157]],[100,[92,147,149]],[400,[75,132,140]],[1000,[55,111,125]],[2500,[37,88,106]],[4000,[28,73,94]],[6000,[24,65,83]]];
 const lut=Array.from({length:6001},(_,d)=>{
  let i=1;while(d>stops[i][0])i++;
  const [lo,a]=stops[i-1],[hi,b]=stops[i];
  return a.map((v,k)=>Math.round(v+(b[k]-v)*(d-lo)/(hi-lo)));
 });
 for(let start=0;start<rows;start+=256){
  const n=Math.min(256,rows-start),pixels=Buffer.alloc(width*n*4);
  for(let j=0;j<n;j++)for(let i=0;i<width;i++){
   const d=Math.min(6000,Math.max(0,Math.round(-height(i+x0,j+y0+start))));
   const k=(j*width+i)*4,color=lut[d];
   pixels[k]=color[0];pixels[k+1]=color[1];pixels[k+2]=color[2];pixels[k+3]=255;
  }
  await page.evaluate(async({data,start,width,n})=>{
   const bytes=Uint8Array.from(atob(data),ch=>ch.charCodeAt(0));
   const raw=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'));
   const rgba=new Uint8ClampedArray(await new Response(raw).arrayBuffer());
   window.depth.getContext('2d').putImageData(new ImageData(rgba,width,n),0,start);
  },{data:deflateSync(pixels).toString('base64'),start,width,n});
 }
 console.log('Terrain tiles by zoom',counts);
 return [left-x0,top-y0,w,h];
}
