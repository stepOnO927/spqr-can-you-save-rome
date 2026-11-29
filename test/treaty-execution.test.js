import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame} from '../engine.js?v=faces-name-disagreement-1';
import {proposeAgreement,terminateAgreement,advanceAgreements} from '../agreements.js?v=focus-agreement-consent-1';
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

test('aid orders require a dated known war and do not stop because of an unseen recipient withdrawal',()=>{
 const s=newGame('egypt');s.relations['armenia:egypt']=60;
 const t=proposeAgreement(s,'egypt','armenia','military_support').agreement;
 s.wars.push(['armenia','parthia']);s.month=3;let cash=s.factions.egypt.treasury;
 advanceAgreements(s);assert.equal(s.factions.egypt.treasury,cash,'an unreported foreign war cannot trigger our payment');
 s.world.diplomaticKnowledge.egypt['support-war']={id:'support-war',kind:'war',parties:['armenia','parthia'],status:'active',year:s.year,month:s.month};
 assert.ok(terminateAgreement(s,t.id,'armenia').ok);assert.ok(knownAgreement(s,'egypt','armenia','military_support'));
 cash=s.factions.egypt.treasury;const received=s.factions.armenia.treasury;
 advanceAgreements(s);assert.equal(s.factions.egypt.treasury,cash-2);assert.equal(s.factions.armenia.treasury,received+2);
});

test('civic commitments spend only the acting court budget rather than inspecting its partner funds',()=>{
 const s=newGame('egypt');s.relations['armenia:egypt']=60;assert.ok(proposeAgreement(s,'egypt','armenia','political').ok);
 s.month=6;s.factions.armenia.treasury=0;const cash=s.factions.egypt.treasury,stability=s.factions.egypt.stability;
 advanceAgreements(s);assert.equal(s.factions.egypt.treasury,cash-1);assert.equal(s.factions.egypt.stability,Math.min(100,stability+1));assert.equal(s.factions.armenia.treasury,0);
});

test('an unreported recipient collapse cannot stop the provider own promised aid expenditure',()=>{
 const normal=newGame('egypt');normal.relations['armenia:egypt']=60;assert.ok(proposeAgreement(normal,'egypt','armenia','military_support').ok);normal.month=3;
 normal.world.diplomaticKnowledge.egypt['reported-war']={id:'reported-war',kind:'war',status:'active',parties:['armenia','parthia'],year:normal.year,month:normal.month};
 const altered=structuredClone(normal);delete altered.factions.armenia;const cash=normal.factions.egypt.treasury,food=normal.factions.egypt.food;
 for(const state of [normal,altered]){advanceAgreements(state);assert.equal(state.factions.egypt.treasury,cash-2);assert.equal(state.factions.egypt.food,food-2)}
 assert.deepEqual(knownAgreement(altered,'egypt','armenia','military_support'),knownAgreement(normal,'egypt','armenia','military_support'));
});
