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
  const {advanceLocalEntities,localEntity}=await import('/local-polities.js');
  const state=configureStartingDifficulty(newGame('senate'),'hard',false,{localSeed:3});
  const court=localEntity(state,'generated:syria'),peer=localEntity(state,'commagene');
  if(court?.type!=='microstate'||peer?.type!=='microstate')throw Error('seeded Syrian microstate fixture changed');
  court.food=15;court.treasury=25;court.militia=900;peer.food=20;peer.militia=1000;
  state.factions.senate.treasury=0;state.relations[[court.id,peer.id].sort().join(':')]=30;
  state.armies.push({id:'eastern-threat',owner:'egypt',region:'syria',men:4000,move:null,siege:null});
  state.wars.push(['senate','egypt']);state.month=4;advanceLocalEntities(state);
  if(court.npcPeerDefenseOffer?.host!==peer.id)throw Error('microstate did not send its funded defense envoy');
  state.armies=state.armies.filter(army=>army.id!=='eastern-threat');
  state.wars=state.wars.filter(war=>!war.includes('egypt'));
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
  return court.name[0].toUpperCase();
 });
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('#status').waitFor({state:'hidden',timeout:60000});
 const marker=page.locator(`.city-marker[data-city="${name}"]`);
 await marker.waitFor({state:'visible'});await marker.click();
 await page.waitForFunction(()=>document.querySelector('#command-detail')?.textContent?.includes('MICROSTATE'));
 assert.match(await page.locator('#command-detail').innerText(),/MICROSTATE/);
 for(let i=0;i<2;i++)await page.locator('#advance').click();
 await marker.click();
 await page.waitForFunction(()=>document.querySelector('#command-detail')?.textContent?.includes('1 neighboring defense compact'));
 assert.match(await page.locator('#command-detail').innerText(),/1 neighboring defense compact/);
 await page.locator('#save').click();
 const check=()=>page.evaluate(()=>{
  const state=JSON.parse(localStorage.getItem('spqr-save-1'));
  const syria=state.regions.find(region=>region.id==='syria');
  const court=syria.localEntities.find(entity=>entity.id==='generated:syria');
  const peer=syria.localEntities.find(entity=>entity.id==='commagene');
  return {year:state.year,month:state.month,accepted:court.lastNpcDefenseOutcome?.accepted,expires:court.peerDefenseRights?.commagene,reciprocal:peer.peerDefenseRights?.[court.id],owner:syria.owner,courtController:court.controller,peerController:peer.controller};
 });
 const saved=await check();
 assert.deepEqual(saved,{year:-49,month:6,accepted:true,expires:saved.year*12+saved.month+24,reciprocal:saved.expires,owner:'senate',courtController:'generated:syria',peerController:'commagene'});
 await page.locator('#load').click();
 await marker.waitFor({state:'visible'});await marker.click();
 await page.waitForFunction(()=>document.querySelector('#command-detail')?.textContent?.includes('1 neighboring defense compact'));
 assert.match(await page.locator('#command-detail').innerText(),/1 neighboring defense compact/);
 assert.deepEqual(await check(),saved);
 assert.deepEqual(errors,[]);
 console.log('Seeded microstate completed a reciprocal defense compact in Map Lab and retained it across save/load.');
}finally{await browser.close()}
