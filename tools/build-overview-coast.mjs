// Rebuild the small overview masks from the same bundled GSHHG shoreline as
// the close-scale vectors. Requires the project's Playwright browser setup.
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import land from '../mediterranean-land.js';
import bathymetry from '../mediterranean-bathymetry.js';

const output=resolve(import.meta.dirname,'..','map-lab','overview-coast');
const eastOnly=process.argv.includes('--east');
const landOnly=process.argv.includes('--land-only');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 const page=await browser.newPage();
 const tiles=await page.evaluate(({land,bathymetry,eastOnly,landOnly})=>{
  const width=9216,height=4096,merc=lat=>Math.log(Math.tan(Math.PI/4+lat*Math.PI/360));
  const top=merc(58),bottom=merc(18),point=p=>[(p[0]+20)*102.4,(top-merc(p[1]))/(top-bottom)*height];
  const path=(ctx,features)=>{ctx.beginPath();for(const feature of features){const polygons=feature.geometry.type==='Polygon'?[feature.geometry.coordinates]:feature.geometry.coordinates;for(const polygon of polygons)for(const ring of polygon){for(let i=0;i<ring.length;i++){const [x,y]=point(ring[i]);if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y)}ctx.closePath()}}};
  const render=kind=>{const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;const ctx=canvas.getContext('2d');
   if(kind==='land'){
    path(ctx,land.features);ctx.fillStyle='#d4d0ae';ctx.fill('evenodd');
    // A refined GSHHG crop has straight artificial edges in its polygon ring.
    // The shared realCoastline vector draws the actual shore above this image;
    // stroking every polygon here exposed those crop edges as pale rectangles.
   }
   else{
    // Soften modern depth zones before applying the exact GSHHG shore mask.
    // The colored raster is physical context, never military intelligence.
    const depth=document.createElement('canvas');depth.width=width;depth.height=height;
    const raw=depth.getContext('2d');raw.fillStyle='#67979b';raw.fillRect(0,0,width,height);
    for(const [meters,color] of [[200,'#4f858d'],[1000,'#39717d'],[2000,'#2a606f'],[3000,'#1f5061']]){
     path(raw,bathymetry.features.filter(feature=>feature.properties.depth===meters));raw.fillStyle=color;raw.fill('evenodd');
    }
    ctx.filter='blur(18px)';ctx.drawImage(depth,0,0);ctx.filter='none';
    ctx.globalCompositeOperation='destination-over';ctx.fillStyle='#2b626d';ctx.fillRect(0,0,width,height);
    ctx.globalCompositeOperation='destination-out';path(ctx,land.features);ctx.fillStyle='#000';ctx.fill('evenodd');
   }
   return canvas};
  const out=[];
  for(const kind of landOnly?['land']:['land','sea']){const source=render(kind);for(let row=0;row<2;row++)for(let col=eastOnly?4:0;col<(eastOnly?5:4);col++){
   const tile=document.createElement('canvas');tile.width=col===4?1024:2048;tile.height=2048;tile.getContext('2d').drawImage(source,col*2048,row*2048,tile.width,2048,0,0,tile.width,2048);
   out.push({kind,row,col,data:tile.toDataURL('image/png').split(',')[1]});
  }}return out;
 },{land,bathymetry,eastOnly,landOnly});
 for(const {kind,row,col,data} of tiles)await writeFile(resolve(output,`${kind}-${row}-${col}.png`),Buffer.from(data,'base64'));
 console.log(`Wrote ${tiles.length} GSHHG overview coast images to ${output}`);
}finally{await browser.close()}
