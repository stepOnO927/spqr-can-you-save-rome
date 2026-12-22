import test from 'node:test';
import assert from 'node:assert/strict';
import {loadProfile,exportProfile,importProfile,recordCampaign} from './legacy-core.js';
import {availablePetitions,decidePetition} from './civic.js';
import {castGrainVote} from './senate-vote.js';
import {grainDocket} from './grain-docket.js';
import {newGrandGame,tick} from '../engine.js';
import {endCampaign} from '../achievement-system.js';
const restore=p=>importProfile(exportProfile(p));
const fresh=()=>loadProfile({getItem:()=>null});
const cases=p=>availablePetitions(p).filter(c=>c.id.startsWith('grain-')).map(c=>c.id);

for(const branch of ['public','contract','audit','rejected'])for(const choice of [0,1]){
 test('grain vote '+branch+' follows ruling '+choice+' once through import',()=>{
  let p=fresh();
  assert.ok(decidePetition(p,'grain',0).ok);
  const pass=branch!=='rejected';
  p.politics.senate=p.politics.aristocrats=p.politics.people=p.politics.reputation=pass?85:10;
  assert.equal(castGrainVote(p,pass?branch:'public').passed,pass);
  assert.equal(grainDocket(p).remaining,2);
  assert.deepEqual(cases(p),[]);
  decidePetition(p,'doorway',0);
  assert.equal(grainDocket(p).remaining,1);
  assert.equal(decidePetition(p,'grain-'+branch,choice).ok,false);
  decidePetition(p,'inheritance',0);
  p=restore(p);
  assert.deepEqual(cases(p),['grain-'+branch]);
  assert.equal(decidePetition(p,'grain-'+branch,choice).gained,70);
  assert.equal(grainDocket(p).remaining,1);
  decidePetition(p,'bridge',0);
  p=restore(p);
  const hearing=choice?'grain-magistrate':'grain-witnesses';
  assert.deepEqual(cases(p),[hearing]);
  const coins=p.coins;
  assert.equal(decidePetition(p,hearing,choice).gained,70);
  p=restore(p);
  assert.equal(grainDocket(p),null);
  assert.equal(decidePetition(p,hearing,choice).ok,false);
  assert.equal(p.coins,coins+70);
  assert.equal(p.decisions.at(-1).coinsClaimed,70);
 });
}
test('only a new finalized campaign of at least twelve months advances one hearing',()=>{
 let p=fresh();
 const play=months=>{
  const s=newGrandGame('senate');s.seed=14;
  for(let i=0;i<months;i++)tick(s);
  return s;
 };
 const first=play(12);
 endCampaign(first,'retired');recordCampaign(p,first);
 decidePetition(p,'grain',0);castGrainVote(p,'public');
 p=restore(p);
 recordCampaign(p,first);
 const brief=play(1);endCampaign(brief,'retired');recordCampaign(p,brief);
 const next=play(12);
 recordCampaign(p,next);
 assert.equal(grainDocket(p).remaining,2);
 endCampaign(next,'retired');recordCampaign(p,next);
 assert.deepEqual(cases(p),['grain-public']);
 decidePetition(p,'grain-public',0);
 recordCampaign(p,next);
 assert.equal(grainDocket(p).remaining,1);
});
test('legacy votes remain actionable and capped support records the actual gain',()=>{
 const p=fresh();
 decidePetition(p,'grain',0);
 p.senateVotes.push({id:'grain',motion:'public',passed:true});
 p.politics.people=99;
 assert.equal(decidePetition(p,'grain-public',0).effects.people,1);
 assert.equal(restore(p).decisions.at(-1).effects.people,1);
});

for(const choice of [0,1])test('a defeat opens a single emergency decree and the right claim '+choice,()=>{
 let p=fresh();
 const s=newGrandGame('senate');
 assert.equal(decidePetition(p,'routed-levies',choice).ok,false);
 endCampaign(s,'defeat');recordCampaign(p,s);
 assert.ok(decidePetition(p,'routed-levies',choice).ok);
 assert.equal(p.decisions.at(-1).runId,s.legacyRunId);
 const claim=choice?'inn-claims':'cart-claims';
 assert.equal(decidePetition(p,claim,0).ok,false);
 p=restore(p);
 decidePetition(p,'doorway',1);
 assert.equal(decidePetition(p,choice?'cart-claims':'inn-claims',0).ok,false);
 assert.ok(decidePetition(p,claim,0).ok);
 p=restore(p);
 const before=p.coins;
 recordCampaign(p,s);
 assert.equal(decidePetition(p,'routed-levies',choice).ok,false);
 assert.equal(decidePetition(p,claim,0).ok,false);
 assert.equal(p.coins,before);
 assert.equal(p.decisions.at(-1).runId,s.legacyRunId);
});
