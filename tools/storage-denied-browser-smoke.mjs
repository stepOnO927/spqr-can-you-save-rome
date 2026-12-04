// A campaign must still open when a privacy setting denies browser storage.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 for(const blocked of ['both','getters','local']){
  const page=await browser.newPage({viewport:{width:blocked==='local'?390:1440,height:900}}),errors=[],missing=[];
  page.setDefaultTimeout(30000);
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host==='spqr.test')missing.push(`${response.status()} ${response.url()}`)});
  await page.addInitScript(kind=>{
   if(kind==='getters'){
    for(const name of ['localStorage','sessionStorage'])Object.defineProperty(window,name,{configurable:true,get(){throw new DOMException('Storage getter denied','SecurityError')}});
    return;
   }
   const denied=instance=>kind==='both'||instance===window.localStorage;
   for(const method of ['getItem','setItem','removeItem']){
    const original=Storage.prototype[method];
    Storage.prototype[method]=function(...args){if(denied(this))throw new DOMException('Storage denied','SecurityError');return original.apply(this,args)};
   }
  },blocked);
  await page.route('http://spqr.test/**',async route=>{
   const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
   if(!file.startsWith(root+sep))return route.abort();
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
  if(blocked!=='local'){
   await page.goto('http://spqr.test/',{waitUntil:'domcontentloaded'});
   await page.locator('#entry-senate').waitFor();
   await page.locator('#entry-lang').click();
   assert.match(await page.locator('#entry-senate').innerText(),/元老院/);
   await page.locator('#entry-senate').click();
   await page.locator('#new').click();
   page.once('dialog',dialog=>dialog.accept('1'));
   await page.locator('.setup-saves [data-slot="save"]').click();
   assert.match(await page.locator('.toast').innerText(),/无法|存储|保存失败/);
   assert.match(await page.locator('.map-toolbar .eyebrow').innerText(),/元老院/);
   await page.locator('#end-campaign').click();
   assert.match(await page.locator('.toast').innerText(),/浏览器未能保存罗马遗产/);
   if(blocked==='both'){
    await page.goto('http://spqr.test/legacy/',{waitUntil:'domcontentloaded'});
    await page.locator('#nav-lang').click();
    assert.match(await page.locator('#nav-city').innerText(),/城市/);
    await page.locator('#new-campaign').click();
    assert.match(await page.locator('.notice').innerText(),/浏览器存储不可用/);
   }
  }else{
   await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
   await page.locator('.grand-site').first().waitFor({state:'attached'});
   await page.locator('#status').waitFor({state:'hidden',timeout:120000});
   await page.locator('#start-free').click();
   await page.locator('#language').click();
   await page.locator('#mobile-menu').click();
   await page.locator('#save').click();
   assert.match(await page.locator('#status').innerText(),/无法|存储|保存失败/);
   await page.locator('#advance').click();
   if(await page.locator('#mobile-menu').getAttribute('aria-expanded')==='false')await page.locator('#mobile-menu').click();
   await page.locator('#end-campaign').click();
   assert.match(await page.locator('#status').innerText(),/浏览器未能保存罗马遗产/);
   assert.deepEqual(errors,[]);
  }
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  await page.close();
 }
 console.log('Storage-denied browser smoke passed: method/getter denial, Chinese classic campaign, phone atlas and Legacy city remain usable with honest save feedback.');
}finally{await browser.close()}
