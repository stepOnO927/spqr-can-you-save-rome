import test from 'node:test';
import assert from 'node:assert/strict';
import {advanceDevelopment} from '../development.js';
import {sellReserveGrain} from '../reserve-grain.js';
import {newGrandGame,aiTurn,nationalBudget,upgradeSave} from '../engine.js';
function retreat(){
 const s=newGrandGame('parthia'),f=s.factions.caesar,d=s.development.caesar;
 Object.assign(f,{treasury:-80,stability:58,food:110});
 d.knownIdeas.push('public-works');d.slots.economy[0]='public-works';
 for(const r of s.regions.filter(r=>r.owner==='caesar')){r.buildings=[];r.food=1}
 const fleet=s.naval.fleets.find(v=>v.owner==='caesar');
 Object.assign(fleet,{port:null,reserve:false,order:{kind:'return',targetPort:'narbo',path:['western']}});
 return s;
}

test('a returning fleet can draw on a real grain sale before low stability, without skipping the policy transition',()=>{
 const s=retreat(),f=s.factions.caesar;
 const legitimacy=f.legitimacy;
 assert.ok(nationalBudget(s,'caesar').foodNet>=0);
 aiTurn(s,'caesar');
 assert.deepEqual(f.lastGrainSale,{year:s.year,month:s.month,food:64,income:32});
 assert.equal(f.food,46);
 assert.equal(f.legitimacy,legitimacy-5);
 const saved=upgradeSave(JSON.parse(JSON.stringify(s))),d=saved.development.caesar;
 assert.equal(sellReserveGrain(saved,'caesar'),false);
 assert.deepEqual(d.adoption,{category:'economy',slot:0,ideaId:null,old:'public-works',remaining:3});
 for(let i=0;i<3;i++){
  assert.equal(d.slots.economy[0],'public-works');
  saved.month++;
  advanceDevelopment(saved,()=>{});
 }
 assert.equal(d.slots.economy[0],null);
 assert.ok(d.knownIdeas.includes('public-works'));
});

test('a return alone cannot force sales with thinning stores, falling production or no harbor',()=>{
 for(const condition of ['stores','harvest','adrift','idle','solvent']){
  const s=retreat(),fleet=s.naval.fleets.find(v=>v.owner==='caesar');
  if(condition==='stores')s.factions.caesar.food=89;
  if(condition==='harvest')for(const r of s.regions)r.food=0;
  if(condition==='adrift')fleet.order.targetPort=null;
  if(condition==='idle')fleet.order=null;
  if(condition==='solvent')s.factions.caesar.treasury=80;
  aiTurn(s,'caesar');
  assert.equal(s.factions.caesar.lastGrainSale,undefined,condition);
 }
});

test('the AI keeps public works for existing or pending infrastructure and leaves a solvent government alone',()=>{
 for(const condition of ['port','project','solvent']){
  const s=retreat(),r=s.regions.find(r=>r.owner==='caesar');
  if(condition==='port')r.buildings=['port'];
  if(condition==='project')r.construction={buildingId:'road',owner:'caesar',remaining:1};
  if(condition==='solvent')s.factions.caesar.treasury=80;
  aiTurn(s,'caesar');
  assert.notEqual(s.development.caesar.adoption?.old,'public-works',condition);
 }
});

test('a short return overdraft does not justify losing legitimacy when the fleet can lay up',()=>{
 for(const [addedTax,expected] of [[9,undefined],[6,'public-works']]){
  const s=retreat();
  s.regions.find(r=>r.id==='narbo').tax+=addedTax;
  const b=nationalBudget(s,'caesar');
  assert.ok(b.projectedNet<0);
  assert.equal(b.projectedNet+8<0,expected!==undefined);
  aiTurn(s,'caesar');
  assert.ok(s.factions.caesar.treasury<0);
  assert.equal(s.development.caesar.adoption?.old,expected);
 }
});
