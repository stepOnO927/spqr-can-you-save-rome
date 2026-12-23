import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame} from '../engine.js';
import {endCampaign,evaluateAchievements} from '../achievement-system.js';
import {recordCampaign,loadProfile,exportProfile,importProfile} from './legacy-core.js';
import {decidePetition,availablePetitions} from './civic.js';
import {landDocket} from './land-docket.js';
import {emergencyDocket} from './grain-docket.js';

const fresh=()=>loadProfile({getItem:()=>null});
const restore=p=>importProfile(exportProfile(p));
const win=newGrandGame('senate');
win.victory=true;
endCampaign(win,'victory');
const retired=newGrandGame('caesar');
endCampaign(retired,'retired');

for(const limit of [50,100])test('continued victory ending in defeat remains a defeat past '+limit+' entries',()=>{
 let p=fresh();
 if(limit===100)p.purchases.push('archive-capacity');
 const s=newGrandGame('caesar');
 s.victory=true;
 evaluateAchievements(s);
 decidePetition(p,'veteran',0);
 recordCampaign(p,s);
 assert.equal(landDocket(p),null);
 assert.equal(emergencyDocket(p),null);
 endCampaign(s,'defeat');
 recordCampaign(p,s);
 assert.ok(p.achievements.some(a=>a.id==='victory'&&a.claimed));
 // Simulate a legacy city with only the original archive and victory award.
 delete p.nonTriumphIds;delete p.lastDefeatId;
 p=restore(p);
 for(let i=0;i<limit;i++)recordCampaign(p,{...retired,legacyRunId:'other-'+i});
 assert.equal(p.archive.length,limit);
 assert.ok(!p.archive.some(a=>a.id===s.legacyRunId));
 p=restore(p);
 assert.equal(p.triumphs.length,0);
 assert.equal(landDocket(p),null);
 assert.equal(emergencyDocket(p).runId,s.legacyRunId);
 assert.ok(decidePetition(p,'routed-levies',0).ok);
 assert.equal(p.decisions.at(-1).runId,s.legacyRunId);
 const before=p.coins;
 recordCampaign(p,{...win,legacyRunId:s.legacyRunId});
 assert.equal(restore(p).triumphs.length,0);
 assert.equal(p.coins,before);
});

for(const [choice,first] of ['allotment-well','allotment-harvest','allotment-pay'].entries()){
 for(const [appeal,last] of ['allotment-roll','allotment-fee'].entries()){
  test(first+' leads only to '+last+' and remembers the same campaign',()=>{
   let p=fresh();
   decidePetition(p,'veteran',choice);
   assert.equal(landDocket(p),null);
   recordCampaign(p,win);
   p=restore(p);
   assert.deepEqual(availablePetitions(p).filter(a=>a.id.startsWith('allotment-')).map(a=>a.id),[first]);
   assert.equal(decidePetition(p,first,appeal).gained,70);
   assert.equal(landDocket(p).remaining,2);
   recordCampaign(p,win);
   assert.equal(decidePetition(p,last,0).ok,false);
   decidePetition(p,'doorway',0);
   assert.equal(landDocket(p).remaining,1);
   decidePetition(p,'inheritance',0);
   recordCampaign(p,{...win,legacyRunId:'later-win'});
   p=restore(p);
   assert.equal(landDocket(p).next.id,last);
   assert.equal(decidePetition(p,last,1).gained,70);
   assert.equal(p.decisions.at(-1).runId,win.legacyRunId);
   const balance=p.coins;
   p=restore(p);
   assert.equal(decidePetition(p,last,0).ok,false);
   assert.equal(p.coins,balance);
   assert.equal(landDocket(p),null);
  });
 }
}
