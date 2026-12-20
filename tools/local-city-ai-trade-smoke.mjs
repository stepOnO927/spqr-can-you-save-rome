import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
const base=`http://127.0.0.1:${process.env.SPQR_SMOKE_PORT||5173}`;
try{
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','en'));
 await page.goto(`${base}/`,{waitUntil:'domcontentloaded'});
 const ids=await page.evaluate(async()=>{
  const [{newGame},{configureStartingDifficulty},{localEntity}]=await Promise.all([
   import('/engine.js?v=world-main-merge-1'),import('/difficulty.js?v=world-main-merge-1'),import('/local-polities.js')]);
  const state=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:273}),city=localEntity(state,'generated:narbo'),peer=localEntity(state,'massilia');
  if(!city||!peer)throw Error('Two autonomous cities missing');
  city.food=0;city.treasury=20;state.relations[[city.id,peer.id].sort().join(':')]=30;state.month=4;
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state}));
  return {cityId:city.id,peerId:peer.id};
 });
 await page.reload();await page.locator('#step').waitFor();
 for(let turn=0;turn<3;turn++)await page.locator('#step').click();
 await page.locator('#new').click();await page.locator('[data-slot="save"]').click();
 const accepted=await page.evaluate(({cityId,peerId})=>{
  const state=JSON.parse(localStorage.getItem('spqr-save-1')),city=state.regions.flatMap(region=>region.localEntities||[]).find(entity=>entity.id===cityId);
  if(!city.lastNpcPeerTradeOutcome?.accepted||!city.peerTradeRights?.[peerId])throw Error('Delayed city trade compact did not conclude');
  state.month=8;city.food=3;
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state}));
  return {until:city.peerTradeRights[peerId],hostOwner:state.regions.find(region=>region.id===city.theater).owner};
 },ids);
 await page.reload();await page.locator('#step').waitFor();await page.locator('#step').click();
 await page.locator('#new').click();await page.locator('[data-slot="save"]').click();
 const result=await page.evaluate(({cityId,peerId})=>{
  const state=JSON.parse(localStorage.getItem('spqr-save-1')),city=state.regions.flatMap(region=>region.localEntities||[]).find(entity=>entity.id===cityId),peer=state.regions.flatMap(region=>region.localEntities||[]).find(entity=>entity.id===peerId);
  return {month:state.month,shipment:city.lastNpcPeerTradeShipment,until:city.peerTradeRights?.[peerId],cityFood:city.food,peerFood:peer.food,cityTreasury:city.treasury,peerTreasury:peer.treasury,hostOwner:state.regions.find(region=>region.id===city.theater).owner};
 },ids);
 assert.equal(result.month,9);assert.deepEqual(result.shipment?.host,ids.peerId);
 assert.deepEqual([result.shipment.food,result.shipment.price],[2,3]);
 assert.equal(result.until,accepted.until);assert.equal(result.hostOwner,accepted.hostOwner);
 assert.ok(result.cityFood>0&&result.peerFood>0&&result.cityTreasury>=0&&result.peerTreasury>0);
 assert.deepEqual(errors,[]);
 console.log('Two nonplayer cities concluded a delayed food compact; an ordinary campaign turn recorded a finite quarterly shipment without changing host title.');
}finally{await browser.close()}
