import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';
import {newGrandGame} from '../engine.js';

const root=resolve(import.meta.dirname,'..');
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 for(const width of [1440,390]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[],missing=[];
  const clickHud=async selector=>{if(width<700&&!await page.locator(selector).isVisible())await page.locator('#mobile-menu').click();await page.locator(selector).click()};
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host==='spqr.test')missing.push(`${response.status()} ${response.url()}`)});
  await page.route('http://spqr.test/**',async route=>{
   const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
   if(!file.startsWith(root+sep)){await route.abort();return}
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
  await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
  const initial=newGrandGame('caesar');
  initial.factions.caesar.treasury=1000;
  initial.development.caesar.knownMaterial.push('metal-extraction');
  initial.development.caesar.materials.stone=20;
  initial.development.caesar.materials.timber=20;
  const woodBefore=initial.development.caesar.materials.timber;
  const metalBefore=initial.development.caesar.materials.metal;
  await page.locator('#upload-save-file').setInputFiles({name:'bibracte-resources.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(initial))});
  await page.locator('#start-overlay').waitFor({state:'hidden'});
  for(let i=0;i<3;i++)await page.locator('#zoom-out').click();
  await page.locator('.grand-site[data-site="t033"]').first().waitFor({state:'attached'});
  await page.locator('.grand-site[data-site="t033"]').first().evaluate(element=>element.click());
  const mine=page.locator('.dev-build-row').filter({has:page.locator('button[data-build="mine"]')});
  assert.equal(await mine.locator('button').isEnabled(),true);
  assert.match(await page.locator('.dev-construction').innerText(),/Mine labor/);
  await page.locator('#language').click();
  assert.match(await page.locator('.dev-construction').innerText(),/矿场劳力/);
  await mine.locator('button').click();
  for(let turn=0;turn<6;turn++){
   const date=await page.locator('#turn-date').innerText();
   await page.locator('#advance').click();
   await page.waitForFunction(previous=>document.querySelector('#turn-date')?.innerText!==previous,date);
  }
  await clickHud('#save');
  const saved=JSON.parse(await page.evaluate(()=>localStorage.getItem('spqr-save-1')));
  const bibracte=saved.regions.find(site=>site.id==='t033');
  assert.equal(bibracte.resource,'timber');assert.equal(bibracte.metalDeposit,true);
  assert.ok(bibracte.buildings.includes('mine'));
  assert.ok(saved.development.caesar.materials.timber>=woodBefore+8);
  assert.ok(saved.development.caesar.materials.metal>=metalBefore+2);
  await clickHud('#load');
  await page.locator('.grand-site[data-site="t033"]').first().evaluate(element=>element.click());
  assert.match(await page.locator('.dev-construction').innerText(),/当前金属产量 2\/月/);
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  console.log(JSON.stringify({width,site:'Bibracte',timber:saved.development.caesar.materials.timber,metal:saved.development.caesar.materials.metal,bilingual:true,saved:true,errors:errors.length,missing:missing.length}));
  await page.close();
 }
}finally{await browser.close()}
