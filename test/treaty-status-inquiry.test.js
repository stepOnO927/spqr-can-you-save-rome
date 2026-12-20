import {sendAgreementProposal} from '../agreement-negotiations.js?v=focus-agreement-consent-1';
import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,tick,upgradeSave,sendInquiry,inquiryCost,answerOfficialInquiry} from '../engine.js?v=faces-name-disagreement-1';
import {proposeAgreement,terminateAgreement} from '../agreements.js?v=focus-agreement-consent-1';
import {knownAgreement,knownRelation,knownTreatyDocuments,rememberTreatyCopy,composeTreatyStatusReply,receiveTreatyStatusReply,receiveTreatyNotice} from '../treaty-observation.js?v=treaty-observation-1';
import {advanceMail} from '../epistulae.js?v=faces-name-disagreement-1';
function setup(seed=1000003,ended=true){const s=newGame('caesar');s.difficulty='beginner';s.seed=seed;s.relations['caesar:egypt']=60;s.factions.caesar.treasury=300;const t=proposeAgreement(s,'egypt','caesar','non_aggression').agreement;if(ended)assert.ok(terminateAgreement(s,t.id,'egypt').ok);return {s,id:t.id}}

test('status inquiries validate only a locally held reference and cost an ordinary paid letter',()=>{
 const {s,id}=setup();let cash=s.factions.caesar.treasury;
 assert.equal(sendInquiry(s,'caesar','egypt','treaty_status',{treatyReference:'not-our-paper'}).ok,false);assert.equal(s.factions.caesar.treasury,cash);
 const cost=inquiryCost(s,'caesar'),result=sendInquiry(s,'caesar','egypt','treaty_status',{treatyReference:id});assert.ok(result.ok);assert.equal(s.factions.caesar.treasury,cash-cost);assert.ok(knownAgreement(s,'caesar','egypt','non_aggression'));
 assert.equal(sendInquiry(s,'caesar','egypt','treaty_status',{treatyReference:id}).reason,'pending');
});

test('a held claimant-government paper remains addressable without consulting that court’s hidden survival',()=>{
 const {s,id}=setup(1000003,false),paper=structuredClone(s.world.diplomaticKnowledge.caesar[id]);
 paper.parties=['caesar','egypt_claimant'];s.world.diplomaticKnowledge.caesar[id]=paper;
 assert.equal(s.factions.egypt_claimant,undefined);assert.ok(sendInquiry(s,'caesar','egypt_claimant','treaty_status',{treatyReference:id}).ok);
 assert.equal(s.inquiries[0].status,'pending');assert.equal(s.inquiries[0].claim,undefined);
});

test('a court reports its own dated paper rather than looking up the current world contract',()=>{
 const {s,id}=setup();const expected=composeTreatyStatusReply(s,'egypt','caesar',id),hidden=structuredClone(s);
 hidden.agreements=[];hidden.alliances=[];hidden.factions.caesar.treasury=0;
 assert.deepEqual(composeTreatyStatusReply(hidden,'egypt','caesar',id),expected);
 assert.equal(expected.report.value,'ended');assert.ok(expected.report.noticeContext);assert.equal(composeTreatyStatusReply(s,'egypt','armenia',id).report.value,'unknown');
});

test('the real inquiry courier can deliver, refuse or lose a status answer; only receipt updates the copy',()=>{
 const outcomes=new Set();
 for(let n=1;n<=80&&outcomes.size<3;n++){
  let {s,id}=setup(n*1000003);assert.ok(sendInquiry(s,'caesar','egypt','treaty_status',{treatyReference:id}).ok);
  const request=s.inquiries[0],duration=request.duration;
  for(let i=0;i<duration-1;i++){tick(s);assert.ok(knownAgreement(s,'caesar','egypt','non_aggression'));}
  s=upgradeSave(structuredClone(s));tick(s);const result=s.inquiries.find(x=>x.subject==='treaty_status');outcomes.add(result.status);
  if(result.status==='answered'){assert.equal(result.treatyReport.value,'ended');assert.equal(knownAgreement(s,'caesar','egypt','non_aggression'),undefined);assert.equal(knownRelation(s,'caesar','egypt'),40);assert.ok(s.mail.messages.some(m=>m.context?.kind==='inquiry_result'&&m.context.subject==='treaty_status'&&m.delivery==='received'));}
  else assert.ok(knownAgreement(s,'caesar','egypt','non_aggression'),'refusal or loss is not evidence of termination');
 }
 for(const status of ['answered','refused','no_reply'])assert.ok(outcomes.has(status),status);
});

