import test from 'node:test';
import assert from 'node:assert/strict';
import {initializeMail,sendLetter,advanceMail,receivedMail,unreadCount,markRead,archiveLetter,replyToLetter,treatyLetter,syncAgreementLetters,warLetters,syncPeaceLetters,chronicleLetters} from '../epistulae.js?v=world-main-merge-1';
import {newGame,diplomacy,tick,upgradeSave,answerPeaceOffer,queueMission,canFormAlliance} from '../engine.js?v=world-main-merge-1';
import {setWartimePolicy} from '../epistulae-personnel.js?v=world-main-merge-1';
import {initializeMailReports,advanceMailReports} from '../mail-reports.js?v=world-main-merge-1';
import {mailboxHtml} from '../mail-ui.js?v=world-main-merge-1';


import {advanceAgreementProposals} from '../agreement-negotiations.js?v=focus-agreement-consent-1';
import {knownAgreement,knownAlliance,rememberTreatyCopy,treatyDocument} from '../treaty-observation.js?v=treaty-observation-1';
// Native messages model in-flight letters retained by old saves.
const legacyTreatyLetter=(s,senderFaction,recipient)=>sendLetter(s,{senderInstitution:senderFaction,senderFaction,recipient,category:'diplomatic',subject:['Treaty','条约'],body:['Dated proposal','有日期的提议'],options:['accept','reject','negotiate'],context:{kind:'treaty',treatyType:'non_aggression'}});
const state = () => {
  const factions = Object.fromEntries(['caesar','senate','egypt','parthia'].map(id => [id,{treasury:100}]));
  const places = {caesar:'cisalpine',senate:'roma',egypt:'egypt',parthia:'parthia'};
  const characters = Object.fromEntries(Object.entries({caesar:'caesar',pompey:'senate',cleopatra:'egypt',orodes:'parthia'}).map(([id,faction]) => [id,{id,faction,alive:true,location:places[faction]}]));
  return {year:-49,month:1,seed:57,player:'caesar',factions,regions:Object.entries(places).map(([owner,id])=>({id,owner})),wars:[['caesar','senate']],relations:{},knowledge:{},alliances:[],log:[],world:{characters,leadership:{caesar:['caesar'],senate:['pompey'],egypt:['cleopatra'],parthia:['orodes']}}};
};
const advance = (s, months, actions={}) => {for(let i=0;i<months;i++){s.month++;if(s.month>12){s.month=1;s.year++}advanceAgreementProposals(s,{checkAlliance:canFormAlliance});syncAgreementLetters(s);advanceMail(s,{checkAlliance:canFormAlliance,...actions})}};

test('delayed treaty reaches inbox, reply changes state and persists with thread', () => {
  const s=state(),sent=legacyTreatyLetter(s,'egypt','caesar');
  assert.equal(sent.ok,true);
  assert.equal(unreadCount(s),0);
  s.month=11; advanceMail(s);
  assert.equal(unreadCount(s),1);
  assert.equal(markRead(s,sent.letter.id),true);
  assert.equal(unreadCount(s),0);
  const result=replyToLetter(s,sent.letter.id,'accept',{});
  assert.equal(result.ok,true);assert.equal(knownAgreement(s,'egypt','caesar','non_aggression'),undefined);
  advance(s,10);
  const packet=s.world.agreementLetters.find(x=>x.legacyMailId===sent.letter.id);
  assert.equal(packet.status,'accepted');assert.ok(knownAgreement(s,'egypt','caesar','non_aggression'));
  assert.equal(Boolean(knownAgreement(s,'caesar','egypt','non_aggression')),packet.signedCopy.status==='received');
  assert.ok(s.mail.messages.some(m=>m.context?.replyTo===sent.letter.id&&m.senderFaction===s.player));
  if(packet.signedCopy.status==='received')assert.equal(s.mail.messages.find(m=>m.id===packet.confirmationMailId).threadId,sent.letter.threadId);
  assert.equal(receivedMail(JSON.parse(JSON.stringify(s))).find(m=>m.id===sent.letter.id).responses[0].choice,'accept');
  assert.equal(archiveLetter(s,sent.letter.id),true);
});

test('war notification follows real war and is only generated once', () => {
  const s=state(),before=s.wars.map(w=>w.slice());
  s.wars.push(['parthia','caesar']);
  warLetters(s,before); warLetters(s,before);
  assert.equal(s.mail.messages.filter(m=>m.context?.kind==='war').length,1);
  assert.equal(receivedMail(s).length,0);
  advance(s,8);
  assert.equal(receivedMail(s).filter(m=>m.priority==='critical').length,1);
});

