import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {newGrandGame} from '../engine.js';

const root=resolve(import.meta.dirname,'..');
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
try{
 for(const {width,lang} of [{width:1440,lang:'en'},{width:390,lang:'zh'}]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[],missing=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host==='spqr.test')missing.push(`${response.status()} ${response.url()}`)});
  await page.route('http://spqr.test/**',async route=>{
   const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
   if(!file.startsWith(root+sep))return route.abort();
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
  await page.addInitScript(language=>localStorage.setItem('spqr-lang',language),lang);
  const game=newGrandGame('senate');
  for(const id of ['t052','t060'])game.regions.find(region=>region.id===id).owner='caesar';
  await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
  await page.locator('#start-overlay').waitFor({state:'visible'});
  await page.locator('#upload-save-file').setInputFiles({name:'two-fronts.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(game))});
  await page.locator('#start-overlay').waitFor({state:'hidden'});
  await page.locator('[data-army="spain"]').first().evaluate(element=>element.click());
  const [ilerda,emporiae]=lang==='zh'?['伊莱尔达','恩波里埃']:['Ilerda','Emporiae'];
  assert.match(await page.locator('.recon-actions strong').innerText(),new RegExp(ilerda));
  await page.locator('#lab-orders select').selectOption('t060');
  assert.match(await page.locator('.recon-actions strong').innerText(),new RegExp(emporiae),'the military-recon card must follow the chosen target');
  assert.match(await page.locator('.war-council h3').innerText(),new RegExp(emporiae),'the war council must name the same target');
  assert.equal(await page.locator('#lab-orders select').inputValue(),'t060');
  assert.ok(await page.locator('#lab-orders select').evaluate(element=>element===document.activeElement),'keyboard focus must remain on the order selector');
  await page.locator('#lab-orders select').selectOption('t052');
  assert.match(await page.locator('.recon-actions strong').innerText(),new RegExp(ilerda));
  await page.locator('#lab-orders select').selectOption('t060');
  await page.locator('#send-scouts').click();
  await page.locator('#save').evaluate(element=>element.click());
  const pending=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')).armies.find(army=>army.id==='spain').reconPending);
  assert.equal(pending?.regionId,'t060','scouts must go to Emporiae, not the former card target');
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  console.log(JSON.stringify({width,lang,reconTarget:emporiae,scoutsSentTo:pending.regionId,pageErrors:errors.length,missingAssets:missing.length}));
  await page.close();
 }
}finally{await browser.close()}
