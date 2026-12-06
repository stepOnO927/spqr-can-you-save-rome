import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
const base='http://127.0.0.1:5173';
try{
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','zh'));
 await page.goto(base+'/',{waitUntil:'domcontentloaded'});
 await page.evaluate(async()=>{const {newGame}=await import('/engine.js?v=world-main-merge-1'),s=newGame('caesar');s.regions.find(r=>r.id==='narbo').legalSovereign='mauretania';sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state:s}))});
 await page.goto(base+'/map-lab/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof document.querySelector('#factions')?.onclick==='function');
 await page.locator('#factions').click();await page.locator('[data-faction="senate"]').click();
 const box=page.locator('#three-court-restitution-senate');await box.locator('[data-restitution-region]').selectOption('narbo');
 await box.locator('[data-restitution-send]').click();assert.match(await box.innerText(),/确认寄出/);
 await box.locator('[data-restitution-send]').click();assert.match(await page.locator('#three-court-restitution-senate').innerText(),/等待独立答复/);
 await page.locator('#save').click();
 let saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(saved.regions.find(r=>r.id==='narbo').owner,'caesar');assert.equal(saved.world.restitutionConferences[0].claimant,'mauretania');assert.ok(saved.wars.some(w=>w.includes('caesar')&&w.includes('senate')));

 await page.goto(base+'/',{waitUntil:'domcontentloaded'});
 await page.evaluate(async()=>{const {newGame}=await import('/engine.js?v=world-main-merge-1'),s=newGame('caesar');s.regions.find(r=>r.id==='narbo').legalSovereign='mauretania';sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state:s}))});
 await page.reload();await page.locator('[data-tab="government"]').click();
 const mainBox=page.locator('#three-court-restitution-senate');await mainBox.locator('[data-restitution-region]').selectOption('narbo');
 await mainBox.locator('[data-restitution-send]').click();await mainBox.locator('[data-restitution-send]').click();
 assert.match(await page.locator('#three-court-restitution-senate').innerText(),/等待独立答复/);
 await page.locator('#new').click();await page.locator('[data-slot="save"]').click();
 saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(saved.regions.find(r=>r.id==='narbo').owner,'caesar');assert.equal(saved.world.restitutionConferences[0].claimant,'mauretania');

 await page.goto(base+'/',{waitUntil:'domcontentloaded'});
 await page.evaluate(async()=>{const {newGame}=await import('/engine.js?v=world-main-merge-1'),{proposeRestitution,syncRestitutionLetters}=await import('/three-court-settlement.js'),s=newGame('caesar');s.wars.push(['egypt','parthia']);const r=s.regions.find(x=>x.id==='syria');r.owner='egypt';r.legalSovereign='caesar';const c=proposeRestitution(s,'egypt','parthia','syria').conference;c.responses.caesar={phase:'awaiting_decision',remaining:6};syncRestitutionLetters(s);sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state:s}))});
 await page.reload();await page.locator('#mail-open').click();
 const letter=page.locator('[data-mail-select]').filter({hasText:'三方领土归还提议'}).first();await letter.click();
 assert.match(await page.locator('.mail-letter').innerText(),/叙利亚/);
 await page.locator('[data-mail-reply="accept"]').click();
 await page.locator('#mail-close').click();await page.locator('#new').click();await page.locator('[data-slot="save"]').click();
 saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(saved.world.restitutionConferences[0].responses.caesar.phase,'return');assert.equal(saved.regions.find(r=>r.id==='syria').owner,'egypt');assert.ok(saved.wars.some(w=>w.includes('egypt')&&w.includes('parthia')));
 assert.deepEqual(errors,[]);
 console.log('THREE_COURT_BROWSER: Map Lab dispatch, save, campaign inbox response and delayed settlement passed');
}finally{await browser.close()}
