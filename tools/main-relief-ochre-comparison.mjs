// Fixed-camera comparison of the current and previous campaign DEM rasters.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs','main-relief-ochre-comparison');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&response.url().startsWith('http://spqr.test/'))errors.push(`${response.status()} ${response.url()}`)});
await page.route('http://spqr.test/**',async route=>{
 const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
 if(!file.startsWith(root+sep))return route.abort();
 const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
 try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
});
try{
 await page.goto('http://spqr.test/',{waitUntil:'domcontentloaded'});
 await page.locator('#entry-continue').click();
 await page.locator('#map-svg .grand-area').first().waitFor();
 await page.locator('#close-panel').click().catch(()=>{});
 const modes=['political','terrain'];
 for(const scale of ['overview','closer']){
  if(scale==='closer'){await page.locator('#zoom-in').click();await page.locator('#zoom-in').click()}
  for(const mode of modes){
   await page.locator(mode==='political'?'#political':'#terrain-map').click();
   await page.waitForTimeout(650);
   await page.screenshot({path:resolve(output,`${scale}-${mode}-current.png`)});
   await page.locator('#map-svg image[href*="mediterranean-relief-"]').evaluate(image=>image.setAttribute('href','./assets/mediterranean-relief-soft-bands.webp'));
   await page.waitForTimeout(850);
   await page.screenshot({path:resolve(output,`${scale}-${mode}-previous.png`)});
   assert.equal(await page.locator('#map-svg .grand-area').count(),121);
  }
 }
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({output,errors}));
}finally{await browser.close()}
