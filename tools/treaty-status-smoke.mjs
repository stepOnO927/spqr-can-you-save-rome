import {chromium} from 'playwright';
import assert from 'node:assert/strict';

async function fixture(){
 const {newGame,tick,sendInquiry,inquiryCost}=await import('/engine.js?v=faces-name-disagreement-1'),{proposeAgreement,terminateAgreement}=await import('/agreements.js?v=focus-agreement-consent-1'),{knownAgreement}=await import('/treaty-observation.js?v=treaty-observation-1');
 for(let n=1;n<=100;n++){
  const s=newGame('caesar');s.seed=n*1000003;s.difficulty='beginner';s.relations['caesar:egypt']=60;s.factions.caesar.treasury=300;
  const t=proposeAgreement(s,'egypt','caesar','non_aggression').agreement;if(!t||!terminateAgreement(s,t.id,'egypt').ok)continue;
  const copy=structuredClone(s),sent=sendInquiry(copy,'caesar','egypt','treaty_status',{treatyReference:t.id});if(!sent.ok)continue;
  let unchanged=true;for(let i=0;i<sent.duration-1;i++){tick(copy);unchanged&&=!!knownAgreement(copy,'caesar','egypt','non_aggression')}
  tick(copy);const request=copy.inquiries.find(x=>x.subject==='treaty_status');
  if(!unchanged||request?.status!=='answered'||request.treatyReport?.value!=='ended'||knownAgreement(copy,'caesar','egypt','non_aggression')||copy.mail.messages.some(m=>m.context?.kind==='treaty_notice'&&m.delivery==='received'))continue;
  localStorage.setItem('spqr-lang','zh');sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state:s}));return {id:t.id,duration:sent.duration,cost:inquiryCost(s,s.player),seed:s.seed};
 }
 throw Error('No real dated status reply before the original notice was reproducible');
}

const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}),errors=[];
let page;
try{
 page=await browser.newPage({viewport:{width:1920,height:1080}});page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:5173/',{waitUntil:'domcontentloaded'});const chosen=await page.evaluate(fixture);await page.reload();
 async function save(){await page.locator('#new').click();await page.locator('[data-slot="save"]').click();return page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')))}
 await page.locator('[data-tab="government"]').click();const before=await save(),status=page.locator(`[data-treaty-status="${chosen.id}"]`);assert.equal(await status.isEnabled(),true);assert.match(await status.innerText(),/寄信核对/);
 assert.equal(await page.locator('[data-dip="egypt"][data-act="war"]').isDisabled(),true);await status.click();let s=await save();assert.equal(s.factions.caesar.treasury,before.factions.caesar.treasury-chosen.cost);assert.equal(s.inquiries.find(x=>x.subject==='treaty_status').status,'pending');assert.ok(s.world.diplomaticKnowledge.caesar[chosen.id].status==='active');
 await page.locator('#step').click();await page.locator('#new').click();await page.locator('[data-slot="save"]').click();await page.locator('#new').click();await page.locator('[data-slot="load"]').click();
 await page.locator('[data-tab="government"]').click();assert.equal(await page.locator(`[data-treaty-status="${chosen.id}"]`).isDisabled(),true);
 await page.locator('#open-atlas').click();await page.locator('#turn-date').waitFor();await page.locator('[data-city="ROMA"]').waitFor();await page.locator('#return-campaign').click();await page.locator('[data-tab="government"]').click();
 for(let i=1;i<chosen.duration-1;i++)await page.locator('#step').click();s=await save();assert.equal(s.world.diplomaticKnowledge.caesar[chosen.id].status,'active');assert.equal(s.inquiries.find(x=>x.subject==='treaty_status').status,'pending');
 await page.locator(`[data-treaty-status="${chosen.id}"]`).scrollIntoViewIfNeeded();await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:'treaty-status-awaiting-1920x1080.png'});
 await page.locator('#step').click();s=await save();const result=s.inquiries.find(x=>x.subject==='treaty_status');assert.equal(result.status,'answered');assert.equal(result.treatyReport.value,'ended');assert.notEqual(s.world.diplomaticKnowledge.caesar[chosen.id].status,'active');assert.equal(s.mail.messages.some(m=>m.context?.kind==='treaty_notice'&&m.delivery==='received'),false,'the inquiry, not the still-traveling notice, supplies this observation');
 await page.locator('[data-tab="government"]').click();assert.equal(await page.locator(`[data-breach="${chosen.id}"]`).count(),0);assert.equal(await page.locator('[data-dip="egypt"][data-act="war"]').isEnabled(),true);
 const reply=s.mail.messages.find(m=>m.context?.kind==='inquiry_result'&&m.context.subject==='treaty_status');assert.ok(reply);await page.locator('#mail-open').click();await page.locator(`[data-mail-select="${reply.id}"]`).click();assert.match(await page.locator('.mail-letter').innerText(),/条约记录核对回信/);assert.match(await page.locator('.mail-letter').innerText(),/未经独立核实/);
 const layout=await page.evaluate(()=>{const list=document.querySelector('.mail-list'),letter=document.querySelector('.mail-letter'),settings=document.querySelector('.mail-settings'),dialog=document.querySelector('.mailbox');return {listBottom:list.getBoundingClientRect().bottom,letterBottom:letter.getBoundingClientRect().bottom,settingsTop:settings.getBoundingClientRect().top,settingsBottom:settings.getBoundingClientRect().bottom,dialogBottom:dialog.getBoundingClientRect().bottom}});
 assert.ok(layout.listBottom<=layout.settingsTop+1&&layout.letterBottom<=layout.settingsTop+1,'mail columns must stop above settings: '+JSON.stringify(layout));assert.ok(layout.settingsBottom<=layout.dialogBottom+1,'settings remain inside the mailbox');
 await page.locator('.mail-list .mail-row').last().scrollIntoViewIfNeeded();const lastMail=await page.locator('.mail-list .mail-row').last().boundingBox();assert.ok(lastMail&&lastMail.y+lastMail.height<=layout.settingsTop+1,'last letter remains reachable above settings');
 await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:'treaty-status-received-1920x1080.png'});
 await page.locator('#mail-close').click();await page.locator('#open-atlas').click();await page.locator('#turn-date').waitFor();await page.locator('[data-city="ROMA"]').waitFor();await page.locator('#help').click();await page.locator('#help-search').fill('条约副本');assert.match(await page.locator('#help-results').innerText(),/可能遗失、拒答或保持沉默/);await page.waitForTimeout(4000);await page.screenshot({path:'treaty-status-help-1920x1080.png'});
 assert.deepEqual(errors,[]);console.log('TREATY_STATUS_UI: a paid ordinary inquiry, actual delayed reply, stale-copy restrictions, save/load, both-map handoff, dated inbox, updated record and help were exercised without forcing delivery; seed '+chosen.seed);
}catch(error){if(page){console.log('TREATY_STATUS_FAILURE '+JSON.stringify({url:page.url(),errors}));await page.screenshot({path:'treaty-status-failure-1920x1080.png'}).catch(()=>{})}throw error}
finally{await browser.close()}
