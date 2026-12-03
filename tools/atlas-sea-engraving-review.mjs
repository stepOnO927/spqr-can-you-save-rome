// Review the committed sea engraving at basin, regional, local and phone scales.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs','atlas-sea-engraving-review');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&response.url().startsWith('http://spqr.test/'))missing.push(response.url())});
try{
 await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
 await page.locator('#start-free').click();
 await page.locator('.maplibregl-canvas').waitFor();
 await page.locator('#map-mode').selectOption('terrain');
 assert.match(await page.locator('#map-mode-note').textContent(),/decorative, not measured depth/);
 await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !!map.getLayer('sea-engraving')&&map.hasImage('sea-engraving')});
 for(const [name,center,zoom] of [['whole-basin',[23,39],3.6],['mediterranean',[14.5,39.5],5.4],['italy',[12.6,41.8],7.1],['adriatic',[16.5,42.5],8.25]]){
  await page.evaluate(async({center,zoom})=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center,zoom})},{center,zoom});
  await page.waitForTimeout(1800);
  await page.locator('#map-charting').waitFor({state:'visible',timeout:5000}).catch(()=>{});
  await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !map.isMoving()&&map.areTilesLoaded()&&document.querySelector('#map-charting').hidden&&Number(getComputedStyle(document.querySelector('#map')).opacity)>.99},null,{timeout:30000});
  // A delayed DEM/style update may restart charting after the first ready
  // frame. Require a second clear frame before capturing the visual review.
  for(let attempt=0;attempt<4;attempt++){
   await page.waitForTimeout(1700);
   if(!await page.locator('#map-charting').isVisible()&&Number(await page.locator('#map').evaluate(element=>getComputedStyle(element).opacity))>.99)break;
   await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !map.isMoving()&&map.areTilesLoaded()&&document.querySelector('#map-charting').hidden&&Number(getComputedStyle(document.querySelector('#map')).opacity)>.99},null,{timeout:30000});
  }
  assert.equal(await page.locator('#map-charting').isVisible(),false,`${name}: charting overlay must not cover the captured map`);
  const clipped=await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return {sea:map.queryRenderedFeatures(map.project([17,38]),{layers:['sea-engraving']}).length,land:map.queryRenderedFeatures(map.project([13,42]),{layers:['sea-engraving']}).length}});
  if(name==='mediterranean')assert.deepEqual(clipped,{sea:1,land:0},'sea engraving must remain inside the ocean mask');
  if(name==='adriatic')assert.deepEqual(clipped,{sea:0,land:0},'overview engraving must disappear at local zoom');
  await page.screenshot({path:resolve(output,`${name}-engraving.png`)});
 }
 await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center:[23,39],zoom:3.6})});
 await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !map.isMoving()&&map.areTilesLoaded()&&document.querySelector('#map-charting').hidden},null,{timeout:30000});
 for(const mode of ['political','military','maritime']){
  await page.locator('#map-mode').selectOption(mode);
  assert.match(await page.locator('#map-mode-note').textContent(),/decorative, not depth/);
  await page.screenshot({path:resolve(output,`whole-basin-${mode}.png`)});
 }
 await page.setViewportSize({width:390,height:844});
 await page.locator('#language').click();
 assert.equal(await page.locator('html').getAttribute('lang'),'zh-CN');
 await page.locator('#brief-toggle').click();
 await page.locator('#map-mode').selectOption('maritime');
 assert.match(await page.locator('#map-mode-note').textContent(),/不表示水深/);
 await page.locator('#brief-toggle').click();
 await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center:[14.5,39.5],zoom:5.4})});
 await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !map.isMoving()&&map.areTilesLoaded()&&document.querySelector('#map-charting').hidden},null,{timeout:30000});
 for(let attempt=0;attempt<4;attempt++){
  await page.waitForTimeout(1700);
  if(!await page.locator('#map-charting').isVisible()&&Number(await page.locator('#map').evaluate(element=>getComputedStyle(element).opacity))>.99)break;
  await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !map.isMoving()&&map.areTilesLoaded()&&document.querySelector('#map-charting').hidden},null,{timeout:30000});
 }
 assert.equal(await page.locator('#map-charting').isVisible(),false,'mobile map must finish charting before visual review');
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.screenshot({path:resolve(output,'mobile-zh-maritime.png')});
 if(errors.length||missing.length)throw Error(JSON.stringify({errors,missing}));
 console.log(JSON.stringify({output,errors,missing}));
}finally{await browser.close()}
