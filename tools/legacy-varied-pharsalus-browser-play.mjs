// A local diagnostic: four distinct, finalized campaigns fund the expensive
// Palace and Thessaly unlock through the real Legacy shop and scenario entry.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';
import {newGrandGame,upgradeSave,aiTurn,tick} from '../engine.js';
import {endCampaign} from '../achievement-system.js';
import {loadProfile,recordCampaign,exportProfile} from '../legacy/legacy-core.js';

const root=resolve(import.meta.dirname,'..');
const source=resolve(root,'outputs/senate-active-browser/postwar-unfinalized.json');
const profile=loadProfile({getItem:()=>null}),runs=[];
function record(label,state,months){
 if(!state.achievementState.finalized)assert.equal(endCampaign(state,'retired').ok,true);
 const before=profile.coins,awards=recordCampaign(profile,state),paid=profile.coins-before;
 assert.equal(recordCampaign(profile,state).length,0);
 assert.equal(profile.coins,before+paid,'repeated finalization must not pay twice');
 runs.push({label,months,result:state.achievementState.result,awards:awards.length,paid});
}
const active=upgradeSave(JSON.parse(await readFile(source,'utf8')));
assert.equal(active.achievementState.finalized,false);
record('Senate active Veteran victory',active,12);
for(const [faction,seed,limit] of [['senate',91,120],['caesar',7321,120],['egypt',17,12]]){
 const state=newGrandGame(faction);state.seed=seed;
 let months=0;
 for(;months<limit&&!state.achievementState.finalized&&!state.campaignOutcome;months++){
  if(faction!=='egypt')aiTurn(state,faction);
  tick(state);
 }
 record(`${faction} seed ${seed}`,state,months);
}
assert.deepEqual(runs.map(run=>run.result),['victory','victory','defeat','retired']);
assert.ok(profile.coins>=2300,'earned laurels must cover Palace and Thessaly');
assert.equal(profile.archive.length,4);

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
const stored=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-legacy-profile-v1')));
try{
 await page.goto('http://spqr.test/legacy/',{waitUntil:'domcontentloaded'});
 await page.evaluate(()=>localStorage.setItem('spqr-lang','en'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('#profile-file').setInputFiles({name:'four-earned-endings.json',mimeType:'application/json',buffer:Buffer.from(exportProfile(profile))});
 assert.equal((await stored()).archive.length,4);
 await page.locator('#nav-shop').click();
 assert.equal(await page.locator('[data-buy="palace"]').isEnabled(),true);
 await page.locator('[data-buy="palace"]').click();
 assert.equal(await page.locator('[data-buy="scenario-pharsalus"]').isEnabled(),true);
 await page.locator('[data-buy="scenario-pharsalus"]').click();
 const afterBuy=await stored();
 assert.equal(afterBuy.coins,profile.coins-2300);
 assert.ok(afterBuy.buildings.includes('palace'));
 assert.ok(afterBuy.purchases.includes('scenario-pharsalus'));
 await page.reload({waitUntil:'domcontentloaded'});
 assert.equal((await stored()).coins,afterBuy.coins);
 await page.locator('.city-building.palace').click();
 await page.locator('[data-scenario="scenario-pharsalus"]').click();
 await page.waitForURL('**/map-lab/');
 await page.locator('.grand-site').first().waitFor();
 assert.match(await page.locator('.brief h1').innerText(),/Thessaly campaign/);
 assert.match(await page.locator('#turn-date').innerText(),/48 BC/);
 await page.locator('#language').click();
 assert.match(await page.locator('.brief h1').innerText(),/色萨利战役/);
 await page.locator('#return-campaign').click();
 await page.waitForURL('http://spqr.test/');
 assert.match(await page.locator('.campaign-name b').innerText(),/色萨利战役/);
 await page.locator('#step').click();
 const month=await page.locator('.map-toolbar h2').innerText();
 page.on('dialog',dialog=>dialog.accept('1'));
 await page.locator('#new').click();
 await page.locator('.setup-saves [data-slot="save"]').click();
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('#entry-load').click();
 assert.match(await page.locator('.campaign-name b').innerText(),/色萨利战役/);
 assert.equal(await page.locator('.map-toolbar h2').innerText(),month);
 await page.setViewportSize({width:390,height:844});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'mobile layout should fit');
 assert.equal((await stored()).coins,afterBuy.coins);
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({runs,earnedLaurels:profile.coins,palaceAndScenario:2300,remainingLaurels:afterBuy.coins,month,pageErrors:errors.length,missing:missing.length}));
}finally{await browser.close()}
