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
  const s=configureStartingDifficulty(newGame('caesar'),'expert',false,{localSeed:1});s.wars=[];
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state:s}));
 });
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof document.querySelector('#factions')?.onclick==='function');
 await page.locator('[data-city="MASSILIA"]').click({force:true});
 assert.equal(await page.locator('#neighbor-introduction-send').isDisabled(),true);
 await page.locator('#local-access').click();
 await page.locator('#advance').click();await page.locator('#advance').click();
 await page.locator('[data-city="MASSILIA"]').click({force:true});
 await page.locator('#neighbor-introduction-destination').selectOption('hispaniaN');
 assert.equal(await page.locator('#neighbor-introduction-send').isEnabled(),true);
 await page.locator('#neighbor-introduction-send').click();
 await page.locator('#neighbor-introduction-feedback button').click();
 await page.locator('#save-slot').selectOption('2');
 await page.locator('#save').click();await page.locator('#load').click();
 let saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-2')));
 assert.equal(saved.world.neighborIntroductions[0].status,'pending');
 const before=Object.fromEntries(saved.regions.find(r=>r.id==='hispaniaN').localEntities.map(site=>[site.id,saved.localDiscovery.caesar[site.id]?.level||0]));
 await page.locator('#advance').click();await page.locator('#advance').click();await page.locator('#save').click();
 saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-2')));
 assert.equal(saved.world.neighborIntroductions[0].status,'complete');
 const found=saved.world.neighborIntroductions[0].found,site=saved.regions.find(r=>r.id==='hispaniaN').localEntities.find(entity=>entity.id===found);
 assert.ok(site&&site.type!=='wilderness');assert.equal(saved.localDiscovery.caesar[found].level,3);
 assert.equal(saved.localDiscovery.caesar[found].source,'neighbor_introduction');
 assert.equal(Object.keys(before).filter(id=>(saved.localDiscovery.caesar[id]?.level||0)>before[id]).length,1);
 await page.locator('#map-mode').selectOption('exploration');
 assert.ok(await page.locator('#map-mode-details [data-exploration-theater="hispaniaN"]').count()>=1);
 assert.deepEqual(errors,[]);
 console.log('Neighbor introduction: Massilia access and paid introduction revealed one Spanish community after save/reload');
}finally{await browser.close()}
