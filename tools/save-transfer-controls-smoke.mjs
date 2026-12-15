import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const base=process.env.SPQR_TEST_URL||'http://127.0.0.1:5173';
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 {
  const page=await browser.newPage({viewport:{width:1366,height:768}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>localStorage.setItem('spqr-lang','en'));
  await page.goto(base+'/',{waitUntil:'domcontentloaded'});
  assert.match(await page.locator('#slot-choice option[value="1"]').innerText(),/Empty slot/);
  await page.locator('#quick-start').click();await page.locator('#step').click();
  // Opening a decision or file dialog must freeze time, even with autoplay enabled.
  for(const [trigger,dialog,close] of [['#mail-open','.mailbox','#mail-close'],['#what-now','.experience-dialog','#experience-close'],['#campaign-progress','.experience-dialog','#experience-close'],['#save-transfer-open','#save-transfer-dialog[open]','.transfer-close']]){
   await page.locator('#play').click();await page.locator(trigger).click();await page.locator(dialog).waitFor();
   const date=await page.locator('.map-toolbar h2').textContent();
   assert.equal((await page.locator('#play').textContent()).trim(),'Play');
   await page.waitForTimeout(1700);
   assert.equal(await page.locator('.map-toolbar h2').textContent(),date,trigger+' must pause campaign time');
   await page.locator(close).click();assert.equal((await page.locator('#play').textContent()).trim(),'Play');
  }
  await page.locator('#new').click();assert.equal(await page.locator('.setup-panel').evaluate(el=>el.contains(document.activeElement)),true);
  await page.keyboard.press('Shift+Tab');assert.equal(await page.locator('.setup-panel').evaluate(el=>el.contains(document.activeElement)),true);
  await page.keyboard.press('Escape');assert.equal(await page.locator('.setup-panel').count(),0);
  await page.locator('#new').click();await page.locator('[data-slot="save"]').click();
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
  await page.locator('#new').click();
  assert.match(await page.locator('#slot-choice option[value="1"]').innerText(),/Caesar.*BCE/);
  assert.match(await page.locator('#slot-choice option[value="2"]').innerText(),/Empty slot/);
  await page.locator('#faction-choice').selectOption('senate');await page.locator('#start-campaign').click();await page.locator('[data-tab="government"]').click();
  await page.locator('#new').click();await page.locator('[data-slot="load"]').click();
  assert.equal(await page.locator('[data-tab="map"]').getAttribute('aria-current'),'page');
  await page.locator('#new').click();await page.locator('[data-slot="save"]').click();
  const restored=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
  assert.equal(restored.player,'caesar');assert.equal(restored.month,saved.month);assert.equal(restored.year,saved.year);
  await page.evaluate(()=>localStorage.setItem('spqr-save-2','not-json'));
  await page.locator('#new').click();assert.match(await page.locator('#slot-choice option[value="2"]').innerText(),/Unreadable save/);
  await page.locator('#slot-choice').selectOption('2');await page.locator('[data-slot="load"]').click();
  assert.equal(await page.locator('.setup-panel').count(),1);
  // Valid JSON is not necessarily a usable campaign. Refuse an incomplete date without replacing the active state.
  await page.evaluate(()=>{const invalid=JSON.parse(localStorage.getItem('spqr-save-1'));invalid.month=13;localStorage.setItem('spqr-save-2',JSON.stringify(invalid))});
  await page.locator('[data-slot="load"]').click();assert.match(await page.locator('.setup-feedback').textContent(),/current campaign is unchanged/);
  await page.keyboard.press('Escape');const before=await page.locator('.map-toolbar h2').textContent();await page.locator('#step').click();
  assert.notEqual(await page.locator('.map-toolbar h2').textContent(),before);assert.deepEqual(errors,[]);
  await page.close();
 }
 for(const view of ['campaign','atlas','han']){
  const page=await browser.newPage({viewport:{width:1366,height:768}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/'+(view==='campaign'?'':view==='atlas'?'map-lab/':'han/'),{waitUntil:'domcontentloaded'});
  if(view==='campaign'){await page.locator('.setup-advanced').evaluate(el=>el.open=true);await page.locator('#campaign-guide').uncheck();await page.locator('#start-campaign').click();await page.locator('#step').click()}
  if(view==='atlas'){
   await page.locator('#start-load').click();assert.equal(await page.locator('#start-overlay').isVisible(),true);assert.match(await page.locator('#start-note').textContent(),/empty|为空/i);
   await page.locator('#start-free').click();await page.locator('#guide-restart').click();await page.locator('#start-cancel').click();
   assert.equal(new URL(page.url()).pathname,'/map-lab/');await page.locator('#advance').click()
  }
  if(view==='han'){await page.locator('#begin').click();await page.locator('#advance').click()}
  const trigger=page.locator('#save-transfer-open');await trigger.click();assert.equal(await page.locator('#save-transfer-dialog').evaluate(d=>d.open),true);await page.locator('.transfer-close').click();
  assert.deepEqual(errors,[]);console.log(view+' save transfer and time controls passed');await page.close();
 }
 const small=await browser.newPage({viewport:{width:640,height:360}});await small.goto(base+'/map-lab/',{waitUntil:'domcontentloaded'});await small.locator('#start-free').click();await small.locator('#compact-menu-toggle').click();await small.locator('#save-transfer-open').click();assert.equal(await small.locator('#save-transfer-dialog').evaluate(d=>d.open),true);await small.close();console.log('atlas compact save transfer passed');
}finally{await browser.close()}
