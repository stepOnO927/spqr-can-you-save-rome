// A damaged city must survive Curia decisions, failed restores and canceled imports.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {PROFILE_KEY,exportProfile} from '../legacy/legacy-core.js';
const root=resolve(import.meta.dirname,'..');
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 for(const [lang,width] of [['zh',390],['en',1440]]){
 const context=await browser.newContext({viewport:{width,height:900}});
 const page=await context.newPage(),errors=[];
 page.setDefaultNavigationTimeout(90000);
 const pendingFonts=[];
 await context.route(/^https:\/\/fonts\.(?:googleapis|gstatic)\.com\//,route=>{pendingFonts.push(route)});
 page.on('pageerror',e=>errors.push(e.message));
 if(!process.env.SPQR_PREVIEW_URL)await context.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 const url=new URL('/legacy/',process.env.SPQR_PREVIEW_URL||'http://spqr.test').href;
 const raw=lang==='zh'?'{"coins":942,"titles":["罗马"':'{"version":10,"coins":340}';
 await page.goto(url,{waitUntil:'load'});
 await page.evaluate(([key,raw,lang])=>{localStorage.setItem(key,raw);localStorage.setItem('spqr-lang',lang)},[PROFILE_KEY,raw,lang]);
 await page.reload({waitUntil:'load'});
 const stored=()=>page.evaluate(key=>localStorage.getItem(key),PROFILE_KEY);
 assert.match(await page.locator('#city-recovery').innerText(),lang==='zh'?/原记录已保护/:/original is protected/);
 const download=page.waitForEvent('download');
 await page.locator('#city-original').click();
 assert.equal(await readFile(await (await download).path(),'utf8'),raw);
 await page.locator('[data-building="curia"]').click();
 await page.locator('[data-select-petition="grain"]').click();
 await page.locator('[data-petition="grain"][data-choice="0"]').click();
 assert.equal(await stored(),raw);
 const upload=async text=>{
  await page.locator('#profile-file').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:Buffer.from(text)});
  await page.waitForFunction(()=>!document.querySelector('#profile-file').value);
 };
 await upload('{"kind":"spqr-legacy-profile","profile":{}}');
 assert.equal(await stored(),raw);
 const backup=exportProfile({coins:435,buildings:['museum'],rewards:['evidence-42']});
 const confirm=accept=>page.once('dialog',dialog=>accept?dialog.accept():dialog.dismiss());
 confirm(false);await upload(backup);
 assert.equal(await stored(),raw);
 confirm(true);await upload(backup);
 const saved=await stored();
 assert.equal(JSON.parse(saved).coins,435);
 assert.ok(JSON.parse(saved).rewards.includes('evidence-42'));
 await page.reload({waitUntil:'load'});
 assert.equal(await page.locator('#city-recovery').count(),0);
 await page.evaluate(key=>{
  const set=Storage.prototype.setItem;
  Storage.prototype.setItem=function(k,v){if(k===key)throw new DOMException('full','QuotaExceededError');return set.call(this,k,v)};
 },PROFILE_KEY);
 await upload(exportProfile({coins:800}));
 assert.match(await page.locator('.notice').innerText(),lang==='zh'?/原城邦未被替换/:/not been replaced/);
 assert.match(await page.locator('.hub-metrics').innerText(),/435/);
 assert.equal(await stored(),saved);
 assert.deepEqual(errors,[]);
 assert.ok(pendingFonts.length>0,'font request remained outstanding during recovery');
 await context.close();
 console.log(lang,width,'original download, petition protection, cancellation, restore, reload and quota failure passed');
 }
}finally{await browser.close()}
