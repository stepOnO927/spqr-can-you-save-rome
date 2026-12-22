import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,tick} from '../engine.js';
import {endCampaign} from '../achievement-system.js';
import {recordCampaign,loadProfile,exportProfile,importProfile} from './legacy-core.js';
import {decidePetition,availablePetitions} from './civic.js';
import {castGrainVote} from './senate-vote.js';
import {grainDocket} from './grain-docket.js';

const fresh=()=>loadProfile({getItem:()=>null});
const restore=p=>importProfile(exportProfile(p));
const pending=p=>availablePetitions(p).filter(c=>!p.decisions.some(d=>d.id===c.id)).map(c=>c.id);
function play(months){
 const s=newGrandGame('senate');s.seed=14;
 for(let i=0;i<months;i++)tick(s);
 endCampaign(s,'retired');
 return s;
}
const year=play(12),brief=play(11);

for(const [choice,id] of ['villa-relief','villa-reprisal','villa-contract'].entries()){
 test(id+' can return when the estate was the last ordinary petition',()=>{
  let p=fresh();
  for(const other of pending(p).filter(x=>x!=='villa'))assert.ok(decidePetition(p,other,0).ok);
  assert.ok(decidePetition(p,'villa',choice).ok);
  assert.deepEqual(pending(p),[]);
  recordCampaign(p,brief);
  assert.deepEqual(pending(p),[]);
  p=restore(p);
  recordCampaign(p,year);
  assert.deepEqual(pending(p),[id]);
  const before=p.coins;
  assert.equal(decidePetition(p,id,0).gained,70);
  p=restore(p);
  recordCampaign(p,year);
  assert.equal(decidePetition(p,id,0).ok,false);
  assert.equal(p.coins,before+70);
  assert.deepEqual(pending(p),[]);
 });
}
test('legacy estate rulings retain elapsed decisions and accept a new archived year',()=>{
 const p=fresh();
 p.decisions.push({id:'villa',choice:1},{id:'doorway',choice:0});
 assert.ok(!pending(p).includes('villa-reprisal'));
 recordCampaign(p,year);
 assert.ok(pending(restore(p)).includes('villa-reprisal'));
});
for(const limit of [50,100])test('a retired run outside the '+limit+'-entry archive cannot advance a new vote',()=>{
 let p=fresh();
 if(limit===100)p.purchases.push('archive-capacity');
 recordCampaign(p,year);
 for(let i=0;i<limit;i++)recordCampaign(p,{...brief,legacyRunId:'short-'+i});
 assert.equal(p.archive.length,limit);
 assert.ok(!p.archive.some(r=>r.id===year.legacyRunId));
 p=restore(p);
 decidePetition(p,'grain',0);
 castGrainVote(p,'public');
 const before=p.coins;
 recordCampaign(p,year);
 assert.equal(grainDocket(p).remaining,2);
 assert.equal(p.coins,before);
 assert.equal(p.archive[0].id,'short-'+(limit-1));
 recordCampaign(p,{...year,legacyRunId:'fresh-year'});
 assert.equal(grainDocket(p).remaining,0);
});
