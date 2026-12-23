import {afterActionHtml} from '../recon-ui.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,army,region,tick,moveArmy,upgradeSave} from '../engine.js';

function crossing(){
 const s=newGrandGame('parthia');
 s.seed=2027;
 for(let i=0;i<8;i++)tick(s);
 // Recreate the original counter-march explicitly. The field AI now
 // regroups instead of sending these two remnants straight back.
 for(const id of ['xiii','levy2'])assert.ok(moveArmy(s,id,'t004').ok);
 tick(s);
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

test('reviews separate an unplanned attack from defense and explain the roll for each side',()=>{
 const s=crossing();tick(s);
 const [b]=battles(s);
 assert.equal(b.preBattleIntel,null);
 for(const lang of ['en','zh']){
  const zh=lang==='zh';
  const view=(side,roll)=>afterActionHtml({...b,roll},side,lang);
  assert.match(view('caesar',1),zh?/己方进攻，未记录战前评估/:/Friendly attack, no prebattle assessment recorded/);
  assert.match(view('senate',1),zh?/防御作战/:/defensive battle/);
  for(const [roll,favored,other] of [[1.1,'caesar','senate'],[.9,'senate','caesar']]){
   assert.match(view(favored,roll),zh?/战场变数 有利/:/battlefield variation favorable/);
   assert.match(view(other,roll),zh?/战场变数 不利/:/battlefield variation unfavorable/);
  }
  assert.match(view('senate',1),zh?/战场变数 接近中性/:/battlefield variation near neutral/);
 }
});
