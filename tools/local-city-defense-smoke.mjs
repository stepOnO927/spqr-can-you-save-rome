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
  state.relations[[city.id,peer.id].sort().join(':')]=35;
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state}));
  return {cityId:city.id,cityName:city.name[0].toUpperCase(),peerId:peer.id,hostOwner:state.regions.find(region=>region.id===city.theater).owner};
 });
 await page.reload();await page.locator('.local-council').waitFor();
 await page.locator('[data-local-defense-partner]').selectOption(setup.peerId);
 await page.locator('[data-local-peer-defense]').click();
 assert.match(await page.locator('.local-council').innerText(),/Defense envoy returns in 2/);
 assert.equal(await page.locator('[data-local-peer-trade]').isEnabled(),false);
 await page.locator('#step').click();await page.locator('#step').click();
 assert.match(await page.locator('.local-council').innerText(),/Local defense compacts/);
 await page.locator('#mail-open').click();
 assert.match(await page.locator('.mailbox').innerText(),/City defense envoy returned/);
 await page.locator('#mail-close').click();
 await page.locator('#new').click();await page.locator('[data-slot="save"]').click();
 const beforeSiege=await page.evaluate(async({cityId,peerId})=>{
  const [{upgradeSave},{besiegeLocalEntity}]=await Promise.all([import('/engine.js?v=world-main-merge-1'),import('/local-polities.js')]);
  const state=upgradeSave(JSON.parse(localStorage.getItem('spqr-save-1'))),city=state.regions.flatMap(region=>region.localEntities||[]).find(item=>item.id===cityId),peer=state.regions.flatMap(region=>region.localEntities||[]).find(item=>item.id===peerId);
  if(city.peerDefenseRights?.[peerId]!==peer.peerDefenseRights?.[cityId])throw Error('Compact is not reciprocal');
  state.factions.caesar.food=50;
  state.armies.push({id:'browser-city-sieger',name:['Siege army','围城军'],owner:'caesar',region:city.theater,men:10000,morale:70,skill:3,experience:0,commander:['Siege captain','围城军官'],move:null,siege:null});
  if(!besiegeLocalEntity(state,cityId,'browser-city-sieger','caesar').ok)throw Error('Local siege did not start');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state}));
  return {militia:peer.militia,food:peer.food};
 },setup);
 await page.reload();await page.locator('.local-council').waitFor();await page.locator('#step').click();
 assert.match(await page.locator('.local-council').innerText(),/Recent defense aid/);
 await page.locator('#new').click();await page.locator('[data-slot="save"]').click();
 const defended=await page.evaluate(({cityId,peerId})=>{
  const state=JSON.parse(localStorage.getItem('spqr-save-1')),city=state.regions.flatMap(region=>region.localEntities||[]).find(item=>item.id===cityId),peer=state.regions.flatMap(region=>region.localEntities||[]).find(item=>item.id===peerId),army=state.armies.find(item=>item.id==='browser-city-sieger');
  return {aid:city.lastDefenseAid,peerMilitia:peer.militia,peerFood:peer.food,armySiege:army.siege,armyMove:army.move,hostOwner:state.regions.find(region=>region.id===city.theater).owner,recipient:state.mail.messages.find(letter=>letter.context?.kind==='local_peer_defense_result')};
 },setup);
 assert.equal(defended.aid.peerId,setup.peerId);assert.equal(defended.aid.food,2);assert.ok(defended.aid.soldiers>0);
 assert.equal(defended.peerMilitia,beforeSiege.militia-defended.aid.soldiers);
 assert.ok(defended.peerFood>=0);
 assert.equal(defended.armySiege.localEntityId,setup.cityId);assert.equal(defended.armyMove,null);
 assert.equal(defended.hostOwner,setup.hostOwner);assert.equal(defended.recipient.context.accepted,true);
 await page.locator('#open-atlas').click();await page.waitForURL('**/map-lab/');
 const marker=page.locator(`.city-marker[data-city="${setup.cityName}"]`);await marker.waitFor({state:'visible'});await marker.click();
 assert.match(await page.locator('#command-detail').innerText(),/Local defense compacts/);
 assert.match(await page.locator('#command-detail').innerText(),/Recent defense aid/);
 assert.deepEqual(errors,[]);
 console.log('A reciprocal city defense compact held a real besieging army, moved finite food and militia, preserved the host title, and survived campaign and Map Lab saves.');
}finally{await browser.close()}
