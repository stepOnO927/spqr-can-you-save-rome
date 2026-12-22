import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {adriaticConvoy,intercept} from './adriatic-convoy.mjs';

const root=resolve(import.meta.dirname,'..');
const base=process.env.SPQR_PREVIEW_URL||'http://spqr.test';
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
try{
 for(const {width,lang} of [{width:1440,lang:'en'},{width:390,lang:'zh'}]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[],missing=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host===new URL(base).host)missing.push(`${response.status()} ${response.url()}`)});
  if(base==='http://spqr.test')await page.route('http://spqr.test/**',async route=>{
   const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
   if(!file.startsWith(root+sep))return route.abort();
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
  await page.addInitScript(language=>localStorage.setItem('spqr-lang',language),lang);
  const {s,convoy,escort}=adriaticConvoy();
  intercept(s);
  await page.goto(new URL('/map-lab/',base).href,{waitUntil:'domcontentloaded'});
  await page.locator('#start-overlay').waitFor({state:'visible'});
  await page.locator('#upload-save-file').setInputFiles({name:'convoy.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(s))});
  await page.locator('#start-overlay').waitFor({state:'hidden'});
  const click=sel=>page.locator(sel).evaluate(el=>el.click());
  await click('#naval');await click('[data-naval-tab="fleets"]');
  await page.locator('[data-order-kind="'+escort+'"]').selectOption('screen');
  const target=page.locator('[data-order-target="'+escort+'"]');
  assert.equal(await target.inputValue(),convoy);
  assert.match(await page.locator('[data-sea-risk="'+escort+'"]').innerText(),lang==='zh'?/同海区/:/same zone/);
  await click('[data-order="'+escort+'"]');
  assert.match(await page.locator('[data-screen="'+escort+'"]').innerText(),lang==='zh'?/已会合/:/Joined/);
  await click('#save');await click('#load');await click('#advance');
  await click('#naval');await click('[data-naval-tab="reports"]');
  const text=await page.locator('.naval-content').innerText();
  assert.match(text,lang==='zh'?/协同海战/:/COORDINATED NAVAL BATTLE/);
  assert.match(text,lang==='zh'?/运兵护航/:/Troop escort/);
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  console.log({lang,width,convoy,escort});
  await page.close();
 }
}finally{await browser.close()}
