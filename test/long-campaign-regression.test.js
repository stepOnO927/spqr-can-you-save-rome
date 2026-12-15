import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {advanceAgreements,proposeAgreement} from '../agreements.js?v=world-main-merge-1';
import {advanceAgreementProposals,sendAgreementProposal} from '../agreement-negotiations.js?v=world-main-merge-1';
import {rememberTreatyCopy,treatyDocument} from '../treaty-observation.js?v=treaty-observation-1';
import {advanceMarkets,placeTradeOrder} from '../trade-markets.js?v=world-main-merge-1';
import {moveArmy,newHanGame,tick as tickHan,serialize} from '../han/engine.js?v=world-main-merge-1';
import {answerProposal,atWar,declareWar,estimatedPower,propose} from '../han/frontier.js?v=world-main-merge-1';
import {placeEasternTrade} from '../han/markets.js?v=world-main-merge-1';
import {monthIndex} from '../han/util.js?v=world-main-merge-1';
import {prepareHanSave} from '../han/save-load.js';

function nextMonth(s){if(++s.month>12){s.month=1;s.year++}}

test('crossed signed trade agreements do not duplicate the corridor income stream',()=>{
 const state=newGame('egypt');state.relations['egypt:parthia']=90;
 assert.ok(sendAgreementProposal(state,'egypt','parthia','trade').ok);
 assert.ok(sendAgreementProposal(state,'parthia','egypt','trade').ok);
 for(const letter of state.world.agreementLetters)letter.phase='confirmation';
 const s=upgradeSave(structuredClone(state));
 advanceAgreementProposals(s);
 assert.ok(s.world.agreementLetters.every(p=>p.status==='accepted'&&p.signedCopy.status==='traveling'));
 assert.equal(s.agreements.filter(t=>t.type==='trade'&&t.status==='active').length,1);
 advanceAgreements(s);
 assert.equal(s.tradeCargo.length,2);
 assert.equal(new Set(s.tradeCargo.map(x=>x.agreementId)).size,1);
});

test('saved duplicate civic treaties cannot charge twice or grant duplicate stability',()=>{
 const s=newGame('egypt');s.relations['egypt:parthia']=90;s.month=6;
 const original=proposeAgreement(s,'egypt','parthia','political').agreement;
 const duplicate={...structuredClone(original),id:'agreement:90',parties:['parthia','egypt']};
 s.agreements.push(duplicate);rememberTreatyCopy(s,treatyDocument(duplicate));
 const loaded=upgradeSave(structuredClone(s));
 const egypt=loaded.factions.egypt,before={cash:egypt.treasury,stability:egypt.stability};
 advanceAgreements(loaded);advanceAgreements(loaded);
 assert.equal(egypt.treasury,before.cash-1);
 assert.equal(egypt.stability,Math.min(100,before.stability+1));
 assert.equal(loaded.agreements.find(t=>t.id===duplicate.id).supersededBy,original.id);
});

test('a prepaid Roman caravan can settle once after its buyer court dissolves',()=>{
 const s=newGame('armenia');s.relations['armenia:parthia']=90;
 assert.ok(proposeAgreement(s,'armenia','parthia','trade').ok);
 const lot=placeTradeOrder(s,{seller:'parthia',buyer:'armenia',origin:'parthia',destination:'armenia',commodity:'horses',quantity:2});
 assert.ok(lot.ok,lot.reason);
 delete s.factions.armenia;s.regions.find(r=>r.id==='armenia').owner='parthia';
 for(let i=0;i<15;i++){nextMonth(s);advanceMarkets(s)}
 assert.equal(lot.shipment.status,'stranded');
 assert.equal(lot.shipment.escrow,0);
 const receipts=s.markets.transactions.filter(r=>r.shipment===lot.shipment.id);
 assert.equal(receipts.length,1);
 assert.equal(s.markets.transitTreasury.armenia,receipts[0].refund);
 assert.equal(receipts[0].refund+receipts[0].transport,lot.quote.total);
});

