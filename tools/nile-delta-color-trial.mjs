// Same-camera, reversible color comparison for the schematic Nile lowland.
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs','nile-delta-color-trial');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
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
 await page.locator('#map-mode').selectOption('terrain');
 for(const [zoom,center] of [[7,[30,31]],[7.5,[30,31]],[9,[30.8,31.1]]]){
  await page.evaluate(async({center,zoom})=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center,zoom})},{center,zoom});
  await page.waitForFunction(async zoom=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !map.isMoving()&&map.areTilesLoaded()&&map.isSourceLoaded('land')&&map.isSourceLoaded('ocean')&&map.isSourceLoaded(zoom===7.5?'elevation-egypt-early':'elevation-egypt-higher')&&document.querySelector('#map-charting').hidden&&Number(getComputedStyle(document.querySelector('#map')).opacity)>.99},zoom,{timeout:60000});
  await page.waitForTimeout(3000);
  await page.waitForFunction(()=>document.querySelector('#map-charting').hidden&&Number(getComputedStyle(document.querySelector('#map')).opacity)>.99,null,{timeout:60000});
  await page.evaluate(async()=>{
   const {map}=await import(document.querySelector('script[type="module"]').src);
   map.setPaintProperty('nile-delta-alluvium','fill-opacity',['interpolate',['linear'],['zoom'],4,.16,7,.26,8.2,.25,8.7,.08,9,0]);
   map.setLayerZoomRange('nile-delta-close-wash',8.2,24);
   map.setPaintProperty('nile-delta-close-wash','raster-opacity',['interpolate',['linear'],['zoom'],8.2,0,8.7,.24,9,.35]);
  });
  await page.waitForTimeout(1000);
  await page.screenshot({path:resolve(output,`baseline-${zoom}.png`)});
  await page.evaluate(async()=>{
   const {map}=await import(document.querySelector('script[type="module"]').src);
   map.setPaintProperty('nile-delta-alluvium','fill-opacity',['interpolate',['linear'],['zoom'],4,.16,6,.2,7,.07,7.5,0]);
   map.setLayerZoomRange('nile-delta-close-wash',7,24);
   map.setPaintProperty('nile-delta-close-wash','raster-opacity',['interpolate',['linear'],['zoom'],7,.22,7.5,.58,8.7,.44,9,.38]);
  });
  await page.waitForTimeout(1600);
  await page.waitForFunction(()=>document.querySelector('#map-charting').hidden&&Number(getComputedStyle(document.querySelector('#map')).opacity)>.99,null,{timeout:60000});
  await page.screenshot({path:resolve(output,`candidate-${zoom}.png`)});
 }
 await page.setViewportSize({width:390,height:844});
 await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center:[30,31],zoom:7.5})});
 await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !map.isMoving()&&map.areTilesLoaded()&&document.querySelector('#map-charting').hidden&&Number(getComputedStyle(document.querySelector('#map')).opacity)>.99},null,{timeout:60000});
 await page.waitForTimeout(3000);
 if(await page.locator('#brief-toggle').getAttribute('aria-expanded')==='true')await page.locator('#brief-toggle').click();
 await page.screenshot({path:resolve(output,'candidate-mobile-en.png')});
 await page.locator('#language').click();
 if(await page.locator('html').getAttribute('lang')!=='zh-CN')throw Error('Chinese atlas language failed');
 if(!await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))throw Error('Mobile atlas horizontal overflow');
 await page.screenshot({path:resolve(output,'candidate-mobile-zh.png')});
 if(errors.length)throw Error(errors.join('\n'));
 console.log('Wrote same-camera Nile Delta color trial captures.');
}finally{await browser.close()}
