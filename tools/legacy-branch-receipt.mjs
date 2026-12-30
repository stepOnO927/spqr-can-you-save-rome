// End two branches from the same slot, in the same month, on both campaign surfaces.
import {newGrandGame} from '../engine.js';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const base='http://spqr.test';
const browser=await chromium.launch({headless:true,chromiumSandbox:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}});
const errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host===new URL(base).host)missing.push(`${response.status()} ${response.url()}`)});
try{
 await page.route('**/*',route=>route.abort());
 await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep)){await route.abort();return}
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 page.on('dialog',dialog=>dialog.accept('1'));
 for(const atlas of [false,true]){
  console.log('Testing',atlas?'atlas':'classic');
  const state=newGrandGame('senate');
  state.year=-48;state.month=1;
  const profile=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-legacy-profile-v1')));
  const visit=async (region,campaign=state)=>{
   if(region==='roma'){
    await page.goto(new URL(atlas?'/map-lab/':'/',base).href,{waitUntil:'domcontentloaded',timeout:90000});
    if(atlas)await page.locator('#ending-load, #start-free:visible, #load:visible').first().waitFor({timeout:90000});
    if(atlas&&await page.locator('#start-free').isVisible())await page.locator('#start-free').click();
   }
   if(region)state.campaignEvents=[{type:'control',year:-48,month:1,regionId:region,previousOwner:'caesar',newOwner:'senate'}];
   await page.evaluate(value=>localStorage.setItem('spqr-save-1',JSON.stringify(value)),campaign);
   if(await page.locator('#ending-load').isVisible()){
    await page.locator('#ending-slot').selectOption('3');
    await page.locator('#ending-load').click();
    assert.ok((await page.locator('#ending-load-feedback').innerText()).trim());
    await page.locator('#ending-slot').selectOption('1');
    await page.locator('#ending-load').click({timeout:120000});
   }else await page.locator(atlas?'#load':'#entry-load').click({timeout:120000});
   assert.equal(await page.locator('.campaign-receipt').count(),0);
   assert.equal(await page.locator('.ending-achievements').count(),0);
   await page.locator('#end-campaign').click({timeout:120000});
   const receipt=page.locator('.campaign-receipt');
   await receipt.waitFor({state:'visible'});
   console.log(region,await receipt.innerText());
   return receipt;
  };
  const receipt=await visit('roma');
  const recorded=await profile();
  const own=recorded.archive.find(entry=>entry.id===state.legacyRunId);
  assert.equal(own.chronicle[0].region,'roma');
  const awards=recorded.achievements.filter(a=>a.runId===state.legacyRunId);
  assert.ok(awards.length);
  const amount=awards.reduce((n,item)=>n+item.coins,0);
  assert.ok((await receipt.innerText()).includes(String(amount)));
  const other=await visit('narbo');
  assert.match(await other.innerText(),/Another ending|另一个结局/);
  await page.locator('#ending-language').click({timeout:120000});
  assert.match(await other.innerText(),/Another ending|另一个结局/);
  const after=await profile();
  assert.equal(after.coins,recorded.coins);
  assert.deepEqual(after.achievements,recorded.achievements);
  const opening=newGrandGame('senate');
  const immediate=await visit(null,opening);
  assert.doesNotMatch(await page.locator('.campaign-ending').innerText(),/Forty Standards|四十面军旗/);
  const retired=await profile();
  assert.ok(retired.archive.some(row=>row.id===opening.legacyRunId));
  assert.equal(retired.coins,recorded.coins);
  assert.deepEqual(retired.achievements,recorded.achievements);
  assert.match(await immediate.innerText(),/0/);
  console.log('Immediate retirement paid no Laurels');
  assert.deepEqual(after.archive,recorded.archive);
  console.log(atlas?'atlas':'classic',amount,'credited once, original chronicle retained');
 }
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
}finally{await browser.close()}