test('an independently received status answer and the original notice cannot double-count the same political memory',()=>{
 const {s,id}=setup();const report=composeTreatyStatusReply(s,'egypt','caesar',id).report;
 assert.ok(receiveTreatyStatusReply(s,'caesar','egypt',report));assert.equal(s.world.politicalMemories.filter(m=>m.observer==='caesar'&&m.kind==='broken_treaty').length,1);
 for(let i=0;i<16;i++){if(++s.month>12){s.month=1;s.year++}advanceMail(s,{receiveTreatyNotice})}
 assert.equal(s.world.politicalMemories.filter(m=>m.observer==='caesar'&&m.kind==='broken_treaty').length,1);
});

test('a stale positive answer cannot revive the receiver’s own subsequent renunciation',()=>{
 const {s,id}=setup(1000003,false),reply=composeTreatyStatusReply(s,'egypt','caesar',id).report;
 assert.ok(terminateAgreement(s,id,'caesar').ok);assert.equal(receiveTreatyStatusReply(s,'caesar','egypt',reply),false);assert.equal(knownAgreement(s,'caesar','egypt','non_aggression'),undefined);
});

test('a human recipient decides whether to share its own record and the posted answer remains sealed in transit',()=>{
 let answered=false;
 for(let n=1;n<60&&!answered;n++){
  const {s,id}=setup(n*1000003,false);assert.ok(sendInquiry(s,'egypt','caesar','treaty_status',{treatyReference:id}).ok);tick(s);
  const request=s.inquiries.find(x=>x.actor==='egypt'&&x.subject==='treaty_status');if(request.status!=='awaiting_decision')continue;
  assert.equal(request.claim,undefined);assert.ok(answerOfficialInquiry(s,'egypt','treaty_status','answer_limited').ok);
  assert.equal(request.sealed.report.document.status,'active');assert.equal(request.claim,undefined);
  assert.ok(terminateAgreement(s,id,'caesar').ok);tick(s);if(request.status!=='answered')continue;answered=true;
  assert.equal(request.treatyReport.document.status,'active','a later local withdrawal cannot rewrite a posted answer');
 }
 assert.ok(answered);
});

test('a future-dated participant copy is not available for either an inquiry or a response',()=>{
 const {s,id}=setup(1000003,false);s.world.diplomaticKnowledge.egypt[id].receivedYear=s.year+1;
 assert.equal(composeTreatyStatusReply(s,'egypt','caesar',id).report.value,'unknown');
 const cash=s.factions.egypt.treasury;assert.equal(sendInquiry(s,'egypt','caesar','treaty_status',{treatyReference:id}).ok,false);assert.equal(s.factions.egypt.treasury,cash);
});

test('a frontier refusal preserves the paper commitment; only a later dated confirmation restores a planned passage',()=>{
 const s=newGame('caesar');s.wars=[];s.relations['caesar:egypt']=60;
 const t=proposeAgreement(s,'egypt','caesar','military_access').agreement,oldReply=composeTreatyStatusReply(s,'egypt','caesar',t.id).report;
 s.month=2;const paper=knownAgreement(s,'caesar','egypt','military_access');rememberTreatyCopy(s,{...paper,passageRefusal:{year:s.year,month:s.month,region:'egypt',controller:'egypt'}},['caesar'],{source:'frontier_encounter'});
 assert.equal(knownAgreement(s,'caesar','egypt','military_access'),undefined);assert.ok(knownTreatyDocuments(s,'caesar','agreement').some(d=>d.id===t.id));assert.equal(sendAgreementProposal(s,'caesar','egypt','military_access').reason,'existing','a physical refusal does not remove the held formal commitment');
 assert.ok(receiveTreatyStatusReply(s,'caesar','egypt',oldReply));assert.equal(knownAgreement(s,'caesar','egypt','military_access'),undefined,'old paper cannot erase a later physical refusal');
 s.month=3;const fresh=composeTreatyStatusReply(s,'egypt','caesar',t.id).report;
 assert.ok(receiveTreatyStatusReply(s,'caesar','egypt',fresh));assert.ok(knownAgreement(s,'caesar','egypt','military_access'));
});
