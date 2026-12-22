import {newGrandGame} from '../engine.js';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs','adviser');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&response.url().startsWith(process.env.SPQR_PREVIEW_URL||'http://spqr.test/'))missing.push(response.url())});
try{
 await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 const base=process.env.SPQR_PREVIEW_URL||'http://spqr.test/';
 const el=q=>page.locator(q),appoint=el('[data-recruit-figure="cato"]'),release=el('[data-release-figure="cato"]');
 const load=async(selector,s)=>el(selector).setInputFiles({name:'rome.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(s))});
 const save=async()=>{
  await el('#new').click();
  page.once('dialog',d=>d.accept('1'));
  await el('.setup-saves [data-slot="save"]').click();
  return page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 };
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','en'));
 await page.goto(base,{waitUntil:'domcontentloaded',timeout:75000});
 await load('#entry-file',newGrandGame('senate'));
 await el('[data-tab="development"]').click();
 await appoint.click();
 for(let i=0;i<2;i++)await el('#step').click();
 await el('[data-tab="development"]').click();
 assert.match(await release.innerText(),/release adviser/i);
 assert.match(await el('.dev-figures').innerText(),/Post held by another adviser/);
 page.once('dialog',d=>d.dismiss());
 await release.click();
 assert.equal(await release.count(),1);
 const active=await save();
 assert.equal(active.greatFigures.assignments.senate.statesman,'cato');
 await el('[data-tab="development"]').click();
 page.once('dialog',d=>d.accept());
 await release.click();
 assert.equal(await appoint.isEnabled(),true);
 const after=await save();
 assert.equal(after.greatFigures.assignments.senate.statesman,undefined);
 assert.equal(after.factions.senate.treasury,active.factions.senate.treasury);
 console.log('Main appointment, refusal, release and save passed');
 active.world.characters.cato.missing=true;
 await page.evaluate(()=>{localStorage.clear();sessionStorage.clear()});
 await page.goto(new URL('map-lab/',base).href,{waitUntil:'domcontentloaded',timeout:75000});
 await load('#upload-save-file',active);
 await el('#start-overlay').waitFor({state:'hidden'});
 await el('#development').click();
 await el('#language').click();
 assert.match(await release.innerText(),/解除任命/);
 assert.match(await el('.dev-figures').innerText(),/保留职位/);
 page.once('dialog',d=>d.accept());
 await release.click();
 assert.equal(await appoint.isDisabled(),true);
 await el('#save').click();
 const atlas=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(atlas.greatFigures.assignments.senate.statesman,undefined);
 assert.equal(atlas.world.characters.cato.missing,true);
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log('Atlas suspended post release and save passed',base);
}finally{await browser.close()}
