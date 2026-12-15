// Check delayed objective names in the real atlas and permanent Museum UI.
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
 await page.goto(new URL('/map-lab/',base).href,{waitUntil:'domcontentloaded',timeout:60000});
 await page.locator('#start-overlay').waitFor({state:'visible'});
 await page.locator('#start-free').click();
 await page.evaluate(async()=>{
  const {newGrandGame}=await import('/engine.js');
  const {evaluateAchievements}=await import('/achievement-system.js');
  const s=newGrandGame('caesar');s.year=-48;s.month=1;
  for(const goal of ['frontier','rome','field'])s.objectiveProgress[goal]={status:'completed',changedTurn:1};
  evaluateAchievements(s);
  localStorage.setItem('spqr-save-1',JSON.stringify(s));
 });
 await page.locator('#load').click();
 assert.equal(await page.locator('.ending-achievements').count(),0,'unfinished campaign must keep achievements private');
 await page.locator('#end-campaign').click();
 const ending=page.locator('.ending-achievements');await ending.waitFor({state:'visible'});
 for(const name of ['The Northern Frontier','Rome and Latium','An Army in the Field'])assert.match(await ending.innerText(),new RegExp(name));
 assert.doesNotMatch(await ending.innerText(),/A Campaign Objective/);
 await page.locator('#ending-language').click();
 for(const name of ['北方战线','罗马与拉丁姆','野战军仍存'])assert.ok((await ending.innerText()).includes(name));
 const before=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-legacy-profile-v1')).coins);
 await page.locator('#ending-overlay a[href="../legacy/"]').click({noWaitAfter:true});
 await page.waitForURL('**/legacy/',{waitUntil:'domcontentloaded'});
 await page.locator('#nav-museum').click();
 const museum=page.locator('.museum-achievements');
 for(const name of ['北方战线','罗马与拉丁姆','野战军仍存'])assert.ok((await museum.innerText()).includes(name));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('#nav-museum').click();
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-legacy-profile-v1')).coins),before);
 for(const name of ['北方战线','罗马与拉丁姆','野战军仍存'])assert.ok((await museum.innerText()).includes(name));
 await page.evaluate(()=>{const p=JSON.parse(localStorage.getItem('spqr-legacy-profile-v1'));p.archive[0].year=1;p.archive[0].month=1;localStorage.setItem('spqr-legacy-profile-v1',JSON.stringify(p))});
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('#nav-archive').click();
 assert.match(await page.locator('.archive-list').innerText(),/公元1年1月/);
 assert.doesNotMatch(await page.locator('.archive-list').innerText(),/公元后1年/);
 await page.locator('#nav-lang').click();
 assert.match(await page.locator('.archive-list').innerText(),/1 CE · month 1/);
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log('Objective privacy, bilingual Museum reload, and CE Archive dates passed.');
}finally{await browser.close()}
