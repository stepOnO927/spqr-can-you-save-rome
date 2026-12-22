import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true,args:['--disable-gpu','--no-sandbox']});
try{
 const p=await browser.newPage({viewport:{width:1440,height:900}});
 const errors=[];
 p.on('pageerror',error=>errors.push(error.message));
 const snap=name=>p.screenshot({path:'first-command-'+name+'.png'});
 await p.goto((process.env.SPQR_TEST_URL||'http://127.0.0.1:5173')+'/?embedded=1');
 
 const c=s=>p.locator(s).first().click(),act=id=>c('.lv-dialog [data-lv="'+id+'"]'),open=()=>c('.trail-enter')
 await c('#setup-language');await c('#quick-start')
 await snap('voymap')
 await open();await snap('voychoose')
 await act('escort:1')
 await act('next');await snap('voytrip')
 await c('#new');await c('[data-slot=save]');await p.reload();await c('.resume-game')
 await open();await snap('voyfork');await act('detour');await act('next')
 await open();await snap('voyfinish');assert.equal(await p.locator('.trail-seals .earned').count(),1)
 assert.equal(await p.locator('.trail-purse .earned').count(),1)
 await act('collectBonus')
 assert.equal(await p.locator('.trail-purse .earned').count(),0)
 assert.equal(await p.locator('[data-lv=collectBonus]').count(),0)
 await act('close');console.log('Roman complete')
 await p.evaluate(()=>localStorage.clear());await p.reload()
 await p.locator('.setup-advanced').evaluate(e=>e.open=true)
 await p.selectOption('#faction-choice','han');await c('#start-campaign')
 await open();await act('escort:0');await act('next');await snap('voyhan')
 await p.setViewportSize({width:390,height:844});await c('.lv-compact')
 await snap('voymobile');await act('pushOn');await act('next');await c('.lv-compact')
 assert.equal(await p.locator('.trail-seals .earned').count(),1)
 console.log('Han mobile complete')
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
