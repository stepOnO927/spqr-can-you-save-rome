import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {newGrandGame} from '../engine.js';

const base=process.env.SPQR_PREVIEW_URL||'http://spqr.test';
const root=resolve(import.meta.dirname,'..');
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
try{
 for(const width of [1440,390])for(const language of ['en','zh'])for(const surface of ['campaign','atlas']){
  const state=newGrandGame('senate');
  state.regions.find(site=>site.id==='roma').buildings.push('armory','training-camp');
  state.regions.find(site=>site.id==='cisalpine').buildings.push('armory','training-camp');
  state.factions.senate.treasury=21;
  const context=await browser.newContext({viewport:{width,height:900}}),errors=[],missing=[];
  await context.addInitScript(({state,language,surface})=>{
   localStorage.setItem('spqr-lang',language);
   sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:surface,state}));
  },{state,language,surface});
  await context.route('http://spqr.test/**',async route=>{
   const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
   if(!file.startsWith(root+sep))return route.abort();
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
  const page=await context.newPage();
  page.setDefaultTimeout(90000);
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).origin===base)missing.push(`${response.status()} ${response.url()}`)});
  await page.goto(base+(surface==='atlas'?'/map-lab/':'/'),{waitUntil:'domcontentloaded'});
  const enemy=surface==='atlas'?page.locator('#command-detail'):page.locator('.inspector');
  if(surface==='atlas'){
   const site=page.locator('.grand-site[data-site="cisalpine"]').first();
   await site.waitFor({state:'attached'});
   await site.evaluate(element=>element.click());
  }else await page.locator('#region-choice').evaluate(element=>{element.value='cisalpine';element.dispatchEvent(new Event('change',{bubbles:true}))});
  const unavailable=await enemy.innerText();
  assert.match(unavailable,language==='zh'?/仅可在己方控制的战区征召/:/Recruit only in a theater you control/);
  assert.doesNotMatch(unavailable,/21国库|21¤|21 treasury|Starting morale|新军初始士气/);
  if(surface==='atlas'){
   const site=page.locator('.grand-site[data-site="roma"]').first();await site.waitFor();await site.evaluate(element=>element.click());
  }else{
   await page.locator('#region-choice').evaluate(element=>{element.value='roma';element.dispatchEvent(new Event('change',{bubbles:true}))});
  }
  const button=page.locator(surface==='atlas'?'#recruit-region':'#recruit');
  await button.waitFor();
  assert.equal(await button.isDisabled(),false,`${surface} must allow the discounted 21-treasury order`);
  const detail=surface==='atlas'?page.locator('#command-detail'):page.locator('.inspector');
  const price=surface==='atlas'?await page.locator('#command-detail .battle-note').first().innerText():await button.innerText();
  assert.match(price,language==='zh'?/21国库|21¤/:/21 treasury|21¤/);
  const before=await detail.innerText();
  assert.match(before,language==='zh'?/新军初始士气 62 .*当地训练 \+4/:/Starting morale 62 .*local training \+4/);
  assert.match(before,language==='zh'?/2\.5粮食消耗/:/2\.5 food consumption/);
  assert.doesNotMatch(before,/\$\{quote\./);
  await button.click();
  await button.waitFor({state:'visible'});
  assert.equal(await button.isDisabled(),true,'the spent 21 treasury must disable another order');
  const newArmy=page.locator('[data-army^="levy"]').first();await newArmy.waitFor();
  await newArmy.evaluate(element=>element.dispatchEvent(new MouseEvent('click',{bubbles:true})));
  assert.match(await detail.innerText(),language==='zh'?/士气[^\d]{0,30}62|62[^\d]{0,30}士气/:/Morale[^\d]{0,30}62|62[^\d]{0,30}Morale/,'the real UI should show 62 morale for a local camp recruit');
  assert.deepEqual(errors,[]);
  assert.deepEqual(missing,[]);
  console.log(JSON.stringify({surface,width,language,cost:21,recruitMorale:62,recurringWarning:true,discountedOrder:true,pageErrors:0,missing:0}));
  await context.close();
 }
}finally{await browser.close()}
