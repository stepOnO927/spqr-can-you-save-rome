import test from 'node:test';
import assert from 'node:assert/strict';
import {transferTerritory} from '../territory.js';
import {proposeRestitution,advanceRestitutions,validRestitutionConferences,syncRestitutionLetters,answerRestitution,proposeRestitutionsAI,restitutionQuote} from '../three-court-settlement.js';
import {diplomacy,isWar} from '../engine.js';
import {validPlayableCampaign} from '../local-campaign-save.js';
import {witnessedTitles,evaluateLegend} from '../legend.js';
import {visibleReputations,visiblePeaceSignatures} from '../map-lab/social-network.js';

import {newGame,upgradeSave} from '../engine.js';
import {advanceMail,gatheringPlan,receivedMail,replyToLetter} from '../epistulae.js';
import {advancePersonalDiplomacy,startPersonTravel} from '../personal-diplomacy.js';
import {visibleGatherings,visibleSocialLinks,visibleContactExperiences} from '../map-lab/social-network.js';
import {personalDiplomaticCredit} from '../personal-diplomacy.js';
import {visiblePersonName} from '../person-knowledge.js';
import {advanceMailReports} from '../mail-reports.js';
import {initializeCursus,knownForeignOfficial,reportedOfficialName,officialKnowledge,contactOfficial,requestRecommendation,cooperationReplyChance} from '../cursus-honorum.js';
import {politicalMemoryAdjustment,personalMemoryAdjustment} from '../political-memory.js';
import {checkAgreement} from '../agreements.js';
import {advanceLegend,earnedEpithets,legendDossier,legendName} from '../legend.js';
import {createFictionalPerson} from '../dynasties.js';
import {mailboxHtml} from '../mail-ui.js';
import {organizationContactBias} from '../organization-social-influence.js';
import {advanceCommercialLeagueOffers} from '../commercial-leagues.js';
import {personalGrievance} from '../social-obligations.js';
import {initializeOffices} from '../office-system.js';

import {agreementEndorsers,endorsementCredit} from '../agreement-endorsement.js';
import {sendAgreementProposal,advanceAgreementProposals} from '../agreement-negotiations.js?v=world-main-merge-1';


const at=(state,index)=>{state.year=Math.floor((index-1)/12);state.month=index-state.year*12};
function invited(year=null,{merchant=false}={}){
 const state=newGame('caesar');state.wars=[];state.month=6;
 if(year!==null)state.year=year;
 initializeCursus(state);
 state.world.cursus.contacts.push({actor:'caesar',target:'egypt',id:'cleopatra',status:'open',trust:35,nameSnapshot:['Cleopatra','克娄巴特拉'],relationship:{trust:35}});
 if(merchant){const id=createFictionalPerson(state,{name:['Nefru the Trader','商人涅弗鲁'],faction:'egypt',birthYear:state.year-35,location:'egypt',origin:'market_merchant'});state.world.characters[id].profession='merchant';(state.markets.merchants.egypt||=[]).push(id)}
 advanceMail(state);
 const letter=state.mail.messages.find(m=>m.context?.foreign===true);
 assert.ok(letter,'an open named foreign contact sends a real invitation');
 assert.equal(letter.senderId,'cleopatra');assert.equal(letter.context.region,'egypt');
 assert.equal(letter.delivery,'traveling');
 at(state,letter.arrival);advanceMail(state);assert.ok(receivedMail(state).some(m=>m.id===letter.id));
 return {state,letter};
}

function advance(s,n=1){
 for(let i=0;i<n;i++){at(s,s.year*12+s.month+1);advanceAgreementProposals(s)}
}
function visit(){
 const {state:s,letter}=invited();
 assert.ok(replyToLetter(s,letter.id,'representative',{},{representativeId:'lepidus'}).ok);
 const trip=startPersonTravel(s,'lepidus','egypt',{purpose:'diplomatic'});
 assert.ok(trip.ok);
 for(let m=0;m<trip.months;m++)advancePersonalDiplomacy(s);
 const reply=s.mail.messages.find(m=>m.context?.replyTo===letter.id);
 reply.courierRisk=0;at(s,reply.arrival);advanceMail(s);
 at(s,letter.context.date);advanceMail(s);
 assert.equal(s.mail.events.find(e=>e.letterId===letter.id).status,'held');
 return upgradeSave(JSON.parse(JSON.stringify(s)));
}

function war(){
 const s=visit();
 s.wars.push(['caesar','egypt']);
 transferTerritory(s,'syria','caesar','military');
 // First delivery succeeds, the enemy rolls 0.5484 against a 0.55
 // threshold, the third court receives terms and both answers arrive.
 s.seed=14;
 return s;
}
function months(s,n=4){
 for(let i=0;i<n;i++){
  at(s,s.year*12+s.month+1);
  advanceRestitutions(s,{settlePeace:(s,a,b)=>diplomacy(s,a,b,'peace',{acceptedTerms:true})});
  syncRestitutionLetters(s);
 }
}
const signedPeace=(s,id='lepidus')=>proposeRestitution(s,'caesar','egypt','syria',[],id);
const latestPeace=s=>s.world.restitutionConferences[0];
const memories=s=>s.world.politicalMemories?.filter(m=>m.kind==='negotiated_peace')||[];

test('peace witness earns a marginal yes after a real journey but must pay, wait and survive four reloads',()=>{
 const base=war(),ordinary=structuredClone(base),cash=base.factions.caesar.treasury;
 assert.ok(signedPeace(ordinary,null).ok);
 months(ordinary);assert.equal(latestPeace(ordinary).status,'refused');
 assert.equal(ordinary.factions.caesar.treasury,cash-4);
 let s=base;
 const q=restitutionQuote(s,'caesar','egypt','syria',[],'lepidus');
 assert.equal(q.fee,5);assert.equal(q.endorsement.visits.length,1);assert.equal(s.factions.caesar.treasury,cash);
 assert.ok(signedPeace(s).ok);assert.equal(s.factions.caesar.treasury,cash-5);
 assert.equal(latestPeace(s).issuer.id,'caesar');
 for(let i=1;i<=4;i++){
  months(s,1);assert.ok(validPlayableCampaign(s));
  s=upgradeSave(JSON.parse(JSON.stringify(s)));
  assert.equal(latestPeace(s).endorsement.id,'lepidus');
  if(i<4){assert.ok(isWar(s,'caesar','egypt'));assert.deepEqual(memories(s),[])}
 }
 assert.equal(latestPeace(s).status,'concluded');
 assert.equal(latestPeace(s).responses.egypt.negotiator.id,'cleopatra');
 assert.equal(s.regions.find(r=>r.id==='syria').owner,'senate');
 assert.deepEqual(memories(s).map(m=>m.person).sort(),['caesar','cleopatra','lepidus']);
 assert.equal(memories(s).some(m=>m.observer==='senate'),false);
});

test('peace witness cannot bypass a refusal, lost answer, hidden proof, hostile relations, or the cost of signing',()=>{
 const base=war();
 for(const cause of ['claimant','enemy','private','lost','recapture']){
  const s=structuredClone(base);
  if(cause==='enemy')s.relations['caesar:egypt']=-80;
  if(cause==='claimant')s.factions.senate.stability=10;
  if(cause==='private')s.world.legend.evidence.find(e=>e.kind==='kept_commitment').knownBy=['caesar'];
  assert.ok(signedPeace(s).ok);
  months(s,2);
  if(cause==='lost')s.seed=1972; // first courier fails en route
  if(cause==='recapture')transferTerritory(s,'syria','senate','military');
  months(s,2);
  assert.equal(latestPeace(s).status,cause==='lost'?'no_reply':cause==='recapture'?'lapsed':'refused',cause);
  assert.equal(memories(s).length,0);assert.ok(isWar(s,'caesar','egypt'));
  assert.ok(validRestitutionConferences(s));
  assert.ok(!s.world.legend.evidence.some(e=>e.kind==='ratified_peace'));
 }
 const poor=structuredClone(base);poor.factions.caesar.treasury=4;
 assert.equal(signedPeace(poor).reason,'treasury');assert.equal(poor.factions.caesar.treasury,4);
 assert.ok(signedPeace(poor,null).ok);
 for(const change of [s=>s.year+=3,s=>s.world.characters.lepidus.missing=true,s=>s.world.characters.lepidus.travel={}]){
  const s=structuredClone(base),before=s.factions.caesar.treasury;change(s);
  assert.equal(signedPeace(s).reason,'endorser');
  assert.equal(s.factions.caesar.treasury,before);
 }
});

test('peace witness is visible only in the delivered enemy copy, even with a third claimant',()=>{
 const base=war();
 for(const player of ['senate','egypt']){
  const s=structuredClone(base);
  assert.ok(signedPeace(s).ok);s.player=player;
  months(s,1);assert.ok(!latestPeace(s).responses[player].mailId);
  months(s,1);
  const c=latestPeace(s),id=c.responses[player].mailId,letter=receivedMail(s).find(m=>m.id===id);
  assert.ok(letter);
  assert.equal(letter.body[0].includes('Lepidus'),player==='egypt');
  assert.equal(letter.body[1].includes('雷必达'),player==='egypt');
  assert.ok(!letter.body[0].includes('Cleopatra'));
  assert.ok(replyToLetter(s,id,'accept',{answerRestitution}).ok);
  assert.equal(memories(s).length,0);months(s,2);
  assert.equal(c.status,'concluded');
  assert.equal(c.responses.egypt.negotiator.id,'cleopatra');
  assert.equal(c.responses.senate.negotiator,undefined);
 }
});

