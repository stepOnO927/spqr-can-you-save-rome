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
 await page.waitForFunction(()=>typeof document.querySelector('#factions')?.onclick==='function');
 await page.locator('#factions').click();await page.locator('[data-faction="senate"]').click();
 await page.locator('[data-character="cicero"]').click();
 await page.locator('#person-purpose').selectOption('scholarly');
 await page.locator('#person-destination').selectOption('numidia');
 await page.locator('#person-travel').click();
 const quote=await page.locator('#person-travel-feedback').innerText();
 const months=Number(quote.match(/Estimated (\d+) months/)?.[1]);assert.ok(months>4);
 await page.locator('#person-travel-feedback button').click();
 assert.match(await page.locator('#command-detail').innerText(),/Travelling/);
 await page.locator('#save-slot').selectOption('2');
 await page.locator('#save').click();await page.locator('#load').click();
 for(let i=0;i<months-2;i++)await page.locator('#advance').click();
 await page.locator('#factions').click();await page.locator('[data-faction="senate"]').click();await page.locator('[data-character="cicero"]').click();
 assert.match(await page.locator('#command-detail').innerText(),/scholar is studying the destination theater/i);
 await page.locator('#save').click();await page.locator('#load').click();
 await page.locator('#advance').click();await page.locator('#advance').click();await page.locator('#save').click();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-2')));
 assert.equal(saved.world.characters.cicero.travel,undefined);
 const sites=saved.regions.find(r=>r.id==='numidia').localEntities;
 assert.equal(sites.filter(site=>saved.localDiscovery.senate[site.id]?.source==='scholar_journey').length,1);
 await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state:newGame('senate')}));
 });
 await page.goto(`${base}/`,{waitUntil:'domcontentloaded'});
 await page.locator('[data-tab="government"]').click();await page.locator('[data-gene-person="cicero"]').click();
 assert.equal(await page.locator('[data-gene-purpose] option[value="scholarly"]').count(),1);
 await page.locator('[data-gene-purpose]').selectOption('scholarly');await page.locator('[data-gene-destination]').selectOption('numidia');
 await page.locator('[data-gene-preview]').click();assert.match(await page.locator('[data-gene-travel-feedback]').innerText(),/Estimated \d+ months; cost \d+/);
 await page.locator('[data-gene-travel-feedback] button').click();assert.match(await page.locator('.gene-personal-actions').innerText(),/Travelling/);
 assert.deepEqual(errors,[]);
 console.log('Scholarly journey: Map Lab study and save/reload plus campaign dispatch passed in the browser');
}finally{await browser.close()}
