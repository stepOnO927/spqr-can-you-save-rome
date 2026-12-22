import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-gpu']});
const base=process.env.SPQR_TEST_URL||'http://127.0.0.1:5173';
try{
 const p=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 const snap=name=>p.screenshot({path:'first-command-'+name+'.png'});
 await p.goto(base+'/?embedded=1');
 const c=s=>p.locator(s).first().click(),next=()=>c('[data-practice]'),check=async n=>assert.ok((await p.locator('.experience-lesson').innerText()).includes(n+'/8'),n)
 await c('#setup-language');await c('#quick-start')
 await c('[data-why]');await snap('coach1');await c('[data-why]')
 for(let n=1;n<=4;n++){await check(n);await next()}
 await snap('coach4')
 assert.equal(await p.locator('#march-destination').inputValue(),'narbo')
 await c('#confirm-column');await check(5);await next();await check(6);await next();await check(7);await next()
 await c('[data-tax=low]');await check(8);await next();await c('[data-direction=development]');await c('#experience-close')
 assert.ok(await p.locator('#guide-replay').count())
 console.log('8 compact commands passed')
 await p.reload();await c('#start-campaign')
 await c('.lv-large [data-lv=march]');await snap('coachRush')
 await c('#confirm-column');await check(3)
 await c('#new');await c('[data-slot=save]');await p.reload();await c('.resume-game');await check(3)
 await next();await check(5);await next();await check(6)
 console.log('direct attack and resume passed')
 await p.evaluate(()=>localStorage.clear());await p.reload();await p.setViewportSize({width:390,height:844})
 await p.locator('.setup-advanced').evaluate(e=>e.open=true);await p.selectOption('#faction-choice','han');await c('#start-campaign');await snap('coachPhone')
 for(let n=1;n<=4;n++){await check(n);await next()}
 await snap('coachHan');await c('#confirm-column');await check(5)
 console.log('mobile Han passed')
 await p.evaluate(()=>localStorage.clear());await p.setViewportSize({width:1440,height:900});await p.reload();
 {const act=id=>c('.lv-dialog [data-lv="'+id+'"]');
 await c('#setup-language');await c('#quick-start')
 await c('.lv-links [data-lv=field]')
 await snap('hire')
 await act('wage:3');await act('work')
 assert.match(await p.locator('.apprentice').innerText(),/已付工资/)
 await act('next')
 await c('.lv-large [data-lv=open]')
 await snap('sold')
 await c('.lv-dialog [data-lv^="sell:"].apprentice-focus')
 assert.match(await p.locator('.apprentice').innerText(),/首单成交/)
 await act('close')
 await c('#new');await c('[data-slot=save]');await p.reload();await c('.resume-game')
 await c('.lv-links [data-lv=field]')
 assert.match(await p.locator('.apprentice').innerText(),/首单成交/)
 console.log('trade lesson saved')
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
