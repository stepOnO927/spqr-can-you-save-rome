import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,upgradeSave,tick} from '../engine.js';
import {advanceNaval,orderFleet,seaRoute,fleetSpeed,reportedTransportDanger} from '../naval.js';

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

function secondReport(s,enemy,changes={}){
 s.naval.intel.senate.wing={...s.naval.intel.senate[enemy.id],warshipRange:[1,3],...changes};
}

test('two contemporary sightings can deter a lone ship group without inspecting either hidden position',()=>{
 for(const actual of ['western','aegean']){
  const {s,hunter,enemy}=setup({station:true,actual});
  secondReport(s,enemy);
  advanceNaval(s);
  assert.equal(hunter.order?.kind,'patrol');
 }
});

test('a fresh second contact can abort an existing interception after reload',()=>{
 const {s,hunter,enemy}=setup();
 advanceNaval(s);
 assert.equal(hunter.order?.reportId,enemy.id);
 const restored=upgradeSave(JSON.parse(JSON.stringify(s)));
 restored.month++;
 secondReport(restored,enemy);
 advanceNaval(restored);
 const own=restored.naval.fleets.find(f=>f.id===hunter.id);
 assert.equal(own.zone,'adriatic');
 assert.notEqual(own.order?.kind,'intercept');
});

test('simultaneous sightings prompt a joint interception against the same report',()=>{
 const {s,hunter,enemy}=setup();
 secondReport(s,enemy);
 const partner={...structuredClone(hunter),id:'relief'};
 s.naval.fleets.push(partner);
 advanceNaval(s);
 assert.ok(hunter.order?.reportId);
 assert.equal(partner.order?.reportId,hunter.order.reportId);
});

test('reports in different months, different waters or from neutral fleets do not add to the same contact',()=>{
 for(const changes of [{month:4},{zone:'biscay'},{owner:'egypt'}]){
  const {s,hunter,enemy}=setup();
  secondReport(s,enemy,changes);
  advanceNaval(s);
  assert.equal(hunter.order?.reportId,enemy.id);
 }
});

test('two local reports affect a transport crossing without adding unrelated waters',()=>{
 const s=newGrandGame('senate'),unit=s.armies.find(a=>a.id==='italy');
 unit.region='italiaS';unit.men=1200;
 const destination=s.regions.find(r=>r.id==='epirus');
 const contact={owner:'caesar',zone:'adriatic',year:s.year,month:s.month,source:'recon',range:[7,12],warshipRange:[0,3]};
 s.naval.intel.senate={lead:contact,wing:{...contact,zone:'western'}};
 assert.equal(reportedTransportDanger(s,unit,destination),false);
 s.naval.intel.senate.wing.zone='adriatic';
 assert.equal(reportedTransportDanger(s,unit,destination),true);
});

test('a harbor sees only ships actually enforcing the blockade, not distant orders',()=>{
 const s=newGrandGame('senate');
 const lead=s.naval.fleets.find(f=>f.id==='senate-adriatic');
 const relief={...structuredClone(lead),id:'distant-wing',port:null,zone:'biscay',commanderId:null};
 s.naval.fleets.push(relief);
 for(const f of [lead,relief])assert.ok(orderFleet(s,'senate',f.id,'blockade','cisalpine').ok);
 advanceNaval(s);
 assert.notEqual(relief.zone,'adriatic');
 assert.equal(s.naval.intel.caesar[lead.id]?.source,'harbor');
 assert.equal(s.naval.intel.caesar[relief.id],undefined);
});

function crossingRisk(s,zone='aegean',upper=10,age=0){
 s.naval.intel.senate.barrier={owner:'caesar',zone,source:'recon',year:s.year,month:s.month-age,range:[1,upper],confidence:'medium'};
}

test('pursuit checks each monthly stopping point but not waters crossed before contact',()=>{
 for(const [zone,age,expected] of [['aegean',0,false],['aegean',3,true],['ionian',0,true]]){
  const {s,hunter,enemy}=setup({station:true,zone:'eastern'});
  crossingRisk(s,zone,10,age);
  advanceNaval(s);
  assert.equal(hunter.order?.reportId===enemy.id,expected,zone+' age '+age);
  if(!expected)assert.equal(hunter.order?.kind,'patrol');
 }
});

test('a new intermediate warning stops an existing two-month interception after reload',()=>{
 const {s,hunter,enemy}=setup({zone:'eastern'});
 advanceNaval(s);
 assert.equal(hunter.order?.reportId,enemy.id);
 s.month++;
 crossingRisk(s);
 const restored=upgradeSave(JSON.parse(JSON.stringify(s)));
 advanceNaval(restored);
 const lead=restored.naval.fleets.find(f=>f.id===hunter.id);
 assert.equal(lead.zone,'adriatic');
 assert.notEqual(lead.order?.reportId,enemy.id);
});

