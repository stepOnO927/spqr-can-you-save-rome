// A captured harbor must leave an actionable, persistent player alert.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';
import {newGrandGame} from '../engine.js';
import {reserveFleet} from '../naval.js';

const root=resolve(import.meta.dirname,'..'),s=newGrandGame('senate');
const fleet=s.naval.fleets.find(f=>f.id==='senate-adriatic');
assert.equal(reserveFleet(s,'senate',fleet.id).ok,true);
s.regions.find(r=>r.id===fleet.port).owner='caesar';
s.month=2;
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
try{
 const context=await browser.newContext({viewport:{width:390,height:844}}),errors=[];
 await context.addInitScript(raw=>{if(location.hostname==='spqr.test'&&!localStorage.getItem('spqr-current-campaign-v1'))localStorage.setItem('spqr-current-campaign-v1',raw)},JSON.stringify(s));
 await context.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));
 page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host==='spqr.test')errors.push(`${response.status()} ${response.url()}`)});
 await page.goto('http://spqr.test/',{waitUntil:'domcontentloaded'});
 await page.locator('#entry-continue').click();
 await page.locator('#step').click();
 await page.locator('[data-tab="chronicle"]').click();
 assert.match(await page.locator('.inspector').innerText(),/lost its harbor|lost .* harbor/);
 await page.locator('#lang').click();
 assert.match(await page.locator('.inspector').innerText(),/失去.*港口/);
 await page.reload({waitUntil:'domcontentloaded'});
 const saved=JSON.parse(await page.evaluate(()=>localStorage.getItem('spqr-current-campaign-v1')));
 assert.equal(saved.campaignEvents.filter(e=>e.type==='navalHarborLost'&&e.fleetId===fleet.id).length,1);
 assert.equal(saved.naval.reports.filter(r=>r.kind==='harbor-lost'&&r.fleetId===fleet.id).length,1);
 await page.locator('#entry-continue').click();
 await page.locator('[data-tab="chronicle"]').click();
 assert.match(await page.locator('.inspector').innerText(),/失去.*港口/);
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({languages:['en','zh'],width:390,month:saved.month,fleet:fleet.id,events:1,navalReports:1,errors}));
 await context.close();
}finally{await browser.close()}
