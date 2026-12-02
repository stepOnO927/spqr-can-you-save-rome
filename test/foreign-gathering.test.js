import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,upgradeSave} from '../engine.js';
import {advanceMail,gatheringPlan,receivedMail,replyToLetter} from '../epistulae.js';
import {advancePersonalDiplomacy,startPersonTravel} from '../personal-diplomacy.js';
import {visibleGatherings} from '../map-lab/social-network.js';
import {initializeCursus} from '../cursus-honorum.js';

const at=(state,index)=>{state.year=Math.floor((index-1)/12);state.month=index-state.year*12};
function invited(){
 const state=newGame('caesar');state.wars=[];state.month=6;
 initializeCursus(state);
 state.world.cursus.contacts.push({actor:'caesar',target:'egypt',id:'cleopatra',status:'open',trust:35,nameSnapshot:['Cleopatra','克娄巴特拉'],relationship:{trust:35}});
 advanceMail(state);
 const letter=state.mail.messages.find(m=>m.context?.foreign===true);
 assert.ok(letter,'an open named foreign contact sends a real invitation');
 assert.equal(letter.senderId,'cleopatra');assert.equal(letter.context.region,'egypt');
 assert.equal(letter.delivery,'traveling');
 at(state,letter.arrival);advanceMail(state);assert.ok(receivedMail(state).some(m=>m.id===letter.id));
 return {state,letter};
}

test('a foreign invitation has a fixed venue, date, guest and activity without exposing later host movement',()=>{
 const {state,letter}=invited(),date=letter.context.date;
 assert.ok(date>letter.arrival);assert.match(letter.body[0],/Cleopatra.*Caesar.*Alexandrian theater.*Guests:.*Activity:/);
 state.world.characters.cleopatra.location='egyptUpper';
 assert.deepEqual([gatheringPlan(state,letter).date,gatheringPlan(state,letter).venue],[date,'egypt']);
 assert.equal(replyToLetter(state,letter.id,'representative',{},{representativeId:'lepidus'}).ok,true);
 const event=state.mail.events.at(-1);assert.deepEqual([event.date,event.venue,event.hostFaction],[date,'egypt','egypt']);
 const visible=visibleGatherings(state);assert.equal(visible.length,1);assert.deepEqual(visible[0].activity,letter.context.activity);
 at(state,date);advanceMail(state);assert.equal(event.status,'missed');assert.equal(state.relations['caesar:egypt']||0,0);
});

test('a delegate can travel by the normal route and a completed gathering affects both contacts and diplomacy',()=>{
 let {state,letter}=invited();
 assert.ok(gatheringPlan(state,letter).candidates.includes('lepidus'));
 assert.equal(replyToLetter(state,letter.id,'representative',{},{representativeId:'lepidus'}).ok,true);
 const eventId='invitation:'+letter.id,date=letter.context.date,trip=startPersonTravel(state,'lepidus','egypt',{purpose:'diplomatic'});
 assert.equal(trip.ok,true);assert.ok(trip.months<date-(state.year*12+state.month));
 for(let i=0;i<trip.months;i++)advancePersonalDiplomacy(state);
 assert.equal(state.world.characters.lepidus.location,'egypt');assert.equal(state.world.characters.lepidus.travel,undefined);
 state=upgradeSave(structuredClone(state));letter=state.mail.messages.find(m=>m.id===letter.id);
 at(state,date);advanceMail(state);
 const event=state.mail.events.find(e=>e.id===eventId),bond=state.world.personalRelations['cleopatra:lepidus'];
 assert.equal(event.status,'held');assert.equal(bond.meetings,1);assert.equal(bond.trust,1);
 assert.equal(state.relations['caesar:egypt'],2);assert.equal(state.world.cursus.contacts.find(c=>c.id==='cleopatra').trust,37);
 assert.ok(state.mail.messages.some(m=>m.context?.kind==='invitation_result'&&m.body[0].includes('relations improved')));
});

test('a delivered foreign invitation can be accepted after the host dies, then resolves as missed',()=>{
 const {state,letter}=invited();state.world.characters.cleopatra.alive=false;
 assert.ok(gatheringPlan(state,letter));assert.equal(replyToLetter(state,letter.id,'accept',{}).ok,true);
 const event=state.mail.events.at(-1);at(state,event.date);advanceMail(state);assert.equal(event.status,'missed');
});
