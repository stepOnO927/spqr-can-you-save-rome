import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host==='spqr.test')missing.push(`${response.status()} ${response.url()}`)});
try{
 await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname;
  const file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.json':'application/json'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto('http://spqr.test/',{waitUntil:'domcontentloaded'});
 await page.evaluate(async()=>{
  const {newGrandGame}=await import('/engine.js?v=329');
  const {stageHandoff}=await import('/view-handoff.js');
  const state=newGrandGame('senate');state.wars=[];state.naval.pirates=[];
  state.armies.find(unit=>unit.id==='italy').region='italiaS';
  stageHandoff(sessionStorage,state,'campaign');
 });
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('[data-tab="military"]').click();
 await page.locator('[data-select-army="italy"]').click();
 await page.locator('#order').click();
 await page.evaluate(()=>{const select=document.querySelector('#region-choice');select.value='anatolia';select.dispatchEvent(new Event('change',{bubbles:true}))});
 await page.locator('#open-atlas').click();
 await page.locator('.grand-site').first().waitFor();
 const snapshot=async()=>{await page.locator('#save').click();return page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')))};
 const first=await snapshot();
 assert.deepEqual(first.armies.find(unit=>unit.id==='italy').move.path.map(step=>step.id),['anatolia']);
 assert.equal(first.armies.find(unit=>unit.id==='italy').move.to,'t082');
 assert.equal(first.naval.fleets.find(fleet=>fleet.id==='senate-adriatic').order?.kind,'transport');
 await page.locator('#language').click();
 assert.equal(await page.locator('html').getAttribute('lang'),'zh-CN');
 await page.locator('#load').click();
 for(let month=0;month<2;month++)await page.locator('#advance').click();
 const second=await snapshot();
 assert.equal(second.armies.find(unit=>unit.id==='italy').region,'t082');
 assert.equal(second.armies.find(unit=>unit.id==='italy').move?.to,'anatolia');
 assert.equal(second.armies.find(unit=>unit.id==='italy').move?.transportFleetId,'senate-adriatic');
 for(let month=0;month<4;month++)await page.locator('#advance').click();
 const landed=await snapshot();
 assert.equal(landed.armies.find(unit=>unit.id==='italy').region,'anatolia');
 assert.equal(landed.armies.find(unit=>unit.id==='italy').move,null);
 assert.equal(landed.naval.fleets.find(fleet=>fleet.id==='senate-adriatic').port,'anatolia');
 await page.evaluate(async()=>{
  const {newGrandGame}=await import('/engine.js?v=329');
  const {stageHandoff}=await import('/view-handoff.js');
  const state=newGrandGame('senate');state.wars=[];state.naval.pirates=[];
  state.armies.find(unit=>unit.id==='italy').region='italiaS';
  localStorage.setItem('spqr-lang','zh');
  stageHandoff(sessionStorage,state,'atlas');
 });
 await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
 await page.locator('.grand-site').first().waitFor();
 await page.locator('[data-army="italy"]').evaluate(element=>element.click());
 const preview=async()=>page.evaluate(()=>{
  const select=document.querySelector('#lab-orders select');select.value='anatolia';select.dispatchEvent(new Event('change',{bubbles:true}));
  return document.querySelector('.preview-detail')?.textContent||'';
 });
 assert.match(await preview(),/海运2段，预计16国库/);
 await page.locator('#language').click();
 await page.locator('[data-army="italy"]').evaluate(element=>element.click());
 assert.match(await preview(),/2 sea crossings: 16 treasury total/);
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log('Two-sea relay browser smoke passed: paid order, Chinese reload, both crossings, fleet landing and bilingual cost preview');
}finally{await browser.close()}
