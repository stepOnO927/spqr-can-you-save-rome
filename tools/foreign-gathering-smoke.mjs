import {chromium} from 'playwright';
import {chalcisIntroduction} from './chalcis-introduction-scenario.mjs';
import assert from 'node:assert/strict';

const base=process.env.SPQR_TEST_URL||'http://127.0.0.1:5173';
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
try{
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','zh'));
 await page.goto(`${base}/`,{waitUntil:'domcontentloaded'});
 const openingTreasury=await page.evaluate(async()=>{
  const [{newGame},{initializeCursus},{advanceMail}]=await Promise.all([import('/engine.js?v=world-main-merge-1'),import('/cursus-honorum.js?v=world-main-merge-1'),import('/epistulae.js?v=world-main-merge-1')]);
  const state=newGame('caesar');state.wars=[];state.month=6;initializeCursus(state);
  state.world.cursus.contacts.push({actor:'caesar',target:'egypt',id:'cleopatra',status:'open',trust:35,nameSnapshot:['Cleopatra','克娄巴特拉'],relationship:{trust:35}});
  advanceMail(state);
  const invitation=state.mail.messages.find(m=>m.context?.foreign===true);
  state.year=Math.floor((invitation.arrival-1)/12);state.month=invitation.arrival-state.year*12;advanceMail(state);
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state}));
  return state.factions.caesar.treasury;
 });
 await page.reload();await page.locator('#mail-open').click();
 await page.locator('[data-mail-select]').filter({hasText:'公民典礼邀请'}).click();
 assert.match(await page.locator('.mail-letter').innerText(),/克娄巴特拉.*凯撒.*活动/);
 assert.match(await page.locator('.mail-letter').innerText(),/宾客：主人、.+与贵方统治者/);
 assert.match(await page.locator('.mail-letter').innerText(),/预计安排.*亚历山大/);
 const dispatch=page.locator('[data-depart-reply="representative"]');
 assert.equal(await dispatch.isDisabled(),true);
 await page.locator('#mail-representative').selectOption('lepidus');
 assert.equal(await page.locator('[data-mail-reply="representative"]').isEnabled(),true);
 const fare=await page.locator('#mail-delegate-fare').innerText();
 const [,months,cost]=fare.match(/旅程 (\d+) 个月 · 旅费 (\d+) 金/);
 await page.locator('#mail-representative').selectOption('');
 assert.equal(await dispatch.isDisabled(),true);
 await page.locator('#mail-representative').selectOption('lepidus');
 await dispatch.click();
 assert.ok((await page.locator('.mail-letter').innerText()).includes('已付 '+cost+' 金'));
 assert.match(await page.locator('.mail-letter').innerText(),/约定安排.*亚历山大/);
 assert.match(await page.locator('.mail-letter').innerText(),/雷必达将作为我的具名代表出席/);
 await page.locator('#mail-close').click();await page.locator('#open-atlas').click();
 await page.locator('#social-network').click();
 const calendar=page.locator('.social-calendar');
 assert.match(await calendar.innerText(),/聚会日程与记录.*公民典礼邀请.*典礼与外交交谈/s);
 assert.match(await calendar.innerText(),/其他具名宾客：.+/);
 assert.equal(await calendar.locator('.social-gathering').count(),1);
 await page.locator('#save').click();
 const paid=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(paid.factions.caesar.treasury,openingTreasury-Number(cost));
 assert.equal(paid.world.characters.lepidus.travel.purpose,'diplomatic');
 assert.equal(paid.world.characters.lepidus.travel.destination,'egypt');
 assert.equal(paid.world.characters.lepidus.travel.legs.reduce((sum,l)=>sum+l.months,0),Number(months));
 const metGuest=await page.evaluate(async()=>{
  const [{upgradeSave},{advanceMail},{advancePersonalDiplomacy},{organizationContactBias}]=await Promise.all([
   import('/engine.js?v=world-main-merge-1'),import('/epistulae.js?v=world-main-merge-1'),import('/personal-diplomacy.js?v=world-main-merge-1'),import('/organization-social-influence.js')]);
  const state=upgradeSave(JSON.parse(localStorage.getItem('spqr-save-1')));
  const invitation=state.mail.messages.find(m=>m.context?.foreign===true);
  const reply=state.mail.messages.find(m=>m.context?.replyTo===invitation.id);reply.courierRisk=0;
  for(let index=invitation.arrival+1;index<=invitation.context.date;index++){
   state.year=Math.floor((index-1)/12);state.month=index-state.year*12;
   advancePersonalDiplomacy(state);
   if(index===reply.arrival||index===invitation.context.date)advanceMail(state);
  }
  if(reply.delivery!=='received')throw Error('host did not receive the promise');
  if(organizationContactBias(state,'egypt','caesar')!==2||organizationContactBias(state,'numidia','caesar')!==0)throw Error('host testimony was missing or shared with a third court');
  const event=state.mail.events.find(e=>e.id==='invitation:'+invitation.id);
  if(event.status!=='held'||!event.attendedCourtGuests?.length)throw Error('court guests did not meet');
  if(state.world.legend.evidence.filter(e=>e.reference===`gathering:${event.id}:promise`&&e.characterId==='lepidus').length!==1)throw Error('witnessed promise was not recorded');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
  const guest=invitation.context.courtGuests.find(row=>row.id===event.attendedCourtGuests[0]);
  return {id:guest.id,name:guest.name[1]};
 });
 await page.reload();await page.locator('#social-network').click();
 assert.match(await page.locator('.social-calendar').innerText(),/其他具名宾客：.+（到场）/);
 assert.ok((await page.locator('.social-network-group').filter({hasText:'跨国个人联系'}).innerText()).includes(metGuest.name));
 assert.match(await page.locator('.social-network-group').filter({hasText:'有记录的跨国交往'}).innerText(),/克娄巴特拉.*外交好感 6.*失约压力 0/s);
 await page.locator('#factions').click();await page.locator('[data-faction="caesar"]').click();
 await page.locator('[data-cursus-foreign]').selectOption('egypt');
 const guestRow=page.locator('.cursus-foreign-list article').filter({hasText:metGuest.name});
 assert.equal(await guestRow.count(),1,'the person met at court appears in foreign contacts');
 await guestRow.locator('[data-cursus-contact="introduction"]').click();
 assert.match(await page.locator('.cursus-records').innerText(),/熟人引荐.*进行中/);
 await page.locator('.cursus-gathering-introducers summary').click();
 await page.locator('.cursus-gathering-introducers [data-request-recommendation="lepidus"]').click();
 await page.locator('#save').click();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(saved.world.cursus.recommendations.at(-1).sourceId,'lepidus');
 assert.equal(saved.world.cursus.recommendations.at(-1).status,'pending');
 assert.equal(saved.world.cursus.contacts.find(c=>c.id==='cleopatra').relationship.diplomaticSympathy,6);
 assert.equal(saved.world.legend.evidence.filter(e=>e.kind==='kept_commitment'&&e.characterId==='lepidus').length,1);
 await page.locator('#factions').click();await page.locator('[data-faction="egypt"]').click();
 const coSigner=page.locator('[data-agreement-endorser]');
 await coSigner.selectOption('lepidus');
 assert.match(await page.locator('[data-send-endorsed]').innerText(),/3 金/);
 await page.locator('[data-send-endorsed]').click();
 await page.locator('#save').click();
 const signed=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 const signedLetter=signed.world.agreementLetters.find(x=>x.actor==='caesar'&&x.target==='egypt'&&x.endorsement);
 assert.equal(signedLetter?.type,'trade');
 assert.equal(signedLetter.endorsement.id,'lepidus');
 assert.equal(signedLetter.endorsement.visits.length,1);
 assert.equal(signed.factions.caesar.treasury,saved.factions.caesar.treasury-3);
 // Reopen the same visit just before posting to exercise the other UI.
 await page.evaluate(state=>sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state})),saved);
 await page.goto(new URL('/',base).href,{waitUntil:'domcontentloaded'});
 await page.locator('[data-tab="government"]').click();
 await page.locator('#agreement-target').selectOption('egypt');
 await page.locator('#agreement-type').selectOption('trade');
 await page.locator('[data-agreement-endorser]').selectOption('lepidus');
 await page.locator('#agreement-type').selectOption('non_aggression');
 assert.equal(await page.locator('[data-agreement-endorser]').count(),0);
 await page.locator('#agreement-type').selectOption('trade');
 await page.locator('[data-agreement-endorser]').selectOption('lepidus');
 await page.locator('#agreement-propose').click();
 assert.match(await page.locator('[data-agreement-letter]').first().innerText(),/联署人.*雷必达/);
 console.log('A delivered promise and a completed visit enabled the named delegate in campaign and atlas treaty proposals.');
 // Stage on the campaign page so exactly one atlas startup can see the
 // transfer. Check the real menu and storage before opening the calendar.
 const missed=await page.evaluate(async()=>{
  const [{newGame},{initializeCursus},{advanceMail,replyToLetter}]=await Promise.all([
   import('/engine.js?v=world-main-merge-1'),import('/cursus-honorum.js?v=world-main-merge-1'),import('/epistulae.js?v=world-main-merge-1')]);
  const state=newGame('caesar');state.wars=[];state.month=6;initializeCursus(state);
  state.world.cursus.contacts.push({actor:'caesar',target:'egypt',id:'cleopatra',status:'open',trust:35,nameSnapshot:['Cleopatra','克娄巴特拉'],relationship:{trust:35}});
  advanceMail(state);const invitation=state.mail.messages.find(m=>m.context?.foreign===true);
  const at=index=>{state.year=Math.floor((index-1)/12);state.month=index-state.year*12};
  at(invitation.arrival);advanceMail(state);
  if(!replyToLetter(state,invitation.id,'accept',{}).ok)throw Error('acceptance failed');
  const reply=state.mail.messages.find(m=>m.context?.replyTo===invitation.id);reply.courierRisk=0;
  at(reply.arrival);advanceMail(state);
  at(invitation.context.date);advanceMail(state);
  const event=state.mail.events.find(e=>e.letterId===invitation.id);
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
  return {status:event.status,noShow:event.noShow,memories:state.world.politicalMemories.filter(m=>m.kind==='unmet_gathering_commitment').length};
 });
 assert.deepEqual(missed,{status:'missed',noShow:'guest',memories:1});
 assert.equal(await page.evaluate(()=>JSON.parse(sessionStorage.getItem('spqr-view-handoff-v1'))?.target),'atlas');
 await page.goto(new URL('/map-lab/',base).href,{waitUntil:'load',timeout:60000});
 await page.locator('#social-network').waitFor({state:'visible',timeout:60000});
 assert.deepEqual(await page.evaluate(()=>({
   consumed:sessionStorage.getItem('spqr-view-handoff-v1')===null,
   playing:document.querySelector('#start-overlay')?.hidden
 })),{consumed:true,playing:true},'Atlas must consume the campaign handoff exactly once and skip the menu');
 await page.locator('#social-network').click();
 assert.match(await page.locator('.social-calendar').innerText(),/未能举行/);
 assert.match(await page.locator('.social-network-group').filter({hasText:'有记录的跨国交往'}).innerText(),/克娄巴特拉.*外交好感 0.*失约压力 8/s);
 await page.locator('#save').click();
 const missedSave=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(missedSave.mail.events.find(e=>e.noShow==='guest').status,'missed');
 assert.equal(missedSave.world.politicalMemories.filter(m=>m.kind==='unmet_gathering_commitment').length,1);
 assert.equal(missedSave.world.cursus.contacts.find(c=>c.id==='cleopatra').relationship.grievances,8);
 assert.equal(missedSave.world.legend.evidence.filter(e=>e.kind==='kept_commitment').length,0);
 console.log('Campaign to atlas handoff consumed once. The missed guest, diplomatic grievance and one political memory survived the save.');
 const merchant=await page.evaluate(async()=>{
  const [{newGame},{initializeCursus},{advanceMail,replyToLetter},{createFictionalPerson},{startPersonTravel,advancePersonalDiplomacy}]=await Promise.all([
   import('/engine.js?v=world-main-merge-1'),import('/cursus-honorum.js?v=world-main-merge-1'),import('/epistulae.js?v=world-main-merge-1'),import('/dynasties.js?v=world-main-merge-1'),import('/personal-diplomacy.js?v=world-main-merge-1')]);
  const state=newGame('caesar');state.wars=[];state.year=-51;state.month=6;initializeCursus(state);
  state.world.cursus.contacts.push({actor:'caesar',target:'egypt',id:'cleopatra',status:'open',trust:35,nameSnapshot:['Cleopatra','克娄巴特拉'],relationship:{trust:35}});
  const id=createFictionalPerson(state,{name:['Nefru the Trader','商人涅弗鲁'],faction:'egypt',birthYear:-86,location:'egypt',origin:'market_merchant'});
  state.world.characters[id].profession='merchant';(state.markets.merchants.egypt||=[]).push(id);
  const at=index=>{state.year=Math.floor((index-1)/12);state.month=index-state.year*12};
  advanceMail(state);const invitation=state.mail.messages.find(m=>m.context?.foreign===true);
  if(invitation?.context?.gatheringKind!=='merchant_audience'||!invitation.context.courtGuests.some(row=>row.id===id))throw Error('named merchant audience absent');
  at(invitation.arrival);advanceMail(state);
  if(!replyToLetter(state,invitation.id,'representative',{},{representativeId:'lepidus'}).ok)throw Error('merchant delegate reply failed');
  const trip=startPersonTravel(state,'lepidus','egypt',{purpose:'diplomatic'});if(!trip.ok)throw Error('merchant delegate travel failed');
  for(let i=0;i<trip.months;i++)advancePersonalDiplomacy(state);
  at(invitation.context.date);advanceMail(state);
  const event=state.mail.events.find(e=>e.letterId===invitation.id),professional=state.world.cursus.contacts.find(c=>c.id==='cleopatra').relationship.professional;
  if(event?.status!=='held'||!event.attendedCourtGuests.includes(id)||professional!==24)throw Error('merchant audience did not settle as a held meeting');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
  return {id,eventId:event.id,professional};
 });
 await page.reload();await page.locator('#social-network').click();
 assert.match(await page.locator('.social-calendar').innerText(),/商贸会面邀请.*商人涅弗鲁（到场）.*与具名商人商议贸易.*商贸会谈已举行/s);
 await page.locator('#save').click();
 const merchantSave=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(merchantSave.mail.events.find(e=>e.id===merchant.eventId).gatheringKind,'merchant_audience');
 assert.equal(merchantSave.world.cursus.contacts.find(c=>c.id==='cleopatra').relationship.professional,merchant.professional);
 const family=await page.evaluate(async()=>{
  const [{newGame},{initializeCursus},{advanceMail,replyToLetter},{startPersonTravel,advancePersonalDiplomacy}]=await Promise.all([
   import('/engine.js?v=world-main-merge-1'),import('/cursus-honorum.js?v=world-main-merge-1'),import('/epistulae.js?v=world-main-merge-1'),import('/personal-diplomacy.js?v=world-main-merge-1')]);
  const state=newGame('caesar');state.wars=[];state.year=-44;state.month=6;initializeCursus(state);
  state.world.cursus.contacts.push({actor:'caesar',target:'egypt',id:'cleopatra',status:'open',trust:35,nameSnapshot:['Cleopatra','克娄巴特拉'],relationship:{trust:35}});
  const at=index=>{state.year=Math.floor((index-1)/12);state.month=index-state.year*12};
  advanceMail(state);const invitation=state.mail.messages.find(m=>m.context?.foreign===true);
  if(invitation?.context?.gatheringKind!=='family_introduction'||!invitation.context.courtGuests.some(row=>row.id==='ptolemy'))throw Error('named family invitation absent');
  at(invitation.arrival);advanceMail(state);
  if(!replyToLetter(state,invitation.id,'representative',{},{representativeId:'lepidus'}).ok)throw Error('family delegate reply failed');
  const trip=startPersonTravel(state,'lepidus','egypt',{purpose:'diplomatic'});if(!trip.ok)throw Error('family delegate travel failed');
  for(let i=0;i<trip.months;i++)advancePersonalDiplomacy(state);
  at(invitation.context.date);advanceMail(state);
  const event=state.mail.events.find(e=>e.letterId===invitation.id);
  if(event?.status!=='held'||!event.introducedFamilyGuests.includes('ptolemy')||state.world.cursus.contacts.find(c=>c.id==='cleopatra').relationship.obligation!==2)throw Error('family introduction did not settle');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
  return {eventId:event.id};
 });
 await page.reload();await page.locator('#social-network').click();
 assert.match(await page.locator('.social-calendar').innerText(),/拜会主人家族的邀请.*托勒密十三世（到场）（已引见亲属）/s);
 await page.locator('#save').click();
 const familySave=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.ok(familySave.mail.events.find(e=>e.id===family.eventId).introducedFamilyGuests.includes('ptolemy'));
 assert.equal(familySave.world.cursus.contacts.find(c=>c.id==='cleopatra').relationship.obligation,2);
 const office=await page.evaluate(async()=>{
  const [{newGame},{initializeCursus},{initializeOffices},{advanceMail,replyToLetter}]=await Promise.all([
   import('/engine.js?v=world-main-merge-1'),import('/cursus-honorum.js?v=world-main-merge-1'),
   import('/office-system.js?v=world-main-merge-1'),import('/epistulae.js?v=world-main-merge-1')]);
  const state=newGame('caesar');state.wars=[];state.year=-49;state.month=6;
  initializeOffices(state);state.world.localGovernors.roma={faction:'senate',person:'cicero'};
  initializeCursus(state).contacts.push({actor:'caesar',target:'senate',id:'pompey',status:'open',trust:35,nameSnapshot:['Pompey','庞培'],relationship:{trust:35}});
  advanceMail(state);const invitation=state.mail.messages.find(m=>m.context?.foreign===true);
  if(invitation?.context?.gatheringKind!=='official_appointment'||invitation.context.appointeeId!=='cicero')throw Error('named appointment invitation absent');
  const at=index=>{state.year=Math.floor((index-1)/12);state.month=index-state.year*12};
  at(invitation.arrival);advanceMail(state);
  if(!replyToLetter(state,invitation.id,'representative',{},{representativeId:'lepidus'}).ok)throw Error('appointment delegate reply failed');
  state.world.characters.lepidus.location='roma';
  at(invitation.context.date);advanceMail(state);
  const event=state.mail.events.find(e=>e.letterId===invitation.id);
  if(event?.status!=='held'||event.introducedOfficialId!=='cicero'||state.world.cursus.contacts.find(c=>c.id==='pompey').relationship.professional!==22)throw Error('appointed official was not introduced');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
  return {eventId:event.id};
 });
 await page.reload();await page.locator('#social-network').click();
 assert.match(await page.locator('.social-calendar').innerText(),/会见地方行政官的邀请.*西塞罗（到场）（已引见官员）/s);
 await page.locator('#save').click();
 const officeSave=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(officeSave.mail.events.find(e=>e.id===office.eventId).introducedOfficialId,'cicero');
 const dynastic=await page.evaluate(async()=>{
  const [{newGame,upgradeSave},{initializeCursus},{createFictionalPerson},{advanceMail,replyToLetter}]=await Promise.all([
   import('/engine.js?v=world-main-merge-1'),import('/cursus-honorum.js?v=world-main-merge-1'),
   import('/dynasties.js?v=world-main-merge-1'),import('/epistulae.js?v=world-main-merge-1')]);
  const held=[];
  for(const kind of ['wedding','funeral']){
   let state=newGame('caesar');state.wars=[];state.year=-49;state.month=6;
   if(kind==='wedding'){
    const a=createFictionalPerson(state,{name:['Dama of Latium','拉丁姆的达玛'],faction:'senate',birthYear:-81,location:'roma',sex:'male'});
    const b=createFictionalPerson(state,{name:['Nysa of Latium','拉丁姆的妮萨'],faction:'senate',birthYear:-80,location:'roma',sex:'female'});
    state.world.characters[a].spouse=b;state.world.characters[b].spouse=a;
    state.world.dynasties.marriages.push({a,b,reportedNames:[[...state.world.dynasties.catalog[a].name],[...state.world.dynasties.catalog[b].name]],year:state.year,month:state.month,simulated:true});
   }else{
    const id=createFictionalPerson(state,{name:['Lost Roman spouse','已故罗马配偶'],faction:'senate',birthYear:-81,location:'roma',sex:'female'});
    state.world.characters.pompey.spouse=id;state.world.characters[id].spouse='pompey';
    Object.assign(state.world.characters[id],{alive:false,health:'deceased',deathYear:state.year,deathMonth:state.month});
   }
   initializeCursus(state).contacts.push({actor:'caesar',target:'senate',id:'pompey',status:'open',trust:35,nameSnapshot:['Pompey','庞培'],relationship:{trust:35}});
   advanceMail(state);const letter=state.mail.messages.find(m=>m.context?.foreign===true);
   if(letter?.context?.gatheringKind!==kind)throw Error(`${kind} invitation absent`);
   const at=index=>{state.year=Math.floor((index-1)/12);state.month=index-state.year*12};
   at(letter.arrival);advanceMail(state);
   if(!replyToLetter(state,letter.id,'representative',{},{representativeId:'lepidus'}).ok)throw Error(`${kind} delegate reply failed`);
   state.world.characters.lepidus.location='roma';at(letter.context.date);advanceMail(state);
   const event=state.mail.events.find(e=>e.letterId===letter.id);
   if(event?.completedFamilyOccasion!==kind)throw Error(`${kind} ceremony did not settle`);
   state=upgradeSave(structuredClone(state));held.push(kind);
   if(kind==='funeral')sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
  }
  return held;
 });
 assert.deepEqual(dynastic,['wedding','funeral']);
 await page.reload();await page.locator('#social-network').click();
 assert.match(await page.locator('.social-calendar').innerText(),/葬礼.*为已故罗马配偶举行悼念/s);
 await page.locator('#save').click();
 const dynasticSave=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(dynasticSave.mail.events.find(e=>e.gatheringKind==='funeral').completedFamilyOccasion,'funeral');
 const provincial=await page.evaluate(async()=>{
  const [{newGame,upgradeSave},{initializeCursus},{initializeOffices},{advanceMail,replyToLetter}]=await Promise.all([
   import('/engine.js?v=world-main-merge-1'),import('/cursus-honorum.js?v=world-main-merge-1'),
   import('/office-system.js?v=world-main-merge-1'),import('/epistulae.js?v=world-main-merge-1')]);
  let state=newGame('caesar');state.wars=[];state.year=-49;state.month=6;
  initializeOffices(state);state.world.localGovernors.roma={faction:'senate',person:'cicero'};
  initializeCursus(state).contacts.push({actor:'caesar',target:'senate',id:'cicero',status:'open',trust:35,nameSnapshot:['Marcus Tullius Cicero','马库斯·图利乌斯·西塞罗'],relationship:{trust:35}});
  advanceMail(state);const letter=state.mail.messages.find(m=>m.context?.foreign===true);
  if(letter?.context?.gatheringKind!=='provincial_visit')throw Error('player provincial visit invitation absent');
  const at=index=>{state.year=Math.floor((index-1)/12);state.month=index-state.year*12};
  at(letter.arrival);advanceMail(state);
  if(!replyToLetter(state,letter.id,'representative',{},{representativeId:'lepidus'}).ok)throw Error('provincial visit delegate reply failed');
  state.world.characters.lepidus.location='roma';at(letter.context.date);advanceMail(state);
  const event=state.mail.events.find(e=>e.letterId===letter.id);
  if(event?.completedProvincialVisit!==true)throw Error('player provincial visit did not settle');
  state=upgradeSave(structuredClone(state));sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
  return event.id;
 });
 await page.reload();await page.locator('#social-network').click();
 assert.match(await page.locator('.social-calendar').innerText(),/地方行政巡视邀请.*与任职的地方行政官共同巡视已完成/s);
 await page.locator('#save').click();
 const provincialSave=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(provincialSave.mail.events.find(e=>e.id===provincial).completedProvincialVisit,true);
 const ceremony=await page.evaluate(async()=>{
  const [{newGame,upgradeSave},{initializeCursus},{advanceMail,replyToLetter}]=await Promise.all([
   import('/engine.js?v=world-main-merge-1'),import('/cursus-honorum.js?v=world-main-merge-1'),import('/epistulae.js?v=world-main-merge-1')]);
  const state=newGame('caesar');state.wars=[];state.year=-55;state.month=6;
  initializeCursus(state).contacts.push({actor:'caesar',target:'egypt',id:'cleopatra',status:'open',trust:35,nameSnapshot:['Cleopatra','克娄巴特拉'],relationship:{trust:35}});
  const at=date=>{state.year=Math.floor((date-1)/12);state.month=date-state.year*12;advanceMail(state)};
  advanceMail(state);
  const letter=state.mail.messages.find(m=>m.context?.gatheringKind==='military_ceremony');
  at(letter.arrival);
  if(!replyToLetter(state,letter.id,'representative',{},{representativeId:'lepidus'}).ok)throw Error('military delegate reply failed');
  state.world.characters.lepidus.location='egypt';
  state.armies.find(unit=>unit.id==='egyptguard').region='egyptUpper';
  at(letter.context.date);
  const event=state.mail.events.find(e=>e.letterId===letter.id);
  if(event.status!=='held'||event.militaryCeremonyHeld!==false)throw Error('the audience and cancelled ceremony must be distinct');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state:upgradeSave(structuredClone(state))}));
  return event.id;
 });
 await page.reload();await page.locator('#social-network').click();
 assert.match(await page.locator('.social-calendar').innerText(),/军中典礼邀请.*军中典礼取消/s);
 await page.locator('#save').click();
 const ceremonySave=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(ceremonySave.mail.events.find(e=>e.id===ceremony).militaryCeremonyHeld,false);
 const festival=await page.evaluate(async()=>{
  const [{newGame,upgradeSave},{initializeCursus},{advanceMail,replyToLetter},{startPersonTravel,advancePersonalDiplomacy}]=await Promise.all([
   import('/engine.js?v=world-main-merge-1'),import('/cursus-honorum.js?v=world-main-merge-1'),import('/epistulae.js?v=world-main-merge-1'),import('/personal-diplomacy.js?v=world-main-merge-1')]);
  const state=newGame('caesar');state.wars=[];state.year=-46;state.month=6;
  state.world.characters.cleopatra.location='egyptUpper';
  initializeCursus(state).contacts.push({actor:'caesar',target:'egypt',id:'cleopatra',status:'open',trust:35,relationship:{trust:35}});
  const at=index=>{state.year=Math.floor((index-1)/12);state.month=index-state.year*12};
  advanceMail(state);
  const letter=state.mail.messages.find(m=>m.context?.gatheringKind==='religious_festival');
  at(letter.arrival);advanceMail(state);
  if(!replyToLetter(state,letter.id,'representative',{},{representativeId:'lepidus'}).ok)throw Error('festival delegate reply failed');
  const trip=startPersonTravel(state,'lepidus',letter.context.region,{purpose:'diplomatic'});
  if(!trip.ok||trip.months>letter.context.date-letter.arrival)throw Error('festival travel failed');
  for(let i=1;i<=trip.months;i++){at(letter.arrival+i);advancePersonalDiplomacy(state);advanceMail(state)}
  at(letter.context.date);advanceMail(state);
  const event=state.mail.events.find(e=>e.letterId===letter.id);
  if(!event.festivalHeld||!event.attendedCourtGuests.includes(event.festival.officiantId))throw Error('festival officiant absent');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state:upgradeSave(structuredClone(state))}));
  return event.id;
 });
 await page.reload();await page.locator('#social-network').click();
 assert.match(await page.locator('.social-calendar').innerText(),/底比斯神庙网络.*主祭主持了仪式，民众共享节宴/s);
 await page.locator('#save').click();
 const festivalSave=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(festivalSave.mail.events.find(e=>e.id===festival).festivalHeld,true);
 assert.equal(festivalSave.world.religiousInstitutions.find(o=>o.id==='theban_temples').history.filter(h=>h.festivalId===festival).length,1);
 console.log('Theban festival passed with a travelling delegate, named officiant, calendar and saved accounts.');
 // A real local accord drives an invitation. Move between the campaign and
 // the atlas twice so a lost local ruler ID or a second charge fails the test.
 const council=await page.evaluate(async()=>{
  const [{newGame,tick},{configureStartingDifficulty},{offerLocalContact}]=await Promise.all([
   import('/engine.js?v=world-main-merge-1'),import('/difficulty.js?v=world-main-merge-1'),import('/local-polities.js')]);
  const state=configureStartingDifficulty(newGame('caesar'),'standard',false,{localSeed:10});
  state.wars=[];state.month=6;
  if(!offerLocalContact(state,'massilia','caesar','access').ok)throw Error('council contact unavailable');
  for(let i=0;i<4;i++)tick(state);
  const m=state.mail.messages.find(m=>m.context?.gatheringKind==='council_visit');
  if(m?.delivery!=='received')throw Error('council letter did not arrive');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state}));
  return {host:m.senderName[1],venue:m.context.seatName[1],funds:state.factions.caesar.treasury,id:m.id};
 });
 await page.goto(new URL('/',base).href,{waitUntil:'domcontentloaded'});
 await page.locator('#mail-open').click();
 await page.locator('[data-mail-select]').filter({hasText:'议事会晚宴'}).click();
 assert.ok((await page.locator('.mail-letter').innerText()).includes(council.host));
 assert.match(await page.locator('#mail-representative option[value="lepidus"]').textContent(),/雷必达.*旅费/);
 await page.locator('#mail-representative').selectOption('lepidus');
 await page.locator('[data-mail-reply="representative"]').click();
 await page.locator('#mail-close').click();await page.locator('#open-atlas').click();
 await page.locator('#social-network').click();
 const scheduled=page.locator('.social-gathering').filter({hasText:'议事会晚宴'});
 assert.ok((await scheduled.innerText()).includes(council.host));
 assert.ok((await scheduled.innerText()).includes(council.venue));
 assert.equal(await page.locator('.gathering-map-marker[data-gathering="invitation:'+council.id+'"]').count(),1);
 await page.locator('#save').click();
 await page.evaluate(async council=>{
  const {tick,upgradeSave}=await import('/engine.js?v=world-main-merge-1');
  const state=upgradeSave(JSON.parse(localStorage.getItem('spqr-save-1')));
  const event=state.mail.events.find(e=>e.letterId===council.id);
  if(state.factions.caesar.treasury>=council.funds||state.world.characters.lepidus.travel?.destination!=='narbo')throw Error('travel payment missing');
  for(let i=state.year*12+state.month;i<event.date;i++)tick(state);
  if(event.status!=='held'||!event.sceneId)throw Error('supper absent');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state}));
 },council);
 await page.goto(new URL('/',base).href,{waitUntil:'domcontentloaded'});
 await page.locator('#mail-open').click();
 await page.locator('[data-mail-select]').filter({hasText:'的宴席'}).click();
 await page.locator('[data-mail-reply="market_talk"]').click();
 assert.match(await page.locator('.mail-letter').innerText(),/财务官/);
 await page.locator('#mail-close').click();await page.locator('#open-atlas').click();
 await page.locator('#social-network').click();
 assert.match(await page.locator('.social-calendar').innerText(),/财务官将在十二个月内/);
 await page.locator('#save').click();
 const result=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(result.mail.events.find(e=>e.letterId===council.id).councilChoice,'market_talk');
 assert.ok(result.mail.messages.some(m=>m.context?.kind==='council_visit_result'&&m.threadId===council.id));
 assert.equal(await scheduled.locator('.council-referral').count(),0);
 await page.locator('#advance').click();
 await page.locator('#social-network').click();
 assert.match(await scheduled.locator('.council-letter').innerText(),/已收到宴后回函.*马隆/);
 const referral=scheduled.locator('.council-referral');
 await referral.locator('select').selectOption('hispaniaN');
 assert.doesNotMatch(await referral.innerText(),/伊布里翁/);
 await referral.getByRole('button',{name:'请求引荐',exact:true}).click();
 await referral.getByRole('button',{name:'确认请求',exact:true}).click();
 assert.match(await scheduled.locator('.council-destination').innerText(),/在途/);
 const savedState=async()=>{
  await page.locator('#save').click();
  return page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 };
 const sent=await savedState();
 const request=s=>s.world.neighborIntroductions.find(row=>row.councilEvent==='invitation:'+council.id);
 assert.deepEqual([request(sent).remaining,request(sent).cost,request(sent).source],[2,5,'massilia']);
 await page.locator('#advance').click();
 assert.equal(request(await savedState()).remaining,1);
 await page.locator('#load').click();
 await page.locator('#advance').click();
 await page.locator('#social-network').click();
 assert.equal(await scheduled.locator('.council-referral').count(),0);
 assert.match(await scheduled.locator('.council-destination').innerText(),/已引荐.*伊布里翁农庄/);
 const complete=await savedState();
 assert.equal(request(complete).found,'generated-independent-village:hispaniaN');
 assert.equal(complete.localDiscovery.caesar[request(complete).found].level,3);
 await page.locator('#language').click();
 await page.locator('#social-network').click();
 assert.match(await page.locator('.council-destination').innerText(),/Introduced.*Ybrion Farmstead/);
 console.log('A signed Massilia letter funded one two-month referral. The saved journey identified Ybrion Farmstead in both calendar languages.');
 // Galatia has exactly eight treasury and no direct contact with Chalcis.
 const galatia=chalcisIntroduction();
 assert.equal(galatia.factions.galatia.treasury,8);
 await page.evaluate(state=>sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state})),galatia);
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('.city-marker').first().waitFor();
 await page.locator('#save-slot').selectOption('1');
 await page.locator('#social-network').click();
 await page.locator('.petition-send').click();
 await page.locator('.petition-confirm').click();
 const filed=await savedState();
 assert.equal(filed.factions.galatia.treasury,0);
 assert.equal(filed.localDiscovery.galatia.chalcis.level,3);
 await page.locator('#advance').click();
 const inTransit=await savedState();
 const chalcis=s=>s.regions.find(r=>r.id==='syria').localEntities.find(e=>e.id==='chalcis');
 assert.equal(chalcis(inTransit).pending.remaining,1);
 await page.locator('#load').click();
 await page.locator('#advance').click();
 await page.locator('#social-network').click();
 assert.match(await page.locator('.introduction-petition').innerText(),/24/);
 const voted=await savedState();
 assert.equal(chalcis(voted).access.galatia,voted.year*12+voted.month+24);
 assert.equal(chalcis(voted).legalSovereign,'chalcis');
 assert.equal(voted.regions.find(r=>r.id==='syria').owner,'senate');
 console.log('Galatia spent eight for a separate vote. Chalcis granted 24 months of local access without transferring Syrian sovereignty.');
 console.log('Massilia council visit passed from paid agreement to letter, travel, map marker, topic choice, saved recommendation and reply.');
 assert.deepEqual(errors,[]);
 console.log('Held and missed foreign gatherings preserve attendance, contacts, referrals and witnessed promises; merchant and family introductions require their named specialists to attend.');
}finally{await browser.close()}
