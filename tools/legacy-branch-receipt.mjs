// End two branches from the same slot, in the same month, on both campaign surfaces.
import {newGrandGame} from '../engine.js';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const base=process.env.SPQR_PREVIEW_URL||'http://spqr.test';
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}});
const errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host===new URL(base).host)missing.push(`${response.status()} ${response.url()}`)});
try{
 if(base==='http://spqr.test')await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep)){await route.abort();return}
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 page.on('dialog',dialog=>dialog.accept('1'));
 for(const atlas of [false,true]){
  const state=newGrandGame('senate');
  state.year=-48;state.month=1;
  const profile=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-legacy-profile-v1')));
  const visit=async region=>{
   await page.goto(new URL(atlas?'/map-lab/':'/',base).href,{waitUntil:'domcontentloaded',timeout:90000});
   const start=page.locator(atlas?'#start-free':'#entry-continue');
   if(await start.isVisible())await start.click();
   state.campaignEvents=[{type:'control',year:-48,month:1,regionId:region,previousOwner:'caesar',newOwner:'senate'}];
   await page.evaluate(value=>localStorage.setItem('spqr-save-1',JSON.stringify(value)),state);
   await page.locator('#load').click({timeout:90000});
   assert.equal(await page.locator('.campaign-receipt').count(),0);
   assert.equal(await page.locator('.ending-achievements').count(),0);
   await page.locator('#end-campaign').click();
   const receipt=page.locator('.campaign-receipt');
   await receipt.waitFor({state:'visible'});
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
  await page.locator('#ending-language').click();
  assert.match(await other.innerText(),/Another ending|另一个结局/);
  const after=await profile();
  assert.equal(after.coins,recorded.coins);
  assert.deepEqual(after.achievements,recorded.achievements);
  assert.deepEqual(after.archive,recorded.archive);
  console.log(atlas?'atlas':'classic',amount,'credited once, original chronicle retained');
 }
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
}finally{await browser.close()}
