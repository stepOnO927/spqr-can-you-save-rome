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
 await page.goto(`${base}/`,{waitUntil:'domcontentloaded'});
 await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1');
  const {configureStartingDifficulty}=await import('/difficulty.js?v=world-main-merge-1');
  const {localEntity}=await import('/local-polities.js');
  const state=configureStartingDifficulty(newGame('senate'),'expert',false,{localSeed:147});
  const court=localEntity(state,'chalcis');
  state.month=3;state.factions.senate.food=0;state.factions.senate.treasury=100;
  court.strategy=5;court.food=Math.max(court.food,Math.ceil(court.population/3000)+8);court.treasury=20;
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
 });
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 await page.locator('#advance').click();
 await page.locator('#save').click();
 const planned=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 const historical=planned.regions.find(region=>region.id==='syria').localEntities.find(entity=>entity.id==='chalcis');
 const letter=planned.mail.messages.find(item=>item.id===historical.tradePetitionMailId);
 assert.ok(letter,'the historical court should send a food compact through the actual monthly turn');
 assert.match(letter.body[0],/Ptolemy son of Mennaeus/);
 assert.doesNotMatch(letter.body[0],/fictional local ruler/);
 assert.deepEqual(errors,[]);
 console.log('Chalcis marker, uncertain source, access courier, save and bilingual view passed; a historical court also sent its own monthly food petition.');
}finally{await browser.close()}
