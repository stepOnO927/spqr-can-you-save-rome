import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,tick,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {visitFareLimit,diplomaticFunds} from '../diplomatic-budget.js';
import {advancePersonalDiplomacy,personTravelChoices,previewPersonTravel,startPersonTravel} from '../personal-diplomacy.js?v=world-main-merge-1';
import {advanceAiSocialGatherings} from '../ai-social-gatherings.js';
import {sendAgreementProposal,advanceAgreementProposals} from '../agreement-negotiations.js?v=world-main-merge-1';
import {minimumReturnFare,personTravelRoute} from '../person-travel-route.js';
import {firstCampDelivery} from '../foothold.js';

const reload=s=>upgradeSave(JSON.parse(JSON.stringify(s)));

test('two cash-poor Armenian courts pay the fare home without free movement or cancelling a signed agreement',()=>{
 for(const mode of ['travel','beginner']){
  let s=configureStartingDifficulty(newGame('senate',{eurasia:true,seed:314}),mode,false,{localSeed:314});
  for(let m=1;m<=36;m++){
   tick(s,{autoplayPlayer:true});
   if(m===24||m===30)s=reload(s);
   const event=s.world.aiSocialGatherings.find(e=>e.actor==='armenia'&&e.target==='egypt');
   if(m===29){
    assert.equal(event.status,'held');
    assert.equal(s.world.characters[event.guestId].location,'egypt');
    assert.deepEqual(event.returnTrip,{status:'waiting',cost:0});
   }
   if(m===30){
    assert.equal(event.returnTrip.cost,3);
    assert.equal(event.returnTrip.status,'traveling');
    assert.equal(s.world.characters[event.guestId].location,'egypt');
   }
   if(m===36){
    assert.equal(event.returnTrip.status,'home');
    assert.equal(event.returnTrip.cost,3);
    assert.equal(s.world.characters[event.guestId].location,'armenia');
    assert.ok(s.factions.armenia.treasury>=0);
   }
  }
 }
});

test('pending offers reserve only the sender’s public costs, regardless of sealed answers',()=>{
 const s=newGame('caesar');s.wars=[];
 s.factions.egypt.treasury=25;
 const letter={actor:'egypt',target:'parthia',type:'military_access',compensation:8,status:'pending',phase:'return'};
 s.world.agreementLetters=[letter];
 const actor='egypt',person='cleopatra';
 for(const outcome of ['no_reply','accepted','refused']){
  letter.sealed={outcome};
  assert.equal(diplomaticFunds(s,actor),12);
  assert.equal(diplomaticFunds(s,'parthia'),s.factions.parthia.treasury);
  assert.equal(visitFareLimit(s,actor,person,'parthia',2),6);
 }
 letter.status='refused';
 assert.equal(diplomaticFunds(s,actor),25);
 assert.equal(visitFareLimit(s,actor,person,'parthia',2),19);
});

test('a host budgets for the reception and a visitor for one return before proposing another pact',()=>{
 const s=newGame('caesar');s.wars=[];s.year=-48;s.month=8;
 const numidia=s.knowledge.senate.numidia;
 s.knowledge=Object.fromEntries(Object.keys(s.knowledge).map(actor=>[actor,actor==='senate'?{numidia}:{}]));
 advanceAiSocialGatherings(s);
 for(let m=0;m<2;m++){s.month++;advancePersonalDiplomacy(s);advanceAiSocialGatherings(s)}
 const event=s.world.aiSocialGatherings[0];
 assert.equal(event.status,'scheduled');
 s.factions.senate.treasury=8;
 assert.equal(diplomaticFunds(s,'senate'),5);
 assert.equal(diplomaticFunds(s,'numidia'),s.factions.numidia.treasury-2);
 assert.equal(sendAgreementProposal(s,'senate','numidia','non_aggression').reason,'treasury');
 assert.equal(s.factions.senate.treasury,8);
 s.factions.senate.treasury++;
 const sent=sendAgreementProposal(s,'senate','numidia','non_aggression');
 assert.equal(sent.ok,true);
 assert.equal(diplomaticFunds(s,'senate'),0);
 const offer=s.world.agreementLetters.find(l=>l.id===sent.id);
 offer.sealed={outcome:'accepted',year:s.year,month:s.month};
 offer.phase='return';offer.remaining=1;
 advanceAgreementProposals(s);
 assert.equal(offer.status,'accepted');
 assert.equal(s.factions.senate.treasury,3);
 assert.equal(diplomaticFunds(s,'senate'),0);
});

