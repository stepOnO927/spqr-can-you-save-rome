import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {newGrandGame,nationalBudget} from '../engine.js';

const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const initial=newGrandGame('bosporus');
initial.development.bosporus.knownIdeas.push('bosporan-grain-stewardship');
initial.factions.bosporus.food=119;
const before=nationalBudget(initial,'bosporus');
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
const context=await browser.newContext({viewport:{width:1440,height:900}});
const errors=[],missing=[];
await context.addInitScript(state=>localStorage.setItem('spqr-current-campaign-v1',state),JSON.stringify(initial));
await context.route('http://spqr.test/**',async route=>{
 const url=new URL(route.request().url()),pathname=url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname,file=resolve(root,'.'+pathname);
 if(!file.startsWith(root+sep)){await route.abort();return}
 const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'}[extname(file)]||'application/octet-stream';
 try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
});
const page=await context.newPage();
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400)missing.push(`${response.status()} ${response.url()}`)});
try{
 await page.goto('http://spqr.test/',{waitUntil:'domcontentloaded'});
 await page.locator('#entry-continue').click();
 await page.locator('[data-tab="ideas"]').click();
 await page.locator('[data-select-idea="bosporan-grain-stewardship"]').click();
 const forecast=page.locator('[data-idea-detail="bosporan-grain-stewardship"] .dev-budget-preview');
 assert.match(await forecast.innerText(),/Projected food \/ month: \+2 → \+4 · Stores 119\/125 · At this rate, stores reach capacity in about 2 months/);
 await page.locator('#lang').click();
 assert.match(await forecast.innerText(),/预计粮食 \/ 月: \+2 → \+4 · 储粮 119\/125 · 按此速度，约 2 个月后储粮达到上限/);
 await page.setViewportSize({width:390,height:844});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'forecast should fit phone viewport');
 await page.locator('[data-idea-detail="bosporan-grain-stewardship"] [data-adopt-idea]').click();
 await page.locator('#step').click();await page.locator('#step').click();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-current-campaign-v1')));
 assert.equal(saved.development.bosporus.slots.economy[0],'bosporan-grain-stewardship');
 assert.equal(nationalBudget(saved,'bosporus').foodNet,before.foodNet+2);
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({foodBefore:before.foodNet,foodAfter:nationalBudget(saved,'bosporus').foodNet,forecastLanguages:['en','zh'],phoneWidth:390,errors,missing}));
}finally{await browser.close()}
