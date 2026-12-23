import {newGrandGame,tick,upgradeSave} from '../engine.js';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&response.url().startsWith(process.env.SPQR_PREVIEW_URL||'http://spqr.test/'))missing.push(response.url())});
try{
 if(!process.env.SPQR_PREVIEW_URL)await page.route('https://**/*',route=>route.abort());
 await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 const base=process.env.SPQR_PREVIEW_URL||'http://spqr.test/';
 const el=q=>page.locator(q);
 let s=newGrandGame('parthia');
 s.seed=49049;
 for(let i=1;i<=12;i++){
  tick(s);
  if(i===6)s=upgradeSave(JSON.parse(JSON.stringify(s)));
 }
 assert.equal(s.factions.caesar.tax,'normal');
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','en'));
 await page.goto(new URL('map-lab/',base).href,{waitUntil:'domcontentloaded',timeout:75000});
 await el('#upload-save-file').setInputFiles({name:'payroll.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(s))});
 await el('#start-overlay').waitFor({state:'hidden'});
 const balances=[];
 for(let i=13;i<=17;i++){
  if(i===14)await el('#language').click();
  await el('#advance').click();
  await el('#save').click();
  const {factions,aiWarTaxDates}=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
  assert.equal(factions.caesar.tax,i<16?'high':'normal');
  assert.equal(factions.parthia.tax,s.factions.parthia.tax);
  assert.ok(Number.isFinite(aiWarTaxDates.caesar));
  balances.push(factions.caesar.treasury);
  if(i===13||i===15)await el('#load').click();
 }
 assert.deepEqual(balances,[0,1,2,3,0]);
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({base,seed:49049,balances,reloads:2,errors,missing}));
}finally{await browser.close()}
