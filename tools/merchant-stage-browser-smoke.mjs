// Issue a real player merchant order in the atlas, reload it and watch cargo depart.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';
import {newGrandGame,tick} from '../engine.js';
import {researchInnovation,adoptIdea} from '../development.js';
const base=process.env.SPQR_PREVIEW_URL||'http://spqr.test/';
const coordinated=process.argv.includes('--coordinated');

const root=resolve(import.meta.dirname,'..');
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host===new URL(base).host)missing.push(`${response.status()} ${response.url()}`)});
const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
const advance=async()=>{const before=await page.locator('#turn-date').innerText();await page.locator('#advance').click();await page.waitForFunction(value=>document.querySelector('#turn-date')?.innerText!==value,before)};
try{
 await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto(new URL('map-lab/',base).href,{waitUntil:'domcontentloaded',timeout:90000});
 const fixture=newGrandGame('senate');fixture.seed=14;fixture.naval.pirates=[];fixture.wars=[];fixture.factions.senate.treasury=200;
 if(coordinated){
  // Use paid technology in the opening trade fixture, before any vessels are leased out.
  const paid=newGrandGame('senate');paid.seed=101;
  assert.ok(researchInnovation(paid,'senate','idea','fleet-coordination').ok);
  for(let i=0;i<4;i++)tick(paid);
  assert.ok(adoptIdea(paid,'senate','fleet-coordination').ok);
  tick(paid);tick(paid);
  fixture.development.senate=paid.development.senate;
 }
 fixture.naval.fleets.find(f=>f.id==='market-africa').supply=27;
 fixture.naval.fleets.find(f=>f.id==='egypt-grain').ships.merchant=0;
 for(const route of fixture.naval.routes)if(route.id!=='aegean-textiles')route.pausedBy=[fixture.regions.find(r=>r.id===route.from).owner];
 await page.locator('#upload-save-file').setInputFiles({name:'merchant-stage.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))});
 await page.locator('#naval').click();await page.locator('[data-naval-tab="fleets"]').click();
 const merchantOrders=await page.locator('[data-order-kind="market-africa"] option').evaluateAll(options=>options.map(option=>option.value));
 assert.equal(await page.locator('[data-order-kind="market-africa"]').inputValue(),'freight','merchant fleets should start with a usable commercial order');
 assert.ok(['patrol','escort','blockade','raid'].every(kind=>!merchantOrders.includes(kind)),'merchant fleets must not offer warship-only orders');
 assert.equal(await page.locator('[data-order-kind="senate-adriatic"]').inputValue(),'patrol','the warship squadron keeps its patrol default');
 await page.locator('[data-order-kind="market-africa"]').selectOption('freight');
 assert.match(await page.locator('[data-recon-risk="market-africa"]').innerText(),/Staging does not guarantee a sale/);
 await page.locator('[data-order-kind="market-africa"]').selectOption('recon');
 assert.match(await page.locator('[data-recon-risk="market-africa"]').innerText(),/Naval scouts may miss contacts/);
 await page.locator('[data-order-kind="market-africa"]').selectOption('freight');
 await page.locator('[data-order-target="market-africa"]').selectOption('aegean-textiles');
 const stores=page.locator('[data-sea-risk="market-africa"]');
 assert.match(await stores.innerText(),coordinated?/27 .*minimum 25, monthly use 5/:/27 .*minimum 32, monthly use 8. Short by 5/);
 await page.locator('#language').click();
 await page.locator('[data-order-target="market-africa"]').selectOption('aegean-textiles');
 assert.match(await stores.innerText(),coordinated?/最低 25，每月消耗 5/:/最低 32，每月消耗 8。还缺 5/);
 await page.locator('#language').click();
 await page.locator('[data-order-target="market-africa"]').selectOption('aegean-textiles');
 await page.locator('[data-order="market-africa"]').click();
 if(!coordinated){
  await page.locator('#save').click();
  assert.equal((await saved()).naval.fleets.find(f=>f.id==='market-africa').port,'africa');
  fixture.naval.fleets.find(f=>f.id==='market-africa').supply=100;
  await page.locator('#upload-save-file').setInputFiles({name:'restocked.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))});
  await page.locator('#naval').click();await page.locator('[data-naval-tab="fleets"]').click();
  await page.locator('[data-order-target="market-africa"]').selectOption('aegean-textiles');
  await page.locator('[data-order="market-africa"]').click();
 }
 await page.locator('#save').click();let state=await saved(),fleet=state.naval.fleets.find(f=>f.id==='market-africa');
 assert.equal(fleet.order?.kind,'freight');assert.equal(fleet.port,null);assert.equal(state.naval.voyages.some(v=>v.routeId==='aegean-textiles'),false);
 await page.locator('[data-naval-tab="trade"]').click();assert.match(await page.locator('.naval-content').innerText(),/Your merchant vessels are sailing to the departure harbor/);
 await page.locator('#language').click();assert.match(await page.locator('.naval-content').innerText(),/己方商船正驶向出发港/);
 await page.locator('[data-naval-tab="fleets"]').click();assert.match(await page.locator('.naval-content').innerText(),/调往亚历山大里亚/);
 assert.equal(await page.locator('[data-order-kind="market-africa"]').inputValue(),'freight');
 assert.match(await page.locator('[data-order-kind="market-africa"] option').first().innerText(),/调商船赴商路/);
 await page.locator('#language').click();
 await advance();await page.locator('#save').click();state=await saved();fleet=state.naval.fleets.find(f=>f.id==='market-africa');
 assert.equal(fleet.port,null);assert.equal(fleet.zone,'central');assert.equal(fleet.supply,coordinated?22:92);assert.equal(state.naval.voyages.some(v=>v.routeId==='aegean-textiles'),false);
 await page.locator('#load').click();await page.locator('#save').click();state=await saved();assert.equal(state.naval.fleets.find(f=>f.id==='market-africa').order?.kind,'freight');
 for(let i=0;i<4&&!state.naval.voyages.some(v=>v.routeId==='aegean-textiles');i++){await advance();await page.locator('#save').click();state=await saved()}
 assert.equal(state.naval.voyages.find(v=>v.routeId==='aegean-textiles')?.vesselOwner,'senate');
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({coordinated,route:'aegean-textiles',month:state.month,voyage:true,reloaded:true,errors,missing}));
}finally{await browser.close()}