test('peace witness changes a later trade decision only through a participant still in office',()=>{
 const s=war();assert.ok(signedPeace(s).ok);months(s);
 const trade=t=>{
  t.relations['caesar:egypt']=6;t.seed=1;
  assert.ok(sendAgreementProposal(t,'caesar','egypt','trade').ok);advance(t,4);
  return t.world.agreementLetters.at(-1).status;
 };
 assert.equal(trade(structuredClone(s)),'accepted');
 const noPeaceMemory=structuredClone(s);
 noPeaceMemory.world.politicalMemories=noPeaceMemory.world.politicalMemories.filter(m=>m.kind!=='negotiated_peace');
 assert.equal(trade(noPeaceMemory),'refused');
 const successor=structuredClone(s);successor.world.leadership.egypt=['ptolemy'];
 assert.equal(trade(successor),'refused');
 const later=structuredClone(s);later.year+=10;
 assert.equal(politicalMemoryAdjustment(later,'egypt','caesar'),0);
 assert.equal(trade(later),'refused');
});

test('peace witness earns a dated local reputation after two different ratifications without stacking memories',()=>{
 const s=war();signedPeace(s);months(s);evaluateLegend(s);
 const peacemaker=viewer=>witnessedTitles(s,'lepidus',viewer).filter(row=>row.claim.key==='peacemaker');
 assert.equal(peacemaker('egypt').length,0);
 s.wars.push(['caesar','egypt']);transferTerritory(s,'syria','caesar','military');s.seed=14;
 assert.ok(signedPeace(s).ok);months(s);evaluateLegend(s);
 assert.equal(memories(s).length,3);
 assert.equal(peacemaker('caesar').length,1);assert.equal(peacemaker('senate').length,0);
 assert.deepEqual(peacemaker('egypt')[0].actions.map(e=>e.reference),['restitution:1','restitution:2']);
 assert.ok(visibleReputations(s).some(x=>x.id==='lepidus'&&x.key==='peacemaker'));
 s.world.legend.evidence.find(e=>e.characterId==='lepidus'&&e.kind==='ratified_peace').knownBy=['caesar'];
 assert.equal(peacemaker('egypt').length,0);assert.equal(peacemaker('caesar').length,1);
});

test('peace witness rejects malformed receipts and impossible return seals, while unsealed legacy offers remain valid',()=>{
 const base=war();signedPeace(base);
 for(const damage of [c=>c.endorsement.id='caesar',c=>c.endorsement.visits.push(c.endorsement.visits[0]),
  c=>c.endorsement.visits=[987654],c=>c.endorsement.last.year--,c=>c.issuer.name=['x'],
  c=>c.responses.egypt.negotiator=c.issuer]){
  const s=structuredClone(base);damage(latestPeace(s));
  assert.equal(validRestitutionConferences(s),false);
  assert.equal(validPlayableCampaign(s),false);
  assert.throws(()=>upgradeSave(s),/territorial conference/i);
 }
 const c=latestPeace(base);delete c.endorsement;delete c.issuer;
 assert.equal(validRestitutionConferences(base),true);
 const copy=upgradeSave(structuredClone(base));months(copy);
 assert.equal(latestPeace(copy).status,'refused');
 assert.equal(latestPeace(copy).issuer,undefined);
});

test('peace witness AI pays for a known visitor only when the eight treasury reserve survives',()=>{
 const base=war();base.player='armenia';base.month=6;base.factions.caesar.food=10;
 for(const gold of [12,13]){
  const s=structuredClone(base);s.factions.caesar.treasury=gold;
  proposeRestitutionsAI(s,{strategicRoll:()=>0});
  const c=latestPeace(s);
  assert.equal(c.endorsement?.id,gold===13?'lepidus':undefined);
  assert.equal(s.factions.caesar.treasury,8);
  assert.ok(validRestitutionConferences(s));
 }
});

test('peace witness cannot transmit a personal memory to an heir during the return journey',()=>{
 const s=war();signedPeace(s);months(s,2);
 const c=latestPeace(s);
 assert.equal(c.responses.egypt.negotiator.id,'cleopatra');
 s.world.dynasticGenerations||={};
 s.world.dynasticGenerations.egypt=(s.world.dynasticGenerations.egypt||0)+1;
 s.world.leadership.egypt=['ptolemy'];
 months(s,2);
 assert.equal(c.status,'lapsed');assert.deepEqual(memories(s),[]);
 assert.ok(isWar(s,'caesar','egypt'));assert.ok(validPlayableCampaign(s));
});

test('peace witness archive discloses dated signatures only to the belligerents after ratification',()=>{
 const s=war();signedPeace(s);months(s,2);
 assert.deepEqual(visiblePeaceSignatures(s),[]);
 months(s,2);
 const before=visiblePeaceSignatures(s);
 assert.equal(before.length,1);assert.match(before[0].names[1][0],/Lepidus/);
 assert.match(before[0].names[2][0],/Cleopatra/);
 s.world.leadership.egypt=['ptolemy'];s.player='egypt';
 assert.deepEqual(visiblePeaceSignatures(s),before);
 s.player='senate';assert.deepEqual(visiblePeaceSignatures(s),[]);
 s.player='armenia';assert.deepEqual(visiblePeaceSignatures(s),[]);
 s.player='caesar';latestPeace(s).resolved.year++;
 assert.deepEqual(visiblePeaceSignatures(s),[]);
});

function bookVisit(){
 const {state,letter}=invited();
 const offer=gatheringPlan(state,letter).departures.lepidus;
 const before=state.factions.caesar.treasury;
 assert.ok(offer.ticket);
 assert.ok(replyToLetter(state,letter.id,'representative',{},{representativeId:'lepidus',departureTicket:offer.ticket}).ok);
 assert.equal(state.factions.caesar.treasury,before-offer.cost);
 const reply=state.mail.messages.find(m=>m.context?.replyTo===letter.id);
 reply.courierRisk=0;
 return {state,letter,offer,reply};
}

test('a quoted dispatch pays once, travels across a save, and puts the actual delegate at the meeting',()=>{
 let {state,letter,offer,reply}=bookVisit();
 const event=state.mail.events.find(e=>e.letterId===letter.id);
 assert.equal(event.departure.cost,offer.cost);
 assert.equal(state.world.characters.lepidus.travel.purpose,'diplomatic');
 assert.equal(state.world.characters.lepidus.location,'cisalpine');
 assert.equal(organizationContactBias(state,'egypt','caesar'),0);
 const cash=state.factions.caesar.treasury;
 assert.equal(replyToLetter(state,letter.id,'representative',{},{representativeId:'lepidus',departureTicket:offer.ticket}).ok,false);
 assert.equal(state.factions.caesar.treasury,cash);
 assert.match(mailboxHtml(state,{selected:letter.id,lang:'zh'}),/已付 \d+ 金/);
 for(let i=1;i<=offer.months;i++){
  at(state,letter.arrival+i);advancePersonalDiplomacy(state);
  if(i===1)state=upgradeSave(JSON.parse(JSON.stringify(state)));
  if(letter.arrival+i===reply.arrival)advanceMail(state);
 }
 assert.equal(state.world.characters.lepidus.location,'egypt');
 at(state,event.date);advanceMail(state);
 assert.equal(state.mail.events.find(e=>e.id===event.id).status,'held');
 assert.equal(state.factions.caesar.treasury,cash);
 assert.equal(organizationContactBias(state,'egypt','caesar'),2);
});

test('the invitation dispatch never substitutes another person or an unquoted road, fare or date',()=>{
 for(const cause of ['money','appointment','deadline','fare','legs','identity','war','sick']){
  const {state,letter}=invited();
  const {departures}=gatheringPlan(state,letter);
  assert.match(mailboxHtml(state,{selected:letter.id}),/Reply and dispatch delegate/);
  let ticket=departures.lepidus.ticket;
  if(cause==='money')state.factions.caesar.treasury=0;
  if(cause==='appointment')initializeOffices(state).caesar.finance='lepidus';
  if(cause==='deadline')letter.context.date=letter.arrival+2;
  if(cause==='fare'||cause==='legs'){
   const fields=JSON.parse(ticket);
   if(cause==='fare')fields.at(-1).cost=1;else fields.at(-1).legs.shift();
   ticket=JSON.stringify(fields);
  }
  if(cause==='war')state.wars.push(['caesar','egypt']);
  if(cause==='sick')state.world.characters.lepidus.health='incapacitated';
  const cash=state.factions.caesar.treasury;
  const result=replyToLetter(state,letter.id,'representative',{},{representativeId:cause==='identity'?'antony':'lepidus',departureTicket:ticket});
  assert.equal(result.ok,false,cause);
  assert.equal(state.factions.caesar.treasury,cash);
  assert.equal(letter.responses.length,0);
  assert.ok(!state.world.characters.lepidus.travel&&!state.world.characters.antony.travel);
  assert.ok(!state.mail.events.some(e=>e.letterId===letter.id));
  assert.ok(!state.mail.messages.some(m=>m.context?.replyTo===letter.id));
 }
});

