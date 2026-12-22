import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,moveArmy,upgradeSave} from '../engine.js';
import {advanceNaval,isPortBlockaded,orderFleet} from '../naval.js';

const reload=s=>upgradeSave(JSON.parse(JSON.stringify(s)));
function approach(){
 const s=newGrandGame('senate'),unit=s.armies.find(a=>a.id==='italy');
 unit.region='italiaS';unit.men=5200;
 s.regions.find(r=>r.id==='t075').owner='senate';
 assert.ok(moveArmy(s,unit.id,'t075').ok);
 advanceNaval(s);
 assert.equal(unit.move.transportReady,false);
 return reload(s);
}
function blockade(s){
 const enemy=s.naval.fleets.find(f=>f.id==='caesar-adriatic');
 enemy.reserve=false;enemy.mobilizing=0;enemy.ships={quinquereme:10,trireme:2};enemy.sailors=4000;enemy.hull=100;enemy.morale=95;enemy.supply=100;
 assert.ok(orderFleet(s,'caesar',enemy.id,'blockade','t075').ok);
 enemy.zone='adriatic';enemy.port=null;enemy.order.path=[];
 assert.ok(isPortBlockaded(s,'t075'));
 s.seed=83;
}
test('a blockade established during a troop crossing contests friendly docking after reload',()=>{
 const state=approach();blockade(state);
 const s=reload(state),unit=s.armies.find(a=>a.id==='italy'),convoy=s.naval.fleets.find(f=>f.id==='senate-adriatic');
 advanceNaval(s);
 assert.ok(s.naval.reports.some(r=>r.kind==='battle'&&r.participants.includes(convoy.id)));
 assert.notEqual(convoy.port,'t075');
 assert.notEqual(unit.move?.transportReady,true);
});
test('loading a ready convoy outside a blockaded friendly port cannot grant harbor access',()=>{
 const state=approach();advanceNaval(state);
 const ship=state.naval.fleets.find(f=>f.id==='senate-adriatic');
 assert.equal(ship.port,'t075');
 ship.port=null;
 blockade(state);
 const s=reload(state),unit=s.armies.find(a=>a.id==='italy'),convoy=s.naval.fleets.find(f=>f.id==='senate-adriatic');
 assert.equal(convoy.port,null);
 assert.equal(unit.move.transportReady,false);
 s.naval.fleets=s.naval.fleets.filter(f=>f.owner==='senate');
 advanceNaval(s);
 assert.equal(convoy.port,'t075');
 assert.equal(unit.move.transportReady,true);
});
test('a troop convoy that breaks a new blockade can dock in the same naval phase',()=>{
 const s=approach();blockade(s);
 const convoy=s.naval.fleets.find(f=>f.id==='senate-adriatic'),enemy=s.naval.fleets.find(f=>f.id==='caesar-adriatic');
 convoy.ships.quinquereme=12;convoy.sailors=5000;convoy.morale=100;
 enemy.ships={trireme:1};enemy.sailors=200;enemy.order.path=['adriatic'];enemy.zone='ionian';
 assert.equal(isPortBlockaded(s,'t075'),false);
 s.naval.fleets=[convoy,enemy];
 advanceNaval(s);
 assert.ok(s.naval.reports.some(r=>r.kind==='battle'&&r.winner==='senate'&&r.participants.includes(convoy.id)));
 assert.equal(isPortBlockaded(s,'t075'),false);
 assert.equal(convoy.port,'t075');
 assert.equal(s.armies.find(a=>a.id==='italy').move.transportReady,true);
});
