import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const base=process.env.SPQR_TEST_URL||'http://127.0.0.1:5173';
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1366,height:768}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
try{
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','zh'));
 await page.goto(base+'/map-lab/',{waitUntil:'domcontentloaded'});
 await page.locator('#start-overlay:not([hidden])').waitFor();
 await page.locator('#roman-faction').selectOption('senate');
 await page.locator('#difficulty').selectOption('travel');
 await page.locator('#start-free').click();
 await page.locator('#factions').click();
 await page.locator('[data-faction="senate"]').click();
 assert.match(await page.locator('[data-talent-field] option[value="provincial"]').textContent(),/地方调查/);
 assert.match(await page.locator('[data-talent-field] option[value="military"]').textContent(),/军务履历/);
 assert.match(await page.locator('.cursus-senate').textContent(),/军方庇护/);
 await page.locator('[data-cursus-foreign]').selectOption('parthia');
 for(let stage=1;stage<=3;stage++){
  for(let attempt=0;attempt<12;attempt++){
   await page.locator('[data-cursus-investigate]').click();await page.locator('[data-confirm-government-inquiry]').click();
   for(let month=0;month<2+stage;month++)await page.locator('#advance').click();
   if((await page.locator('.cursus-tree').innerText()).includes('调查阶段 '+stage+'/5'))break;
   assert.match(await page.locator('.cursus-tree').innerText(),/未收到报告|拒绝了调查/);
  }
  assert.match(await page.locator('.cursus-tree').innerText(),new RegExp('调查阶段 '+stage+'/5'));
 }
 assert.match(await page.locator('.cursus-tree').innerText(),/最近观察.*送达/);
 await page.locator('.cursus-report-history summary').click();
 assert.ok(await page.locator('.cursus-report-history p').count()>=3);
 assert.match(await page.locator('.cursus-report-history').innerText(),/来源可靠性未知.*未独立核实/);
 const official=page.locator('.cursus-foreign-list article').filter({hasText:'阿尔塔巴努斯'});
 assert.equal(await official.count(),1);
 assert.equal(await official.locator('[data-cursus-contact="scholarly"]').isDisabled(),true);
 await official.locator('.cursus-contact-more summary').click();
 assert.equal(await official.locator('[data-cursus-contact="provincial_visit"]').isDisabled(),false);
 assert.equal(await official.locator('[data-cursus-contact="military_visit"]').isDisabled(),true);
 await official.locator('[data-cursus-contact="embassy"]').click();
 assert.match(await page.locator('.cursus-records').innerText(),/外交使节.*进行中/);
 assert.deepEqual(errors,[]);
 console.log('Cursus staged foreign inquiry and embassy contact passed in browser');
}finally{await browser.close()}
