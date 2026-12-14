// Compare the opening atlas canvas against candidate WebP overview shade panels.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs','shaded-relief-webp');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 for(const width of [1440,390]){
  const captures=[];
  for(const candidate of [false,true]){
   const page=await browser.newPage({viewport:{width,height:900}}),errors=[],missing=[];
   page.on('pageerror',error=>errors.push(error.message));
   page.on('response',response=>{if(response.status()>=400&&response.url().startsWith('http://spqr.test/'))missing.push(response.url())});
   await page.route('http://spqr.test/**',async route=>{
    const path=new URL(route.request().url()).pathname,file=resolve(root,'.'+(path.endsWith('/')?path+'index.html':path));
    if(!file.startsWith(root+sep))return route.abort();
    const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
    try{
     let body=await readFile(file);
     if(!candidate&&path==='/map-lab/physical-style.js'){
      const source=body.toString(),revised=source.replace('./shaded-relief/relief-${row}-${col}.webp?v=2','./shaded-relief/relief-${row}-${col}.png?v=1');
      assert.notEqual(revised,source,'shade source path was not found');body=Buffer.from(revised);
     }
     await route.fulfill({status:200,contentType:mime,body});
    }catch(error){if(error.code==='ENOENT')await route.fulfill({status:404,body:'Not found'});else throw error}
   });
   try{
    await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
    await page.locator('#start-free').click();
    await page.evaluate(async()=>{window.__spqrMap=(await import(document.querySelector('script[type="module"]').src)).map});
    await page.waitForFunction(()=>window.__spqrMap?.areTilesLoaded()&&document.querySelector('#map-charting').hidden&&!!window.__spqrMap.getLayer('grand-political-land-wash'),null,{timeout:60000});
    await page.waitForTimeout(500);
    const shot=await page.locator('.maplibregl-canvas').screenshot({path:resolve(output,`${width}-${candidate?'webp':'png'}.png`)});
    captures.push(shot.toString('base64'));
    assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
   }finally{await page.close()}
  }
  const page=await browser.newPage();
  try{
   await page.goto('data:text/html,<html></html>');
   const difference=await page.evaluate(async images=>{
    const decoded=await Promise.all(images.map(async value=>{const image=new Image();image.src=`data:image/png;base64,${value}`;await image.decode();const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;const context=canvas.getContext('2d');context.drawImage(image,0,0);return context.getImageData(0,0,image.width,image.height).data}));
    let total=0,peak=0;const deltas=[];
    for(let i=0;i<decoded[0].length;i+=4){let delta=0;for(let channel=0;channel<3;channel++)delta+=Math.abs(decoded[0][i+channel]-decoded[1][i+channel]);delta/=3;total+=delta;peak=Math.max(peak,delta);deltas.push(delta)}
    deltas.sort((a,b)=>a-b);return {mean:total/deltas.length,p95:deltas[Math.floor(deltas.length*.95)],peak,pixels:deltas.length};
   },captures);
   console.log(JSON.stringify({width,...difference}));
  }finally{await page.close()}
 }
}finally{await browser.close()}
