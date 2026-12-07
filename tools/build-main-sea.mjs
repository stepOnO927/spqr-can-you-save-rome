// Render modern Natural Earth bathymetry into the campaign map's existing
// equirectangular frame. The land SVG remains the authoritative shoreline.
import {chromium} from 'playwright';
import {writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import bathymetry from '../mediterranean-bathymetry.js';

const root=resolve(import.meta.dirname,'..');
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 const page=await browser.newPage();
 const base64=await page.evaluate(bathymetry=>{
  const width=6348,height=2768;
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d');
  const backdrop=ctx.createLinearGradient(0,0,width,height);
  backdrop.addColorStop(0,'#34717a');backdrop.addColorStop(.55,'#2b626d');backdrop.addColorStop(1,'#24545f');
  ctx.fillStyle=backdrop;ctx.fillRect(0,0,width,height);
  const depth=document.createElement('canvas');depth.width=width;depth.height=height;
  const raw=depth.getContext('2d');
  const point=([lon,lat])=>[(lon+12)/82*width,(55-lat)/33*height];
  const trace=features=>{raw.beginPath();for(const feature of features){const polygons=feature.geometry.type==='Polygon'?[feature.geometry.coordinates]:feature.geometry.coordinates;for(const polygon of polygons)for(const ring of polygon){for(let i=0;i<ring.length;i++){const [x,y]=point(ring[i]);if(i)raw.lineTo(x,y);else raw.moveTo(x,y)}raw.closePath()}}};
  // The depth polygons are nested. Paint from shallow to deep as in the
  // detailed atlas, then soften only their edges, never the SVG shoreline.
  for(const [meters,color] of [[200,'#548a90'],[1000,'#3d7580'],[2000,'#2c6370'],[3000,'#235867']]){
   trace(bathymetry.features.filter(feature=>feature.properties.depth===meters));raw.fillStyle=color;raw.fill('evenodd');
  }
  // The bundled depth source stops at 60 E. Fade it before that edge so the
  // uncovered eastern Gulf retains the base sea rather than a hard seam.
  raw.globalCompositeOperation='destination-in';
  const fade=raw.createLinearGradient((55+12)/82*width,0,(60+12)/82*width,0);
  fade.addColorStop(0,'#fff');fade.addColorStop(1,'#0000');raw.fillStyle=fade;raw.fillRect(0,0,width,height);
  ctx.globalAlpha=.78;ctx.filter='blur(12px)';ctx.drawImage(depth,0,0);ctx.filter='none';ctx.globalAlpha=1;
  return canvas.toDataURL('image/webp',.9).split(',')[1];
 },bathymetry);
 const output=resolve(root,'assets/mediterranean-sea-main.webp');
 await writeFile(output,Buffer.from(base64,'base64'));
 console.log(`Wrote ${output}: ${Math.round(base64.length*.75/1024)} KiB, 6348 × 2768`);
}finally{await browser.close()}
