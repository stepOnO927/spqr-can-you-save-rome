import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {newGrandGame} from '../engine.js';

const root=resolve(import.meta.dirname,'..');
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
try{
 for(const width of [1440,390])for(const bridge of [false,true]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[],missing=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host==='spqr.test')missing.push(`${response.status()} ${response.url()}`)});
  await page.route('http://spqr.test/**',async route=>{
   const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
   if(!file.startsWith(root+sep))return route.abort();
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
  const game=newGrandGame('caesar'),unit=game.armies.find(army=>army.id==='xiii');
  unit.region='t060';
  for(const id of ['t060','t052'])game.regions.find(site=>site.id===id).owner='caesar';
  if(bridge)game.regions.find(site=>site.id==='t052').buildings.push('bridge');
  await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
  await page.locator('#start-overlay').waitFor({state:'visible'});
  await page.locator('#upload-save-file').setInputFiles({name:'sicoris.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(game))});
  await page.locator('#start-overlay').waitFor({state:'hidden'});
  await page.locator('[data-army="xiii"]').first().evaluate(element=>element.click());
  await page.locator('#lab-orders select').selectOption('t052');
  assert.match(await page.locator('.route-breakdown').innerText(),new RegExp(`Ilerda · ${bridge?1:2} months`));
  assert.match(await page.locator('.route-breakdown').innerText(),/River crossing: a bridge at either end can remove up to 1 month of delay/);
  await page.locator('#language').click();
  assert.match(await page.locator('.route-breakdown').innerText(),new RegExp(`伊莱尔达 · ${bridge?1:2}月`));
  assert.match(await page.locator('.route-breakdown').innerText(),/河道渡口：两端建桥可减少最多1个月延误/);
  await page.locator('#lab-orders button').click();
  assert.match(await page.locator('#command-detail').innerText(),/伊莱尔达/);
  assert.deepEqual(errors,[]);
  assert.deepEqual(missing,[]);
  console.log(JSON.stringify({width,bridge,months:bridge?1:2,bilingual:true,pageErrors:errors.length,missing:missing.length}));
  await page.close();
 }
}finally{await browser.close()}
