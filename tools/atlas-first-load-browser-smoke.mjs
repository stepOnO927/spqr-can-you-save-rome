// Reproduce a slow hosted module load and verify a readable bilingual map placeholder.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs','atlas-first-load');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host==='spqr.test')errors.push(`${response.status()} ${response.url()}`)});
try{
 await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  if(pathname==='/map-lab/lab.js')await new Promise(resolve=>setTimeout(resolve,2500));
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto('http://spqr.test/map-lab/',{waitUntil:'commit'});
 await page.locator('#map-initializing').waitFor({state:'visible'});
 assert.match(await page.locator('#map-initializing').innerText(),/正在绘制地中海地图.*Charting the Mediterranean/s);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth),false);
 await page.screenshot({path:resolve(output,'loading-zh-en-390.png')});
 await page.locator('#map-initializing').waitFor({state:'detached',timeout:120000});
 await page.locator('.maplibregl-canvas').waitFor({state:'visible'});
 await page.locator('.grand-site').first().waitFor({state:'attached'});
 assert.equal(await page.locator('#map-initializing').count(),0);
 await page.setViewportSize({width:1440,height:900});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth),false);
 await page.screenshot({path:resolve(output,'ready-1440.png')});
 assert.deepEqual(errors,[]);
 console.log('Atlas first-load placeholder passed: bilingual visible wait, ready-map removal, responsive layout, no page or asset errors');
}finally{await browser.close()}
