// Verify that the playable campaign map occupies the available viewport
// without stretching geography or placing the order bar off-screen.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';

const root=resolve(import.meta.dirname,'..');
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const results=[];
try{
 for(const [width,resizedWidth] of [[1440,1024],[390,320]]){
  const context=await browser.newContext({viewport:{width,height:900}});
  await context.route('http://spqr.test/**',async route=>{
   const pathname=new URL(route.request().url()).pathname;
   const file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
   if(!file.startsWith(root+sep))return route.abort();
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
  await context.route('https://**/*',route=>route.fulfill({status:200,contentType:'text/html',body:'<title>Historical source</title>'}));
  const page=await context.newPage(),errors=[],missing=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.url().startsWith('http://spqr.test/')&&response.status()>=400)missing.push(response.url())});
  await page.goto('http://spqr.test/',{waitUntil:'domcontentloaded'});
  await page.locator('#entry-continue').click();
  await page.locator('.grand-map').waitFor();
  for(const targetWidth of [width,resizedWidth]){
   if(targetWidth!==width){await page.setViewportSize({width:targetWidth,height:900});await page.waitForTimeout(250)}
   for(const lang of ['en','zh']){
    if(lang==='zh')await page.locator('#lang').click();
    for(const mode of ['political','terrain-map']){
     await page.locator('#'+mode).click();
     await page.locator('#zoom-in').click();
     await page.locator('#zoom-out').click();
     const layout=await page.evaluate(()=>{
      const bounds=selector=>document.querySelector(selector).getBoundingClientRect();
      const map=bounds('.map-wrap'),main=bounds('main'),bar=bounds('.map-toolbar'),top=bounds('.top');
      const view=document.querySelector('#map-svg').viewBox.baseVal;
      return {map:{x:map.x,y:map.y,width:map.width,height:map.height},main:{x:main.x,y:main.y,width:main.width,height:main.height},bar:{bottom:bar.bottom},top:{bottom:top.bottom},view:{width:view.width,height:view.height},overflow:document.documentElement.scrollWidth-window.innerWidth};
     });
     assert.ok(Math.abs(layout.map.height-layout.main.height)<1,`${targetWidth}/${lang}/${mode}: empty map band`);
     assert.ok(Math.abs(layout.map.width/layout.map.height-layout.view.width/layout.view.height)<.01,`${targetWidth}/${lang}/${mode}: map aspect mismatch`);
     assert.ok(Math.abs(layout.top.bottom-layout.map.y)<1,`${targetWidth}/${lang}/${mode}: map begins below header`);
     assert.ok(layout.bar.bottom<=901,`${targetWidth}/${lang}/${mode}: order bar off screen`);
     assert.ok(layout.overflow<=1,`${targetWidth}/${lang}/${mode}: horizontal page overflow`);
     results.push({width:targetWidth,lang,mode,mapHeight:Math.round(layout.map.height),viewWidth:Math.round(layout.view.width)});
    }
   }
   await page.locator('#lang').click();
   const before=await page.locator('#map-svg').getAttribute('viewBox');
   await page.locator('#map-east').click();
   assert.notEqual(await page.locator('#map-svg').getAttribute('viewBox'),before,`${targetWidth}: east-west map control did not pan`);
  }
  if(width===1440){
   const old=await page.locator('#map-svg').evaluate(el=>el.viewBox.baseVal.x+el.viewBox.baseVal.width/2);
   await page.setViewportSize({width:390,height:900});
   await page.waitForTimeout(250);
   const next=await page.locator('#map-svg').evaluate(el=>({center:el.viewBox.baseVal.x+el.viewBox.baseVal.width/2,aspect:el.viewBox.baseVal.width/el.viewBox.baseVal.height}));
   const map=await page.locator('.map-wrap').boundingBox();
   assert.ok(Math.abs(next.center-old)<1,'crossing desktop/phone breakpoint reset the strategic camera');
   assert.ok(Math.abs(next.aspect-map.width/map.height)<.01,'cross-breakpoint map aspect mismatch');
  }
  assert.deepEqual(errors,[],`${width}: page exceptions`);
  assert.deepEqual(missing,[],`${width}: missing assets`);
  await context.close();
 }
 console.log(JSON.stringify(results));
}finally{await browser.close()}
