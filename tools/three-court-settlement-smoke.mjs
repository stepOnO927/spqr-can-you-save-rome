import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
const base='http://127.0.0.1:5173';
try{
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','zh'));
 await page.goto(base+'/',{waitUntil:'domcontentloaded'});
 await page.evaluate(async()=>{const {newGame}=await import('/engine.js?v=world-main-merge-1'),s=newGame('caesar');s.regions.find(r=>r.id==='narbo').legalSovereign='mauretania';sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state:s}))});
 await page.goto(base+'/map-lab/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof document.querySelector('#factions')?.onclick==='function');
 await page.locator('#factions').click();await page.locator('[data-faction="senate"]').click();
 const box=page.locator('#three-court-restitution-senate');await box.locator('[data-restitution-region]').selectOption('narbo');
 await box.locator('[data-restitution-send]').click();assert.match(await box.innerText(),/确认寄出/);
 await box.locator('[data-restitution-send]').click();assert.match(await page.locator('#three-court-restitution-senate').innerText(),/等待独立答复/);
 await page.locator('#save').click();
 let saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(saved.regions.find(r=>r.id==='narbo').owner,'caesar');assert.equal(saved.world.restitutionConferences[0].claimant,'mauretania');assert.ok(saved.wars.some(w=>w.includes('caesar')&&w.includes('senate')));

 await page.goto(base+'/',{waitUntil:'domcontentloaded'});
 await page.evaluate(async()=>{const {newGame}=await import('/engine.js?v=world-main-merge-1'),s=newGame('caesar');s.regions.find(r=>r.id==='narbo').legalSovereign='mauretania';sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state:s}))});
 await page.reload();await page.locator('[data-tab="government"]').click();
 const mainBox=page.locator('#three-court-restitution-senate');await mainBox.locator('[data-restitution-region]').selectOption('narbo');
 await mainBox.locator('[data-restitution-send]').click();await mainBox.locator('[data-restitution-send]').click();
 assert.match(await page.locator('#three-court-restitution-senate').innerText(),/等待独立答复/);
 await page.locator('#new').click();await page.locator('[data-slot="save"]').click();
 saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(saved.regions.find(r=>r.id==='narbo').owner,'caesar');assert.equal(saved.world.restitutionConferences[0].claimant,'mauretania');

 await page.goto(base+'/',{waitUntil:'domcontentloaded'});
 await page.evaluate(async()=>{const {newGame}=await import('/engine.js?v=world-main-merge-1'),{proposeRestitution,syncRestitutionLetters}=await import('/three-court-settlement.js'),s=newGame('caesar');s.wars.push(['egypt','parthia']);const r=s.regions.find(x=>x.id==='syria');r.owner='egypt';r.legalSovereign='caesar';const c=proposeRestitution(s,'egypt','parthia','syria').conference;c.responses.caesar={phase:'awaiting_decision',remaining:6};syncRestitutionLetters(s);sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state:s}))});
 await page.reload();await page.locator('#mail-open').click();
 const letter=page.locator('[data-mail-select]').filter({hasText:'三方领土归还提议'}).first();await letter.click();
 assert.match(await page.locator('.mail-letter').innerText(),/叙利亚/);
 await page.locator('[data-mail-reply="accept"]').click();
 await page.locator('#mail-close').click();await page.locator('#new').click();await page.locator('[data-slot="save"]').click();
 saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(saved.world.restitutionConferences[0].responses.caesar.phase,'return');assert.equal(saved.regions.find(r=>r.id==='syria').owner,'egypt');assert.ok(saved.wars.some(w=>w.includes('egypt')&&w.includes('parthia')));
 assert.deepEqual(errors,[]);
 console.log('THREE_COURT_BROWSER: Map Lab dispatch, save, campaign inbox response and delayed settlement passed');
 const before=await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1');
  const {transferTerritory}=await import('/territory.js');
  const s=newGame('caesar');
  for(const [id,claim] of [['italiaN','armenia'],['hispaniaN','mauretania']]){
   s.regions.find(r=>r.id===id).legalSovereign=claim;
   transferTerritory(s,id,'caesar','military');
  }
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state:s}));
  return s.factions.caesar.treasury;
 });
 await page.goto(base+'/map-lab/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof document.querySelector('#factions')?.onclick==='function');
 await page.locator('#factions').click();
 await page.locator('[data-faction="senate"]').click();
 const joint=page.locator('#three-court-restitution-senate');
 await joint.locator('[data-restitution-region]').selectOption('italiaN');
 const extra=joint.locator('[data-restitution-extra="hispaniaN"]');
 await extra.check();
 assert.match(await joint.locator('[data-restitution-summary]').innerText(),/2 个战区 · 3 封信 · 共 6 金/);
 const send=joint.locator('[data-restitution-send]');
 await send.click();
 await extra.uncheck();
 assert.doesNotMatch(await send.innerText(),/确认寄出/);
 await extra.check();
 await send.click();
 assert.match(await joint.locator('[data-restitution-feedback]').innerText(),/意大利北部.*西班牙/);
 await send.click();
 assert.equal(await joint.locator('[data-restitution-record] li').count(),2);
 await page.locator('#save-slot').selectOption('2');
 await page.locator('#save').click();
 const packed=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-2')));
 const proposal=packed.world.restitutionConferences[0];
 assert.deepEqual(proposal.extraTerms,[{region:'hispaniaN',claimant:'mauretania'}]);
 assert.equal(packed.factions.caesar.treasury,before-6);
 assert.equal(Object.keys(proposal.responses).length,3);
 await page.locator('#load').click();
 await page.locator('#factions').click();
 await page.locator('[data-faction="senate"]').click();
 assert.match(await joint.locator('[data-restitution-record]').innerText(),/等待独立答复/);

 await page.goto(base+'/',{waitUntil:'domcontentloaded'});
 await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1');
  const {transferTerritory}=await import('/territory.js');
  const {proposeRestitution,advanceRestitutions,syncRestitutionLetters}=await import('/three-court-settlement.js');
  const s=newGame('caesar');
  s.seed=12345678;s.wars.push(['egypt','parthia']);
  for(const [id,claim] of [['syria','numidia'],['armenia','caesar']]){
   s.regions.find(r=>r.id===id).legalSovereign=claim;
   transferTerritory(s,id,'egypt','military');
  }
  if(!proposeRestitution(s,'egypt','parthia','syria',['armenia']).ok)throw Error('Joint terms unavailable');
  for(let i=0;i<2;i++){s.month++;advanceRestitutions(s);syncRestitutionLetters(s)}
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state:s}));
 });
 await page.reload();
 await page.locator('#mail-open').click();
 await page.locator('[data-mail-select]').filter({hasText:'多地联合归还提议'}).first().click();
 assert.match(await page.locator('.mail-letter').innerText(),/叙利亚.*努米底亚.*亚美尼亚.*凯撒.*3 封同意回信/s);
 await page.locator('[data-mail-reply="refuse"]').click();
 await page.locator('#mail-close').click();
 await page.locator('#new').click();await page.locator('[data-slot="save"]').click();
 const veto=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 const response=veto.world.restitutionConferences[0].responses.caesar;
 assert.deepEqual([response.phase,response.sealed],['return','refuse']);
 for(const id of ['syria','armenia'])assert.equal(veto.regions.find(r=>r.id===id).owner,'egypt');
 assert.ok(veto.wars.some(w=>w.includes('egypt')&&w.includes('parthia')));
 assert.deepEqual(errors,[]);
 console.log('Joint settlement passed. Atlas terms, fee confirmation, reload, full campaign letter and a fourth court veto in transit.');
 // The Senate accepts a district peace. The AI then opens a separate
 // municipal negotiation using its actual postwar budget and decision clock.
 await page.evaluate(async()=>{
  const {newGame,tick,answerPeaceOffer,sendInquiry}=await import('/engine.js?v=world-main-merge-1');
  const {transferTerritory}=await import('/territory.js');
  const s=newGame('senate',{seed:13});
  transferTerritory(s,'italiaN','caesar');s.seed=1;
  if(!sendInquiry(s,'caesar','senate','peace',{titleAsset:{kind:'theater',id:'italiaN'}}).ok)throw Error('district offer');
  tick(s);
  if(!answerPeaceOffer(s,'caesar','accept').ok)throw Error('district consent');
  for(let i=0;i<5;i++)tick(s);
  const r=s.regions.find(r=>r.id==='italiaN'),town=r.localEntities.find(x=>x.id==='ariminum');
  if(r.legalSovereign!=='caesar'||town.municipalAccord?.phase!=='decision')throw Error('missing council vote');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state:s}));
 });
 await page.reload();
 await page.locator('#mail-open').click();
 await page.locator('[data-mail-select]').filter({hasText:'城镇归属表决'}).first().click();
 assert.match(await page.locator('.mail-letter').innerText(),/阿里米努姆.*8 金.*保留民兵/s);
 await page.locator('[data-mail-reply="refuse"]').click();
 await page.locator('#mail-close').click();
 await page.locator('#new').click();await page.locator('[data-slot="save"]').click();
 const decision=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 const district=decision.regions.find(r=>r.id==='italiaN'),municipality=district.localEntities.find(t=>t.id==='ariminum');
 assert.deepEqual([district.legalSovereign,municipality.legalSovereign,municipality.municipalAccord.phase,municipality.municipalAccord.decision],['caesar','senate','return','refuse']);
 assert.deepEqual(errors,[]);
 console.log('The Senate kept its separate town veto after the district peace. The Chinese mailbox saved the refusal in transit.');
 // One occupied town and its host have different legal beneficiaries.
 // The dispatch is made on the map, saved, and carried to the fourth
 // month through the normal simulation in the browser.
 await page.goto(base+'/',{waitUntil:'domcontentloaded'});
 const coins=await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1');
  const {transferTerritory}=await import('/territory.js');
  const {localEntity,offerLocalSubmission,advanceLocalEntities}=await import('/local-polities.js');
  const {startFoothold,advanceFootholds,stockFoothold}=await import('/foothold.js');
  const s=newGame('caesar'),r=s.regions.find(r=>r.id==='italiaN');
  r.legalSovereign='armenia';
  transferTerritory(s,r.id,'caesar','military');
  s.armies.find(a=>a.id==='xiii').region=r.id;
  const town=localEntity(s,'ariminum');town.seed=0;
  if(!offerLocalSubmission(s,town.id).ok)throw Error('No local submission');
  advanceLocalEntities(s);advanceLocalEntities(s);
  if(!startFoothold(s,town.id).ok)throw Error('Missing post');
  advanceFootholds(s);
  stockFoothold(s,town.id,'caesar',4);advanceFootholds(s);
  stockFoothold(s,town.id,'caesar',3);
  s.factions.senate.food=10;s.seed=12345678;
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state:s}));
  return s.factions.caesar.treasury;
 });
 await page.goto(base+'/map-lab/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof document.querySelector('#factions')?.onclick==='function');
 await page.locator('#factions').click();
 await page.locator('[data-faction="senate"]').click();
 await joint.locator('[data-restitution-region]').selectOption('town:ariminum');
 const outlook=joint.locator('[data-restitution-outlook]');
 assert.match(await outlook.innerText(),/阿里米努姆.*驻军在守.*最快 4 个月.*下一季度/s);
 await joint.locator('[data-restitution-region]').selectOption('italiaN');
 assert.equal((await outlook.textContent()).trim(),'');
 await joint.locator('[data-restitution-region]').selectOption('town:ariminum');
 assert.match(await joint.locator('[data-restitution-summary]').innerText(),/0 个战区 · 1 座城镇 · 1 封信 · 共 2 金/);
 await joint.locator('[data-restitution-extra="italiaN"]').check();
 assert.match(await joint.locator('[data-restitution-summary]').innerText(),/1 个战区 · 1 座城镇 · 2 封信 · 共 4 金/);
 await send.click();
 assert.match(await joint.locator('[data-restitution-feedback]').innerText(),/阿里米努姆.*仅城镇.*亚美尼亚.*4 粮在库、3 粮在途/s);
 await send.click();
 assert.equal(await joint.locator('[data-restitution-record] li').count(),2);
 await page.locator('#save-slot').selectOption('3');
 await page.locator('#save').click();
 await page.locator('[data-town-objective="ariminum"]').evaluate(node=>node.click());
 assert.match(await page.locator('[data-pending-town-return]').innerText(),/已列入我方寄出的和约.*库存和在途粮食均不退还/);
 const outcome=await page.evaluate(async()=>{
  const {tick,upgradeSave}=await import('/engine.js?v=world-main-merge-1');
  let s=upgradeSave(JSON.parse(localStorage.getItem('spqr-save-3')));
  const gold=s.factions.caesar.treasury,track=[];
  for(let month=0;month<=4;month++){
   if(month){tick(s);s=upgradeSave(JSON.parse(JSON.stringify(s)))}
   const r=s.regions.find(r=>r.id==='italiaN'),t=r.localEntities.find(t=>t.id==='ariminum');
   track.push([r.owner,t.controller,s.world.restitutionConferences[0].status,!!t.foothold]);
  }
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state:s}));
  return {gold,track,war:s.wars.some(w=>w.includes('caesar')&&w.includes('senate'))};
 });
 assert.equal(outcome.gold,coins-4);
 for(const row of outcome.track.slice(0,4))assert.deepEqual(row,['caesar','caesar','pending',true]);
 assert.deepEqual(outcome.track[4],['armenia','senate','concluded',false]);
 assert.equal(outcome.war,false);
 await page.goto(base+'/',{waitUntil:'domcontentloaded'});
 await page.locator('[data-tab="government"]').click();
 assert.match(await mainBox.locator('[data-restitution-record]').innerText(),/阿里米努姆.*仅城镇.*亚美尼亚.*各方批准，已生效/s);
 assert.deepEqual(errors,[]);
 console.log('TOWN_PEACE: two beneficiaries, four treasury, stock and freight warning, four monthly reloads, Senate town and Armenian district in campaign history.');

 // A completed visit supplies the proof. The subsequent war, Syrian
 // occupation and roll stream are controlled, not a historical scenario.
 const startGold=await page.evaluate(async()=>{
  const {newGame,upgradeSave}=await import('/engine.js?v=world-main-merge-1');
  const {advanceMail,replyToLetter}=await import('/epistulae.js?v=world-main-merge-1');
  const {advancePersonalDiplomacy,startPersonTravel}=await import('/personal-diplomacy.js?v=world-main-merge-1');
  const {initializeCursus}=await import('/cursus-honorum.js?v=world-main-merge-1');
  const {transferTerritory}=await import('/territory.js');
  const s=newGame('caesar');s.wars=[];s.month=6;
  initializeCursus(s).contacts.push({actor:'caesar',target:'egypt',id:'cleopatra',status:'open',trust:35,nameSnapshot:['Cleopatra','克娄巴特拉'],relationship:{trust:35}});
  const at=index=>{s.year=Math.floor((index-1)/12);s.month=index-s.year*12};
  advanceMail(s);
  const letter=s.mail.messages.find(m=>m.context?.foreign);
  at(letter.arrival);advanceMail(s);
  if(!replyToLetter(s,letter.id,'representative',{},{representativeId:'lepidus'}).ok)throw Error('no delegate');
  const trip=startPersonTravel(s,'lepidus','egypt',{purpose:'diplomatic'});
  if(!trip.ok)throw Error('no route for delegate');
  const reply=s.mail.messages.find(m=>m.context?.replyTo===letter.id);reply.courierRisk=0;
  for(let i=letter.arrival+1;i<=letter.context.date;i++){
   at(i);advancePersonalDiplomacy(s);
   if(i===reply.arrival||i===letter.context.date)advanceMail(s);
  }
  if(!s.mail.events.some(e=>e.letterId===letter.id&&e.status==='held'))throw Error('missed appointment');
  s.wars.push(['caesar','egypt']);
  transferTerritory(s,'syria','caesar','military');
  s.seed=14;
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state:upgradeSave(s)}));
  return s.factions.caesar.treasury;
 });
 await page.goto(base+'/map-lab/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof document.querySelector('#factions')?.onclick==='function');
 await page.locator('#factions').click();await page.locator('[data-faction="egypt"]').click();
 const treaty=page.locator('#three-court-restitution-egypt');
 const seal=treaty.locator('[data-restitution-endorser]'),dispatch=treaty.locator('[data-restitution-send]');
 await treaty.locator('[data-restitution-region]').selectOption('syria');
 await dispatch.click();assert.match(await dispatch.innerText(),/确认寄出.*4 金/);
 await seal.selectOption('lepidus');
 assert.match(await treaty.locator('[data-restitution-summary]').innerText(),/2 封信 · 共 5 金/);
 await dispatch.click();
 assert.match(await treaty.locator('[data-restitution-feedback]').innerText(),/联署人.*雷必达.*1 金.*叙利亚/s);
 await dispatch.click();
 assert.match(await treaty.locator('[data-restitution-seals]').innerText(),/凯撒.*雷必达/);
 assert.doesNotMatch(await treaty.locator('[data-restitution-seals]').innerText(),/克娄巴特拉/);
 await page.locator('#save-slot').selectOption('3');await page.locator('#save').click();
 const sealed=await page.evaluate(async()=>{
  const {diplomacy,upgradeSave}=await import('/engine.js?v=world-main-merge-1');
  const {advanceRestitutions}=await import('/three-court-settlement.js');
  let s=upgradeSave(JSON.parse(localStorage.getItem('spqr-save-3')));
  const gold=s.factions.caesar.treasury;
  for(let n=0;n<4;n++){
   if(++s.month>12){s.month=1;s.year++}
   advanceRestitutions(s,{settlePeace:(s,a,b)=>diplomacy(s,a,b,'peace',{acceptedTerms:true})});
   s=upgradeSave(JSON.parse(JSON.stringify(s)));
   if(n<3&&s.world.politicalMemories?.some(m=>m.kind==='negotiated_peace'))throw Error('early memory');
  }
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state:s}));
  localStorage.setItem('spqr-save-3',JSON.stringify(s));
  return {gold,owner:s.regions.find(r=>r.id==='syria').owner,
   people:s.world.politicalMemories.filter(m=>m.kind==='negotiated_peace').map(m=>m.person).sort()};
 });
 assert.deepEqual(sealed,{gold:startGold-5,owner:'senate',people:['caesar','cleopatra','lepidus']});
 await page.goto(base+'/',{waitUntil:'domcontentloaded'});
 await page.locator('[data-tab="government"]').click();
 assert.match(await treaty.locator('[data-restitution-seals]').innerText(),/凯撒.*雷必达.*克娄巴特拉/);
 assert.match(await treaty.locator('[data-restitution-record]').innerText(),/各方批准，已生效/);
 await page.evaluate(()=>sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state:JSON.parse(localStorage.getItem('spqr-save-3'))})));
 await page.goto(base+'/map-lab/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof document.querySelector('#factions')?.onclick==='function');
 await page.locator('#social-network').click();
 const archive=page.locator('[data-peace-signatures="restitution:1"]');
 await archive.locator('summary').click();
 assert.match(await archive.innerText(),/凯撒.*联署人.*雷必达.*接受方签署人.*克娄巴特拉/s);
 assert.deepEqual(errors,[]);
 console.log('PEACE_WITNESS: held Egyptian visit, optional Lepidus signature, 4 to 5 treasury, sealed reply, four conference reloads and named treaty in both views.');
 // A solvent occupier can offer just the unsupported town. Only the
 // occupation and the withdrawal are staged, never a proposal or reply.
 await page.evaluate(async()=>{
  const {newGame,upgradeSave}=await import('/engine.js?v=world-main-merge-1');
  const {transferTerritory}=await import('/territory.js');
  const {localEntity,offerLocalSubmission,advanceLocalEntities}=await import('/local-polities.js');
  const {proposeRestitutionsAI,advanceRestitutions,syncRestitutionLetters}=await import('/three-court-settlement.js');
  let s=newGame('senate');
  transferTerritory(s,'italiaN','caesar','military');
  s.armies.find(a=>a.id==='xiii').region='italiaN';
  const town=localEntity(s,'ariminum');town.seed=0;
  if(!offerLocalSubmission(s,town.id,'caesar').ok)throw Error('Submission unavailable');
  advanceLocalEntities(s);advanceLocalEntities(s);
  Object.assign(s.factions.caesar,{stability:85,food:240,tax:'normal',treasury:30});
  Object.assign(town,{resistance:30,administrativeStatus:'occupied'});
  for(const a of s.armies)if(a.owner==='caesar'&&a.region==='italiaN')a.region='cisalpine';
  s.month=3;s.seed=12345678;
  proposeRestitutionsAI(s);
  if(s.world.restitutionConferences?.[0]?.town!=='ariminum'||s.factions.caesar.treasury!==28)throw Error('AI did not fund the local offer');
  for(let i=0;i<2;i++){
   s.month++;advanceRestitutions(s);syncRestitutionLetters(s);
   s=upgradeSave(JSON.parse(JSON.stringify(s)));
  }
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state:s}));
 });
 await page.goto(base+'/',{waitUntil:'domcontentloaded'});
 await page.locator('#mail-open').click();
 await page.locator('[data-mail-select]').filter({hasText:'议和与城镇归还提议'}).first().click();
 assert.match(await page.locator('.mail-letter').innerText(),/阿里米努姆.*仅城镇/);
 await page.locator('[data-mail-reply="accept"]').click();
 await page.locator('#mail-close').click();
 await page.locator('#new').click();await page.locator('[data-slot="save"]').click();
 const armistice=await page.evaluate(async()=>{
  const {diplomacy,upgradeSave}=await import('/engine.js?v=world-main-merge-1');
  const {advanceRestitutions}=await import('/three-court-settlement.js');
  let s=upgradeSave(JSON.parse(localStorage.getItem('spqr-save-1')));
  const track=[];
  for(let n=0;n<=2;n++){
   if(n){
    s.month++;
    advanceRestitutions(s,{settlePeace:(s,a,b)=>diplomacy(s,a,b,'peace',{acceptedTerms:true})});
    s=upgradeSave(JSON.parse(JSON.stringify(s)));
   }
   const r=s.regions.find(r=>r.id==='italiaN');
   track.push([r.owner,r.localEntities.find(t=>t.id==='ariminum').controller,s.world.restitutionConferences[0].status]);
  }
  return track;
 });
 assert.deepEqual(armistice,[['caesar','caesar','pending'],['caesar','caesar','pending'],['caesar','senate','concluded']]);
 assert.deepEqual(errors,[]);
 console.log('TOWN_TRUCE: solvent AI paid two for an exposed town. The Senate answered via mail. Four courier months restored only Ariminum.');
}finally{await browser.close()}
