import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,upgradeSave,tick} from '../engine.js';
import {advanceNaval,orderFleet,seaRoute,fleetSpeed} from '../naval.js';

function setup({station=false,zone='aegean',age=0,upper=5,actual='western'}={}){
 const s=newGrandGame('caesar');
 s.month=5;
 const hunter=s.naval.fleets.find(f=>f.id==='senate-adriatic');
 const enemy=s.naval.fleets.find(f=>f.owner==='caesar');
 s.naval.fleets=[hunter,enemy];
 s.armies=s.armies.filter(a=>a.owner!=='senate');
 s.naval.routes=[];s.naval.voyages=[];
 Object.assign(s.factions.senate,{treasury:500,food:100});
 Object.assign(hunter,{ships:{trireme:4},sailors:720,port:null,zone:'adriatic'});
 Object.assign(enemy,{port:null,zone:actual});
 for(const pirate of s.naval.pirates){pirate.pressure=0;pirate.ships=0}
 if(station)assert.ok(orderFleet(s,'senate',hunter.id,'patrol','adriatic').ok);
 s.naval.intel.senate={[enemy.id]:{owner:'caesar',zone,year:s.year,month:s.month-age,source:'recon',range:[3,upper],confidence:'medium'}};
 return {s,hunter,enemy};
}

test('a quiet patrol can act on a reachable sighting, regardless of the actual hidden position',()=>{
 for(const actual of ['western','aegean']){
  const {s,hunter,enemy}=setup({station:true,actual,age:1});
  advanceNaval(s);
  assert.equal(hunter.order?.reportId,enemy.id);
  assert.equal(hunter.order?.target,'aegean');
  const saved=upgradeSave(JSON.parse(JSON.stringify(s)));
  saved.month++;
  advanceNaval(saved);
  const battle=saved.naval.reports.some(r=>r.kind==='battle'&&r.participants.includes(hunter.id)&&r.participants.includes(enemy.id));
  assert.equal(battle,actual==='aegean');
 }
});

test('lone pursuit must have a movement turn left before expiry and enough speed to arrive',()=>{
 for(const [zone,age,expected] of [['western',0,true],['western',1,false],['aegean',2,false],['biscay',0,false]]){
  const {s,hunter,enemy}=setup({zone,age,actual:'eastern'});
  const distance=seaRoute(hunter.zone,zone).length;
  assert.equal(distance<=fleetSpeed(hunter)*(2-age),expected);
  advanceNaval(s);
  assert.equal(hunter.order?.reportId===enemy.id,expected,zone+' age '+age);
 }
});

test('quiet patrol stays on station for an expired, excessive or unreachable contact',()=>{
 for(const options of [{age:2},{upper:10},{zone:'biscay'}]){
  const {s,hunter}=setup({...options,station:true});
  advanceNaval(s);
  assert.equal(hunter.order?.kind,'patrol');
 }
});

// A changed course can be too far even after an earlier legal order.
test('a corrected position beyond the remaining window ends AI pursuit before sailing',()=>{
 const {s,hunter,enemy}=setup();
 advanceNaval(s);
 assert.equal(hunter.order?.reportId,enemy.id);
 s.month++;
 s.naval.intel.senate[enemy.id].zone='biscay';
 advanceNaval(s);
 assert.equal(hunter.zone,'adriatic');
 assert.notEqual(hunter.order?.reportId,enemy.id);
});

test('a patrol still protecting shipping against local pirates does not abandon its post',()=>{
 const {s,hunter}=setup({station:true});
 s.naval.pirates.find(p=>p.zone==='adriatic').pressure=80;
 advanceNaval(s);
 assert.equal(hunter.order?.kind,'patrol');
});

test('a transport limits the whole patrol to one zone per turn while light ships can pursue farther',()=>{
 for(const [ships,sailors,expected] of [[{trireme:4,transport:1},790,false],[{light:4},260,true]]){
  const {s,hunter,enemy}=setup({station:true,zone:'aegean',age:1});
  Object.assign(hunter,{ships,sailors});
  advanceNaval(s);
  assert.equal(hunter.order?.reportId===enemy.id,expected);
  if(!expected)assert.equal(hunter.order.kind,'patrol');
 }
});

test('a patrol can intercept on the last valid month across the calendar era boundary',()=>{
 const {s,hunter,enemy}=setup({station:true,actual:'aegean'});
 s.year=1;s.month=1;
 Object.assign(s.naval.intel.senate[enemy.id],{year:-1,month:12});
 advanceNaval(s);
 assert.equal(hunter.order?.reportId,enemy.id);
 s.month=2;
 advanceNaval(s);
 assert.ok(s.naval.reports.some(r=>r.kind==='battle'&&r.participants.includes(hunter.id)));
});

test('a second quiet patrol does not duplicate a sighting already being pursued',()=>{
 const {s,hunter,enemy}=setup({station:true});
 const second=structuredClone(hunter);
 second.id='senate-watch';
 s.naval.fleets.push(second);
 advanceNaval(s);
 assert.equal(hunter.order?.reportId,enemy.id);
 assert.equal(second.order?.kind,'patrol');
});

test('a revised strength estimate can stop pursuit before the ships sail',()=>{
 const {s,hunter,enemy}=setup();
 advanceNaval(s);
 assert.equal(hunter.order?.reportId,enemy.id);
 s.month++;
 Object.assign(s.naval.intel.senate[enemy.id],{month:s.month,warshipRange:[7,10]});
 advanceNaval(s);
 assert.equal(hunter.zone,'adriatic');
 assert.notEqual(hunter.order?.reportId,enemy.id);
});

test('coordinated interception cannot count reinforcements a turn late',()=>{
 const {s,hunter,enemy}=setup({upper:9});
 const slower=structuredClone(hunter);
 slower.id='mixed-wing';
 slower.ships.transport=1;
 slower.sailors+=70;
 s.naval.fleets.push(slower);
 advanceNaval(s);
 for(const f of [hunter,slower])assert.notEqual(f.order?.reportId,enemy.id);
});

test('Standard Senate seed 211 can avoid contact by docking after reconnaissance',()=>{
 const opening=newGrandGame('senate');
 opening.seed=211;
 opening.difficulty='standard';
 const fleet='senate-adriatic';
 assert.ok(orderFleet(opening,'senate',fleet,'recon','adriatic').ok);
 assert.ok(orderFleet(opening,'senate','market-africa','freight','aegean-textiles').ok);
 tick(opening);
 assert.equal(opening.naval.fleets.find(f=>f.id==='caesar-adriatic').order?.kind,'patrol');
 for(const [kind,target] of [['return','epirus'],['patrol','adriatic']]){
  const s=upgradeSave(JSON.parse(JSON.stringify(opening)));
  assert.ok(orderFleet(s,'senate',fleet,kind,target).ok);
  tick(s);
  tick(s);
  const engaged=s.naval.reports.some(r=>r.kind==='battle'&&r.zone==='adriatic'&&
   r.participants.includes(fleet)&&r.participants.includes('caesar-adriatic'));
  assert.equal(engaged,kind==='patrol');
 }
});