test('unknown sender is rejected and AI correspondence resolves without player inbox', () => {
  const s=state();
  assert.equal(sendLetter(s,{senderId:'imaginary',senderFaction:'egypt',recipient:'caesar',subject:['x','x'],body:['x','x']}).ok,false);
  s.world.characters.cleopatra.alive=false;
  assert.equal(sendLetter(s,{senderId:'cleopatra',senderFaction:'egypt',recipient:'caesar',subject:['x','x'],body:['x','x']}).ok,false);
  s.world.characters.cleopatra.alive=true;
  const offered=legacyTreatyLetter(s,'egypt','parthia');
  assert.equal(offered.ok,true);
  advance(s,20);
  assert.equal(offered.letter.responses[0].ai,true);
  assert.equal(s.world.agreementLetters.find(x=>x.legacyMailId===offered.letter.id).status,'accepted');
  assert.ok(knownAgreement(s,'egypt','parthia','non_aggression'));
  assert.equal(offered.letter.recipient,'parthia');
});

test('campaign war creates delayed critical mail and mailbox renders in both languages', () => {
  const s=newGame('caesar');
  assert.equal(diplomacy(s,'parthia','caesar','war'),true);
  assert.equal(s.mail.messages.filter(m=>m.context?.kind==='war').length,1);
  assert.equal(unreadCount(s),0);
  for(let i=0;i<8;i++) tick(s);
  assert.ok(receivedMail(s).some(m=>m.context?.kind==='war'));
  assert.match(mailboxHtml(s,{lang:'en'}),/Imperial Mailbox/);
  assert.match(mailboxHtml(s,{lang:'zh'}),/帝国来信/);
  const restored=upgradeSave(JSON.parse(JSON.stringify(s)));
  assert.equal(restored.mail.messages.filter(m=>m.context?.kind==='war').length,1);
});

test('existing fictional courtier sends personal letter and invitation with persistent effects', () => {
  const s=newGame('caesar');
  s.month=4;advanceMail(s);
  const personal=s.mail.messages.find(m=>m.context?.kind==='personal_age');
  assert.ok(personal?.senderId?.startsWith('fictional:'));
  s.month=6;advanceMail(s);
  const trustKey=[personal.senderId,'caesar'].sort().join(':');
  assert.equal(replyToLetter(s,personal.id,'truth',{}).ok,true);
  assert.equal(s.world.personalRelations[trustKey].trust,3);
  s.month=8;advanceMail(s);
  const invite=s.mail.messages.find(m=>m.context?.kind==='banquet');
  assert.ok(invite);
  s.month=10;advanceMail(s);
  assert.equal(replyToLetter(s,invite.id,'accept',{}).ok,true);
  assert.equal(s.mail.events.at(-1).status,'scheduled');
  const event=s.mail.events.at(-1),year=Math.floor((event.date-1)/12);
  s.year=year;s.month=event.date-year*12;advanceMail(s);
  assert.equal(event.status,'awaiting_choice');
  s.month++;if(s.month===13){s.month=1;s.year++}advanceMail(s);
  const scene=s.mail.messages.find(m=>m.context?.kind==='banquet_scene'&&m.delivery==='received');
  assert.ok(scene);
  assert.equal(replyToLetter(s,scene.id,'speak_host',{}).ok,true);
  assert.equal(event.status,'completed');
  assert.equal(s.world.personalRelations[trustKey].trust,5);
});

test('existing peace inquiry appears once in mailbox and uses real reply route', () => {
  const s=newGame('caesar');
  assert.equal(diplomacy(s,'parthia','caesar','war'),true);
  (s.inquiries ||= []).unshift({actor:'parthia',target:'caesar',subject:'peace',status:'awaiting_decision',duration:4,remaining:6});
  syncPeaceLetters(s);syncPeaceLetters(s);
  const letters=receivedMail(s).filter(m=>m.context?.kind==='peace');
  assert.equal(letters.length,1);
  assert.equal(replyToLetter(s,letters[0].id,'accept',{answerPeaceOffer}).ok,true);
  assert.equal(s.inquiries[0].status,'pending');
  assert.equal(s.inquiries[0].phase,'return');
  assert.equal(s.wars.some(w=>w.includes('parthia')&&w.includes('caesar')),true);
});

