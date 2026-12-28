import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,startExpedition,startAdministration,tick,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {MARCH_POINTS} from '../march-geography.js';
import historical from '../historical-territories.js?v=world-main-merge-1';
import {sharedOutlineTheaters,theaterControlBadge} from '../map-lab/theater-control-badges.js';

test('shared historical outlines expose separate game theater anchors without revealing hidden control',()=>{
 const ids=sharedOutlineTheaters(historical,MARCH_POINTS);
 for(const id of ['cisalpine','italiaN','picenum','roma','italiaS','epirus','achaia','media'])assert.ok(ids.includes(id),id);
 assert.equal(ids.length,new Set(ids).size);
 const state=newGame('caesar');
 assert.equal(theaterControlBadge(state,'caesar','italiaN').owner,'senate');
 const media=state.regions.find(region=>region.id==='media');
 const report=theaterControlBadge(state,'caesar','media');
 media.owner='egypt';
 assert.deepEqual(theaterControlBadge(state,'caesar','media'),report,'a hidden change must not leak through a map badge');
});

test('Italian march resolves a field battle, occupied control and administration across a save',()=>{
 let state=newGame('caesar');
 const army=state.armies.find(unit=>unit.id==='xiii');
 army.men=16000;army.provisions=30;
 state.factions.caesar.treasury=500;state.factions.caesar.food=500;
 const italian=()=>state.regions.find(region=>region.id==='italiaN');
 const original=theaterControlBadge(state,'caesar','italiaN');
 assert.equal(original.owner,'senate');
 assert.equal(startExpedition(state,'xiii',['cisalpine','italiaN']).ok,true);
 tick(state);
 assert.ok(state.battles.some(battle=>battle.region==='italiaN'&&battle.attacker.owner==='caesar'&&battle.defender.owner==='senate'));
 assert.equal(italian().owner,'caesar');
 assert.equal(italian().legalSovereign,'senate');
 assert.equal(italian().administrativeStatus,'occupied');
 assert.equal(theaterControlBadge(state,'caesar','italiaN').owner,'caesar');
 assert.equal(theaterControlBadge(state,'caesar','roma').owner,'senate','other Italian theaters stay distinct');
 assert.equal(startAdministration(state,'italiaN').ok,true);
 state=upgradeSave(structuredClone(state));
 for(let month=0;month<3;month++)tick(state);
 assert.equal(italian().administrativeStatus,'administered');
 assert.equal(italian().legalSovereign,'senate');
 assert.equal(theaterControlBadge(state,'caesar','italiaN').owner,'caesar');
});
