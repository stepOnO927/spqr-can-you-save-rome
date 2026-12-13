// Same-camera visual inspection of the actual active hillshade path.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs','atlas-active-relief-trial');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host==='spqr.test')errors.push(`${response.status()} ${response.url()}`)});
const settled=async()=>{await page.waitForTimeout(1700);await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !map.isMoving()&&map.areTilesLoaded()&&document.querySelector('#map-charting')?.hidden&&Number(getComputedStyle(document.querySelector('#map')).opacity)>.99},null,{timeout:60000});await page.waitForTimeout(900)};
try{
 await page.route('http://spqr.test/**',async route=>{
  const path=new URL(route.request().url()).pathname,file=resolve(root,'.'+(path.endsWith('/')?path+'index.html':path));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
 await page.locator('#start-free').click();
 await page.locator('#map-mode').selectOption('terrain');
 for(const [name,center,zoom] of [['apennines',[12.6,43.2],8.8],['aegean',[25,38.4],8.4],['italy',[12.6,41.8],7.1]]){
  await page.evaluate(async({center,zoom})=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center,zoom})},{center,zoom});
  await settled();
  if(await page.locator('#relief-toggle').getAttribute('aria-pressed')==='true')await page.locator('#relief-toggle').click();
  await settled();
  await page.screenshot({path:resolve(output,`${name}-off.png`)});
  await page.locator('#relief-toggle').click();
  await settled();
  const active=await page.evaluate(async()=>{const {activeReliefLayer,map}=await import(document.querySelector('script[type="module"]').src);return {layer:activeReliefLayer,zoom:map.getZoom(),paint:activeReliefLayer?map.getPaintProperty(activeReliefLayer,'hillshade-exaggeration'):null}});
  assert.ok(active.layer,`${name}: relief button did not activate a layer`);
  await page.screenshot({path:resolve(output,`${name}-on.png`)});
  await page.evaluate(async()=>{const {activeReliefLayer,map}=await import(document.querySelector('script[type="module"]').src);const paint=map.getPaintProperty(activeReliefLayer,'hillshade-exaggeration');assertPaint(paint);map.setPaintProperty(activeReliefLayer,'hillshade-exaggeration',['case',paint[1],paint[2]*.6,0]);function assertPaint(value){if(!Array.isArray(value)||value[0]!=='case')throw Error('Unexpected hillshade paint')}});
  await settled();
  await page.screenshot({path:resolve(output,`${name}-soft.png`)});
  console.log(JSON.stringify({name,active}));
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('.maplibregl-canvas').waitFor();
  await page.locator('#map-mode').selectOption('terrain');
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
