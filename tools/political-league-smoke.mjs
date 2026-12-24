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
  s.relations['caesar:egypt']=40;s.relations['caesar:numidia']=40;s.relations['egypt:numidia']=40;
  s.relations['caesar:senate']=-35;s.relations['egypt:senate']=-35;s.relations['numidia:senate']=20;
  const result=formCoalition(s,'caesar',['egypt','numidia'],'senate',engine.estimatedStrength,{kind:'political',priorConsent:true,consentingLeader:true});
  if(!result.ok)throw Error('political league not formed');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state:s}));
 });
 await page.reload();await page.locator('[data-tab="government"]').click();
 assert.match(await page.locator('body').innerText(),/Political league · no military duty/);
 await page.locator('.coalition-record summary').click();
 const charter=await page.locator('.coalition-record').innerText();
 for(const phrase of ['Founding members','Current members','Membership requirements','No military obligation','Diplomatic positions need a member-majority vote'])assert.ok(charter.includes(phrase),phrase);
 assert.equal(await page.locator('[data-coalition-defense]').count(),0);
 await page.locator('[id^="position-policy-"]').selectOption('oppose');
 await page.locator('[data-coalition-motion][data-motion-kind="position"]').click();
 await page.locator('#new').click();await page.locator('[data-slot="save"]').click();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 const motion=saved.world.coalitionMotions.find(x=>x.kind==='position');
 assert.ok(motion);assert.equal(motion.policy,'oppose');assert.equal(motion.target,'senate');
 assert.equal(saved.coalitions[0].kind,'political');assert.ok(!saved.wars.some(w=>w.includes('caesar')&&w.includes('senate')));
 assert.equal(saved.coalitions[0].requirements.maximumMembers,5);
 assert.deepEqual(saved.coalitions[0].goals,['coordinate_diplomacy']);
 await page.locator('#open-atlas').click();await page.locator('[data-city="ROMA"]').waitFor();await page.locator('#map-mode').selectOption('organization');
 await page.locator('#map-mode-details').getByText('Political league',{exact:true}).waitFor();
 await page.locator('#map-mode-details').getByText(/No diplomatic position has passed/).waitFor();
 assert.deepEqual(errors,[]);
 console.log('Built campaign and Map Lab displayed a political league, proposed a real dated position ballot, saved the policy and created no war.');
}finally{await browser.close()}
