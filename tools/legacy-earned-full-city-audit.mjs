// Audit whether a city can reach all 12 sites from actual finalized campaigns
// without importing or editing the permanent Laurel balance.
import assert from 'node:assert/strict';
import {newGrandGame,tick} from '../engine.js';
import {endCampaign} from '../achievement-system.js';
import {loadProfile,recordCampaign,purchase,BUILDINGS,exportProfile,importProfile,settleMuseumMilestones} from '../legacy/legacy-core.js';
import {castGrainVote} from '../legacy/senate-vote.js';
import {decidePetition} from '../legacy/civic.js';

let profile=loadProfile({getItem:()=>null});
const grain=process.argv.includes('--grain'),estate=process.argv.includes('--estate');
const prices=Object.entries(BUILDINGS).filter(([,site])=>site.price>0).map(([id])=>id);
const purchaseOrder=['camp','museum','temple','circus','library','harbor','court','intelligence','palace'];
assert.deepEqual(prices.sort(),[...purchaseOrder].sort());
const history=[];
for(let run=0;run<20&&profile.buildings.length<12;run++){
 const campaign=newGrandGame('senate');campaign.seed=14+run;campaign.difficulty='standard';
 let months=0;
 while(months<36&&!campaign.achievementState?.finalized){tick(campaign);months++}
 if(!campaign.achievementState?.finalized)endCampaign(campaign,'retired');
 const earned=recordCampaign(profile,campaign),before=profile.coins;
 assert.ok(earned.length>0,`campaign ${run+1} must earn a real milestone`);
 assert.deepEqual(recordCampaign(profile,campaign),[],'a repeated settlement must not pay again');
 if(run===0){assert.equal(decidePetition(profile,'doorway',0).ok,true);assert.equal(decidePetition(profile,'grain',0).ok,true)}
 if(grain&&run===0)assert.ok(castGrainVote(profile,'public').passed);
 if(grain&&run===1)assert.ok(decidePetition(profile,'grain-public',0).ok);
 if(grain&&run===2)assert.ok(decidePetition(profile,'grain-witnesses',0).ok);
 if(estate){
  assert.equal(profile.settledRunIds.length,run+1);
  assert.equal(profile.civicTerms,run+1);
  assert.equal(profile.coins,before+(run===0?140+(grain?50:0):grain&&run<=2?70:0));
  if(run===0){
   assert.equal(decidePetition(profile,'villa',2).gained,70);
   assert.equal(decidePetition(profile,'villa-contract',0).ok,false);
  }else{
   const ruling=decidePetition(profile,'villa-contract',0);
   assert.equal(ruling.ok,run===1);
   if(run===1)assert.equal(ruling.gained,70);
  }
 }
 const opened=[];
 for(const id of purchaseOrder){
  if(profile.buildings.includes(id))continue;
  if(profile.coins<BUILDINGS[id].price||BUILDINGS[id].requires&&!profile.buildings.includes(BUILDINGS[id].requires))break;
  assert.equal(purchase(profile,id).ok,true);opened.push(id);
  settleMuseumMilestones(profile);
 }
 profile=importProfile(exportProfile(profile));
 assert.ok(Number.isFinite(profile.coins)&&profile.coins>=0);
 assert.equal(new Set(profile.archive.map(record=>record.id)).size,profile.archive.length);
 history.push({run:run+1,months,result:campaign.achievementState.result,earned,laurels:profile.coins,opened,sites:profile.buildings.length,awardBalance:before});
}
assert.equal(profile.buildings.length,12,'real campaigns and city decisions must fund every site within 20 runs');
assert.equal(profile.archive.length,history.length);
console.log(JSON.stringify({campaigns:history.length,months:history.reduce((sum,run)=>sum+run.months,0),sites:profile.buildings,remainingLaurels:profile.coins,history},null,2));
