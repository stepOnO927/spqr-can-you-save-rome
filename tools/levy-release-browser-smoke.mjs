import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {newGrandGame,nationalBudget} from '../engine.js';

const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const browser=await chromium.launch({headless:true,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"],executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 for(const language of ['en','zh']){
  const state=newGrandGame('caesar');state.wars=[];
  const unit=state.armies.find(a=>a.owner==='caesar');
  const context=await browser.newContext({viewport:{width:1440,height:900}}),errors=[];
  if(!process.env.SPQR_PREVIEW_URL)await context.route('**/*',async route=>{
   const url=new URL(route.request().url());if(url.protocol==='blob:')return route.continue();if(url.hostname!=='spqr.test')return route.abort();
   const filename=url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname,file=resolve(root,'.'+filename);
   if(!file.startsWith(root+sep))return route.abort();
   const type={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:type,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
  const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));
  await page.goto(new URL('map-lab/',process.env.SPQR_PREVIEW_URL||'http://spqr.test/').href,{waitUntil:'domcontentloaded',timeout:90000});
  await page.locator('#upload-save-file').setInputFiles({name:'peace.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(state))});
  if(language==='zh')await page.locator('#language').click();
  await page.locator(`[data-army="${unit.id}"]`).first().evaluate(element=>element.click());
  const release=page.locator('#release-levies');
  await release.waitFor();
  assert.match(await release.innerText(),language==='zh'?/退役部分兵员/:/RELEASE LEVIES/);
  await release.click();
  assert.match(await page.locator('#release-feedback').innerText(),language==='zh'?/重新征召/:/remobilization/);
  assert.match(await page.locator('#release-feedback').innerText(),language==='zh'?/国库净收支 -?\d+ → -?\d+，粮食净收支 -?\d+ → -?\d+/:/treasury -?\d+ → -?\d+, food -?\d+ → -?\d+/);
  const preview=await page.locator('#release-feedback').innerText();
  await page.locator('#release-feedback button').click();
  const remaining=(unit.men-3000).toLocaleString('en-US');
  await page.locator('#selection-detail').filter({hasText:remaining}).waitFor();
  assert.deepEqual(errors,[]);
  await page.locator('#save').click();
  await page.locator('#load').click();
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
  const before=nationalBudget(state,state.player),after=nationalBudget(saved,saved.player);
  for(const key of ['projectedNet','foodNet'])assert.ok(preview.includes(before[key]+' → '+after[key]),key);
  await page.locator(`[data-army="${unit.id}"]`).first().evaluate(element=>element.click());
  await page.locator('#selection-detail').filter({hasText:remaining}).waitFor();
  assert.equal(saved.armies.find(a=>a.id===unit.id).men,unit.men-3000);
  assert.deepEqual(errors,[]);
  await context.close();
 }
 console.log('Peacetime levy release works in the atlas in English and Chinese.');
}finally{await browser.close()}
