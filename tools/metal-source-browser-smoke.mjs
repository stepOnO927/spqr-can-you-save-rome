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
  await page.locator('#upload-save-file').setInputFiles({name:'aquileia-metal-trade.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(initial))});
  await page.locator('#start-overlay').waitFor({state:'hidden'});
  await page.locator('.grand-site[data-site="t003"]').first().waitFor({state:'attached'});
  await page.locator('.grand-site[data-site="t003"]').first().evaluate(element=>element.click());
  const mine=page.locator('.dev-build-row').filter({has:page.locator('button[data-build="mine"]')});
  assert.equal(await mine.locator('button').isEnabled(),false);
  assert.match(await mine.innerText(),/Unavailable: terrain/);
  await page.locator('#language').click();
  assert.doesNotMatch(await page.locator('.dev-construction').innerText(),/矿场劳力/);
  const translatedMine=page.locator('.dev-build-row').filter({has:page.locator('button[data-build="mine"]')});
  assert.equal(await translatedMine.locator('button').isEnabled(),false);
  assert.match(await translatedMine.innerText(),/地形不适合/);
  await clickHud('#save');
  const saved=JSON.parse(await page.evaluate(()=>localStorage.getItem('spqr-save-1')));
  assert.notEqual(saved.regions.find(site=>site.id==='t003').resource,'metal');
  assert.ok(!saved.regions.find(site=>site.id==='t003').buildings.includes('mine'));
  await clickHud('#load');
  await page.locator('.grand-site[data-site="t003"]').first().evaluate(element=>element.click());
  assert.equal(await page.locator('.dev-build-row').filter({has:page.locator('button[data-build="mine"]')}).locator('button').isEnabled(),false);
  const parthia=newGrandGame('parthia');
  parthia.factions.parthia.treasury=1000;
  parthia.development.parthia.knownMaterial.push('metal-extraction');
  parthia.development.parthia.materials.stone=20;
  parthia.development.parthia.materials.timber=20;
  await page.locator('#upload-save-file').setInputFiles({name:'ecbatana-resource.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(parthia))});
  await page.locator('#reset').click();
  await page.locator('.grand-site[data-site="t118"]').first().waitFor({state:'attached'});
  await page.locator('.grand-site[data-site="t118"]').first().evaluate(element=>element.click());
  const parthianMine=page.locator('.dev-build-row').filter({has:page.locator('button[data-build="mine"]')});
  assert.equal(await parthianMine.locator('button').isEnabled(),false);
  assert.match(await parthianMine.innerText(),/缺少矿藏/);
  await page.locator('#language').click();
  assert.match(await parthianMine.innerText(),/Unavailable: deposit/);
  await clickHud('#save');
  const parthianSave=JSON.parse(await page.evaluate(()=>localStorage.getItem('spqr-save-1')));
  assert.notEqual(parthianSave.regions.find(site=>site.id==='t118').resource,'metal');
  await clickHud('#load');
  await page.locator('.grand-site[data-site="t118"]').first().evaluate(element=>element.click());
  assert.equal(await page.locator('.dev-build-row').filter({has:page.locator('button[data-build="mine"]')}).locator('button').isEnabled(),false);
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  console.log(JSON.stringify({width,sites:['Aquileia','Ecbatana'],newMinesBarred:true,saved:true,bilingual:true,errors:errors.length,missing:missing.length}));
  await page.close();
 }
}finally{await browser.close()}
