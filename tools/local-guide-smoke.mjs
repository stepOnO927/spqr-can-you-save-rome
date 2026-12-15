import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const base=`http://127.0.0.1:${process.env.SPQR_SMOKE_PORT||5173}`;
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
try{
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','en'));
 await page.goto(`${base}/`,{waitUntil:'domcontentloaded'});
 await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1');
  const {configureStartingDifficulty}=await import('/difficulty.js?v=world-main-merge-1');
  const state=configureStartingDifficulty(newGame('senate'),'expert',false,{localSeed:1});
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
 });
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 await page.locator('[data-city="UTICA"]').click({force:true});
 await page.locator('#city-region').click();
 assert.equal(await page.locator('#local-guide-source option[value="utica"]').count(),1);
 await page.locator('#local-guide-source').selectOption('utica');
 await page.locator('#local-guide-destination').selectOption('numidia');
 assert.match(await page.locator('#local-guide-quote').innerText(),/Costs \d+ treasury and about \d+ months/);
 await page.locator('#local-guide-send').click();
 await page.locator('#local-guide-feedback button').click();
 await page.locator('#save-slot').selectOption('2');
 await page.locator('#save').click();await page.locator('#load').click();
 let saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-2')));
 assert.equal(saved.world.localGuideMissions[0].status,'pending');
 const months=saved.world.localGuideMissions[0].months;
 for(let i=0;i<months;i++)await page.locator('#advance').click();
 await page.locator('#save').click();
 saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-2')));
 assert.equal(saved.world.localGuideMissions[0].status,'complete');
 const found=saved.world.localGuideMissions[0].found;
 assert.equal(saved.localDiscovery.senate[found].source,'local_guide');
 assert.ok(saved.localDiscovery.senate[found].level<=2);
 assert.deepEqual(errors,[]);
 console.log('Local guide: Map Lab dispatch, save/reload, timed single lead passed in the browser');
}finally{await browser.close()}