test('an invitation can dispatch an uncommitted leader privately and a plain reply remains free',()=>{
 for(const paid of [true,false]){
  const {state,letter}=invited();
  state.armies=state.armies.filter(a=>a.characterId!=='caesar');
  const plan=gatheringPlan(state,letter),offer=plan.departures.caesar;
  assert.ok(offer.ticket);
  const html=mailboxHtml(state,{selected:letter.id});
  assert.match(html,/Request a private meeting and depart/);
  const before=state.factions.caesar.treasury;
  assert.ok(replyToLetter(state,letter.id,'private_meeting',{},paid?{departureTicket:offer.ticket}:{}).ok);
  const event=state.mail.events.find(e=>e.letterId===letter.id);
  assert.equal(event.privateMeeting,true);
  assert.equal(state.factions.caesar.treasury,before-(paid?offer.cost:0));
  assert.equal(!!state.world.characters.caesar.travel,paid);
  assert.equal(!!event.departure,paid);
 }
});

test('a forced interruption remains excused when a road reopens or a traveler recovers, unlike an ordered halt',()=>{
 for(const cause of ['ill','border','halt']){
  let {state,letter,reply}=bookVisit();
  const traveler=state.world.characters.lepidus;
  if(cause==='ill')traveler.health='seriously_ill';
  if(cause==='halt')traveler.travel.haltAfterLeg=true;
  if(cause==='border')state.borderPolicies.egypt.diplomatic='closed';
  for(let i=0;i<25&&traveler.travel;i++)advancePersonalDiplomacy(state);
  assert.ok(!traveler.travel);assert.notEqual(traveler.location,'egypt');
  traveler.health='healthy';state.borderPolicies.egypt.diplomatic='open';
  at(state,reply.arrival);advanceMail(state);
  state=upgradeSave(JSON.parse(JSON.stringify(state)));
  at(state,letter.context.date);advanceMail(state);
  const event=state.mail.events.find(e=>e.letterId===letter.id);
  assert.equal(event.status,'missed');
  assert.equal(event.journeyInterrupted,cause==='halt'?undefined:true,cause);
  assert.equal(event.noShow,cause==='halt'?'guest':undefined,cause);
  assert.equal(personalGrievance(state,'cleopatra','lepidus'),cause==='halt'?8:0,cause);
  assert.equal(organizationContactBias(state,'egypt','caesar'),cause==='halt'?-2:0,cause);
 }
});

test('a host can remember a player visit at a commercial vote without sharing it with another court or waiving its own interests',()=>{
 const state=visit(),bias=s=>organizationContactBias(s,'egypt','caesar');
 assert.equal(bias(state),2);
 assert.equal(organizationContactBias(state,'numidia','caesar'),0);
 for(const change of [
  s=>s.year++,s=>s.world.characters.cleopatra.missing=true,s=>s.world.characters.lepidus.alive=false,
  s=>s.meetings=s.meetings.filter(m=>m.target!=='cleopatra'),s=>s.mail.events[0].venue='roma',
  s=>s.mail.messages.find(m=>m.context?.foreign).responses[0].representativeId='antony'
 ]){
  const copy=structuredClone(state);change(copy);assert.equal(bias(copy),0);
 }
 const vote=change=>{
  const s=structuredClone(state);
  s.relations['caesar:egypt']=20;s.factions.egypt.treasury=20;
  const offer={id:1,leader:'caesar',members:['egypt','numidia'],phase:'outbound',status:'pending',remaining:1};
  s.world.commercialLeagueOffers=[offer];change?.(s);
  advanceCommercialLeagueOffers(s,()=>.64);
  assert.equal(offer.phase,'return');
  return offer.sealed.replies[0];
 };
 assert.equal(vote(),'accepted');
 assert.equal(vote(s=>s.mail.events=[]),'refused');
 assert.equal(vote(s=>s.wars.push(['caesar','egypt'])),'refused');
 assert.equal(vote(s=>s.factions.egypt.treasury=2),'refused');
});

function dispatch(s,id='lepidus'){
 s.seed=1000003;s.relations['caesar:egypt']=7;
 return sendAgreementProposal(s,'caesar','egypt','trade',{endorser:id});
}

test('a delegate can co-sign a marginal treaty after a witnessed visit, with one extra paid fee and two couriers',()=>{
 const s=visit(),plain=structuredClone(s);
 assert.equal(dispatch(plain,null).cost,2);
 advance(plain,4);assert.equal(plain.world.agreementLetters.at(-1).status,'refused');
 const cash=s.factions.caesar.treasury;
 assert.equal(dispatch(s).cost,3);
 assert.equal(s.factions.caesar.treasury,cash-3);
 const signed=s.world.agreementLetters.at(-1);
 assert.equal(signed.endorsement.id,'lepidus');
 assert.equal(endorsementCredit(s,signed),1);
 assert.equal(s.agreements.length,0);
 // An illness, move or change of allegiance after posting is not foreign intelligence.
 s.world.characters.lepidus.missing=true;
 advance(s,2);
 assert.equal(signed.status,'pending');assert.equal(signed.sealed.outcome,'accepted');
 assert.equal(s.agreements.length,0);
 const loaded=upgradeSave(JSON.parse(JSON.stringify(s)));
 advance(loaded,2);
 assert.equal(loaded.world.agreementLetters.at(-1).status,'accepted');
 assert.equal(loaded.agreements.filter(t=>t.type==='trade'&&t.parties.includes('caesar')&&t.parties.includes('egypt')).length,1);
 assert.equal(loaded.factions.caesar.treasury,cash-9);
 assert.deepEqual(loaded.world.agreementLetters.at(-1).endorsement,signed.endorsement);
});

test('co-signature is optional, recent, personal and country-specific and cannot draw on hidden testimony',()=>{
 const s=visit(),options=()=>agreementEndorsers(s,'caesar','egypt','trade');
 const proof=s.world.legend.evidence.find(e=>e.kind==='kept_commitment');
 const rows=options(),cash=s.factions.caesar.treasury;
 assert.equal(rows.length,1);
 for(const kind of ['military_access','intelligence'])assert.deepEqual(agreementEndorsers(s,'caesar','egypt',kind),rows);
 assert.deepEqual(agreementEndorsers(s,'caesar','egypt','client_kingdom'),[]);
 assert.deepEqual(agreementEndorsers(s,'caesar','parthia','trade'),[]);
 assert.equal(dispatch(s,'caesar').reason,'endorser');assert.equal(s.factions.caesar.treasury,cash);
 s.world.characters.lepidus.missing=true;
 assert.equal(dispatch(s).reason,'endorser');
 s.world.characters.lepidus.missing=false;
 proof.knownBy=['egypt'];assert.deepEqual(options(),[]);
 proof.knownBy=['caesar'];assert.deepEqual(options(),rows);
 const copy=structuredClone(s);assert.equal(dispatch(copy).ok,true);advance(copy,4);
 assert.equal(copy.world.agreementLetters.at(-1).status,'refused');
 proof.knownBy.push('egypt');
 const signed=structuredClone(s);dispatch(signed);
 const letter=signed.world.agreementLetters.at(-1);
 letter.endorsement.visits.push(proof.id);assert.equal(endorsementCredit(signed,letter),0);
 letter.endorsement.visits=[9999];assert.equal(endorsementCredit(signed,letter),0);
 proof.public=false;assert.deepEqual(options(),[]);proof.public=true;
 proof.year++;assert.deepEqual(options(),[]);proof.year--;
 s.year+=3;assert.deepEqual(options(),[]);
 assert.equal(dispatch(s).reason,'endorser');assert.equal(s.factions.caesar.treasury,cash);
});

test('a witness cannot override funding, ratification, or war and legacy letters get no retrospective credit',()=>{
 const s=visit();s.factions.caesar.treasury=8;
 assert.equal(dispatch(s).reason,'treasury');assert.equal(s.factions.caesar.treasury,8);
 s.factions.caesar.treasury=9;
 assert.equal(dispatch(s).ok,true);
 const war=structuredClone(s),old=structuredClone(s);
 war.wars.push(['caesar','egypt']);advance(war,2);
 assert.equal(war.world.agreementLetters.at(-1).sealed.outcome,'unavailable');
 delete old.world.agreementLetters.at(-1).endorsement;
 const restored=upgradeSave(old);advance(restored,4);
 assert.equal(restored.world.agreementLetters.at(-1).status,'refused');
 s.factions.caesar.treasury=0;advance(s,4);
 assert.equal(s.world.agreementLetters.at(-1).status,'lapsed');
 assert.equal(s.agreements.some(t=>t.parties.includes('caesar')&&t.parties.includes('egypt')),false);
});

