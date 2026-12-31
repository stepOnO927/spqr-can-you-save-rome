import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const base=`http://127.0.0.1:${process.env.SPQR_SMOKE_PORT||5173}`;
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
try{
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','en'));
 await page.goto(`${base}/`,{waitUntil:'domcontentloaded'});
 await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1');
  const {configureStartingDifficulty}=await import('/difficulty.js?v=world-main-merge-1');
  const {createFictionalPerson}=await import('/dynasties.js?v=world-main-merge-1');
  const {addReport}=await import('/character-system.js?v=world-main-merge-1');
  const s=configureStartingDifficulty(newGame('caesar'),'expert',false,{localSeed:1});
  s.wars=[];s.factions.caesar.treasury=300;s.world.dynasties.seed=(5*7000013)>>>0;s.seed=(5*1000003)>>>0;
  const claimant=createFictionalPerson(s,{name:['Claimant','竞争者'],faction:'egypt',birthYear:-75,location:'egypt'});
  s.world.claimants.egypt=[claimant];
  addReport(s,'caesar','egypt',{kind:'claimants',leaders:[claimant],source:'spy'});
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state:s}));
 });
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('[data-tab="government"]').click();
 await page.locator('[data-asylum-claimant]').selectOption('0');
 await page.locator('[data-asylum-request]').click();
 await page.locator('#new').click();await page.locator('[data-slot="save"]').click();
 await page.locator('#new').click();await page.locator('[data-slot="load"]').click();
 for(let i=0;i<2;i++)await page.locator('#step').click();
 await page.locator('#new').click();await page.locator('[data-slot="save"]').click();
 let saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(saved.world.dynasties.asylumRequests[0].status,'pending');
 assert.equal(Object.values(saved.localDiscovery.caesar).filter(row=>row.source==='political_refugee').length,0);
 await page.locator('#step').click();
 await page.locator('#new').click();await page.locator('[data-slot="save"]').click();
 saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(saved.world.dynasties.asylumRequests[0].status,'accepted');
 const leads=Object.entries(saved.localDiscovery.caesar).filter(([,row])=>row.source==='political_refugee');
 assert.equal(leads.length,1);assert.ok(leads[0][1].level<=2);
 assert.ok(saved.regions.find(r=>r.id==='egypt').localEntities.some(site=>site.id===leads[0][0]));
 const refuge=saved.world.dynasties.asylumRequests[0];
 assert.equal(refuge.signer,'caesar');assert.equal(refuge.reception,'cisalpine');
 assert.match(saved.mail.messages.find(x=>x.context?.kind==='asylum_result').body[0],/Cisalpine Gaul.*Caesar/);
 // Use two ordinary requests. The first refusal remains a private reply.
 const save=async()=>{
  await page.locator('#new').click();await page.locator('[data-slot="save"]').click();
  return page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 };
 for(const expected of ['declined','met']){
  await page.locator('[data-tab="government"]').click();
  await page.locator('[data-gene-person="caesar"]').click();
  const option=page.locator('[data-gene-meeting-target] option').filter({hasText:'Private audience under asylum'}).first();
  assert.match(await option.textContent(),/Cisalpine Gaul.*Caesar/);
  await page.locator('[data-gene-meeting-target]').selectOption(await option.getAttribute('value'));
  await page.locator('[data-gene-meeting]').click();
  await page.locator('[data-gene-meeting-feedback] button').click();
  await page.locator('#step').click();
  assert.equal((await save()).meetings[0].status,'pending');
  await page.locator('#new').click();await page.locator('[data-slot="load"]').click();
  await page.locator('#step').click();
  saved=await save();
  const audience=saved.meetings[0];
  assert.equal(audience.status,expected);assert.equal(audience.privateAsylum,true);
  const reply=saved.mail.messages.find(x=>x.id===audience.resultMailId);
  assert.equal(reply.senderFaction,'caesar');
  if(expected==='met'){
   assert.equal(audience.protectionRemembered,refuge.id);assert.equal(audience.contactCredit,0);
   assert.match(reply.body[0],/remembered who signed/);
  }
 }
 await page.locator('#open-atlas').click();
 await page.waitForFunction(()=>typeof document.querySelector('#factions')?.onclick==='function');
 await page.locator('#map-mode').selectOption('exploration');
 assert.ok(await page.locator('#map-mode-details [data-exploration-theater="egypt"]').count()>=1);
 await page.locator('#factions').click();
 await page.locator('[data-faction="egypt"]').click();
 await page.locator('[data-page="intelligence"]').click();
 assert.match(await page.locator('#meeting-records').innerText(),/private audience under asylum/);
 console.log('The claimant refused, then remembered the signer after reload. Private audience shown in Map Lab with no alliance credit.');
 assert.deepEqual(errors,[]);
 console.log('Political refugee: paid asylum and save/reload yielded one anonymous Egyptian lead visible in Map Lab');
}finally{await browser.close()}
