import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];
const base=`http://127.0.0.1:${process.env.SPQR_SMOKE_PORT||5173}`;
page.on('pageerror',error=>errors.push(error.message));
try{
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','zh'));
 await page.goto(`${base}/`,{waitUntil:'domcontentloaded'});
 await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1'),s=newGame('caesar');
  for(const [a,b] of [['caesar','egypt'],['caesar','numidia'],['egypt','numidia']])s.relations[[a,b].sort().join(':')]=40;
  s.world.diplomaticKnowledge.caesar={egypt:{id:'egypt',kind:'agreement',status:'active',parties:['caesar','egypt'],year:s.year,month:s.month},numidia:{id:'numidia',kind:'agreement',status:'active',parties:['caesar','numidia'],year:s.year,month:s.month}};
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state:s}));
 });
 await page.reload();await page.locator('[data-tab="government"]').click();
 await page.locator('#commercial-first').selectOption('egypt');await page.locator('#commercial-second').selectOption('numidia');
 await page.locator('#commercial-name').fill('League of Three Ports');await page.locator('#commercial-propose').click();
 assert.match(await page.locator('#commercial-propose').locator('..').innerText(),/League of Three Ports.*等待回信/);
 await page.locator('#new').click();await page.locator('[data-slot="save"]').click();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(saved.world.commercialLeagueOffers[0].status,'pending');assert.equal(saved.world.commercialLeagues.length,0);
 await page.locator('#new').click();await page.locator('[data-slot="load"]').click();await page.locator('[data-tab="government"]').click();
 assert.match(await page.locator('#commercial-propose').locator('..').innerText(),/等待回信/);
 await page.evaluate(async()=>{
  const {advanceCommercialLeagueOffers,advanceCommercialLeagues}=await import('/commercial-leagues.js?v=city-league-2');
  const s=JSON.parse(localStorage.getItem('spqr-save-1'));
  for(let i=0;i<4;i++){s.month++;advanceCommercialLeagueOffers(s,()=>.5)}
  if(!s.world.commercialLeagues.length)throw Error('League failed to form in browser setup');
  s.wars=[];s.month=6;s.factions.caesar.food=40;s.factions.egypt.food=20;s.factions.numidia.food=28;
  advanceCommercialLeagues(s);
  if(s.world.commercialLeagues[0].transfers[0]?.status!=='transit')throw Error('No physical league cargo dispatched');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state:s}));
 });
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof document.querySelector('#map-mode')?.onchange==='function');
 await page.locator('#map-mode').selectOption('organization');
 assert.match(await page.locator('#map-mode-details').innerText(),/League of Three Ports/);
 assert.match(await page.locator('#map-mode-details').innerText(),/公库/);
 assert.match(await page.locator('#map-mode-details').innerText(),/运输中/);
 await page.locator('#map-mode-details summary').filter({hasText:'同盟章程与成员账目'}).click();
 const charter=await page.locator('#map-mode-details').innerText();
 for(const fact of ['创始政权','共同目标','入盟条件','贸易义务','成员缴费与欠费','近期分歧'])assert.match(charter,new RegExp(fact));
 await page.locator('#map-mode-details [data-commercial-import-focus]').selectOption('grain');
 await page.locator('#save').click();
 const cargoSave=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(cargoSave.world.commercialLeagues[0].importFocus.caesar,'grain');
 assert.equal(cargoSave.world.commercialLeagues[0].transfers[0].status,'transit');
 assert.equal(cargoSave.world.commercialLeagues[0].transfers[0].leg,0);
 assert.equal(cargoSave.factions.egypt.food,20);
 const progressed=await page.evaluate(async()=>{
  const {advanceCommercialLeagues}=await import('/commercial-leagues.js?v=city-league-2');
  const s=JSON.parse(localStorage.getItem('spqr-save-1'));
  s.month++;advanceCommercialLeagues(s);
  return s.world.commercialLeagues[0].transfers[0];
 });
 assert.equal(progressed.leg,1);
 assert.equal(progressed.status,'transit');
 const dissolution=page.locator('#map-mode-details [data-commercial-motion][data-motion-kind="dissolution"]');
 await dissolution.click();assert.match(await dissolution.innerText(),/确认提出解散表决/);await dissolution.click();
 assert.match(await page.locator('#map-mode-details').innerText(),/待表决/);
 await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1'),league=await import('/commercial-leagues.js?v=city-league-2');
  const s=newGame('caesar');
  for(const [a,b] of [['caesar','egypt'],['caesar','numidia'],['egypt','numidia']])s.relations[[a,b].sort().join(':')]=40;
  s.world.diplomaticKnowledge.caesar={egypt:{kind:'agreement',status:'active',parties:['caesar','egypt']},numidia:{kind:'agreement',status:'active',parties:['caesar','numidia']}};
  if(!league.proposeCommercialLeague(s,'caesar',['egypt','numidia']).ok)throw Error('Cannot set up campaign council');
  for(let i=0;i<4;i++){s.month++;league.advanceCommercialLeagueOffers(s,()=>.5)}
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state:s}));
 });
 await page.goto(`${base}/`,{waitUntil:'domcontentloaded'});
 await page.locator('[data-tab="government"]').click();
 assert.match(await page.locator('[data-commercial-motion][data-motion-kind="dissolution"]').locator('..').innerText(),/成员议事/);
 await page.locator('[data-commercial-import-focus]').selectOption('horses');
 await page.locator('#new').click();await page.locator('[data-slot="save"]').click();
 assert.equal((await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')))).world.commercialLeagues[0].importFocus.caesar,'horses');
 await page.locator('#new').click();await page.locator('[data-slot="load"]').click();await page.locator('[data-tab="government"]').click();
 assert.equal(await page.locator('[data-commercial-import-focus]').inputValue(),'horses');
 const campaignDissolution=page.locator('[data-commercial-motion][data-motion-kind="dissolution"]');await campaignDissolution.click();await campaignDissolution.click();
 assert.match(await page.locator('.rule-block').filter({hasText:'成员议事'}).last().innerText(),/待表决/);
 await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1');
  const league=await import('/commercial-leagues.js?v=city-league-2');
  const {syncCommercialLeagueLetters}=await import('/epistulae.js?v=world-main-merge-1');
  const s=newGame('caesar');
  for(const [a,b] of [['caesar','egypt'],['caesar','numidia'],['egypt','numidia']])s.relations[[a,b].sort().join(':')]=40;
  s.world.diplomaticKnowledge.egypt={caesar:{id:'caesar',kind:'agreement',status:'active',parties:['egypt','caesar'],year:s.year,month:s.month},numidia:{id:'numidia',kind:'agreement',status:'active',parties:['egypt','numidia'],year:s.year,month:s.month}};
  if(!league.proposeCommercialLeague(s,'egypt',['caesar','numidia']).ok)throw Error('AI league invitation failed');
  for(let i=0;i<2;i++){s.month++;league.advanceCommercialLeagueOffers(s,()=>.5)}
  syncCommercialLeagueLetters(s);
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state:s}));
 });
 await page.goto(`${base}/`,{waitUntil:'domcontentloaded'});
 await page.locator('#mail-open').click();
 const accept=page.locator('[data-mail-reply="accept_commercial_league"]');
 assert.match(await page.locator('.mail-letter').innerText(),/商业同盟邀请/);
 await accept.click();assert.match(await accept.innerText(),/确认接受/);await accept.click();
 await page.locator('#mail-close').click();await page.locator('#new').click();await page.locator('[data-slot="save"]').click();
 const answered=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(answered.world.commercialLeagueOffers[0].playerDecision,'accepted');
 assert.equal(answered.world.commercialLeagues.length,0);
 await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1');
  const league=await import('/commercial-leagues.js?v=city-league-2');
  const s=newGame('armenia');s.wars=[];
  for(const [a,b] of [['armenia','parthia'],['armenia','galatia'],['galatia','parthia']])s.relations[[a,b].sort().join(':')]=40;
  s.world.diplomaticKnowledge.armenia={};
  for(const id of ['parthia','galatia'])s.world.diplomaticKnowledge.armenia[`contact:${id}`]={id:`contact:${id}`,kind:'agreement',status:'active',parties:['armenia',id],year:s.year,month:s.month};
  if(!league.proposeCommercialLeague(s,'armenia',['parthia','galatia']).ok)throw Error('Cannot set up commodity charter');
  for(let i=0;i<4;i++){s.month++;league.advanceCommercialLeagueOffers(s,()=>.5)}
  if(!s.world.commercialLeagues.length)throw Error('Commodity charter did not form');
  s.borderPolicies.parthia.commercial='closed';
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state:s}));
 });
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof document.querySelector('#markets')?.onclick==='function');
 await page.locator('#markets').click();
 assert.ok(await page.locator('#market-origin option[value="parthia"]').count());
 await page.locator('#market-origin').selectOption('parthia');
 await page.locator('#market-commodity').selectOption('horses');
 assert.equal(await page.locator('#market-order').isEnabled(),true);
 await page.locator('#market-order').click();
 await page.locator('#save').click();
 const commoditySave=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(commoditySave.markets.shipments.at(-1).commodity,'horses');
 assert.equal(commoditySave.markets.shipments.at(-1).status,'traveling');
 assert.equal(commoditySave.markets.shipments.at(-1).seller,'parthia');
 assert.equal(commoditySave.markets.shipments.at(-1).buyer,'armenia');
 await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1');
  const {configureStartingDifficulty}=await import('/difficulty.js?v=world-main-merge-1');
  const {startLocalCampaign}=await import('/local-campaign.js?v=world-main-merge-1');
  const s=configureStartingDifficulty(newGame('caesar'),'standard',false,{localSeed:6});
  startLocalCampaign(s,'generated:anatolia');
  for(const id of ['armenia','galatia'])s.relations[[s.player,id].sort().join(':')]=40;
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state:s}));
 });
 await page.goto(`${base}/`,{waitUntil:'domcontentloaded'});
 await page.locator('[data-tab="government"]').click();
 await page.locator('#commercial-first').selectOption('armenia');
 await page.locator('#commercial-second').selectOption('galatia');
 await page.locator('#commercial-name').fill('League of Xanthion Roads');
 await page.locator('#commercial-propose').click();
 await page.locator('#new').click();await page.locator('[data-slot="save"]').click();
 const cityOffer=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(cityOffer.world.commercialLeagueOffers[0].leader,'generated:anatolia');
 assert.equal(cityOffer.regions.some(region=>region.owner===cityOffer.player),false);
 await page.evaluate(async()=>{
  const {advanceCommercialLeagueOffers}=await import('/commercial-leagues.js?v=city-league-2');
  const s=JSON.parse(localStorage.getItem('spqr-save-1'));
  for(let i=0;i<4;i++){s.month++;advanceCommercialLeagueOffers(s,()=>.5)}
  if(s.world.commercialLeagues[0]?.leader!==s.player)throw Error('City league failed to form');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state:s}));
 });
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof document.querySelector('#map-mode')?.onchange==='function');
 await page.locator('#map-mode').selectOption('organization');
 assert.match(await page.locator('#map-mode-details').innerText(),/League of Xanthion Roads/);
 await page.locator('#save').click();
 const cityLeague=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(cityLeague.world.commercialLeagues[0].parties[0],cityLeague.player);
 assert.equal(cityLeague.regions.some(region=>region.owner===cityLeague.player),false);
 await page.locator('#map-mode-details [data-commercial-import-focus]').selectOption('iron');
 await page.locator('#save').click();
 const cityFocus=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(cityFocus.world.commercialLeagues[0].importFocus[cityFocus.player],'iron');
 await page.evaluate(async()=>{
  const {advanceCommercialLeagues}=await import('/commercial-leagues.js?v=city-league-2');
  const {localCityMarket}=await import('/local-city-markets.js');
  const s=JSON.parse(localStorage.getItem('spqr-save-1')),city=s.regions.flatMap(r=>r.localEntities||[]).find(e=>e.id===s.player),market=localCityMarket(s,s.player);
  s.month=6;s.wars=[];market.lastTick=s.year*12+s.month;
  for(const id of s.world.commercialLeagues[0].parties)s.factions[id].food=28;
  market.goods.iron.stock=0;
  for(const r of s.regions.filter(r=>s.world.commercialLeagues[0].parties.includes(r.owner)))s.markets.regions[r.id].goods.iron.stock=0;
  s.markets.regions.armenia.goods.iron.stock=12;
  const hostStock=s.markets.regions[city.theater].goods.iron.stock;
  advanceCommercialLeagues(s);
  const cargo=s.world.commercialLeagues[0].transfers[0];
  if(cargo?.commodity!=='iron'||cargo.to!==s.player||s.markets.regions[city.theater].goods.iron.stock!==hostStock)throw Error('City iron import used the host theater or failed to depart');
  const travelMonths=cargo.remaining;
  for(let i=0;i<travelMonths;i++){if(++s.month>12){s.month=1;s.year++}advanceCommercialLeagues(s)}
  if(cargo.status!=='delivered'||market.goods.iron.stock<1)throw Error('Measured iron did not reach the city ledger');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state:s}));
 });
 await page.goto(`${base}/`,{waitUntil:'domcontentloaded'});
 await page.locator('[data-tab="government"]').click();
 assert.match(await page.locator('.local-council').innerText(),/城邦独立货物库存/);
 assert.equal(await page.locator('[data-commercial-import-focus]').inputValue(),'iron');
 await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1'),league=await import('/commercial-leagues.js?v=city-league-2');
  const s=newGame('caesar');
  for(const [a,b] of [['caesar','egypt'],['caesar','numidia'],['egypt','numidia']])s.relations[[a,b].sort().join(':')]=40;
  s.world.diplomaticKnowledge.caesar={egypt:{kind:'agreement',status:'active',parties:['caesar','egypt']},numidia:{kind:'agreement',status:'active',parties:['caesar','numidia']}};
  if(!league.proposeCommercialLeague(s,'caesar',['egypt','numidia']).ok)throw Error('Cannot form material league');
  for(let i=0;i<4;i++){s.month++;league.advanceCommercialLeagueOffers(s,()=>.5)}
  s.month=6;s.wars=[];
  for(const id of ['caesar','egypt','numidia'])s.factions[id].food=28;
  const origin=s.regions.find(region=>region.owner==='caesar').id;
  for(const region of s.regions.filter(region=>region.owner==='caesar'))s.markets.regions[region.id].goods.timber.stock=0;
  for(const region of s.regions.filter(region=>region.owner==='egypt'))s.markets.regions[region.id].goods.timber.stock=0;
  s.markets.regions[origin].goods.timber.stock=12;
  league.advanceCommercialLeagues(s);
  if(s.world.commercialLeagues[0].transfers[0]?.commodity!=='timber')throw Error('No finite timber convoy');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state:s}));
 });
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof document.querySelector('#map-mode')?.onchange==='function');
 await page.locator('#map-mode').selectOption('organization');
 assert.match(await page.locator('#map-mode-details').innerText(),/木材.*运输中/);
 await page.locator('#save').click();
 const materialSave=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(materialSave.world.commercialLeagues[0].transfers[0].commodity,'timber');
 assert.equal(materialSave.markets.regions[materialSave.world.commercialLeagues[0].transfers[0].origin].goods.timber.stock,11);
 const cargoLetter=await page.evaluate(async()=>{
  const {advanceCommercialLeagues}=await import('/commercial-leagues.js?v=city-league-2');
  const {syncCommercialLeagueCargoLetters}=await import('/epistulae.js?v=world-main-merge-1');
  const s=JSON.parse(localStorage.getItem('spqr-save-1')),cargo=s.world.commercialLeagues[0].transfers[0];
  for(let i=0;i<48&&cargo.status==='transit';i++){
   s.month++;if(s.month>12){s.month=1;s.year++}
   advanceCommercialLeagues(s);
  }
  if(cargo.status!=='delivered')throw Error('Timber did not arrive');
  syncCommercialLeagueCargoLetters(s);
  const letter=s.mail.messages.find(message=>message.id===cargo.mailId);
  if(!letter)throw Error('No dated member cargo letter');
  return {body:letter.body[0],year:letter.created.year,month:letter.created.month,cargoYear:cargo.delivered.year,cargoMonth:cargo.delivered.month};
 });
 assert.match(cargoLetter.body,/timber.*paid to us/);
 assert.equal(cargoLetter.year,cargoLetter.cargoYear);assert.equal(cargoLetter.month,cargoLetter.cargoMonth);
 await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1'),league=await import('/commercial-leagues.js?v=city-league-2'),s=newGame('caesar');
  for(const [a,b] of [['caesar','egypt'],['caesar','numidia'],['egypt','numidia']])s.relations[[a,b].sort().join(':')]=40;
  s.world.diplomaticKnowledge.caesar={egypt:{kind:'agreement',status:'active',parties:['caesar','egypt']},numidia:{kind:'agreement',status:'active',parties:['caesar','numidia']}};
  if(!league.proposeCommercialLeague(s,'caesar',['egypt','numidia']).ok)throw Error('Cannot prepare dues council');
  for(let i=0;i<4;i++){s.month++;league.advanceCommercialLeagueOffers(s,()=>.5)}
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state:s}));
 });
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof document.querySelector('#map-mode')?.onchange==='function');
 await page.locator('#map-mode').selectOption('organization');
 await page.locator('#map-mode-details select[id^="commercial-dues-"]').selectOption('1');
 await page.locator('#map-mode-details [data-commercial-motion][data-motion-kind="dues"]').click();
 await page.locator('#save').click();
 const duesSave=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(duesSave.world.commercialLeagueMotions.at(-1).quarterlyDues,1);
 await page.evaluate(async()=>{
  const politics=await import('/commercial-league-politics.js?v=city-league-1'),league=await import('/commercial-leagues.js?v=city-league-2');
  const s=JSON.parse(localStorage.getItem('spqr-save-1')),m=s.world.commercialLeagueMotions.at(-1),c=s.world.commercialLeagues[0];
  s.month++;if(s.month>12){s.month=1;s.year++}
  politics.voteCommercialLeagueMotion(s,m.id,'egypt','yes');politics.voteCommercialLeagueMotion(s,m.id,'numidia','yes');
  for(let i=0;i<3;i++){s.month++;if(s.month>12){s.month=1;s.year++}politics.advanceCommercialLeagueMotions(s)}
  if(c.charter.quarterlyDues!==1)throw Error('Dues amendment did not pass');
  s.factions.caesar.treasury=0;s.factions.egypt.treasury=10;s.factions.numidia.treasury=10;
  while((s.year*12+s.month)%3!==0){s.month++;if(s.month>12){s.month=1;s.year++}}
  c.lastTradeAt=s.year*12+s.month;league.advanceCommercialLeagues(s);
  if(c.duesArrears.caesar!==1)throw Error('Quarterly arrears were not recorded');
  s.factions.caesar.treasury=1;
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state:s}));
 });
 await page.goto(`${base}/`,{waitUntil:'domcontentloaded'});await page.locator('[data-tab="government"]').click();
 assert.match(await page.locator('.rule-block').filter({hasText:'成员议事'}).last().innerText(),/本方欠缴: 1/);
 await page.locator('[data-commercial-arrears]').click();
 await page.locator('#new').click();await page.locator('[data-slot="save"]').click();
 const paidSave=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(paidSave.world.commercialLeagues[0].duesArrears.caesar,0);
 await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1'),league=await import('/commercial-leagues.js?v=city-league-2');
  const s=newGame('egypt');
  for(const [a,b] of [['caesar','egypt'],['caesar','numidia'],['egypt','numidia'],['caesar','armenia'],['egypt','armenia'],['numidia','armenia']])s.relations[[a,b].sort().join(':')]=50;
  s.world.diplomaticKnowledge.caesar={egypt:{kind:'agreement',status:'active',parties:['caesar','egypt']},numidia:{kind:'agreement',status:'active',parties:['caesar','numidia']}};
  if(!league.proposeCommercialLeague(s,'caesar',['egypt','numidia'],{autoplayPlayer:true}).ok)throw Error('Cannot prepare succession league');
  for(let i=0;i<4;i++){s.month++;league.advanceCommercialLeagueOffers(s,()=>.5,{autoplayPlayer:true})}
  const c=s.world.commercialLeagues[0];
  if(!league.admitCommercialLeagueMember(s,c.id,'armenia').ok||!league.leaveCommercialLeague(s,c.id,'caesar').ok||c.leader!=='egypt'||!c.actingLeader)throw Error('Founder withdrawal did not appoint a member as acting coordinator');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state:s}));
 });
 await page.goto(`${base}/`,{waitUntil:'domcontentloaded'});await page.locator('[data-tab="government"]').click();
 const successionCouncil=page.locator('.rule-block').filter({hasText:'临时召集者'}).last();
 assert.match(await successionCouncil.innerText(),/临时召集者.*埃及.*等待成员过半表决确认/s);
 const mandate=successionCouncil.locator('[data-commercial-motion][data-motion-kind="leadership"]');
 assert.equal(await mandate.isDisabled(),false);assert.match(await mandate.innerText(),/请求正式任命/);
 await mandate.click();await page.locator('#new').click();await page.locator('[data-slot="save"]').click();
 const successionSave=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(successionSave.world.commercialLeagues[0].actingLeader,true);
 assert.equal(successionSave.world.commercialLeagueMotions.at(-1).sponsor,'egypt');
 assert.deepEqual(errors,[]);
 console.log('Commercial league proposal, city membership, cargo, map dues ballot, saved quarterly collection, campaign arrears payment, and a founder-withdrawal acting coordinator with a player mandate ballot work in the browser.');
}finally{await browser.close()}
