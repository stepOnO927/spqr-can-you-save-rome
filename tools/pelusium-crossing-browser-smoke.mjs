// Issue a real Pelusium embarkation order through the atlas in both languages.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {newGrandGame} from '../engine.js';
import {portZone} from '../naval.js';

const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs','pelusium-crossing');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host==='spqr.test')missing.push(`${response.status()} ${response.url()}`)});
const saved=async()=>{await page.locator('#save').click();return page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')))};
try{
 await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
 const state=newGrandGame('egypt'),army=state.armies.find(a=>a.id==='egyptguard'),fleet=state.naval.fleets.find(f=>f.id==='egypt-grain');
 state.seed=2027;state.difficulty='standard';
 state.regions.find(r=>r.id==='t091').owner='egypt';
 army.region='t112';fleet.port='t112';fleet.zone=portZone('t112');fleet.ships.transport=2;
 await page.evaluate(save=>{localStorage.setItem('spqr-lang','en');localStorage.setItem('spqr-current-campaign-v1',JSON.stringify(save))},state);
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('.grand-site').first().waitFor({state:'attached'});
 await page.locator('#status').waitFor({state:'hidden',timeout:120000});
 await page.locator('[data-army="egyptguard"]').first().evaluate(element=>element.click());
 await page.locator('.reachable-destination').filter({hasText:'Halicarnassus'}).first().evaluate(element=>element.click());
 assert.match(await page.locator('.route-breakdown').innerText(),/Pelusium: the ancient Pelusiac mouth reached the sea/);
 assert.match(await page.locator('.route-breakdown').innerText(),/not a surveyed 49 BCE shoreline or landing capacity/);
 await page.screenshot({path:resolve(output,'pelusium-route-en-1440.png')});
 await page.locator('#language').click();
 assert.match(await page.locator('.route-breakdown').innerText(),/佩卢西乌姆：古代佩卢西亚克河口通海/);
 await page.setViewportSize({width:390,height:844});
 await page.locator('.route-breakdown').scrollIntoViewIfNeeded();
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth),false);
 await page.screenshot({path:resolve(output,'pelusium-route-zh-390.png')});
 await page.setViewportSize({width:1440,height:900});
 await page.locator('#language').click();
 await page.locator('#lab-orders button').click();
 let current=await saved();
 assert.equal(current.armies.find(a=>a.id==='egyptguard').move?.to,'t091');
 assert.equal(current.armies.find(a=>a.id==='egyptguard').move?.sea,true);
 assert.equal(current.naval.fleets.find(f=>f.id==='egypt-grain').order?.kind,'transport');
 await page.locator('#advance').click();
 current=await saved();
 assert.equal(current.armies.find(a=>a.id==='egyptguard').move?.sea,true);
 await page.locator('#load').click();
 for(let month=0;month<9;month++){
  const before=await page.locator('#turn-date').innerText();
  await page.locator('#advance').click();
  await page.waitForFunction(previous=>document.querySelector('#turn-date')?.innerText!==previous,before);
  current=await saved();
  if(current.armies.find(a=>a.id==='egyptguard').region==='t091')break;
 }
 assert.equal(current.armies.find(a=>a.id==='egyptguard').region,'t091');
 assert.equal(current.naval.fleets.find(f=>f.id==='egypt-grain').port,'t091');
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log('Pelusium atlas crossing passed: bilingual shoreline note, transport order, save reload and landing');
}finally{await browser.close()}
