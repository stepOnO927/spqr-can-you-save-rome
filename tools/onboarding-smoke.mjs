import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const base=process.env.SPQR_TEST_URL||'http://127.0.0.1:5173';
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
try{
 await page.goto(base+'/',{waitUntil:'domcontentloaded'});await page.locator('.setup-panel').waitFor();
 assert.equal(await page.locator('#close-setup').count(),0);
 await page.locator('#setup-language').click();
 await page.locator('[data-slot="load"]').click();assert.match(await page.locator('.setup-feedback').innerText(),/空/);
 await page.locator('.setup-advanced').evaluate(el=>el.open=true);await page.locator('#faction-choice').selectOption('senate');await page.locator('.setup-advanced').evaluate(el=>el.open=true);await page.locator('#campaign-difficulty').selectOption('hard');await page.locator('.setup-advanced').evaluate(el=>el.open=true);await page.locator('#campaign-handicap').check();await page.locator('#start-campaign').click();
 assert.equal(new URL(page.url()).pathname,'/','starting a campaign stays in the integrated campaign view');
 await page.locator('.experience-strip').waitFor();assert.match(await page.locator('.experience-lesson').innerText(),/战区/);
 await page.locator('#region-choice').selectOption('roma');
 // Wait for the newly drawn map and its fonts before dispatching real pointer input.
 await page.waitForFunction(()=>document.fonts.status==='loaded'&&document.querySelector('.unit.own[data-army="italy"]'));
 const selectionStart=Date.now();
 await page.locator('.unit.own[data-army="italy"]').first().click({timeout:60000});
 console.log('ITALY_SELECTION click_ms='+(Date.now()-selectionStart));
 await page.locator('#inspect-supply').click();
 // Supply inspection rerenders the command panel and advances the tutorial.
 await page.locator('#order.experience-highlight').waitFor({state:'visible',timeout:60000});
 await page.waitForFunction(()=>document.fonts.status==='loaded'&&document.querySelector('#order.experience-highlight:enabled'));
 // Separate browser input delay from time spent opening the order panel.
 // Keep a real click, and verify the rendered destination before proceeding.
 page.on('console',msg=>{if(msg.text().startsWith('ORDER_TIMING '))console.log(msg.text())});
 await page.evaluate(()=>{
  const start=performance.now();
  document.addEventListener('click',event=>{
   if(!event.target.closest('#order'))return;
   const received=performance.now();
   console.log('ORDER_TIMING input_ms='+Math.round(received-start));
   requestAnimationFrame(()=>console.log('ORDER_TIMING next_frame_ms='+Math.round(performance.now()-received)));
  },{once:true,capture:true});
 });
 await page.locator('#order.experience-highlight').click({timeout:60000});
 await page.locator('#march-destination').selectOption('roma');await page.locator('#confirm-column').click();
 await page.locator('#step').click();await page.locator('[data-tab="chronicle"]').click();
 await page.locator('[data-tab="government"]').click();await page.locator('[data-tax="low"]').click();
 await page.locator('#campaign-progress').click();await page.locator('[data-direction="political"]').click();
 assert.match(await page.locator('.experience-dialog').innerText(),/外交与政治/);
 await page.locator('#experience-close').click();
 await page.locator('#what-now').click();assert.ok(await page.locator('.experience-cards article').count()>0);await page.locator('#experience-close').click();
 await page.locator('#new').click();await page.locator('[data-slot="save"]').click();let saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));assert.equal(saved.player,'senate');assert.equal(saved.difficulty,'hard');assert.equal(saved.economicHandicap,true);assert.equal(saved.experience.direction,'political');
 await page.locator('#open-atlas').click();await page.waitForURL('**/map-lab/');await page.locator('#factions').click();await page.locator('[data-faction="egypt"]').click();await page.locator('[data-page="intelligence"]').click();await page.locator('#inquiry-subject').selectOption('successor');await page.locator('#send-inquiry').click();assert.match(await page.locator('#command-detail').innerText(),/等待回信/);
 await page.locator('#return-campaign').click();await page.waitForURL(base+'/');assert.equal(await page.locator('.setup-panel').count(),0);await page.reload();await page.locator('.setup-panel').waitFor();await page.locator('[data-slot="load"]').click();assert.equal(await page.locator('.setup-panel').count(),0);assert.deepEqual(errors,[]);
 console.log('Senate hands-on guide, direction, next actions, save/load and atlas handoff passed');
}finally{await browser.close()}
