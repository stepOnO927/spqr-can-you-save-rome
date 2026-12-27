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
