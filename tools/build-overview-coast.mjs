// Rebuild the small overview masks from the same bundled GSHHG shoreline as
// the close-scale vectors. Requires the project's Playwright browser setup.
import {chromium} from 'playwright';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import land from '../mediterranean-land.js';
import {prepareDepth} from './overview-depth.mjs';

const output=resolve(import.meta.dirname,'..','map-lab','overview-coast');
const eastOnly=process.argv.includes('--east');
const landOnly=process.argv.includes('--land-only');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 const page=await browser.newPage();
 const crop=landOnly?null:await prepareDepth(page);
 const seaOnly=process.argv.includes('--sea-only');
 const tiles=await page.evaluate(({land,crop,eastOnly,landOnly,seaOnly})=>{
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
    ctx.drawImage(window.depth,...crop,0,0,width,height);
    ctx.globalCompositeOperation='destination-out';path(ctx,land.features);ctx.fillStyle='#000';ctx.fill('evenodd');
   }
   return canvas};
  const out=[];
  for(const kind of landOnly?['land']:seaOnly?['sea']:['land','sea']){const source=render(kind);for(let row=0;row<2;row++)for(let col=eastOnly?4:0;col<(eastOnly||seaOnly?5:4);col++){
   const tile=document.createElement('canvas');tile.width=col===4?1024:2048;tile.height=2048;tile.getContext('2d').drawImage(source,col*2048,row*2048,tile.width,2048,0,0,tile.width,2048);
   out.push({kind,row,col,data:tile.toDataURL('image/png').split(',')[1]});
  }}return out;
 },{land,crop,eastOnly,landOnly,seaOnly});
 // A color-only pass must retain the original antialiasing, including
 // subpixel islands. Full coastline rebuilds use the newly rasterized mask.
 const maskDir=process.argv.find(a=>a.startsWith('--mask-dir='))?.slice(11)||output;
 for(const {kind,row,col,data} of tiles){
  const name=kind+'-'+row+'-'+col+'.png';
  let encoded=data;
  if(seaOnly){
   const mask=await readFile(resolve(maskDir,name),'base64');
   encoded=await page.evaluate(async ([color,reference])=>{
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
    async function load(src){
     const image=new Image();
     image.src='data:image/png;base64,'+src;
     await image.decode();
     canvas.width=image.width;canvas.height=image.height;
     ctx.drawImage(image,0,0);
     return ctx.getImageData(0,0,image.width,image.height);
    }
    const rgb=await load(color),alpha=await load(reference);
    if(rgb.width!==alpha.width||rgb.height!==alpha.height)throw Error('Shore panel dimensions changed');
    for(let i=3;i<rgb.data.length;i+=4){
     if(!rgb.data[i]&&alpha.data[i])rgb.data.set(alpha.data.subarray(i-3,i),i-3);
     rgb.data[i]=alpha.data[i];
    }
    ctx.putImageData(rgb,0,0);
    return canvas.toDataURL('image/png').split(',')[1];
   },[data,mask]);
  }
  await writeFile(resolve(output,name),Buffer.from(encoded,'base64'));
 }
 console.log(`Wrote ${tiles.length} GSHHG overview coast images to ${output}`);
}finally{await browser.close()}
