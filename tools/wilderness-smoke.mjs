import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const browser=await chromium.launch({headless:true,...(process.env.SPQR_BROWSER_EXECUTABLE?{executablePath:process.env.SPQR_BROWSER_EXECUTABLE}:{}),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
const base=`http://127.0.0.1:${process.env.SPQR_SMOKE_PORT||5173}`;
try{
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','en'));
 await page.goto(`${base}/`,{waitUntil:'domcontentloaded'});
 const barrierName=await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1');
  const {configureStartingDifficulty}=await import('/difficulty.js?v=world-main-merge-1');
  const state=configureStartingDifficulty(newGame('senate'),'expert',false,{localSeed:3});
  const site=state.regions.flatMap(region=>region.localEntities||[]).find(entity=>entity.id==='generated-wilderness:media');
  if(site?.wilderness?.passability!=='impassable'||site.maxFootholdLevel!==0)throw Error('impassable mountain fixture changed');
  state.localDiscovery.senate[site.id]={level:3,year:state.year,month:state.month,source:'field'};
  state.armies.push({id:'barrier-scout',owner:'senate',region:'media',men:2000,move:null});
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
  return site.name[0].toUpperCase();
 });
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 const barrierMarker=page.locator(`.city-marker[data-city="${barrierName}"]`);await barrierMarker.waitFor({state:'visible'});
 await barrierMarker.evaluate(element=>element.click());
 const barrierPanel=await page.locator('#command-detail').innerText();
 assert.match(barrierPanel,/mountain barrier/);assert.match(barrierPanel,/impassable local feature/);
 assert.match(barrierPanel,/no permanent settlement/);assert.match(barrierPanel,/This terrain cannot be surveyed in the field/);
 assert.equal(await page.locator('#wilderness-survey').isDisabled(),true);
 assert.equal(await page.locator('#foothold-build').count(),0);
 await page.goto(`${base}/`,{waitUntil:'domcontentloaded'});
 const geographicName=await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1');
  const {configureStartingDifficulty}=await import('/difficulty.js?v=world-main-merge-1');
  const state=configureStartingDifficulty(newGame('caesar'),'expert',false,{localSeed:1});
  const site=state.regions.flatMap(region=>region.localEntities||[]).find(entity=>entity.id==='generated-wilderness:hispaniaN');
  if(!site||state.localDiscovery.caesar[site.id]?.level!==1)throw Error('geographic frontier fixture changed');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
  return site.name[0].toUpperCase();
 });
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 const geographicMarker=page.locator(`.city-marker[data-city="${geographicName}"]`);await geographicMarker.waitFor({state:'visible'});
 await geographicMarker.evaluate(element=>element.click());
 const geographic=await page.locator('#command-detail').innerText();
 assert.match(geographic,/Known geography/);assert.match(geographic,/Settlement and occupancy await a field survey/);
 assert.doesNotMatch(geographic,/occupancy:/);
 await page.goto(`${base}/`,{waitUntil:'domcontentloaded'});
 const name=await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1');
  const {configureStartingDifficulty}=await import('/difficulty.js?v=world-main-merge-1');
  const state=configureStartingDifficulty(newGame('senate'),'expert',false,{localSeed:1});state.wars=[];
  const site=state.regions.flatMap(region=>region.localEntities||[]).find(entity=>entity.id==='generated-wilderness:hispaniaN');
  if(!site||state.localDiscovery.senate[site.id]?.level<3)throw Error('wilderness not known');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
  return site.name[0].toUpperCase();
 });
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 const marker=page.locator(`.city-marker[data-city="${name}"]`);await marker.waitFor({state:'visible'});
 await marker.evaluate(element=>element.click());
 const initial=await page.locator('#command-detail').innerText();
 assert.match(initial,/WILDERNESS/);assert.match(initial,/Known geography/);assert.match(initial,/Settlement and occupancy await a field survey/);assert.match(initial,/No field survey/);
 const survey=page.locator('#wilderness-survey');assert.equal(await survey.isDisabled(),false);await survey.click();
 assert.match(await page.locator('#command-detail').innerText(),/Field survey needs 2 more/);
 await page.locator('#save').click();await page.locator('#load').click();
 await marker.evaluate(element=>element.click());assert.match(await page.locator('#command-detail').innerText(),/Field survey needs 2 more/);
 await page.locator('#advance').click();await page.locator('#advance').click();await page.locator('#save').click();
 const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 const site=state.regions.flatMap(region=>region.localEntities||[]).find(entity=>entity.id==='generated-wilderness:hispaniaN');
 assert.ok(site.wilderness.surveyedBy.senate);assert.equal(site.controller,null);assert.equal(site.legalSovereign,'senate');
 await marker.evaluate(element=>element.click());
 const after=await page.locator('#command-detail').innerText();assert.match(after,/Classification/);assert.match(after,/occupancy:/);assert.match(after,/Surveyed by us/);assert.match(after,/OUTPOST|FOOTHOLD|CAMP/i);
 await page.goto(`${base}/`,{waitUntil:'domcontentloaded'});
 const aiName=await page.evaluate(async()=>{
  const {newGame,tick}=await import('/engine.js?v=world-main-merge-1');
  const {configureStartingDifficulty}=await import('/difficulty.js?v=world-main-merge-1');
  const state=configureStartingDifficulty(newGame('caesar'),'expert',false,{localSeed:1});
  const site=state.regions.flatMap(region=>region.localEntities||[]).find(entity=>entity.id==='generated-wilderness:hispaniaN');
  const known=state.localDiscovery.caesar[site.id]?.level;
  state.month=6;state.wars=[];
  for(let step=0;step<5;step++)tick(state);
  if(site.wilderness.surveyedBy.senate?.month!==9||site.foothold?.owner!=='senate'||site.foothold.level!==1||site.controller!==null||site.legalSovereign!=='senate')throw Error('AI survey and paid frontier outpost did not complete');
  if(state.localDiscovery.caesar[site.id]?.level!==known)throw Error('AI frontier knowledge leaked to player');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
  return site.name[0].toUpperCase();
 });
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 const aiMarker=page.locator(`.city-marker[data-city="${aiName}"]`);await aiMarker.waitFor({state:'visible'});
 await aiMarker.evaluate(element=>element.click());
 const aiPanel=await page.locator('#command-detail').innerText();
 assert.match(aiPanel,/Known geography/);assert.match(aiPanel,/Settlement and occupancy await a field survey/);assert.doesNotMatch(aiPanel,/occupancy:/);
 await page.locator('#save').click();
 const aiSave=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 const aiSite=aiSave.regions.flatMap(region=>region.localEntities||[]).find(entity=>entity.id==='generated-wilderness:hispaniaN');
 assert.equal(aiSite.foothold.level,1);assert.equal(aiSite.controller,null);
 await page.goto(`${base}/`,{waitUntil:'domcontentloaded'});
 await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1');
  const state=newGame('senate'),site=state.regions.flatMap(region=>region.localEntities||[]).find(entity=>entity.id==='bibracte');
  state.difficulty='expert';state.wars=[];
  site.access.caesar=state.year*12+state.month+24;
  site.foothold={owner:'caesar',level:1,stockFood:0,project:null,shipments:[],isolationMonths:2};
  state.regions.find(region=>region.id==='gaul').owner='senate';
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
 });
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 await page.locator('#advance').click();await page.locator('#save').click();
 const withdrawal=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 const formerBase=withdrawal.regions.flatMap(region=>region.localEntities||[]).find(entity=>entity.id==='bibracte');
 assert.equal(formerBase.foothold,null);assert.equal(formerBase.lastFootholdLoss.reason,'abandoned');
 assert.equal(formerBase.controller,'bibracte');assert.equal(formerBase.legalSovereign,'bibracte');
 await page.goto(`${base}/`,{waitUntil:'domcontentloaded'});
 const cityFrontierName=await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1');
  const {configureStartingDifficulty}=await import('/difficulty.js?v=world-main-merge-1');
  const {startLocalCampaign}=await import('/local-campaign.js?v=world-main-merge-1');
  const state=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:273});
  startLocalCampaign(state,'generated:narbo');
  state.factions[state.player].treasury=100;state.factions[state.player].food=80;
  const army=state.armies.find(item=>item.owner===state.player);army.region='gaul';army.men=1200;
  const site=state.regions.flatMap(region=>region.localEntities||[]).find(item=>item.id==='generated-wilderness:gaul');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
  return site.name[0].toUpperCase();
 });
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 const cityFrontier=page.locator(`.city-marker[data-city="${cityFrontierName}"]`);
 await cityFrontier.waitFor({state:'visible'});await cityFrontier.evaluate(element=>element.click());
 assert.equal(await page.locator('#wilderness-charter').isEnabled(),true);
 await page.locator('#wilderness-charter').click();
 assert.match(await page.locator('#command-detail').innerText(),/Host outpost charter has 24 months left/);
 await page.locator('#wilderness-survey').click();
 await page.locator('#advance').click();await page.locator('#advance').click();
 await cityFrontier.evaluate(element=>element.click());
 assert.match(await page.locator('#command-detail').innerText(),/Surveyed by us/);
 assert.equal(await page.locator('#foothold-build').isEnabled(),true);
 await page.locator('#foothold-build').click();await page.locator('#advance').click();
 await cityFrontier.evaluate(element=>element.click());
 assert.match(await page.locator('#command-detail').innerText(),/Level 1/);
 await page.locator('#foothold-stock').click();await page.locator('#save').click();
 const cityFrontierSave=await page.evaluate(()=>{
  const state=JSON.parse(localStorage.getItem('spqr-save-1'));
  const site=state.regions.flatMap(region=>region.localEntities||[]).find(item=>item.id==='generated-wilderness:gaul');
  return {player:state.player,site,owner:state.regions.find(region=>region.id==='gaul').owner};
 });
 assert.equal(cityFrontierSave.player,'generated:narbo');
 assert.equal(cityFrontierSave.site.foothold.owner,cityFrontierSave.player);
 assert.ok(cityFrontierSave.site.foothold.shipments.length>0);
 assert.equal(cityFrontierSave.site.controller,null);
 assert.equal(cityFrontierSave.site.legalSovereign,cityFrontierSave.owner);
 await page.evaluate(async()=>{
  const [{newGame},{configureStartingDifficulty},{startLocalCampaign},{requestWildernessCharter},{localEntity},{footholdSupplyRoute}]=await Promise.all([
   import('/engine.js?v=world-main-merge-1'),import('/difficulty.js?v=world-main-merge-1'),import('/local-campaign.js?v=world-main-merge-1'),
   import('/frontier-wilderness.js'),import('/local-polities.js'),import('/foothold.js')]);
  const state=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:273});startLocalCampaign(state,'generated:narbo');
  const actor=state.player,site=localEntity(state,'generated-wilderness:hispaniaN'),village=localEntity(state,'generated-independent-village:hispaniaS');
  state.factions[actor].treasury=150;state.factions[actor].food=100;
  if(!requestWildernessCharter(state,site.id).accepted)throw Error('frontier charter unavailable');
  site.wilderness.surveyedBy[actor]={year:state.year,month:state.month};
  if(!footholdSupplyRoute(state,site.id,actor))throw Error('chartered camp lost its own route');
  const far=state.regions.find(region=>region.id==='hispaniaS');far.owner=actor;far.administrativeStatus='occupied';village.controller=actor;
  village.foothold={owner:actor,level:1,stockFood:0,project:null,shipments:[]};
  if(footholdSupplyRoute(state,village.id,actor))throw Error('site charter incorrectly became a through corridor');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
 });
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof document.querySelector('#map-mode')?.onchange==='function');
 await page.locator('#map-mode').selectOption('expedition');
 assert.match(await page.locator('#map-mode-details').innerText(),/Isolated depot/);
 await page.locator('#save').click();await page.locator('#load').click();
 const charterSave=await page.evaluate(async()=>{
  const [{footholdSupplyRoute},{localEntity},{planRoutes},{previewMarch,previewRoute,startExpedition,resumeExpedition},{proposeAgreement}]=await Promise.all([
   import('/foothold.js'),import('/local-polities.js'),import('/route-planner.js'),
   import('/engine.js?v=world-main-merge-1'),import('/agreements.js?v=world-main-merge-1')]);
  const state=JSON.parse(localStorage.getItem('spqr-save-1'));
  const actor=state.player,army=state.armies.find(item=>item.owner===actor),route=['narbo','hispaniaN','hispaniaS'];
  const direct=planRoutes(state,army.id,'hispaniaS').routes.find(item=>item.nodes.join('|')===route.join('|'));
  const blocked={site:previewRoute(state,army.id,['hispaniaN']).ok,route:previewRoute(state,army.id,['hispaniaS']).ok,
   status:direct?.status,expedition:startExpedition(state,army.id,route).ok};
  army.region='hispaniaN';
  const home=previewMarch(state,army.id,'narbo').ok,far=previewMarch(state,army.id,'hispaniaS').ok;
  army.expedition={destination:'hispaniaS',nodes:route,nextIndex:1,status:'paused',reason:'permission'};
  const savedOrder=resumeExpedition(state,army.id).expedition.reason;
  army.region='narbo';army.expedition=null;
  state.relations[[actor,'senate'].sort().join(':')]=70;
  const treaty=proposeAgreement(state,actor,'senate','military_access',{
   access:{permittedParty:actor,permittedTerritories:['hispaniaN']}}).ok;
  const treatyRoute=previewRoute(state,army.id,['hispaniaS']).ok;
  return {charter:localEntity(state,'generated-wilderness:hispaniaN').wilderness.charter,
   farRoute:footholdSupplyRoute(JSON.parse(localStorage.getItem('spqr-save-1')),'generated-independent-village:hispaniaS',actor),
   blocked,home,far,savedOrder,treaty,treatyRoute};
 });
 assert.ok(charterSave.charter);assert.equal(charterSave.farRoute,null);
 assert.deepEqual(charterSave.blocked,{site:true,route:false,status:'requires_permission',expedition:false});
 assert.equal(charterSave.home,true);assert.equal(charterSave.far,false);assert.equal(charterSave.savedOrder,'permission');
 assert.equal(charterSave.treaty,true);assert.equal(charterSave.treatyRoute,true);
 assert.deepEqual(errors,[]);
 console.log('Built Map Lab preserves hidden frontier details; site charters admit their own camps but cannot become convoy or army corridors, while signed military access enables passage and saved orders recheck it.');
}finally{await browser.close()}