test('the social map exposes separate recorded contact dimensions without reading foreign private bonds',()=>{
 const state=newGame('caesar');initializeCursus(state);
 state.world.cursus.contacts.push({actor:'caesar',target:'egypt',id:'cleopatra',status:'open',trust:38,relationship:{familiarity:52,trust:38,respect:47,rivalry:6,professional:23,alignment:31,obligation:4,familyObligation:2,diplomaticSympathy:7,grievances:3}});
 state.world.cursus.contacts.push({actor:'egypt',target:'caesar',id:'caesar',status:'open',trust:99,relationship:{trust:99}});
 const record=visibleContactExperiences(state).find(row=>row.id==='cleopatra');
 assert.deepEqual(record?.metrics,{familiarity:52,trust:38,respect:47,rivalry:6,professional:23,alignment:31,obligation:4,familyObligation:2,sympathy:7,strain:3});
 assert.ok(!visibleContactExperiences(state).some(row=>row.id==='caesar'));
 state.world.personalRelations['caesar:cleopatra']={trust:99,meetings:10};
 assert.deepEqual(visibleContactExperiences(state).find(row=>row.id==='cleopatra'),record);
 assert.deepEqual(visibleContactExperiences(upgradeSave(structuredClone(state))).find(row=>row.id==='cleopatra'),record);
 const malformed=structuredClone(state);malformed.world.cursus.contacts.find(row=>row.id==='cleopatra').relationship.familyObligation='unknown';
 assert.equal(visibleContactExperiences(upgradeSave(malformed)).find(row=>row.id==='cleopatra').metrics.familyObligation,null);
});

test('a foreign invitation has a fixed venue, date, guest and activity without exposing later host movement',()=>{
 const {state,letter}=invited(),date=letter.context.date;
 assert.ok(date>letter.arrival);assert.match(letter.body[0],/Cleopatra.*Caesar.*Alexandrian theater.*Guests:.*Activity:/);
 assert.ok(letter.context.courtGuests.length>=1,'an available adult from the host court is named');
 assert.ok(letter.context.courtGuests.every(row=>letter.body[0].includes(row.name[0])&&letter.body[1].includes(row.name[1])));
 state.world.characters.cleopatra.location='egyptUpper';
 assert.deepEqual([gatheringPlan(state,letter).date,gatheringPlan(state,letter).venue],[date,'egypt']);
 assert.equal(replyToLetter(state,letter.id,'representative',{},{representativeId:'lepidus'}).ok,true);
 const reply=state.mail.messages.find(m=>m.context?.replyTo===letter.id);
 assert.match(reply.body[0],/Marcus Aemilius Lepidus will attend as my named representative/);
 assert.match(reply.body[1],/雷必达.*代表出席/);
 assert.equal(politicalMemoryAdjustment(state,'egypt','caesar'),0,'the host has not received the answer yet');
 const event=state.mail.events.at(-1);assert.deepEqual([event.date,event.venue,event.hostFaction],[date,'egypt','egypt']);
 const visible=visibleGatherings(state);assert.equal(visible.length,1);assert.deepEqual(visible[0].activity,letter.context.activity);
 assert.deepEqual(visible[0].courtGuests.map(row=>row.name),letter.context.courtGuests.map(row=>row.name));
 at(state,date);advanceMail(state);assert.equal(event.status,'missed');assert.equal(state.relations['caesar:egypt']||0,0);
 assert.equal(state.world.cursus.networks.lepidus?.includes('cleopatra')||false,false,'a missed meeting creates no personal introduction');
});

test('a received office invitation introduces only its named incumbent when present and still appointed',()=>{
 for(const change of ['present','absent','dismissed','private']){
  let state=newGame('caesar');state.wars=[];state.year=-49;state.month=6;
  initializeOffices(state);state.world.localGovernors.roma={faction:'senate',person:'cicero'};
  initializeCursus(state).contacts.push({actor:'caesar',target:'senate',id:'pompey',status:'open',trust:35,nameSnapshot:['Pompey','庞培'],relationship:{trust:35}});
  advanceMail(state);
  let letter=state.mail.messages.find(m=>m.context?.foreign===true);
  assert.equal(letter.context.gatheringKind,'official_appointment');
  assert.equal(letter.context.appointeeId,'cicero');assert.equal(letter.context.courtGuests[0].id,'cicero');
  assert.match(letter.body[0],/Marcus Tullius Cicero/);
  at(state,letter.arrival);advanceMail(state);
  const choice=change==='private'?'private_meeting':'representative';
  assert.equal(replyToLetter(state,letter.id,choice,{},change==='private'?{}:{representativeId:'lepidus'}).ok,true);
  const event=state.mail.events.find(row=>row.letterId===letter.id),participant=event.participantId;
  state.world.characters[participant].location='roma';
  state=upgradeSave(structuredClone(state));letter=state.mail.messages.find(row=>row.id===letter.id);
  if(change==='absent')state.world.characters.cicero.location='syria';
  if(change==='dismissed')delete state.world.localGovernors.roma;
  at(state,letter.context.date);advanceMail(state);
  const resolved=state.mail.events.find(row=>row.letterId===letter.id),visible=visibleGatherings(state)[0];
  assert.equal(resolved.status,'held');
  assert.equal(resolved.introducedOfficialId,change==='present'?'cicero':null);
  assert.equal(visible.introducedOfficialId,change==='present'?'cicero':null);
  assert.equal(state.world.personalRelations[[participant,'cicero'].sort().join(':')]?.professional,change==='present'?2:undefined);
  const contact=state.world.cursus.contacts.find(row=>row.id==='pompey');
  assert.equal(contact.relationship.professional,change==='present'?22:undefined);
 }
});

test('player wedding and funeral invitations preserve named family events and require a public ceremony',()=>{
 for(const [kind,change] of [['wedding','held'],['wedding','absent'],['wedding','private'],['funeral','held'],['funeral','changed'],['funeral','private']]){
  let state=newGame('caesar');state.wars=[];state.year=-49;state.month=6;
  const host=state.world.characters.pompey;let coupleIds=[],honoreeId=null;
  if(kind==='wedding'){
   const first=createFictionalPerson(state,{name:['Dama of Latium','拉丁姆的达玛'],faction:'senate',birthYear:-81,location:'roma',sex:'male'});
   const second=createFictionalPerson(state,{name:['Nysa of Latium','拉丁姆的妮萨'],faction:'senate',birthYear:-80,location:'roma',sex:'female'});
   state.world.characters[first].spouse=second;state.world.characters[second].spouse=first;coupleIds=[first,second];
   state.world.dynasties.marriages.push({a:first,b:second,reportedNames:[[...state.world.dynasties.catalog[first].name],[...state.world.dynasties.catalog[second].name]],year:state.year,month:state.month,simulated:true});
  }else{
   honoreeId=createFictionalPerson(state,{name:['Lost Roman spouse','已故罗马配偶'],faction:'senate',birthYear:-81,location:'roma',sex:'female'});
   host.spouse=honoreeId;state.world.characters[honoreeId].spouse=host.id;
   Object.assign(state.world.characters[honoreeId],{alive:false,health:'deceased',deathYear:state.year,deathMonth:state.month});
  }
  initializeCursus(state).contacts.push({actor:'caesar',target:'senate',id:'pompey',status:'open',trust:35,nameSnapshot:['Pompey','庞培'],relationship:{trust:35}});
  advanceMail(state);let letter=state.mail.messages.find(row=>row.context?.foreign===true);
  assert.equal(letter.context.gatheringKind,kind);
  if(kind==='wedding')assert.deepEqual(letter.context.courtGuests.slice(0,2).map(row=>row.id),coupleIds);
  else{assert.equal(letter.context.honoreeId,honoreeId);assert.match(letter.subject[0],/Lost Roman spouse/)}
  at(state,letter.arrival);advanceMail(state);
  const choice=change==='private'?'private_meeting':'representative';
  assert.equal(replyToLetter(state,letter.id,choice,{},change==='private'?{}:{representativeId:'lepidus'}).ok,true);
  const event=state.mail.events.find(row=>row.letterId===letter.id),participant=event.participantId;
  state.world.characters[participant].location='roma';
  state=upgradeSave(structuredClone(state));letter=state.mail.messages.find(row=>row.id===letter.id);
  if(change==='absent')state.world.characters[coupleIds[1]].location='syria';
  if(change==='changed'){state.world.characters.pompey.spouse=null;state.world.characters[honoreeId].spouse=null}
  at(state,letter.context.date);advanceMail(state);
  const resolved=state.mail.events.find(row=>row.letterId===letter.id),visible=visibleGatherings(state)[0];
  assert.equal(resolved.status,'held');
  assert.equal(resolved.completedFamilyOccasion,change==='held'?kind:null);
  assert.equal(visible.completedFamilyOccasion,change==='held'?kind:null);
  const contact=state.world.cursus.contacts.find(row=>row.id==='pompey');
  if(kind==='wedding'){
   assert.equal(contact.relationship.familiarity,change==='held'?50:48);
   assert.equal(state.world.personalRelations[[coupleIds[0],participant].sort().join(':')]?.respect,change==='held'?1:undefined);
  }else{
   assert.equal(contact.relationship.respect,change==='held'?42:41);
   assert.equal(visible.honoreeName[0],'Lost Roman spouse');
  }
 }
});

