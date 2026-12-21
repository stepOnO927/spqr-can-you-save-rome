// Continue a genuinely won Senate browser campaign into the earned Legacy
// city. Generate the source with SPQR_ACTIVE_EXPORT_SAVE=1 first; no coins are
// edited or injected into the profile.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';
import {upgradeSave} from '../engine.js';
import {endCampaign} from '../achievement-system.js';
import {loadProfile,recordCampaign,exportProfile} from '../legacy/legacy-core.js';

const root=resolve(import.meta.dirname,'..');
const source=resolve(root,process.env.SPQR_LEGACY_ACTIVE_SAVE||'outputs/senate-active-browser/postwar-unfinalized.json');
const campaign=upgradeSave(JSON.parse(await readFile(source,'utf8')));
assert.equal(campaign.player,'senate');
assert.equal(campaign.achievementState.finalized,false);
assert.equal(endCampaign(campaign,'retired').ok,true);
const earned=loadProfile({getItem:()=>null});
const awards=recordCampaign(earned,campaign),initialCoins=earned.coins;
assert.ok(awards.includes('victory')&&awards.includes('first-recon'));
assert.equal(earned.archive.length,1);
assert.deepEqual(recordCampaign(earned,campaign),[]);
assert.equal(earned.coins,initialCoins,'finalizing or importing the same campaign twice must not mint coins');

const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&response.url().startsWith('http://spqr.test/'))missing.push(`${response.status()} ${response.url()}`)});
const profile=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-legacy-profile-v1')));
try{
 await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep)){await route.abort();return}
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto('http://spqr.test/legacy/',{waitUntil:'domcontentloaded'});
 await page.locator('#profile-file').setInputFiles({name:'earned-active-victory.json',mimeType:'application/json',buffer:Buffer.from(exportProfile(earned))});
 assert.equal((await profile()).coins,initialCoins);
 assert.equal((await profile()).achievements.length,awards.length);
 await page.locator('#nav-shop').click();
 for(const id of ['camp','museum']){
  assert.equal(await page.locator(`[data-buy="${id}"]`).isEnabled(),true,`${id} must be affordable after one active victory`);
  await page.locator(`[data-buy="${id}"]`).click();
 }
 await page.locator('#nav-city').click();
 await page.locator('[data-building="curia"]').click();
 await page.locator('[data-petition="doorway"][data-choice="0"]').click();
 await page.locator('[data-petition="grain"][data-choice="0"]').click();
 await page.locator('#back-city').click();
 await page.locator('[data-building="camp"]').click();
 await page.locator('[data-drill-start]').click();
 for(let stage=0;stage<3;stage++)await page.locator('[data-drill-choice="0"]').click();
 await page.locator('#back-city').click();
 await page.locator('#nav-shop').click();
 for(const id of ['temple','library']){
  assert.equal(await page.locator(`[data-buy="${id}"]`).isEnabled(),true,`${id} must be affordable using actual campaign and activity rewards`);
  await page.locator(`[data-buy="${id}"]`).click();
 }
 const grown=await profile();
 assert.equal(grown.buildings.length,7);
 assert.equal(grown.archive.length,1);
 assert.equal(grown.achievements.length,awards.length);
 assert.equal(grown.rewards.filter(key=>key.startsWith('petition:')).length,2);
 assert.equal(grown.campDrill.score,6);
 await page.locator('#nav-city').click();
 assert.equal(await page.locator('.city-building.built').count(),7);
 await page.locator('#nav-lang').click();
 assert.equal(await page.locator('html').getAttribute('lang'),'zh-CN');
 await page.setViewportSize({width:390,height:844});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.reload({waitUntil:'domcontentloaded'});
 const restored=await profile();
 assert.equal(restored.coins,grown.coins);
 assert.deepEqual(restored.buildings,grown.buildings);
 assert.equal(restored.achievements.length,awards.length);
 await page.locator('#nav-museum').click();
 const viewer=page.locator('dialog.artifact-viewer');
 await page.locator('[data-inspect="victory-map"]').click();
 const victory=restored.achievements.find(a=>a.id==='victory');
 assert.ok((await viewer.locator('.accessions').innerText()).includes(victory.evidence.territories+' 处领土'));
 await viewer.screenshot({path:resolve(root,'outputs','museum-victory-zh.png')});
 await viewer.locator('[data-dismiss]').click();
 await page.locator('#nav-lang').click();
 await page.locator('[data-inspect="pompey-coin"]').click();
 assert.match(await viewer.locator('.accessions').innerText(),/Senate/);
 assert.equal((await profile()).coins,restored.coins);
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({campaignMonths:campaign.achievementState.endedAt.turn,earnedCoins:initialCoins-150,firstCityCoins:initialCoins,citySites:restored.buildings.length,remainingCoins:restored.coins,achievements:restored.achievements.map(a=>({id:a.id,category:a.category,coins:a.coins})),errors,missing},null,2));
}finally{await browser.close()}
