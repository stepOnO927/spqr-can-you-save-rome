// Render the same modern Terrarium depths as the atlas into the campaign map's existing
// equirectangular frame. The land SVG remains the authoritative shoreline.
import {chromium} from 'playwright';
import {writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {prepareDepth} from './overview-depth.mjs';

const root=resolve(import.meta.dirname,'..');
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 const page=await browser.newPage();
 const crop=await prepareDepth(page);
 const base64=await page.evaluate(([left,top,span])=>{
  const width=6348,height=2768;
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d');
  // The SVG uses a linear latitude scale. Sample the Mercator field by
  // latitude at both edges of every output scanline, including the east.
  const sourceX=left+8/90*span,sourceWidth=span*82/90;
  const merc=lat=>Math.asinh(Math.tan(Math.PI*lat/180));
  const sourceY=y=>top+(merc(58)-merc(55-y*33/height))*span*2/Math.PI;
  for(let y=0;y<height;y++){
   const from=sourceY(y);
   ctx.drawImage(window.depth,sourceX,from,sourceWidth,sourceY(y+1)-from,0,y,width,1);
  }
  return canvas.toDataURL('image/webp',.9).split(',')[1];
 },crop);
 const output=resolve(root,'assets/mediterranean-sea-main.webp');
 await writeFile(output,Buffer.from(base64,'base64'));
 console.log(`Wrote ${output}: ${Math.round(base64.length*.75/1024)} KiB, 6348 × 2768`);
}finally{await browser.close()}
