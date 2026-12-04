import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1440,height:900}});
const errors=[];page.on('pageerror',error=>errors.push(error.message));
try{
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','zh'));
 await page.goto((process.env.SPQR_URL||'http://127.0.0.1:5173')+'/',{waitUntil:'domcontentloaded'});
 await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state:newGame('numidia')}));
 });
 await page.goto((process.env.SPQR_URL||'http://127.0.0.1:5173')+'/map-lab/',{waitUntil:'domcontentloaded'});
 await page.locator('#border-policy').click();
 const commercial=page.locator('#command-detail select[aria-label="商业通行"]');
 assert.equal(await commercial.inputValue(),'open');
 await commercial.selectOption('closed');
 await page.locator('#save').click();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(saved.borderPolicies.numidia.commercial,'closed');
 const notices=saved.mail.messages.filter(m=>m.context?.kind==='border_policy_notice'&&m.senderFaction==='numidia');
 assert.ok(notices.some(m=>m.recipient==='mauretania'&&m.delivery==='traveling'));
 assert.equal(saved.world.borderPolicyNotices.length,1);
 await page.locator('#atlas-mail').click();
 const mail=page.frameLocator('#campaign-panel-frame');
 await mail.locator('[data-mail-filter="sent"]').click();
 await mail.locator(`[data-mail-select="${notices[0].id}"]`).click();
 assert.match(await mail.locator('.mail-letter').innerText(),/边境关闭公告/);
 assert.match(await mail.locator('.mail-letter').innerText(),/商业通行关闭/);
 assert.deepEqual(errors,[]);
 console.log('Map Lab border policy, saved immediate effect and traveling notice in campaign sent mail verified in Chrome');
}finally{await browser.close()}
