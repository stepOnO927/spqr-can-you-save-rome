import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame} from '../engine.js?v=faces-name-disagreement-1';
import {proposeAgreement,terminateAgreement} from '../agreements.js?v=focus-agreement-consent-1';
import {knownAgreement} from '../treaty-observation.js?v=treaty-observation-1';
import {queueMission,advanceOperations,intelligencePartners} from '../character-system.js?v=faces-name-disagreement-1';
import {quoteTrade,placeTradeOrder} from '../trade-markets.js?v=faces-import-legs-1';

test('exchange preparation follows the requesting court copy; the responder independently decides on arrival',()=>{
 const s=newGame('caesar');s.relations['caesar:parthia']=60;
 const t=proposeAgreement(s,'parthia','caesar','intelligence').agreement,partners=intelligencePartners(s,'caesar','egypt');
 assert.ok(terminateAgreement(s,t.id,'parthia').ok);assert.deepEqual(intelligencePartners(s,'caesar','egypt'),partners);
 assert.ok(knownAgreement(s,'caesar','parthia','intelligence'));assert.equal(knownAgreement(s,'parthia','caesar','intelligence'),undefined);
 const cash=s.factions.caesar.treasury;assert.ok(queueMission(s,'caesar','egypt','exchange','health','parthia','ptolemy').ok);assert.ok(s.factions.caesar.treasury<cash);
 for(let i=0;i<3;i++){s.month++;advanceOperations(s)}
 assert.equal(s.operations[0].status,'failed');assert.equal(s.knowledge.caesar.egypt.reports.length,0);
});

test('market listings and planned quotes do not query a foreign termination before a transaction encounters refusal',()=>{
 const s=newGame('caesar');s.wars=[];s.relations['caesar:egypt']=60;s.regions.find(r=>r.id==='syria').owner='caesar';
 s.controlKnowledge.caesar.syria={owner:'caesar',year:s.year,month:s.month};s.controlKnowledge.caesar.egypt={owner:'egypt',year:s.year,month:s.month};s.factions.caesar.treasury=500;
 const t=proposeAgreement(s,'egypt','caesar','trade').agreement,request={seller:'egypt',buyer:'caesar',origin:'egypt',destination:'syria',commodity:'grain',quantity:1};
 const before=quoteTrade(s,request);assert.ok(before.ok);
 assert.ok(terminateAgreement(s,t.id,'egypt').ok);assert.deepEqual(quoteTrade(s,request),before);
 const cash=s.factions.caesar.treasury;assert.equal(placeTradeOrder(s,request).reason,'access');assert.equal(s.factions.caesar.treasury,cash);assert.equal(s.markets.shipments.length,0);
});

test('legacy agreements without identifiers gain stable collision-free IDs before their copies migrate',()=>{
 const s=newGame('caesar');s.agreements=[{id:'agreement:1',type:'trade',parties:['caesar','egypt'],status:'active',expiresAt:0},{type:'trade',parties:['caesar','parthia'],status:'active',expiresAt:0}];s.nextAgreementId=1;s.relations['caesar:egypt']=60;
 const result=proposeAgreement(s,'caesar','egypt','non_aggression');assert.ok(result.ok);
 assert.equal(new Set(s.agreements.map(t=>t.id)).size,3);assert.ok(s.agreements.every(t=>t.id));
});
