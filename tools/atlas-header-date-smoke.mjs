// Verify the atlas's two visible dates follow the saved campaign across language and era changes.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {newGrandGame} from '../engine.js';

const root=resolve(import.meta.dirname,'..');
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errors=[];
try{
 for(const {year,month,english,chinese,roman} of [
  {year:-49,month:1,english:'1/49 BCE',chinese:'公元前49年1月',roman:'XLIX'},
  {year:-48,month:7,english:'7/48 BCE',chinese:'公元前48年7月',roman:'XLVIII'},
  {year:1,month:3,english:'3/1 CE',chinese:'公元1年3月',roman:'1'}
 ]){
  const save=newGrandGame('senate');save.year=year;save.month=month;
  const context=await browser.newContext({viewport:{width:1440,height:900}});
  await context.addInitScript(serialized=>{localStorage.setItem('spqr-current-campaign-v1',serialized);localStorage.setItem('spqr-onboarded','1');localStorage.setItem('spqr-lang','en')},JSON.stringify(save));
  await context.route('http://spqr.test/**',async route=>{
   const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
   if(!file.startsWith(root+sep))return route.abort();
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
  const page=await context.newPage();
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host==='spqr.test')errors.push(`${response.status()} ${response.url()}`)});
  await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
  await page.locator('#map-initializing').waitFor({state:'detached',timeout:120000});
  assert.equal(await page.locator('.brief .kicker span').innerText(),english);
  assert.equal(await page.locator('.identity strong').innerText(),`ITALIA · ${roman} ${year<0?'BCE':'CE'}`);
  await page.locator('#language').click();
  assert.equal(await page.locator('.brief .kicker span').innerText(),chinese);
  assert.equal(await page.locator('.identity strong').innerText(),`ITALIA · ${year<0?'公元前':'公元'}${Math.abs(year)}年`);
  await context.close();
 }
 assert.deepEqual(errors,[]);
 console.log('Atlas header dates follow saved BCE/CE campaigns in English and Chinese, without page or asset errors');
}finally{await browser.close()}
