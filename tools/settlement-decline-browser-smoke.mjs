import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {newGrandGame,tick,upgradeSave} from '../engine.js';
import {CURRENT_CAMPAIGN_KEY} from '../current-campaign.js';

const base=process.env.SPQR_PREVIEW_URL||'http://spqr.test/';
const root=resolve(import.meta.dirname,'..');
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1200,height:850}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
try{
 const serve=async route=>{
  const url=new URL(route.request().url()),file=resolve(root,'.'+(url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 };
 await page.route('http://spqr.test/**',serve);
 await page.goto(base,{waitUntil:'domcontentloaded',timeout:90000});
 // Start with an ordinary observer campaign, then take the Senate seat
 // before the November battle. The AI must generate and pay for the offer.
 let state=newGrandGame('parthia');state.seed=503;
 for(let m=1;m<=21;m++){
  tick(state);
  if(m%6===0)state=upgradeSave(JSON.parse(JSON.stringify(state)));
 }
 state.player='senate';
 assert.ok(!state.pendingCivilSettlement);
 await page.evaluate(({key,state})=>{localStorage.setItem(key,JSON.stringify(state));localStorage.setItem('spqr-lang','en')},{key:CURRENT_CAMPAIGN_KEY,state});
 await page.reload();await page.locator('#entry-continue').click();
 await page.locator('#step').click();
 await page.locator('#settlement-decline').waitFor();
 const offer=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),CURRENT_CAMPAIGN_KEY);
 assert.equal(offer.month,11);
 assert.equal(offer.pendingCivilSettlement.actor,'caesar');
 assert.equal(offer.lastSettlementOffer['caesar:senate'],offer.year*12+offer.month);
 assert.ok(!offer.achievementState.finalized);
 assert.match(await page.locator('.settlement-choice').innerText(),/24 months/);
 await page.locator('#settlement-language').click();
 assert.match(await page.locator('.settlement-choice').innerText(),/24个月/);
 await page.locator('#settlement-decline').click();
 assert.equal(await page.locator('.settlement-choice').count(),0);
 const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),CURRENT_CAMPAIGN_KEY);
 assert.equal(saved.lastSettlementDecline['caesar:senate'],offer.year*12+offer.month);
 assert.ok(saved.wars.some(w=>w.includes('senate')&&w.includes('caesar')));
 await page.reload();await page.locator('#entry-continue').click();
 assert.equal(await page.locator('.settlement-choice').count(),0);
 // Replay the saved offer on the acceptance branch in a separate tab.
 const accepted=await browser.newPage({viewport:{width:390,height:844}});
 accepted.on('pageerror',error=>errors.push(error.message));
 if(!process.env.SPQR_PREVIEW_URL)await accepted.route('http://spqr.test/**',serve);
 await accepted.goto(base,{waitUntil:'domcontentloaded',timeout:90000});
 await accepted.locator('#entry-file').setInputFiles({name:'offer.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(offer))});
 await accepted.locator('#settlement-accept').click();
 await accepted.locator('.campaign-ending:not(.settlement-choice)').waitFor();
 const ended=await accepted.evaluate(key=>JSON.parse(localStorage.getItem(key)),CURRENT_CAMPAIGN_KEY);
 assert.equal(ended.achievementState.result,'defeat');
 assert.equal(ended.civilSettlement.territory,offer.pendingCivilSettlement.territory);
 assert.equal(ended.regions.find(r=>r.id===ended.civilSettlement.territory).owner,'caesar');
 assert.ok(!ended.wars.some(w=>w.includes('senate')&&w.includes('caesar')));
 assert.deepEqual(errors,[]);
 console.log('Settlement checks passed for both languages, saved refusal, reloaded acceptance and the named territory.');
}finally{await browser.close()}
