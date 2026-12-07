import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';
import {newGrandGame,nationalBudget} from '../engine.js';

const root=resolve(import.meta.dirname,'..');
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 for(const width of [1440,390,320]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[],missing=[];
  const clickHud=async selector=>{if(width<700&&!await page.locator(selector).isVisible())await page.locator('#mobile-menu').click();await page.locator(selector).click()};
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host==='spqr.test')missing.push(`${response.status()} ${response.url()}`)});
  await page.route('http://spqr.test/**',async route=>{
   const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
   if(!file.startsWith(root+sep))return route.abort();
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
  await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
  await page.locator('#start-overlay').waitFor({state:'visible'});
  const game=newGrandGame('egypt');
  game.regions.find(region=>region.id==='t111').buildings.push('irrigation');
  game.factions.egypt.treasury=30;
  assert.equal(nationalBudget(game,'egypt').projectedNet,0);
  await page.locator('#upload-save-file').setInputFiles({name:'egypt-budget.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(game))});
  await page.locator('#start-overlay').waitFor({state:'hidden'});
  await clickHud('#factions');
  await page.locator('.faction-directory [data-faction="egypt"]').click();
  await page.locator('#focus-faction').click();
  await page.locator('.grand-site[data-site="t112"]').first().evaluate(element=>element.click());
  const row=page.locator('.dev-build-row').filter({has:page.locator('[data-build="irrigation"]')});
  assert.match(await row.innerText(),/0 → -1¤ · After the construction fee, about 8 months until funds run out/);
  await clickHud('#save');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')).factions.egypt.treasury),30,'opening a forecast must not spend treasury');
  await clickHud('#language');
  assert.match(await row.innerText(),/0 → -1¤ · 扣除建造费后，按此收支约 8个月后国库耗尽/);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'the construction forecast must fit the viewport');
  await row.locator('[data-build="irrigation"]').click();
  await clickHud('#save');
  const bought=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
  assert.equal(bought.factions.egypt.treasury,8);
  assert.equal(bought.regions.find(region=>region.id==='t112').construction?.buildingId,'irrigation');
  await clickHud('#advance');
  await clickHud('#load');
  await clickHud('#save');
  const restored=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
  assert.equal(restored.factions.egypt.treasury,8);
  assert.equal(restored.regions.find(region=>region.id==='t112').construction?.buildingId,'irrigation');
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  console.log(JSON.stringify({width,forecast:true,purchase:true,saveReload:true,errors:errors.length,missing:missing.length}));
  await page.close();
 }
}finally{await browser.close()}