test('joint pursuit counts support at the intermediate stop before the final rendezvous',()=>{
 for(const partnerZone of ['euxine','ligurian'])for(const reversed of [false,true]){
  const {s,hunter,enemy}=setup({zone:'eastern',upper:9});
  const partner={...structuredClone(hunter),id:'reinforcement',zone:partnerZone};
  s.naval.fleets.push(partner);
  if(reversed)s.naval.fleets.reverse();
  advanceNaval(s);
  for(const f of [hunter,partner])assert.equal(f.order?.reportId,enemy.id);
  s.month++;
  crossingRisk(s);
  advanceNaval(s);
  if(partnerZone==='euxine'){
   for(const f of [hunter,partner]){
    assert.equal(f.zone,'aegean');
    assert.equal(f.order?.reportId,enemy.id);
   }
  }else{
   assert.equal(hunter.zone,'adriatic');
   assert.equal(partner.zone,'ligurian');
   for(const f of [hunter,partner])assert.notEqual(f.order?.reportId,enemy.id);
  }
 }
});
test('a human commander can accept reported risk and sail through the same waters',()=>{
 const {s,hunter,enemy}=setup({zone:'eastern'});
 s.player='senate';
 crossingRisk(s);
 assert.ok(orderFleet(s,'senate',hunter.id,'pursue',enemy.id).ok);
 s.month++;
 advanceNaval(s);
 assert.equal(hunter.zone,'aegean');
 assert.equal(hunter.order?.reportId,enemy.id);
});

test('two quiet patrols can combine against a fresh stronger contact without stripping an active station',()=>{
 for(const danger of [false,true]){
  const {s,hunter,enemy}=setup({station:true,zone:'eastern',upper:9});
  const wing={...structuredClone(hunter),id:'second-watch',zone:'euxine',order:null};
  s.naval.fleets.push(wing);
  assert.ok(orderFleet(s,'senate',wing.id,'patrol',wing.zone).ok);
  if(danger){
   const pirates=s.naval.pirates[0];pirates.zone=wing.zone;
   Object.assign(pirates,{pressure:35,ships:3});
  }
  advanceNaval(s);
  for(const f of [hunter,wing]){
   assert.equal(f.order?.kind,danger?'patrol':'intercept');
   if(!danger)assert.equal(f.order.reportId,enemy.id);
  }
 }
});

test('scouts observe the post-movement sea even when their target sails later in the roster',()=>{
 for(const arriving of [true,false])for(const reverse of [true,false]){
  const {s,hunter,enemy}=setup({actual:arriving?'ionian':'adriatic'});
  s.player='senate';s.seed=1;s.naval.intel={};
  hunter.ships={light:3};hunter.sailors=240;
  enemy.owner='egypt';
  assert.ok(orderFleet(s,'senate',hunter.id,'recon','adriatic').ok);
  assert.ok(orderFleet(s,'egypt',enemy.id,'patrol',arriving?'adriatic':'ionian').ok);
  if(reverse)s.naval.fleets.reverse();
  advanceNaval(s);
  assert.equal(enemy.zone,arriving?'adriatic':'ionian');
  assert.equal(s.naval.intel.senate?.[enemy.id]?.source,arriving?'recon':undefined);
 }
});

test('a funded light squadron searches before blockade and acts on the result after reload',()=>{
 for(const actual of ['adriatic','tyrrhenian']){
  let s=newGrandGame('senate');
  s.factions.caesar.treasury=250;s.seed=1;
  const visible=s.naval.fleets.find(f=>f.id==='senate-adriatic');
  visible.zone=actual;visible.port=null;
  for(const p of s.naval.pirates)p.pressure=0;
  const scout=()=>s.naval.fleets.find(f=>f.id==='caesar-adriatic');
  advanceNaval(s);
  assert.equal(scout().order.kind,'recon');
  assert.equal(scout().order.target,'adriatic');
  s=upgradeSave(structuredClone(s));s.month++;
  advanceNaval(s);
  s=upgradeSave(structuredClone(s));
  assert.deepEqual(scout().lastSweep,{zone:'adriatic',year:s.year,month:2});
  const report=s.naval.intel.caesar?.[visible.id];
  if(actual==='adriatic'){
   assert.ok(report&&report.range[0]<report.range[1]);
   assert.equal(scout().order.reportId,visible.id);
  }else{
   assert.equal(report,undefined);
   assert.equal(scout().order.kind,'blockade');
   scout().order=null;
   s.month++;advanceNaval(s);
   assert.equal(scout().order.kind,'blockade','an empty sweep must not trigger endless repeat searches');
  }
 }
});
