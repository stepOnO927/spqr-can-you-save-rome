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
  const {newGame}=await import('/engine.js?v=world-main-merge-1'),state=newGame('caesar'),numidia=state.knowledge.egypt.numidia;
  state.wars=[];state.year=-48;state.month=7;state.factions.egypt.treasury=300;
  state.knowledge=Object.fromEntries(Object.keys(state.knowledge).map(actor=>[actor,actor==='egypt'?{numidia}:{}]));
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
 });
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 await page.locator('#advance').click();await page.locator('#save').click();
 let autonomous=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 const invitation=autonomous.world.aiSocialGatherings.find(row=>row.actor==='egypt'&&row.target==='numidia');
 assert.equal(invitation?.status,'inviting');assert.equal(invitation.invitationCost,2);assert.equal(invitation.travelCost,0);
 assert.equal(invitation.mapMarker,'numidia');assert.equal(invitation.courtGuests.length,0);
 assert.equal(autonomous.world.cursus,undefined,'the social invitation did not start the whole political subsystem');
 await page.locator('#advance').click();await page.locator('#advance').click();await page.locator('#save').click();
 autonomous=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 const scheduled=autonomous.world.aiSocialGatherings.find(row=>row.id===invitation.id);
 assert.equal(scheduled.status,'scheduled');assert.ok(scheduled.courtGuests.length>0);
 assert.ok(autonomous.world.characters[invitation.guestId].travel);
 delete autonomous.world.characters[invitation.guestId].travel;
 autonomous.world.characters[invitation.guestId].location='africa';
 await page.evaluate(state=>sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state})),autonomous);
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 const remaining=scheduled.date-(autonomous.year*12+autonomous.month);
 for(let i=0;i<remaining;i++)await page.locator('#advance').click();
 await page.locator('#save').click();
 const missed=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 const noShow=missed.world.aiSocialGatherings.find(row=>row.id===invitation.id);
 assert.equal(noShow.status,'missed');assert.equal(noShow.noShow,'guest');
 assert.equal(missed.world.personalRelations[[invitation.hostId,invitation.guestId].sort().join(':')].grievancesBy[invitation.hostId],8);
 assert.ok(missed.world.politicalMemories.some(row=>row.person===invitation.hostId&&row.subject===invitation.actor&&row.kind==='unmet_gathering_commitment'));
 const responses=await page.evaluate(async({state,host,guest})=>{
  const {organizationContactBias}=await import('/organization-social-influence.js');
  return [organizationContactBias(state,host,guest),organizationContactBias(state,guest,host),
   organizationContactBias(state,state.player,guest)];
 },{state:missed,host:noShow.target,guest:noShow.actor});
 assert.deepEqual(responses,[-2,0,0]);
 await page.locator('#social-network').click();
 assert.ok(!(await page.locator('#command-detail').innerText()).includes(invitation.hostName[0]),'an AI grievance is not public player intelligence');
 await page.goto(`${base}/`,{waitUntil:'domcontentloaded'});
 await page.evaluate(async()=>{
  const [{newGame},{initializeCursus},{createFictionalPerson}]=await Promise.all([import('/engine.js?v=world-main-merge-1'),import('/cursus-honorum.js?v=world-main-merge-1'),import('/dynasties.js?v=world-main-merge-1')]);
  const state=newGame('caesar'),c=initializeCursus(state),hostId=c.foreignPosts.parthia.administration;
  state.wars=[];state.year=-45;state.month=7;state.factions.egypt.treasury=100;
  state.knowledge=Object.fromEntries(Object.keys(state.knowledge).map(actor=>[actor,{}]));
  c.contacts.push({actor:'egypt',target:'parthia',id:hostId,status:'open',trust:35,relationship:{trust:35},nameSnapshot:[...state.world.dynasties.catalog[hostId].name]});
  const trader=createFictionalPerson(state,{name:['Nefru the Trader','商人涅弗鲁'],faction:'parthia',birthYear:-80,location:'parthia',origin:'market_merchant'});
  state.world.characters[trader].profession='merchant';(state.markets.merchants.parthia||=[]).push(trader);
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
 });
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 await page.locator('#advance').click();await page.locator('#save').click();
 let merchantSave=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 const merchantEvent=merchantSave.world.aiSocialGatherings.find(row=>row.actor==='egypt'&&row.target==='parthia');
 assert.equal(merchantEvent.kind,'merchant_audience');assert.deepEqual(merchantEvent.activities,['personal_audience','trade_discussion']);
 assert.equal(merchantEvent.courtGuests[0].id,merchantSave.markets.merchants.parthia.at(-1));
 const months=merchantEvent.date-(merchantSave.year*12+merchantSave.month);
 assert.ok(months>0&&months<12);
 for(let i=0;i<months;i++)await page.locator('#advance').click();
 await page.locator('#save').click();merchantSave=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 const heldMerchant=merchantSave.world.aiSocialGatherings.find(row=>row.id===merchantEvent.id);
 assert.equal(heldMerchant.status,'held');assert.ok(heldMerchant.completedActivities.includes('trade_discussion'));
 assert.equal(heldMerchant.outcome.professionalDelta,2);
 assert.equal(heldMerchant.returnTrip.status,'waiting');
 await page.locator('#advance').click();await page.locator('#save').click();
 const departing=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 const returnOrder=departing.world.aiSocialGatherings.find(row=>row.id===merchantEvent.id).returnTrip;
 assert.equal(returnOrder.status,'traveling');assert.ok(returnOrder.cost>0);
 const traveler=departing.world.characters[merchantEvent.guestId];
 assert.equal(traveler.location,merchantEvent.venue);
 assert.equal(traveler.travel.destination,returnOrder.destination);
 assert.equal(traveler.travel.purpose,'diplomatic');
 await page.evaluate(state=>sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state})),departing);
 await page.reload({waitUntil:'domcontentloaded'});
 const duration=traveler.travel.legs.reduce((total,leg)=>total+leg.months,0);
 assert.ok(duration>0&&duration<=12);
 for(let i=0;i<duration;i++)await page.locator('#advance').click();
 await page.locator('#save').click();
 const returned=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 const record=returned.world.aiSocialGatherings.find(row=>row.id===merchantEvent.id);
 assert.equal(record.returnTrip.status,'home');
 assert.equal(record.returnTrip.cost,returnOrder.cost);
 assert.equal(returned.world.characters[merchantEvent.guestId].location,returnOrder.destination);
 assert.deepEqual(record.outcome,heldMerchant.outcome);
 console.log('AI merchant guest returned through the atlas after a mid-journey reload.',duration,returnOrder.cost);
 await page.goto(`${base}/`,{waitUntil:'domcontentloaded'});
 await page.evaluate(async()=>{
  const [{newGame},{initializeCursus},{initializeOffices},{advanceAiSocialGatherings},{advancePersonalDiplomacy}]=await Promise.all([
   import('/engine.js?v=world-main-merge-1'),import('/cursus-honorum.js?v=world-main-merge-1'),
   import('/office-system.js?v=world-main-merge-1'),import('/ai-social-gatherings.js'),
   import('/personal-diplomacy.js?v=world-main-merge-1')]);
  const state=newGame('caesar');state.wars=[];state.year=-39;state.month=8;state.factions.egypt.treasury=300;
  initializeOffices(state);state.world.localGovernors.roma={faction:'senate',person:'cicero'};
  initializeCursus(state).contacts.push({actor:'egypt',target:'senate',id:'pompey',status:'open',trust:35,relationship:{trust:35},nameSnapshot:['Pompey','庞培']});
  state.knowledge.egypt={senate:state.knowledge.egypt.senate};
  advanceAiSocialGatherings(state);
  const event=state.world.aiSocialGatherings.find(e=>e.actor==='egypt'&&e.target==='senate');
  if(event?.kind!=='official_appointment'||event.appointeeId!=='cicero'||event.venue!=='roma')throw Error('AI did not name the incumbent at the actual venue');
  while(state.year*12+state.month<event.date){if(++state.month>12){state.month=1;state.year++}advancePersonalDiplomacy(state);advanceAiSocialGatherings(state)}
  if(event.status!=='held'||!event.completedActivities.includes('office_introductions')||event.outcome.professionalDelta!==2)throw Error('AI appointment encounter was not held');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
 });
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 await page.locator('#save').click();
 const officeSave=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 const officeEvent=officeSave.world.aiSocialGatherings.find(e=>e.actor==='egypt'&&e.target==='senate');
 assert.equal(officeEvent.appointeeId,'cicero');assert.equal(officeEvent.status,'held');
 await page.locator('#social-network').click();
 assert.ok(!(await page.locator('#command-detail').innerText()).includes('Cicero'),'an unreported AI appointment must not leak into the player social panel');
 await page.goto(`${base}/`,{waitUntil:'domcontentloaded'});
 const dynastic=await page.evaluate(async()=>{
  const [{newGame,upgradeSave},{initializeCursus},{createFictionalPerson},{advanceAiSocialGatherings},{advancePersonalDiplomacy}]=await Promise.all([
   import('/engine.js?v=world-main-merge-1'),import('/cursus-honorum.js?v=world-main-merge-1'),
   import('/dynasties.js?v=world-main-merge-1'),import('/ai-social-gatherings.js'),
   import('/personal-diplomacy.js?v=world-main-merge-1')]);
  const held=[];
  for(const kind of ['wedding','funeral']){
   let state=newGame('caesar'),c=initializeCursus(state),hostId=c.foreignPosts.parthia.administration;
   state.wars=[];state.year=-48;state.month=8;state.factions.egypt.treasury=100;
   state.knowledge=Object.fromEntries(Object.keys(state.knowledge).map(actor=>[actor,{}]));
   c.contacts.push({actor:'egypt',target:'parthia',id:hostId,status:'open',trust:35,relationship:{trust:35},nameSnapshot:[...state.world.dynasties.catalog[hostId].name]});
   if(kind==='wedding'){
    const a=createFictionalPerson(state,{name:['Dama of Parthia','帕提亚的达玛'],faction:'parthia',birthYear:-80,location:'parthia',sex:'male'});
    const b=createFictionalPerson(state,{name:['Nysa of Parthia','帕提亚的妮萨'],faction:'parthia',birthYear:-79,location:'parthia',sex:'female'});
    state.world.characters[a].spouse=b;state.world.characters[b].spouse=a;
    state.world.dynasties.marriages.push({a,b,reportedNames:[[...state.world.dynasties.catalog[a].name],[...state.world.dynasties.catalog[b].name]],year:state.year,month:state.month,simulated:true});
   }else{
    const id=createFictionalPerson(state,{name:['Lost Parthian spouse','已故帕提亚配偶'],faction:'parthia',birthYear:-81,location:'parthia',sex:'female'});
    state.world.characters[hostId].spouse=id;state.world.characters[id].spouse=hostId;
    Object.assign(state.world.characters[id],{alive:false,health:'deceased',deathYear:state.year,deathMonth:state.month});
   }
   advanceAiSocialGatherings(state);
   const event=state.world.aiSocialGatherings.find(row=>row.actor==='egypt'&&row.target==='parthia');
   if(event?.kind!==kind)throw Error(`AI ${kind} invitation absent`);
   while(state.year*12+state.month<event.date){if(++state.month>12){state.month=1;state.year++}advancePersonalDiplomacy(state);advanceAiSocialGatherings(state)}
   if(event.status!=='held'||!event.completedActivities.includes(kind==='wedding'?'wedding_greetings':'memorial_observance'))throw Error(`AI ${kind} ceremony did not settle`);
   state=upgradeSave(structuredClone(state));held.push(kind);
   if(kind==='funeral')sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
  }
  return held;
 });
 assert.deepEqual(dynastic,['wedding','funeral']);
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 await page.locator('#save').click();
 const dynasticSave=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(dynasticSave.world.aiSocialGatherings.find(row=>row.kind==='funeral').status,'held');
 await page.locator('#social-network').click();
 assert.ok(!(await page.locator('#command-detail').innerText()).includes('Lost Parthian spouse'),'an AI court funeral remains unreported to the player');
 await page.goto(`${base}/`,{waitUntil:'domcontentloaded'});
 const provincial=await page.evaluate(async()=>{
  const [{newGame,upgradeSave},{initializeCursus},{initializeOffices},{advanceAiSocialGatherings},{advancePersonalDiplomacy}]=await Promise.all([
   import('/engine.js?v=world-main-merge-1'),import('/cursus-honorum.js?v=world-main-merge-1'),
   import('/office-system.js?v=world-main-merge-1'),import('/ai-social-gatherings.js'),
   import('/personal-diplomacy.js?v=world-main-merge-1')]);
  let state=newGame('caesar');state.wars=[];state.year=-39;state.month=8;state.factions.egypt.treasury=300;
  initializeOffices(state);state.world.localGovernors.roma={faction:'senate',person:'cicero'};
  initializeCursus(state).contacts.push({actor:'egypt',target:'senate',id:'cicero',status:'open',trust:35,relationship:{trust:35},nameSnapshot:['Marcus Tullius Cicero','马库斯·图利乌斯·西塞罗']});
  state.knowledge.egypt={senate:state.knowledge.egypt.senate};advanceAiSocialGatherings(state);
  const event=state.world.aiSocialGatherings.find(row=>row.actor==='egypt'&&row.target==='senate');
  if(event?.kind!=='provincial_visit'||event.venue!=='roma')throw Error('AI provincial visit invitation absent');
  while(state.year*12+state.month<event.date){if(++state.month>12){state.month=1;state.year++}advancePersonalDiplomacy(state);advanceAiSocialGatherings(state)}
  if(event.status!=='held'||!event.completedActivities.includes('provincial_inspection'))throw Error('AI provincial visit did not settle');
  state=upgradeSave(structuredClone(state));sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
  return event.id;
 });
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 await page.locator('#save').click();
 const provincialSave=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(provincialSave.world.aiSocialGatherings.find(row=>row.id===provincial).status,'held');
 await page.locator('#social-network').click();
 assert.ok(!(await page.locator('#command-detail').innerText()).includes('AI provincial visit'),'an unreported AI visit remains private');
 assert.deepEqual(errors,[]);
 console.log('AI courts scheduled a paid mapped journey, remembered a genuine no-show privately, and held a named merchant audience with a real professional outcome.');
}finally{await browser.close()}
