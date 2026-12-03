// Exercise the public entry, atlas commands, refresh and Continue Campaign.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {CURRENT_CAMPAIGN_KEY} from '../current-campaign.js';

const root=resolve(import.meta.dirname,'..'),base=process.env.SPQR_PREVIEW_URL||'http://spqr.test';
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
page.setDefaultTimeout(30000);
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host===new URL(base).host)missing.push(`${response.status()} ${response.url()}`)});
const current=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),CURRENT_CAMPAIGN_KEY);
try{
 if(base==='http://spqr.test')await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto(new URL('/',base).href,{waitUntil:'domcontentloaded'});
 assert.match(await page.locator('#entry-continue').innerText(),/OPEN CLASSIC MAP · CAESAR/);
 await page.evaluate(()=>localStorage.setItem('spqr-save-2','untouched manual slot'));
 await page.locator('#entry-senate').click();
 await page.locator('.grand-site').first().waitFor({state:'attached'});
 await page.locator('#status').waitFor({state:'hidden',timeout:120000});
 assert.equal((await current()).player,'senate');
 await page.locator('[data-army="italy"]').first().evaluate(element=>element.click());
 await page.locator('#send-scouts').click();
 const ordered=await current();
 assert.equal(ordered.armies.find(unit=>unit.id==='italy').reconPending?.regionId,'cisalpine','the pending scouting order must be in the recovery copy');
 await page.reload();
 await page.locator('.grand-site').first().waitFor({state:'attached'});
 assert.match(await page.locator('.brief > p').first().innerText(),/Senate/);
 assert.equal((await current()).armies.find(unit=>unit.id==='italy').reconPending?.regionId,'cisalpine');
 await page.locator('#advance').click();
 const after=await current();
 assert.equal(after.player,'senate');
 assert.notEqual(`${after.year}:${after.month}`,`${ordered.year}:${ordered.month}`);
 await page.locator('#notifications').click();
 const pauseCritical=page.locator('#pause-critical'),newPreference=!await pauseCritical.isChecked();
 await pauseCritical.setChecked(newPreference);
 await page.reload();
 await page.locator('.grand-site').first().waitFor({state:'attached'});
 assert.equal((await current()).month,after.month);
 assert.equal((await current()).year,after.year);
 assert.equal((await current()).reportPreferences.pauseCritical,newPreference,'page exit must preserve a preference even without a panel refresh');
 await page.locator('#language').click();
 assert.match(await page.locator('.brief > p').first().innerText(),/元老院/);
 await page.goto(new URL('/',base).href,{waitUntil:'domcontentloaded'});
 assert.match(await page.locator('#entry-continue').innerText(),/继续当前战役/);
 await page.locator('#entry-continue').click();
 assert.equal(await page.locator('#entry-continue').count(),0);
 assert.equal((await current()).player,'senate');
 assert.equal((await current()).month,after.month);
 assert.equal(await page.evaluate(()=>localStorage.getItem('spqr-save-2')),'untouched manual slot');
 await page.goto(new URL('/',base).href,{waitUntil:'domcontentloaded'});
 await page.locator('#entry-caesar').click();
 await page.locator('.grand-site').first().waitFor({state:'attached'});
 assert.equal((await current()).player,'caesar','a deliberate new campaign replaces the recovery copy');
 await page.reload();
 await page.locator('.grand-site').first().waitFor({state:'attached'});
 assert.equal((await current()).player,'caesar');
 assert.equal(await page.evaluate(()=>localStorage.getItem('spqr-save-2')),'untouched manual slot');
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({entry:true,scoutBeforeRefresh:true,monthAfterRefresh:true,continueCampaign:true,newCampaign:true,manualSlotPreserved:true,errors,missing}));
}finally{await browser.close()}