test('a player provincial visit needs the named administrator at the appointed theater',()=>{
 for(const change of ['held','dismissed','private']){
  let state=newGame('caesar');state.wars=[];state.year=-49;state.month=6;
  initializeOffices(state);state.world.localGovernors.roma={faction:'senate',person:'cicero'};
  initializeCursus(state).contacts.push({actor:'caesar',target:'senate',id:'cicero',status:'open',trust:35,nameSnapshot:['Marcus Tullius Cicero','马库斯·图利乌斯·西塞罗'],relationship:{trust:35}});
  advanceMail(state);let letter=state.mail.messages.find(row=>row.context?.foreign===true);
  assert.equal(letter.senderId,'cicero');assert.equal(letter.context.gatheringKind,'provincial_visit');assert.equal(letter.context.region,'roma');
  at(state,letter.arrival);advanceMail(state);
  const choice=change==='private'?'private_meeting':'representative';
  assert.equal(replyToLetter(state,letter.id,choice,{},change==='private'?{}:{representativeId:'lepidus'}).ok,true);
  const participant=state.mail.events.find(row=>row.letterId===letter.id).participantId;
  state.world.characters[participant].location='roma';state=upgradeSave(structuredClone(state));letter=state.mail.messages.find(row=>row.id===letter.id);
  if(change==='dismissed')delete state.world.localGovernors.roma;
  at(state,letter.context.date);advanceMail(state);
  const event=state.mail.events.find(row=>row.letterId===letter.id),visible=visibleGatherings(state)[0];
  assert.equal(event.status,'held');assert.equal(event.completedProvincialVisit,change==='held');
  assert.equal(visible.completedProvincialVisit,change==='held');
  assert.equal(state.world.personalRelations[[participant,'cicero'].sort().join(':')].professional,change==='held'?2:undefined);
  assert.equal(state.world.cursus.contacts.find(row=>row.id==='cicero').relationship.professional,change==='held'?22:undefined);
 }
});

test('only announced court guests physically present meet the delegate, and their names survive a save',()=>{
 let {state,letter}=invited();
 const announced=structuredClone(letter.context.courtGuests),absent=announced[0];
 assert.ok(announced.length>=2);
 assert.equal(replyToLetter(state,letter.id,'representative',{},{representativeId:'lepidus'}).ok,true);
 const eventId='invitation:'+letter.id;
 state.world.characters[absent.id].location='egyptUpper';
 const trip=startPersonTravel(state,'lepidus','egypt',{purpose:'diplomatic'});assert.equal(trip.ok,true);
 for(let i=0;i<trip.months;i++)advancePersonalDiplomacy(state);
 state=upgradeSave(structuredClone(state));letter=state.mail.messages.find(m=>m.id===letter.id);
 assert.deepEqual(letter.context.courtGuests,announced);
 at(state,letter.context.date);advanceMail(state);
 const event=state.mail.events.find(e=>e.id===eventId),visible=visibleGatherings(state)[0];
 assert.equal(event.status,'held');assert.ok(!event.attendedCourtGuests.includes(absent.id));
 assert.deepEqual(new Set(event.attendedCourtGuests),new Set(announced.slice(1).map(row=>row.id)));
 const contacts=state.meetings.filter(m=>m.sourceEvent===eventId);
 assert.deepEqual(new Set(contacts.map(m=>m.target)),new Set(['cleopatra',...announced.slice(1).map(row=>row.id)]));
 assert.ok(contacts.every(m=>m.status==='met'&&m.person==='lepidus'&&m.location==='egypt'&&m.contactCredit===1));
 const networks=state.world.cursus.networks.lepidus||[];
 assert.deepEqual(new Set(networks),new Set(contacts.map(m=>m.target)),'only people met enter the delegate network');
 assert.equal(knownForeignOfficial(state,'egypt',absent.id),false);
 assert.equal(contactOfficial(state,'egypt',absent.id,'introduction').reason,'unknown');
 const metGuest=announced[1];
 assert.equal(knownForeignOfficial(state,'egypt',metGuest.id),true);
 assert.deepEqual(reportedOfficialName(state,'egypt',metGuest.id),metGuest.name);
 assert.deepEqual(officialKnowledge(state,'egypt',metGuest.id).observed,{year:state.year,month:state.month});
 const treasury=state.factions.caesar.treasury;
 assert.deepEqual(contactOfficial(state,'egypt',metGuest.id,'introduction'),{ok:true,cost:5,months:2});
 assert.equal(state.factions.caesar.treasury,treasury-5);
 assert.equal(state.world.cursus.contacts.at(-1).status,'pending','an introduction still needs a reply');
 assert.equal(requestRecommendation(state,'lepidus').ok,true,'a delegate may request a separate paid referral');
 assert.equal(state.factions.caesar.treasury,treasury-9);
 assert.equal(state.world.cursus.recommendations.at(-1).status,'pending');
 assert.equal(personalDiplomaticCredit(state,'caesar','egypt'),1);
 assert.equal(visibleSocialLinks(state).filter(link=>link.kind==='contact'&&link.from==='lepidus').length,contacts.length);
 assert.deepEqual(visiblePersonName(state,'caesar',announced[1].id),announced[1].name);
 assert.equal(state.world.personalRelations[[absent.id,'lepidus'].sort().join(':')]?.meetings,undefined);
 for(const id of event.attendedCourtGuests)assert.equal(state.world.personalRelations[[id,'lepidus'].sort().join(':')].meetings,1);
 assert.equal(visible.courtGuests.find(row=>row.id===absent.id).attended,false);
 assert.ok(visible.courtGuests.filter(row=>row.attended).length===announced.length-1);
 const followup=state.mail.messages.find(m=>m.context?.kind==='invitation_result'&&m.threadId===letter.threadId);
 assert.ok(followup);assert.ok(!followup.body[0].includes(absent.name[0]));
 for(const row of announced.slice(1))assert.ok(followup.body[0].includes(row.name[0]));
 advanceMailReports(state);assert.equal(state.mail.messages.filter(m=>m.context?.kind==='personal_audience_result').length,0,'the gathering already has its own follow-up');
 advanceMail(state);assert.equal(state.world.personalRelations[[announced[1].id,'lepidus'].sort().join(':')].meetings,1);
 state=upgradeSave(structuredClone(state));state.world.dynasties.catalog[announced[1].id].name=['Later private name','后来的秘密姓名'];
 assert.deepEqual(visiblePersonName(state,'caesar',announced[1].id),announced[1].name,'a later hidden name cannot rewrite the observed encounter');
 assert.deepEqual(reportedOfficialName(state,'egypt',announced[1].id),announced[1].name,'a saved encounter keeps its reported name');
 at(state,event.date+37);assert.equal(personalDiplomaticCredit(state,'caesar','egypt'),0,'the diplomatic access bonus expires');
});

test('a delegate can travel by the normal route and a completed gathering affects both contacts and diplomacy',()=>{
 let {state,letter}=invited();
 assert.ok(gatheringPlan(state,letter).candidates.includes('lepidus'));
 assert.equal(replyToLetter(state,letter.id,'representative',{},{representativeId:'lepidus'}).ok,true);
 const reply=state.mail.messages.find(m=>m.context?.replyTo===letter.id);reply.courierRisk=0;
 const eventId='invitation:'+letter.id,date=letter.context.date,trip=startPersonTravel(state,'lepidus','egypt',{purpose:'diplomatic'});
 assert.equal(trip.ok,true);assert.ok(trip.months<date-(state.year*12+state.month));
 for(let i=0;i<trip.months;i++)advancePersonalDiplomacy(state);
 assert.equal(state.world.characters.lepidus.location,'egypt');assert.equal(state.world.characters.lepidus.travel,undefined);
 state=upgradeSave(structuredClone(state));letter=state.mail.messages.find(m=>m.id===letter.id);
 const prior=structuredClone(state.world.cursus.contacts.find(c=>c.id==='cleopatra'));
 const arrivedReply=state.mail.messages.find(m=>m.context?.replyTo===letter.id);
 at(state,arrivedReply.arrival);advanceMail(state);assert.equal(arrivedReply.delivery,'received');
 at(state,date);advanceMail(state);
 const event=state.mail.events.find(e=>e.id===eventId),bond=state.world.personalRelations['cleopatra:lepidus'];
 assert.equal(event.status,'held');assert.equal(bond.meetings,1);assert.equal(bond.trust,1);
 const promise=state.world.legend.evidence.find(e=>e.reference===`gathering:${eventId}:promise`);
 assert.equal(promise?.characterId,'lepidus');assert.equal(promise.kind,'kept_commitment');
 assert.deepEqual(new Set(promise.knownBy),new Set(['caesar','egypt']));
 advanceMail(state);assert.equal(state.world.legend.evidence.filter(e=>e.reference===promise.reference).length,1);
 advanceLegend(state);assert.equal(earnedEpithets(state,'lepidus').some(e=>e.key==='reliable'),false);
 assert.equal(state.relations['caesar:egypt'],2);assert.equal(state.world.cursus.contacts.find(c=>c.id==='cleopatra').trust,37);
 const contact=state.world.cursus.contacts.find(c=>c.id==='cleopatra');
 assert.equal(contact.relationship.familiarity,(prior.relationship.familiarity??prior.trust+10)+3);
 assert.equal(contact.relationship.respect,(prior.relationship.respect??40)+1);
 assert.equal(contact.relationship.diplomaticSympathy,6);
 assert.ok(cooperationReplyChance(contact.relationship,'diplomatic',50)>cooperationReplyChance({...contact.relationship,diplomaticSympathy:0},'diplomatic',50));
 assert.deepEqual(visibleContactExperiences(state).filter(row=>row.id==='cleopatra').map(row=>[row.sympathy,row.strain]),[[6,0]]);
 assert.equal(politicalMemoryAdjustment(state,'egypt','caesar'),2+1-(date-arrivedReply.arrival)/120);
 assert.equal(personalMemoryAdjustment(state,'lepidus','egypt'),2+event.attendedCourtGuests.length);
 state.relations['caesar:egypt']=8;
 const withoutMemory=structuredClone(state);withoutMemory.world.politicalMemories=[];
 assert.equal(checkAgreement(withoutMemory,'caesar','egypt','trade',{recipientReview:true,credentials:{credibility:100}}).ok,false);
 assert.equal(checkAgreement(state,'caesar','egypt','trade',{recipientReview:true,credentials:{credibility:100}}).ok,true,'a small remembered encounter can matter near a treaty threshold');
 assert.ok(state.mail.messages.some(m=>m.context?.kind==='invitation_result'&&m.body[0].includes('relations improved')));
});

