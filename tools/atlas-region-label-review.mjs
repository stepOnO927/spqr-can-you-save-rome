// Review the geographic captions in the actual atlas, clear of command panels.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import land from '../mediterranean-land.js';

const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs','atlas-region-label-review');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&response.url().startsWith('http://spqr.test/'))missing.push(`${response.status()} ${response.url()}`)});
const label=id=>page.locator(`[data-physical-label="region-${id}"]`);
const inRing=([x,y],ring)=>{let inside=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){
 const a=ring[i],b=ring[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside;
}return inside};
const onLand=point=>land.features.some(feature=>(feature.geometry.type==='MultiPolygon'?feature.geometry.coordinates:[feature.geometry.coordinates]).some(polygon=>inRing(point,polygon[0])&&!polygon.slice(1).some(hole=>inRing(point,hole))));
const jump=async(center,zoom)=>{
 await page.evaluate(async({center,zoom})=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center,zoom})},{center,zoom});
 await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !map.isMoving()&&map.areTilesLoaded()&&document.querySelector('#map-charting').hidden},null,{timeout:30000});
 let clearFrames=0;
 for(let attempt=0;attempt<8&&clearFrames<2;attempt++){
  await page.waitForTimeout(1500);
  const clear=await page.evaluate(()=>document.querySelector('#map-charting').hidden&&Number(getComputedStyle(document.querySelector('#map')).opacity)>.99);
  clearFrames=clear?clearFrames+1:0;
 }
 assert.equal(clearFrames,2,'the screenshot must show a fully charted map');
};
try{
 await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep)){await route.abort();return}
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
 await page.locator('#start-free').click();
 await page.locator('#status').waitFor({state:'hidden',timeout:120000});
 assert.equal(await page.locator('#map').getAttribute('aria-label'),'Interactive Mediterranean campaign map');
 assert.equal(await label('italy').isVisible(),false,'geographic captions must not crowd command mode');
 await page.locator('#atlas-focus').click();
 await jump([23,39],3.6);
 for(const id of ['iberian-peninsula','caspian-sea']){
  const caption=page.locator('[data-physical-label="'+id+'"]');
  assert.ok(await caption.isVisible(),id);
  assert.match(await caption.getAttribute('class'),/compact-geography/);
  assert.ok(await caption.evaluate(el=>el.getBoundingClientRect().height>20),id);
 }
 for(const [id,name] of [['gaul','GALLIA'],['balkans','BALKANS'],['anatolia','ANATOLIA'],['syria','SYRIA'],['egypt','AEGYPTVS']]){
  assert.equal(await label(id).innerText(),name);
  assert.equal(await label(id).isVisible(),true,`${name} should be readable in the full atlas`);
 }
 assert.deepEqual([[2.1,47.1],[23.5,44.0],[33.4,39.2],[37.8,35.5],[28.8,26.6]].map(onLand),[true,true,true,true,true],'regional names must be anchored on the same GSHHG land mask as the atlas');
 assert.equal(await label('italy').isVisible(),false,'Italy needs a closer scale to stay on its peninsula');
 await page.screenshot({path:resolve(output,'basin-focus-en.png')});
 await page.locator('#atlas-focus').click();
 assert.equal(await label('italy').isVisible(),false);
 assert.equal(await page.locator('#map-mode').inputValue(),'political','focus mode should restore the selected campaign map mode');
 await page.locator('#language').click();
 assert.equal(await page.locator('#map').getAttribute('aria-label'),'地中海战役交互地图');
 await page.locator('#atlas-focus').click();
 await jump([23,39],3.6);
 assert.equal(await label('italy').innerText(),'意大利');
 assert.equal(await label('balkans').innerText(),'巴尔干半岛');
 await page.screenshot({path:resolve(output,'basin-focus-zh.png')});
 await page.setViewportSize({width:390,height:844});
 await jump([12.4,43.2],5.45);
 assert.equal(await label('italy').isVisible(),true);
 assert.equal(onLand([14,41.3]),true);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.screenshot({path:resolve(output,'italy-focus-mobile-zh.png')});
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({output,labels:6,languages:['en','zh'],mobile:true,errors,missing}));
}finally{await browser.close()}
