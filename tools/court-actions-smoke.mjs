import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true,args:['--disable-gpu','--no-sandbox']});
try{
 const p=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 const snap=name=>p.screenshot({path:'first-command-'+name+'.png'});
 await p.goto((process.env.SPQR_TEST_URL||'http://127.0.0.1:5173')+'/?embedded=1');
 const c=s=>p.locator(s).first().click({timeout:12000})
 await c('#setup-language');await c('#quick-start')
 await c('#step');await c('#step')
 await snap('rival-map')
 await c('.envoy-prompt')
 await snap('rival-food')
 await c('[data-lv$=":accept"]')
 await c('.lv-dialog [data-lv=close]')
 await c('#new');await c('[data-slot=save]')
 const data=await p.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')))
 assert.equal(data.courtsAI.loan.actor,'egypt')
 await p.reload();await c('.resume-game')
 await c('.lv-links [data-lv=bulletin]');await c('.lv-dialog [data-lv=envoys]')
 assert.match(await p.locator('.lv-dialog').innerText(),/还款倒计时/)
 await c('.lv-dialog [data-lv=close]')
 await p.evaluate(()=>localStorage.clear());await p.reload()
 await p.setViewportSize({width:390,height:844})
 await p.locator('.setup-advanced').evaluate(el=>el.open=true)
 await p.selectOption('#faction-choice','han');await c('#start-campaign')
 await c('#step');await c('#step');await snap('rival-phone');await c('.envoy-mini')
 await snap('rival-han');await c('[data-lv$=":pass"]')
 console.log('Han mobile refusal passed')
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
