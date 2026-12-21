import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,army,region,moveArmy,tick,resolveBattle,pressSiege} from '../engine.js?v=world-main-merge-1';
import {restructure} from '../field-forces.js';

function field(tactic='line',fort=0){
 const s=newGame('caesar'),a=army(s,'xiii'),d=army(s,'italy'),r=region(s,'italiaN');
 r.fort=fort;
 d.men=fort?300:2500;
 a.move={to:r.id,tactic};
 assert.ok(resolveBattle(s,a,d,r));
 return {s,a,r,b:s.battles[0]};
}

test('winning the field leaves walls standing and only one breach per month',()=>{
 const {s,a,r,b}=field('line',3);
 assert.notEqual(r.owner,a.owner);
 assert.equal(b.siegeMonths,a.siege.remaining);
 const quote=pressSiege(s,a.id),cash=s.factions.caesar.treasury;
 assert.ok(pressSiege(s,a.id,'engineers').ok);
 assert.equal(s.factions.caesar.treasury,cash-quote.cost);
 assert.equal(a.siege.remaining,quote.months-1);
 assert.equal(pressSiege(s,a.id,'storm').ok,false);
 s.month++;
 const men=a.men;
 assert.ok(pressSiege(s,a.id,'storm').ok);
 assert.equal(a.men,men-quote.loss);
 assert.equal(a.siege.remaining,quote.months-2);
});

test('orders exchange strength for casualties in the same engagement',()=>{
 const line=field().b,charge=field('charge').b,cover=field('cover').b;
 assert.ok(charge.attacker.power>line.attacker.power&&line.attacker.power>cover.attacker.power);
 assert.ok(charge.lossA>line.lossA&&line.lossA>cover.lossA);
 assert.equal(charge.flank,false);
});

test('repeated split and reunion consumes readiness and staff',()=>{
 const s=newGame('caesar'),a=army(s,'xiii'),before=a.morale;
 for(let i=0;i<2;i++){
  const split=restructure(s,a.id,500);
  assert.ok(split.ok);
  assert.ok(restructure(s,split.id,500,a.id).ok);
 }
 assert.equal(a.men,7200);
 assert.ok(a.morale<before);
 assert.equal(restructure(s,a.id,500).reason,'staff');
 s.month++;
 assert.ok(restructure(s,a.id,500).ok);
});

test('a split cannot change the size of the defending force',()=>{
 function fight(split,guard=false){
  const s=newGame('caesar');
  const reserve={...army(s,'italy'),id:'rear',men:700,characterId:null};
  if(guard)reserve.order={kind:'guard'};
  s.armies.push(reserve);
  const ids=['xiii'];
  if(split)ids.push(restructure(s,'xiii',2000).id);
  for(const id of ids){
   assert.ok(moveArmy(s,id,'italiaN').ok);
   army(s,id).move.remaining=1;
  }
  tick(s);
  return s.battles.find(b=>b.region==='italiaN');
 }
 assert.equal(fight(false).defender.men,5900);
 assert.equal(fight(true).defender.men,5900);
 assert.equal(fight(true,true).defender.men,5200);
});

test('only a second approach earns the flanking bonus',()=>{
 function fight(second){
  const s=newGame('caesar'),a=army(s,'xiii'),d=army(s,'italy');
  const wing=army(s,restructure(s,a.id,2000).id);
  if(second)wing.region='roma';
  resolveBattle(s,a,d,region(s,'italiaN'),[a,wing]);
  return s.battles[0].flank;
 }
 assert.equal(fight(false),false);
 assert.equal(fight(true),true);
});