test('a private meeting changes reported alignment when the host and ruler meet',()=>{
 const {state,letter}=invited();assert.equal(replyToLetter(state,letter.id,'private_meeting',{}).ok,true);
 const contact=state.world.cursus.contacts.find(c=>c.id==='cleopatra'),before=contact.relationship.alignment??30;
 state.world.characters.caesar.location='egypt';state.armies.find(a=>a.characterId==='caesar').region='egypt';
 at(state,letter.context.date);advanceMail(state);
 assert.equal(state.mail.events.at(-1).status,'held');
 assert.equal(contact.relationship.alignment,before+2);
 assert.deepEqual(state.meetings.filter(m=>m.sourceEvent===state.mail.events.at(-1).id).map(m=>m.target),['cleopatra'],'a private conversation creates no other guest contact');
 assert.deepEqual(state.world.cursus.networks.caesar?.filter(id=>id==='cleopatra'),['cleopatra']);
 assert.ok(!(state.world.cursus.networks.caesar||[]).some(id=>letter.context.courtGuests.some(row=>row.id===id)));
});

test('a private visit replaces public activities and cannot report the attendance of other guests',()=>{
 for(const year of [-50,-52,-53,-54,-55]){
  const {state,letter}=invited(year);
  assert.ok(letter.context.courtGuests.length);
  assert.ok(replyToLetter(state,letter.id,'private_meeting',{}).ok);
  state.world.characters.caesar.location='egypt';
  state.armies.find(a=>a.characterId==='caesar').region='egypt';
  at(state,letter.context.date);advanceMail(state);
  const event=state.mail.events.find(row=>row.letterId===letter.id);
  assert.equal(event.status,'held');
  assert.deepEqual(event.attendedCourtGuests,[]);
  const report=state.world.cursus.contacts.find(c=>c.id==='cleopatra').relationship;
  assert.equal(report.alignment,32);
  assert.equal(report.familiarity,48);
  assert.equal(report.respect,41);
  assert.equal(report.professional,undefined);
  assert.ok(!(state.world.legend?.evidence||[]).some(row=>row.reference?.startsWith(`gathering:${event.id}:`)&&row.kind==='scholarship'));
  // A pre-fix save can have a stale attendance list even for a private audience.
  event.attendedCourtGuests=event.courtGuests.map(row=>row.id);
  assert.deepEqual(visibleGatherings(state).find(row=>row.id===event.id).courtGuests,[]);
 }
});

test('a Theban festival requires the announced officiant, local authority and a funded public meal',()=>{
 for(const scenario of ['held','departed','replaced','unfunded','occupation','private','missed']){
  let s=newGame('caesar');s.year=-46;s.month=6;s.wars=[];
  s.world.characters.cleopatra.location='egyptUpper';
  initializeCursus(s).contacts.push({actor:'caesar',target:'egypt',id:'cleopatra',status:'open',trust:35,relationship:{trust:35}});
  advanceMail(s);
  const letter=s.mail.messages.find(m=>m.context?.gatheringKind==='religious_festival');
  assert.ok(letter);assert.match(letter.subject[0],/Theban temple network/);
  const {officiantId,institutionId}=letter.context.festival;
  assert.equal(letter.context.courtGuests[0].id,officiantId);
  at(s,letter.arrival);advanceMail(s);
  assert.ok(replyToLetter(s,letter.id,scenario==='private'?'private_meeting':'representative',{},{representativeId:'lepidus'}).ok);
  s=upgradeSave(structuredClone(s));
  const event=s.mail.events.find(row=>row.letterId===letter.id);
  const o=s.world.religiousInstitutions.find(row=>row.id===institutionId),region=s.regions.find(row=>row.id===event.venue);
  if(scenario==='held'){
   const trip=startPersonTravel(s,event.participantId,event.venue,{purpose:'diplomatic'});
   assert.ok(trip.ok&&trip.months<=event.date-letter.arrival);
   for(let i=1;i<=trip.months;i++){at(s,letter.arrival+i);advancePersonalDiplomacy(s);advanceMail(s)}
   assert.equal(s.world.characters[event.participantId].location,event.venue);
  }else if(scenario!=='missed')s.world.characters[event.participantId].location=event.venue;
  if(scenario==='departed')s.world.characters[officiantId].location='egypt';
  if(scenario==='replaced')o.leader=o.council[1];
  if(scenario==='unfunded')o.wealth=1;
  if(scenario==='occupation')region.owner='senate';
  const wealth=o.wealth,satisfaction=region.population.satisfaction;
  at(s,event.date);advanceMail(s);advanceMail(s);
  const held=scenario==='held',observed=!['private','missed'].includes(scenario);
  assert.equal(event.status,scenario==='missed'?'missed':'held',scenario);
  assert.equal(event.festivalHeld,observed?held:undefined,scenario);
  assert.equal(o.wealth,wealth-(held?2:0));assert.equal(o.relations.caesar||0,held?2:0);
  assert.equal(region.population.satisfaction,satisfaction+Number(held));
  assert.equal(o.history.filter(row=>row.festivalId===event.id).length,Number(held));
  const report=s.mail.messages.find(row=>row.threadId===letter.threadId&&row.context?.kind==='invitation_result');
  if(observed)assert.match(report.body[0],held?/officiant led/:/meal were cancelled/);
  else assert.doesNotMatch(report.body[0],/officiant|meal/);
  o.wealth=20;o.leader=o.council[0];
  assert.equal(visibleGatherings(upgradeSave(structuredClone(s))).find(e=>e.id===event.id).festivalHeld,event.festivalHeld);
 }
});

test('military introductions depend on a stationary host army at the time of the visit',()=>{
 for(const situation of ['present','departed','marching','disbanded']){
  const {state,letter}=invited(-55);
  assert.equal(letter.context.gatheringKind,'military_ceremony');
  assert.ok(replyToLetter(state,letter.id,'representative',{},{representativeId:'lepidus'}).ok);
  state.world.characters.lepidus.location='egypt';
  const army=state.armies.find(unit=>unit.id==='egyptguard');
  if(situation==='departed')army.region='egyptUpper';
  if(situation==='marching')army.move={to:'egyptUpper',remaining:2};
  if(situation==='disbanded')army.men=0;
  at(state,letter.context.date);advanceMail(state);
  const event=state.mail.events.find(row=>row.letterId===letter.id);
  const held=situation==='present';
  assert.equal(event.status,'held');
  assert.equal(event.militaryCeremonyHeld,held);
  const report=state.world.cursus.contacts.find(c=>c.id==='cleopatra').relationship;
  assert.equal(report.respect,held?43:41);
  assert.equal(report.professional,held?22:undefined);
  const result=state.mail.messages.find(row=>row.threadId===letter.threadId&&row.context?.kind==='invitation_result');
  assert.match(result.body[0],held?/Military introductions took place/:/military ceremony was cancelled/);
  army.region='egypt';army.move=null;army.men=4700;
  const restored=upgradeSave(structuredClone(state));
  assert.equal(visibleGatherings(restored).find(row=>row.id===event.id).militaryCeremonyHeld,held);
 }
});

test('a held scholarly gathering improves professional cooperation',()=>{
 const {state,letter}=invited(-50);
 assert.match(letter.context.activity[0],/Scholarly/);
 assert.equal(replyToLetter(state,letter.id,'representative',{},{representativeId:'lepidus'}).ok,true);
 const trip=startPersonTravel(state,'lepidus','egypt',{purpose:'diplomatic'});assert.equal(trip.ok,true);
 for(let i=0;i<trip.months;i++)advancePersonalDiplomacy(state);
 const contact=state.world.cursus.contacts.find(c=>c.id==='cleopatra'),before=contact.relationship.professional??20;
 at(state,letter.context.date);advanceMail(state);
 assert.equal(state.mail.events.at(-1).status,'held');
 assert.equal(contact.relationship.professional,before+2);
 const evidence=state.world.legend.evidence.filter(e=>e.reference?.startsWith(`gathering:invitation:${letter.id}:`));
 assert.equal(evidence.length,2);
 assert.deepEqual(new Set(evidence.map(e=>e.characterId)),new Set(['cleopatra','lepidus']));
 assert.ok(evidence.every(e=>e.kind==='scholarship'&&e.public&&e.knownBy.includes('caesar')&&e.knownBy.includes('egypt')));
 advanceMail(state);assert.equal(state.world.legend.evidence.filter(e=>e.reference?.startsWith(`gathering:invitation:${letter.id}:`)).length,2);
 advanceLegend(state);assert.equal(earnedEpithets(state,'lepidus').some(e=>e.key==='scholar'),false,'one observed exchange does not create a reputation');
 assert.equal(upgradeSave(structuredClone(state)).world.legend.evidence.filter(e=>e.reference?.startsWith(`gathering:invitation:${letter.id}:`)).length,2);
});

