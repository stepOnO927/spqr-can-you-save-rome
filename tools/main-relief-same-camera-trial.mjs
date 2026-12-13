// Switch only the terrain raster in one live campaign page, preserving the
// exact SVG camera, labels, save and viewport for each before/after pair.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const candidate=process.env.SPQR_MAIN_RELIEF_CANDIDATE;
assert.ok(candidate,'Set SPQR_MAIN_RELIEF_CANDIDATE to a local WebP');
const output=resolve(root,'outputs',process.env.SPQR_MAIN_RELIEF_OUTPUT||'main-relief-same-camera');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[],views=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&response.url().startsWith('http://spqr.test/'))missing.push(`${response.status()} ${response.url()}`)});
await page.route('http://spqr.test/**',async route=>{
 const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
 if(!file.startsWith(root+sep))return route.abort();
 const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'}[extname(file)]||'application/octet-stream';
 try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
});
async function pair(name){
 const locator=page.locator('#map-svg image[href*="mediterranean-relief-soft-bands.webp"]');
 await locator.waitFor();
 const before=await page.locator('#map-svg').getAttribute('viewBox');
 await locator.evaluate(async image=>{const raster=new Image();raster.src=image.getAttribute('href');await raster.decode()});
 await page.screenshot({path:resolve(output,`${name}-current.png`)});
 const candidateHref='/'+candidate.replaceAll('\\','/').replace(/^\/+/, '');
 await locator.evaluate(async(image,href)=>{const raster=new Image();raster.src=href;await raster.decode();image.setAttribute('href',href)},candidateHref);
 await page.screenshot({path:resolve(output,`${name}-candidate.png`)});
 const after=await page.locator('#map-svg').getAttribute('viewBox');
 assert.equal(after,before,`${name} camera moved`);
 views.push({name,viewBox:before});
}
try{
 await page.goto('http://spqr.test/',{waitUntil:'domcontentloaded'});
 await page.locator('#entry-caesar').click();
 await page.waitForURL('**/map-lab/');
 await page.locator('#return-campaign').click();
 await page.waitForURL('http://spqr.test/');
 await page.locator('#terrain-map').click();
 await pair('west-overview');
 await page.locator('#map-east').click();
 await pair('east-overview');
 await page.locator('#map-east').click();
 for(let i=0;i<5;i++)await page.locator('#zoom-in').click();
 await pair('italy-regional');
 await page.setViewportSize({width:390,height:844});
 await page.locator('#lang').click();
 await pair('phone-zh');
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({views,errors,missing}));
}finally{await browser.close()}
