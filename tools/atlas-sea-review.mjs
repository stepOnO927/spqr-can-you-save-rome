// Capture the live atlas at basin and close scales to review land/sea clarity.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {execFileSync} from 'node:child_process';

const root=resolve(import.meta.dirname,'..'),previousLand=process.env.SPQR_ATLAS_PREVIOUS_LAND==='1',previousStyle=process.env.SPQR_ATLAS_PREVIOUS_STYLE==='1',output=resolve(root,'outputs',previousStyle?'atlas-sea-review-before-style':previousLand?'atlas-sea-review-before':'atlas-sea-review');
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
  try{const body=(previousLand&&/^\/map-lab\/overview-coast\/land-[01]-[0-4]\.png$/.test(pathname)||previousStyle&&['/map-lab/physical-style.js','/map-lab/sea-paper.js'].includes(pathname))
   ?execFileSync('git',['show',`HEAD:${pathname.slice(1)}`],{cwd:root}):await readFile(file);
   await route.fulfill({status:200,contentType:mime,body})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
 await page.locator('#start-free').click();
 await page.locator('.maplibregl-canvas').waitFor();
 await page.locator('#map-mode').selectOption('terrain');
 for(const [name,center,zoom] of previousLand?[['mediterranean',[14.5,39.5],5.4]]:previousStyle?[['italy',[12.6,41.8],7.1],['adriatic',[16.5,42.5],8.25]]:[['whole-basin',[23,39],3.6],['mediterranean',[14.5,39.5],5.4],['italy',[12.6,41.8],7.1],['adriatic',[16.5,42.5],8.25]]){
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
  await page.screenshot({path:resolve(output,`${name}-current.png`)});
  if(name==='mediterranean')await page.screenshot({path:resolve(output,`${name}-current-detail.png`),clip:{x:700,y:330,width:600,height:430}});
  if(name==='mediterranean')for(const [kind,prefix] of [['shade','overview-shade-'],['sea','overview-sea-final-']]){
   await page.evaluate(async prefix=>{const {map}=await import(document.querySelector('script[type="module"]').src);for(const layer of map.getStyle().layers)if(layer.id.startsWith(prefix))map.setLayoutProperty(layer.id,'visibility','none')},prefix);
   await page.waitForTimeout(500);
   await page.screenshot({path:resolve(output,`${name}-without-${kind}.png`)});
   await page.screenshot({path:resolve(output,`${name}-without-${kind}-detail.png`),clip:{x:700,y:330,width:600,height:430}});
   await page.evaluate(async prefix=>{const {map}=await import(document.querySelector('script[type="module"]').src);for(const layer of map.getStyle().layers)if(layer.id.startsWith(prefix))map.setLayoutProperty(layer.id,'visibility','visible')},prefix);
  }
  if(name==='mediterranean'){
   await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.setLayoutProperty('province-outline','visibility','none')});
   await page.waitForTimeout(300);
   await page.screenshot({path:resolve(output,`${name}-without-province-outline-detail.png`),clip:{x:700,y:330,width:600,height:430}});
   await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.setLayoutProperty('province-outline','visibility','visible')});
  }
 }
 if(errors.length||missing.length)throw Error(JSON.stringify({errors,missing}));
 console.log(JSON.stringify({output,errors,missing}));
}finally{await browser.close()}
