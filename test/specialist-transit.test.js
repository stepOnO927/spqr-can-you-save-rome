import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,newGame,recruitFigure,upgradeSave,tick} from '../engine.js';
import {figureStatus,advanceFigures,scholarExpertise} from '../great-figures.js';
import {civilianRoute} from '../civilian-route.js';

const reload=s=>upgradeSave(JSON.parse(JSON.stringify(s)));
function invite(){
 const s=newGrandGame('egypt');
 s.relations['egypt:senate']=60;
 s.factions.egypt.treasury=300;
 s.seed=1;
 assert.ok(recruitFigure(s,'egypt','varro').pending);
 return s;
}
function accepted(){
 const s=invite();
 advanceFigures(s);
 assert.equal(s.greatFigures.journeys.length,1);
 assert.equal(s.factions.egypt.treasury,265);
 return s;
}

test('two candidates cannot draw two payments for one appointment while travelling',()=>{
 let s=newGrandGame('senate');
 s.world.characters.antony.faction='senate';
 const before=s.factions.senate.treasury;
 assert.ok(recruitFigure(s,'senate','labienus').ok);
 s=reload(s);
 assert.equal(recruitFigure(s,'senate','antony').reason,'reserved');
 assert.equal(s.factions.senate.treasury,before-20);
 assert.equal(s.greatFigures.journeys.length,1);
 advanceFigures(s);advanceFigures(s);
 assert.equal(s.greatFigures.assignments.senate.military,'labienus');
});

test('a pending foreign invitation reserves only its own court role',()=>{
 let s=newGrandGame('egypt');
 s.relations['egypt:senate']=60;
 s.factions.egypt.treasury=300;
 assert.ok(recruitFigure(s,'egypt','labienus').pending);
 s=reload(s);
 assert.equal(figureStatus(s,'egypt','antony').reason,'reserved');
 assert.ok(figureStatus(s,'caesar','antony').ok);
 assert.ok(figureStatus(s,'egypt','varro').ok);
 assert.equal(s.factions.egypt.treasury,295);
});

test('wartime civilian transit can still use the sending court’s own provinces',()=>{
 const s=newGame('senate');
 for(const r of s.regions)r.owner='senate';
 assert.ok(s.wars.some(w=>w.includes('senate')));
 assert.ok(civilianRoute(s,'hispaniaS','roma','senate').length>2);
});

test('a route closed before consent costs the courier fee alone',()=>{
 const s=invite();
 for(const r of s.regions)if(!['hispaniaS','egypt'].includes(r.id))r.owner='rebels';
 advanceFigures(s);
 assert.equal(s.factions.egypt.treasury,295);
 assert.equal(s.greatFigures.journeys.length,0);
 assert.equal(figureStatus(s,'egypt','varro').reason,'access');
});

test('foreign travel reroutes once, persists position and stops at war without granting expertise',()=>{
 let s=accepted();
 const blocked=s.greatFigures.journeys[0].route[1],messages=[];
 s.regions.find(r=>r.id===blocked).owner='rebels';
 advanceFigures(s,(en,zh)=>messages.push([en,zh]));
 const trip=s.greatFigures.journeys[0];
 assert.ok(!trip.route.includes(blocked));
 assert.notEqual(trip.currentRegion,'hispaniaS');
 s=reload(s);
 assert.equal(s.world.characters.varro.location,trip.currentRegion);
 s.wars.push(['senate','egypt']);
 advanceFigures(s,(en,zh)=>messages.push([en,zh]));
 assert.equal(messages.length,2);
 assert.match(messages[1][0],/War interrupted/);
 assert.match(messages[1][1],/双方开战/);
 assert.equal(s.greatFigures.journeys.length,0);
 assert.equal(s.world.characters.varro.specialistJourney,undefined);
 assert.equal(s.world.characters.varro.faction,'senate');
 assert.equal(s.factions.egypt.treasury,265);
 assert.equal(scholarExpertise(s,'egypt','material','grain-processing'),false);
});

test('a pre-route save resumes the countdown without a second payment or invitation',()=>{
 let s=accepted();
 const trip=s.greatFigures.journeys[0];
 for(const key of ['source','total','currentRegion','route'])delete trip[key];
 delete s.world.characters.varro.specialistJourney;
 trip.remaining=2;
 s=reload(s);
 advanceFigures(s);
 assert.equal(s.greatFigures.journeys[0].remaining,1);
 advanceFigures(s);
 assert.equal(s.greatFigures.assignments.egypt.scholar,'varro');
 assert.equal(s.factions.egypt.treasury,265);
});

test('monthly campaign grants only relevant research expertise after arrival',()=>{
 let s=invite();
 tick(s);
 const duration=s.greatFigures.journeys[0].remaining;
 for(let i=0;i<duration;i++){
  assert.equal(scholarExpertise(s,'egypt','material','grain-processing'),false);
  if(i===2)s=reload(s);
  tick(s);
 }
 assert.ok(scholarExpertise(s,'egypt','material','grain-processing'));
 assert.equal(scholarExpertise(s,'egypt','material','roadmaking'),false);
 assert.equal(s.world.characters.varro.location,'egypt');
});

import {appointOffice,dismissOffice} from '../office-system.js';
import {figureActive} from '../great-figures.js';
import {availableCommanders} from '../command-appointments.js';

test('an adviser cannot command in transit or give advice while holding another post',()=>{
 const s=newGrandGame('senate');
 const offer=recruitFigure(s,'senate','labienus');
 assert.ok(offer.ok);
 assert.equal(appointOffice(s,'finance','labienus').ok,false);
 const unit=s.armies.find(a=>a.owner==='senate'&&a.region==='roma');
 assert.ok(unit);
 assert.ok(!availableCommanders(s,unit.id).includes('labienus'));
 for(let i=0;i<offer.months;i++)advanceFigures(s);
 assert.ok(figureActive(s,'senate','military'));
 assert.ok(appointOffice(s,'finance','labienus').ok);
 assert.equal(figureActive(s,'senate','military'),false);
 assert.ok(dismissOffice(s,'finance').ok);
 assert.ok(figureActive(s,'senate','military'));
});

test('naval posts, including pending command, preclude a second paid adviser post',()=>{
 const s=newGrandGame('senate');
 s.naval.jobs.push({characterId:'varro'});
 assert.equal(figureStatus(s,'senate','varro').reason,'in-office');
 s.naval.jobs.pop();
 s.naval.fleets[0].pendingCommanderId='varro';
 assert.equal(figureStatus(s,'senate','varro').reason,'in-office');
});
