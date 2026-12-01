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
  const [{newGame},{configureStartingDifficulty},{playableLocalCities,startLocalCampaign}]=await Promise.all([
   import('/engine.js?v=world-main-merge-1'),import('/difficulty.js?v=world-main-merge-1'),import('/local-campaign.js?v=world-main-merge-1')]);
  const state=configureStartingDifficulty(newGame('caesar'),'standard',false,{localSeed:2});
  const city=playableLocalCities(state).find(item=>item.procedural);
  if(!city)throw Error('No generated city');
  const legal=state.regions.find(region=>region.id===city.theater).owner;
  startLocalCampaign(state,city.id);
  const person=state.world.characters[city.rulerPersonId];
  if(!person||state.world.leadership[city.id]?.[0]!==person.id)throw Error('City ruler character missing');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state}));
  return {id:city.id,name:city.name[0].toUpperCase(),rulerId:city.ruler.id,personId:person.id,legal};
 });
 await page.reload();await page.locator('.local-council').waitFor();
 const councilPortraits=page.locator('.local-council .local-officer-portrait img');
 assert.equal(await councilPortraits.count(),2);
 for(const image of await councilPortraits.all())await image.evaluate(async element=>{await element.decode();if(element.naturalWidth<48)throw Error('City officer portrait failed to render')});
 assert.notEqual(await councilPortraits.nth(0).getAttribute('src'),await councilPortraits.nth(1).getAttribute('src'));
 await page.locator('#new').click();await page.locator('[data-slot="save"]').click();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(saved.world.leadership[setup.id][0],setup.personId);
 await page.locator('#open-atlas').click();await page.waitForURL('**/map-lab/');
 const marker=page.locator(`.city-marker[data-city="${setup.name}"]`);await marker.waitFor({state:'visible'});await marker.click();
 const portrait=page.locator('#command-detail .local-ruler-portrait img');await portrait.evaluate(async image=>{await image.decode();if(image.naturalWidth<72)throw Error('City ruler portrait failed to render')});
 const src=await portrait.getAttribute('src');await page.locator('#local-ruler-dossier').click();
 assert.equal(await page.locator('#command-detail .character-card img').first().getAttribute('src'),src);
 await page.locator('#save').click();await page.locator('#load').click();
 const reloaded=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(reloaded.regions.flatMap(region=>region.localEntities||[]).find(city=>city.id===setup.id).rulerPersonId,setup.personId);
 const heir=await page.evaluate(async({id,legal})=>{
  const [{upgradeSave,tick},{createFictionalPerson}]=await Promise.all([import('/engine.js?v=world-main-merge-1'),import('/dynasties.js?v=world-main-merge-1')]);
  const state=upgradeSave(JSON.parse(localStorage.getItem('spqr-save-1'))),city=state.regions.flatMap(region=>region.localEntities||[]).find(item=>item.id===id);
  const founder=state.world.characters[city.rulerPersonId];
  createFictionalPerson(state,{name:['Absent adult child','外地成年子女'],faction:id,birthYear:state.year-26,parents:[founder.id],location:'roma'});
  createFictionalPerson(state,{name:['Local minor child','当地未成年子女'],faction:id,birthYear:state.year-13,parents:[founder.id],location:city.theater});
  const adult=createFictionalPerson(state,{name:['Local city successor','当地城邦继承人'],faction:id,birthYear:state.year-22,parents:[founder.id],location:city.theater});
  founder.health='deceased';tick(state);
  if(state.world.leadership[id]?.[0]!==adult||city.rulerPersonId!==adult)throw Error('Adult local child did not succeed on ordinary turn');
  if(state.regions.find(region=>region.id===city.theater).owner!==legal)throw Error('Host theater changed during city succession');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
  return {id:adult,rulerId:city.ruler.id};
 },{id:setup.id,legal:setup.legal});
 await page.reload();await marker.waitFor({state:'visible'});await marker.click();
 assert.match(await page.locator('#command-detail').innerText(),/Local city successor/);
 const heirPortrait=page.locator('#command-detail .local-ruler-portrait img');await heirPortrait.evaluate(async image=>{await image.decode();if(image.naturalWidth<72)throw Error('City heir portrait failed to render')});
 const heirSrc=await heirPortrait.getAttribute('src');assert.notEqual(heirSrc,src);
 await page.locator('#local-ruler-dossier').click();assert.equal(await page.locator('#command-detail .character-card img').first().getAttribute('src'),heirSrc);
 await page.locator('#save').click();const finalState=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(finalState.regions.flatMap(region=>region.localEntities||[]).find(city=>city.id===setup.id).rulerPersonId,heir.id);
 const vacancy=await page.evaluate(async({id,state})=>{
  const {tick}=await import('/engine.js?v=world-main-merge-1'),city=state.regions.flatMap(region=>region.localEntities||[]).find(item=>item.id===id);
  const previous=city.civicOfficers.steward.personId;
  state.world.characters[previous].health='deceased';tick(state);
  if(city.civicOfficers.steward.active!==false)throw Error('Deceased city steward retained office');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
  return {previous,treasury:state.factions[id].treasury};
 },{id:setup.id,state:finalState});
 await page.reload();await marker.waitFor({state:'visible'});await marker.click();
 assert.match(await page.locator('#command-detail').innerText(),/Steward vacant/);
 await page.locator('[data-local-hire-officer="steward"]').click();await page.locator('#save').click();
 const officer=await page.evaluate(id=>{const state=JSON.parse(localStorage.getItem('spqr-save-1')),city=state.regions.flatMap(region=>region.localEntities||[]).find(item=>item.id===id);return {treasury:state.factions[id].treasury,office:city.civicOfficers.steward,person:state.world.characters[city.civicOfficers.steward.personId]}},setup.id);
 assert.equal(officer.treasury,vacancy.treasury-8);assert.notEqual(officer.office.personId,vacancy.previous);
 assert.equal(officer.person.localOffice,'steward');assert.equal(officer.office.active,true);
 await page.locator('[data-local-officer-dossier="steward"]').click();
 assert.match(await page.locator('#command-detail').innerText(),/Fictional city steward/);
 assert.deepEqual(errors,[]);
 console.log('Generated city rulers and council officers have saved characters and dossiers; real adult-child succession and funded steward replacement preserve the host theater.');
}finally{await browser.close()}
