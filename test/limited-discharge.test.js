import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,upgradeSave,nationalBudget,aiEmergencyRelease} from '../engine.js';
import {emergencyReleasePlan,emergencyRelease} from '../civic-relief.js';

function crisis(){
 const s=newGrandGame('parthia');
 s.armies=s.armies.filter(a=>a.owner!=='caesar'||a.id==='xiii');
 Object.assign(s.factions.caesar,{treasury:-4,stability:30});
 for(const v of s.naval.fleets)if(v.owner==='caesar')v.reserve=true;
 const a=s.armies.find(a=>a.id==='xiii');
 a.men=8300;
 Object.assign(s.factions.caesar,{treasury:-100,unpaidMonths:2});
 return {s,a,f:s.factions.caesar};
}
test('a last army can prevent imminent desertion without disbanding an entire levy',()=>{
 const {s,a,f}=crisis(),pool=f.manpower;
 assert.equal(nationalBudget(s,'caesar').projectedNet,-1);
 assert.equal(aiEmergencyRelease(s,'caesar').released,1500);
 assert.equal(a.men,6800);
 assert.equal(f.manpower,pool+1125);
 assert.equal(f.treasury,-100);
 assert.equal(nationalBudget(s,'caesar').projectedNet,0);
 const loaded=upgradeSave(JSON.parse(JSON.stringify(s)));
 for(const limited of [true,false])assert.equal(emergencyRelease(loaded,a.id,'caesar',limited).ok,false);
});
test('limited discharge respects the field floor and shares the ordinary monthly receipt',()=>{
 const {s,a}=crisis();s.player='caesar';a.men=5123;
 assert.equal(aiEmergencyRelease(s,'caesar'),undefined);
 const plan=emergencyReleasePlan(s,s.player,true).options[0];
 assert.equal(plan.released,1123);
 assert.equal(plan.returned,842);
 assert.equal(emergencyRelease(s,a.id,s.player,true).remaining,4000);
 assert.equal(emergencyRelease(s,a.id).ok,false);
 s.month++;
 assert.equal(emergencyReleasePlan(s,s.player,true).options.length,0);
 assert.ok(emergencyRelease(s,a.id).ok);
 assert.equal(emergencyRelease(s,a.id,s.player,true).ok,false);
});
test('the last force cannot be cut on orders, in combat or for an unresolved deficit',()=>{
 for(const modify of [
  s=>s.factions.caesar.unpaidMonths=1,s=>s.factions.caesar.treasury=-99,
  s=>delete s.factions.caesar.unpaidMonths,
  (s,a)=>a.aiCoastalGuard=true,(s,a)=>a.aiGarrisonRegion=a.region,(s,a)=>a.stance='hold',
  (s,a)=>a.move={to:'roma'},(s,a)=>a.trainingRemaining=1,
  (s,a)=>s.battles=[{region:a.region,month:s.month,year:s.year}],
  s=>s.naval.fleets.forEach(v=>v.reserve=false)
 ]){
  const {s,a}=crisis();modify(s,a);
  assert.equal(aiEmergencyRelease(s,'caesar'),undefined,String(modify));
  assert.equal(a.men,8300);
 }
});

test('temporary debt or a balanced budget cannot trigger last-army cuts',()=>{
 for(const cash of [-4,-100]){
  const {s,a,f}=crisis();a.men=7200;f.treasury=cash;
  assert.equal(nationalBudget(s,'caesar').projectedNet,0);
  assert.equal(aiEmergencyRelease(s,'caesar'),undefined);
  assert.equal(a.men,7200);
 }
});