test('a merchant audience names a real merchant and improves professional cooperation only when held',()=>{
 const fallback=invited(-51);assert.equal(fallback.letter.context.gatheringKind,'court_supper','no named merchant means no invented merchant audience');
 let {state,letter}=invited(-51,{merchant:true});
 assert.equal(letter.context.gatheringKind,'merchant_audience');
 const merchantId=state.markets.merchants.egypt[0];
 assert.ok(letter.context.courtGuests.some(row=>row.id===merchantId));
 assert.match(letter.body[0],/Nefru the Trader.*Trade discussion with a named merchant/);
 assert.equal(replyToLetter(state,letter.id,'representative',{},{representativeId:'lepidus'}).ok,true);
 const trip=startPersonTravel(state,'lepidus','egypt',{purpose:'diplomatic'});assert.equal(trip.ok,true);
 for(let i=0;i<trip.months;i++)advancePersonalDiplomacy(state);
 const contact=state.world.cursus.contacts.find(c=>c.id==='cleopatra'),before=contact.relationship.professional??20;
 at(state,letter.context.date);advanceMail(state);
 const event=state.mail.events.find(e=>e.letterId===letter.id);
 assert.equal(event.status,'held');assert.equal(event.gatheringKind,'merchant_audience');
 assert.ok(event.attendedCourtGuests.includes(merchantId));
 assert.equal(event.tradeDiscussionHeld,true);
 assert.equal(contact.relationship.professional,before+4);
 assert.ok(state.meetings.some(m=>m.sourceEvent===event.id&&m.target===merchantId));
 state=upgradeSave(structuredClone(state));
 assert.equal(visibleGatherings(state)[0].gatheringKind,'merchant_audience');
 assert.equal(state.world.cursus.contacts.find(c=>c.id==='cleopatra').relationship.professional,before+4);
 const missed=invited(-51,{merchant:true});assert.equal(replyToLetter(missed.state,missed.letter.id,'accept',{}).ok,true);
 at(missed.state,missed.letter.context.date);advanceMail(missed.state);
 assert.equal(missed.state.mail.events.find(e=>e.letterId===missed.letter.id).status,'missed');
 assert.equal(missed.state.world.cursus.contacts.find(c=>c.id==='cleopatra').relationship.professional??20,20);
 const departed=invited(-51,{merchant:true});
 assert.equal(replyToLetter(departed.state,departed.letter.id,'representative',{},{representativeId:'lepidus'}).ok,true);
 departed.state.world.characters.lepidus.location='egypt';
 departed.state.world.characters[departed.state.markets.merchants.egypt[0]].location='italy';
 at(departed.state,departed.letter.context.date);advanceMail(departed.state);
 assert.equal(departed.state.mail.events.find(e=>e.letterId===departed.letter.id).status,'held');
 assert.equal(departed.state.world.cursus.contacts.find(c=>c.id==='cleopatra').relationship.professional??20,20,'a merchant who left cannot grant trade cooperation');
 assert.equal(visibleGatherings(departed.state).find(row=>row.id==='invitation:'+departed.letter.id).tradeDiscussionHeld,false);
 const former=invited(-51,{merchant:true});
 const trader=former.state.markets.merchants.egypt[0];
 assert.ok(replyToLetter(former.state,former.letter.id,'representative',{},{representativeId:'lepidus'}).ok);
 former.state.world.characters.lepidus.location='egypt';
 former.state.world.characters[trader].profession='scholar';
 at(former.state,former.letter.context.date);advanceMail(former.state);
 const audience=former.state.mail.events.find(row=>row.letterId===former.letter.id);
 assert.ok(audience.attendedCourtGuests.includes(trader));
 assert.equal(audience.tradeDiscussionHeld,false,'an outdated merchant roster does not qualify a former trader');
 assert.equal(former.state.world.cursus.contacts.find(c=>c.id==='cleopatra').relationship.professional,undefined);
 const privateTalk=invited(-51,{merchant:true});
 assert.equal(replyToLetter(privateTalk.state,privateTalk.letter.id,'private_meeting',{}).ok,true);
 privateTalk.state.world.characters.caesar.location='egypt';
 at(privateTalk.state,privateTalk.letter.context.date);advanceMail(privateTalk.state);
 assert.equal(privateTalk.state.mail.events.find(e=>e.letterId===privateTalk.letter.id).status,'held');
 assert.equal(privateTalk.state.world.cursus.contacts.find(c=>c.id==='cleopatra').relationship.professional??20,20,'a private audience does not count as meeting the merchant');
});

test('family introductions name an attested adult relative and require actual public attendance',()=>{
 const {state,letter}=invited(-44);
 assert.equal(letter.context.gatheringKind,'family_introduction');
 assert.ok(letter.context.courtGuests.some(row=>row.id==='ptolemy'));
 assert.match(letter.body[0],/Ptolemy.*Introductions to named close relatives/);
 assert.equal(replyToLetter(state,letter.id,'representative',{},{representativeId:'lepidus'}).ok,true);
 state.world.characters.lepidus.location='egypt';
 const contact=state.world.cursus.contacts.find(c=>c.id==='cleopatra');
 at(state,letter.context.date);advanceMail(state);
 const event=state.mail.events.find(e=>e.letterId===letter.id);
 assert.equal(event.status,'held');assert.ok(event.introducedFamilyGuests.includes('ptolemy'));
 assert.equal(contact.relationship.obligation,2);
 assert.equal(contact.relationship.familyObligation,2);
 assert.equal(upgradeSave(structuredClone(state)).world.cursus.contacts.find(c=>c.id==='cleopatra').relationship.familyObligation,2);
 assert.ok(visibleGatherings(state)[0].introducedFamilyGuests.includes('ptolemy'));
 assert.deepEqual(upgradeSave(structuredClone(state)).mail.events.find(e=>e.id===event.id).introducedFamilyGuests,event.introducedFamilyGuests);
 for(const change of ['absent','private']){
  const next=invited(-44);
  assert.equal(replyToLetter(next.state,next.letter.id,change==='private'?'private_meeting':'representative',{},{representativeId:'lepidus'}).ok,true);
  const relative=next.state.world.characters.ptolemy;
  if(change==='absent')relative.location='egyptUpper';
  next.state.world.characters[change==='private'?'caesar':'lepidus'].location='egypt';
  at(next.state,next.letter.context.date);advanceMail(next.state);
  assert.equal(next.state.mail.events.find(e=>e.letterId===next.letter.id).status,'held');
  assert.deepEqual(next.state.mail.events.find(e=>e.letterId===next.letter.id).introducedFamilyGuests.filter(id=>id==='ptolemy'),[]);
  assert.equal(next.state.world.cursus.contacts.find(c=>c.id==='cleopatra').relationship.familyObligation,undefined);
  if(change==='private')assert.deepEqual(next.state.mail.events.find(e=>e.letterId===next.letter.id).introducedFamilyGuests,[]);
 }
});

test('a held court hunt changes respect while a missed hunt does not',()=>{
 const held=invited(-53);assert.equal(held.letter.context.gatheringKind,'court_hunt');
 assert.equal(replyToLetter(held.state,held.letter.id,'accept',{}).ok,true);
 held.state.world.characters.caesar.location='egypt';held.state.armies.find(a=>a.characterId==='caesar').region='egypt';
 at(held.state,held.letter.context.date);advanceMail(held.state);
 assert.equal(held.state.mail.events.find(e=>e.letterId===held.letter.id).status,'held');
 assert.equal(held.state.world.cursus.contacts.find(c=>c.id==='cleopatra').relationship.respect,44);
 const missed=invited(-53);assert.equal(replyToLetter(missed.state,missed.letter.id,'accept',{}).ok,true);
 at(missed.state,missed.letter.context.date);advanceMail(missed.state);
 assert.equal(missed.state.mail.events.find(e=>e.letterId===missed.letter.id).status,'missed');
 assert.equal(missed.state.world.cursus.contacts.find(c=>c.id==='cleopatra').relationship.respect,undefined);
});

test('a delivered foreign invitation can be accepted after the host dies, then resolves as missed',()=>{
 const {state,letter}=invited();state.world.characters.cleopatra.alive=false;
 assert.ok(gatheringPlan(state,letter));assert.equal(replyToLetter(state,letter.id,'accept',{}).ok,true);
 const event=state.mail.events.at(-1);at(state,event.date);advanceMail(state);assert.equal(event.status,'missed');
});

test('a missed scholarly gathering creates no public scholarship evidence',()=>{
 const {state,letter}=invited(-50);
 assert.equal(replyToLetter(state,letter.id,'accept',{}).ok,true);
 at(state,letter.context.date);advanceMail(state);
 assert.equal(state.mail.events.at(-1).status,'missed');
 assert.equal((state.world.legend?.evidence||[]).filter(e=>e.reference?.startsWith(`gathering:invitation:${letter.id}:`)).length,0);
});

