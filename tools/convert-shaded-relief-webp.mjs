// Re-encode the ten Natural Earth overview shade panels without changing their geometry.
import {chromium} from 'playwright';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';

const root=resolve(import.meta.dirname,'..','map-lab','shaded-relief');
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
try{
 const page=await browser.newPage();
 await page.goto('data:text/html,<html></html>');
 const results=[];
 for(let row=0;row<2;row++)for(let col=0;col<5;col++){
  const name=`relief-${row}-${col}`,png=await readFile(resolve(root,`${name}.png`));
  const encoded=await page.evaluate(async source=>{
   const image=new Image();image.src=`data:image/png;base64,${source}`;await image.decode();
   const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
   canvas.getContext('2d').drawImage(image,0,0);
   return canvas.toDataURL('image/webp',.86).split(',')[1];
  },png.toString('base64'));
  const webp=Buffer.from(encoded,'base64');
  await writeFile(resolve(root,`${name}.webp`),webp);
  results.push({name,png:png.length,webp:webp.length});
 }
 console.log(JSON.stringify({count:results.length,pngBytes:results.reduce((n,r)=>n+r.png,0),webpBytes:results.reduce((n,r)=>n+r.webp,0),results}));
}finally{await browser.close()}
