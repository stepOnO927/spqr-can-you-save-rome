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
  if(!sendAutonomousLocalScout(state,'massilia','hispaniaN').ok)throw Error('Court scout was not dispatched');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
 });
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 await page.locator('#save-slot').selectOption('2');
 for(let i=0;i<3;i++)await page.locator('#advance').click();
 await page.locator('#save').click();await page.locator('#load').click();
 let state=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-2')));
 const own=state.localDiscovery.massilia?.['generated:hispaniaN'];
 assert.equal(own?.source,'local_court_scout');
 assert.equal(state.controlKnowledge.massilia?.hispaniaN?.source,'local_court_scout');
 const playerLevel=state.localDiscovery.senate?.['generated:hispaniaN']?.level||0;
 const city=state.regions.flatMap(region=>region.localEntities||[]).find(site=>site.id==='massilia');
 city.food=3;
 state.relations[['massilia','generated:hispaniaN'].sort().join(':')]=30;
 await page.evaluate(saved=>sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state:saved})),state);
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 await page.locator('#save-slot').selectOption('2');
 await page.locator('#advance').click();await page.locator('#save').click();
 state=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-2')));
 assert.equal(state.regions.flatMap(region=>region.localEntities||[]).find(site=>site.id==='massilia').npcPeerTradeOffer?.host,'generated:hispaniaN');
 assert.equal(state.localDiscovery.senate?.['generated:hispaniaN']?.level||0,playerLevel);
 for(let i=0;i<2;i++)await page.locator('#advance').click();
 await page.locator('#save').click();state=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-2')));
 assert.equal(state.regions.flatMap(region=>region.localEntities||[]).find(site=>site.id==='massilia').lastNpcPeerTradeOutcome?.accepted,false,'the city refilled its stores while the envoy traveled');
 const returnContact=state.localDiscovery['generated:hispaniaN']?.massilia;
 assert.ok(returnContact?.level>=3,'a delivered AI envoy identifies its sending court');
 assert.ok(['peer_envoy','league_envoy'].includes(returnContact.source),'only an actual court envoy may provide this contact');
 assert.equal(state.controlKnowledge.massilia?.hispaniaN?.source,'peer_envoy','a returned envoy updates only its own court report');
 assert.deepEqual(errors,[]);
 console.log('Local court contact: private scout, delayed AI trade decision, reciprocal envoy knowledge and save privacy passed');
}finally{await browser.close()}
