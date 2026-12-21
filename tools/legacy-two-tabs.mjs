// Two city tabs, a stale click and a victory posted during a live race.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {normalizeProfile,PROFILE_KEY,recordCampaign} from '../legacy/legacy-core.js';

const root=resolve(import.meta.dirname,'..');
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
const context=await browser.newContext({viewport:{width:1440,height:900}}),page=await context.newPage(),other=await context.newPage(),errors=[],missing=[];
for(const tab of [page,other]){
tab.on('pageerror',error=>errors.push(error.message));
tab.on('response',response=>{if(response.status()>=400&&new URL(response.url()).origin===new URL(tab.url()).origin)missing.push(response.url())});
}
try{
 if(!process.env.SPQR_PREVIEW_URL)await context.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });


 const url=new URL('/legacy/',process.env.SPQR_PREVIEW_URL||'http://spqr.test').href;
 const read=target=>target.evaluate(key=>JSON.parse(localStorage.getItem(key)),PROFILE_KEY);
 const write=(target,value)=>target.evaluate(([key,p])=>localStorage.setItem(key,JSON.stringify(p)),[PROFILE_KEY,value]);
 await other.goto(url);
 await write(other,normalizeProfile({coins:1400,buildings:['circus']}));
 await other.reload();
 await page.goto(url);
 await page.locator('#nav-shop').click();
 await other.locator('#nav-lang').click();
 await other.locator('#nav-shop').click();
 await other.locator('[data-buy="camp"]').click();
 await page.waitForFunction(()=>document.querySelector('[data-buy="camp"]')?.disabled);
 await page.locator('[data-buy="museum"]').click();
 await other.waitForFunction(()=>document.querySelector('[data-buy="museum"]')?.disabled);
 assert.match(await other.locator('body').innerText(),/另一页面/);
 const purchased=await read(page);
 for(const id of ['camp','museum'])assert.ok(purchased.buildings.includes(id));
 assert.equal(purchased.coins,750);
 // Simulate an incoming write before delivery of a storage event.
 await page.evaluate(key=>{
  const p=JSON.parse(localStorage.getItem(key));p.coins=740;
  localStorage.setItem(key,JSON.stringify(p));
  document.querySelector('[data-buy="temple"]').click();
 },PROFILE_KEY);
 assert.equal((await read(page)).coins,740);
 assert.ok(!(await read(page)).buildings.includes('temple'));
 await page.locator('#nav-race').click();
 await page.locator('#race-start').click();
 const {newGrandGame}=await import('../engine.js');
 const {endCampaign}=await import('../achievement-system.js');
 const state=newGrandGame('senate');state.victory=true;endCampaign(state,'victory');
 const finished=await read(other);
 assert.ok(recordCampaign(finished,state).includes('victory'));
 await write(other,finished);
 await page.bringToFront();
 await page.locator('#race-result li').first().waitFor({timeout:125000});
 const result=await read(page);
 assert.equal(result.race.runs,1);
 assert.ok(result.archive.some(r=>r.id===state.legacyRunId));
 assert.ok(result.coins>=finished.coins);
 assert.ok((await page.locator('.hub-metrics').innerText()).includes(result.coins.toLocaleString()));
 assert.deepEqual(recordCampaign(result,state),[]);
 assert.equal(result.coins,(await read(other)).coins);
 await other.reload();
 assert.equal((await read(other)).race.runs,1);
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log('Two tabs preserved purchases, bilingual notices, victory and race claims across reload.');
}finally{await browser.close()}
