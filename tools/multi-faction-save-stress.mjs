// Exercise long, unattended campaigns and the same export/import path as the UI.
// This catches state corruption; it does not assess player-choice balance.
import assert from 'node:assert/strict';
import {newGrandGame,tick} from '../engine.js';
import {exportCampaign,importCampaign} from '../save-files.js';

const factions=['caesar','senate','egypt','parthia'];
const seeds=[101,503,2027];
const results=[];
const policies=state=>Object.fromEntries(Object.entries(state.development).map(([id,d])=>[id,{
 slots:d.slots,adoption:d.adoption,expansion:d.expansion,knownIdeas:d.knownIdeas
}]));
const fingerprint=state=>({policies:policies(state),date:`${state.month}/${Math.abs(state.year)} BCE`,finalized:state.achievementState?.finalized||false,result:state.achievementState?.result||null,territories:state.regions.filter(region=>region.owner===state.player).length,battles:state.battles.length,treasury:state.factions[state.player].treasury,food:state.factions[state.player].food});
for(const player of factions)for(const seed of seeds){
 let state=newGrandGame(player);state.seed=seed;state.difficulty='standard';
 const startId=state.legacyRunId;let maxSaveBytes=0;
 for(let month=1;month<=120;month++){
  if(!state.achievementState?.finalized)tick(state);
  for(const faction of Object.values(state.factions))for(const key of ['treasury','food','manpower','stability','legitimacy']){
   assert.ok(Number.isFinite(faction[key]),`${player}/${seed}/${month}: ${key} must stay finite`);
  }
  if([18,60,120].includes(month)){
   const before=structuredClone(policies(state));
   const prior={year:state.year,month:state.month,regions:state.regions.length,armies:state.armies.length,awards:JSON.stringify(state.achievementState?.completed)};
   const save=exportCampaign(state),bytes=Buffer.byteLength(save);maxSaveBytes=Math.max(maxSaveBytes,bytes);
   assert.ok(bytes<=5_000_000,`${player}/${seed}/${month}: exported save must fit the UI upload limit`);
   state=importCampaign(save);
   assert.deepEqual(policies(state),before,player+" policies changed on reload at month "+month);
   assert.deepEqual({year:state.year,month:state.month,regions:state.regions.length,armies:state.armies.length,awards:JSON.stringify(state.achievementState?.completed)},prior);
   assert.equal(state.legacyRunId,startId,'reload must keep the same permanent reward identity');
  }
 }
 if(seed===101){
  const continuous=newGrandGame(player);continuous.seed=seed;continuous.difficulty='standard';
  for(let month=1;month<=120;month++)if(!continuous.achievementState?.finalized)tick(continuous);
  assert.deepEqual(fingerprint(state),fingerprint(continuous),`${player}: reloading must not change the outcome or economy`);
 }
 const {policies:checked,...summary}=fingerprint(state);
 results.push({player,seed,maxSaveBytes,...summary});
}
console.log(JSON.stringify(results,null,2));
