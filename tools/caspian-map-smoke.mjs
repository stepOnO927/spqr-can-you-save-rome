import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs','cartography-review');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&response.url().startsWith('http://spqr.test/'))missing.push(response.url())});
try{
 await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.webp':'image/webp','.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
 await page.locator('#start-free').click();
 await page.locator('.maplibregl-canvas').waitFor();
 await page.locator('#status').waitFor({state:'hidden',timeout:120000});
 await page.locator('#atlas-focus').click();
 const settle=async()=>{
  await page.waitForFunction(async()=>{
   const {map}=await import(document.querySelector('script[type="module"]').src);
   return map.loaded()&&map.areTilesLoaded()&&document.querySelector('#map-charting').hidden&&
    map.queryRenderedFeatures(map.project([50.25,42.2]),{layers:['caspian-water']}).length>0;
  },null,{timeout:90000});
  let clear=0;
  for(let i=0;i<24&&clear<2;i++){
   await page.waitForTimeout(1200);
   clear=await page.evaluate(()=>document.querySelector('#map-charting').hidden&&Number(getComputedStyle(document.querySelector('#map')).opacity)>.99)?clear+1:0;
  }
  assert.equal(clear,2);
  assert.equal(await page.locator('#map-charting').isVisible(),false);
 };
 const position=async zoom=>{
  await page.evaluate(async z=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center:[43,42.1],zoom:z})},zoom);
  await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !map.isMoving()&&map.areTilesLoaded()&&document.querySelector('#map-charting').hidden},null,{timeout:60000});
 };
 await position(3.6);
 const label=page.locator('[data-physical-label="caspian-sea"]');
 await settle();
 await page.screenshot({path:resolve(output,'caspian-overview.png')});
 assert.ok(await label.isVisible());
 assert.match(await label.getAttribute('class'),/compact-geography/);
 await page.locator('#atlas-focus').click();
 await page.locator('#map-mode').selectOption('terrain');
 await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center:[50.5,42.1],zoom:5.8})});
 await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !map.isMoving()&&map.areTilesLoaded()&&document.querySelector('#map-charting').hidden},null,{timeout:30000});
 // Detail sources can start a second redraw after the first idle event.
 await page.waitForTimeout(1800);
 await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !map.isMoving()&&map.areTilesLoaded()&&document.querySelector('#map-charting').hidden&&Number(getComputedStyle(document.querySelector('#map')).opacity)>.99},null,{timeout:30000});
 const visible=await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.queryRenderedFeatures(map.project([51,42]),{layers:['caspian-water']}).length});
 assert.ok(visible,'Caspian water must cover an interior point');
 assert.equal(await page.locator('[data-physical-label="caspian-sea"]').textContent(),'Caspian Sea');
 await settle();
 await page.screenshot({path:resolve(output,'caspian-water-en.png')});
 await page.locator('#language').click();
 assert.equal(await page.locator('[data-physical-label="caspian-sea"]').textContent(),'里海');
 await settle();
 await page.screenshot({path:resolve(output,'caspian-water-zh.png')});
 await page.locator('#map-mode').selectOption('political');
 assert.ok(await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.queryRenderedFeatures(map.project([51,42]),{layers:['caspian-water']}).length}));
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({waterFeature:visible,errors,missing,output}));
}finally{await browser.close()}
