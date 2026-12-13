// Same-page, same-camera comparison of existing zoom-7 elevation at regional zoom.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs','atlas-fine-regional-trial');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&response.url().startsWith('http://spqr.test/'))missing.push(response.url())});
async function settled(moduleUrl){
 for(let attempt=0;attempt<5;attempt++){
  await page.waitForFunction(async moduleUrl=>{const {map}=await import(moduleUrl);return !map.isMoving()&&map.areTilesLoaded()&&document.querySelector('#map-charting').hidden&&Number(getComputedStyle(document.querySelector('#map')).opacity)>.99},moduleUrl,{timeout:45000});
  await page.waitForTimeout(1500);
  if(!await page.locator('#map-charting').isVisible()&&await page.locator('#map').evaluate(element=>Number(getComputedStyle(element).opacity)>.99))return;
 }
 throw Error('Atlas did not settle');
}
try{
 await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
 await page.locator('#start-free').click();
 await page.locator('.maplibregl-canvas').waitFor();
 await page.locator('#map-mode').selectOption('terrain');
 const moduleUrl=await page.locator('script[type="module"]').getAttribute('src');
 for(const [name,center,zoom] of [['alps',[9.6,46.3],6.5],['italy',[12.6,41.8],6.6],['italy-transition',[12.6,41.8],7.1],['aegean',[25,38.4],6.5]]){
  await page.evaluate(async({moduleUrl,center,zoom})=>{const {map}=await import(moduleUrl);map.jumpTo({center,zoom})},{moduleUrl,center,zoom});
  // Recreate the former style in the running page, so every baseline uses
  // exactly the same camera and loaded geometry as the release candidate.
  await page.evaluate(async moduleUrl=>{const {map}=await import(moduleUrl);map.setLayerZoomRange('land-elevation-fine',7,24);map.setPaintProperty('land-elevation-fine','color-relief-opacity',['interpolate',['linear'],['zoom'],7,.22,7.3,.72,7.5,.82]);map.setPaintProperty('land-elevation-detail','color-relief-opacity',['interpolate',['linear'],['zoom'],5.3,0,6.2,0,6.6,.3,7.1,.35,7.5,0])},moduleUrl);
  await settled(moduleUrl);
  await page.screenshot({path:resolve(output,`${name}-baseline.png`)});
  await page.evaluate(async moduleUrl=>{const {map}=await import(moduleUrl);map.setLayerZoomRange('land-elevation-fine',6.2,24);map.setPaintProperty('land-elevation-fine','color-relief-opacity',['interpolate',['linear'],['zoom'],6.2,0,6.5,.45,7,.55,7.3,.72,7.5,.82]);map.setPaintProperty('land-elevation-detail','color-relief-opacity',0)},moduleUrl);
  await settled(moduleUrl);
  await page.screenshot({path:resolve(output,`${name}-release.png`)});
 }
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({output,errors,missing}));
}finally{await browser.close()}
