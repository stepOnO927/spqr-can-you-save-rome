// Check a crowded notification panel on the main campaign view.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {newGrandGame} from '../engine.js';
import {recordEvent} from '../campaign-reports.js';

const root=resolve(import.meta.dirname,'..');
const base=process.env.SPQR_PREVIEW_URL||'http://spqr.test';
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[],missing=[];
page.setDefaultNavigationTimeout(90000);
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host===new URL(base).host)missing.push(`${response.status()} ${response.url()}`)});
page.on('dialog',dialog=>dialog.accept('1'));
try{
 if(base==='http://spqr.test')await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 const state=newGrandGame('senate');
 for(let i=0;i<60;i++)recordEvent(state,{type:'control',category:'military',severity:'major',factionId:'senate',regionId:'cisalpine',previousOwner:'caesar',newOwner:'senate'});
 await page.goto(new URL('/',base).href,{waitUntil:'domcontentloaded'});
 await page.evaluate(campaign=>sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state:campaign})),state);
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('#open-notifications').click();
 assert.equal(await page.locator('.report-list .report-card').count(),60);
 assert.match(await page.locator('#open-notifications').innerText(),/60/);
 await page.locator('#lang').click();
 assert.match(await page.locator('#mark-all-reports-read').innerText(),/全部标为已读/);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.locator('#mark-all-reports-read').click();
 assert.match(await page.locator('#open-notifications').innerText(),/0/);
 assert.equal(await page.locator('.report-list .report-card').count(),60,'read dispatches remain available');
 assert.equal(await page.locator('.report-list .report-card.unread').count(),0);
 await page.setViewportSize({width:1440,height:900});
 await page.locator('#new').click();
 await page.locator('.setup-saves [data-slot="save"]').click();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(saved.notifications.filter(item=>!item.read).length,0);
 assert.equal(saved.campaignEvents.length,60);
 await page.locator('#lang').click();
 assert.match(await page.locator('#mark-all-reports-read').innerText(),/Mark all read/);
 assert.equal(await page.locator('#mark-all-reports-read').isDisabled(),true);
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({mainCampaign:true,english:true,chinese:true,mobile:true,retainedReports:saved.campaignEvents.length,errors,missing}));
}finally{await browser.close()}
