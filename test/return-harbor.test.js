import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,upgradeSave,army} from '../engine.js';
import {advanceNaval,finishArmyTransport,fleet,orderFleet,isPortBlockaded} from '../naval.js';
import {returningLegion as retreat} from '../tools/returning-legion.mjs';
function blockade(player='parthia'){
 const s=newGrandGame(player);s.seed=83;s.month=2;s.naval.pirates=[];
 const f=fleet(s,'senate-adriatic'),enemy=fleet(s,'caesar-adriatic');
 for(const v of [f,enemy])Object.assign(v,{zone:'tyrrhenian',port:null,reserve:false,mobilizing:0});
 orderFleet(s,'caesar',enemy.id,'blockade','t016');
 orderFleet(s,'senate',f.id,'return','t016');
 f.order.cargo=4;
 return upgradeSave(structuredClone(s));
}

test('a returning VIII takes the unreported route and stays aboard through saves',()=>{
 let s=retreat();
 for(const zone of ['african','western']){
  advanceNaval(s);
  const f=fleet(s,'caesar-adriatic'),a=army(s,'viii');
  assert.equal(f.zone,zone);
  assert.equal(f.order.targetPort,'narbo');
  assert.equal(f.order.armyId,a.id);
  assert.equal(a.move.to,'narbo');
  assert.equal(a.move.final,'narbo');
  assert.equal(a.move.transportFleetId,f.id);
  assert.equal(a.region,'t044');
  s.month++;s=upgradeSave(structuredClone(s));
 }
 advanceNaval(s);
 assert.equal(army(s,'viii').region,'narbo');
 assert.equal(army(s,'viii').move,null);
 assert.equal(fleet(s,'caesar-adriatic').port,'narbo');
});

test('an unseen fleet, an expired report or a neutral fleet does not redirect VIII',()=>{
 for(const age of [null,5,0]){
  const s=retreat(age);
  if(age===0)s.naval.intel.caesar.enemy.owner='egypt';
  Object.assign(fleet(s,'senate-adriatic'),{port:null,zone:'ionian'});
  advanceNaval(s);
  assert.equal(fleet(s,'caesar-adriatic').zone,'ionian');
 }
});

test('divert cargo to an open berth once, preserving a player order at a held port',()=>{
 for(const player of ['parthia','senate']){
  let s=blockade(player);s.factions.senate.food=65;
  assert.ok(isPortBlockaded(s,'t016'));
  advanceNaval(s);
  const returned=()=>s.naval.reports.filter(r=>r.kind==='supply-return'&&r.owner==='senate');
  if(player==='senate'){
   assert.equal(fleet(s,'senate-adriatic').order.cargo,4);
   assert.equal(returned().length,0);
   continue;
  }
  assert.equal(returned()[0].port,'t019');
  assert.equal(s.factions.senate.food,69);
  s.month++;s=upgradeSave(structuredClone(s));advanceNaval(s);
  assert.equal(returned().length,1);
 }
});

test('a longer return around a reported threat needs supplies through docking',()=>{
 for(const [stores,port] of [[39,'cisalpine'],[41,'t040']]){
  const s=retreat(),f=fleet(s,'caesar-adriatic');
  for(const r of s.regions)if(r.owner==='caesar'&&r.port&&!['cisalpine','t040'].includes(r.id))r.owner='egypt';
  f.supply=stores;
  advanceNaval(s);
  assert.equal(f.order.targetPort,port);
  assert.equal(army(s,'viii').move.final,port);
 }
});

test('after a port falls the automatic fallback skips a different blockaded berth',()=>{
 const s=blockade('senate'),f=fleet(s,'senate-adriatic');
 f.order.target=f.order.targetPort='t044';
 assert.ok(isPortBlockaded(s,'t016'));
 assert.equal(s.regions.find(r=>r.id==='t044').owner,'caesar');
 advanceNaval(s);
 assert.equal(f.port,'t019');
 assert.equal(s.naval.reports.find(r=>r.kind==='supply-return')?.cargo,4);
});

test('a repulsed landing keeps a usable return destination linked through reload',()=>{
 let s=blockade();
 const a=army(s,'italy'),f=fleet(s,'senate-adriatic');
 a.region='t016';
 a.move={sea:true,transportFleetId:f.id,to:'t044',remaining:0};
 f.order={kind:'transport',armyId:a.id,targetPort:'t044',path:[]};
 finishArmyTransport(s,a,{defeated:true});
 s=upgradeSave(structuredClone(s));
 const returned=army(s,'italy').move;
 assert.ok(returned.returning);
 assert.equal(returned.to,'t019');
 assert.equal(returned.final,returned.to);
 assert.equal(fleet(s,f.id).order.targetPort,returned.to);
});
