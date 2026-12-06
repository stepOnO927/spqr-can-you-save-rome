// Walk the whole Legacy city through the same shop, building, language and
// profile controls available to a player who has earned a large Laurel purse.
import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';

const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs/legacy-complete-city');
await mkdir(output,{recursive:true});
const base=process.env.SPQR_PREVIEW_URL||'http://spqr.test';
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const page=await browser.newPage({viewport:{width:1440,height:900}});
page.setDefaultTimeout(30000);
const errors=[],missing=[],visited=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host===new URL(base).host)missing.push(`${response.status()} ${response.url()}`)});
const save=async()=>page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-legacy-profile-v1')));
try{
 if(base==='http://spqr.test')await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep)){await route.abort();return}
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','en'));
 await page.goto(new URL('/legacy/',base).href,{waitUntil:'domcontentloaded'});
 const purse={kind:'spqr-legacy-profile',version:2,profile:{coins:10000,buildings:[],rewards:['founder-grant']}};
 await page.locator('#profile-file').setInputFiles({name:'earned-laurels.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(purse))});
 assert.equal((await save()).coins,10000);
 await page.locator('#nav-shop').click();
 for(const id of ['camp','museum','temple','circus','library','harbor','court','intelligence','palace']){
  assert.ok(await page.locator(`[data-buy="${id}"]`).isEnabled(),`${id} must be purchasable in sequence`);
  await page.locator(`[data-buy="${id}"]`).click();
 }
 for(const id of ['scenario-rubicon','scenario-pharsalus','advisor-note','archive-capacity']){
  assert.ok(await page.locator(`[data-buy="${id}"]`).isEnabled(),`${id} must be unlockable`);
  await page.locator(`[data-buy="${id}"]`).click();
 }
 const grown=await save();
 assert.equal(grown.buildings.length,12);
 assert.ok(grown.coins<10000&&grown.coins>0);
 await page.locator('#nav-city').click();
 assert.equal(await page.locator('.city-building.built').count(),12);
 assert.equal(await page.locator('.city-building.built .city-miniature').count(),12,'Every owned site should add its distinct building to the city');
 await page.screenshot({path:resolve(output,'complete-city-desktop.png')});
 for(const id of ['curia','archive','arch','camp','museum','temple','circus','library','harbor','court','intelligence','palace']){
  await page.locator(`[data-building="${id}"]`).click();
  assert.ok(await page.locator('.hub-panel').innerText(),`${id} must open a panel`);
  visited.push(id);
  await page.locator('#back-city').click();
 }
 await page.locator('[data-building="curia"]').click();
 await page.locator('[data-petition="doorway"][data-choice="1"]').click();
 const afterPetition=await save();
 assert.equal(afterPetition.decisions.length,1);
 assert.equal(afterPetition.rewards.filter(key=>key==='petition:doorway').length,1);
 await page.reload({waitUntil:'domcontentloaded'});
 assert.equal((await save()).coins,afterPetition.coins);
 assert.equal((await save()).decisions.length,1);
 await page.locator('#nav-lang').click();
 assert.equal(await page.locator('html').getAttribute('lang'),'zh-CN');
 await page.locator('#nav-city').click();
 await page.setViewportSize({width:390,height:844});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 assert.equal(await page.locator('.city-building.built').count(),12);
 assert.equal(await page.locator('.city-building.built .city-miniature').count(),12,'The complete city should retain its architecture in Chinese on a phone');
 await page.screenshot({path:resolve(output,'complete-city-mobile-zh.png'),fullPage:true});
 await page.locator('[data-building="palace"]').click();
 assert.ok(await page.getByText('开始色萨利战役').count());
 const download=page.waitForEvent('download');await page.locator('#profile-export').click();
 const exported=JSON.parse(await readFile(await (await download).path()));
 assert.equal(exported.profile.coins,afterPetition.coins);
 await page.locator('#profile-file').setInputFiles({name:'legacy-round-trip.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(exported))});
 const restored=await save();
 assert.equal(restored.coins,afterPetition.coins);
 assert.equal(restored.buildings.length,12);
 assert.equal(restored.rewards.filter(key=>key==='petition:doorway').length,1);
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({visited,buildings:restored.buildings.length,laurels:restored.coins,petitionRewards:restored.rewards.filter(key=>key==='petition:doorway').length,errors,missing},null,2));
}finally{await browser.close()}
