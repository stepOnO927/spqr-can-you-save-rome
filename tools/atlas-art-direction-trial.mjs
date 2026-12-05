// Same-camera color study for the modern physical atlas. Trial only: this
// script does not change the shipped map style or any historical geometry.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs','atlas-art-direction-trial');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&response.url().startsWith('http://spqr.test/'))missing.push(response.url())});
const palette=['interpolate',['linear'],['elevation'],-100,'#ebdfc0',0,'#e9ddbe',100,'#e4d7b5',250,'#dac9a6',500,'#c8bb9a',900,'#b6a98b',1400,'#a59a80',2100,'#a19986',3000,'#c4baa2'];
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
 for(const [name,center,zoom] of [['alps',[9.6,46.3],6.5],['italy',[12.6,41.8],7.1],['ariminum',[12.6,44.1],8.8],['aegean',[25,38.4],8.4]]){
  await page.evaluate(async({center,zoom})=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center,zoom})},{center,zoom});
  await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !map.isMoving()&&map.areTilesLoaded()&&document.querySelector('#map-charting').hidden&&Number(getComputedStyle(document.querySelector('#map')).opacity)>.99},null,{timeout:45000});
  for(let attempt=0;attempt<4;attempt++){
   await page.waitForTimeout(1700);
   if(!await page.locator('#map-charting').isVisible())break;
   await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !map.isMoving()&&map.areTilesLoaded()&&document.querySelector('#map-charting').hidden},null,{timeout:45000});
  }
  assert.equal(await page.locator('#map-charting').isVisible(),false,`${name}: charting overlay`);
  await page.screenshot({path:resolve(output,`${name}-current.png`)});
  await page.evaluate(async palette=>{const {map}=await import(document.querySelector('script[type="module"]').src);for(const layer of map.getStyle().layers.filter(layer=>layer.type==='color-relief'))map.setPaintProperty(layer.id,'color-relief-color',palette)},palette);
  await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.areTilesLoaded()&&document.querySelector('#map-charting').hidden},null,{timeout:45000});
  await page.waitForTimeout(1400);
  await page.screenshot({path:resolve(output,`${name}-warm.png`)});
  await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);for(const layer of map.getStyle().layers.filter(layer=>layer.type==='color-relief'))map.setPaintProperty(layer.id,'color-relief-opacity',0)});
  await page.waitForTimeout(1000);
  await page.screenshot({path:resolve(output,`${name}-shade-only.png`)});
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('.maplibregl-canvas').waitFor();
  await page.locator('#map-mode').selectOption('terrain');
 }
 if(errors.length||missing.length)throw Error(JSON.stringify({errors,missing}));
 console.log(JSON.stringify({output,errors,missing}));
}finally{await browser.close()}
