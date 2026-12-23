import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,process.argv.includes('--built')?'../dist':'..'),output=resolve(import.meta.dirname,'../outputs/entry-art');
await mkdir(output,{recursive:true});
const base=process.env.SPQR_PREVIEW_URL||'http://spqr.test';
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const page=await browser.newPage({viewport:{width:1440,height:900}});
const errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host===new URL(base).host)missing.push(`${response.status()} ${response.url()}`)});
try{
 if(base==='http://spqr.test')await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep)){await route.abort();return}
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 const scripts=[],started=Date.now();
 page.on('request',r=>{if(new URL(r.url()).pathname.endsWith('.js'))scripts.push(r.url())});
 await page.goto(new URL('/',base).href,{waitUntil:'domcontentloaded',timeout:90000});
 await page.locator('.entry-screen').waitFor({state:'visible'});
 const entryMs=Date.now()-started,entryScripts=scripts.length;
 assert.ok(!scripts.some(url=>/\/(?:map|mediterranean-land|grand-territory-polygons)\.js/.test(url)));
 if(scripts.some(url=>url.includes('spqr-app-')))assert.ok(entryScripts<=6);
 const background=await page.locator('.entry-art').evaluate(el=>getComputedStyle(el).backgroundImage);
 assert.match(background,/rome-opening-v3\.png/);
 await page.evaluate(async()=>{
  const art=new Image();art.src=new URL('./assets/rome-opening-v3.png',location.href).href;
  await art.decode();
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 });
 await page.screenshot({path:resolve(output,'desktop-en.png')});
 await page.locator('#entry-lang').click();
 assert.equal(await page.locator('html').getAttribute('lang'),'zh-CN');
 await page.setViewportSize({width:390,height:844});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 assert.ok(await page.locator('#entry-import').isVisible());
 await page.screenshot({path:resolve(output,'mobile-zh.png'),fullPage:true});
 await page.locator('#entry-lang').click();
 assert.equal(await page.locator('html').getAttribute('lang'),'en');
 assert.ok(await page.locator('#entry-senate').isVisible());
 await page.locator('#entry-continue').click();
 await page.locator('#map-svg').waitFor({state:'visible',timeout:90000});
 assert.ok(scripts.length>entryScripts,'classic geometry should load after the choice');
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({background,entryMs,entryScripts,classicScripts:scripts.length-entryScripts,errors,missing}));
}finally{await browser.close()}
