// Encode the locally cropped Natural Earth II shaded-relief trial for the
// campaign SVG. Transparent source-water pixels let GSHHG determine the shore.
import {chromium} from 'playwright';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const input=resolve(root,'outputs/natural-earth-2-trial/mediterranean-ne2.png');
const output=resolve(root,'outputs/natural-earth-2-trial/mediterranean-ne2-alpha.webp');
const source=await readFile(input);
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 const page=await browser.newPage();
 await page.route('http://raster.test/source.png',route=>route.fulfill({contentType:'image/png',body:source}));
 await page.goto('http://raster.test/source.png');
 const encoded=await page.evaluate(async()=>{
  const image=new Image();image.src='/source.png';await image.decode();
  const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
  const context=canvas.getContext('2d',{willReadFrequently:true});context.drawImage(image,0,0);
  const pixels=context.getImageData(0,0,canvas.width,canvas.height);
  for(let i=0;i<pixels.data.length;i+=4){
   const [r,g,b]=pixels.data.subarray(i,i+3);
   if(r>=250&&g>=250&&b>=250)pixels.data[i+3]=0;
  }
  context.putImageData(pixels,0,0);
  return canvas.toDataURL('image/webp',.82).split(',')[1];
 });
 await writeFile(output,Buffer.from(encoded,'base64'));
 console.log(JSON.stringify({output,bytes:(await readFile(output)).length}));
}finally{await browser.close()}
