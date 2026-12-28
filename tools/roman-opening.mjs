// Cloud-only diagnostic playthroughs. Report observed state, not invented stories.
import assert from 'node:assert/strict';
import {newGame,tick,forecastEconomy,issueMilitaryOrder,recruit,sendInquiry,setTax} from '../engine.js?v=world-main-merge-1';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {chooseAmbition,ambitionStatus} from '../history-wheels.js?v=world-main-merge-1';
const date=s=>s.year*12+s.month;
export function caesarPlayerStrategy(seed,plan,horizon=36){
 const s=configureStartingDifficulty(newGame('caesar'),plan.includes('travel')?'travel':'standard',false,{localSeed:seed});s.seed=seed;s.world.intelSeed=seed;
 assert.equal(s.world.localGeneration.seed,seed,'the player strategy and local world must share one seed');
 chooseAmbition(s,'military');
 const begin=date(s),opening={treasury:s.factions.caesar.treasury,armies:s.armies.filter(a=>a.owner==='caesar').map(a=>({id:a.id,region:a.region,men:a.men}))};
 const actions=[];
 if(plan.includes('tax')){const ok=setTax(s,'caesar','high');actions.push({month:0,kind:'tax',ok})}
 if(plan.includes('peace')){const result=sendInquiry(s,'caesar','senate','peace');actions.push({month:0,kind:'peace',ok:result.ok,reason:result.reason||null})}
 if(plan.includes('levy')){
  const region=s.regions.find(r=>r.id==='cisalpine'&&r.owner==='caesar')||s.regions.find(r=>r.owner==='caesar'&&s.armies.some(a=>a.owner==='caesar'&&a.region===r.id));
  if(region){const ok=recruit(s,region.id);actions.push({month:0,kind:'levy',region:region.id,ok})}
 }
 if(plan.includes('push')||plan.includes('feint')){
  for(const [armyId,kind,target] of [['xiii','attack','italiaN'],['viii',plan.includes('guard')?'guard':'move',plan.includes('guard')?null:'cisalpine']]){
   const result=issueMilitaryOrder(s,armyId,kind,target);actions.push({month:0,kind,army:armyId,target,ok:result.ok,reason:result.reason||null});
  }
 }
 if(plan.includes('muster')){
  for(const [armyId,kind,target] of [['xiii','guard',null],['viii','move','cisalpine']]){
   const result=issueMilitaryOrder(s,armyId,kind,target);actions.push({month:0,kind,army:armyId,target,ok:result.ok,reason:result.reason||null});
  }
 }
 if(plan.includes('guard')){
  for(const a of s.armies.filter(a=>a.owner==='caesar'&&a.men>0&&!a.move&&a.order?.kind!=='guard')){
   const result=issueMilitaryOrder(s,a.id,'guard');actions.push({month:0,kind:'guard',army:a.id,region:a.region,ok:result.ok,reason:result.reason||null});
  }
 }
 const trace=[],battleTrace=[];
 for(let i=0;i<horizon;i++){
  const battlesBefore=s.battles?.length||0,regionsBefore=Object.fromEntries(s.regions.map(r=>[r.id,r.owner]));
  if(plan.includes('feint')&&i===1){
   const a=s.armies.find(a=>a.id==='xiii');
   if(a?.region==='italiaN'&&s.regions.find(r=>r.id==='cisalpine')?.owner==='caesar'){
    const result=issueMilitaryOrder(s,'xiii','retreat','cisalpine');actions.push({month:1,kind:'retreat',army:'xiii',target:'cisalpine',ok:result.ok,reason:result.reason||null});
   }
  }
  if(plan.includes('feint')&&i===2){
   const a=s.armies.find(a=>a.id==='xiii');
   if(a?.region==='cisalpine'&&!a.move){const result=issueMilitaryOrder(s,'xiii','guard');actions.push({month:2,kind:'guard',army:'xiii',ok:result.ok,reason:result.reason||null})}
  }
  if(plan.includes('muster')&&i===1)for(const a of s.armies.filter(a=>a.owner==='caesar'&&a.region==='cisalpine'&&a.men>0)){
   const result=issueMilitaryOrder(s,a.id,'attack','italiaN');actions.push({month:1,kind:'attack',army:a.id,target:'italiaN',ok:result.ok,reason:result.reason||null});
  }
  if(plan.includes('replenish'))for(const a of s.armies.filter(a=>a.owner==='caesar'&&a.men>0&&a.men<8000&&s.regions.some(r=>r.id===a.region&&r.owner==='caesar'))){
   const result=issueMilitaryOrder(s,a.id,'reinforce');if(result.ok)actions.push({month:i,kind:'reinforce',army:a.id,menBefore:a.men-1000});
  }
  const before=date(s);tick(s);if(date(s)===before)break;
  if(seed===1&&['guard','muster','travel_guard'].includes(plan)||[4,6].includes(seed)&&plan==='levy_guard')battleTrace.push({month:date(s)-begin,territory:s.regions.filter(r=>regionsBefore[r.id]!==r.owner).map(r=>({region:r.id,from:regionsBefore[r.id],to:r.owner})),battles:(s.battles||[]).slice(0,(s.battles?.length||0)-battlesBefore).map(b=>({region:b.region,attacker:b.attacker.owner,attackerId:b.attacker.id,attackerMen:b.attacker.men,defender:b.defender.owner,defenderId:b.defender.id,defenderMen:b.defender.men,attackerWins:b.attackerWins,lossA:b.lossA,lossD:b.lossD,powerA:b.attacker.power,powerD:b.defender.power})),caesarMen:s.armies.filter(a=>a.owner==='caesar').reduce((n,a)=>n+a.men,0),senateMen:s.armies.filter(a=>a.owner==='senate').reduce((n,a)=>n+a.men,0),senateArmies:s.armies.filter(a=>a.owner==='senate'&&a.men>0).length});
  if(i<3||i%6===5||s.defeat)trace.push({month:date(s)-begin,regions:s.regions.filter(r=>r.owner==='caesar').length,armies:s.armies.filter(a=>a.owner==='caesar'&&a.men>0).length,men:s.armies.filter(a=>a.owner==='caesar').reduce((n,a)=>n+a.men,0),treasury:s.factions.caesar.treasury,food:s.factions.caesar.food,wars:s.wars.filter(w=>w.includes('caesar')).length});
  if(s.defeat)break;
 }
 return {seed,plan,opening,months:date(s)-begin,defeat:!!s.defeat,actions,trace,...(battleTrace.length?{battleTrace}:{})};
}
