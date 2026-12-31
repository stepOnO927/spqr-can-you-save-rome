import test from 'node:test';
import assert from 'node:assert/strict';
import {sustainCampaign,peaceInterest,reserveEnvoy} from '../front.js';
const state=()=>({year:-49,month:2,difficulty:'expert',player:'senate',wars:[['caesar','senate']],
 front:{opened:-587,envoyReserve:{caesar:true}},regions:[{id:'roma',owner:'senate'}],
 factions:{caesar:{food:20,treasury:110,stability:50}},armies:[{owner:'caesar',men:5000,morale:60,region:'cisalpine'}]});
test('protect emergency money but permit affordable expert diplomacy',()=>{
 const s=state();assert.equal(reserveEnvoy(s,'caesar'),false);
 s.factions.caesar.treasury=45;assert.equal(reserveEnvoy(s,'caesar'),true);
});
test('an active Italian campaign has a finite window to reject early peace',()=>{
 const s=state();
 assert.equal(peaceInterest(s,'caesar','senate'),'contest');
 for(const change of [s=>s.year+=2,s=>s.armies[0].morale=25,s=>s.factions.caesar.food=2,s=>s.wars=[],s=>s.difficulty='hard']){
  const a=state();change(a);assert.equal(sustainCampaign(a,'caesar','senate'),false);
 }
});

import {pursueMandate} from '../front.js';
test('a solvent Rome command protects a live vote, but only in the Roman civil war',()=>{
 const s=state();s.year+=2;s.front.chamber={caesar:5,senate:3};
 s.regions=[{id:'roma',owner:'caesar'},{id:'picenum',owner:'caesar'}];s.armies[0].region='roma';
 assert.equal(pursueMandate(s,'caesar','senate'),true);
 assert.equal(pursueMandate(s,'caesar','egypt'),false);
 s.armies[0].move={to:'gaul'};assert.equal(pursueMandate(s,'caesar','senate'),false);
});

import {hireOutEscort,seekSettlement} from '../front.js';
test('escort consumes reservists, cannot erase deep arrears, and needs an escort or a safe home',()=>{
 const s=state(),f=s.factions.caesar;
 s.difficulty='standard';Object.assign(f,{food:1,treasury:-6,manpower:3000});
 assert.deepEqual(hireOutEscort(s,'caesar'),{food:2,treasury:2,manpower:1440});
 assert.equal(f.manpower,3000);hireOutEscort(s,'caesar',true);
 assert.deepEqual([f.food,f.treasury,f.manpower],[3,-4,1560]);
 f.manpower=4000;assert.equal(hireOutEscort(structuredClone(s),'caesar',true),null);
 s.month++;s.armies=[];assert.equal(hireOutEscort(s,'caesar'),null);
});
test('hard and expert remnants can earn an escort fee once per month from real reserves',()=>{
 for(const difficulty of ['hard','expert']){
  const s=state(),f=s.factions.caesar;
  s.difficulty=difficulty;
  Object.assign(f,{food:3,treasury:1,manpower:2640});
  const receipt=hireOutEscort(s,'caesar',true);
  assert.deepEqual(receipt,{food:2,treasury:2,manpower:1440});
  assert.deepEqual([f.food,f.treasury,f.manpower],[5,3,1200]);
  assert.equal(hireOutEscort(s,'caesar',true),null);
  s.month++;
  assert.equal(hireOutEscort(s,'caesar',true),null);
  f.manpower=3000;
  s.armies[0].siege={region:'roma'};
  assert.equal(hireOutEscort(s,'caesar',true),null);
 }
});
test('a threatened last post may sell escort labor before losing its payroll district',()=>{
 const s=state(),f=s.factions.caesar;
 Object.assign(f,{treasury:1,food:8,manpower:4000});
 s.regions.push({id:'cisalpine',owner:'caesar'},{id:'narbo',owner:'caesar'});
 assert.equal(hireOutEscort(s,'caesar'),null);
 s.regions.pop();s.wars=[];
 assert.equal(hireOutEscort(s,'caesar'),null);
 s.wars=[['caesar','senate']];
 assert.deepEqual(hireOutEscort(s,'caesar',true),{manpower:1440,treasury:4,food:0});
 assert.deepEqual([f.treasury,f.food,f.manpower],[5,8,2560]);
});
test('only old contested and politically exhausted commands seek a late settlement',()=>{
 const s=state();s.front.chamber={caesar:10,senate:11};s.factions.caesar.legitimacy=25;
 assert.equal(seekSettlement(s,'caesar','senate'),false);
 s.year+=16;assert.equal(seekSettlement(s,'caesar','senate'),true);
 s.front.chamber.candidate='senate';assert.equal(seekSettlement(s,'caesar','senate'),false);
});

import {internRemnant} from '../front.js';
test('a paid escort gets a chance to relieve the capital before internment, and captives are conserved',()=>{
 const s=state();s.difficulty='standard';s.front.captives=[];s.front.escortDate={caesar:-587};
 s.armies[0].men=900;s.factions.caesar.food=3;
 s.armies[0].move={to:'roma'};
 assert.equal(internRemnant(s,'caesar',()=>{}),false);
 delete s.armies[0].move;
 assert.equal(internRemnant(s,'caesar',()=>{}),true);
 assert.equal(s.armies.length,0);assert.equal(s.front.captives[0].count,900);
 assert.equal(internRemnant(s,'caesar',()=>{}),false);
});
