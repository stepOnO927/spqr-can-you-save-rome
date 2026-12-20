import test from 'node:test';
import assert from 'node:assert/strict';
import {supplyBottlenecks,newGrandGame,aiTurn,aiEmergencyRelease,recruit,nationalBudget,upgradeSave} from '../engine.js';

function crisis(){
 const s=newGrandGame('egypt');
 assert.ok(recruit(s,'t034','caesar'));
 const reserve=s.armies.at(-1),f=s.factions.caesar;
 Object.assign(f,{treasury:-90,stability:15});
 return {s,reserve,f};
}
test('a wartime AI order frees real payroll and preserves the front two armies',()=>{
 const {s,reserve,f}=crisis(),pool=f.manpower;
 const before=nationalBudget(s,'caesar').projectedNet;
 aiTurn(s,'caesar');
 assert.equal(f.lastEmergencyRelease.armyId,reserve.id);
 assert.equal(f.manpower,pool+1125);
 assert.equal(reserve.men,1500);
 assert.equal(s.armies.find(a=>a.id==='xiii').men,7200);
 assert.equal(s.armies.find(a=>a.id==='viii').men,5400);
 assert.ok(nationalBudget(s,'caesar').projectedNet>before);
 assert.ok(!s.campaignEvents.some(e=>e.armyId===reserve.id&&e.type==='armyArrears'));
});

test('an idle unit alone is insufficient for AI emergency release',()=>{
 for(const reason of ['player','stable','cash','peace','order','border','garrison','prepared','commander','low loyalty','victory','recent alert','finalized','surplus','too few troops']){
  const {s,reserve:a,f}=crisis(),r=s.regions.find(x=>x.id===a.region);
  switch(reason){
   case 'player':s.player='caesar';break;
   case 'stable':f.stability=45;break;
   case 'cash':f.treasury=0;break;
   case 'peace':s.wars=[];break;
   case 'order':a.reconPending={kind:'scouts'};break;
   case 'border':a.region='t005';break;
   case 'garrison':a.aiGarrisonRegion=r.id;break;
   case 'prepared':a.stance='hold';break;
   case 'commander':a.characterId='caesar';break;
   case 'low loyalty':r.loyalty=35;break;
   case 'victory':a.lastSiegeCapture={year:s.year,month:s.month};break;
   case 'recent alert':s.militaryAlerts=[{regionId:r.id,owner:'caesar',year:s.year,month:s.month}];break;
   case 'finalized':s.achievementState={finalized:true};break;
   case 'surplus':r.tax+=100;break;
   case 'too few troops':for(const unit of s.armies.filter(x=>x.owner==='caesar'&&x!==a))unit.men=1600;break;
  }
  assert.equal(aiEmergencyRelease(s,'caesar'),undefined,reason);
  assert.equal(a.men,3000);
  assert.equal(f.lastEmergencyRelease,undefined);
 }
});

test('a saved AI army cannot be cut again for three months even across New Year',()=>{
 const {s,f}=crisis();
 s.year=-1;s.month=12;
 f.treasury=100;
 assert.ok(recruit(s,'t002','caesar'));
 f.treasury=-90;
 assert.ok(aiEmergencyRelease(s,'caesar').ok);
 const loaded=upgradeSave(JSON.parse(JSON.stringify(s)));
 loaded.year=1;
 for(const month of [1,2]){
  loaded.month=month;
  assert.equal(aiEmergencyRelease(loaded,'caesar'),undefined);
 }
 loaded.month=3;
 assert.ok(aiEmergencyRelease(loaded,'caesar').ok);
});

test('a supply junction is preserved when it feeds another rear army',()=>{
 const {s,reserve,f}=crisis();
 f.treasury=50;
 assert.ok(recruit(s,'t037','caesar'));
 f.treasury=-90;
 s.armies.at(-1).aiGarrisonRegion='t037';
 assert.ok(supplyBottlenecks(s,'caesar').has(reserve.region));
 assert.equal(aiEmergencyRelease(s,'caesar'),undefined);
 assert.equal(reserve.men,3000);
});
