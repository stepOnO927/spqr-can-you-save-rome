import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const base=process.env.SPQR_TEST_URL||'http://127.0.0.1:5173';
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
try{
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','zh'));
 await page.goto(`${base}/`,{waitUntil:'domcontentloaded'});
 await page.evaluate(async()=>{
  const [{newGame},{initializeCursus},{advanceMail}]=await Promise.all([import('/engine.js?v=world-main-merge-1'),import('/cursus-honorum.js?v=world-main-merge-1'),import('/epistulae.js?v=world-main-merge-1')]);
  const state=newGame('caesar');state.wars=[];state.month=6;initializeCursus(state);
  state.world.cursus.contacts.push({actor:'caesar',target:'egypt',id:'cleopatra',status:'open',trust:35,nameSnapshot:['Cleopatra','克娄巴特拉'],relationship:{trust:35}});
  advanceMail(state);
  const invitation=state.mail.messages.find(m=>m.context?.foreign===true);
  state.year=Math.floor((invitation.arrival-1)/12);state.month=invitation.arrival-state.year*12;advanceMail(state);
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state}));
 });
 await page.reload();await page.locator('#mail-open').click();
 await page.locator('[data-mail-select]').filter({hasText:'公民典礼邀请'}).click();
 assert.match(await page.locator('.mail-letter').innerText(),/克娄巴特拉.*凯撒.*活动/);
 assert.match(await page.locator('.mail-letter').innerText(),/宾客：主人、.+与贵方统治者/);
 assert.match(await page.locator('.mail-letter').innerText(),/预计安排.*亚历山大/);
 await page.locator('#mail-representative').selectOption('lepidus');
 await page.locator('[data-mail-reply="representative"]').click();
 assert.match(await page.locator('.mail-letter').innerText(),/约定安排.*亚历山大/);
 assert.match(await page.locator('.mail-letter').innerText(),/雷必达将作为我的具名代表出席/);
 await page.locator('#mail-close').click();await page.locator('#open-atlas').click();
 await page.locator('#social-network').click();
 const calendar=page.locator('.social-calendar');
 assert.match(await calendar.innerText(),/聚会日程与记录.*公民典礼邀请.*典礼与外交交谈/s);
 assert.match(await calendar.innerText(),/其他具名宾客：.+/);
 assert.equal(await calendar.locator('.social-gathering').count(),1);
 assert.deepEqual(errors,[]);
 console.log('A delivered foreign invitation, named delegate and venue appear in the campaign mailbox and Map Lab calendar.');
}finally{await browser.close()}
