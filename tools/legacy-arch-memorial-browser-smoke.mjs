// An old city profile with two completed wins can dedicate either victory.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {normalizeProfile,PROFILE_KEY} from '../legacy/legacy-core.js';

const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs','legacy-arch-memorial');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&response.url().startsWith('http://spqr.test/'))missing.push(response.url())});
try{
 await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 const oldProfile={coins:570,rewards:['founder-grant'],archive:[
  {id:'senate-win',result:'victory',faction:'senate',year:-48,month:7,territories:45,summary:{method:'settlement'}},
  {id:'caesar-win',result:'victory',faction:'caesar',year:-47,month:3,territories:31,summary:{method:'military'}},
  {id:'senate-loss',result:'defeat',faction:'senate',year:-46,month:9,territories:12}
 ]};
 await page.goto('http://spqr.test/legacy/',{waitUntil:'domcontentloaded'});
 await page.evaluate(([key,value])=>localStorage.setItem(key,value),[PROFILE_KEY,JSON.stringify(oldProfile)]);
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('[data-building="arch"]').click();
 assert.match(await page.locator('.arch-memorial').innerText(),/Choose a completed victory/);
 assert.equal(await page.locator('#arch-memorial-choice option').count(),2);
 await page.locator('#arch-memorial-choice').selectOption('senate-win');
 await page.locator('#arch-dedicate').click();
 let stored=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),PROFILE_KEY);
 assert.equal(stored.memorialRunId,'senate-win');assert.equal(stored.coins,570);
 assert.equal(stored.rewards.length,1);
 await page.screenshot({path:resolve(output,'english-desktop.png')});
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('[data-building="arch"]').click();
 assert.match(await page.locator('.arch-memorial').innerText(),/Senate.*48 BCE/);
 await page.setViewportSize({width:390,height:900});
 await page.locator('#nav-lang').click();
 assert.match(await page.locator('.arch-memorial').innerText(),/自选战役纪念/);
 await page.locator('#arch-memorial-choice').selectOption('caesar-win');
 await page.locator('#arch-dedicate').click();
 stored=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),PROFILE_KEY);
 assert.equal(stored.memorialRunId,'caesar-win');assert.equal(stored.coins,570);
 assert.equal(stored.rewards.length,1);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'phone has no sideways overflow');
 await page.screenshot({path:resolve(output,'chinese-phone.png')});
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('[data-building="arch"]').click();
 assert.match(await page.locator('.arch-memorial').innerText(),/凯撒.*前47年/);
 const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#profile-export').click()]);
 const exported=await readFile(await download.path());
 await page.evaluate(key=>localStorage.removeItem(key),PROFILE_KEY);
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('#profile-file').setInputFiles({name:'legacy-arch.json',mimeType:'application/json',buffer:exported});
 await page.locator('[data-building="arch"]').click();
 stored=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),PROFILE_KEY);
 assert.equal(stored.memorialRunId,'caesar-win');
 assert.equal(stored.coins,570);assert.equal(stored.rewards.length,1);
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({english:'senate-win',chinese:'caesar-win',coins:stored.coins,viewport:390,exportImport:true,errors,missing}));
}finally{await browser.close()}
