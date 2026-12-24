import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const base=process.env.SPQR_TEST_URL||'http://127.0.0.1:5173';
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
try{
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','en'));
 await page.goto(`${base}/`,{waitUntil:'domcontentloaded'});
 await page.evaluate(async()=>{
  const [{newGame},{configureStartingDifficulty},{sendAutonomousLocalScout}]=await Promise.all([
   import('/engine.js?v=world-main-merge-1'),import('/difficulty.js?v=world-main-merge-1'),import('/autonomous-local-scouts.js')
  ]);
  const state=configureStartingDifficulty(newGame('senate'),'expert',false,{localSeed:137});
  if(!sendAutonomousLocalScout(state,'massilia','gaul').ok)throw Error('Local court scout was not dispatched');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
 });
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 await page.locator('#save-slot').selectOption('2');
 await page.locator('#save').click();await page.locator('#load').click();
 let saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-2')));
 const sites=saved.regions.find(region=>region.id==='gaul').localEntities.map(site=>site.id);
 assert.equal(saved.regions.flatMap(region=>region.localEntities||[]).find(site=>site.id==='massilia').npcScout.remaining,2);
 const before=sites.map(id=>saved.localDiscovery.senate?.[id]?.level||0);
 await page.locator('#advance').click();await page.locator('#advance').click();await page.locator('#save').click();
 saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-2')));
 const city=saved.regions.flatMap(region=>region.localEntities||[]).find(site=>site.id==='massilia');
 assert.equal(city.lastNpcScoutOutcome.status,'complete');
 assert.equal(sites.filter(id=>saved.localDiscovery.massilia?.[id]?.source==='local_court_scout').length,1);
 assert.deepEqual(sites.map(id=>saved.localDiscovery.senate?.[id]?.level||0),before);
 assert.deepEqual(errors,[]);
 console.log('Autonomous local scout: Map Lab save, timed private report and player-knowledge boundary passed');
}finally{await browser.close()}
