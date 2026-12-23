import {newGrandGame} from '../engine.js';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,process.argv.includes('--built')?'../dist':'..');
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
 await page.goto(new URL('/map-lab/',base).href,{waitUntil:'domcontentloaded',timeout:120000});
 const s=newGrandGame('caesar');
 const stone=process.argv.includes('--stone');
 const report={owner:'caesar',regionId:'italiaN',source:'scouts',year:-49,month:1,arrivalYear:-49,arrivalMonth:3};
 s.militaryRecon=[report];
 if(stone){
  s.regions.find(r=>r.id==='cisalpine').inscriptions=[{owner:'caesar',year:-49,month:1,text:'LEGIO XIII & SPQR'}];
 }else s.month=4;
 await page.locator('#upload-save-file').setInputFiles({name:'frontier.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(s))});
 await page.locator('#start-overlay').waitFor({state:'hidden'});
 const profile=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-legacy-profile-v1')));
 assert.doesNotMatch(await page.locator('body').innerText(),/Eyes Across the Frontier|边境之眼/);
 assert.equal((await profile())?.achievements?.length||0,0);
 await page.locator('#end-campaign').click();
 await page.locator('#ending-overlay a[href="../legacy/"]').waitFor({state:'visible'});
 const ending=await page.locator('#ending-overlay').textContent();
 assert.equal(ending.includes('Eyes Across the Frontier'),!stone);
 const balance=stone?150:225;
 assert.equal((await profile()).coins,balance);
 await page.locator('#ending-overlay a[href="../legacy/"]').click({noWaitAfter:true});
 await page.waitForURL('**/legacy/',{waitUntil:'domcontentloaded',timeout:90000});
 for(const zh of [false,true]){
  if(zh){
   await page.reload({waitUntil:'domcontentloaded',timeout:90000});
   await page.locator('#nav-lang').click();
   await page.setViewportSize({width:390,height:844});
  }
  await page.locator('#nav-museum').click();
  const panel=page.locator('.museum-achievements');
  if(stone){
   assert.equal(await panel.locator('.artifact').count(),0);
   await panel.locator('.stone-gallery summary').click();
   assert.match(await panel.innerText(),/LEGIO XIII & SPQR/);
  }else{
   assert.equal(await panel.locator('.artifact').count(),1);
   const evidence=await panel.locator('.achievement-evidence').innerText();
   assert.match(evidence,zh?/斥候.*观察日期 公元前49年1月.*送达日期 公元前49年3月/:/Scouts · Ariminum · Observed 1\/49 BCE · Delivered 3\/49 BCE/);
  }
  assert.equal((await profile()).coins,balance);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 }
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({base,stone,balance,bilingual:true,mobile:true,errors,missing}));
}finally{await browser.close()}
