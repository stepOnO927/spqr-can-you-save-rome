import assert from 'node:assert/strict';
import {newGrandGame,tick,recruit,moveArmy} from '../engine.js';
import {reserveFleet,mobilizeFleet,queueShip,orderFleet} from '../naval.js';

export function adriaticConvoy(seed=14){
 const s=newGrandGame('senate');
 s.seed=seed;
 assert.ok(reserveFleet(s,'senate','senate-adriatic').ok);
 assert.ok(queueShip(s,'senate','italiaS','light').ok);
 tick(s);tick(s);
 assert.ok(mobilizeFleet(s,'senate','senate-adriatic').ok);
 tick(s);tick(s);
 assert.ok(recruit(s,'italiaS'));
 const army=s.armies.at(-1);
 assert.ok(moveArmy(s,army.id,'epirus').ok);
 const escort=s.naval.fleets.find(f=>f.owner==='senate'&&f.port==='italiaS'&&f.ships.light);
 assert.ok(escort);
 return {s,escort:escort.id,convoy:army.move.transportFleetId,armyId:army.id};
}

// Controlled hostile sortie. No player stores, movement, weather or combat rolls are edited.
export function intercept(s){
 const enemy=s.naval.fleets.find(f=>f.id==='caesar-adriatic');
 enemy.reserve=false;enemy.mobilizing=0;
 assert.ok(orderFleet(s,'caesar',enemy.id,'intercept','adriatic').ok);
}
