import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];
const base=`http://127.0.0.1:${process.env.SPQR_SMOKE_PORT||5173}`;
page.on('pageerror',error=>errors.push(error.message));
try{
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','zh'));
 await page.goto(`${base}/`,{waitUntil:'domcontentloaded'});
 await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1'),s=newGame('egypt');
  for(const id of ['galatia','bosporus']){
   s.relations[['egypt',id].sort().join(':')]=80;
   s.world.diplomaticKnowledge.egypt||={};
   s.world.diplomaticKnowledge.egypt[`contact:${id}`]={id:`contact:${id}`,kind:'agreement',status:'active',parties:['egypt',id],year:s.year,month:s.month};
  }
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state:s}));
 });
 await page.reload();await page.locator('[data-tab="government"]').click();
 await page.locator('#cultural-first').selectOption('galatia');await page.locator('#cultural-second').selectOption('bosporus');
 assert.equal(await page.locator('#cultural-tradition').inputValue(),'greek');
 await page.locator('#cultural-name').fill('Aegean Civic League');await page.locator('#cultural-propose').click();
 assert.match(await page.locator('#cultural-propose').locator('..').innerText(),/Aegean Civic League.*等待回信/);
 await page.locator('#new').click();await page.locator('[data-slot="save"]').click();
 const pending=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(pending.world.culturalLeagueOffers[0].status,'pending');assert.equal(pending.world.culturalLeagues.length,0);
 await page.evaluate(async()=>{
  const {advanceCulturalLeagueOffers,advanceCulturalLeagues}=await import('/cultural-leagues.js');
  const s=JSON.parse(localStorage.getItem('spqr-save-1'));
  for(let i=0;i<4;i++){if(++s.month>12){s.month=1;s.year++}advanceCulturalLeagueOffers(s,()=>.5)}
  if(s.world.culturalLeagues.length!==1)throw Error('Cultural charter did not form');
  s.world.diplomaticKnowledge.egypt['contact:senate']={id:'contact:senate',kind:'agreement',status:'active',parties:['egypt','senate'],year:s.year,month:s.month};
  for(const member of s.world.culturalLeagues[0].parties)s.relations[[member,'senate'].sort().join(':')]=80;
  s.month=6;advanceCulturalLeagues(s);
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state:s}));
 });
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof document.querySelector('#map-mode')?.onchange==='function');
 await page.locator('#map-mode').selectOption('organization');
 assert.match(await page.locator('#map-mode-details').innerText(),/Aegean Civic League/);
 assert.match(await page.locator('#map-mode-details').innerText(),/文化共同体/);
 assert.match(await page.locator('#map-mode-details').innerText(),/公库/);
 await page.locator('#map-mode-details summary').filter({hasText:'同盟章程与成员账目'}).click();
 const charterPanel=await page.locator('#map-mode-details').innerText();
 for(const fact of ['创始政权','共同目标','入盟条件','交流义务','成员缴费与欠费','近期分歧'])assert.match(charterPanel,new RegExp(fact));
 await page.locator('#save').click();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(saved.world.culturalLeagues[0].exchanges.length,1);
 assert.equal(saved.world.culturalLeagues[0].parties.length,3);
 await page.locator('#map-mode-details select[id^="cultural-dues-"]').selectOption('2');
 await page.locator('#map-mode-details [data-cultural-motion][data-motion-kind="dues"]').click();
 await page.locator('#save').click();
 const duesVote=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(duesVote.world.culturalLeagues[0].charter.dues,1);
 assert.equal(duesVote.world.culturalLeagueMotions.at(-1).dues,2);
 await page.evaluate(async()=>{
  const politics=await import('/cultural-league-politics.js'),core=await import('/cultural-leagues.js'),s=JSON.parse(localStorage.getItem('spqr-save-1'));
  for(let i=0;i<4;i++){if(++s.month>12){s.month=1;s.year++}politics.advanceCulturalLeagueMotions(s)}
  if(s.world.culturalLeagueMotions.at(-1).status!=='passed'||s.world.culturalLeagues[0].charter.dues!==2)throw Error('Dues amendment did not pass');
  s.month=12;const before=s.factions.egypt.treasury;core.advanceCulturalLeagues(s);
  if(s.factions.egypt.treasury!==before-2)throw Error('New dues were not collected');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state:s}));
 });
 await page.reload();await page.waitForFunction(()=>typeof document.querySelector('#map-mode')?.onchange==='function');
 await page.locator('#map-mode').selectOption('organization');
 assert.match(await page.locator('#map-mode-details').innerText(),/当前每季每国会费 · 2/);
 await page.locator('#save').click();
 await page.locator('#map-mode-details [data-cultural-motion][data-motion-kind="admission"]').click();
 assert.match(await page.locator('#map-mode-details').innerText(),/待表决/);
 await page.locator('#save').click();
 const ballot=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(ballot.world.culturalLeagueMotions.at(-1).status,'voting');
 await page.evaluate(async()=>{
  const politics=await import('/cultural-league-politics.js'),s=JSON.parse(localStorage.getItem('spqr-save-1'));
  for(let i=0;i<4;i++){if(++s.month>12){s.month=1;s.year++}politics.advanceCulturalLeagueMotions(s)}
  if(s.world.culturalLeagueMotions.at(-1).status!=='passed'||s.world.culturalLeagueAdmissions.length!==1)throw Error('Admission vote did not pass');
  for(let i=0;i<4;i++){if(++s.month>12){s.month=1;s.year++}politics.advanceCulturalLeagueAdmissions(s,()=>.5)}
  if(!s.world.culturalLeagues[0].parties.includes('senate'))throw Error('Member did not join after courier reply');
  for(const member of ['galatia','bosporus'])s.relations[['senate',member].sort().join(':')]=-80;
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state:s}));
 });
 await page.reload();await page.waitForFunction(()=>typeof document.querySelector('#map-mode')?.onchange==='function');
 await page.locator('#map-mode').selectOption('organization');
 assert.match(await page.locator('#map-mode-details').innerText(),/Aegean Civic League/);
 assert.match(await page.locator('#map-mode-details').innerText(),/元老院/);
 await page.locator('#map-mode-details select[id^="cultural-expel-"]').selectOption('senate');
 await page.locator('#map-mode-details [data-cultural-motion][data-motion-kind="expulsion"]').click();
 await page.locator('#save').click();
 const expulsion=await page.evaluate(async()=>{
  const politics=await import('/cultural-league-politics.js'),s=JSON.parse(localStorage.getItem('spqr-save-1'));
  for(let i=0;i<4;i++){if(++s.month>12){s.month=1;s.year++}politics.advanceCulturalLeagueMotions(s)}
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state:s}));
  return {motion:s.world.culturalLeagueMotions.at(-1).status,parties:s.world.culturalLeagues[0].parties};
 });
 assert.equal(expulsion.motion,'passed');assert.equal(expulsion.parties.includes('senate'),false);
 await page.reload();await page.waitForFunction(()=>typeof document.querySelector('#map-mode')?.onchange==='function');
 await page.locator('#map-mode').selectOption('organization');
 await page.locator('#map-mode-details button').filter({hasText:'退出文化同盟'}).click();
 assert.doesNotMatch(await page.locator('#map-mode-details').innerText(),/Aegean Civic League/);
 await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1'),core=await import('/cultural-leagues.js'),politics=await import('/cultural-league-politics.js'),mail=await import('/cultural-league-mail.js'),s=newGame('senate');
  s.world.diplomaticKnowledge.egypt={};
  for(const id of ['galatia','bosporus','senate']){
   s.world.diplomaticKnowledge.egypt[`contact:${id}`]={id:`contact:${id}`,kind:'agreement',status:'active',parties:['egypt',id],year:s.year,month:s.month};
   s.relations[['egypt',id].sort().join(':')]=80;
  }
  for(const id of ['galatia','bosporus'])s.relations[['senate',id].sort().join(':')]=80;
  if(!core.proposeCulturalLeague(s,'egypt',['galatia','bosporus'],'greek').ok)throw Error('Cannot prepare human invitation');
  for(let i=0;i<4;i++){if(++s.month>12){s.month=1;s.year++}core.advanceCulturalLeagueOffers(s,()=>.5)}
  const c=s.world.culturalLeagues[0];if(!politics.proposeCulturalLeagueMotion(s,c.id,'egypt','admission','senate').ok)throw Error('Cannot prepare membership ballot');
  for(let i=0;i<4;i++){if(++s.month>12){s.month=1;s.year++}politics.advanceCulturalLeagueMotions(s)}
  for(let i=0;i<2;i++){if(++s.month>12){s.month=1;s.year++}politics.advanceCulturalLeagueAdmissions(s,()=>.5)}
  if(s.world.culturalLeagueAdmissions[0].phase!=='awaiting_player')throw Error('Human invitation was not delivered');
  mail.syncCulturalLeagueLetters(s);
  if(!s.world.culturalLeagueAdmissions[0].mailId)throw Error('Cultural invitation letter missing');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state:s}));
 });
 await page.goto(`${base}/`,{waitUntil:'domcontentloaded'});await page.locator('[data-tab="government"]').click();
 assert.match(await page.locator('.rule-block').filter({hasText:'文化共同体增员邀请'}).innerText(),/元老院|文化共同体/);
 await page.locator('[data-cultural-admission-answer][data-decision="accept"]').click();
 await page.locator('#mail-open').click();
 assert.match(await page.locator('.mail-letter').innerText(),/文化共同体增员邀请/);
 assert.match(await page.locator('.mail-letter').innerText(),/已回复/);
 assert.equal(await page.locator('[data-mail-reply="accept_cultural_admission"]').count(),0);
 await page.locator('#mail-close').click();
 await page.locator('#new').click();await page.locator('[data-slot="save"]').click();
 const human=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(human.world.culturalLeagueAdmissions[0].playerDecision,'accepted');
 assert.equal(human.mail.messages.find(m=>m.id===human.world.culturalLeagueAdmissions[0].mailId).responses[0].choice,'accept_cultural_admission');
 assert.equal(human.world.culturalLeagues[0].parties.includes('senate'),false);
 await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1'),core=await import('/cultural-leagues.js'),mail=await import('/cultural-league-mail.js'),s=newGame('egypt');
  s.world.diplomaticKnowledge.galatia||={};
  for(const id of ['egypt','bosporus']){
   s.world.diplomaticKnowledge.galatia[`contact:${id}`]={id:`contact:${id}`,kind:'agreement',status:'active',parties:['galatia',id],year:s.year,month:s.month};
   s.relations[['galatia',id].sort().join(':')]=80;
  }
  const sent=core.proposeCulturalLeague(s,'galatia',['egypt','bosporus'],'greek');
  if(!sent.ok)throw Error(`Cannot prepare charter letter: ${sent.reason}`);
  for(let i=0;i<2;i++){if(++s.month>12){s.month=1;s.year++}core.advanceCulturalLeagueOffers(s,()=>.5)}
  if(sent.offer.phase!=='awaiting_player')throw Error('Charter invitation not delivered');
  mail.syncCulturalLeagueLetters(s);
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state:s}));
 });
 await page.goto(`${base}/`,{waitUntil:'domcontentloaded'});
 await page.locator('#mail-open').click();
 await page.locator('[data-mail-select]').filter({hasText:'文化共同体章程邀请'}).click();
 const accept=page.locator('[data-mail-reply="accept_cultural_league"]');
 await accept.click();assert.match(await accept.innerText(),/确认接受/);await accept.click();
 await page.locator('#mail-close').click();await page.locator('#new').click();await page.locator('[data-slot="save"]').click();
 const charter=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(charter.world.culturalLeagueOffers[0].playerDecision,'accepted');
 assert.equal(charter.world.culturalLeagues.length,0);
 assert.equal(charter.mail.messages.find(m=>m.id===charter.world.culturalLeagueOffers[0].mailId).responses[0].choice,'accept_cultural_league');
 await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1'),core=await import('/cultural-leagues.js');
  const s=newGame('egypt');
  s.world.diplomaticKnowledge.galatia||={};
  for(const id of ['egypt','bosporus']){
   s.world.diplomaticKnowledge.galatia[`contact:${id}`]={id:`contact:${id}`,kind:'agreement',status:'active',parties:['galatia',id],year:s.year,month:s.month};
   s.relations[['galatia',id].sort().join(':')]=80;
  }
  for(const id of ['egypt','bosporus','galatia'])s.relations[[id,'senate'].sort().join(':')]=80;
  if(!core.proposeCulturalLeague(s,'galatia',['egypt','bosporus'],'greek',{autoplayPlayer:true}).ok)throw Error('Cannot prepare cultural succession league');
  for(let i=0;i<4;i++){s.month++;core.advanceCulturalLeagueOffers(s,()=>.5,{autoplayPlayer:true})}
  const c=s.world.culturalLeagues[0];
  if(!core.admitCulturalLeagueMember(s,c.id,'senate').ok||!core.leaveCulturalLeague(s,c.id,'galatia').ok||c.leader!=='egypt'||!c.actingLeader)throw Error('Cultural founder withdrawal did not appoint a member as acting coordinator');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state:s}));
 });
 await page.goto(`${base}/`,{waitUntil:'domcontentloaded'});await page.locator('[data-tab="government"]').click();
 const successionCouncil=page.locator('.rule-block').filter({hasText:'临时召集者'}).last();
 assert.match(await successionCouncil.innerText(),/临时召集者.*埃及.*等待成员过半表决确认/s);
 const mandate=successionCouncil.locator('[data-cultural-motion][data-motion-kind="leadership"]');
 assert.equal(await mandate.isDisabled(),false);assert.match(await mandate.innerText(),/请求正式任命/);
 await mandate.click();await page.locator('#new').click();await page.locator('[data-slot="save"]').click();
 const successionSave=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(successionSave.world.culturalLeagues[0].actingLeader,true);
 assert.equal(successionSave.world.culturalLeagueMotions.at(-1).sponsor,'egypt');
 assert.equal(errors.length,0,errors.join('\n'));
 console.log('Cultural league: charter, dues, admission, expulsion, map, mailbox and a founder-withdrawal acting coordinator with a player mandate ballot passed in the browser');
}finally{await browser.close()}