test('treasury audit spends real funds and reports measured state after two months', () => {
  const s=newGame('caesar');
  s.year=-48;s.month=1;advanceMail(s);
  const report=s.mail.messages.find(m=>m.eventId==='treasury:-48:caesar');
  assert.ok(report);
  s.month=2;advanceMail(s);
  const before=s.factions.caesar.treasury;
  assert.equal(replyToLetter(s,report.id,'audit',{}).ok,true);
  assert.equal(s.factions.caesar.treasury,before-3);
  s.month=4;advanceMail(s);
  const audit=s.mail.messages.find(m=>m.subject?.[0]==='Requested treasury audit');
  assert.ok(audit);
  assert.ok(audit.body[0].includes(String(before-3)));
  assert.equal(audit.threadId,report.threadId);
});

test('war applies separate policies only to foreign personnel actually in the host territory',()=>{
  const s=newGame('caesar');
  assert.equal(queueMission(s,'egypt','caesar','envoy','relations').ok,true);
  assert.equal(queueMission(s,'egypt','caesar','travelers','leaders').ok,true);
  for(let i=0;i<3;i++)tick(s);
  const envoy=s.mail.personnel.find(p=>p.kind==='envoy'),merchant=s.mail.personnel.find(p=>p.kind==='merchant');
  assert.equal(envoy.status,'active_mission');
  assert.equal(merchant.status,'returning');
  assert.equal(setWartimePolicy(s,'caesar','envoys','detain').ok,true);
  assert.equal(setWartimePolicy(s,'caesar','merchants','freeze').ok,true);
  const unrelated=s.world.characters.caesar;
  assert.equal(diplomacy(s,'egypt','caesar','war'),true);
  assert.equal(envoy.status,'temporarily_detained');
  assert.equal(merchant.status,'assets_frozen');
  assert.equal(s.world.characters[envoy.characterId].alive,true);
  assert.equal(unrelated.alive,true);
  const loaded=upgradeSave(JSON.parse(JSON.stringify(s)));
  assert.equal(loaded.mail.personnel.find(p=>p.kind==='envoy').status,'temporarily_detained');
  assert.equal(loaded.mail.personnel.find(p=>p.kind==='merchant').status,'assets_frozen');
});

test('default war policy grants an envoy safe departure without affecting merchants',()=>{
  const s=newGame('caesar');
  assert.equal(queueMission(s,'egypt','caesar','envoy','relations').ok,true);
  for(let i=0;i<3;i++)tick(s);
  const envoy=s.mail.personnel.find(p=>p.kind==='envoy');
  assert.equal(diplomacy(s,'egypt','caesar','war'),true);
  assert.equal(envoy.status,'ordered_depart');
  assert.equal(envoy.safeConduct,true);
  assert.equal(s.world.characters[envoy.characterId].alive,true);
});

test('an explicitly selected extreme envoy policy carries lasting diplomatic costs',()=>{
  const s=newGame('caesar');
  assert.equal(queueMission(s,'egypt','caesar','envoy','relations').ok,true);
  for(let i=0;i<3;i++)tick(s);
  const envoy=s.mail.personnel.find(p=>p.kind==='envoy'),stable=s.factions.caesar.stability;
  assert.equal(setWartimePolicy(s,'caesar','envoys','execute').ok,true);
  assert.equal(diplomacy(s,'egypt','caesar','war'),true);
  assert.equal(envoy.status,'deceased');
  assert.equal(s.world.characters[envoy.characterId].alive,false);
  assert.equal(s.world.characters.caesar.alive,true);
  assert.ok(s.diplomaticCredibility.caesar<=65);
  assert.ok(s.factions.caesar.stability<stable);
  assert.ok(s.mail.accessRestrictions.caesar>s.year*12+s.month);
});

test('war suspends a real trade accord and peace releases detained visitors',()=>{
  const s=newGame('caesar');
  assert.equal(queueMission(s,'egypt','caesar','envoy','relations').ok,true);
  for(let i=0;i<3;i++)tick(s);
  const envoy=s.mail.personnel.find(p=>p.kind==='envoy');
  s.agreements.push({id:'agreement:test-trade',type:'trade',parties:['egypt','caesar'],status:'active'});
  setWartimePolicy(s,'caesar','envoys','detain');
  assert.equal(diplomacy(s,'egypt','caesar','war'),true);
  assert.equal(s.agreements.at(-1).status,'ended_by_war');
  assert.equal(s.mail.tradeSuspensions.at(-1).agreementId,'agreement:test-trade');
  assert.equal(envoy.status,'temporarily_detained');
  assert.equal(diplomacy(s,'egypt','caesar','peace',{acceptedByPlayer:true}),true);
  assert.equal(envoy.status,'returning');
  for(let i=0;i<2;i++)tick(s);
  assert.equal(envoy.status,'at_home');
});

