import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {newGrandGame} from '../engine.js';
import {CURRENT_CAMPAIGN_KEY} from '../current-campaign.js';

const root=resolve(import.meta.dirname,'..');
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1200,height:850}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
try{
 await page.route('http://spqr.test/**',async route=>{
  const url=new URL(route.request().url()),file=resolve(root,'.'+(url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto('http://spqr.test/',{waitUntil:'domcontentloaded'});
 const state=newGrandGame('senate');
 state.pendingCivilSettlement={actor:'caesar',target:'senate',year:state.year,month:state.month,territory:null};
 await page.evaluate(({key,state})=>{localStorage.setItem(key,JSON.stringify(state));localStorage.setItem('spqr-lang','en')},{key:CURRENT_CAMPAIGN_KEY,state});
 await page.reload();await page.locator('#entry-continue').click();
 await page.locator('#settlement-decline').waitFor();
 assert.match(await page.locator('.settlement-choice').innerText(),/24 months/);
 await page.locator('#settlement-language').click();
 assert.match(await page.locator('.settlement-choice').innerText(),/24个月/);
 await page.locator('#settlement-decline').click();
 assert.equal(await page.locator('.settlement-choice').count(),0);
 const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),CURRENT_CAMPAIGN_KEY);
 assert.equal(saved.lastSettlementDecline['caesar:senate'],state.year*12+state.month);
 await page.reload();await page.locator('#entry-continue').click();
 assert.equal(await page.locator('.settlement-choice').count(),0);
 assert.deepEqual(errors,[]);
 console.log('Settlement decline browser smoke passed: English, Chinese, saved cooldown and reload.');
}finally{await browser.close()}
