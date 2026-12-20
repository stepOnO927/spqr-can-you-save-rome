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
  const [{newGame},{configureStartingDifficulty},{localEntity,besiegeLocalEntity}]=await Promise.all([
   import('/engine.js?v=world-main-merge-1'),import('/difficulty.js?v=world-main-merge-1'),import('/local-polities.js')]);
  const state=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:273}),city=localEntity(state,'generated:narbo'),peer=localEntity(state,'massilia');
  if(!city||!peer)throw Error('Adjacent autonomous cities missing');
  state.relations[[city.id,peer.id].sort().join(':')]=30;
  state.factions.egypt.food=50;
  state.armies.push({id:'browser-ai-sieger',name:['Egyptian host','埃及军'],owner:'egypt',region:city.theater,men:10000,morale:70,skill:3,experience:0,commander:['Captain','军官'],move:null,siege:null});
  if(!besiegeLocalEntity(state,city.id,'browser-ai-sieger','egypt').ok)throw Error('Real local siege did not begin');
  state.month=3;
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state}));
  return {cityId:city.id,peerId:peer.id,hostOwner:state.regions.find(region=>region.id===city.theater).owner};
 });
 await page.reload();await page.locator('#step').waitFor();
 for(let turn=0;turn<3;turn++)await page.locator('#step').click();
 await page.locator('#new').click();await page.locator('[data-slot="save"]').click();
 const result=await page.evaluate(({cityId,peerId})=>{
  const state=JSON.parse(localStorage.getItem('spqr-save-1')),city=state.regions.flatMap(region=>region.localEntities||[]).find(entity=>entity.id===cityId),peer=state.regions.flatMap(region=>region.localEntities||[]).find(entity=>entity.id===peerId),army=state.armies.find(unit=>unit.id==='browser-ai-sieger');
  return {month:state.month,outcome:city.lastNpcDefenseOutcome,aid:city.lastDefenseAid,pact:city.peerDefenseRights?.[peerId],reciprocal:peer.peerDefenseRights?.[cityId],pending:city.npcPeerDefenseOffer,armySiege:army.siege,armyMove:army.move,hostOwner:state.regions.find(region=>region.id===city.theater).owner};
 },setup);
 assert.equal(result.month,6);assert.deepEqual(result.outcome?.accepted,true);
 assert.equal(result.pending,null);assert.equal(result.pact,result.reciprocal);
 assert.equal(result.aid.peerId,setup.peerId);assert.equal(result.aid.food,2);assert.ok(result.aid.soldiers>0&&result.aid.soldiers<=200);
 assert.equal(result.armySiege.localEntityId,setup.cityId);assert.equal(result.armyMove,null);
 assert.equal(result.hostOwner,setup.hostOwner);assert.deepEqual(errors,[]);
 console.log('Two nonplayer cities formed a paid, delayed defense compact under a real siege and transferred finite aid without altering theater title or the held army.');
}finally{await browser.close()}
