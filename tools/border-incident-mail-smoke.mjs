import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}});
const errors=[];
page.on('pageerror',error=>errors.push(error.message));
try {
  await page.addInitScript(()=>localStorage.setItem('spqr-lang','zh'));
  await page.goto((process.env.SPQR_URL||'http://127.0.0.1:5173')+'/',{waitUntil:'domcontentloaded'});
  await page.evaluate(async()=>{
    const {newGame,issueMilitaryOrder,tick}=await import('/engine.js?v=world-main-merge-1');
    const state=newGame('numidia'),army=state.armies.find(unit=>unit.owner==='numidia');
    if(!issueMilitaryOrder(state,army.id,'unauthorized_entry','mauretania','numidia').ok)throw Error('Border order rejected');
    army.move.remaining=1;
    tick(state);
    tick(state);
    sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state}));
  });
  await page.reload();
  await page.locator('#mail-open').click();
  await page.locator('[data-mail-filter="military"]').click();
  await page.locator('.mail-row',{hasText:'毛里塔尼亚边境事件'}).click();
  assert.match(await page.locator('.mail-letter').innerText(),/毛里塔尼亚边境事件/);
  assert.equal(await page.locator('[data-mail-reply="border_compensate"]').count(),1);
  await page.locator('[data-mail-reply="border_compensate"]').click();
  assert.match(await page.locator('.mail-letter').innerText(),/已回复/);
  await page.locator('#mail-close').click();
  await page.locator('#new').click();
  await page.locator('[data-slot="save"]').click();
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
  assert.equal(saved.borderIncidents[0].resolution,'compensation_and_withdrawal');
  assert.deepEqual(errors,[]);
  console.log('Border incident letter, in-mail compensation and saved resolution verified in Chrome');
} finally {
  await browser.close();
}
