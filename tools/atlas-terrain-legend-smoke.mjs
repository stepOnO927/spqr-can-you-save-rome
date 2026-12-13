import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const output=resolve(root,'outputs','atlas-terrain-legend');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errors=[];
try{
 for(const width of [1440,390]){
  const page=await browser.newPage({viewport:{width,height:900}});
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host==='spqr.test')errors.push(`${response.status()} ${response.url()}`)});
  await page.route('http://spqr.test/**',async route=>{
   const path=new URL(route.request().url()).pathname;
   const file=resolve(root,'.'+(path.endsWith('/')?path+'index.html':path));
   if(!file.startsWith(root+sep))return route.abort();
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
  await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
  await page.locator('#start-free').click();
  if(!await page.locator('#map-mode').isVisible())await page.locator('#brief-toggle').click();
  await page.locator('#map-mode').selectOption('terrain');
  for(const lang of ['en','zh']){
   if(lang==='zh')await page.locator('#language').click();
   await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center:[12.6,41.8],zoom:7.1})});
   await page.waitForTimeout(2200);
   await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !map.isMoving()&&map.areTilesLoaded()&&document.querySelector('#map-charting')?.hidden},null,{timeout:60000});
   await page.waitForTimeout(1200);
   const detail=await page.evaluate(()=>{const legend=document.querySelector('.brief .legend'),first=legend.querySelector('span'),swatch=first.querySelector('.swatch'),panel=document.querySelector('.brief');return {text:first.textContent,background:getComputedStyle(swatch).backgroundImage,swatchWidth:swatch.getBoundingClientRect().width,fontSize:getComputedStyle(legend).fontSize,panelScroll:panel.scrollWidth>panel.clientWidth,visible:!panel.classList.contains('collapsed')}});
   assert.match(detail.text,lang==='zh'?/浅色低地 → 深色山地/:/pale lowland → dark mountain/);
   assert.match(detail.background,/linear-gradient/);
   assert.ok(detail.swatchWidth>=32);
   assert.equal(detail.fontSize,'11px');
   assert.equal(detail.panelScroll,false);
   assert.equal(detail.visible,true);
   await page.locator('.brief .legend').scrollIntoViewIfNeeded();
   assert.ok(await page.locator('.brief .legend').isVisible());
   await page.screenshot({path:resolve(output,`${width}-${lang}.png`)});
  }
  await page.close();
 }
 assert.deepEqual(errors,[]);
 console.log('Terrain legend: 1440/390px, English/Chinese, gradient, legibility and no page or asset errors passed.');
}finally{await browser.close()}