test('three separately witnessed promises earn a local reliable reputation without making it universally known',()=>{
 let {state,letter}=invited();
 for(let visit=1;visit<=3;visit++){
  const answer=replyToLetter(state,letter.id,'accept',{});
  assert.equal(answer.ok,true,`visit ${visit}: ${answer.reason||'unknown'}`);
  const reply=state.mail.messages.find(m=>m.context?.replyTo===letter.id);reply.courierRisk=0;
  at(state,reply.arrival);advanceMail(state);assert.equal(reply.delivery,'received');
  // The named guest reaches the actual venue after the answer arrives.
  state.world.characters.caesar.location='egypt';state.world.characters.caesar.travel=null;
  state.armies.find(a=>a.characterId==='caesar').region='egypt';
  at(state,letter.context.date);advanceMail(state);
  assert.equal(state.mail.events.find(e=>e.letterId===letter.id).status,'held');
  advanceLegend(state);
  const evidence=state.world.legend.evidence.filter(e=>e.characterId==='caesar'&&e.kind==='kept_commitment');
  assert.equal(evidence.length,visit);
  const [signature]=agreementEndorsers(state,'caesar','egypt','trade');
  assert.equal(signature.visits.length,visit);
  assert.equal(endorsementCredit(state,{actor:'caesar',target:'egypt',type:'trade',sent:state,endorsement:signature}),[0,1,2,4][visit]);
  if(visit===3){
   const copy=structuredClone(state);
   const award=copy.world.legend.reputations.caesar.egypt.find(r=>r.key==='reliable');
   const duplicate=structuredClone(copy);
   duplicate.world.legend.reputations.caesar.egypt.find(r=>r.key==='reliable').support[1]=award.support[0];
   assert.equal(endorsementCredit(duplicate,{actor:'caesar',target:'egypt',type:'trade',sent:duplicate,endorsement:signature}),3);
   delete copy.world.legend.reputations.caesar.egypt;
   assert.equal(endorsementCredit(copy,{actor:'caesar',target:'egypt',type:'trade',sent:copy,endorsement:signature}),3);
   assert.equal(endorsementCredit(state,{actor:'caesar',target:'parthia',type:'trade',sent:state,endorsement:signature}),0);
  }
  assert.equal(earnedEpithets(state,'caesar','egypt').some(e=>e.key==='reliable'),visit===3);
  assert.equal(earnedEpithets(state,'caesar','parthia').some(e=>e.key==='reliable'),false);
  state=upgradeSave(structuredClone(state));
  if(visit===3)break;
  state.world.characters.caesar.location='cisalpine';
  state.armies.find(a=>a.characterId==='caesar').region='cisalpine';
  state.year+=1;state.month=6;advanceMail(state);
  letter=state.mail.messages.find(m=>m.context?.foreign===true&&m.context?.kind==='banquet'&&m.delivery==='traveling'&&m.context.date>state.year*12+state.month);
  assert.ok(letter,'a later year can bring a separate invitation');
  at(state,letter.arrival);advanceMail(state);
 }
 assert.match(legendName(state,'caesar','zh','egypt'),/守信者/);
 assert.equal(legendDossier(state,'caesar','egypt').principal?.support.length,3);
 assert.doesNotMatch(legendName(state,'caesar','zh','parthia'),/守信者/);
 assert.equal(upgradeSave(structuredClone(state)).world.legend.evidence.filter(e=>e.characterId==='caesar'&&e.kind==='kept_commitment').length,3);
});

test('an arrived guest without a delivered acceptance makes contact but cannot earn a kept-promise reputation',()=>{
 const {state,letter}=invited();
 assert.equal(replyToLetter(state,letter.id,'accept',{}).ok,true);
 const reply=state.mail.messages.find(m=>m.context?.replyTo===letter.id);reply.courierRisk=1;
 at(state,reply.arrival);advanceMail(state);assert.equal(reply.delivery,'lost');
 state.world.characters.caesar.location='egypt';state.armies.find(a=>a.characterId==='caesar').region='egypt';
 at(state,letter.context.date);advanceMail(state);
 assert.equal(state.mail.events.find(e=>e.letterId===letter.id).status,'held');
 assert.equal(state.world.legend.evidence.filter(e=>e.kind==='kept_commitment').length,0);
});

test('declining is remembered only if the return courier reaches the host, and the memory fades',()=>{
 let {state,letter}=invited();assert.equal(replyToLetter(state,letter.id,'decline',{}).ok,true);
 const reply=state.mail.messages.find(m=>m.context?.replyTo===letter.id);assert.match(reply.body[0],/cannot attend/);
 assert.equal(politicalMemoryAdjustment(state,'egypt','caesar'),0);
 reply.courierRisk=0;at(state,reply.arrival);advanceMail(state);
 assert.equal(reply.delivery,'received');assert.equal(politicalMemoryAdjustment(state,'egypt','caesar'),-1);
 advanceMail(state);assert.equal(state.world.politicalMemories.filter(m=>m.kind==='invitation_declined').length,1);
 state=upgradeSave(structuredClone(state));state.year+=10;
 assert.equal(politicalMemoryAdjustment(state,'egypt','caesar'),0);
 const lost=invited();assert.equal(replyToLetter(lost.state,lost.letter.id,'decline',{}).ok,true);
 const lostReply=lost.state.mail.messages.find(m=>m.context?.replyTo===lost.letter.id);lostReply.courierRisk=1;
 at(lost.state,lostReply.arrival);advanceMail(lost.state);
 assert.equal(lostReply.delivery,'lost');assert.equal(politicalMemoryAdjustment(lost.state,'egypt','caesar'),0);
});

test('an accepted but unattended foreign gathering becomes a remembered unmet commitment',()=>{
 let {state,letter}=invited();
 assert.equal(replyToLetter(state,letter.id,'accept',{}).ok,true);
 const reply=state.mail.messages.find(m=>m.context?.replyTo===letter.id);reply.courierRisk=0;
 at(state,reply.arrival);advanceMail(state);
 assert.equal(reply.delivery,'received');
 assert.equal(politicalMemoryAdjustment(state,'egypt','caesar'),1);
 at(state,letter.context.date);advanceMail(state);
 const event=state.mail.events.find(e=>e.letterId===letter.id);
 assert.equal(event.status,'missed');assert.equal(event.noShow,'guest');
 assert.equal((state.world.legend?.evidence||[]).filter(e=>e.kind==='kept_commitment').length,0);
 assert.ok(politicalMemoryAdjustment(state,'egypt','caesar')<-1);
 assert.equal(state.world.politicalMemories.filter(m=>m.kind==='unmet_gathering_commitment').length,1);
 const contact=state.world.cursus.contacts.find(c=>c.id==='cleopatra');
 assert.equal(contact.relationship.grievances,8);
 assert.equal(personalGrievance(state,'cleopatra','caesar'),8);
 assert.equal(personalGrievance(state,'caesar','cleopatra'),0);
 assert.ok(cooperationReplyChance(contact.relationship,'diplomatic',50)<cooperationReplyChance({...contact.relationship,grievances:0},'diplomatic',50));
 assert.deepEqual(visibleContactExperiences(state).filter(row=>row.id==='cleopatra').map(row=>[row.sympathy,row.strain]),[[0,8]]);
 advanceMail(state);assert.equal(state.world.politicalMemories.filter(m=>m.kind==='unmet_gathering_commitment').length,1);
 state=upgradeSave(structuredClone(state));
 assert.equal(state.mail.events.find(e=>e.letterId===letter.id).noShow,'guest');
 assert.ok(politicalMemoryAdjustment(state,'egypt','caesar')<-1);
 assert.equal(state.world.cursus.contacts.find(c=>c.id==='cleopatra').relationship.grievances,8);
 assert.equal(personalGrievance(state,'cleopatra','caesar'),8);
});

test('a lost acceptance, absent host, war, illness, duty, unfinished trip or blocked passage is not a broken promise',()=>{
 for(const cause of ['lost_reply','host_absent','war','ill','office','traveling','closed']){
  const {state,letter}=invited();
  assert.equal(replyToLetter(state,letter.id,'representative',{},{representativeId:'lepidus'}).ok,true);
  const reply=state.mail.messages.find(m=>m.context?.replyTo===letter.id);reply.courierRisk=cause==='lost_reply'?1:0;
  at(state,reply.arrival);advanceMail(state);
  if(cause==='host_absent')state.world.characters.cleopatra.location='egyptUpper';
  if(cause==='war')state.wars.push(['caesar','egypt']);
  if(cause==='ill')state.world.characters.lepidus.health='seriously_ill';
  if(cause==='office')initializeOffices(state).caesar.finance='lepidus';
  if(cause==='traveling')state.world.characters.lepidus.travel={destination:'egypt',legs:[{to:'egypt',months:12}],remaining:12,purpose:'diplomatic'};
  if(cause==='closed')state.borderPolicies.egypt.diplomatic='closed';
  at(state,letter.context.date);advanceMail(state);
  const event=state.mail.events.find(e=>e.letterId===letter.id);
  assert.equal(event.status,'missed',cause);
  assert.equal(event.noShow,undefined,cause);
  assert.equal((state.world.politicalMemories||[]).filter(m=>m.kind==='unmet_gathering_commitment').length,0,cause);
  assert.equal(state.world.cursus.contacts.find(c=>c.id==='cleopatra').relationship.grievances??0,0,cause);
  assert.equal(personalGrievance(state,'cleopatra','lepidus'),0,cause);
 }
});
