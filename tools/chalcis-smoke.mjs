import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const browser=await chromium.launch({headless:true,...(process.env.SPQR_BROWSER_EXECUTABLE?{executablePath:process.env.SPQR_BROWSER_EXECUTABLE}:{}),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
const base=`http://127.0.0.1:${process.env.SPQR_SMOKE_PORT||5173}`;
try{
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','en'));
 await page.goto(`${base}/`,{waitUntil:'domcontentloaded'});
 await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1');
  const {configureStartingDifficulty}=await import('/difficulty.js?v=world-main-merge-1');
  const state=configureStartingDifficulty(newGame('senate'),'hard',false,{localSeed:147});
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
 });
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 const marker=page.locator('.city-marker[data-city="CHALCIS"]');
 await marker.waitFor({state:'attached'});await marker.evaluate(element=>element.click());
 const panel=page.locator('#command-detail');
 assert.match(await panel.innerText(),/MICROSTATE.*Ituraean Chalcis/s);
 assert.match(await panel.innerText(),/unlocated|not been securely located/);
 assert.match(await panel.innerText(),/ToposText \(site unlocated\)/);
 assert.equal(await panel.locator('a[href="https://topostext.org/place/340362UChL"]').count(),1);
 assert.equal(await page.locator('#tribal-access').isEnabled(),true);
 await page.locator('#tribal-access').click();
 assert.match(await panel.innerText(),/Offer takes 2 more months/);
 await page.locator('#save').click();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 const court=saved.regions.find(region=>region.id==='syria').localEntities.find(entity=>entity.id==='chalcis');
 assert.equal(court.pending.proposal,'access');
 assert.equal(court.pending.actor,'senate');
 assert.equal(saved.regions.find(region=>region.id==='syria').owner,'senate');
 await page.locator('#language').click();
 assert.match(await panel.innerText(),/卡尔基斯/);
 assert.match(await panel.innerText(),/确址不明/);
 assert.deepEqual(errors,[]);
 console.log('Chalcis regional marker, uncertain historical source, local access courier, saved court state and Chinese view passed.');
}finally{await browser.close()}
