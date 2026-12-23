import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,aiTurn,tick,upgradeSave,army,region,moveArmy} from '../engine.js';
import {advanceRecon} from '../reconnaissance.js';

function retreat(){
 const s=newGrandGame('parthia');
 s.month=5;
 const unit=army(s,'xiii');
 unit.men=2940;
 s.factions.caesar.treasury=140;
 s.battles=[{region:'italiaN',year:s.year,month:s.month,attackerWins:true,
  attacker:{owner:'senate'},defender:{owner:'caesar',men:6002},lossD:3062}];
 s.militaryRecon=[{regionId:'italiaN',owner:'caesar',armyId:unit.id,source:'battle',year:s.year,month:s.month,min:6000,max:11500}];
 return s;
}

test('a severe defensive loss triggers one paid request based on the returning force’s report',()=>{
 const s=retreat(),comparison=structuredClone(s);
 comparison.battles=[];
 aiTurn(s,'caesar');aiTurn(comparison,'caesar');
 const unit=army(s,'xiii');
 assert.equal(unit.men,2940);
 assert.equal(unit.reconPending?.kind,'reinforce');
 assert.equal(unit.reconPending.remaining,1);
 assert.equal(unit.stance,'hold');
 assert.equal(unit.prepared,0);
 const f=s.factions.caesar,other=comparison.factions.caesar;
 assert.deepEqual([other.treasury-f.treasury,other.manpower-f.manpower,other.food-f.food],[24,3000,6]);
 assert.equal(region(comparison,'cisalpine').loyalty-region(s,'cisalpine').loyalty,3);
 const saved=upgradeSave(JSON.parse(JSON.stringify(s)));
 saved.month++;
 advanceRecon(saved);
 assert.equal(army(saved,'xiii').men,5940);
 aiTurn(saved,'caesar');
 assert.ok(!army(saved,'xiii').move);
 saved.month++;aiTurn(saved,'caesar');
 assert.equal(army(saved,'xiii').aiRally,undefined);
});

test('a defensive response cannot use concealed manpower to overrule the observed range',()=>{
 for(const men of [150,50000]){
  const s=retreat();
  army(s,'italy').men=men;
  aiTurn(s,'caesar');
  assert.equal(army(s,'xiii').reconPending?.kind,'reinforce');
 }
});

for(const [label,change] of Object.entries({
 'stale contact':s=>s.militaryRecon[0].month--,
 'conflicting intelligence':s=>s.militaryRecon.push({...s.militaryRecon[0],source:'scouts',min:40,max:100}),
 'minor losses':s=>s.battles[0].lossD=500,
 'cash shortage':s=>s.factions.caesar.treasury=40,
 'food shortage':s=>s.factions.caesar.food=10,
 'different observer':s=>s.militaryRecon[0].armyId='viii',
 'reinforcements already marching':s=>army(s,'viii').move={to:'cisalpine',remaining:1},
 'enemy estimate already covered':s=>s.militaryRecon[0].min=2900
}))test('no emergency rally with '+label,()=>{
 const s=retreat();change(s);aiTurn(s,'caesar');
 assert.notEqual(army(s,'xiii').reconPending?.kind,'reinforce');
});

test('the Italian opening holds the supplied port for combat after a mid-rally save',()=>{
 let s=newGrandGame('parthia');s.seed=29;
 for(let i=0;i<4;i++)tick(s);
 assert.equal(army(s,'xiii').aiRally?.home,'cisalpine');
 s=upgradeSave(JSON.parse(JSON.stringify(s)));
 tick(s);
 assert.equal(army(s,'xiii').men,5940);
 assert.equal(army(s,'xiii').prepared,1);
 tick(s);
 assert.ok(s.battles.some(b=>b.region==='cisalpine'&&!b.attackerWins&&b.defender.owner==='caesar'));
 assert.equal(region(s,'cisalpine').owner,'caesar');
 assert.ok(!army(s,'xiii').move);
});

test('a shaken column falls back on its own upper estimate and probes before attacking elsewhere',()=>{
 let s=newGrandGame('parthia');s.seed=2027;
 for(let i=0;i<7;i++)tick(s);
 const unit=army(s,'viii'),contact=s.militaryRecon.find(r=>r.armyId===unit.id&&r.regionId==='t048'&&r.source==='battle');
 assert.ok(contact.min<unit.men&&contact.max>unit.men);
 assert.equal(unit.move?.to,'narbo');
 s=upgradeSave(JSON.parse(JSON.stringify(s)));
 tick(s);
 assert.equal(army(s,'viii').region,'narbo');
 assert.equal(army(s,'viii').reconPending?.kind,'probe');
 assert.equal(s.battles.filter(b=>b.region==='t048'&&b.attacker.owner==='caesar').length,1);
 assert.ok(army(s,'viii').men>3600);
 tick(s);
 assert.equal(army(s,'viii').move?.to,'t060');
});

test('a depleted column withdraws to a friendly port after two failed solo assaults',()=>{
 let s=newGrandGame('parthia');s.seed=2027;
 for(let i=0;i<7;i++)tick(s);
 // Force a second assault to exercise the older consecutive-loss fallback.
 army(s,'viii').move=null;
 assert.ok(moveArmy(s,'viii','t048').ok);
 s=upgradeSave(JSON.parse(JSON.stringify(s)));
 tick(s);
 const failures=s.battles.filter(b=>b.region==='t048'&&b.attacker.owner==='caesar'&&!b.attackerWins);
 assert.equal(failures.length,2);
 assert.equal(army(s,'viii').move?.to,'narbo');
 assert.equal(army(s,'viii').region,'t041');
 tick(s);
 assert.equal(army(s,'viii').region,'narbo');
 assert.ok(army(s,'viii').men<=2740);
});
test('a fresh battle estimate governs the retry even if hidden defenders change',()=>{
 const state=newGrandGame('parthia');state.seed=2027;
 for(let i=0;i<7;i++)tick(state);
 function replay(max,hidden){
  const s=structuredClone(state),unit=army(s,'viii');
  unit.move=null;
  const report=s.militaryRecon.find(r=>r.armyId===unit.id&&r.regionId==='t048'&&r.source==='battle');
  report.max=max;
  army(s,'spain').men=hidden;
  aiTurn(s,'caesar');
  return unit.move?.to;
 }
 assert.equal(replay(5000,500),'narbo');
 assert.equal(replay(5000,15000),'narbo');
 assert.equal(replay(3500,15000),'t048');
});
