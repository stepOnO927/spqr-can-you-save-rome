// Render the existing Mapzen terrain grid as a continuous Mercator relief.
import {mkdirSync,readFileSync,existsSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {chromium} from 'playwright';
import {basinStops} from '../map-lab/relief-key.js';
import {decodePng} from './terrarium.mjs';

const root=resolve(import.meta.dirname,'../map-lab');
const output=resolve(root,'basin-relief');
const world=256*128;
const mercY=lat=>world*(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2;
const x0=world*160/360,y0=mercY(58),y1=mercY(18);
const W=8100,H=4096,pad=8,stride=W+2*pad,dx=world/4/W,dy=(y1-y0)/H;
const field=new Float32Array(stride*(H+2*pad));
const counts=new Map(),cache=new Map();
function tile(z,x,y){
 const id=z+'/'+x+'/'+y;
 if(cache.has(id))return cache.get(id);
 const path=resolve(root,'terrain',id+'.png');
 const data=existsSync(path)?decodePng(readFileSync(path)):null;
 cache.set(id,data);
 if(data)counts.set(z,(counts.get(z)||0)+1);
 return data;
}
function sample(x,y){
 for(let level=7;level>=4;level--){
  const data=tile(level,x>>8,y>>8);
  if(data){
   const i=((y&255)*256+(x&255))*3;
   return Math.max(0,data[i]*256+data[i+1]+data[i+2]/256-32768);
  }
  x>>=1;y>>=1;
 }
 throw Error('Missing terrain coverage');
}
for(let y=-pad;y<H+pad;y++){
 const ty=y0+(y+.5)*dy-.5,iy=Math.floor(ty),v=ty-iy;
 let last=-1,pair;
 for(let x=-pad;x<W+pad;x++){
  const tx=x0+(x+.5)*dx-.5,ix=Math.floor(tx),u=tx-ix;
  if(ix>>8!==last){
   last=ix>>8;
   pair=tile(7,last,iy>>8);
  }
  let height;
  if(pair&&(ix&255)<255&&(iy&255)<255){
   const p=((iy&255)*256+(ix&255))*3;
   const h=i=>Math.max(0,pair[i]*256+pair[i+1]+pair[i+2]/256-32768);
   height=(1-v)*((1-u)*h(p)+u*h(p+3))+v*((1-u)*h(p+768)+u*h(p+771));
  }else{
   height=(1-v)*((1-u)*sample(ix,iy)+u*sample(ix+1,iy))+v*((1-u)*sample(ix,iy+1)+u*sample(ix+1,iy+1));
  }
  field[(y+pad)*stride+x+pad]=height;
 }
}
cache.clear();
const stops=basinStops.map(([z,hex])=>[z,...Buffer.from(hex.slice(1),'hex')]);
const colors=Array.from({length:3501},(_,z)=>{
 let i=1;while(stops[i][0]<z)i++;
 const a=stops[i-1],b=stops[i],t=(z-a[0])/(b[0]-a[0]);
 return [1,2,3].map(k=>a[k]+(b[k]-a[k])*t);
});
// Gradients in metres per metre at three scales. Light from the northwest,
// limited highlights and cooler shadows preserve the paper's tonal range.
function slope(i,offset){
 return (.36*(field[i+offset]-field[i-offset])+
  .42*(field[i+3*offset]-field[i-3*offset])/3+
  .22*(field[i+7*offset]-field[i-7*offset])/7)/2;
}
function panel(row,col,width,height){
 const pixels=new Uint8ClampedArray(width*height*4);
 let p=0;
 for(let y=0;y<height;y++){
  const gy=row*height+y;
  const metres=40075016.7/world/Math.cosh(Math.PI*(1-2*(y0+(gy+.5)*dy)/world));
  for(let x=0;x<width;x++){
   const i=(gy+pad)*stride+col*1800+x+pad;
   const z=field[i],rgb=colors[Math.min(3500,Math.round(z))];
   const east=slope(i,1)/(metres*dx),south=slope(i,stride)/(metres*dy);
   const tilt=Math.hypot(east,south);
   const light=72*Math.tanh(3.4*(.8*east+.6*south))-15*Math.min(1,tilt*3);
   pixels[p++]=rgb[0]+light;
   pixels[p++]=rgb[1]+light*.91;
   pixels[p++]=rgb[2]+light*(light>0?.73:.54);
   pixels[p++]=255;
  }
 }
 return Buffer.from(pixels.buffer);
}
mkdirSync(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 const page=await browser.newPage();
 let total=0;
 for(let row=0;row<2;row++)for(let col=0;col<5;col++){
  const width=col===4?900:1800,height=H/2;
  const image=await page.evaluate(({raw,width,height})=>{
   const data=atob(raw),canvas=document.createElement('canvas');
   canvas.width=width;canvas.height=height;
   const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(width,height);
   for(let i=0;i<data.length;i++)pixels.data[i]=data.charCodeAt(i);
   ctx.putImageData(pixels,0,0);
   return canvas.toDataURL('image/webp',.88).split(',')[1];
  },{raw:panel(row,col,width,height).toString('base64'),width,height});
  const buffer=Buffer.from(image,'base64');
  if(buffer.toString('ascii',8,12)!=='WEBP')throw Error('No WebP encoder');
  writeFileSync(resolve(output,'basin-'+row+'-'+col+'.webp'),buffer);
  total+=buffer.length;
 }
 console.log({total,counts});
}finally{await browser.close()}
