import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const browser=await chromium.launch({headless:true,...(process.env.SPQR_BROWSER_EXECUTABLE?{executablePath:process.env.SPQR_BROWSER_EXECUTABLE}:{}),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
const base=`http://127.0.0.1:${process.env.SPQR_SMOKE_PORT||5173}`;
// Seed 3 places both a city and a chief in Caesar's opening discoveries,
// while Senate also controls a generated independent village.
const fixtureSeed=3;
const waitForLab=page=>page.waitForFunction(()=>typeof document.querySelector('#factions')?.onclick==='function');
try{
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','en'));
 await page.goto(`${base}/`,{waitUntil:'domcontentloaded'});
 const openings=await page.evaluate(async seed=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1');
  const {configureStartingDifficulty}=await import('/difficulty.js?v=world-main-merge-1');
  return ['travel','beginner','standard','hard','expert'].map(level=>{
   const s=configureStartingDifficulty(newGame('caesar'),level,false,{localSeed:seed});
   return s.regions.flatMap(r=>r.localEntities||[]).filter(e=>e.procedural&&['city_state','tribe','microstate','strongman'].includes(e.type))
    .map(({id,population,militia,treasury,food})=>({id,population,militia,treasury,food}));
  });
 },fixtureSeed);
 for(let i=1;i<openings.length;i++){
  assert.ok(openings[i].length>openings[i-1].length);
  for(const before of openings[i-1]){
   const after=openings[i].find(e=>e.id===before.id);
   assert.ok(after,before.id);
   for(const key of ['population','militia','treasury','food'])assert.ok(after[key]>before[key],before.id+' '+key);
  }
 }
 const generated=await page.evaluate(async(seed)=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1');
  const {configureStartingDifficulty}=await import('/difficulty.js?v=world-main-merge-1');
  const {localDiscoveryLevel}=await import('/local-discovery.js?v=world-main-merge-1');
  const {advanceVillages}=await import('/local-villages.js');
  const s=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:seed});
  const entities=s.regions.flatMap(region=>region.localEntities||[]).filter(entity=>entity.procedural&&!entity.proceduralVillage&&!entity.proceduralNomad&&!entity.proceduralWilderness);
  const known=entities.find(entity=>entity.type==='city_state'&&localDiscoveryLevel(s,s.player,entity.id)>=3);
  const chief=entities.find(entity=>entity.type==='strongman'&&localDiscoveryLevel(s,s.player,entity.id)>=3);
  const village=s.regions.flatMap(region=>region.localEntities||[]).find(entity=>entity.sponsor===chief?.id);
  if(!known||!chief||!village)throw Error('no discovered generated city, chief and village');
  village.village.road=1;village.village.granary=1;village.village.storedFood=Math.max(village.village.storedFood,village.village.foodNeed*4);s.month=6;advanceVillages(s);
  if(village.village.lastEvent?.kind!=='harvest')throw Error('no seeded village harvest event');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state:s}));
  return {count:entities.length,name:known.name[0].toUpperCase(),description:known.description[0],population:known.population,ruler:known.ruler.name[0],chief:chief.name[0].toUpperCase(),village:village.name[0].toUpperCase(),chiefPopulation:chief.population,villagePopulation:village.village.population};
 },fixtureSeed);
 assert.ok(generated.count>=7&&generated.count<=8);
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 await waitForLab(page);
 const marker=page.locator(`.city-marker[data-city="${generated.name}"]`);
 await marker.waitFor({state:'visible'});await marker.click();
 const panel=await page.locator('#command-detail').innerText();
 assert.match(generated.description,/fictional/i);
 assert.ok(panel.includes(generated.description));
 assert.ok(panel.includes(generated.population.toLocaleString('en-US')));
 assert.ok(panel.includes(generated.ruler));
 const cityPortrait=await page.locator('#command-detail .local-ruler-portrait img').getAttribute('src');
 assert.ok(cityPortrait?.startsWith('data:image/svg+xml,')&&decodeURIComponent(cityPortrait).includes('Fictional campaign portrait'));
 assert.match(panel,/NEGOTIATE LOCAL ACCESS/);
 assert.match(panel,/NEGOTIATE LOCAL TRADE/);
 const chiefMarker=page.locator(`.city-marker[data-city="${generated.chief}"]`);
 await chiefMarker.waitFor({state:'visible'});await chiefMarker.click();
 const chiefPanel=await page.locator('#command-detail').innerText();
 assert.match(chiefPanel,/LOCAL STRONGMAN/);assert.match(chiefPanel,/INVITE CHIEF INTO SERVICE/);assert.match(chiefPanel,/RECOGNIZE LOCAL TITLE/);
 assert.equal(await page.locator('#tribal-recognition').isDisabled(),false);
 assert.ok(chiefPanel.includes(generated.chiefPopulation.toLocaleString('en-US')));
 assert.ok((await page.locator('#command-detail .local-ruler-portrait img').getAttribute('src'))?.startsWith('data:image/svg+xml,'));
 assert.match(chiefPanel,/Strabo, Geography 4\.2\.2/);
 assert.equal(await page.locator('#command-detail a[href="https://topostext.org/work/144"]').count(),1);
 assert.match(chiefPanel,/legal title:/);assert.match(chiefPanel,/personal control is not a recognized sovereign border/);
 await page.locator('#tribal-service').click();
 assert.match(await page.locator('#command-detail').innerText(),/Offer takes 2 more months/);
 const villageMarker=page.locator(`.city-marker[data-city="${generated.village}"]`);
 await villageMarker.waitFor({state:'visible'});await villageMarker.click();
 const villagePanel=await page.locator('#command-detail').innerText();
 assert.match(villagePanel,/Local chief:/);assert.match(villagePanel,/Personal service does not transfer the village/);
 assert.match(villagePanel,/Harvest gathering used one local food/);
 assert.ok(villagePanel.includes(String(generated.villagePopulation)));
 assert.equal(await page.locator('#village-granary').isDisabled(),true);
 const savedStrength=async()=>{
  await page.locator('#save').click();
  return page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')).regions.flatMap(r=>r.localEntities||[])
   .filter(e=>e.procedural&&['city_state','tribe','microstate','strongman'].includes(e.type))
   .map(({id,population,militia,treasury,food})=>({id,population,militia,treasury,food})));
 };
 const strength=await savedStrength();
 assert.equal(strength.length,generated.count);
 for(const e of strength){
  const opening=openings[3].find(o=>o.id===e.id);
  assert.equal(e.population,opening.population);assert.equal(e.militia,opening.militia);
 }
 await page.evaluate(async()=>{const {newGame}=await import('/engine.js?v=world-main-merge-1');sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state:newGame('caesar')}))});
 await page.reload();await page.locator('.city-marker').first().waitFor();assert.equal(await marker.count(),0);
 await page.locator('#load').click();await marker.waitFor({state:'visible'});
 await marker.click();assert.ok((await page.locator('#command-detail').innerText()).includes(generated.population.toLocaleString('en-US')));
 assert.ok((await page.locator('#command-detail').innerText()).includes(generated.ruler));
 assert.equal(await page.locator('#command-detail .local-ruler-portrait img').getAttribute('src'),cityPortrait);
 await chiefMarker.click();assert.match(await page.locator('#command-detail').innerText(),/Offer takes 2 more months/);
 await villageMarker.click();assert.match(await page.locator('#command-detail').innerText(),/Personal service does not transfer the village/);assert.match(await page.locator('#command-detail').innerText(),/Harvest gathering used one local food/);
 assert.deepEqual(await savedStrength(),strength);
 console.log('All five difficulty draws raised population, militia, food and gold at retained sites. Map Lab kept the campaign figures on reload.');
 const independent=await page.evaluate(async(seed)=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1');
  const {configureStartingDifficulty}=await import('/difficulty.js?v=world-main-merge-1');
  const s=configureStartingDifficulty(newGame('senate'),'hard',false,{localSeed:seed});
  const village=s.regions.flatMap(region=>region.localEntities||[]).find(entity=>entity.proceduralIndependentVillage&&entity.controller===s.player);
  if(!village)throw Error('no owned independent village');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state:s}));
  return village.name[0].toUpperCase();
 },fixtureSeed);
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 await waitForLab(page);
 const independentMarker=page.locator(`.city-marker[data-city="${independent}"]`);
 // The second fixture can place its village beyond the initial map viewport.
 // Dispatch the marker's real DOM click handler after confirming it exists.
 await independentMarker.waitFor({state:'visible'});await independentMarker.evaluate(marker=>marker.click());
 assert.match(await page.locator('#command-detail').innerText(),/Fictional village generated for this campaign/);
 assert.match(await page.locator('#command-detail').innerText(),/Strabo, Geography 3\.2\.6/);
 assert.equal(await page.locator('#command-detail a[href="https://topostext.org/work/144"]').count(),1);
 assert.equal(await page.locator('#village-granary').isDisabled(),false);
 await page.locator('#village-granary').click();
 assert.match(await page.locator('#command-detail').innerText(),/granary project: 2 months remaining/i);
 const edessa=await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1');
  const {configureStartingDifficulty}=await import('/difficulty.js?v=world-main-merge-1');
  const {generatedLocalPolities,LOCAL_GENERATION_SITES}=await import('/local-generation.js?v=world-main-merge-1');
  const sites=new Set(LOCAL_GENERATION_SITES.map(site=>site.theater));
  let seed=0;for(let candidate=1;candidate<=512;candidate++)if(generatedLocalPolities(candidate,'expert',sites).some(entity=>entity.id==='generated:syria:edessa-vicinity')){seed=candidate;break}
  if(!seed)throw Error('Edessa vicinity was never selected');
  const state=configureStartingDifficulty(newGame('senate'),'expert',false,{localSeed:seed});
  const entity=state.regions.flatMap(region=>region.localEntities||[]).find(item=>item.id==='generated:syria:edessa-vicinity');
  if(!entity||entity.historical)throw Error('Edessa vicinity must remain a generated fictional polity');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
  return entity.name[0].toUpperCase();
 });
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 await waitForLab(page);
 const edessaMarker=page.locator(`.city-marker[data-city="${edessa}"]`);
 await edessaMarker.waitFor({state:'visible'});await edessaMarker.evaluate(marker=>marker.click());
 const edessaPanel=page.locator('#command-detail');
 assert.match(await edessaPanel.innerText(),/Near historical Edessa.*fictional/);
 assert.match(await edessaPanel.innerText(),/Regional history \(not evidence for this generated polity\)/);
 assert.equal(await edessaPanel.locator('a[href="https://www.iranicaonline.org/articles/edessa/"]').count(),1);
 const emesa=await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1');
  const {configureStartingDifficulty}=await import('/difficulty.js?v=world-main-merge-1');
  const {generatedLocalPolities,LOCAL_GENERATION_SITES}=await import('/local-generation.js?v=world-main-merge-1');
  const sites=new Set(LOCAL_GENERATION_SITES.map(site=>site.theater));
  let seed=0;for(let candidate=1;candidate<=512;candidate++)if(generatedLocalPolities(candidate,'hard',sites).some(entity=>entity.id==='generated:syria:emesa-vicinity')){seed=candidate;break}
  if(!seed)throw Error('Emesa vicinity was never selected');
  const state=configureStartingDifficulty(newGame('senate'),'hard',false,{localSeed:seed});
  const entity=state.regions.flatMap(region=>region.localEntities||[]).find(item=>item.id==='generated:syria:emesa-vicinity');
  if(!entity||entity.historical)throw Error('Emesa vicinity must remain a generated fictional power');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
  return entity.name[0].toUpperCase();
 });
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 await waitForLab(page);
 const emesaMarker=page.locator(`.city-marker[data-city="${emesa}"]`);
 await emesaMarker.waitFor({state:'visible'});await emesaMarker.evaluate(marker=>marker.click());
 const emesaPanel=page.locator('#command-detail');
 assert.match(await emesaPanel.innerText(),/Near historical Emesa.*fictional.*do not depict Sampsigeramus/);
 assert.match(await emesaPanel.innerText(),/Regional history \(not evidence for this generated polity\)/);
 assert.equal(await emesaPanel.locator('a[href="https://academic.oup.com/edited-volume/61673/chapter-abstract/548723349"]').count(),1);
 const cirta=await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1');
  const {configureStartingDifficulty}=await import('/difficulty.js?v=world-main-merge-1');
  const {generatedLocalPolities,LOCAL_GENERATION_SITES}=await import('/local-generation.js?v=world-main-merge-1');
  const sites=new Set(LOCAL_GENERATION_SITES.map(site=>site.theater));
  let seed=0;for(let candidate=1;candidate<=512;candidate++)if(generatedLocalPolities(candidate,'hard',sites).some(entity=>entity.id==='generated:numidia:cirta-hinterland')){seed=candidate;break}
  if(!seed)throw Error('Cirta hinterland was never selected');
  // The Numidian player has a current local report. A Caesarian opening must
  // keep this distant power hidden until it is actually discovered.
  const state=configureStartingDifficulty(newGame('numidia'),'hard',false,{localSeed:seed});
  const entity=state.regions.flatMap(region=>region.localEntities||[]).find(item=>item.id==='generated:numidia:cirta-hinterland');
  if(!entity||entity.historical)throw Error('Cirta hinterland must remain a generated fictional power');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
  return entity.name[0].toUpperCase();
 });
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 await waitForLab(page);
 const cirtaMarker=page.locator(`.city-marker[data-city="${cirta}"]`);
 await cirtaMarker.waitFor({state:'visible'});await cirtaMarker.evaluate(marker=>marker.click());
 const cirtaPanel=page.locator('#command-detail');
 assert.match(await cirtaPanel.innerText(),/Near historical Cirta.*fictional.*do not depict Juba/);
 assert.match(await cirtaPanel.innerText(),/Regional history \(not evidence for this generated polity\)/);
 assert.equal(await cirtaPanel.locator('a[href="https://pleiades.stoa.org/places/305064"]').count(),1);
 // Prepare a paid commercial relationship through real monthly decisions.
 // Only the initial seed is fixed. No contact ledger or nominee is injected.
 const market=await page.evaluate(async()=>{
  const {newGame,tick}=await import('/engine.js?v=world-main-merge-1');
  const {configureStartingDifficulty}=await import('/difficulty.js?v=world-main-merge-1');
  const {localEntity,localContactQuote,offerLocalContact}=await import('/local-polities.js');
  const s=configureStartingDifficulty(newGame('caesar',{eurasia:true,seed:1}),'expert',false,{localSeed:1});
  const id='generated:narbo',e=localEntity(s,id);
  for(const action of ['trade','access']){
   for(let i=0;i<7&&localContactQuote(s,id,s.player,action).reason==='cooldown';i++)tick(s);
   if(!offerLocalContact(s,id,s.player,action).ok)throw Error('Missing agreement '+action);
   for(let n=0;n<5&&e.pending;n++)tick(s);
   if(!e.lastOutcome.accepted)throw Error('Unexpected local refusal '+action);
  }
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state:s}));
  return {name:e.name[0].toUpperCase(),clerk:e.marketHire.clerk.name[0],treasury:s.factions.caesar.treasury};
 });
 await page.reload({waitUntil:'domcontentloaded'});
 await waitForLab(page);
 const marketMarker=page.locator('.city-marker[data-city="'+market.name+'"]');
 await marketMarker.waitFor({state:'attached'});
 await marketMarker.evaluate(m=>m.click());
 const hire=page.locator('#command-detail [data-market-hire]');
 assert.match(await hire.innerText(),/Aptitude/);
 assert.ok((await hire.innerText()).includes(market.clerk));
 await hire.getByRole('button',{name:/INVITE CLERK/}).click();
 assert.match(await hire.innerText(),/Reply in 2 months/);
 const saveHire=async()=>{
  await page.locator('#save').click();
  return page.evaluate(()=>{
   const s=JSON.parse(localStorage.getItem('spqr-save-1'));
   const e=s.regions.flatMap(r=>r.localEntities||[]).find(e=>e.id==='generated:narbo');
   return {treasury:s.factions.caesar.treasury,remaining:e.marketHire.mission?.remaining,person:e.marketHire.personId,controller:e.controller};
  });
 };
 assert.equal((await saveHire()).treasury,market.treasury-8);
 await page.locator('#advance').click();
 assert.equal((await saveHire()).remaining,1);
 await page.locator('#load').click();
 await page.locator('#advance').click();
 await marketMarker.evaluate(m=>m.click());
 await hire.getByRole('button',{name:'VIEW CHARACTER'}).waitFor();
 const result=await saveHire();
 assert.match(result.person,/^fictional:/);
 assert.equal(result.controller,'generated:narbo');
 console.log('Market nomination passed. Paid escort, saved during travel, one clerk recruited, city stayed autonomous.');
 assert.deepEqual(errors,[]);
 console.log('Built Map Lab displays generated city, chief and villages, plus seeded fictional powers near historical Edessa, Emesa and Cirta with distinct regional-history sources.');
}finally{await browser.close()}
