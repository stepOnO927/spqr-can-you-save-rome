import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,army,region,tick,upgradeSave} from '../engine.js';

function crossing(){
 const s=newGrandGame('parthia');
 s.seed=503;
 for(let i=0;i<9;i++)tick(s);
 return upgradeSave(JSON.parse(JSON.stringify(s)));
}
const battles=s=>s.battles.filter(b=>b.region==='t006'&&b.year===s.year&&b.month===s.month);

test('the same three converging armies fight once regardless of roster order after reload',()=>{
 const initial=crossing();
 const ids=['xiii','levy2','pompey'];
 for(const id of ids)assert.equal(army(initial,id).move.to,'t006');
 const results=[];
 for(const first of ids){
  const rest=ids.filter(id=>id!==first);
  for(const order of [[first,...rest],[first,...rest.reverse()]]){
   const s=structuredClone(initial);
   s.armies=[...order.map(id=>army(s,id)),...s.armies.filter(a=>!ids.includes(a.id))];
   tick(s);
   const reports=battles(s);
   assert.equal(reports.length,1);
   const b=reports[0];
   assert.equal(b.attacker.owner,'caesar');
   assert.equal(b.attacker.men,3733);
   assert.equal(b.defender.men,5525);
   assert.deepEqual(b.attacker.formations.map(a=>a.id).sort(),['levy2','xiii']);
   for(const id of ids)assert.ok(s.militaryRecon.some(r=>r.armyId===id&&r.source==='battle'&&r.regionId==='t006'));
   results.push([b.lossA,b.lossD,b.attackerWins,region(s,'t006').owner]);
  }
 }
 for(const result of results)assert.deepEqual(result,results[0]);
});

test('a column with two months left cannot join this month by ticking first',()=>{
 const s=crossing();
 const late=army(s,'xiii'),lead=army(s,'levy2'),defender=army(s,'pompey');
 late.move.remaining=2;
 defender.move=null;
 defender.region='t006';
 region(s,'t006').owner=defender.owner;
 const men=lead.men;
 assert.ok(s.armies.indexOf(late)<s.armies.indexOf(lead));
 tick(s);
 const [battle]=battles(s);
 assert.equal(battle.attacker.men,men);
 assert.equal(late.move.remaining,1);
 assert.equal(late.region,'t004');
 assert.ok(!s.militaryRecon.some(r=>r.armyId===late.id&&r.source==='battle'&&r.regionId==='t006'&&r.month===s.month));
});
