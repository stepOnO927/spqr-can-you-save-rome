import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,tick,upgradeSave,aiTurn,army,region} from '../engine.js';

function opening(seed){
 const s=newGrandGame('parthia');s.seed=seed;
 for(let i=0;i<3;i++)tick(s);
 return s;
}
const reload=s=>upgradeSave(JSON.parse(JSON.stringify(s)));

test('a contested Adriatic port receives a paid levy before the counterattack',()=>{
 const s=opening(503),other=opening(2027);
 const unit=army(s,'xiii');
 assert.equal(unit.region,'italiaN');
 assert.equal(unit.men,6002);
 assert.equal(unit.reconPending.kind,'reinforce');
 assert.equal(army(other,'xiii').reconPending,undefined);
 for(const [key,cost] of Object.entries({treasury:24,food:6,manpower:3000}))
  assert.equal(s.factions.caesar[key],other.factions.caesar[key]-cost);
 assert.equal(region(s,'italiaN').loyalty,region(other,'italiaN').loyalty-3);
 const restored=reload(s);
 tick(restored);
 const counter=restored.battles.find(b=>b.region==='italiaN'&&b.attacker.owner==='senate');
 assert.equal(counter.defender.men,9002);
 assert.equal(counter.attackerWins,false);
 assert.ok(army(restored,'xiii').men<9002);
});

test('reserve planning accounts for outstanding orders and ignores unseen enemy headcounts',()=>{
 const start=opening(2027);
 for(const [food,enemyMen,expected] of [[30,8800,false],[59,100,true],[59,50000,true]]){
  const s=reload(start);
  s.seed=1;
  s.factions.caesar.food=food;
  assert.equal(army(s,'viii').reconPending.kind,'reinforce');
  for(const a of s.armies)if(a.owner==='senate')a.men=enemyMen;
  aiTurn(s,'caesar');
  assert.equal(army(s,'xiii').reconPending?.kind==='reinforce',expected);
 }
});

test('a lone, supplied defender remains in Rome until the counterattack',()=>{
 let s=opening(503);
 for(let m=4;m<=10;m++){
  tick(s);
  if(m===6||m===8)s=reload(s);
  if(m>=8){
   const a=army(s,'xiii');
   assert.equal(region(s,'roma').owner,'caesar');
   assert.equal(a.region,'roma');
   assert.equal(a.stance,'hold');
   assert.ok(!a.move);
  }
 }
 const assault=s.battles.find(b=>b.region==='roma'&&b.attacker.owner==='senate');
 assert.equal(assault.defender.men,6980);
 assert.equal(assault.attackerWins,false);
});
