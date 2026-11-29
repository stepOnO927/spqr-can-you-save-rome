import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {newGrandGame,startConstruction,upgradeSave,region} from '../engine.js';
import {development,advanceDevelopment} from '../development.js';
import {urbanCapacity} from '../local-society.js';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const baseUrl=process.env.SPQR_SEWER_URL||'http://spqr.test/';
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const page=await browser.newPage({viewport:{width:Number(process.env.SPQR_SEWER_WIDTH||1365),height:850}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('dialog',dialog=>dialog.accept('1'));
if(baseUrl.startsWith('http://spqr.test/'))await page.route('http://spqr.test/**',async route=>{
 const url=new URL(route.request().url()),file=path.resolve(root,'.'+(url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname));
 if(!file.startsWith(root+path.sep))return route.abort();
 try{await route.fulfill({status:200,contentType:{'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'}[path.extname(file)]||'application/octet-stream',body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
});
try{
 const built=newGrandGame('egypt'),city=region(built,'egypt'),d=development(built,'egypt');
 built.wars=[];d.knownMaterial.push('sewer-improvement');d.materials.stone=20;d.materials.metal=20;built.factions.egypt.treasury=200;built.factions.egypt.food=100;
 assert.equal(startConstruction(built,'egypt','egypt','sewer').ok,true);
 for(let month=0;month<6;month++)advanceDevelopment(built);
 const oldLimit=Math.round(city.initialPopulation*1.1);
 assert.equal(urbanCapacity(city),oldLimit+17000);
 city.population=oldLimit-60;city.civicSatisfaction=80;
 const rural=region(built,'t111');rural.population=100000;rural.civicSatisfaction=20;
 for(const lang of ['en','zh']){
  const state=upgradeSave(structuredClone(built));
  await page.goto(baseUrl,{waitUntil:'domcontentloaded',timeout:60000});
  await page.evaluate(language=>localStorage.setItem('spqr-lang',language),lang);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('#entry-file').setInputFiles({name:`sewer-${lang}.json`,mimeType:'application/json',buffer:Buffer.from(JSON.stringify(state))});
  await page.locator('[data-tab="map"]').click();
  await page.locator('#region-choice').selectOption('egypt');
  const construction=page.locator('.dev-construction');
  assert.match(await construction.innerText(),lang==='zh'?/城市居民／容量: 93,440\/110,500/:/Urban residents \/ capacity: 93,440\/110,500/);
  assert.match(await construction.innerText(),lang==='zh'?/城市居民容量：在初始人口基础上 \+20%/:/Urban resident capacity: \+20% of starting population/);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'construction panel must not create horizontal overflow');
  await page.locator('#step').click();
  await page.locator('#new').click();
  await page.locator('[data-slot="save"]').click();
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
  assert.ok(region(saved,'egypt').population>oldLimit,'actual campaign month admits new residents beyond the ordinary city limit');
  assert.ok(region(saved,'t111').population<100000,'distressed neighboring residents moved through the actual monthly simulation');
  await page.locator('#new').click();
  await page.locator('[data-slot="load"]').click();
  await page.locator('#region-choice').selectOption('egypt');
  assert.match(await page.locator('.dev-construction').innerText(),lang==='zh'?/城市居民／容量: .*\/110,500/:/Urban residents \/ capacity: .*\/110,500/);
 }
 assert.deepEqual(errors,[]);
 console.log('Paid sewer capacity, real campaign migration, bilingual display and save reload passed.');
}finally{await browser.close()}
