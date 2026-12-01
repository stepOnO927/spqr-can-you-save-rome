import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
try{
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','en'));
 await page.goto((process.env.SPQR_TEST_URL||'http://127.0.0.1:5173')+'/',{waitUntil:'domcontentloaded'});
 await page.evaluate(async()=>{
  const engine=await import('/engine.js?v=world-main-merge-1');
  const {formCoalition}=await import('/coalitions.js?v=world-main-merge-1');
  const s=engine.newGame('caesar');s.difficulty='beginner';s.wars=[];
  for(const [a,b] of [['caesar','egypt'],['caesar','numidia'],['egypt','numidia']])s.relations[[a,b].sort().join(':')]=40;
  for(const id of ['caesar','egypt','numidia'])s.relations[[id,'senate'].sort().join(':')]=-35;
  const result=formCoalition(s,'caesar',['egypt','numidia'],'senate',engine.estimatedStrength,{kind:'federal',name:'Three Courts Federation',priorConsent:true,consentingLeader:true});
  if(!result.ok)throw Error('federation not formed');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state:s}));
 });
 await page.reload();await page.locator('[data-tab="government"]').click();
 const charter=page.locator('.rule-block').filter({hasText:'Coalition charters'}).locator('p').filter({hasText:'Three Courts Federation'}).first();
 assert.match(await charter.innerText(),/Diplomatic federation/);
 assert.match(await page.locator('body').innerText(),/two-thirds vote binds all members/);
 assert.equal(await page.locator('[data-coalition-defense]').count(),0);
 await page.locator('[id^="position-policy-"]').selectOption('oppose');
 await page.locator('[data-coalition-motion][data-motion-kind="position"]').click();
 await page.locator('#new').click();await page.locator('[data-slot="save"]').click();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 const motion=saved.world.coalitionMotions.find(x=>x.kind==='position');
 assert.ok(motion);assert.equal(motion.policy,'oppose');assert.equal(motion.target,'senate');
 assert.equal(saved.coalitions[0].kind,'federal');assert.equal(saved.coalitions[0].charter.externalPolicy,'binding_two_thirds_council_position');
 assert.ok(!saved.wars.some(w=>w.includes('caesar')&&w.includes('senate')));
 await page.locator('#open-atlas').click();await page.locator('[data-city="ROMA"]').waitFor();
 await page.locator('#map-mode').selectOption('organization');
 await page.locator('#map-mode-details').getByText('Diplomatic federation',{exact:true}).waitFor();
 await page.locator('#map-mode-details').getByText(/two-thirds federal vote binds every member/).waitFor();
 assert.deepEqual(errors,[]);
 console.log('Campaign and Map Lab displayed a diplomatic federation, submitted a council position vote, saved delegated authority and created no war.');
}finally{await browser.close()}
