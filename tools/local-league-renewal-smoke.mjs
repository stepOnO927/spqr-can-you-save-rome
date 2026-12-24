import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const base=process.env.SPQR_TEST_URL||`http://127.0.0.1:${process.env.SPQR_SMOKE_PORT||5173}`;
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
try{
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','en'));
 await page.goto(base+'/map-lab/',{waitUntil:'domcontentloaded'});
 const oldExpiry=await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1');
  const {configureStartingDifficulty}=await import('/difficulty.js?v=world-main-merge-1');
  const {startLocalCampaign}=await import('/local-campaign.js?v=world-main-merge-1');
  const {recordLocalDiscovery}=await import('/local-discovery.js?v=world-main-merge-1');
  const {proposeLocalLeague,advanceLocalLeagueOffers}=await import('/local-leagues.js');
  const state=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:6});
  startLocalCampaign(state,'generated:anatolia');state.seed=2;
  for(const id of ['commagene','chalcis']){recordLocalDiscovery(state,state.player,id,3,'council_contact');state.relations[[state.player,id].sort().join(':')]=80}
  if(!proposeLocalLeague(state,state.player,['commagene','chalcis']).ok)throw Error('League proposal failed');
  for(let i=0;i<4;i++){state.month++;if(state.month>12){state.month=1;state.year++}advanceLocalLeagueOffers(state)}
  const league=state.world.localLeagues[0],expiry=league.expiresAt,near=expiry-6;
  if(league.status!=='active')throw Error('League not formed');
  state.year=Math.floor((near-1)/12);state.month=near-state.year*12;
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
  return expiry;
 });
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('.city-marker').first().waitFor();
 await page.locator('#map-mode').selectOption('organization');
 await page.locator('#map-mode-details select[aria-label="Select organization"]').selectOption('local-league:1');
 assert.match(await page.locator('#map-mode-details').innerText(),/Charter expires: \d{1,2}\/\d+ BCE/);
 await page.locator('#map-mode-details').getByRole('button',{name:'PROPOSE THREE-YEAR RENEWAL · 2 TREASURY'}).click();
 assert.match(await page.locator('#map-mode-details').innerText(),/Voting: renewal/);
 for(let i=0;i<3;i++)await page.locator('#advance').click();
 await page.locator('#save').click();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 const league=saved.world.localLeagues[0],motion=saved.world.localLeagueMotions.find(item=>item.kind==='renewal');
 assert.equal(motion.status,'passed');assert.equal(league.expiresAt,oldExpiry+36);
 assert.equal(league.renewals.length,1);assert.equal(league.renewals[0].motionId,motion.id);
 assert.equal(saved.regions.find(region=>region.id==='anatolia').localEntities.find(site=>site.id==='generated:anatolia').legalSovereign,'generated:anatolia');
 assert.deepEqual(errors,[]);
 console.log('A player court proposed a three-year local-league renewal in Map Lab; the members voted, the charter preserved its remaining term, and the saved campaign kept each court sovereign.');
}finally{await browser.close()}
