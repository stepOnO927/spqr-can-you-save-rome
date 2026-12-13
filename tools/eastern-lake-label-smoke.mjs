import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..'),out=resolve(root,'outputs','eastern-lake-labels');
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&response.url().startsWith('http://spqr.test/'))missing.push(response.url())});
await page.route('http://spqr.test/**',async route=>{
 const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
 if(!file.startsWith(root+sep))return route.abort();
 const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
 try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
});
const sites=[['lake-van','Lake Van','凡湖',[42.9,38.65]],['lake-urmia','Lake Urmia','乌尔米耶湖',[45.47,37.75]]];
try{
 await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
 await page.evaluate(()=>localStorage.setItem('spqr-relief-v2','off'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('#start-free').click();
 await page.locator('#map-mode').selectOption('terrain');
 for(const width of [1440,390]){
  await page.setViewportSize({width,height:width===390?844:900});
  if(width===390&&await page.locator('#brief-toggle').getAttribute('aria-expanded')==='true')await page.locator('#brief-toggle').click();
  for(const [id,en,zh,point] of sites){
   await page.evaluate(async point=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center:point,zoom:8.45})},point);
   await page.waitForTimeout(1000);
   await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !map.isMoving()&&map.areTilesLoaded()&&['land','ocean','lakes'].every(id=>map.isSourceLoaded(id))&&document.querySelector('#map-charting').hidden&&Number(getComputedStyle(document.querySelector('#map')).opacity)>.99},null,{timeout:60000});
   await page.waitForTimeout(600);
   for(const [language,expected] of [['en',en],['zh',zh]]){
    if((await page.locator('html').getAttribute('lang'))===(language==='zh'?'en':'zh-CN'))await page.locator('#language').click();
    await page.waitForTimeout(700);
    await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !map.isMoving()&&map.areTilesLoaded()&&['land','ocean','lakes'].every(id=>map.isSourceLoaded(id))&&document.querySelector('#map-charting').hidden&&Number(getComputedStyle(document.querySelector('#map')).opacity)>.99},null,{timeout:60000});
    await page.waitForTimeout(1600);
    await page.waitForFunction(()=>document.querySelector('#map-charting').hidden&&Number(getComputedStyle(document.querySelector('#map')).opacity)>.99,null,{timeout:30000});
    const state=await page.evaluate(async({id,point})=>{
     const {map}=await import(document.querySelector('script[type="module"]').src),el=document.querySelector(`[data-physical-label="${id}"]`),box=el.getBoundingClientRect();
     const lake=map.queryRenderedFeatures(map.project(point),{layers:['natural-lakes']}).map(feature=>feature.properties.name);
     const peers=[...document.querySelectorAll('.grand-site,.city-marker,.physical-label')].filter(other=>other!==el&&!other.hidden&&getComputedStyle(other).visibility==='visible');
     return {text:el.textContent,visible:!el.hidden&&getComputedStyle(el).visibility==='visible',lake,box:box.toJSON(),overlap:peers.some(other=>{const b=other.getBoundingClientRect();return box.left<b.right&&b.left<box.right&&box.top<b.bottom&&b.top<box.bottom})};
    },{id,point});
    assert.equal(state.text,expected);
    await page.screenshot({path:resolve(out,`${id}-${width}-${language}.png`)});
    assert.equal(state.visible,true,`${width} ${language} ${id}: label hidden`);
    assert.ok(state.lake.includes(en),`${width} ${language} ${id}: anchor misses lake polygon`);
    assert.equal(state.overlap,false,`${width} ${language} ${id}: label overlaps another map marker`);
    assert.ok(state.box.left>=0&&state.box.right<=width,`${width} ${language} ${id}: label leaves viewport`);
   }
  }
 }
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({cameras:8,errors,missing}));
}finally{await browser.close()}
