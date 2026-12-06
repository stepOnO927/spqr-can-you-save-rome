// Render modern bathymetric color from the bundled Terrarium DEM, clipped to
// the exact GSHHG land mask used by the playable atlas. No network required.
import {chromium} from 'playwright';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import land from '../mediterranean-land.js';

const root=resolve(import.meta.dirname,'..'),zoom=7,size=2**zoom,output=resolve(root,'map-lab','sea-depth',String(zoom));
const merc=lat=>(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2;
const west=-20,east=70,north=58,south=18;
const eastOnly=process.argv.includes('--east');
const x0=Math.floor((west+180)/360*size),x1=Math.floor((east+180)/360*size),y0=Math.floor(merc(north)*size),y1=Math.floor(merc(south)*size);
const polygons=land.features.map(feature=>{const rings=feature.geometry.coordinates;const points=rings.flat();return {rings,bounds:[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))]}});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
try{
 const page=await browser.newPage();await page.goto('about:blank');
 await page.evaluate(data=>{window.seaDepthLand=data},polygons);
 let count=0,missing=0,total=0;
 for(let x=eastOnly?Math.floor(240/360*size):x0;x<=x1;x++){
  await mkdir(resolve(output,String(x)),{recursive:true});
  for(let y=y0;y<=y1;y++){
   let bytes;try{bytes=await readFile(resolve(root,'map-lab','terrain',String(zoom),String(x),`${y}.png`))}catch{missing++}
   const encoded=await page.evaluate(async({src,x,y,size})=>{
    const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const ctx=canvas.getContext('2d',{willReadFrequently:true});
    if(src){const image=new Image();image.src=src;await image.decode();ctx.drawImage(image,0,0);const pixels=ctx.getImageData(0,0,256,256);const stops=[[-6000,[27,70,87]],[-4000,[34,83,102]],[-2500,[45,98,113]],[-1000,[60,116,128]],[-400,[77,133,138]],[-100,[101,155,155]],[-10,[116,164,158]]];
     for(let p=0;p<pixels.data.length;p+=4){const height=pixels.data[p]*256+pixels.data[p+1]+pixels.data[p+2]/256-32768;let a=stops[0],b=stops[0];for(let i=1;i<stops.length;i++){b=stops[i];if(height<=b[0])break;a=b}const t=a===b?0:Math.max(0,Math.min(1,(height-a[0])/(b[0]-a[0])));for(let k=0;k<3;k++)pixels.data[p+k]=Math.round(a[1][k]+(b[1][k]-a[1][k])*t);pixels.data[p+3]=255}ctx.putImageData(pixels,0,0)}
    else{ctx.clearRect(0,0,256,256)}
    const lon0=x/size*360-180,lon1=(x+1)/size*360-180,lat0=(2*Math.atan(Math.exp(Math.PI*(1-2*y/size)))-Math.PI/2)*180/Math.PI,lat1=(2*Math.atan(Math.exp(Math.PI*(1-2*(y+1)/size)))-Math.PI/2)*180/Math.PI;
    const relevant=window.seaDepthLand.filter(feature=>feature.bounds[0]<=lon1&&feature.bounds[2]>=lon0&&feature.bounds[1]<=lat0&&feature.bounds[3]>=lat1);
    const mask=document.createElement('canvas');mask.width=mask.height=256;const m=mask.getContext('2d');m.fillStyle='#fff';
    for(const feature of relevant){m.beginPath();for(const ring of feature.rings){for(let i=0;i<ring.length;i++){const [lon,lat]=ring[i],px=((lon+180)/360*size-x)*256,py=((1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*size-y)*256;if(i)m.lineTo(px,py);else m.moveTo(px,py)}m.closePath()}m.fill('evenodd')}
    ctx.globalCompositeOperation='destination-out';ctx.drawImage(mask,0,0);
    return canvas.toDataURL('image/webp',.9).split(',')[1];
   },{src:bytes?`data:image/png;base64,${bytes.toString('base64')}`:null,x,y,size});
   const tile=Buffer.from(encoded,'base64');await writeFile(resolve(output,String(x),`${y}.webp`),tile);total+=tile.length;count++;
  }
  if((x-x0)%5===0)console.log(JSON.stringify({columns:x-x0+1,tiles:count,missing,MiB:Math.round(total/1048576*10)/10}));
 }
 console.log(JSON.stringify({tiles:count,missing,bytes:total}));
}finally{await browser.close()}
