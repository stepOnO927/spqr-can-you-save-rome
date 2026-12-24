import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
try{
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','zh'));
 await page.goto((process.env.SPQR_TEST_URL||'http://127.0.0.1:5173')+'/',{waitUntil:'domcontentloaded'});
 const results=await page.evaluate(async()=>{
  const {newGame,tick,sendStrategicOffer,advanceStrategicOffers}=await import('/engine.js?v=world-main-merge-1');
  const {proposeAgreement}=await import('/agreements.js?v=world-main-merge-1');
  const {observeDiplomacy}=await import('/diplomatic-knowledge.js?v=world-main-merge-1');
  const autonomous=[];
  for(const autoplayPlayer of [true,false]){
   const offers=[];
   for(let seed=1;seed<=10&&!offers.length;seed++){
    const state=newGame('caesar');state.difficulty='expert';state.seed=seed;state.wars.push(['caesar','egypt']);
    for(let month=0;month<24;month++)tick(state,{autoplayPlayer});
    offers.push(...(state.world.strategicOffers||[]).filter(offer=>offer.actor==='egypt'&&offer.kind==='request_aid').map(offer=>({status:offer.status,recipient:offer.recipient})));
    if(!autoplayPlayer)sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state}));
   }
   autonomous.push({autoplayPlayer,offers});
  }
  // Check actual funded delivery without depending on a wider war's losses.
  const state=newGame('caesar');state.seed=500017;state.wars.push(['egypt','senate']);state.relations['egypt:parthia']=40;
  const contact=proposeAgreement(state,'egypt','parthia','trade').ok;
  observeDiplomacy(state);state.factions.parthia.treasury=100;state.factions.parthia.food=100;
  const before={egyptTreasury:state.factions.egypt.treasury,egyptFood:state.factions.egypt.food,parthiaTreasury:state.factions.parthia.treasury,parthiaFood:state.factions.parthia.food};
  const sent=sendStrategicOffer(state,'egypt','parthia','senate',{kind:'request_aid'}).ok;
  for(let month=0;month<4;month++){state.month++;advanceStrategicOffers(state)}
  const offer=state.world.strategicOffers.find(item=>item.actor==='egypt'&&item.kind==='request_aid');
  return {autonomous,contact,sent,delivery:{status:offer?.status,aid:offer?.deliveredAid,before,after:{egyptTreasury:state.factions.egypt.treasury,egyptFood:state.factions.egypt.food,parthiaTreasury:state.factions.parthia.treasury,parthiaFood:state.factions.parthia.food}}};
 });
 for(const result of results.autonomous){
  assert.ok(result.offers.length,`Egypt should seek autonomous wartime aid when autoplayPlayer=${result.autoplayPlayer}`);
  if(!result.autoplayPlayer)assert.ok(result.offers.every(offer=>offer.recipient!=='caesar'),'An AI request must not automatically commit the human court');
 }
 assert.ok(results.contact&&results.sent);
 assert.equal(results.delivery.status,'accepted');
 assert.deepEqual(results.delivery.aid,{treasury:12,food:8});
 const {before,after}=results.delivery;
 assert.equal(after.egyptTreasury,before.egyptTreasury-5+12);
 assert.equal(after.egyptFood,before.egyptFood+8);
 assert.equal(after.parthiaTreasury,before.parthiaTreasury-12);
 assert.equal(after.parthiaFood,before.parthiaFood-8);
 await page.reload({waitUntil:'domcontentloaded',timeout:60000});
 await page.locator('[data-tab="chessboard"]').waitFor({state:'visible',timeout:60000});
 await page.waitForLoadState('load',{timeout:60000});
 await page.locator('[data-tab="chessboard"]').click();await page.locator('[data-board-view="power"]').click();
 assert.match(await page.locator('.chessboard').innerText(),/多国势力网络/);
 assert.deepEqual(errors,[]);
 console.log('Autonomous wartime requests, paid aid delivery and the power network work in the browser.');
}finally{await browser.close()}