test('missing or stale market counters cannot reuse a shipment number after load',()=>{
 const roman=newGame('caesar');roman.factions.caesar.treasury=200;
 const romanRequest={seller:'caesar',buyer:'caesar',origin:'cisalpine',destination:'narbo',commodity:'grain',quantity:1};
 const firstRoman=placeTradeOrder(roman,romanRequest);
 assert.ok(firstRoman.ok,firstRoman.reason);
 roman.markets.transactions.push({shipment:'shipment:10'});delete roman.markets.nextShipment;
 const romanCopy=upgradeSave(structuredClone(roman));
 assert.equal(placeTradeOrder(romanCopy,romanRequest).shipment?.id,'shipment:11');
 const east=newHanGame('han',{seed:59});east.factions.han.treasury=200;
 const eastRequest={seller:'han',buyer:'han',origin:'hongnong',destination:'changan',commodity:'grain',quantity:1};
 const firstEast=placeEasternTrade(east,eastRequest);
 assert.ok(firstEast.ok,firstEast.reason);
 east.tradeMarkets.transactions.push({shipment:'eastern-shipment:8'});east.tradeMarkets.nextShipment=1;
 const eastCopy=prepareHanSave(serialize(east));
 assert.equal(placeEasternTrade(eastCopy,eastRequest).shipment?.id,'eastern-shipment:9');
});

test('a Han frontier court with a field army can retake its last territory after save and reload',()=>{
 const s=newHanGame('shanshan',{seed:25});
 const home=s.regions.find(r=>r.id==='shanshan');home.fort=0;
 const army=s.armies.find(a=>a.owner==='shanshan');army.region='dunhuang';army.men=4000;
 const invader=s.armies.find(a=>a.owner==='zhizhi');invader.region=home.id;invader.move=null;
 assert.ok(declareWar(s,'zhizhi','shanshan').ok);
 tickHan(s);assert.equal(home.owner,'zhizhi');assert.equal(s.finalized,null);
 assert.ok(atWar(s,'zhizhi','shanshan'));
 s.factions.shanshan.defeated=true; // Flag written by older builds after the same siege.
 const restored=prepareHanSave(serialize(s));
 assert.ok(!restored.factions.shanshan.defeated);
 for(const enemy of restored.armies.filter(a=>a.owner==='zhizhi'))enemy.region='monan';
 const order=moveArmy(restored,army.id,home.id);
 assert.ok(order.ok,order.reason);
 for(let month=0;month<order.months;month++)tickHan(restored);
 assert.equal(restored.regions.find(r=>r.id===home.id).owner,'shanshan');
 assert.equal(restored.territorylessMonths,0);
});

test('Han agreements cannot be duplicated or accepted after relations turn to war',()=>{
 const s=newHanGame('han',{seed:3});
 const first=propose(s,'kangju','han','market');assert.ok(first.ok);
 assert.equal(propose(s,'kangju','han','market').reason,'pending');
 assert.equal(propose(s,'han','kangju','market').reason,'pending');
 assert.equal(propose(s,'kangju','han','peace').ok,false);
 assert.ok(declareWar(s,'han','kangju').ok);
 assert.equal(first.proposal.status,'expired');
 assert.equal(answerProposal(s,first.proposal.id,true).ok,false);
 assert.equal(propose(s,'kangju','han','market').ok,false);
 const peace=propose(s,'kangju','han','peace');assert.ok(peace.ok);
 assert.ok(answerProposal(s,peace.proposal.id,true).ok);
 assert.ok(!atWar(s,'han','kangju'));
 assert.ok(!s.treaties.some(t=>t.type==='market'&&t.parties.includes('kangju')&&t.parties.includes('han')));
});

test('Han diplomatic AI estimates visible troop strength from recent reports only',()=>{
 const s=newHanGame('han',{seed:7}),now=monthIndex(s),forces=[{owner:'han',men:2500}];
 s.intel.kangju={dunhuang:{month:now-1,armies:forces},shanshan:{month:now-8,armies:forces},jushi:{month:now+1,armies:forces}};
 assert.equal(estimatedPower(s,'kangju','han'),2500);
});
