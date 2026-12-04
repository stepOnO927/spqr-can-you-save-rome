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
  const state=configureStartingDifficulty(newGame('caesar'),'expert',false,{localSeed:1});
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
 assert.deepEqual(errors,[]);
 console.log('Map Lab distinguishes geographic, contacted and identified village knowledge while keeping unreliably reported names and leaders out of the panel in both languages.');
}finally{await browser.close()}
