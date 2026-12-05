// Same-camera Natural Earth source-blend trial; does not change the shipped style.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs','atlas-source-blend-trial');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&response.url().startsWith('http://spqr.test/'))missing.push(response.url())});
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
 for(const [name,center,zoom] of [['alps',[9.6,46.3],6.5],['italy',[12.6,41.8],7.1]]){
  await page.evaluate(async({center,zoom})=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center,zoom})},{center,zoom});
  await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !map.isMoving()&&map.areTilesLoaded()&&document.querySelector('#map-charting').hidden},null,{timeout:45000});
  for(let attempt=0;attempt<4;attempt++){
   await page.waitForTimeout(1700);
   if(!await page.locator('#map-charting').isVisible())break;
   await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !map.isMoving()&&map.areTilesLoaded()&&document.querySelector('#map-charting').hidden},null,{timeout:45000});
  }
  assert.equal(await page.locator('#map-charting').isVisible(),false,`${name}: charting overlay`);
  await page.screenshot({path:resolve(output,`${name}-current.png`)});
  await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);for(const layer of map.getStyle().layers){if(layer.id.startsWith('overview-shade-'))map.setPaintProperty(layer.id,'raster-opacity',.55);if(layer.type==='hillshade')map.setLayoutProperty(layer.id,'visibility','none')}});
  await page.waitForTimeout(1700);
  await page.screenshot({path:resolve(output,`${name}-natural-earth.png`)});
  await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);for(const layer of map.getStyle().layers){if(layer.id.startsWith('overview-shade-'))map.setPaintProperty(layer.id,'raster-opacity',.45);if(layer.type==='hillshade')map.setLayoutProperty(layer.id,'visibility','visible')}});
  await page.waitForTimeout(1700);
  await page.screenshot({path:resolve(output,`${name}-hybrid.png`)});
  await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);for(const layer of map.getStyle().layers)if(layer.id.startsWith('overview-shade-'))map.setPaintProperty(layer.id,'raster-opacity',['interpolate',['linear'],['zoom'],4,.3,5.45,.18,6.5,.12,7.2,0]);map.setLayerZoomRange('relief-fine',6.2,24);map.setGlobalStateProperty('activeRelief','relief-fine')});
  await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.areTilesLoaded()},null,{timeout:45000});
  await page.waitForTimeout(1700);
  await page.screenshot({path:resolve(output,`${name}-fine-dem.png`)});
  await page.reload({waitUntil:'domcontentloaded'});await page.locator('.maplibregl-canvas').waitFor();await page.locator('#map-mode').selectOption('terrain');
 }
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({output,errors,missing}));
}finally{await browser.close()}