test('chronicle dispatch creates one state-backed bilingual military letter',()=>{
  const s=newGame('caesar'),region=s.regions.find(r=>r.owner==='caesar');
  const entry={id:901,year:s.year,month:s.month,kind:'siege',priority:'major',faction:s.player,
    region:region.id,place:region.name,armyId:'test',armyName:['Field army','野战军'],remaining:2};
  chronicleLetters(s,[entry]);chronicleLetters(s,[entry]);
  const letters=s.mail.messages.filter(m=>m.eventId==='chronicle:901');
  assert.equal(letters.length,1);
  assert.equal(letters[0].category,'military');
  assert.match(letters[0].body[0],/besieging/);
  assert.match(letters[0].body[1],/围攻/);
  assert.ok(letters[0].options.includes('war_council'));
});

test('government and military dispatches follow measured changes without invented events',()=>{
  const s=newGame('caesar'),r=s.regions.find(x=>x.owner===s.player);
  initializeMailReports(s);s.month=2;
  s.factions.caesar.tax='high';s.factions.caesar.food=-3;
  r.loyalty=25;r.fort++;r.buildings.push('granaries');
  advanceMailReports(s);advanceMailReports(s);
  const ids=s.mail.messages.map(m=>m.eventId).filter(Boolean);
  assert.equal(new Set(ids).size,ids.length);
  assert.ok(s.mail.messages.some(m=>m.subject[0]==='Tax policy changed'));
  assert.ok(s.mail.messages.some(m=>m.subject[0]==='Food shortage'&&m.body[0].includes('-3')));
  assert.ok(s.mail.messages.some(m=>m.subject[0]==='Provincial unrest'&&m.context.region===r.id));
  assert.ok(s.mail.messages.some(m=>m.subject[0]==='Construction completed'&&m.body[0].includes('Granary')));
  assert.ok(s.mail.messages.some(m=>m.subject[0]==='Frontier fortification improved'&&m.category==='military'));
});

test('alliance and aid requests resolve only after the reply courier returns',()=>{
  const s=state();s.wars=[];
  const alliance=sendLetter(s,{senderId:'cleopatra',senderFaction:'egypt',recipient:'caesar',category:'diplomatic',
    subject:['Alliance','结盟'],body:['Join our court.','请与本朝结盟。'],options:['accept','reject'],context:{kind:'full_alliance'}}).letter;
  advance(s,10);
  assert.equal(replyToLetter(s,alliance.id,'accept',{}).ok,true);
  advance(s,10);
  assert.ok(knownAlliance(s,'egypt','caesar'));
  assert.ok(s.alliances.some(a=>a.includes('egypt')&&a.includes('caesar')));
  assert.equal(alliance.responses[0].outcome,'accept');
  const aid=sendLetter(s,{senderId:'cleopatra',senderFaction:'egypt',recipient:'caesar',category:'diplomatic',
    subject:['Aid','援助'],body:['Support requested.','请求援助。'],options:['send_aid','decline'],context:{kind:'aid_request'}}).letter;
  advance(s,10);
  const caesarBefore=s.factions.caesar.treasury,egyptBefore=s.factions.egypt.treasury;
  assert.equal(replyToLetter(s,aid.id,'send_aid',{}).ok,true);
  assert.equal(s.factions.caesar.treasury,caesarBefore-5);
  assert.equal(s.factions.egypt.treasury,egyptBefore);
  const arrival=aid.responses[0].arrival;s.year=Math.floor((arrival-1)/12);s.month=arrival-s.year*12;advanceMail(s,{checkAlliance:canFormAlliance});
  assert.equal(s.factions.egypt.treasury,egyptBefore+5);
});

test('five-year campaign keeps message identities, categories and delivery state bounded',()=>{
  const s=newGame('egypt');
  for(let i=0;i<60;i++)tick(s);
  const ids=s.mail.messages.map(m=>m.id);
  assert.equal(new Set(ids).size,ids.length);
  assert.ok(ids.length>20&&ids.length<500);
  assert.ok(s.mail.messages.every(m=>m.senderId?s.world.characters[m.senderId]:m.senderInstitution));
  assert.ok(s.mail.messages.every(m=>['traveling','received','lost'].includes(m.delivery)));
  assert.ok(s.mail.messages.some(m=>m.category==='government'));
  assert.ok(s.mail.messages.some(m=>m.category==='personal'));
  const loaded=upgradeSave(JSON.parse(JSON.stringify(s)));
  assert.equal(loaded.mail.messages.length,s.mail.messages.length);
  assert.deepEqual(loaded.mail.reportSnapshot,s.mail.reportSnapshot);
  assert.match(mailboxHtml(loaded,{lang:'zh'}),/帝国来信/);
});

