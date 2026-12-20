import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const browser=await chromium.launch({headless:true,args:['--no-sandbox']}),errors=[];
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 page.on('pageerror',error=>errors.push(error.message));
 await page.goto('http://127.0.0.1:5173/',{waitUntil:'domcontentloaded'});
 const ready=await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1');
  const {subjectTerms,subjectAidQuote}=await import('/suzerainty.js?v=world-main-merge-1');
  const {rememberTreatyCopy,treatyDocument}=await import('/treaty-observation.js?v=treaty-observation-1');
  const s=newGame('senate');
  s.factions.senate.treasury=100;
  s.factions.egypt.manpower=5000;
  s.factions.egypt.food=20;
  s.regions.find(region=>region.id==='syria').owner='senate';
  s.borderPolicies.senate.commercial='open';
  if(!s.wars.some(war=>war.includes('senate')&&war.includes('caesar')))s.wars.push(['senate','caesar']);
  const treaty={id:'test-client-aid',type:'client_kingdom',status:'active',parties:['senate','egypt'],start:{year:s.year,month:s.month},duration:48,expiresAt:s.year*12+s.month+48,terms:{subject:subjectTerms('client_kingdom','senate','egypt',{year:s.year,month:s.month})}};
  s.agreements.push(treaty);
  rememberTreatyCopy(s,treatyDocument(treaty));
  const canAid=subjectAidQuote(s,'senate','egypt').ok;
  localStorage.setItem('spqr-subject-aid-privacy-fixture',JSON.stringify(s));
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state:s}));
  return canAid;
 });
 assert.equal(ready,true,'the first fixture must really be able to dispatch aid');
 await page.reload();
 await page.locator('[data-tab="government"]').click();
 const aid=page.locator('[data-subject-aid="egypt"]');
 await aid.waitFor();
 assert.equal(await aid.isEnabled(),true);
 const normalLabel=await aid.innerText();

 const scarce=await page.evaluate(async()=>{
  const s=JSON.parse(localStorage.getItem('spqr-subject-aid-privacy-fixture'));
  s.factions.egypt.manpower=0;
  s.factions.egypt.food=0;
  const {subjectAidQuote}=await import('/suzerainty.js?v=world-main-merge-1');
  const canAid=subjectAidQuote(s,'senate','egypt').ok;
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state:s}));
  return canAid;
 });
 assert.equal(scarce,false,'the hidden foreign-resource change must matter to the engine');
 await page.reload();
 await page.locator('[data-tab="government"]').click();
 await aid.waitFor();
 assert.equal(await aid.isEnabled(),true,'foreign resources must not disable the visible action');
 assert.equal(await aid.innerText(),normalLabel,'foreign resources must not change the action label');
 await aid.click();
 assert.match(await page.locator('.toast').innerText(),/Aid is unavailable under current conditions/);
 assert.deepEqual(errors,[]);
 console.log('Subject aid: an unseen foreign-resource change does not alter the treaty panel; actual dispatch still rejects unavailable aid.');
}finally{await browser.close()}
