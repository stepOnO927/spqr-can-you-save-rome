// Plays the Curia docket and land appeal through the actual bilingual Legacy UI.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {newGrandGame,tick,upgradeSave} from '../engine.js';
import {endCampaign} from '../achievement-system.js';
import {recordCampaign,exportProfile,loadProfile} from '../legacy/legacy-core.js';
import {chromium} from 'playwright';

const base=process.env.SPQR_PREVIEW_URL||'http://spqr.test';
const root=resolve(import.meta.dirname,'..');
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&response.url().startsWith(base+'/'))missing.push(`${response.status()} ${response.url()}`)});
if(!process.env.SPQR_PREVIEW_URL)await page.route('http://spqr.test/**',async route=>{
 const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
 if(!file.startsWith(root+sep)){await route.abort();return}
 const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
 try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
});
const stored=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-legacy-profile-v1')));
try{
 const source=resolve(root,process.env.SPQR_LEGACY_ACTIVE_SAVE||'outputs/senate-recovered-247.json');
 const campaign=upgradeSave(JSON.parse(await readFile(source,'utf8')));
 const profile=loadProfile({getItem:()=>null});
 assert.equal(campaign.player,'senate');
 assert.ok(campaign.victory&&!campaign.achievementState.finalized);
 assert.deepEqual(recordCampaign(profile,campaign),[]);
 assert.equal(profile.triumphs.length,0);
 assert.ok(endCampaign(campaign,'retired').ok);
 assert.ok(recordCampaign(profile,campaign).includes('victory'));
 const openCity=async p=>{
  await page.locator('#profile-file').setInputFiles({name:'city.json',mimeType:'application/json',buffer:Buffer.from(exportProfile(p))});
  await page.waitForFunction(count=>JSON.parse(localStorage.getItem('spqr-legacy-profile-v1'))?.archive?.length===count,p.archive.length);
  await page.locator('[data-building="curia"]').click();
 };
 const choose=async(id,i)=>{
  await page.locator('[data-select-petition="'+id+'"]').click();
  await page.locator('[data-petition="'+id+'"][data-choice="'+i+'"]').click();
 };
 await page.goto(base+'/legacy/',{waitUntil:'domcontentloaded',timeout:90000});
 await openCity(profile);
 await choose('veteran',1);
 await page.locator('[data-select-petition="allotment-harvest"]').click();
 assert.match(await page.locator('.returning-army').innerText(),/Senate.*BCE/);
 await page.locator('[data-petition="allotment-harvest"][data-choice="0"]').click();
 assert.match(await page.locator('.land-wait').innerText(),/2 more rulings/);
 const pending=await stored();
 assert.equal(pending.coins,profile.coins+140);
 assert.deepEqual(recordCampaign(pending,campaign),[]);
 const campaign2=newGrandGame('senate');campaign2.seed=14;
 for(let i=0;i<12;i++)tick(campaign2);
 endCampaign(campaign2,'retired');recordCampaign(pending,campaign2);
 await page.setViewportSize({width:390,height:844});
 await openCity(pending);
 await page.locator('#nav-lang').click();
 await page.locator('[data-select-petition="allotment-roll"]').click();
 assert.match(await page.locator('.returning-army').innerText(),/元老院.*公元前/);
 assert.match(await page.locator('.petition h3').innerText(),/界石上的姓名/);
 await page.locator('[data-petition="allotment-roll"][data-choice="0"]').click();
 const paid=await stored();
 assert.equal(paid.coins,pending.coins+70);
 assert.equal(paid.decisions.at(-1).runId,campaign.legacyRunId);
 await page.reload();
 await page.locator('[data-building="curia"]').click();
 assert.equal(await page.locator('[data-select-petition^="allotment-"]').count(),0);
 assert.equal((await stored()).coins,paid.coins);
 assert.match(await page.locator('.decision-log').innerText(),/凯旋归来的老兵.*元老院/);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=2));
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log('Earned Senate victory, veteran land hearing, twelve-month retirement and bilingual appeal passed.',paid.coins);
}finally{await browser.close()}
