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
  const state=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:6});
  startLocalCampaign(state,'generated:anatolia');
  state.seed=1;
  for(const id of ['commagene','chalcis']){recordLocalDiscovery(state,state.player,id,3,'council_contact');state.relations[[state.player,id].sort().join(':')]=80}
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state}));
 });
 await page.reload();await page.locator('[data-local-league-propose]').waitFor();
 await page.locator('[data-local-league-first]').selectOption('commagene');
 await page.locator('[data-local-league-second]').selectOption('chalcis');
 await page.locator('[data-local-league-propose]').click();
 assert.match(await page.locator('.local-council').innerText(),/in transit/);
 for(let i=0;i<4;i++)await page.locator('#step').click();
 assert.match(await page.locator('.local-council').innerText(),/REGIONAL DEFENSE LEAGUE/);
 await page.locator('#open-atlas').click();
 await page.waitForURL('**/map-lab/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof document.querySelector('#map-mode')?.onchange==='function');
 await page.locator('#map-mode').selectOption('organization');
 const details=await page.locator('#map-mode-details').innerText();
 assert.match(details,/REGIONAL DEFENSE LEAGUE|Regional defense league/);
 assert.match(details,/not their entire host theaters/);
 await page.locator('#map-mode-details select').selectOption('local-league:1');
 assert.deepEqual(errors,[]);

 await page.goto(base+'/',{waitUntil:'domcontentloaded'});
 await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1');
  const {configureStartingDifficulty}=await import('/difficulty.js?v=world-main-merge-1');
  const {startLocalCampaign}=await import('/local-campaign.js?v=world-main-merge-1');
  const {proposeLocalLeague,advanceLocalLeagueOffers}=await import('/local-leagues.js');
  const {syncLocalLeagueLetters}=await import('/epistulae.js?v=world-main-merge-1');
  const state=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:6});
  startLocalCampaign(state,'massilia');
  state.seed=1;
  if(!proposeLocalLeague(state,'generated:narbo',['massilia','bibracte']).ok)throw Error('AI invitation failed');
  for(let i=0;i<2;i++){state.month++;advanceLocalLeagueOffers(state)}
  syncLocalLeagueLetters(state);
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state}));
 });
 await page.reload();await page.locator('#mail-open').click();
 assert.match(await page.locator('.mail-letter').innerText(),/regional league/);
 await page.locator('[data-mail-reply="accept_local_league"]').click();
 assert.match(await page.locator('.mail-letter').innerText(),/replied|Replied/);
 assert.deepEqual(errors,[]);
 console.log('Regional league proposal, charter map and player mailbox passed in Chromium.');
}finally{await browser.close()}
