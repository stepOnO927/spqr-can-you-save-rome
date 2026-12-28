import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
const base=`http://127.0.0.1:${process.env.SPQR_SMOKE_PORT||5173}`;
try{
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','en'));
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 const name=await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1');
  const {configureStartingDifficulty}=await import('/difficulty.js?v=world-main-merge-1');
  const state=configureStartingDifficulty(newGame('senate'),'hard',false,{localSeed:3});
  const buyer=state.regions.flatMap(region=>region.localEntities||[]).find(entity=>entity.id==='generated:syria');
  const seller=state.regions.flatMap(region=>region.localEntities||[]).find(entity=>entity.id==='commagene');
  if(buyer?.type!=='microstate'||seller?.type!=='microstate')throw Error('seeded Syrian microstate fixture changed');
  buyer.food=0;buyer.treasury=40;seller.food=60;
  state.regions.flatMap(region=>region.localEntities||[]).find(entity=>entity.id==='chalcis').food=0;
  state.relations[[buyer.id,seller.id].sort().join(':')]=30;
  state.month=4;
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
  return buyer.name[0].toUpperCase();
 });
 await page.reload({waitUntil:'domcontentloaded'});
 const marker=page.locator(`.city-marker[data-city="${name}"]`);
 await marker.waitFor({state:'visible'});await marker.click();
 assert.match(await page.locator('#command-detail').innerText(),/MICROSTATE/);
 assert.match(await page.locator('#command-detail').innerText(),/Samosata.*fictional/);
 for(let month=0;month<3;month++)await page.locator('#advance').click();
 await marker.click();
 assert.match(await page.locator('#command-detail').innerText(),/1 neighboring food compact/);
 await page.locator('#save').click();
 const check=()=>page.evaluate(()=>{
  const state=JSON.parse(localStorage.getItem('spqr-save-1'));
  const syria=state.regions.find(region=>region.id==='syria');
  const buyer=syria.localEntities.find(entity=>entity.id==='generated:syria');
  const seller=syria.localEntities.find(entity=>entity.id==='commagene');
  return {year:state.year,month:state.month,accepted:buyer.lastNpcPeerTradeOutcome?.accepted,expires:buyer.peerTradeRights?.commagene,owner:syria.owner,buyerController:buyer.controller,sellerController:seller.controller};
 });
 const saved=await check();
 assert.deepEqual(saved,{year:-49,month:7,accepted:true,expires:saved.year*12+saved.month+24,owner:'senate',buyerController:'generated:syria',sellerController:'commagene'});
 await page.locator('#load').click();
 assert.equal(await page.locator('#selection-title').textContent(),'Campaign loaded');
 // Loading replaces the procedural marker and schedules the overview layout.
 // Finish the label pass before sending real pointer input to its new position.
 await marker.waitFor({state:'visible'});
 await page.evaluate(async()=>{
  await document.fonts.ready;
  await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
 });
 await marker.click();
 await page.locator('#selection-title').filter({hasText:name}).waitFor({state:'visible'});
 assert.match(await page.locator('#command-detail').innerText(),/MICROSTATE/);
 assert.match(await page.locator('#command-detail').innerText(),/1 neighboring food compact/);
 assert.deepEqual(await check(),saved);
 assert.deepEqual(errors,[]);
 console.log('Generated microstate completed a finite neighboring food compact in Map Lab and retained it across save/load.');
}finally{await browser.close()}
