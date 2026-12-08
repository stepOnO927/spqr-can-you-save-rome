// Reversible same-camera study of bundled native terrain outside Italy.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs','atlas-other-regions-trial');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&response.url().startsWith('http://spqr.test/'))missing.push(response.url())});
try{
 await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
 await page.evaluate(()=>localStorage.setItem('spqr-relief-v2','off'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('#start-free').click();
 await page.locator('.maplibregl-canvas').waitFor();
 await page.locator('#map-mode').selectOption('terrain');
 for(const [name,center,zoom] of [
  ['iberia',[-4,39.6],7.1],
  ['aegean',[26.4,38.4],7.5],
  ['gaul',[2.5,48],7.6],
  ['egypt',[30,31],7.5]
 ]){
  await page.evaluate(async({center,zoom})=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center,zoom})},{center,zoom});
  await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !map.isMoving()&&map.areTilesLoaded()&&document.querySelector('#map-charting').hidden&&Number(getComputedStyle(document.querySelector('#map')).opacity)>.99},null,{timeout:60000});
  for(let attempt=0;attempt<5;attempt++){
   await page.waitForTimeout(1500);
   if(!await page.locator('#map-charting').isVisible())break;
   await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !map.isMoving()&&map.areTilesLoaded()&&document.querySelector('#map-charting').hidden},null,{timeout:60000});
  }
  assert.equal(await page.locator('#map-charting').isVisible(),false,`${name}: charting curtain`);
  const source=`elevation-${name}-early`,layer=`land-elevation-${name}-early`;
  await page.waitForFunction(async({source,layer})=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.isSourceLoaded(source)&&map.getLayoutProperty(layer,'visibility')==='visible'&&document.querySelector('#map-charting').hidden},{source,layer},{timeout:60000});
  const coverage=await page.evaluate(async({source,layer})=>{const {map}=await import(document.querySelector('script[type="module"]').src);const b=map.getBounds(),s=map.getStyle().sources[source].bounds;return {view:[b.getWest(),b.getSouth(),b.getEast(),b.getNorth()],source:s,covered:b.getWest()>s[0]+.25&&b.getSouth()>s[1]+.25&&b.getEast()<s[2]-.25&&b.getNorth()<s[3]-.25,visible:map.getLayoutProperty(layer,'visibility'),loaded:map.isSourceLoaded(source)}},{source,layer});
  assert.equal(coverage.covered,true,`${name}: camera coverage`);
  assert.equal(coverage.visible,'visible',`${name}: native terrain visibility`);
  assert.equal(coverage.loaded,true,`${name}: native terrain tiles`);
  await page.screenshot({path:resolve(output,`${name}-native.png`)});
  await page.evaluate(async layer=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.setLayoutProperty(layer,'visibility','none')},layer);
  await page.waitForTimeout(600);
  await page.screenshot({path:resolve(output,`${name}-original.png`)});
  await page.evaluate(async layer=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.setLayoutProperty(layer,'visibility','visible')},layer);
  const edge=[name==='iberia'?coverage.source[2]-.1:coverage.source[0]+.1,center[1]];
  await page.evaluate(async({edge,zoom})=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center:edge,zoom})},{edge,zoom});
  await page.waitForFunction(async layer=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !map.isMoving()&&map.areTilesLoaded()&&document.querySelector('#map-charting').hidden&&map.getLayoutProperty(layer,'visibility')==='none'},layer,{timeout:60000});
  for(let attempt=0;attempt<5;attempt++){
   await page.waitForTimeout(1200);
   if(!await page.locator('#map-charting').isVisible())break;
   await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !map.isMoving()&&map.areTilesLoaded()&&document.querySelector('#map-charting').hidden},null,{timeout:60000});
  }
  assert.equal(await page.locator('#map-charting').isVisible(),false,`${name}: edge curtain`);
  await page.screenshot({path:resolve(output,`${name}-source-edge.png`)});
  console.log(JSON.stringify({name,zoom,coverage}));
 }
 await page.setViewportSize({width:390,height:844});
 if(await page.locator('#brief-toggle').getAttribute('aria-expanded')==='true')await page.locator('#brief-toggle').click();
 assert.equal(await page.locator('#brief-toggle').getAttribute('aria-expanded'),'false');
 for(const [name,center] of [['aegean',[26.4,38.4]],['egypt',[30,31]]]){
  const layer=`land-elevation-${name}-early`,source=`elevation-${name}-early`;
  await page.evaluate(async center=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center,zoom:7.5})},center);
  await page.waitForFunction(async({layer,source})=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !map.isMoving()&&map.areTilesLoaded()&&document.querySelector('#map-charting').hidden&&map.getLayoutProperty(layer,'visibility')==='visible'&&map.isSourceLoaded(source)},{layer,source},{timeout:60000});
  await page.waitForTimeout(1500);
  await page.screenshot({path:resolve(output,`390-${name}-native.png`)});
 }
 await page.locator('#language').click();
 assert.equal(await page.locator('html').getAttribute('lang'),'zh-CN');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
 await page.screenshot({path:resolve(output,'390-zh.png')});
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
}finally{await browser.close()}
