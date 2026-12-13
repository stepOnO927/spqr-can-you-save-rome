import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';

const root=resolve(import.meta.dirname,'..');
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const page=await browser.newPage({viewport:{width:1440,height:900}});
const errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host==='spqr.test')missing.push(`${response.status()} ${response.url()}`)});
try{
 await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto('http://spqr.test/',{waitUntil:'domcontentloaded'});
 await page.locator('#entry-foreign-choice').selectOption('egypt');
 await page.locator('#entry-foreign').click();
 await page.waitForURL('**/map-lab/');
 await page.locator('#development').click();
 await page.locator('[data-dev-page="ideas"]').click();
 const panel=page.locator('.religion-panel');
 await panel.waitFor();
 assert.match(await panel.innerText(),/pay 18¤, lose 2 stability, and wait 3 months/);
 assert.match(await panel.locator('[data-religion-policy="civic-patronage"]').locator('xpath=..').innerText(),/−1¤ and \+1 legitimacy each month/);
 assert.match(await panel.locator('[data-religion-policy="local-rites"]').locator('xpath=..').innerText(),/No monthly charge/);
 const before=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-current-campaign-v1')));
 await panel.locator('[data-religion-policy="civic-patronage"]').click();
 const after=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-current-campaign-v1')));
 assert.equal(before.factions.egypt.treasury-after.factions.egypt.treasury,18);
 assert.equal(before.factions.egypt.stability-after.factions.egypt.stability,2);
 assert.equal(after.religion.egypt.transition.remaining,3);
 await page.locator('#language').click();
 await page.setViewportSize({width:390,height:844});
 await page.locator('#mobile-menu').click();
 await page.locator('#development').click();
 await page.locator('[data-dev-page="ideas"]').click();
 const chinese=page.locator('.religion-panel');
 assert.match(await chinese.innerText(),/支付18¤、稳定度−2，经过3个月生效/);
 assert.match(await chinese.locator('[data-religion-policy="civic-patronage"]').locator('xpath=..').innerText(),/每月−1¤、正统性\+1/);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 await chinese.scrollIntoViewIfNeeded();
 await page.screenshot({path:resolve(root,'outputs','egypt-religion-terms-zh-phone.png')});
 await page.reload({waitUntil:'domcontentloaded'});
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-current-campaign-v1')));
 assert.equal(saved.religion.egypt.transition.remaining,3);
 assert.deepEqual(errors,[]);
 assert.deepEqual(missing,[]);
 console.log('Egyptian rites: paid transition, exact English/Chinese terms, phone layout and reload PASS');
}finally{await browser.close()}
