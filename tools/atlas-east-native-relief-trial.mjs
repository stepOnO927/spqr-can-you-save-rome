// Compare already bundled eastern native DEM with the broad terrain at one camera.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {existsSync} from 'node:fs';

const root=resolve(import.meta.dirname,'..'),out=resolve(root,'outputs','atlas-east-native-relief');
for(let x=152;x<=159;x++)for(let y=95;y<=103;y++)
 assert.ok(existsSync(resolve(root,'map-lab','terrain','8',String(x),`${y}.png`)),`Missing native eastern tile 8/${x}/${y}`);
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&response.url().startsWith('http://spqr.test/'))missing.push(response.url())});
await page.route('http://spqr.test/**',async route=>{
 const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
 if(!file.startsWith(root+sep))return route.abort();
 const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
 try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
});
const layer='land-elevation-east-central-early',source='elevation-east-central-early';
const camera=async(center,zoom=7.5)=>{
 await page.evaluate(async({center,zoom})=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center,zoom})},{center,zoom});
 await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !map.isMoving()&&map.areTilesLoaded()&&document.querySelector('#map-charting').hidden&&Number(getComputedStyle(document.querySelector('#map')).opacity)>.99},null,{timeout:60000});
 await page.waitForTimeout(1200);
 for(let attempt=0;attempt<5&&await page.locator('#map-charting').isVisible();attempt++){
  await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !map.isMoving()&&map.areTilesLoaded()&&document.querySelector('#map-charting').hidden},null,{timeout:60000});
  await page.waitForTimeout(900);
 }
 assert.equal(await page.locator('#map-charting').isVisible(),false,'Map should be settled before capture');
};
try{
 await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
 await page.evaluate(()=>localStorage.setItem('spqr-relief-v2','off'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('#start-free').click();
 await page.locator('#map-mode').selectOption('terrain');
 await camera([39.2,37.2]);
 await page.waitForFunction(async({layer,source})=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.getLayoutProperty(layer,'visibility')==='visible'&&map.isSourceLoaded(source)&&map.areTilesLoaded()&&document.querySelector('#map-charting').hidden},{layer,source},{timeout:60000});
 await page.waitForTimeout(2500);
 const state=await page.evaluate(async({layer,source})=>{const {map}=await import(document.querySelector('script[type="module"]').src),b=map.getBounds(),s=map.getStyle().sources[source].bounds;return {camera:[b.getWest(),b.getSouth(),b.getEast(),b.getNorth()],source:s,visible:map.getLayoutProperty(layer,'visibility'),loaded:map.isSourceLoaded(source)}},{layer,source});
 console.log(JSON.stringify(state));
 assert.equal(state.visible,'visible');assert.equal(state.loaded,true);
 assert.ok(state.camera[0]>state.source[0]+.25&&state.camera[1]>state.source[1]+.25&&state.camera[2]<state.source[2]-.25&&state.camera[3]<state.source[3]-.25);
 await page.screenshot({path:resolve(out,'native.png')});
 await page.evaluate(async layer=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.setLayoutProperty(layer,'visibility','none')},layer);
 await page.waitForTimeout(600);
 await page.screenshot({path:resolve(out,'baseline.png')});
 await page.evaluate(async layer=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.setLayoutProperty(layer,'visibility','visible')},layer);
 await camera([38,39.5],7.4);
 await page.waitForFunction(async source=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.isSourceLoaded(source)&&map.areTilesLoaded()},source,{timeout:60000});
 await page.waitForTimeout(1800);
 await page.screenshot({path:resolve(out,'taurus-native.png')});
 await page.evaluate(async layer=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.setLayoutProperty(layer,'visibility','none')},layer);
 await page.waitForTimeout(600);
 await page.screenshot({path:resolve(out,'taurus-baseline.png')});
 await page.evaluate(async layer=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.setLayoutProperty(layer,'visibility','visible')},layer);
 await camera([37,36.5]);
 await page.waitForFunction(async source=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.isSourceLoaded(source)&&map.areTilesLoaded()},source,{timeout:60000});
 await page.waitForTimeout(1800);
 await page.screenshot({path:resolve(out,'coast-native.png')});
 await page.evaluate(async layer=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.setLayoutProperty(layer,'visibility','none')},layer);
 await page.waitForTimeout(600);
 await page.screenshot({path:resolve(out,'coast-baseline.png')});
 await page.evaluate(async layer=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.setLayoutProperty(layer,'visibility','visible')},layer);
 for(const mode of ['political','military','maritime','terrain']){
  await page.locator('#map-mode').selectOption(mode);
  assert.equal(await page.evaluate(async layer=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.getLayoutProperty(layer,'visibility')},layer),'visible',`${mode}: native terrain remains covered`);
 }
 await camera([34.2,37.2]);
 assert.equal(await page.evaluate(async layer=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.getLayoutProperty(layer,'visibility')},layer),'none');
 await page.screenshot({path:resolve(out,'edge.png')});
 await page.setViewportSize({width:390,height:844});
 if(await page.locator('#brief-toggle').getAttribute('aria-expanded')==='true')await page.locator('#brief-toggle').click();
 await camera([39.2,37.2]);
 assert.equal(await page.evaluate(async layer=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.getLayoutProperty(layer,'visibility')},layer),'visible');
 await page.locator('#language').click();
 assert.equal(await page.locator('html').getAttribute('lang'),'zh-CN');
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.screenshot({path:resolve(out,'phone-zh.png')});
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({state,errors,missing}));
}finally{await browser.close()}
