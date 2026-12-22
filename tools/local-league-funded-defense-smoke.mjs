import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const base=process.env.SPQR_TEST_URL||`http://127.0.0.1:${process.env.SPQR_SMOKE_PORT||5173}`;
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
try{
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','en'));
 await page.goto(base+'/',{waitUntil:'domcontentloaded'});
 await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1');
  const {configureStartingDifficulty}=await import('/difficulty.js?v=world-main-merge-1');
  const {startLocalCampaign}=await import('/local-campaign.js?v=world-main-merge-1');
  const {recordLocalDiscovery}=await import('/local-discovery.js?v=world-main-merge-1');
  const {proposeLocalLeague,advanceLocalLeagueOffers}=await import('/local-leagues.js');
  const {localEntity,besiegeLocalEntity}=await import('/local-polities.js');
  const state=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:6});
  startLocalCampaign(state,'generated:anatolia');state.seed=1;
  for(const id of ['commagene','chalcis']){recordLocalDiscovery(state,state.player,id,3,'council_contact');state.relations[[state.player,id].sort().join(':')]=80}
  if(!proposeLocalLeague(state,state.player,['commagene','chalcis']).ok)throw Error('League proposal failed');
  for(let i=0;i<4;i++){state.month++;advanceLocalLeagueOffers(state)}
  const league=state.world.localLeagues[0],target=localEntity(state,'chalcis');
  if(league.status!=='active')throw Error('League did not form');
  league.reserve=1;state.month=6;
  state.armies.push({id:'funded-league-browser-siege',name:['Siege army','围城军'],owner:'caesar',region:target.theater,men:10000,morale:70,skill:3,experience:0,commander:['Captain','军官'],move:null,siege:null});
  if(!besiegeLocalEntity(state,target.id,'funded-league-browser-siege','caesar').ok)throw Error('Siege could not begin');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
 });
 await page.goto(base+'/map-lab/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof document.querySelector('#map-mode')?.onchange==='function');
 await page.locator('#advance').click();
 await page.locator('#save').click();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 const league=saved.world.localLeagues[0],target=saved.regions.flatMap(r=>r.localEntities||[]).find(x=>x.id==='chalcis');
 assert.equal(league.reserve,0);
 assert.equal(league.aidLedger.length,1);
 assert.equal(league.aidLedger[0].food,2);
 assert.equal(league.aidLedger[0].subsidy,1);
 assert.equal(target.siege.defenseAidFrom.length,1);
 assert.equal(target.lastDefenseAid.source,'local_league');
 assert.deepEqual(errors,[]);
 console.log('A finite league reserve paid one real siege-aid subsidy in the atlas browser.');
}finally{await browser.close()}
