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
  state.seed=2;
  for(const id of ['commagene','chalcis','generated:armenia']){recordLocalDiscovery(state,state.player,id,3,'council_contact');state.relations[[state.player,id].sort().join(':')]=80}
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
 const memberPins=page.locator('.organization-pin[data-local=true]');
 assert.ok(await memberPins.count()>0);
 assert.equal(await memberPins.locator('b').allTextContents().then(symbols=>symbols.filter(s=>s==='★').length),1);
 assert.equal(await page.locator('.organization-pin[data-local=false]').count(),0);
 await page.locator('#map-mode-details select[aria-label="Select organization"]').selectOption('local-league:1');
 await page.locator('#map-mode-details').getByText('CHARTER & MEMBER ACCOUNTS').click();
 const charter=await page.locator('#map-mode-details').innerText();
 assert.match(charter,/Founded: .*BCE/);
 assert.match(charter,/Military obligation: Finite stored food/);
 assert.match(charter,/Financial commitments: .*3¤/);
 assert.match(charter,/Your diplomatic standing: .*80/);
 assert.match(charter,/Candidates reflect reports received by your court/);
 await page.locator('#map-mode-details').getByText('PROPOSE ADMISSION VOTE · 2 TREASURY').click();
 assert.match(await page.locator('#map-mode-details').innerText(),/Voting/);
 for(let i=0;i<7;i++)await page.locator('#advance').click();
 await page.locator('#save').click();
 const governed=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(governed.world.localLeagueMotions[0].status,'passed');
 assert.equal(governed.world.localLeagueAdmissions[0].status,'accepted');
 assert.ok(governed.world.localLeagues[0].members.includes('generated:armenia'));
 assert.ok(governed.localDiscovery.commagene?.chalcis?.level>=3,'founding signatories learned the charter roster');
 assert.ok(governed.localDiscovery.chalcis?.['generated:armenia']?.level>=3,'an existing member learned the admitted court');
 assert.ok(governed.localDiscovery['generated:armenia']?.chalcis?.level>=3,'the admitted court received the charter roster');
 assert.equal(governed.controlKnowledge[governed.player]?.armenia?.source,'league_admission_reply','the returned admission courier updated only the sponsor report');
 await page.locator('#map-mode-details label:has-text("Proposed quarterly dues") select').selectOption('0');
 await page.locator('#map-mode-details').getByText('PROPOSE DUES VOTE · 2 TREASURY').click();
 assert.match(await page.locator('#map-mode-details').innerText(),/Voting/);
 assert.deepEqual(errors,[]);

 await page.evaluate(async state=>{
  const {proposeLocalLeagueMotion,advanceLocalLeagueMotions}=await import('/local-league-governance.js');
  const {leaveLocalLeague}=await import('/local-leagues.js');
  const c=state.world.localLeagues[0];
  for(const id of ['chalcis','generated:armenia'])state.relations[[id,'commagene'].sort().join(':')]=100;
  if(!proposeLocalLeagueMotion(state,c.id,state.player,'leadership','commagene').ok)throw Error('Leader election could not open');
  for(let i=0;i<3;i++){state.month++;if(state.month>12){state.month=1;state.year++}advanceLocalLeagueMotions(state)}
  if(c.leader!=='commagene'||!leaveLocalLeague(state,c.id,'commagene').ok||!c.actingLeader)throw Error('Acting coordinator was not appointed');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
 },governed);
 await page.reload();await page.waitForFunction(()=>typeof document.querySelector('#map-mode')?.onchange==='function');
 await page.locator('#map-mode').selectOption('organization');
 await page.locator('#map-mode-details select[aria-label="Select organization"]').selectOption('local-league:1');
 assert.match(await page.locator('#map-mode-details').innerText(),/Acting coordinator: .*member-majority ballot/);
 await page.locator('#return-campaign').click();await page.waitForURL(base+'/',{waitUntil:'domcontentloaded'});
 assert.match(await page.locator('.local-council').innerText(),/acting; member ballot pending/);
 await page.locator('#open-atlas').click();await page.waitForURL('**/map-lab/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof document.querySelector('#map-mode')?.onchange==='function');
 await page.locator('#map-mode').selectOption('organization');
 await page.locator('#map-mode-details select[aria-label="Select organization"]').selectOption('local-league:1');
 await page.locator('#map-mode-details label:has-text("New leader") select').selectOption('generated:anatolia');
 await page.locator('#map-mode-details').getByText('PROPOSE LEADER VOTE · 2 TREASURY').click();
 for(let i=0;i<3;i++)await page.locator('#advance').click();
 await page.locator('#save').click();
 const confirmed=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(confirmed.world.localLeagueMotions.filter(motion=>motion.kind==='leadership'&&motion.target==='generated:anatolia').at(-1)?.status,'passed');
 assert.equal(confirmed.world.localLeagues[0].leader,'generated:anatolia');
 assert.equal(confirmed.world.localLeagues[0].actingLeader,undefined);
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

 await page.goto(base+'/',{waitUntil:'domcontentloaded'});
 await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1');
  const {configureStartingDifficulty}=await import('/difficulty.js?v=world-main-merge-1');
  const {startLocalCampaign}=await import('/local-campaign.js?v=world-main-merge-1');
  const {proposeLocalLeague,advanceLocalLeagueOffers}=await import('/local-leagues.js');
  const {recordLocalDiscovery}=await import('/local-discovery.js?v=world-main-merge-1');
  const {proposeLocalLeagueMotion,advanceLocalLeagueMotions,advanceLocalLeagueAdmissions}=await import('/local-league-governance.js');
  const {syncLocalLeagueAdmissionLetters}=await import('/epistulae.js?v=world-main-merge-1');
  const state=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:6});
  startLocalCampaign(state,'massilia');state.seed=1;
  for(const x of ['generated:narbo','bibracte','generated:hispaniaN'])for(const y of ['generated:narbo','bibracte','generated:hispaniaN','massilia'])if(x!==y)state.relations[[x,y].sort().join(':')]=80;
  recordLocalDiscovery(state,'generated:narbo','generated:hispaniaN',3,'local_court_scout');
  if(!proposeLocalLeague(state,'generated:narbo',['bibracte','generated:hispaniaN']).ok)throw Error('League proposal failed');
  for(let i=0;i<4;i++){state.month++;advanceLocalLeagueOffers(state)}
  if(state.controlKnowledge['generated:narbo']?.hispaniaN?.source!=='league_reply')throw Error('A returned charter courier did not update its own court report');
  const league=state.world.localLeagues[0];
  if(!proposeLocalLeagueMotion(state,league.id,'generated:narbo','admission','massilia').ok)throw Error('Membership ballot failed');
  for(let i=0;i<5;i++){state.month++;advanceLocalLeagueMotions(state);advanceLocalLeagueAdmissions(state)}
  syncLocalLeagueAdmissionLetters(state);
  // Once the majority has voted, the leader's private hostility has no
  // additional veto over the player's own acceptance.
  state.relations[['generated:narbo','massilia'].sort().join(':')]=-80;
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state}));
 });
 await page.reload();await page.locator('#mail-open').click();
 assert.match(await page.locator('.mail-letter').innerText(),/membership invitation/);
 await page.locator('[data-mail-reply="accept_local_league_admission"]').click();
 await page.locator('#mail-close').click();
 await page.locator('#step').click();await page.locator('#step').click();
 await page.locator('#new').click();await page.locator('[data-slot="save"]').click();
 const joined=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(joined.world.localLeagueAdmissions[0].status,'accepted');
 assert.ok(joined.world.localLeagues[0].members.includes('massilia'));
 assert.deepEqual(errors,[]);
 console.log('Regional league proposal, ballots, charter map and player mail passed in Chromium.');
 // A second city has no cash at dues collection. It can petition the
 // council without paying a filing fee or editing the public reserve.
 await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1');
  const {configureStartingDifficulty}=await import('/difficulty.js?v=world-main-merge-1');
  const {startLocalCampaign}=await import('/local-campaign.js?v=world-main-merge-1');
  const {recordLocalDiscovery}=await import('/local-discovery.js?v=world-main-merge-1');
  const {proposeLocalLeague,advanceLocalLeagueOffers,advanceLocalLeagues,localLeagueEntity}=await import('/local-leagues.js');
  const state=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:6});
  startLocalCampaign(state,'generated:anatolia');state.seed=1;
  for(const id of ['commagene','chalcis']){
   recordLocalDiscovery(state,state.player,id,3,'council_contact');
   state.relations[[state.player,id].sort().join(':')]=80;
  }
  if(!proposeLocalLeague(state,state.player,['commagene','chalcis']).ok)throw Error('Charter failed');
  for(let i=0;i<4;i++){state.month++;advanceLocalLeagueOffers(state)}
  state.factions[state.player].treasury=0;
  localLeagueEntity(state,state.player).treasury=0;
  state.month=6;
  advanceLocalLeagues(state);
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
 });
 await page.goto(base+'/map-lab/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof document.querySelector('#map-mode')?.onchange==='function');
 const chooseLeague=async()=>{
  await page.locator('#map-mode').selectOption('organization');
  await page.locator('#map-mode-details select[aria-label="Select organization"]').selectOption('local-league:1');
 };
 await chooseLeague();
 await page.locator('[data-request-relief]').click();
 assert.match(await page.locator('#map-mode-details').innerText(),/Voting: league relief/);
 assert.equal(await page.locator('[data-request-relief]').count(),0);
 await page.locator('#save').click();
 await page.locator('#load').click();
 for(let i=0;i<3;i++)await page.locator('#advance').click();
 await chooseLeague();
 assert.match(await page.locator('[data-local-relief]').innerText(),/received 4¤/);
 await page.locator('#save').click();
 const aid=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')).world.localLeagueMotions.find(m=>m.kind==='relief'));
 assert.equal(aid.paid,4);assert.equal(aid.status,'passed');
 await page.locator('#language').click();
 assert.match(await page.locator('[data-local-relief]').innerText(),/获拨 4¤/);
 assert.deepEqual(errors,[]);
 console.log('A cashless city requested a grant, reloaded the pending vote and received one funded payment with a bilingual record.');
}finally{await browser.close()}
