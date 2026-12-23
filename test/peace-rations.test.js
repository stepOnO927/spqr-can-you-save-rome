import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,aiTurn,nationalBudget,upgradeSave} from '../engine.js';
function fixture(){
 const s=newGrandGame('parthia');
 s.wars=[];
 s.civilWarOutcome={loser:'caesar',winner:'senate',year:s.year,month:s.month};
 const f=s.factions.caesar;
 Object.assign(f,{treasury:85,food:8});
 const [general,levy]=s.armies.filter(a=>a.owner==='caesar');
 general.men=1011;levy.men=3000;delete levy.characterId;
 const sites=s.regions.filter(r=>r.owner==='caesar');
 const budget=()=>nationalBudget(s,'caesar');
 for(const r of sites)r.food=0;
 sites[0].food=-budget().foodNet-1;
 return {s,levy,general,f,budget};
}

test('a defeated court pays down a ration deficit before a peaceful quarter exhausts its stores',()=>{
 const {s,levy,general,f,budget}=fixture();
 const pool=f.manpower;
 assert.equal(budget().foodNet,-1);
 aiTurn(s,'caesar');
 assert.equal(levy.men,1500);
 assert.equal(general.men,1011);
 assert.equal(f.manpower,pool+1125);
 assert.equal(f.food,8);
 assert.equal(budget().foodNet,0);
 const saved=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.equal(saved.armies.find(a=>a.id===levy.id).men,1500);
 assert.equal(saved.aiLevyReleaseDates.caesar,s.year*12+s.month);
});

test('adequate grain, assigned guards, a lone command and the player stay protected',()=>{
 for(const reason of ['grain','guard','commander','alone','player','no saving','healthy court']){
  const {s,levy,general,f}=fixture();
  if(reason==='grain')f.food=10;
  if(reason==='guard')levy.aiGarrisonRegion=levy.region;
  if(reason==='commander')levy.characterId='antony';
  if(reason==='alone'){s.armies=s.armies.filter(a=>a!==general);f.food=-1}
  if(reason==='player')s.player='caesar';
  if(reason==='no saving'){levy.men=1501;general.men=2510}
  if(reason==='healthy court')delete s.civilWarOutcome;
  const men=levy.men;
  aiTurn(s,'caesar');
  assert.equal(levy.men,men,reason);
 }
});

test('the three-month release interval survives the transition from 1 BCE to 1 CE',()=>{
 for(const month of [1,2,3]){
  const {s,levy}=fixture();
  s.aiLevyReleaseDates={caesar:0}; // December of 1 BCE
  s.year=1;s.month=month;
  aiTurn(s,'caesar');
  assert.equal(levy.men,month<3?3000:1500);
 }
});
