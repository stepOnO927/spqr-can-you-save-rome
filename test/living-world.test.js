import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,tick,upgradeSave,recruit} from '../engine.js?v=world-main-merge-1';
import {join,advanceLiving,order,votes} from '../living.js';
import {plots,names} from '../provinces.js';
import {initializeExperience} from '../experience.js?v=first-play-polish-4';
import {createCouncil} from '../mandates.js';

const month=s=>{if(++s.month>12){s.month=1;s.year++}advanceLiving(s)};
test('shared monthly ledger follows the last turn through the atlas and campaign save boundary',()=>{
 for(const player of ['caesar','senate','han']){
  let s=newGame(player);
  tick(s);
  assert.equal(s.living,undefined,'turns do not enroll players in production');
  join(s);
  const balances=()=>['treasury','food','manpower'].map(k=>s.factions[player][k]);
  for(let i=0;i<2;i++){
   const before=balances();
   tick(s);
   const expected=balances().map((v,k)=>Math.round(v-before[k]));
   assert.deepEqual(s.living.change,expected);
   s=upgradeSave(JSON.parse(JSON.stringify(s)));
   assert.deepEqual(s.living.change,expected);
  }
  const last=s.living.change.slice();
  s.defeat=true;
  tick(s);
  assert.deepEqual(s.living.change,last,'a frozen campaign retains the last completed month');
 }
});
test('a field council reward enters the shared monthly account once and survives a campaign reload',()=>{
 for(const player of ['caesar','senate']){
  const s=newGame(player);
  join(s);initializeExperience(s);
  s.fieldCouncil=createCouncil(s);
  const begin=s.year*12+s.month,initial=s.factions[player].treasury;
  s.fieldCouncil.mission={kind:'granary',id:'roma',begin,end:begin+1,target:1};
  const control=structuredClone(s);
  control.fieldCouncil.mission=null;
  tick(s);tick(control);
  assert.equal(s.fieldCouncil.log.filter(row=>row.kind==='granary'&&row.result==='won').length,1);
  assert.equal(s.factions[player].treasury-control.factions[player].treasury,16);
  assert.equal(s.living.change[0],Math.round(s.factions[player].treasury-initial));
  assert.equal(s.living.change[0]-control.living.change[0],16);
  const restored=upgradeSave(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(restored.fieldCouncil,s.fieldCouncil);
  assert.deepEqual(restored.living.change,s.living.change);
  tick(restored);
  assert.equal(restored.fieldCouncil.wins,1);
 }
});

test('regional economy is optional and covers distinct production sites',()=>{
 const s=newGame('han'),areas=s.regions.flatMap(r=>plots(r.id));
 assert.equal(areas.length,240);
 assert.equal(new Set(areas.map(x=>x.good)).size,names.length);
 assert.equal(order(s,'work',{id:'gaul',g:24}),false);
 assert.equal(s.living,undefined);
 assert.ok(order(s,'work',{id:'hanHexi',g:10}));
 const n=s.factions.han.manpower;tick(s);
 assert.ok(s.factions.han.manpower>n);assert.ok(s.living.stock[10]>0);
});
test('two crews leave, persist, return once and equip real recruits',()=>{
 const s=newGame(),f=s.factions.caesar;
 const work=g=>order(s,'work',{id:'gaul',g});
 assert.ok(work(24));assert.ok(!work(16));assert.ok(f.manpower<22000);
 month(s);assert.ok(work(16));
 const copy=JSON.parse(JSON.stringify(s));upgradeSave(copy);month(copy);
 const w=copy.living,stock=copy.markets.regions.gaul.goods.weapons;
 assert.equal(copy.factions.caesar.manpower,22000);
 const amounts=JSON.stringify(w.stock);advanceLiving(copy);assert.equal(JSON.stringify(w.stock),amounts);
 stock.stock=0;assert.ok(!recruit(copy,'gaul'));
 assert.ok(order(copy,'craft',{id:'gaul',i:1}));assert.equal(stock.stock,1);
 assert.ok(recruit(copy,'gaul'));assert.equal(stock.stock,0);
});
test('occupation interrupts harvest and suspends works until recapture',()=>{
 const s=newGame(),r=s.regions.find(r=>r.id==='cisalpine');
 assert.ok(order(s,'build',{id:r.id,i:0}));
 assert.ok(!order(s,'build',{id:r.id,i:1}));
 assert.ok(order(s,'work',{id:r.id,g:0}));
 r.owner='senate';month(s);
 assert.equal(s.living.works[0].left,4);assert.equal(s.living.stock[0],undefined);
 r.owner=s.player;for(let i=0;i<4;i++)month(s);
 assert.equal(s.living.works[0].left,0);assert.equal(s.factions.caesar.food,69);
});
test('envoys exchange existing resources once and remember refusals',()=>{
 const s=newGame();join(s);month(s);
 const d=s.living.deal,f=s.factions[s.player],other=s.factions[d.actor],sum=k=>f[k]+other[k];
 const food=sum('food'),gold=sum('treasury');
 assert.ok(order(s,'deal'));assert.ok(!order(s,'deal'));
 assert.equal(sum('food'),food);assert.equal(sum('treasury'),gold);
 assert.equal(s.living.trust[d.actor],1);
 for(let i=0;i<3;i++)month(s);
 const id=s.living.deal.actor;
 assert.ok(order(s,'reject'));assert.equal(s.living.trust[id],-1);
 assert.ok(order(s,'police'));assert.ok(!order(s,'tolerate'));
});
test('one opening and one law per month; mobilisation cannot duplicate',()=>{
 const s=newGame('senate');assert.ok(order(s,'rally'));assert.ok(!order(s,'supply'));
 assert.ok(votes(s,0)>=51);assert.ok(order(s,'law',{i:0}));
 assert.ok(!order(s,'law',{i:1}));month(s);assert.equal(s.factions.senate.food,103);
 assert.equal(order(s,'build',{id:'roma',i:4}),false);
 assert.equal(order(s,'sell',{g:999}),false);
});
test('grade of a vintage improves with age and sale consumes it',()=>{
 const s=newGame(),w=join(s);w.stock[2]=2;w.stock[32]=1;
 assert.ok(order(s,'craft',{id:'narbo',i:3}));
 assert.ok(!order(s,'craft',{id:'narbo',i:3}));
 for(let i=0;i<12;i++)month(s);
 assert.ok(order(s,'uncork'));assert.equal(s.factions.caesar.treasury,106);
 assert.ok(!order(s,'uncork'));
});

test('local market transfer moves one stock without duplicating it',()=>{
 const s=newGame(),local=s.markets.regions.gaul.goods.iron;
 local.stock=10;
 assert.ok(order(s,'collect',{id:'gaul',g:24}));assert.equal(local.stock,7);
 assert.equal(s.living.stock[24],3);
 assert.ok(order(s,'deposit',{id:'gaul',g:24}));assert.equal(local.stock,10);
 assert.equal(s.living.stock[24],0);
 assert.ok(!order(s,'collect',{id:'roma',g:24}));
});
test('Han convoy pays at delivery and can return without profit after a blockade',()=>{
 const s=newGame('han'),w=join(s);
 w.stock[21]=6;s.factions.parthia.treasury=90;
 assert.ok(order(s,'caravan'));assert.ok(!order(s,'caravan'));
 for(let i=0;i<6;i++)month(s);
 assert.equal(w.stock[40],1);assert.equal(s.factions.parthia.treasury,66);
 assert.ok(order(s,'caravan'));s.wars.push(['han','parthia']);
 for(let i=0;i<3;i++)month(s);
 assert.equal(w.stock[21],3);assert.equal(s.factions.parthia.treasury,66);
 assert.equal(w.caravan,null);
});

test('a malformed work order is rejected on load',()=>{
 const s=newGame();join(s).jobs=[{id:'gaul',crew:'broken'}];
 assert.throws(()=>upgradeSave(s),/provincial ledger/);
});

test('second-year mandate survives saves, settles once and opens a new choice',()=>{
 const s=newGame('han'),w=join(s);
 assert.equal(order(s,'pledge',{i:1}),false);
 for(let j=0;j<12;j++)month(s);
 assert.ok(order(s,'pledge',{i:1}));
 assert.equal(order(s,'pledge',{i:2}),false);
 month(s);
 const restored=JSON.parse(JSON.stringify(s));upgradeSave(restored);
 const pool=restored.factions.han.manpower;
 for(let j=0;j<5;j++)month(restored);
 assert.equal(restored.factions.han.manpower,pool+1600);
 assert.equal(restored.living.honors,1);
 assert.ok(order(restored,'pledge',{i:0}));
 const legitimacy=restored.factions.han.legitimacy;
 for(let j=0;j<6;j++)month(restored);
 assert.equal(restored.factions.han.legitimacy,legitimacy-2);
 assert.equal(w.mandate.progress,1);
});
test('negotiation is binding only on confirmation, cannot stack or create goods',()=>{
 const s=newGame('caesar'),w=join(s);
 month(s);
 const d=w.deal,k=[s.player,d.actor].sort().join(':'),other=s.factions[d.actor];
 s.relations[k]=20;other[d.get]=60;
 const qty=d.returned;
 assert.ok(order(s,'counter'));
 assert.ok(d.returned>qty);
 assert.equal(other[d.get],60);
 assert.equal(order(s,'counter'),false);
 assert.ok(order(s,'deal'));
 assert.equal(other[d.get],60-d.returned);
 assert.equal(s.relations[k],25);
 w.deal={...d,counter:false};s.relations[k]=-10;
 assert.ok(order(s,'counter'));assert.equal(w.deal,null);
 assert.equal(s.relations[k],-12);
});

test('convoy choices survive reload and grant one permanent seal per contract',()=>{
 const s=newGame('han');join(s);
 const f=s.factions.han,pool=f.manpower;
 for(let i=0;i<3;i++){
  assert.ok(order(s,'escort',{i,g:0}));
  assert.equal(order(s,'escort',{i,g:0}),false);
  assert.equal(order(s,'detour'),false);
  month(s);
  const saved=JSON.parse(JSON.stringify(s));upgradeSave(saved);
  assert.equal(saved.living.convoy.stage,1);
  assert.ok(order(s,'detour'));
  assert.equal(order(s,'pushOn'),false);
  month(s);
  const before=f.manpower;
  advanceLiving(s);
  assert.equal(f.manpower,before);
  assert.equal(s.living.trips,i+1);
  assert.equal(s.living.arrival.status,'delivered');
 }
 assert.equal(s.living.seals,7);
 assert.equal(s.living.arrival.jackpot,true);assert.equal(s.living.streak,0);
 assert.equal(order(s,'collectBonus'),false);
 assert.equal(f.manpower,pool+600);
 assert.equal(s.living.trade,26);
});
test('a blocked road offers one turn for relief then returns only the crew',()=>{
 const s=newGame('caesar'),w=join(s),f=s.factions.caesar;
 const pool=f.manpower;
 assert.ok(order(s,'escort',{i:1,g:0}));
 s.regions.find(r=>r.id==='cisalpine').owner='senate';
 month(s);assert.equal(w.convoy.delay,1);assert.equal(f.manpower,pool-400);
 month(s);assert.equal(w.convoy,null);assert.equal(w.arrival.status,'blocked');
 assert.equal(f.manpower,pool);assert.equal(w.trade,0);
 assert.equal(order(s,'escort',{i:0,g:0}),false);
 assert.equal(order(s,'recall'),false);
});
test('convoy carry limits, recall and free fallback cannot mint manpower or money',()=>{
 const s=newGame('senate'),w=join(s),f=s.factions.senate,pool=f.manpower;
 assert.ok(order(s,'escort',{i:0,g:0}));
 const copy=JSON.parse(JSON.stringify(s));copy.living.convoy.crew=90000;
 assert.throws(()=>upgradeSave(copy),/provincial ledger/);
 assert.ok(order(s,'recall'));assert.equal(f.manpower,pool);
 assert.ok(order(s,'escort',{i:0,g:0}));
 const paid=f.treasury;
 month(s);month(s);assert.equal(w.convoy.waited,true);
 month(s);assert.equal(w.convoy.stage,2);
 assert.ok(w.achieved.includes('front'));
 assert.equal(f.treasury,paid+8,'only the month-three front reward changes treasury');
 month(s);assert.equal(w.arrival.status,'delivered');assert.equal(f.manpower,pool);
});

test('banking a streak pays once, while risking it locks the purse until return',()=>{
 const s=newGame('han'),w=join(s),f=s.factions.han;
 for(let i=0;i<2;i++){
  assert.ok(order(s,'escort',{i,g:0}));
  month(s);assert.ok(order(s,'detour'));month(s);
 }
 const before=f.treasury;
 assert.ok(order(s,'collectBonus'));assert.equal(f.treasury,before+9);
 assert.equal(order(s,'collectBonus'),false);
 assert.ok(order(s,'escort',{i:0,g:0}));month(s);assert.ok(order(s,'detour'));month(s);
 assert.ok(order(s,'escort',{i:0,g:0}));assert.equal(order(s,'collectBonus'),false);
 assert.ok(order(s,'recall'));assert.equal(w.streak,0);assert.equal(w.arrival.lost,3);
});
