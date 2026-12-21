import assert from 'node:assert/strict';
import {newGrandGame,tick,holdPosition,army,region,diplomacy,moveArmy,adoptIdea,researchInnovation,upgradeSave} from '../engine.js';
import {probePositions,sendScouts,reconReports} from '../reconnaissance.js';

const owner='numidia',target='mauretania',id='numidiaarmy';
for(const seed of [14,2027,8301,22381]){
 for(const idea of [null,'numidian-mounted-scouts']){
  const opening=newGrandGame(owner);
  opening.seed=seed;
  if(idea)assert.ok(researchInnovation(opening,owner,'idea',idea).ok);
  for(let i=0;i<6;i++){
   if(idea&&i===4)assert.ok(adoptIdea(opening,owner,idea,0).ok);
   tick(opening);
  }
  assert.ok(diplomacy(opening,owner,target,'war'));
  for(const policy of process.argv.includes('--timing')?['immediate','hold','once']:['once','probe','scouts']){
   let s=structuredClone(opening);
   const stats={seed,idea,policy,orders:0,loss:0,alerts:0,food:0,cash:0,estimates:0,attack:false};
   for(let i=6;i<36&&!s.achievementState?.finalized;i++){
    if(i===6&&policy==='hold')assert.ok(holdPosition(s,id).ok);
    if(!['hold','immediate'].includes(policy)&&i<12&&(policy!=='once'||i===6)){
     const action=policy==='scouts'?sendScouts:probePositions;
     const f=s.factions[owner],food=f.food,cash=f.treasury;
     const result=action(s,id,target);
     if(result.ok){
      stats.orders++;
      stats.food+=food-f.food;
      stats.cash+=cash-f.treasury;
      stats.loss+=result.loss||0;
      stats.alerts+=Number(!!result.enemyDetected);
      assert.equal(food-f.food,policy==='scouts'?2:3);
      assert.equal(cash-f.treasury,policy==='scouts'?4:0);
      if(i===8)s=upgradeSave(JSON.parse(JSON.stringify(s)));
      const before=JSON.stringify(s);
      for(const retry of [probePositions,sendScouts])assert.equal(retry(s,id,target).ok,false);
      assert.equal(JSON.stringify(s),before);
     }
    }
    if(policy!=='hold'&&i===(policy==='immediate'?6:12)){
     const reports=reconReports(s,owner,target).filter(r=>r.armyId===id&&r.source===(policy==='scouts'?'scouts':'probe'));
     assert.equal(reports.length,stats.orders);
     for(const r of reports){
      assert.ok(r.min==null||r.max>r.min);
      if(r.min!=null)stats.estimates++;
     }
     if(army(s,id)&&region(s,target).owner!==owner)stats.attack=moveArmy(s,id,target).ok;
    }
    if(army(s,'mauretaniaarmy')?.move?.to===owner)stats.incoming??=i;
    tick(s);
    if(region(s,owner).owner!==owner)stats.lost??=i+1;
    if(region(s,target).owner===owner)stats.taken??=i+1;
    if(i===17)s=upgradeSave(JSON.parse(JSON.stringify(s)));
   }
   console.log(JSON.stringify({...stats,home:region(s,owner).owner,objective:region(s,target).owner,year:s.year,month:s.month}));
  }
 }
}
