import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const base=process.env.SPQR_TEST_URL||'http://127.0.0.1:5173';
// Each campaign owns a fresh browser so earlier software-rendered maps
// cannot retain graphics resources during later screenshots.
const launch=()=>chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
let browser;
async function openScenario(options){
 await browser?.close();
 browser=await launch();
 return browser.newPage(options);
}
const group=process.argv[2]||'all';
assert.ok(['all','opening','orders','caesar','senate','training'].includes(group));
const run=name=>group==='all'||group===name;
try{
 // A first-time player can bypass all configuration without changing custom setup.
 if(run('opening'))for(const lang of ['en','zh']){
  const page=await openScenario({viewport:{width:1366,height:768}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(value=>localStorage.setItem('spqr-lang',value),lang);
  await page.goto(base+'/',{waitUntil:'domcontentloaded'});
  await page.locator('.setup-advanced summary').click();await page.locator('#scenario-choice').selectOption('civic_movement');assert.equal(await page.locator('.setup-advanced').evaluate(el=>el.open),true);
  await page.locator('#campaign-difficulty').selectOption('hard');assert.equal(await page.locator('.setup-advanced').evaluate(el=>el.open),true);
  await page.locator('#campaign-guide').uncheck();await page.locator('#setup-language').click();assert.equal(await page.locator('.setup-advanced').evaluate(el=>el.open),true);assert.equal(await page.locator('#campaign-guide').isChecked(),false);
  await page.locator('#quick-start').click();
  assert.equal(await page.locator('.setup-panel').count(),0);assert.match(await page.locator('.experience-lesson').innerText(),/1\/8/);
  await page.locator('#new').click();assert.equal(await page.locator('#quick-start').count(),0);await page.locator('[data-slot="save"]').click();
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));assert.equal(saved.player,'caesar');assert.equal(saved.difficulty,'beginner');assert.equal(saved.experience.guide.running,true);assert.deepEqual(errors,[]);
  await page.close();
 }
 // Real save/load, command and combat regression. No injected game state.
 if(run('orders')){
 const p=await openScenario({viewport:{width:1440,height:900}}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto(base+'/',{waitUntil:'domcontentloaded'});
 const el=s=>p.locator(s).first(),click=s=>el(s).click()
 await click('#setup-language')
 await click('#start-campaign')

 await click('#mail-open')
 await click('#mail-close')
 assert.equal(await p.locator('.mail-backdrop').count(),0)
 await click('[data-army="xiii"]')


 await click('#field-manage')
 await click('[data-number="keep"]')
 assert.equal(await el('#field-count').inputValue(),'6200')

 await click('#field-apply')
 assert.equal(await p.locator('[data-army=det1]').count(),1)
 await click('#new');await click('[data-slot="save"]')
 const saved=async()=>p.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')))
 let s=await saved()
 assert.equal(s.armies.find(a=>a.id==='det1').men,6200)
 await click('#new');await click('[data-slot="load"]')
 await click('[data-army="det1"]')
 await click('#field-manage');await el('#field-target').selectOption('xiii')
 await click('[data-number="all"]');await click('#field-apply')
 assert.equal(await p.locator('[data-army=det1]').count(),0)
 await click('#field-manage');await click('[data-number="half"]');await click('#field-apply')
 await click('#order')
 await click('[data-column=xiii]')
 await click('[data-route-stop=italiaN]')

 await click('#confirm-column')
 await click('#new');await click('[data-slot="save"]')
 s=await saved()
 let force=s.armies.filter(a=>a.move?.to==='italiaN'&&a.owner==='caesar')

 assert.equal(force.length,2)
 for(let i=0;i<5&&!(await p.locator('#review-battle').count());i++)await click('#step')
 await click('#review-battle')

 if(await el('#skip-battle').isVisible())await click('#skip-battle');await click('[data-dismiss]')
 await click('#new');await click('[data-slot="save"]')
 s=await saved()

 assert.equal(s.battles.find(b=>b.region==='italiaN').attacker.units.length,2)

 assert.deepEqual(errors,[]);
 await p.close();
 }
 for(const side of ['caesar','senate']){
  if(!run(side))continue;
  const page=await openScenario({viewport:{width:1366,height:768}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/',{waitUntil:'domcontentloaded'});await page.locator('.setup-panel').waitFor();
  await page.locator('.setup-advanced').evaluate(el=>el.open=true);await page.locator('#faction-choice').selectOption(side);await page.locator('#start-campaign').click();
  assert.equal(new URL(page.url()).pathname,'/','the first command stays in the integrated campaign view');
  const guide=page.locator('.experience-lesson');assert.match(await guide.innerText(),/1\/8/);
  assert.equal(await page.locator('#region-choice').isVisible(),true);await page.locator('[data-experience-go="map"]').click();assert.match(await guide.innerText(),/1\/8/);
  await page.screenshot({path:`first-command-${side}-territory.png`});
  await page.locator('#region-choice').selectOption(side==='caesar'?'narbo':'roma');assert.match(await guide.innerText(),/2\/8/);
  await page.locator('[data-army="'+(side==='caesar'?'xiii':'italy')+'"]').first().click();assert.match(await guide.innerText(),/3\/8/);
  await page.screenshot({path:`first-command-${side}-army.png`});
  await page.locator('#inspect-supply').click();assert.match(await guide.innerText(),/4\/8/);
  await page.locator('#order').click();await page.locator('#march-destination').selectOption(side==='caesar'?'narbo':'roma');await page.locator('#confirm-column').click();assert.match(await guide.innerText(),/5\/8/);
  await page.screenshot({path:`first-command-${side}-order.png`});
  await page.locator('#step').click();assert.match(await guide.innerText(),/6\/8/);
  await page.locator('[data-tab="chronicle"]').click();assert.match(await guide.innerText(),/7\/8/);
  await page.screenshot({path:`first-command-${side}-report.png`});
  await page.locator('[data-tab="government"]').click();await page.locator('[data-tax="low"]').click();assert.match(await guide.innerText(),/8\/8/);
  await page.locator('#campaign-progress').click();await page.locator('[data-direction="political"]').click();await page.locator('#experience-close').click();
  await page.screenshot({path:`first-command-${side}-goal.png`});
  await page.locator('#what-now').click();assert.ok(await page.locator('.experience-cards article').count()>0);await page.locator('#experience-close').click();
  await page.locator('#new').click();await page.locator('[data-slot="save"]').click();const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
  assert.equal(saved.experience.direction,'political');assert.equal(saved.experience.guide.step,8);assert.equal(saved.experience.guide.running,false);assert.ok(saved.experience.actions.order>0);await page.locator('#guide-replay').click();assert.match(await guide.innerText(),/1\/8/);assert.deepEqual(errors,[]);
  await page.close();
 }
 if(run('training')){
 const training=await openScenario({viewport:{width:1366,height:768}});
 await training.goto(base+'/map-lab/',{waitUntil:'domcontentloaded'});await training.locator('#start-training').click();
 await training.locator('#training-badge').waitFor({state:'visible'});await training.locator('#save').click();
 assert.ok(await training.evaluate(()=>localStorage.getItem('spqr-training-save-1')));
 await training.locator('#guide-restart').click();await training.locator('#start-game').click();
 assert.equal(await training.locator('#training-badge').isHidden(),true);await training.locator('#save').click();
 assert.ok(await training.evaluate(()=>localStorage.getItem('spqr-save-1')));
 await training.close();
 }
 console.log('Roman tutorial checks passed',group);
}finally{await browser?.close()}
