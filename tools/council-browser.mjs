import {newGrandGame} from '../engine.js';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs','war-council');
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
 const s=newGrandGame('senate');s.difficulty='standard';
 const base=process.env.SPQR_PREVIEW_URL||'http://spqr.test/';
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','en'));
 await page.goto(base,{waitUntil:'domcontentloaded',timeout:65000});
 const el=selector=>page.locator(selector);
 await el('#entry-file').setInputFiles({name:'senate.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(s))});
 await el('[data-tab="military"]').click();
 await el('[data-select-army="italy"]').click();
 await el('#order').click();
 const picker=el('#march-destination'),mark=el('[data-review="mark"]');
 await picker.selectOption('cisalpine');
 const review=await el('.march-review').innerText();
 assert.match(review,/War Council advice/i);
 assert.match(review,/5,200/);
 await mark.click();
 assert.equal(await mark.getAttribute('aria-pressed'),'true');
 await el('[data-review="cancel"]').click();
 assert.match(await picker.locator('option[value="cisalpine"]').innerText(),/Recon/);
 assert.equal(await page.evaluate(()=>document.activeElement.id),'march-destination');
 await el('#lang').click();
 await picker.selectOption('cisalpine');
 assert.match(await el('.march-review').innerText(),/军议建议/);
 assert.match(await mark.innerText(),/取消侦察标记/);
 await mark.click();
 assert.equal(await mark.getAttribute('aria-pressed'),'false');
 await mark.click();
 await page.screenshot({path:resolve(output,'council.png')});
 await el('[data-review="scouts"]').click();
 await el('#new').click();
 page.once('dialog',dialog=>dialog.accept('1'));
 await el('.setup-saves [data-slot="save"]').click();
 const saved=JSON.parse(await page.evaluate(()=>localStorage.getItem('spqr-save-1')));
 assert.ok(saved.warCouncilMarks.some(m=>m.regionId==='cisalpine'&&m.owner==='senate'));
 assert.ok(saved.armies.find(a=>a.id==='italy').reconPending);
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log('Senate bilingual council, cancellation, marking and scout save passed',base);
}finally{await browser.close()}