test('a single crossing via Hispania remains affordable when the faster route requires two ships',()=>{
 const s=newGame('senate');s.wars=[];s.factions.senate.treasury=17;
 const plans=personTravelChoices(s,'cicero','numidia','scholarly');
 assert.deepEqual(plans.map(p=>[p.months,p.cost,p.affordable]),[[11,25,false],[14,17,true]]);
 const [fast,cheap]=plans;
 assert.equal(fast.legs.filter(l=>l.sea).length,2);
 assert.equal(cheap.legs.filter(l=>l.sea).length,1);
 assert.equal(previewPersonTravel(s,'cicero','numidia',{purpose:'scholarly'}).reason,'treasury');
 assert.equal(startPersonTravel(s,'cicero','numidia',{purpose:'scholarly',maxFare:16}).ok,false);
 assert.equal(s.factions.senate.treasury,17);
 assert.ok(startPersonTravel(s,'cicero','numidia',{purpose:'scholarly',maxFare:17,expected:cheap}).ok);
 assert.equal(s.factions.senate.treasury,0);
 const copy=reload(s);
 assert.deepEqual(copy.world.characters.cicero.travel.legs,cheap.legs);
 for(let i=0;i<14;i++)advancePersonalDiplomacy(copy);
 assert.equal(copy.world.characters.cicero.location,'numidia');
 assert.equal(copy.world.characters.cicero.travel,undefined);
});

test('a route change cannot silently substitute a new itinerary or expose an unreported occupier',()=>{
 const s=newGame('senate');s.wars=[];
 const funds=s.factions.senate.treasury;
 const plans=personTravelChoices(s,'cicero','numidia');
 const stop=s.regions.find(r=>r.id==='sicilia');
 stop.owner='egypt';
 s.borderPolicies||={};s.borderPolicies.egypt={civilian:'closed'};
 assert.deepEqual(personTravelChoices(s,'cicero','numidia'),plans);
 s.controlKnowledge.senate.sicilia={owner:'egypt',year:s.year,month:s.month};
 assert.equal(startPersonTravel(s,'cicero','numidia',{expected:plans[0]}).reason,'changed');
 assert.equal(s.factions.senate.treasury,funds);
 assert.equal(s.world.characters.cicero.travel,undefined);
});

test('an Armenian court can reserve a longer return over Hispania and still respect blocked land crossings',()=>{
 const s=newGame('senate');s.wars=[];
 const guest={...s.world.characters.artavasdes,location:'africa'};
 const travel=cap=>personTravelRoute(s,guest,'armenia','armenia','diplomatic',cap);
 assert.equal(travel().cost,35);
 assert.equal(minimumReturnFare(s,guest,'armenia','africa'),27);
 assert.ok(travel(27).legs.some(l=>l.to==='hispaniaS'));
 assert.equal(travel(26),null);
 s.borderPolicies||={};
 s.borderPolicies[s.controlKnowledge.armenia.hispaniaS.owner]={diplomatic:'closed'};
 assert.equal(travel(27),null);
});

test('a two-month pass crossing needs time for both camp construction and the first delivery before snow',()=>{
 const s=newGame('senate',{eurasia:true,seed:314});
 s.month=7;assert.equal(firstCampDelivery(s,'shache','puli',2).winterWait,0);
 s.month=8;assert.equal(firstCampDelivery(s,'shache','puli',2).winterWait,3);
 s.month=9;assert.equal(firstCampDelivery(s,'shache','puli',2),null);
});
