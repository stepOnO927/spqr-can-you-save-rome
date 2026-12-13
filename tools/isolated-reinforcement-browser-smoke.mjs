// Verify that the real atlas explains local reinforcement costs before the order.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {newGrandGame} from '../engine.js';

const root=resolve(import.meta.dirname,'..');
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host==='spqr.test')errors.push(`${response.status()} ${response.url()}`)});
try{
 await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 const state=newGrandGame('senate'),unit=state.armies.find(a=>a.id==='spain');
 for(const site of state.regions)if(site.owner==='senate')site.owner='caesar';
 const camp=state.regions.find(site=>site.id==='t037');camp.owner='senate';camp.loyalty=45;unit.region=camp.id;
 state.factions.senate.treasury=100;state.factions.senate.food=100;state.factions.senate.manpower=6000;
 await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
 await page.evaluate(save=>{localStorage.setItem('spqr-lang','en');localStorage.setItem('spqr-current-campaign-v1',JSON.stringify(save))},state);
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('.grand-site').first().waitFor({state:'attached'});
 await page.locator('#status').waitFor({state:'hidden',timeout:120000});
 await page.locator('.grand-site[data-site="t037"]').evaluate(element=>element.click());
 assert.match(await page.locator('#command-detail').innerText(),/No friendly land route to a town or port/);
 await page.locator('#language').click();
 assert.match(await page.locator('#command-detail').innerText(),/本地未连通己方城市或港口/);
 await page.locator('#language').click();
 await page.locator('[data-army="spain"]').first().evaluate(element=>element.click());
 await page.locator('#lab-orders select').selectOption('t038');
 await page.locator('#lab-orders button').click();
 assert.match(await page.locator('.prebattle-screen').innerText(),/Local reinforcement tradeoff[\s\S]*local loyalty 45 → 42[\s\S]*only 18% supply[\s\S]*about 582 soldiers and up to 5 morale/);
 assert.equal(await page.locator('#screen-reinforce').isEnabled(),true);
 await page.locator('#language').click();
 assert.match(await page.locator('.prebattle-screen').innerText(),/本地征募代价[\s\S]*当地忠诚 45 → 42[\s\S]*补给仅 18%[\s\S]*约 582 名士兵、至多 5 点士气/);
 await page.locator('#screen-reinforce').click();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-current-campaign-v1')));
 assert.equal(saved.regions.find(site=>site.id==='t037').loyalty,42);
 assert.equal(saved.factions.senate.treasury,76);
 assert.equal(saved.factions.senate.food,94);
 assert.equal(saved.factions.senate.manpower,3000);
 assert.equal(saved.armies.find(a=>a.id==='spain').reconPending.kind,'reinforce');
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({ok:true,english:true,chinese:true,isolatedLocalReinforcement:true,loyaltyAfter:42,resourcesAfter:{treasury:76,food:94,manpower:3000},pageErrors:errors.length}));
}finally{await browser.close()}
