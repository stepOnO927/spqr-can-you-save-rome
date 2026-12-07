import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const base=process.env.SPQR_TEST_URL||'http://127.0.0.1:5173';
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1500,height:900}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
try{
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','en'));
 await page.goto(`${base}/`,{waitUntil:'domcontentloaded'});
 await page.evaluate(async()=>{
  const [{newGame},{initializeCursus}]=await Promise.all([import('/engine.js?v=world-main-merge-1'),import('/cursus-honorum.js?v=world-main-merge-1')]);
  const state=newGame('caesar'),c=initializeCursus(state),hostId=c.foreignPosts.parthia.administration;
  state.wars=[];state.year=-48;state.month=7;state.factions.egypt.treasury=100;
  c.contacts.push({actor:'egypt',target:'parthia',id:hostId,status:'open',trust:35,relationship:{trust:35,respect:40},nameSnapshot:[...state.world.dynasties.catalog[hostId].name]});
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
 });
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 await page.locator('#advance').click();
 await page.locator('#save').click();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 const event=saved.world.aiSocialGatherings.find(e=>e.actor==='egypt'&&e.target==='parthia');
 assert.ok(event,'an AI court arranged a real foreign visit during a normal game month');
 assert.equal(event.status,'scheduled');assert.equal(event.venue,'parthia');
 assert.equal(event.guestId,'cleopatra');assert.ok(saved.world.characters.cleopatra.travel);
 assert.deepEqual(event.hostName,saved.world.dynasties.catalog[event.hostId].name);
 assert.ok(event.travelCost>0);
 assert.equal(event.mapMarker,'parthia');assert.deepEqual(event.activities,['personal_audience','court_introductions']);
 assert.deepEqual(event.courtGuests.map(row=>row.id),['orodes','pacorus']);
 assert.match(event.reason[0],/foreign envoy/);
 await page.locator('#social-network').click();
 assert.ok(!(await page.locator('#command-detail').innerText()).includes(event.hostName[0]));
 await page.goto(`${base}/`,{waitUntil:'domcontentloaded'});
 await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1'),state=newGame('caesar'),numidia=state.knowledge.senate.numidia;
  state.wars=[];state.year=-48;state.month=7;state.factions.senate.treasury=300;
  state.knowledge=Object.fromEntries(Object.keys(state.knowledge).map(actor=>[actor,actor==='senate'?{numidia}:{}]));
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
 });
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 await page.locator('#advance').click();await page.locator('#save').click();
 let autonomous=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 const invitation=autonomous.world.aiSocialGatherings.find(row=>row.actor==='senate'&&row.target==='numidia');
 assert.equal(invitation?.status,'inviting');assert.equal(invitation.invitationCost,2);assert.equal(invitation.travelCost,0);
 assert.equal(invitation.mapMarker,'numidia');assert.equal(invitation.courtGuests.length,0);
 assert.equal(autonomous.world.cursus,undefined,'the social invitation did not start the whole political subsystem');
 await page.locator('#advance').click();await page.locator('#advance').click();await page.locator('#save').click();
 autonomous=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 const scheduled=autonomous.world.aiSocialGatherings.find(row=>row.id===invitation.id);
 assert.equal(scheduled.status,'scheduled');assert.ok(scheduled.courtGuests.length>0);
 assert.ok(autonomous.world.characters[invitation.guestId].travel);
 assert.deepEqual(errors,[]);
 console.log('Two AI courts scheduled a paid mapped journey; independent report-based outreach used a delivered invitation without starting unrelated political systems.');
}finally{await browser.close()}
