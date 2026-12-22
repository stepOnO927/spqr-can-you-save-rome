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
  const {proposeAgreement}=await import('/agreements.js?v=world-main-merge-1');
  const s=newGame('armenia');s.wars=[];s.relations['armenia:senate']=45;
  if(!proposeAgreement(s,'armenia','senate','trade').ok)throw Error('Trade treaty fixture failed');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state:s}));
 });
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof document.querySelector('#markets')?.onclick==='function');
 await page.locator('#markets').click();
 await page.locator('#market-origin').selectOption('syria');
 await page.locator('#market-destination').selectOption('armenia');
 await page.locator('#market-commodity').selectOption('grain');
 assert.equal(await page.locator('#market-order').isEnabled(),true);
 await page.locator('#market-order').click();
 await page.locator('#save').click();await page.locator('#load').click();
 let saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 const sites=saved.regions.find(r=>r.id==='syria').localEntities.map(e=>e.id);
 assert.equal(sites.length,2);assert.equal(saved.markets.shipments[0].status,'traveling');
 assert.ok(sites.every(id=>(saved.localDiscovery.armenia[id]?.level||0)===0));
 await page.locator('#advance').click();await page.locator('#save').click();
 saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.ok(sites.every(id=>(saved.localDiscovery.armenia[id]?.level||0)===0));
 await page.locator('#advance').click();await page.locator('#save').click();
 saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(saved.markets.shipments[0].status,'delivered');
 assert.equal(sites.filter(id=>(saved.localDiscovery.armenia[id]?.level||0)===2).length,1);
 assert.equal(sites.filter(id=>(saved.localDiscovery.armenia[id]?.level||0)===0).length,1);
 await page.locator('#map-mode').selectOption('exploration');
 assert.ok(await page.locator('#map-mode-details [data-exploration-theater="syria"]').count()>=1);
 assert.deepEqual(errors,[]);
 console.log('A paid caravan returned one anonymous Syrian community lead after delivery and save/reload');
}finally{await browser.close()}
