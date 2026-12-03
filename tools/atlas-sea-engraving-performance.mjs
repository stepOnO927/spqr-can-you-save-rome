// Same-camera A/B callback cadence while the atlas pans at basin scale.
// This measures browser animation callbacks, not presented GPU frames.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const software=process.env.SPQR_BENCH_NATIVE_GPU!=='1';
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox',...(software?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']:[])]});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&response.url().startsWith('http://spqr.test/'))missing.push(response.url())});
try{
 await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
 await page.locator('#start-free').click();
 await page.locator('.maplibregl-canvas').waitFor();
 const renderer=await page.evaluate(()=>{const gl=document.querySelector('.maplibregl-canvas')?.getContext('webgl2');const ext=gl?.getExtension('WEBGL_debug_renderer_info');return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unavailable'});
 const rows=[];
 for(const visible of [false,true,false,true]){
  const sample=await page.evaluate(async visible=>{
   const {map}=await import(document.querySelector('script[type="module"]').src);
   map.setLayoutProperty('sea-engraving','visibility',visible?'visible':'none');
   map.jumpTo({center:[14.5,39],zoom:4.3});
   await new Promise(resolve=>map.once('idle',resolve));
   return new Promise(resolve=>{
    const deltas=[],started=performance.now();let previous=null;
    map.easeTo({center:[17.5,39],duration:5400,essential:true});
    const frame=now=>{if(previous!==null)deltas.push(now-previous);previous=now;if(now-started<5500)requestAnimationFrame(frame);else resolve({elapsed:now-started,deltas})};
    requestAnimationFrame(frame);
   });
  },visible);
  const values=sample.deltas.slice().sort((a,b)=>a-b),fps=sample.deltas.length*1000/sample.elapsed;
  rows.push({visible,callbacks:sample.deltas.length,fps:Number(fps.toFixed(1)),p95ms:Number(values[Math.ceil(values.length*.95)-1].toFixed(1)),over50ms:values.filter(x=>x>50).length});
 }
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({renderer,software,rows,errors,missing}));
}finally{await browser.close()}
