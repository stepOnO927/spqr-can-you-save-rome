import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,tick,sendInquiry,inquiryCost,upgradeSave,diplomacy,isWar,answerPeaceOffer,previewMarch,forecastEconomy} from '../engine.js?v=world-main-merge-1';
import {peaceOfferRegions,makePeaceTerms,peaceConcessionCredit,canSettlePeaceTerms,peaceTermsText,applyPeaceTransfer} from '../peace-terms.js?v=world-main-merge-1';
import {syncPeaceLetters,receivedMail,advanceMail,replyToLetter} from '../epistulae.js?v=world-main-merge-1';
import {transferTerritory} from '../territory.js';
import {addReport} from '../character-system.js?v=world-main-merge-1';

function setup(seed=1000003){
 const s=newGame('caesar');s.seed=seed;s.difficulty='beginner';
 for(const a of s.armies.filter(a=>a.owner!=='caesar')){a.men=500;a.move=null;a.siege=null}
 s.factions.senate.treasury=0;s.factions.senate.manpower=0;
 return s;
}
function offer(s){assert.ok(sendInquiry(s,'caesar','senate','peace',{offerRegion:'narbo'}).ok);return s.inquiries[0]}
test('a concession can offer only an owned, reported frontier, never a core or last theater',()=>{
 const s=setup(),before=s.factions.caesar.treasury;
 assert.ok(peaceOfferRegions(s,'caesar','senate').some(r=>r.id==='narbo'));
 for(const id of ['cisalpine','roma','egypt','gaul'])assert.equal(sendInquiry(s,'caesar','senate','peace',{offerRegion:id}).reason,'terms');
 assert.equal(s.factions.caesar.treasury,before);
 const t=setup();for(const r of t.regions)if(r.owner==='caesar'&&r.id!=='narbo')r.owner='senate';assert.equal(makePeaceTerms(t,'caesar','senate','narbo'),null);
});
test('sending and loading terms costs only the existing letter fee and does not transfer control',()=>{
 let s=setup(),before=s.factions.caesar.treasury;const letter=offer(s);
 assert.equal(s.factions.caesar.treasury,before-inquiryCost(s,'caesar'));assert.equal(s.regions.find(r=>r.id==='narbo').owner,'caesar');
 assert.equal(letter.peaceTerms.region,'narbo');assert.ok(isWar(s,'caesar','senate'));s=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.deepEqual(s.inquiries[0].peaceTerms,letter.peaceTerms);assert.equal(s.factions.caesar.treasury,before-inquiryCost(s,'caesar'));
 assert.match(peaceTermsText(s.inquiries[0],'zh'),/纳博讷高卢.*有效回信送达前/);
});
test('accepted, refused and lost replies produce different actual territorial outcomes',()=>{
 const outcomes=new Set();
 for(let seed=1;seed<=100;seed++){
  const s=setup(seed*100003),letter=offer(s);tick(s);assert.equal(s.regions.find(r=>r.id==='narbo').owner,'caesar');tick(s);outcomes.add(letter.status);
  if(letter.status==='answered'){assert.equal(letter.peaceSettlement,'concluded');const transferred=s.regions.find(r=>r.id==='narbo');assert.equal(transferred.owner,'senate');assert.equal(transferred.legalSovereign,'senate');assert.equal(transferred.administrativeStatus,'integrated');assert.equal(transferred.titleTreaty.to,'senate');assert.equal(isWar(s,'caesar','senate'),false);assert.equal(letter.peaceTransfer.region,'narbo');assert.equal(letter.peaceTransfer.titleTransferred,true);assert.equal(s.armies.find(a=>a.id==='viii').owner,'caesar');assert.equal(s.armies.find(a=>a.id==='viii').region,'narbo');assert.ok(previewMarch(s,'viii','gaul').ok);const restored=structuredClone(s);restored.regions.find(r=>r.id==='narbo').owner='caesar';assert.ok(forecastEconomy(restored,'caesar').treasury>forecastEconomy(s,'caesar').treasury)}
  else{assert.ok(['refused','no_reply'].includes(letter.status));assert.equal(s.regions.find(r=>r.id==='narbo').owner,'caesar');assert.equal(isWar(s,'caesar','senate'),true);assert.equal(letter.peaceTransfer,undefined)}
  if(outcomes.size===3)break;
 }
 assert.deepEqual([...outcomes].sort(),['answered','no_reply','refused']);
});
test('a bilateral peace transfer leaves a third party legal claim intact',()=>{
 const s=setup(),r=s.regions.find(r=>r.id==='syria');r.owner='egypt';r.legalSovereign='senate';
 const letter={peaceTerms:{region:'syria',from:'egypt',to:'parthia'}};
 assert.equal(applyPeaceTransfer(s,letter),r);
 assert.equal(r.owner,'parthia');assert.equal(r.legalSovereign,'senate');assert.equal(r.administrativeStatus,'disputed');
 assert.equal(letter.peaceTransfer.titleTransferred,false);assert.equal(r.titleTreaty,undefined);
 assert.equal(s.world.territorialClaimNotices.length,1);
 assert.equal(s.world.territorialControlSettlements[0].claimant,'senate');
});
test('a third-party claimant learns by courier, protests, and the controller can restore control',()=>{
 const s=newGame('senate'),r=s.regions.find(r=>r.id==='syria');r.owner='egypt';r.legalSovereign='senate';
 assert.equal(applyPeaceTransfer(s,{peaceTerms:{region:'syria',from:'egypt',to:'parthia'}}),r);
 const claim=s.world.territorialClaimNotices[0];advanceMail(s);
 const notice=s.mail.messages.find(m=>m.id===claim.noticeMailId);assert.equal(notice.delivery,'traveling');
 assert.equal(receivedMail(s).some(m=>m.id===notice.id),false);
 notice.courierRisk=0;
 const arrive=notice.arrival;s.year=Math.floor((arrive-1)/12);s.month=arrive-s.year*12;advanceMail(s);
 assert.equal(claim.status,'notified');assert.equal(receivedMail(s).some(m=>m.id===notice.id),true);
 assert.ok(replyToLetter(s,notice.id,'claim_protest',{}).ok);
 assert.equal(claim.status,'protested');assert.equal(r.legalSovereign,'senate');
 const protest=s.mail.messages.find(m=>m.id===claim.protestMailId);assert.equal(protest.delivery,'traveling');
 s.player='parthia';protest.courierRisk=0;
 const protestArrival=protest.arrival;s.year=Math.floor((protestArrival-1)/12);s.month=protestArrival-s.year*12;advanceMail(s);
 assert.equal(claim.protestReceived.month,s.month);
 assert.ok(replyToLetter(s,protest.id,'claim_restore',{}).ok);
 assert.equal(r.owner,'senate');assert.equal(r.legalSovereign,'senate');assert.equal(r.administrativeStatus,'integrated');
 assert.equal(claim.status,'restored');assert.equal(s.world.territorialControlSettlements.at(-1).kind,'claim_restoration');
 const loaded=upgradeSave(JSON.parse(JSON.stringify(s)));assert.equal(loaded.world.territorialClaimNotices[0].status,'restored');
});
test('AI courts independently contest a third-party claim; a lost notice produces no reaction',()=>{
 const make=()=>{const s=newGame('caesar'),r=s.regions.find(x=>x.id==='syria');r.owner='egypt';r.legalSovereign='senate';applyPeaceTransfer(s,{peaceTerms:{region:'syria',from:'egypt',to:'parthia'}});advanceMail(s);return s};
 const advanceTo=(s,mail)=>{const date=mail.arrival;s.year=Math.floor((date-1)/12);s.month=date-s.year*12;advanceMail(s)};
 const lost=make(),lostClaim=lost.world.territorialClaimNotices[0],lostMail=lost.mail.messages.find(m=>m.id===lostClaim.noticeMailId);lostMail.courierRisk=1;advanceTo(lost,lostMail);
 assert.equal(lostMail.delivery,'lost');assert.equal(lostClaim.status,'pending');assert.equal(lostClaim.protestMailId,null);
 const s=make(),claim=s.world.territorialClaimNotices[0],notice=s.mail.messages.find(m=>m.id===claim.noticeMailId);notice.courierRisk=0;advanceTo(s,notice);
 assert.equal(claim.status,'protested');assert.ok(claim.protestMailId);assert.equal(s.regions.find(r=>r.id==='syria').legalSovereign,'senate');
 const protest=s.mail.messages.find(m=>m.id===claim.protestMailId);protest.courierRisk=0;advanceTo(s,protest);
 assert.equal(claim.status,'rejected');assert.equal(claim.protestReceived.month,s.month);assert.equal(s.regions.find(r=>r.id==='syria').owner,'parthia');
});
test('recipient assessment does not inspect undisclosed foreign ownership or forces',()=>{
 const s=setup(),letter=offer(s),copy=structuredClone(s),other=copy.inquiries[0];
 copy.regions.find(r=>r.id==='narbo').owner='mauretania';for(const a of copy.armies.filter(a=>a.owner==='caesar'))a.men=999999;
 assert.equal(peaceConcessionCredit(copy,other),peaceConcessionCredit(s,letter));assert.equal(canSettlePeaceTerms(copy,other),false);
});
test('changed control, a new war or replacement court invalidates a dated concession',()=>{
 for(const change of [s=>{s.regions.find(r=>r.id==='narbo').owner='mauretania'},s=>{diplomacy(s,'caesar','senate','peace',{acceptedByPlayer:true});diplomacy(s,'caesar','senate','war')},s=>{s.world.dynasticGenerations||={};s.world.dynasticGenerations.senate=1}]){
  const s=setup(),letter=offer(s);change(s);assert.equal(canSettlePeaceTerms(s,letter),false);
 }
});
test('a concession binds the actual occupation and the legal claimant even after same-month recapture',()=>{
 for(const change of ['recapture','title']){
  let s=setup();
  offer(s);
  s=upgradeSave(JSON.parse(JSON.stringify(s)));
  const letter=s.inquiries[0];
  assert.ok(canSettlePeaceTerms(s,letter));
  const before=peaceConcessionCredit(s,letter);
  if(change==='recapture'){
   transferTerritory(s,'narbo','senate');
   transferTerritory(s,'narbo','caesar','restoration');
  }else s.regions.find(r=>r.id==='narbo').legalSovereign='egypt';
  assert.equal(peaceConcessionCredit(s,letter),before);
  assert.equal(canSettlePeaceTerms(s,letter),false);
  delete letter.peaceTerms.controlRevision;
  assert.equal(canSettlePeaceTerms(s,letter),false);
  delete letter.peaceTerms.legalSovereign;
  assert.ok(canSettlePeaceTerms(s,letter));
 }
});
test('a delivered acceptance cannot take land from a third party after circumstances change',()=>{
 let found=false;
 for(let seed=1;seed<=80&&!found;seed++){
  const s=setup(seed*100003),letter=offer(s);letter.remaining=1;letter.sealed={status:'answered',year:s.year,month:s.month,claim:['The peace offer is accepted.','接受议和提议。']};
  s.regions.find(r=>r.id==='narbo').owner='mauretania';tick(s);
  assert.equal(s.regions.find(r=>r.id==='narbo').owner,'mauretania');assert.ok(isWar(s,'caesar','senate'));
  if(letter.status==='answered'){found=true;assert.equal(letter.peaceSettlement,'not_concluded');assert.equal(letter.peaceTransfer,undefined)}
 }
 assert.ok(found);
});
test('a human recipient sees the territory and decides without immediate transfer',()=>{
 const s=setup();s.factions.senate.treasury=30;assert.ok(sendInquiry(s,'senate','caesar','peace',{offerRegion:'hispaniaN'}).ok);const l=s.inquiries[0];l.status='awaiting_decision';l.remaining=6;syncPeaceLetters(s);
 const mail=receivedMail(s).find(m=>m.id===l.mailId);assert.match(mail.body[1],/近西班牙.*有效回信送达前/);
 assert.ok(answerPeaceOffer(s,'senate','accept').ok);assert.equal(s.regions.find(r=>r.id==='hispaniaN').owner,'senate');assert.ok(isWar(s,'caesar','senate'));
 assert.equal(l.phase,'return');assert.equal(l.sealed.status,'answered');
});
test('a threatened AI can itself offer a frontier while the Roman player is passive or automated',()=>{
 for(const autoplayPlayer of [false,true]){
  const s=setup();s.month=11;s.wars.push(['egypt','parthia']);s.regions.find(r=>r.id==='syria').owner='egypt';s.factions.egypt.stability=25;
  addReport(s,'egypt','parthia',{kind:'strength',value:100000,source:'scout',confidence:'confirmed'});tick(s,{autoplayPlayer});
  assert.ok(s.inquiries.some(l=>l.actor==='egypt'&&l.target==='parthia'&&l.peaceTerms?.region==='syria'));
 }
});
