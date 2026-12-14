// Measure the opening atlas on an uncached local page route. No game rules change.
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..'),runs=Number(process.env.SPQR_COLD_RUNS||3),withoutWash=process.env.SPQR_COLD_NO_POLITICAL_WASH==='1';
if(!Number.isInteger(runs)||runs<1||runs>10)throw Error('SPQR_COLD_RUNS must be 1–10');
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const results=[];
try{
 for(let i=0;i<runs;i++){
  const context=await browser.newContext({viewport:{width:1440,height:900}}),page=await context.newPage(),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('http://spqr.test/**',async route=>{
   const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
   if(!file.startsWith(root+sep))return route.abort();
   if(withoutWash&&pathname==='/map-lab/political-wash.js')return route.fulfill({status:200,contentType:'text/javascript',body:'export async function addPoliticalWash(){}; export function updatePoliticalWash(){return false}'});
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
  const start=performance.now();
  await page.goto('http://spqr.test/map-lab/',{waitUntil:'commit'});
  await page.locator('#map-initializing').waitFor({state:'detached',timeout:120000});
  const chartedMs=Math.round(performance.now()-start);
  await page.locator('.grand-site').first().waitFor({state:'attached'});
  const markersMs=Math.round(performance.now()-start);
  let washReadyMs=null;
  if(!withoutWash){
   await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !!map.getLayer('grand-political-land-wash')&&map.areTilesLoaded()},null,{timeout:120000});
   washReadyMs=Math.round(performance.now()-start);
  }
  const resources=await page.evaluate(()=>performance.getEntriesByType('resource').filter(x=>/\.js(?:\?|$)/.test(x.name)).map(x=>({path:new URL(x.name).pathname,ms:Math.round(x.duration),decodedKiB:Math.round(x.decodedBodySize/1024)})).sort((a,b)=>b.decodedKiB-a.decodedKiB).slice(0,12));
  results.push({run:i+1,chartedMs,markersMs,washReadyMs,errors,largestScripts:resources});
  await context.close();
 }
 console.log(JSON.stringify({withoutWash,runs:results},null,2));
}finally{await browser.close()}
