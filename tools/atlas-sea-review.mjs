// Compare the live atlas sea at regional and close scales before changing it.
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs','atlas-sea-review');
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
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
 await page.locator('#start-free').click();
 await page.locator('.maplibregl-canvas').waitFor();
 await page.locator('#map-mode').selectOption('terrain');
 for(const [name,center,zoom] of [['whole-basin',[23,39],3.6],['mediterranean',[14.5,39.5],5.4],['italy',[12.6,41.8],7.1],['adriatic',[16.5,42.5],8.25]]){
  await page.evaluate(async({center,zoom})=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center,zoom})},{center,zoom});
  await page.waitForTimeout(1800);
  await page.locator('#map-charting').waitFor({state:'visible',timeout:5000}).catch(()=>{});
  await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !map.isMoving()&&map.areTilesLoaded()&&document.querySelector('#map-charting').hidden&&Number(getComputedStyle(document.querySelector('#map')).opacity)>.99},null,{timeout:30000});
  await page.waitForTimeout(1700);
  await page.screenshot({path:resolve(output,`${name}-current.png`)});
  await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);for(const layer of map.getStyle().layers.filter(layer=>layer.id.startsWith('depth-')||layer.id.startsWith('isobath-')))map.setLayoutProperty(layer.id,'visibility','none')});
  await page.waitForTimeout(350);
  await page.screenshot({path:resolve(output,`${name}-clear.png`)});
  await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);for(const layer of map.getStyle().layers.filter(layer=>layer.id.startsWith('depth-')||layer.id.startsWith('isobath-')))map.setLayoutProperty(layer.id,'visibility','visible')});
 }
 if(errors.length||missing.length)throw Error(JSON.stringify({errors,missing}));
 console.log(JSON.stringify({output,errors,missing}));
}finally{await browser.close()}
