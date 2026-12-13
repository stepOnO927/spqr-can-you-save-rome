// Use an actual recovered campaign save to verify the main game's rest order.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';

assert.ok(process.argv[2],'pass a supplied veteran campaign save');
const source=JSON.parse(readFileSync(process.argv[2],'utf8'));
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
 await page.goto('http://spqr.test/',{waitUntil:'domcontentloaded'});
 await page.evaluate(state=>{localStorage.setItem('spqr-lang','zh');localStorage.setItem('spqr-current-campaign-v1',JSON.stringify(state))},source);
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('#entry-continue').click();
 if(await page.locator('#victory-continue').count())await page.locator('#victory-continue').click();
 await page.locator('[data-army="spain"]').first().evaluate(element=>element.dispatchEvent(new MouseEvent('click',{bubbles:true})));
 const button=page.locator('#train-army');
 assert.match(await button.innerText(),/老兵休整/);
 assert.equal(await button.isEnabled(),true);
 const before=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-current-campaign-v1')));
 await button.evaluate(element=>element.dispatchEvent(new MouseEvent('click',{bubbles:true})),{timeout:60000});
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('spqr-current-campaign-v1'))?.armies.find(a=>a.id==='spain')?.trainingRemaining===1,null,{timeout:60000});
 const after=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-current-campaign-v1')));
 assert.equal(before.factions.senate.treasury-after.factions.senate.treasury,8);
 assert.equal(before.factions.senate.food-after.factions.senate.food,2);
 assert.equal(after.armies.find(a=>a.id==='spain').morale,before.armies.find(a=>a.id==='spain').morale+2);
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({ok:true,campaignScreen:true,chinese:true,paidTreasury:8,paidFood:2,pageErrors:errors.length}));
}finally{await browser.close()}
