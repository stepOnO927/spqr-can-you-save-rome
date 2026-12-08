// Same-camera visual regression for early native Italian terrain and its source edges.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs','atlas-early-terrain-review');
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
 async function camera(name,center,zoom,expected){
  await page.evaluate(async({center,zoom})=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center,zoom})},{center,zoom});
  await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !map.isMoving()&&map.areTilesLoaded()&&document.querySelector('#map-charting').hidden&&Number(getComputedStyle(document.querySelector('#map')).opacity)>.99},null,{timeout:60000});
  for(let attempt=0;attempt<4;attempt++){
   await page.waitForTimeout(1500);
   if(!await page.locator('#map-charting').isVisible())break;
   await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !map.isMoving()&&map.areTilesLoaded()&&document.querySelector('#map-charting').hidden},null,{timeout:60000});
  }
  const state=await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return {visible:map.getLayoutProperty('land-elevation-italy-early','visibility'),loaded:map.isSourceLoaded('elevation-italy-early')}});
  assert.equal(state.visible,expected,`${name}: early terrain visibility`);
  if(expected==='visible')assert.equal(state.loaded,true,`${name}: native terrain source`);
  await page.screenshot({path:resolve(output,`${name}.png`)});
  console.log(JSON.stringify({name,...state}));
 }
 await camera('rome-improved',[12.6,41.8],7.1,'visible');
 await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.setLayoutProperty('land-elevation-italy-early','visibility','none')});
 await page.waitForTimeout(600);
 await page.screenshot({path:resolve(output,'rome-original.png')});
 await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.setLayoutProperty('land-elevation-italy-early','visibility','visible')});
 await camera('west-edge',[5.3,43],7.1,'none');
 await camera('east-edge',[21.8,40.5],7.1,'none');
 await camera('rome-return',[12.6,41.8],7.1,'visible');
 await camera('ariminum',[12.6,44.1],8.8,'none');
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({output,errors,missing}));
}finally{await browser.close()}
