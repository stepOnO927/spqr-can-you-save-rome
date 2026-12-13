// Visual-only same-camera comparison of the legacy ramp, sharper elevation
// bands, and the existing optional Italy contours. No shipped style is edited.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs','atlas-contour-trial');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&response.url().startsWith('http://spqr.test/'))missing.push(response.url())});
const smooth=['interpolate',['linear'],['elevation'],-100,'#eee4cc',0,'#eee4cc',200,'#e7dfc8',500,'#ded5b9',900,'#ccc8ad',1400,'#aaa994',2000,'#8e927d',3000,'#c9c1aa'];
const bands=['interpolate',['linear'],['elevation'],-100,'#eee4cc',0,'#eee4cc',200,'#eee4cc',260,'#e6ddc0',500,'#e6ddc0',560,'#c9c8aa',900,'#c9c8aa',960,'#a6aa94',1400,'#a6aa94',1460,'#8c917d',2000,'#8c917d',2060,'#c9c1aa',3000,'#c9c1aa'];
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
 const moduleUrl=await page.locator('script[type="module"]').getAttribute('src');
 const settle=async()=>{for(let attempt=0;attempt<5;attempt++){await page.waitForFunction(async moduleUrl=>{const {map}=await import(moduleUrl);return !map.isMoving()&&map.areTilesLoaded()&&document.querySelector('#map-charting').hidden&&Number(getComputedStyle(document.querySelector('#map')).opacity)>.99},moduleUrl,{timeout:60000});await page.waitForTimeout(1800);if(!await page.locator('#map-charting').isVisible())return}assert.equal(await page.locator('#map-charting').isVisible(),false)};
 for(const [name,center,zoom] of [['ariminum',[12.6,44.1],8.8],['apennines',[12.5,42.8],8.5],['italy',[12.6,41.8],7.1],['alps',[9.6,46.3],7.1]]){
  await page.evaluate(async({moduleUrl,center,zoom})=>{const {map}=await import(moduleUrl);map.jumpTo({center,zoom});for(const layer of map.getStyle().layers.filter(layer=>layer.type==='color-relief'))map.setPaintProperty(layer.id,'color-relief-color',layer.id.includes('egypt')?map.getPaintProperty(layer.id,'color-relief-color'):['interpolate',['linear'],['elevation'],-100,'#eee1c2',0,'#eadbb8',100,'#e0d1a9',200,'#c9c39a',350,'#aeb58c',600,'#91a17b',900,'#7d906f',1300,'#827d68',1800,'#9f967e',2600,'#c1b49a']);for(const id of ['italy-contours-minor','italy-contours-major'])map.setLayoutProperty(id,'visibility','none')},{moduleUrl,center,zoom});
  await settle();await page.screenshot({path:resolve(output,`${name}-baseline.png`)});
  for(const [variant,palette,contours] of [['smooth',smooth,false],['smooth-contours',smooth,true],['bands',bands,false],['bands-contours',bands,true]]){
   await page.evaluate(async({moduleUrl,palette,contours})=>{const {map}=await import(moduleUrl);for(const layer of map.getStyle().layers.filter(layer=>layer.type==='color-relief'&&!layer.id.includes('egypt')))map.setPaintProperty(layer.id,'color-relief-color',palette);for(const id of ['italy-contours-minor','italy-contours-major'])map.setLayoutProperty(id,'visibility',contours?'visible':'none')},{moduleUrl,palette,contours});
   await settle();await page.screenshot({path:resolve(output,`${name}-${variant}.png`)});
  }
 }
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({output,errors,missing}));
}finally{await browser.close()}
