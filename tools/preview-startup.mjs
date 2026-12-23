// Run after npm run build:preview, or set SPQR_PREVIEW_URL for a deployed build.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'../dist');
const base=process.env.SPQR_PREVIEW_URL||'http://spqr.test';
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||
 (process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':undefined),
 args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage(),errors=[],scripts=[];
 if(!process.env.SPQR_PREVIEW_URL)await page.route('http://spqr.test/**',async route=>{
  const path=new URL(route.request().url()).pathname;
  const file=resolve(root,'.'+(path.endsWith('/')?path+'index.html':path));
  if(!file.startsWith(root+sep))return route.abort();
  const types={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2'};
  try{await route.fulfill({contentType:types[extname(file)]||'application/octet-stream',body:await readFile(file)})}
  catch{await route.fulfill({status:404,body:'Not found'})}
 });
 page.on('request',r=>{
  const u=new URL(r.url());
  if(u.origin===new URL(base).origin&&u.pathname.endsWith('.js'))scripts.push(u.pathname);
 });
 page.on('pageerror',error=>errors.push(error.message));
 page.on('response',r=>{if(r.status()>=400&&new URL(r.url()).origin===new URL(base).origin)errors.push(r.status()+' '+r.url())});
 const start=Date.now();
 await page.goto(new URL('/map-lab/',base).href,{waitUntil:'domcontentloaded',timeout:95000});
 const dcl=Date.now()-start;
 await page.locator('#start-free').click();
 await page.locator('.grand-site').first().waitFor({state:'attached',timeout:90000});
 const markers=Date.now()-start;
 await page.waitForFunction(async()=>{
  const {map}=await import(document.querySelector('script[type="module"]').src);
  return !!map.getLayer('grand-political-land-wash')&&map.areTilesLoaded();
 },null,{timeout:120000,polling:500});
 console.log(JSON.stringify({base,dcl,markers,tiles:Date.now()-start,scripts,errors}));
 assert.deepEqual(errors,[]);
 assert.ok(scripts.some(path=>path.includes('/spqr-lab-')));
 assert.equal(new Set(scripts).size,scripts.length,'duplicate script request');
 assert.ok(scripts.length<=9,'expected MapLibre, atlas, two shared modules, four datasets and at most one lazy chunk');
}finally{await browser.close()}
