import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const browser=await chromium.launch({headless:true,...(process.env.SPQR_BROWSER_EXECUTABLE?{executablePath:process.env.SPQR_BROWSER_EXECUTABLE}:{}),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
const base=`http://127.0.0.1:${process.env.SPQR_SMOKE_PORT||5173}`;
async function handoff(level){
 await page.goto(`${base}/`,{waitUntil:'domcontentloaded'});
 return page.evaluate(async level=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1');
  const {configureStartingDifficulty}=await import('/difficulty.js?v=world-main-merge-1');
  const {recordLocalDiscovery}=await import('/local-discovery.js?v=world-main-merge-1');
  const state=configureStartingDifficulty(newGame('caesar'),'expert',false,{localSeed:3});
  const site=state.regions.flatMap(region=>region.localEntities||[]).find(entity=>entity.id==='generated-independent-village:hispaniaN');
  if(!site||state.localDiscovery.caesar[site.id]?.level!==1)throw Error('geographic village fixture changed');
  if(level>1)recordLocalDiscovery(state,'caesar',site.id,level,'smoke_identification');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
  return {name:site.name[0].toUpperCase(),leader:site.village.leader[0]};
 },level);
}
try{
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','en'));
 const site=await handoff(1);
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 const marker=page.locator(`.city-marker[data-city="${site.name}"]`);await marker.waitFor({state:'visible'});
 assert.equal(await marker.locator('.name').innerText(),'POSSIBLE SETTLEMENT');
 assert.ok(!(await marker.getAttribute('aria-label')).includes(site.name));
 await marker.evaluate(element=>element.click());
 const unknown=(await page.locator('.selection').innerText())+' '+(await page.locator('#command-detail').innerText());
 assert.match(unknown,/LOCAL SITE UNIDENTIFIED/);
 assert.ok(!unknown.includes(site.name)&&!unknown.includes(site.leader));
 assert.equal(await page.locator('#control-scout').innerText(),'SEND TRAVELERS');
 await page.locator('#language').click();
 assert.equal(await marker.locator('.name').innerText(),'可能聚落');
 assert.match(await page.locator('.selection').innerText(),/地方地点尚未确认/);
 const contacted=await handoff(2);
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 const contactedMarker=page.locator(`.city-marker[data-city="${contacted.name}"]`);await contactedMarker.waitFor({state:'visible'});
 assert.equal(await contactedMarker.locator('.name').innerText(),'CONTACTED COMMUNITY');
 await contactedMarker.evaluate(element=>element.click());
 const contactPanel=(await page.locator('.selection').innerText())+' '+(await page.locator('#command-detail').innerText());
 assert.match(contactPanel,/CONTACTED LOCAL COMMUNITY/);
 assert.ok(!contactPanel.includes(contacted.name)&&!contactPanel.includes(contacted.leader));
 assert.equal(await page.locator('#control-scout').innerText(),'SEND TRAVELERS');
 const identified=await handoff(3);
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 const named=page.locator(`.city-marker[data-city="${identified.name}"]`);await named.waitFor({state:'visible'});
 assert.equal(await named.locator('.name').innerText(),identified.name);
 await named.evaluate(element=>element.click());
 assert.match(await page.locator('#command-detail').innerText(),/VILLAGE/);
 const oasis=await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1');
  const {configureStartingDifficulty}=await import('/difficulty.js?v=world-main-merge-1');
  const state=configureStartingDifficulty(newGame('han'),'expert',false,{localSeed:69});
  const village=theater=>state.regions.find(r=>r.id===theater).localEntities.find(site=>site.proceduralIndependentVillage);
  const hexi=village('hanHexi'),foreign=village('shanshanOasis');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
  return {home:hexi.name[0].toUpperCase(),foreign:foreign.name[0].toUpperCase(),leader:foreign.village.leader[0],stock:hexi.village.storedFood,treasury:state.factions.han.treasury};
 });
 await page.reload({waitUntil:'domcontentloaded'});
 const visit=name=>page.locator(`.city-marker[data-city="${name}"]`).dispatchEvent('click');
 await visit(oasis.foreign);
 const frontier=await page.locator('#command-detail').innerText();
 assert.ok(!frontier.includes(oasis.leader)&&!frontier.toUpperCase().includes(oasis.foreign));
 assert.equal(await page.locator('#village-purchase').count(),0);
 await visit(oasis.home);
 assert.match(await page.locator('#command-detail').innerText(),/Dunhuang/);
 assert.match(await page.getByRole('link',{name:'Regional history'}).getAttribute('href'),/^https:\/\/idp\.bl\.uk\//);
 await page.locator('#village-purchase').click();
 await page.locator('#save-slot').selectOption('2');
 await page.locator('#save').click();
 const bought=await page.evaluate(()=>{
  const state=JSON.parse(localStorage.getItem('spqr-save-2'));
  const home=state.regions.find(r=>r.id==='hanHexi').localEntities.find(site=>site.proceduralIndependentVillage);
  return {stock:home.village.storedFood,treasury:state.factions.han.treasury};
 });
 assert.deepEqual(bought,{stock:oasis.stock-2,treasury:oasis.treasury-4});
 await page.locator('#load').click();
 await visit(oasis.home);
 await page.locator('#language').click();
 assert.match(await page.locator('#command-detail').innerText(),/敦煌.*区域史料/s);
 const farms=await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1');
  const {configureStartingDifficulty}=await import('/difficulty.js?v=world-main-merge-1');
  const state=configureStartingDifficulty(newGame('han'),'expert',false,{localSeed:48});
  const names=['hanGuanzhong','hanHenan','hanShu'].map(id=>state.regions.find(r=>r.id===id).localEntities.find(e=>e.proceduralIndependentVillage).name[0].toUpperCase());
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
  return {names,treasury:state.factions.han.treasury,food:state.factions.han.food};
 });
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator(`.city-marker[data-city="${farms.names[0]}"]`).waitFor({state:'attached'});
 await page.locator('#language').click();
 for(const [index,name] of farms.names.entries()){
  await visit(name);
  const details=page.locator('#command-detail');
  assert.match(await details.innerText(),[/渭河谷地/,/洛水谷地/,/成都平原/][index]);
  assert.match(await details.innerText(),/架空模拟/);
  assert.match(await details.getByRole('link',{name:'区域史料'}).getAttribute('href'),/^https:\/\/zh\.wikisource\.org\//);
 }
 await page.locator('#village-irrigation').click();
 await page.locator('#save-slot').selectOption('3');
 await page.locator('#save').click();
 const built=await page.evaluate(()=>{
  const s=JSON.parse(localStorage.getItem('spqr-save-3'));
  const entity=s.regions.find(r=>r.id==='hanShu').localEntities.find(e=>e.proceduralIndependentVillage);
  return {kind:entity.village.project.kind,treasury:s.factions.han.treasury,food:s.factions.han.food};
 });
 assert.deepEqual(built,{kind:'irrigation',treasury:farms.treasury-10,food:farms.food-2});
 await page.locator('#load').click();
 await visit(farms.names[2]);
 await page.locator('#language').click();
 assert.match(await page.locator('#command-detail').innerText(),/Chengdu plain.*irrigation project: 3 months remaining/is);
 console.log('All three Han farming regions retain local context. Shu irrigation drew from the Han budget and survived a bilingual reload.');
 assert.deepEqual(errors,[]);
 console.log('A Han court bought finite Hexi surplus, retained it on reload and could not inspect a Shanshan village through a frontier rumor.');
 console.log('Map Lab distinguishes geographic, contacted and identified village knowledge while keeping unreliably reported names and leaders out of the panel in both languages.');
}finally{await browser.close()}
