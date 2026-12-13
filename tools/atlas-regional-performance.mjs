// Paired regional pan check for the earlier native zoom-7 color relief.
// Browser animation callbacks are not presented GPU frames or physical-phone data.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const currentStyle=await readFile(resolve(root,'map-lab/physical-style.js'),'utf8');
const oldDetail="'color-relief-opacity':['interpolate',['linear'],['zoom'],5.3,0,6.2,0,6.6,.3,7.1,.35,7.5,0]";
const newDetail="'color-relief-opacity':0";
const oldFine="minzoom:7,paint:{'color-relief-opacity':['interpolate',['linear'],['zoom'],7,.22,7.3,.72,7.5,.82]";
const newFine="minzoom:6.2,paint:{'color-relief-opacity':['interpolate',['linear'],['zoom'],6.2,0,6.5,.45,7,.55,7.3,.72,7.5,.82]";
assert.ok(currentStyle.includes(newFine));
const baselineStyle=currentStyle.replace("source:'elevation-detail',minzoom:5.3,maxzoom:7.5,paint:{"+newDetail,"source:'elevation-detail',minzoom:5.3,maxzoom:7.5,paint:{"+oldDetail).replace(newFine,oldFine);
assert.notEqual(baselineStyle,currentStyle);
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox',...(process.env.SPQR_BENCH_NATIVE_GPU==='1'?[]:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])]});
const results=[];
try{
 for(const [index,variant] of ['baseline','current','current','baseline'].entries()){
  const width=Number(process.env.SPQR_BENCH_WIDTH||1440),height=width<=600?844:900;
  const touch=process.env.SPQR_BENCH_TOUCH==='1';
  const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:touch,isMobile:touch});
  const page=await context.newPage(),errors=[],missing=[],tiles={z7:0,z7Bytes:0,other:0};
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400&&response.url().startsWith('http://spqr.test/'))missing.push(response.url())});
  await page.route('http://spqr.test/**',async route=>{
   const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
   if(!file.startsWith(root+sep))return route.abort();
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
   try{
    const body=pathname==='/map-lab/physical-style.js'&&variant==='baseline'?Buffer.from(baselineStyle):await readFile(file);
    if(pathname.includes('/terrain/7/')){tiles.z7++;tiles.z7Bytes+=body.length}
    else if(pathname.includes('/terrain/'))tiles.other++;
    await route.fulfill({status:200,contentType:mime,body});
   }catch{await route.fulfill({status:404,body:'Not found'})}
  });
  await page.addInitScript(()=>{localStorage.setItem('spqr-relief-v2','off');localStorage.setItem('spqr-lang','en')});
  await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
  await page.locator('#start-free').click();
  if(width<=600&&await page.locator('#brief-toggle').getAttribute('aria-expanded')==='false')await page.locator('#brief-toggle').click();
  await page.locator('#map-mode').selectOption('terrain');
  if(width<=600&&await page.locator('#brief-toggle').getAttribute('aria-expanded')==='true')await page.locator('#brief-toggle').click();
  const renderer=await page.evaluate(()=>{const gl=document.querySelector('.maplibregl-canvas')?.getContext('webgl2');const ext=gl?.getExtension('WEBGL_debug_renderer_info');return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unavailable'});
  const coarsePointer=await page.evaluate(()=>matchMedia('(pointer:coarse)').matches);
  const fineMinZoom=await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.getStyle().layers.find(layer=>layer.id==='land-elevation-fine')?.minzoom});
  assert.equal(fineMinZoom,variant==='baseline'||coarsePointer||/swiftshader|software|llvmpipe|lavapipe|softpipe|unavailable/i.test(renderer)?7:6.2,'Regional color relief must follow the device gate');
  const setup=await page.evaluate(async()=>{
   const {map}=await import(document.querySelector('script[type="module"]').src),started=performance.now();
   map.jumpTo({center:[9.6,46.3],zoom:6.5});
   await new Promise(resolve=>map.once('idle',resolve));
   return Math.round(performance.now()-started);
  });
  await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.areTilesLoaded()&&document.querySelector('#map-charting').hidden&&Number(getComputedStyle(document.querySelector('#map')).opacity)>.99},null,{timeout:60000});
  const sample=await page.evaluate(async()=>{
   const {map}=await import(document.querySelector('script[type="module"]').src);
   return new Promise(resolve=>{
    const deltas=[],start=performance.now();let previous=null;
    map.easeTo({center:[11.5,46.3],duration:3600,essential:true});
    const frame=now=>{if(previous!==null)deltas.push(now-previous);previous=now;if(now-start<4000)requestAnimationFrame(frame);else resolve({elapsed:now-start,deltas})};
    requestAnimationFrame(frame);
   });
  });
  const values=sample.deltas.slice().sort((a,b)=>a-b),p95=values[Math.ceil(values.length*.95)-1];
  assert.ok(values.length>0);
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  results.push({index,variant,width,touch,coarsePointer,renderer,fineMinZoom,setupMs:setup,callbacks:values.length,callbackHz:Number((values.length*1000/sample.elapsed).toFixed(1)),p95Ms:Number(p95.toFixed(1)),gapsOver50ms:values.filter(ms=>ms>50).length,tiles});
  await context.close();
 }
 console.log(JSON.stringify({note:'Same browser, alternating fresh contexts and identical Alpine pan; callback cadence is not presented frames.',results},null,2));
}finally{await browser.close()}
