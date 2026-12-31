import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,tick,army,upgradeSave,moveArmy,aiTurn} from '../engine.js';

const reload=s=>upgradeSave(JSON.parse(JSON.stringify(s)));
function campaign(months){
 let s=newGrandGame('parthia');s.seed=2027;
 for(let i=0;i<months;i++)tick(s);
 return s;
}

test('both remnants regroup after a costly defensive defeat, then leave before the enemy takes Mutina',()=>{
 let s=campaign(8);
 const battle=s.battles.find(b=>b.region==='t005'&&b.month===s.month);
 assert.ok(battle.attackerWins&&battle.lossD>.35*battle.defender.men);
 const ids=battle.defender.formations.map(x=>x.id);
 assert.equal(ids.length,2);
 for(const id of ids){
  const unit=army(s,id);
  assert.equal(unit.region,'t006');
  assert.equal(unit.stance,'hold');
  assert.ok(!unit.move&&unit.morale<=45);
 }
 s=reload(s);tick(s);
 for(const id of ids)assert.equal(army(s,id).move.to,'t004');
 tick(s);
 for(const id of ids)assert.equal(army(s,id).region,'t004');
 assert.ok(!s.battles.some(b=>b.region==='t006'&&b.month===s.month));
});

test('a friendly reversal survives a year boundary and reload, suppressing another immediate crossing without blocking human orders',()=>{
 let s=campaign(10);
 const lead=army(s,'xiii');
 assert.equal(lead.move.to,'t049');
 tick(s);
 assert.equal(s.month,12);
 assert.equal(lead.move.to,'t004');
 assert.ok(lead.aiRoad.reversed);
 s=reload(s);tick(s);
 assert.equal(s.month,1);
 const unit=army(s,'xiii');
 assert.equal(unit.region,'t004');
 assert.equal(unit.stance,'hold');
 assert.ok(!unit.move);
 const manual=structuredClone(s);manual.player='caesar';
 assert.ok(moveArmy(manual,'xiii','t049').ok);
 // A compatible save without the road record is still free to march.
 for(const mode of ['missing','old','changed-owner']){
  const copy=reload(s),a=army(copy,'xiii');
  if(mode==='missing')delete a.aiRoad;
  if(mode==='old')a.aiRoad.year-=1;
  if(mode==='changed-owner')a.aiRoad.owner='senate';
  aiTurn(copy,'caesar');
  assert.equal(a.move?.to,'t049',mode);
 }
});

test('a quiet underfunded frontier skips a discretionary muster without blocking a response to field contact',()=>{
 const s=campaign(22),f=s.factions.caesar;
 assert.equal(f.treasury,23);
 const funds=f.treasury;
 tick(s);
 assert.equal(s.armies.filter(a=>a.owner==='caesar').length,3);
 assert.equal(f.treasury,funds-1,'ordinary payroll only');
 for(let i=0;i<13;i++){
  tick(s);
  assert.ok(f.treasury>=0);
 }
 assert.ok(f.stability>=56);
 const emergency=campaign(7);
 assert.equal(army(emergency,'levy2').men,3000);
 assert.equal(emergency.factions.caesar.treasury,20);
});

test('shaken defenders keep prepared positions through an inconclusive probe instead of repeating the rearward circuit',()=>{
 let s=reload(campaign(15));
 for(let month=16;month<=18;month++){
  tick(s);
  for(const id of ['xiii','levy2']){
   const a=army(s,id);
   assert.equal(a.region,'t004');
   assert.equal(a.stance,'hold');
   assert.ok(a.prepared>=2);
   assert.ok(!a.move);
  }
 }
 // Stage Pompey at Mutina for a repeatable attack on the prepared line.
 s.player='senate';
 const pompey=army(s,'pompey');
 pompey.region='t006';pompey.move=null;
 assert.equal(moveArmy(s,'pompey','t004').ok,true);
 tick(s);
 const b=s.battles.find(b=>b.region==='t004'&&b.year===s.year&&b.month===s.month);
 assert.equal(b.defender.men,3729);
 assert.ok(b.attackerWins);
 assert.ok(b.lossD<2193);
});
