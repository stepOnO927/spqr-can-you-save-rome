import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';

const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}});
const errors=[],missing=[],tileRequests=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('console',message=>{if(message.type()==='error'&&!message.text().includes('net::ERR_FAILED'))errors.push(message.text())});
await page.route('**/*',async route=>{
 const url=new URL(route.request().url());
 if(url.protocol==='blob:'){await route.continue();return}
 if(url.hostname!=='spqr.test'){await route.abort();return}
 const pathname=url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname;
 const file=resolve(root,'.'+pathname);
 if(!file.startsWith(root+sep)){await route.abort();return}
 if(/\/((terrain|landcover|sea-depth)\/)/.test(pathname))tileRequests.push(pathname);
 const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'}[extname(file)]||'application/octet-stream';
 try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}
 catch{missing.push(pathname);await route.fulfill({status:404,body:'Not found'})}
});
try{
 await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.querySelector('#status')?.style.display==='none',null,{timeout:60000});
 await page.locator('#start-free').click();
 for(const [name,lon,lat,zoom] of [['seam',60,27,6.6],['east',64,33,7.2],['gulf',58.5,25.2,7.6]]){
  tileRequests.length=0;
  const center=await page.evaluate(async({lon,lat,zoom})=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center:[lon,lat],zoom});return map.getCenter().toArray()},{lon,lat,zoom});
  assert.ok(Math.abs(center[0]-lon)<.1&&Math.abs(center[1]-lat)<.1,`${name} camera was constrained`);
  await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.loaded()&&map.areTilesLoaded()&&!map.isMoving()},null,{timeout:60000});
  await page.waitForTimeout(3000);
  await page.waitForFunction(()=>document.querySelector('#map-charting')?.hidden&&getComputedStyle(document.querySelector('#map')).opacity>.99,null,{timeout:15000});
  await page.waitForTimeout(700);
  const screenshot=process.env.SPQR_EAST_SCREENSHOT_PREFIX;
  if(screenshot)await page.screenshot({path:`${screenshot}-${name}.png`});
  assert.deepEqual(missing,[],`${name} has missing local assets`);
  assert.deepEqual(errors,[],`${name} has browser errors`);
  console.log(JSON.stringify({view:name,center,tiles:tileRequests.length,terrain:tileRequests.filter(path=>path.includes('/terrain/')).length,landcover:tileRequests.filter(path=>path.includes('/landcover/')).length}));
 }
}finally{await browser.close()}
