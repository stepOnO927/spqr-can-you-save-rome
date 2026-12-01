import assert from 'node:assert/strict';
import {newGrandGame,tick,upgradeSave,nationalBudget} from '../engine.js';

// Observe the Egyptian court while another independent command is played.
// Reloading every two years also exercises old and ongoing dispute state.
for(const seed of (process.env.SPQR_COURT_SEED?[Number(process.env.SPQR_COURT_SEED)]:[101,503,2027])){
 let state=newGrandGame('parthia');state.seed=seed;
 const checkpoints=[];
 for(let month=1;month<=360;month++){
  tick(state);
  if(month%24===0)state=upgradeSave(structuredClone(state));
  if(month%60===0||process.env.SPQR_COURT_DETAIL==='1'&&month>=120&&month<=200&&month%6===0){
   const court=state.factions.egypt;
   checkpoints.push({month,stability:court.stability,treasury:court.treasury,food:court.food,budget:nationalBudget(state,'egypt').projectedNet,wars:state.wars.filter(war=>war.includes('egypt')),holdings:state.regions.filter(region=>region.owner==='egypt').length,leaders:state.world.leadership.egypt,claimants:state.world.claimants.egypt,disputeDuration:state.world.disputes.egypt?.duration||0,history:state.world.disputeHistory.filter(item=>item.faction==='egypt').slice(0,2).map(item=>item.outcome)});
   assert.ok(Number.isFinite(court.stability)&&Number.isFinite(court.treasury));
  }
 }
 console.log(JSON.stringify({seed,checkpoints}));
}