test('an older active envoy keeps one person identity when mailbox personnel are migrated',()=>{
  const s=newGame('caesar');
  assert.equal(queueMission(s,'egypt','caesar','envoy','relations').ok,true);
  const op=s.operations[0],agentId=op.agentId;
  delete op.id;delete op.personnelId;delete s.nextOperationId;delete s.mail;
  const restored=upgradeSave(JSON.parse(JSON.stringify(s)));
  const mission=restored.operations[0],personnel=restored.mail.personnel;
  assert.ok(mission.id);assert.equal(mission.personnelId,agentId);
  assert.equal(personnel.length,1);assert.equal(personnel[0].characterId,agentId);
  const again=upgradeSave(JSON.parse(JSON.stringify(restored)));
  assert.equal(again.operations[0].id,mission.id);assert.equal(again.mail.personnel.length,1);
});

test('an old native proposal checks only the receiving court on arrival',()=>{
 const s=state(),sent=legacyTreatyLetter(s,'egypt','parthia');
 assert.equal(sent.ok,true);sent.letter.courierRisk=0;sent.letter.arrival=s.year*12+s.month+1;
 delete s.factions.parthia;advance(s,1);
 assert.equal(sent.letter.delivery,'expired');assert.equal(sent.letter.responses.length,0);
});

test('new mailbox treaty offers use the canonical paid proposal queue',()=>{
 const s=state(),before=s.factions.egypt.treasury,result=treatyLetter(s,'egypt','caesar');
 assert.equal(result.ok,true);assert.equal(result.letter,undefined);
 const packet=s.world.agreementLetters.find(x=>x.id===result.id);
 assert.equal(packet.phase,'outbound');assert.equal(s.factions.egypt.treasury,before-2);
 assert.equal(knownAgreement(s,'caesar','egypt','non_aggression'),undefined);
});

test('an allied support request expires if its receiving court disappears in transit',()=>{
 const s=state(),sent=sendLetter(s,{senderInstitution:'caesar',senderFaction:'caesar',recipient:'egypt',
  category:'diplomatic',subject:['Support','援助'],body:['Please send aid.','请提供援助。'],
  context:{kind:'allied_support',enemy:'senate'}});
 assert.equal(sent.ok,true);sent.letter.courierRisk=0;sent.letter.arrival=s.year*12+s.month+1;
 delete s.factions.egypt;advance(s,1);
 assert.equal(sent.letter.delivery,'expired');
 assert.equal(s.mail.messages.filter(m=>m.context?.kind==='support_result').length,0);
});

function openingAlly(s){const pact=['caesar','egypt',{type:'full',reference:'alliance:test-ally'}];s.alliances.push(pact);rememberTreatyCopy(s,treatyDocument(pact,'alliance'));s.relations['caesar:egypt']=40;s.factions.egypt.treasury=100}
test('a delivered support request is judged from the ally own records, not an unreported remote peace',()=>{
 const base=newGame('caesar');base.month=2;openingAlly(base);
 const m=sendLetter(base,{senderInstitution:'caesar',senderFaction:'caesar',recipient:'egypt',category:'diplomatic',subject:['Support','援助'],body:['Our war needs support','请求援助'],context:{kind:'allied_support',enemy:'senate'}}).letter;
 m.courierRisk=0;m.arrival=base.year*12+base.month+1;
 const altered=structuredClone(base);altered.wars=[];altered.factions.caesar.treasury=0;
 for(const state of [base,altered])advance(state,1);
 for(const state of [base,altered]){assert.equal(state.factions.egypt.treasury,95);const answer=state.mail.messages.find(x=>x.context?.kind==='support_result'&&x.threadId===m.threadId);assert.equal(answer.context.transfer,5);assert.equal(answer.delivery,'traveling')}
});
test('a player can post to a recorded ally without learning its hidden collapse at dispatch',()=>{
 const base=newGame('caesar');openingAlly(base);
 const war=sendLetter(base,{senderInstitution:'senate',senderFaction:'senate',recipient:'caesar',category:'diplomatic',subject:['War','战争'],body:['War declaration','宣战'],options:['seek_allies'],context:{kind:'war'}}).letter;war.delivery='received';
 const altered=structuredClone(base);delete altered.factions.egypt;altered.alliances=[];for(const r of altered.regions)if(r.owner==='egypt')r.owner='parthia';
 for(const state of [base,altered]){assert.ok(replyToLetter(state,war.id,'seek_allies',{}).ok);const request=state.mail.messages.find(x=>x.context?.kind==='allied_support');assert.equal(request.recipient,'egypt');assert.equal(request.delivery,'traveling')}
});
