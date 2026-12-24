// Decorative shore-distance tint in Web Mercator. No bathymetric interpretation.
import {chromium} from 'playwright';
import {writeFile} from 'node:fs/promises';
import sea from '../caspian-sea.js';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 const rings=sea.features[0].geometry.coordinates;
 assert.equal(rings.length,1);
 const encoded=await (await browser.newPage()).evaluate(ring=>{
  const canvas=document.createElement('canvas');
  const w=canvas.width=576,h=canvas.height=1024;
  const merc=lat=>Math.asinh(Math.tan(lat*Math.PI/180));
  const points=ring.map(([x,y])=>[(x-46)*w/9,(merc(48)-merc(y))*h/(merc(48)-merc(36))]);
  const ctx=canvas.getContext('2d');
  const data=ctx.createImageData(w,h);
  for(let y=0;y<h;y++){
   const v=y+.5,crossings=[];
   for(let i=1;i<points.length;i++){
    const [a,b]=points[i-1],[c,d]=points[i];
    if((b>v)!==(d>v))crossings.push(a+(c-a)*(v-b)/(d-b));
   }
   crossings.sort((a,b)=>a-b);
   for(let i=0;i<crossings.length;i+=2){
    for(let x=Math.ceil(crossings[i]-.5);x+.5<crossings[i+1];x++){
     const u=x+.5;
     let distance=Infinity;
     for(let j=1;j<points.length;j++){
      const [a,b]=points[j-1],[c,d]=points[j],dx=c-a,dy=d-b;
      const t=Math.max(0,Math.min(1,((u-a)*dx+(v-b)*dy)/(dx*dx+dy*dy||1)));
      distance=Math.min(distance,(u-a-t*dx)**2+(v-b-t*dy)**2);
     }
     if(distance<1)continue;
     const light=Math.exp(-Math.sqrt(distance)/36);
     data.data.set([24+74*light,72+82*light,90+61*light,255],4*(y*w+x));
    }
   }
  }
  ctx.putImageData(data,0,0);
  return canvas.toDataURL('image/webp',.95).split(',')[1];
 },rings[0]);
 await writeFile(new URL('../map-lab/caspian-wash.webp',import.meta.url),Buffer.from(encoded,'base64'));
}finally{await browser.close()}
