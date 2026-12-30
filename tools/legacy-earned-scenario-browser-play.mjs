// Buy and play the Rubicon scenario using Laurels from completed campaigns.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';
import {newGrandGame,upgradeSave} from '../engine.js';
import {advanceObservedMonth} from './observed-month.mjs';
import {endCampaign} from '../achievement-system.js';
import {loadProfile,recordCampaign,exportProfile} from '../legacy/legacy-core.js';

const root=resolve(import.meta.dirname,'..');
const earned=loadProfile({getItem:()=>null});
// A previous local browser save can be missing, already settled, or worth
// less than the scenario price. Earn the balance reproducibly from scratch.
for(const seed of [14,15]){
 let campaign=newGrandGame('senate');campaign.seed=seed;campaign.difficulty='standard';
 for(let i=1;i<=36;i++){
  assert.ok(advanceObservedMonth(campaign));
  if(i%6===0)campaign=upgradeSave(JSON.parse(JSON.stringify(campaign)));
 }
 assert.ok(endCampaign(campaign,'retired').ok);
 assert.ok(recordCampaign(earned,campaign).length);
 const balance=earned.coins;
 assert.deepEqual(recordCampaign(earned,campaign),[]);
 assert.equal(earned.coins,balance);
}
assert.equal(earned.archive.length,2);
assert.ok(earned.coins>=900);

const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&response.url().startsWith('http://spqr.test/'))missing.push(`${response.status()} ${response.url()}`)});
await page.route('http://spqr.test/**',async route=>{
 const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
 if(!file.startsWith(root+sep)){await route.abort();return}
 const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
 try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
});
const profile=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-legacy-profile-v1')));
try{
 await page.goto('http://spqr.test/legacy/',{waitUntil:'domcontentloaded'});
 await page.evaluate(()=>localStorage.setItem('spqr-lang','en'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('#profile-file').setInputFiles({name:'earned-campaigns.json',mimeType:'application/json',buffer:Buffer.from(exportProfile(earned))});
 await page.locator('#nav-shop').click();
 assert.equal(await page.locator('[data-buy="scenario-rubicon"]').isEnabled(),true);
 await page.locator('[data-buy="scenario-rubicon"]').click();
 const afterBuy=await profile();
 assert.equal(afterBuy.coins,earned.coins-900);
 assert.ok(afterBuy.purchases.includes('scenario-rubicon'));
 await page.reload({waitUntil:'domcontentloaded'});
 assert.equal((await profile()).coins,afterBuy.coins);
 await page.locator('footer [data-scenario="scenario-rubicon"]').click();
 await page.waitForURL('**/map-lab/');
 await page.locator('.grand-site').first().waitFor();
 assert.match(await page.locator('.brief h1').innerText(),/Rubicon under siege/);
 assert.match(await page.locator('#objectives').innerText(),/Recover northern Italy/);
 await page.locator('#language').click();
 assert.match(await page.locator('.brief h1').innerText(),/卢比孔河危局/);
 await page.locator('#return-campaign').click();
 await page.waitForURL('http://spqr.test/');
 assert.match(await page.locator('.campaign-name b').innerText(),/卢比孔河危局/);
 await page.locator('#step').click();
 const month=await page.locator('.map-toolbar h2').innerText();
 assert.match(month,/2月|二月|II|Feb|February/);
 page.on('dialog',dialog=>dialog.accept('1'));
 await page.locator('#new').click();
 await page.locator('.setup-saves [data-slot="save"]').click();
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('#entry-load').click();
 assert.match(await page.locator('.campaign-name b').innerText(),/卢比孔河危局/);
 assert.equal(await page.locator('.map-toolbar h2').innerText(),month);
 assert.equal((await profile()).coins,afterBuy.coins);
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({earnedLaurels:earned.coins,scenarioCost:900,remainingLaurels:afterBuy.coins,month,errors,missing}));
}finally{await browser.close()}
