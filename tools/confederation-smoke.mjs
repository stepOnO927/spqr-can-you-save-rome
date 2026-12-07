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
  const result=formCoalition(s,'caesar',['egypt','numidia'],'senate',engine.estimatedStrength,{kind:'confederal',name:'Three Courts Concord',priorConsent:true,consentingLeader:true});
  if(!result.ok)throw Error('confederation not formed');result.coalition.reserve=12;
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state:s}));
 });
 await page.reload();await page.locator('[data-tab="government"]').click();
 assert.match(await page.locator('.rule-block').filter({hasText:'Coalition charters'}).locator('p').filter({hasText:'Three Courts Concord'}).first().innerText(),/Sovereign confederation/);
 assert.match(await page.locator('body').innerText(),/Confederation · shared reserve, sovereign courts/);
 assert.match(await page.locator('body').innerText(),/Common reserve 12\/60/);
 assert.equal(await page.locator('[data-coalition-defense]').count(),0);
 await page.locator('[id^="motion-grant-"]').selectOption('caesar');
 await page.locator('[data-coalition-motion][data-motion-kind="grant"]').click();
 await page.locator('#new').click();await page.locator('[data-slot="save"]').click();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 const motion=saved.world.coalitionMotions.find(x=>x.kind==='grant');
 assert.ok(motion);assert.equal(motion.amount,6);assert.equal(motion.target,'caesar');
 assert.equal(saved.coalitions[0].kind,'confederal');assert.equal(saved.coalitions[0].reserve,12);
 assert.ok(!saved.wars.some(w=>w.includes('caesar')&&w.includes('senate')));
 await page.locator('#open-atlas').click();await page.locator('[data-city="ROMA"]').waitFor();
 await page.locator('#map-mode').selectOption('organization');
 await page.locator('#map-mode-details').getByText('Sovereign confederation',{exact:true}).waitFor();
 await page.locator('#map-mode-details').getByText(/Reserve 12\/60/).waitFor();
 await page.evaluate(async()=>{
  const engine=await import('/engine.js?v=world-main-merge-1'),{formCoalition}=await import('/coalitions.js?v=world-main-merge-1');
  const s=engine.newGame('caesar');s.wars=[];
  for(const id of ['caesar','egypt','numidia'])s.factions[id].treasury=50;
  for(const [a,b] of [['caesar','egypt'],['caesar','numidia'],['egypt','numidia']])s.relations[[a,b].sort().join(':')]=40;
  for(const id of ['caesar','egypt','numidia'])s.relations[[id,'senate'].sort().join(':')]=-35;
  if(!formCoalition(s,'caesar',['egypt','numidia'],'senate',engine.estimatedStrength,{kind:'confederal',name:'Quarterly Concord',priorConsent:true,consentingLeader:true}).ok)throw Error('Dues charter not formed');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state:s}));
 });
 await page.goto((process.env.SPQR_TEST_URL||'http://127.0.0.1:5173')+'/map-lab/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof document.querySelector('#map-mode')?.onchange==='function');
 await page.locator('#map-mode').selectOption('organization');
 await page.locator('#map-mode-details select[id^="confederal-dues-"]').selectOption('2');
 await page.locator('#map-mode-details [data-coalition-motion][data-motion-kind="dues"]').click();
 await page.locator('#save').click();
 const duesSave=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(duesSave.world.coalitionMotions.at(-1).quarterlyDues,2);
 await page.evaluate(async()=>{
  const core=await import('/coalitions.js?v=world-main-merge-1'),politics=await import('/coalition-motions.js?v=world-main-merge-1');
  const s=JSON.parse(localStorage.getItem('spqr-save-1')),motion=s.world.coalitionMotions.at(-1),c=s.coalitions[0];
  s.month++;politics.voteCoalitionMotion(s,motion.id,'egypt','yes');
  for(let i=0;i<3;i++){s.month++;politics.advanceCoalitionMotions(s)}
  if(c.charter.quarterlyDues!==2)throw Error('Quarterly dues vote did not change charter');
  while(s.month%3!==0)s.month++;
  const cash=s.factions.caesar.treasury;core.advanceCoalitions(s);
  if(s.factions.caesar.treasury!==cash-2||c.reserve!==6)throw Error('Voted quarterly dues did not fund reserve');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state:s}));
 });
 await page.goto((process.env.SPQR_TEST_URL||'http://127.0.0.1:5173')+'/',{waitUntil:'domcontentloaded'});
 await page.locator('[data-tab="government"]').click();
 assert.match(await page.locator('body').innerText(),/2 per court each quarter/);
 await page.locator('#new').click();await page.locator('[data-slot="save"]').click();
 assert.equal((await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')))).coalitions[0].charter.quarterlyDues,2);
 assert.deepEqual(errors,[]);
 console.log('Campaign and Map Lab displayed confederation reserve, saved grant and dues ballots, and charged voted quarterly dues without war.');
}finally{await browser.close()}
