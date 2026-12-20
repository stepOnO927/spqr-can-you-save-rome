import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
const base=`http://127.0.0.1:${process.env.SPQR_SMOKE_PORT||5173}`;
try{
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','en'));
 await page.goto(`${base}/`,{waitUntil:'domcontentloaded'});
 const setup=await page.evaluate(async()=>{
  const [{newGame},{configureStartingDifficulty},{startLocalCampaign,localCampaignCity,localPeerCities}]=await Promise.all([
   import('/engine.js?v=world-main-merge-1'),import('/difficulty.js?v=world-main-merge-1'),import('/local-campaign.js?v=world-main-merge-1')]);
  const state=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:273});
  startLocalCampaign(state,'generated:narbo');
  const city=localCampaignCity(state),peer=localPeerCities(state).find(item=>item.id==='massilia');
  if(!peer)throw Error('Known neighboring city missing');
  state.factions[city.id].treasury=30;city.treasury=30;
  state.relations[[city.id,peer.id].sort().join(':')]=10;
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state}));
  return {cityId:city.id,cityName:city.name[0].toUpperCase(),peerId:peer.id,peerName:peer.ruler.name[0]};
 });
 await page.reload();await page.locator('.local-council').waitFor();
 await page.locator('[data-local-gift-partner]').selectOption(setup.peerId);
 await page.locator('[data-local-peer-gift]').click();
 assert.match(await page.locator('.local-council').innerText(),/Gift envoy returns in 2/);
 assert.equal(await page.locator('[data-local-peer-trade]').isEnabled(),false);
 await page.locator('#step').click();await page.locator('#step').click();
 await page.locator('#mail-open').click();
 assert.match(await page.locator('.mailbox').innerText(),/City gift envoy returned/);
 await page.locator('#mail-close').click();
 assert.match(await page.locator('.local-council').innerText(),/Accepted gift/);
 await page.locator('#new').click();await page.locator('[data-slot="save"]').click();
 const saved=await page.evaluate(({cityId,peerId})=>{
  const state=JSON.parse(localStorage.getItem('spqr-save-1'));
  const peer=state.regions.flatMap(region=>region.localEntities||[]).find(item=>item.id===peerId);
  return {relation:state.relations[[cityId,peerId].sort().join(':')],cooldown:state.localCampaign.peerGiftCooldown[peerId],contact:state.localCampaign.peerContacts[peerId],offer:state.localCampaign.peerGiftOffer,mail:state.mail.messages.find(letter=>letter.context?.kind==='local_peer_gift_result'),peerTreasury:peer.treasury};
 },setup);
 assert.equal(saved.relation,18);assert.equal(saved.offer,null);assert.ok(saved.cooldown&&saved.peerTreasury>4);
 assert.equal(saved.contact.purpose,'gift');assert.equal(saved.contact.accepted,true);
 assert.equal(saved.mail.context.amount,4);assert.equal(saved.mail.context.accepted,true);
 assert.equal(saved.contact.name[0],setup.peerName);
 await page.locator('#open-atlas').click();await page.waitForURL('**/map-lab/');
 const marker=page.locator(`.city-marker[data-city="${setup.cityName}"]`);await marker.waitFor({state:'visible'});await marker.click();
 assert.match(await page.locator('#command-detail').innerText(),/Accepted gift/);
 assert.deepEqual(errors,[]);
 console.log('A known neighboring city received finite treasury through a two-month gift envoy; trust, dated reply, campaign and Map Lab save all agree.');
}finally{await browser.close()}
