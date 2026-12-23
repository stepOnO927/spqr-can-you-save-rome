import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,region,aiTurn,upgradeSave} from '../engine.js';
import {advanceNaval,reportedTransportDanger} from '../naval.js';

function harbor(){
 const s=newGrandGame('caesar');
 for(const r of s.regions)r.owner='egypt';
 region(s,'italiaS').owner='senate';
 region(s,'t075').owner='caesar';
 s.armies=s.armies.filter(a=>a.id==='italy');
 s.armies[0].region='italiaS';
 s.naval.fleets=s.naval.fleets.filter(f=>f.id==='senate-adriatic');
 s.factions.senate.treasury=200;
 return s;
}

test('a garrison, trainee or pending reconnaissance cannot detain the Adriatic patrol',()=>{
 for(const change of [{aiGarrisonRegion:'italiaS'},{trainingRemaining:2},{reconPending:true}]){
  const s=harbor();
  Object.assign(s.armies[0],change);
  advanceNaval(s);
  assert.equal(s.naval.fleets[0].order?.kind,'patrol');
 }
});

test('one command reserves one lift and leaves a second squadron free to patrol',()=>{
 const s=harbor();
 s.naval.fleets.push({...structuredClone(s.naval.fleets[0]),id:'second'});
 advanceNaval(s);
 const [convoy,patrol]=s.naval.fleets;
 assert.equal(patrol.order?.kind,'patrol');
 assert.equal(convoy.order,null);
 aiTurn(s,'senate');
 assert.equal(s.armies[0].move.transportFleetId,convoy.id);
 assert.equal(convoy.order.armyId,'italy');
});

test('a dated naval contact changes both risk assessment and the actual convoy after reload',()=>{
 for(const upper of [0,2,7]){
  let s=harbor();
  s.naval.fleets.unshift({...structuredClone(s.naval.fleets[0]),id:'unescorted',ships:{transport:2},sailors:140});
  if(upper)s.naval.intel.senate={raider:{owner:'caesar',zone:'adriatic',year:s.year,month:s.month,source:'recon',range:[1,upper],confidence:'high'}};
  s=upgradeSave(JSON.parse(JSON.stringify(s)));
  const a=s.armies[0];
  assert.equal(reportedTransportDanger(s,a,region(s,'t075')),upper===7);
  aiTurn(s,'senate');
  assert.equal(a.move?.transportFleetId,upper===7?undefined:upper===2?'senate-adriatic':'unescorted');
 }
});

test('two waiting field commands can still embark separately at the same harbor',()=>{
 const s=harbor();
 s.naval.fleets.push({...structuredClone(s.naval.fleets[0]),id:'second'});
 s.armies.push({...structuredClone(s.armies[0]),id:'other'});
 advanceNaval(s);
 aiTurn(s,'senate');
 assert.deepEqual(s.armies.map(a=>a.move?.transportFleetId),['senate-adriatic','second']);
 assert.deepEqual(s.naval.fleets.map(f=>f.order?.armyId),['italy','other']);
});
