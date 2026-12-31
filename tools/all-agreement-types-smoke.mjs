import {chromium} from 'playwright';import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']}),errors=[];
import {AGREEMENT_TYPES} from '../agreements.js?v=world-main-merge-1';
import {SUBJECT_TYPES} from '../suzerainty.js?v=world-main-merge-1';
const types=Object.keys(AGREEMENT_TYPES);
try{for(const type of types){
 const page=await browser.newPage({viewport:{width:1600,height:1000}});page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(()=>localStorage.setItem('spqr-lang','zh'));await page.goto('http://127.0.0.1:5173/',{waitUntil:'domcontentloaded'});
 await page.evaluate(async({type,subject})=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1'),s=newGame('caesar');
  s.seed=1000003;s.relations['caesar:egypt']=subject?85:60;s.factions.caesar.treasury=300;
  if(type==='puppet_government')s.armies.find(a=>a.owner==='caesar').region='egypt';
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state:s}));
 },{type,subject:SUBJECT_TYPES.includes(type)});await page.reload();await page.locator('[data-tab="government"]').click();await page.locator('#agreement-target').selectOption('egypt');await page.locator('#agreement-type').selectOption(type);if(type!=='neutrality')assert.equal(await page.locator('#agreement-enemy-wrap').isVisible(),false);if(type==='neutrality'){await page.locator('#agreement-enemy').selectOption('senate');assert.match(await page.locator('#agreement-guide').innerText(),/12个月/)}await page.locator('#agreement-propose').click();assert.match(await page.locator('[data-agreement-letter="1"]').innerText(),/等待回信/);if(type==='neutrality')assert.match(await page.locator('[data-agreement-letter="1"]').innerText(),/元老院/);
 async function save(){await page.locator('#new').click();await page.locator('[data-slot="save"]').click();return page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')))}
 let s=await save();assert.equal(s.factions.caesar.treasury,298);assert.ok(!s.agreements.some(t=>t.type===type&&t.parties.includes('egypt')));await page.locator('#new').click();await page.locator('[data-slot="load"]').click();
 for(let i=0;i<3;i++)await page.locator('#step').click();s=await save();assert.equal(s.world.agreementLetters.find(x=>x.actor==='caesar'&&x.target==='egypt'&&x.type===type).status,'pending');assert.ok(!s.agreements.some(t=>t.type===type&&t.parties.includes('egypt')));
 await page.locator('#step').click();await page.locator('[data-tab="government"]').click();assert.match(await page.locator('[data-agreement-letter="1"]').innerText(),/已达成/);s=await save();const treaty=s.agreements.find(t=>t.type===type&&t.parties.includes('egypt')&&t.status==='active');assert.ok(treaty,`${type} did not become active`);assert.ok(treaty.diplomaticCost>0);assert.equal(treaty.expiresAt,treaty.start.year*12+treaty.start.month+treaty.duration);
 if(type==='neutrality'){assert.equal(treaty.duration,12);assert.equal(treaty.terms.neutral,'egypt');assert.deepEqual(treaty.terms.warParties,['caesar','senate'])}
 if(SUBJECT_TYPES.includes(type)){
  assert.equal(treaty.terms.subject.suzerain,'caesar');
  assert.equal(treaty.terms.subject.subject,'egypt');
  if(type==='puppet_government')assert.equal(treaty.terms.subject.rulerId,'cleopatra');
 }
 if(['military_support','guarantee'].includes(type)){assert.equal(treaty.terms.provider,'caesar');assert.equal(treaty.terms.recipient,'egypt')}
 await page.locator('#new').click();await page.locator('[data-slot="load"]').click();await page.locator('[data-tab="government"]').click();
 if(['non_aggression','neutrality'].includes(type)){const war=page.locator('[data-dip="egypt"][data-act="war"]');assert.equal(await war.isDisabled(),true);assert.match(await war.getAttribute('title'),type==='neutrality'?/中立承诺仍有效/:/互不侵犯条约仍有效/);await page.locator('#open-intelligence').click();await page.locator('[data-city="ROMA"]').waitFor();await page.locator('#factions').click();await page.locator('[data-faction="egypt"]').click();await page.locator('[data-page="diplomacy"]').click();assert.equal(await page.locator('[data-diplomacy="war"]').isDisabled(),true);assert.match(await page.locator('[data-diplomacy="war"]').getAttribute('title'),type==='neutrality'?/中立承诺仍有效/:/互不侵犯条约仍有效/);await page.locator('#return-campaign').click();await page.locator('[data-tab="government"]').click()}
 const breach=page.locator(`[data-breach="${treaty.id}"]`);await breach.click();if(type==='neutrality'){assert.match(await breach.innerText(),/确认违约/);await breach.click()}s=await save();assert.equal(s.agreements.find(t=>t.id===treaty.id).status,'breached');assert.equal(s.diplomaticCredibility.caesar,80);if(['non_aggression','neutrality'].includes(type))assert.equal(await page.locator('[data-dip="egypt"][data-act="war"]').isEnabled(),true);await page.close();console.log(`PLAYER_TREATY_FLOW ${type}: delayed conclusion, save/load and breach verified`);
 }assert.deepEqual(errors,[])}finally{await browser.close()}
