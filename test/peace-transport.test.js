import test from 'node:test';
import assert from 'node:assert/strict';
import {diplomacy,army,region,tick,upgradeSave,cancelMarch,previewMarch} from '../engine.js';
import {adriaticConvoy} from '../tools/adriatic-convoy.mjs';
import {orderFleet,fleet} from '../naval.js';

function crossing(departed){
 const setup=adriaticConvoy(),{s,convoy,escort}=setup;
 assert.ok(orderFleet(s,'senate',escort,'screen',convoy).ok);
 if(departed)tick(s);
 s.wars.push(['egypt','senate']);
 s.factions.egypt.stability=30;
 return setup;
}
test('peace before sailing releases the convoy and its escort at the departure harbor',()=>{
 const {s,armyId,convoy,escort}=crossing(false);
 region(s,'epirus').owner='egypt';
 assert.ok(diplomacy(s,'senate','egypt','peace'));
 assert.equal(army(s,armyId).move,null);
 assert.equal(fleet(s,convoy).port,'italiaS');
 assert.equal(fleet(s,convoy).order,null);
 assert.equal(fleet(s,escort).order,null);
});
test('peace at sea returns survivors on their own ships through save and reload',()=>{
 const {s,armyId,convoy,escort}=crossing(true);
 const men=army(s,armyId).men;
 region(s,'epirus').owner='egypt';
 assert.ok(diplomacy(s,'senate','egypt','peace'));
 const restored=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.ok(army(restored,armyId).move.returning);
 assert.equal(fleet(restored,convoy).order.armyId,armyId);
 assert.equal(fleet(restored,convoy).order.kind,'return');
 assert.equal(cancelMarch(restored,armyId).ok,false);
 assert.equal(previewMarch(restored,armyId,'roma').ok,false);
 tick(restored);
 assert.equal(army(restored,armyId).men,men);
 assert.equal(army(restored,armyId).move,null);
 assert.equal(army(restored,armyId).region,'italiaS');
 assert.equal(fleet(restored,convoy).port,'italiaS');
 assert.equal(fleet(restored,escort).order,null);
});
test('a change of ownership at the departure port cannot teleport a friendly crossing',()=>{
 const {s,armyId,convoy}=crossing(true);
 region(s,'italiaS').owner='egypt';
 assert.ok(diplomacy(s,'senate','egypt','peace'));
 const a=army(s,armyId);
 assert.equal(a.move.transportFleetId,convoy);
 assert.equal(a.move.to,'epirus');
 for(let i=0;i<5&&a.move;i++)tick(s);
 assert.equal(a.region,'epirus');
 assert.equal(fleet(s,convoy).port,'epirus');
});
