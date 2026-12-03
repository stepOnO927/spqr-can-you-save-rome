import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const errors=[],missing=[];
const page=await browser.newPage({viewport:{width:1440,height:900}});
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&response.url().startsWith('http://spqr.test/'))missing.push(response.url())});
await page.route('http://spqr.test/**',async route=>{
 const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
 if(!file.startsWith(root+sep))return route.abort();
 const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg'}[extname(file)]||'application/octet-stream';
 try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
});
try{
 await page.addInitScript(()=>{if(!localStorage.getItem('spqr-legacy-profile-v1'))localStorage.setItem('spqr-legacy-profile-v1',JSON.stringify({coins:200,buildings:['court'],rewards:['founder-grant']}))});
 await page.goto('http://spqr.test/legacy/',{waitUntil:'domcontentloaded'});
 await page.locator('[data-building="court"]').click();
 await page.locator('[data-activity="court-will"][data-activity-choice="1"]').click();
 await page.locator('.civic-activity-record summary').click();
 assert.match(await page.locator('.civic-activity-record').innerText(),/A contested will[\s\S]*Accept the wealthier claimant[\s\S]*Reputation -2[\s\S]*Laurels claimed 0/);
 await page.locator('#nav-lang').click();
 await page.setViewportSize({width:390,height:844});
 await page.locator('[data-activity="court-bribe"][data-activity-choice="0"]').click();
 await page.locator('.civic-activity-record summary').click();
 assert.match(await page.locator('.civic-activity-record').innerText(),/判决前的礼物[\s\S]*登记并拒收[\s\S]*民众支持 \+2[\s\S]*腐败 -3[\s\S]*已领取桂冠 40/);
 const before=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-legacy-profile-v1')));
 assert.equal(before.activities.length,2);
 assert.equal(before.coins,240);
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('[data-building="court"]').click();
 await page.locator('.civic-activity-record summary').click();
 assert.equal(await page.locator('.civic-activity-record li').count(),2);
 assert.equal(await page.locator('[data-activity]').count(),0);
 assert.equal((await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-legacy-profile-v1')))).coins,240);
 await page.screenshot({path:resolve(root,'outputs','legacy-civic-archive-mobile.png')});
 await page.locator('#nav-lang').click();
 await page.locator('.civic-activity-record summary').click();
 assert.match(await page.locator('.civic-activity-record').innerText(),/Civic record[\s\S]*Civic impact/);
 const old=await browser.newPage({viewport:{width:390,height:844}});
 old.on('pageerror',error=>errors.push(error.message));
 await old.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await old.addInitScript(()=>localStorage.setItem('spqr-legacy-profile-v1',JSON.stringify({coins:40,buildings:['court'],rewards:['founder-grant','activity:court-will'],activities:[{id:'court-will',choice:0,correct:true,at:'2025-01-02T00:00:00.000Z'}]})));
 await old.goto('http://spqr.test/legacy/',{waitUntil:'domcontentloaded'});
 await old.locator('[data-building="court"]').click();
 await old.locator('.civic-activity-record summary').click();
 assert.match(await old.locator('.civic-activity-record').innerText(),/Earlier record; exact changes were not stored[\s\S]*Laurel reward recorded in earlier save/);
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log('Legacy civic activity archive passed: English desktop, Chinese phone, reload, old save, one-time rewards');
}finally{await browser.close()}
