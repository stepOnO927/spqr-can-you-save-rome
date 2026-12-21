import assert from 'node:assert/strict';
import {newGrandGame,tick,recruit,holdPosition,army,region,diplomacy,moveArmy,adoptIdea,researchInnovation,upgradeSave} from '../engine.js';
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
  for(const policy of process.argv.includes('--counter')?['respond']:process.argv.includes('--defense')?['immediate','reserve','hold','once']:process.argv.includes('--timing')?['immediate','hold','once']:['once','probe','scouts']){
   let s=structuredClone(opening);
   const stats={seed,idea,policy,orders:0,loss:0,alerts:0,food:0,cash:0,estimates:0,attack:false};
   const reserve=['reserve','respond'].includes(policy);
   if(reserve){
    stats.recruited=recruit(s,owner);
    if(stats.recruited)assert.ok(holdPosition(s,s.armies.at(-1).id).ok);
   }
   for(let i=6;i<36&&!s.achievementState?.finalized;i++){
    if(i===6&&['respond','hold'].includes(policy))assert.ok(holdPosition(s,id).ok);
    if(!reserve&&!['hold','immediate'].includes(policy)&&i<12&&(policy!=='once'||i===6)){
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
    if(!['respond','hold'].includes(policy)&&i===(reserve||policy==='immediate'?6:12)){
     const reports=reconReports(s,owner,target).filter(r=>r.armyId===id&&r.source===(policy==='scouts'?'scouts':'probe'));
     assert.equal(reports.length,stats.orders);
     for(const r of reports){
      assert.ok(r.min==null||r.max>r.min);
      if(r.min!=null)stats.estimates++;
     }
     if(army(s,id)&&region(s,target).owner!==owner)stats.attack=moveArmy(s,id,target).ok;
    }
    // After contact, only use friendly readiness and public ownership.
    if(policy==='respond'&&i>6&&!stats.reorders&&s.battles?.some(b=>b.defender.owner===owner&&b.attacker.owner===target&&!b.attackerWins)&&region(s,owner).owner===owner&&region(s,target).owner===target){
     const ready=s.armies.filter(a=>a.owner===owner&&a.region===owner&&!a.move&&!a.siege&&!a.reconPending&&a.men>0);
     const best=ready.sort((a,b)=>b.morale*b.men-a.morale*a.men)[0];
     if(ready.length>=2&&best.men>=2000&&best.morale>=55&&s.factions[owner].food>6&&moveArmy(s,best.id,target).ok)stats.reorders=(stats.reorders||0)+1;
    }
    if(army(s,'mauretaniaarmy')?.move?.to===owner)stats.incoming??=i;
    tick(s);
    if(s.battles?.some(b=>b.meeting&&[b.attacker.owner,b.defender.owner].includes(owner)))stats.meeting??=i+1;
    if(region(s,owner).owner!==owner)stats.lost??=i+1;
    if(region(s,target).owner===owner)stats.taken??=i+1;
    if(i===17)s=upgradeSave(JSON.parse(JSON.stringify(s)));
   }
   console.log(JSON.stringify({...stats,home:region(s,owner).owner,objective:region(s,target).owner,year:s.year,month:s.month}));
  }
 }
}
