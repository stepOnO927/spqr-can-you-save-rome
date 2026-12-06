import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {newGrandGame} from '../engine.js';

const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const initial=newGrandGame('caesar');
initial.relations['caesar:egypt']=5;
initial.factions.caesar.treasury=300;
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
const context=await browser.newContext({viewport:{width:1440,height:900}});
const errors=[],missing=[];
await context.addInitScript(state=>localStorage.setItem('spqr-current-campaign-v1',state),JSON.stringify(initial));
await context.route('http://spqr.test/**',async route=>{
 const url=new URL(route.request().url());
 const pathname=url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname;
 const file=resolve(root,'.'+pathname);
 if(!file.startsWith(root+sep)){await route.abort();return}
 const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'}[extname(file)]||'application/octet-stream';
 try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}
 catch{await route.fulfill({status:404,body:'Not found'})}
});
const page=await context.newPage();
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400)missing.push(`${response.status()} ${response.url()}`)});
try{
 await page.goto('http://spqr.test/',{waitUntil:'domcontentloaded'});
 await page.locator('#entry-continue').click();
 await page.locator('[data-tab="development"]').click();
 const order=page.locator('[data-trade-seller="egypt"][data-trade-branch="material"][data-trade-id="water-control"]');
 assert.match(await order.innerText(),/Negotiated purchase · 38¤ \/ 3m/);
 assert.equal(await order.isDisabled(),false);
 await order.click();
 assert.match(await page.locator('.inspector').innerText(),/Water Management.*3 months/s);
 await page.locator('#lang').click();
 assert.match(await page.locator('.inspector').innerText(),/水利管理.*3个月/s);
 await page.setViewportSize({width:390,height:844});
 assert.match(await order.innerText(),/议价购入 · 38¤ \/ 3月/);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),true,'The negotiated price must fit the phone layout');
 await page.locator('#step').click();await page.locator('#step').click();
 assert.match(await page.locator('.inspector').innerText(),/水利管理.*1个月/s);
 await page.locator('#step').click();
 assert.match(await page.locator('[data-research="water-control"]').innerText(),/已掌握/);
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({months:3,price:38,language:'en+zh',errors,missing}));
}finally{await browser.close()}
