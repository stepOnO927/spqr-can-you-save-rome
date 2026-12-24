// Encode the bundled overview coast panels; refuse any change to their land/sea alpha.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';

const source=resolve(import.meta.dirname,'..','map-lab','overview-coast');
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
try{
 const page=await browser.newPage();await page.goto('data:text/html,<html></html>');
 const results=[];
 for(const kind of process.argv.includes('--sea-only')?['sea']:['land','sea'])for(let row=0;row<2;row++)for(let col=0;col<5;col++){
  const name=`${kind}-${row}-${col}`,png=await readFile(resolve(source,`${name}.png`));
  const result=await page.evaluate(async value=>{
   const original=new Image();original.src=`data:image/png;base64,${value}`;await original.decode();
   const canvas=document.createElement('canvas');canvas.width=original.width;canvas.height=original.height;
   const context=canvas.getContext('2d',{willReadFrequently:true});context.drawImage(original,0,0);
   const before=context.getImageData(0,0,canvas.width,canvas.height).data;
   const encoded=canvas.toDataURL('image/webp',.86).split(',')[1];
   const revised=new Image();revised.src=`data:image/webp;base64,${encoded}`;await revised.decode();
   context.clearRect(0,0,canvas.width,canvas.height);context.drawImage(revised,0,0);
   const after=context.getImageData(0,0,canvas.width,canvas.height).data;
   let alphaMismatch=0,alphaPeak=0,rgbSum=0,visible=0,rgbPeak=0;
   for(let i=0;i<before.length;i+=4){
    const ad=Math.abs(before[i+3]-after[i+3]);if(ad)alphaMismatch++;alphaPeak=Math.max(alphaPeak,ad);
    if(before[i+3]>0){visible++;for(let channel=0;channel<3;channel++){const delta=Math.abs(before[i+channel]-after[i+channel]);rgbSum+=delta;rgbPeak=Math.max(rgbPeak,delta)}}
   }
   return {encoded,width:canvas.width,height:canvas.height,alphaMismatch,alphaPeak,visible,meanVisibleRgb:visible?rgbSum/(visible*3):0,rgbPeak};
  },png.toString('base64'));
  const webp=Buffer.from(result.encoded,'base64');
  assert.equal(result.alphaMismatch,0,`${name}: coast transparency changed`);
  assert.ok(webp.length<png.length,`${name}: compressed panel is larger than its PNG`);
  await writeFile(resolve(source,`${name}.webp`),webp);
  results.push({name,pngBytes:png.length,webpBytes:webp.length,alphaMismatch:result.alphaMismatch,alphaPeak:result.alphaPeak,meanVisibleRgb:result.meanVisibleRgb,rgbPeak:result.rgbPeak});
  console.log(JSON.stringify(results.at(-1)));
 }
 console.log(JSON.stringify({pngBytes:results.reduce((n,r)=>n+r.pngBytes,0),webpBytes:results.reduce((n,r)=>n+r.webpBytes,0),alphaMismatch:results.reduce((n,r)=>n+r.alphaMismatch,0)}));
}finally{await browser.close()}
