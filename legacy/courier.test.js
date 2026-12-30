import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeProfile,importProfile,exportProfile} from './legacy-core.js';
import {beginHarborDossier,closeHarborDossier,investigateCourier,courierFile} from './intelligence-case.js';

const fresh=()=>normalizeProfile({coins:120,buildings:['intelligence']});
const reload=p=>importProfile(exportProfile(p));

test('the follow-up needs a sealed harbor case and rejects stray action keys',()=>{
 const p=fresh();
 assert.equal(investigateCourier(p,'boatman'),false);
 for(const key of ['corroboration','constructor','unknown'])assert.equal(beginHarborDossier(p,key).ok,false);
 assert.equal(p.coins,120);
 assert.ok(beginHarborDossier(p,'registry').ok);
 assert.equal(closeHarborDossier(p,'constructor').ok,false);
 assert.equal(investigateCourier(p,'boatman'),false);
 assert.ok(closeHarborDossier(p,'audit').ok);
 assert.equal(investigateCourier(p,'compare'),false);
 assert.equal(investigateCourier(p,'constructor'),false);
 assert.ok(investigateCourier(p,'boatman'));
 p.coins=9;
 assert.equal(investigateCourier(p,'compare'),false);
 assert.equal(p.coins,9);
 assert.ok(investigateCourier(p,'seal'));
});

test('testimony, political consequences and payment survive import without duplicate settlement',()=>{
 for(const first of ['boatman','clerk'])for(const compare of [false,true])for(const decision of ['money','seal','trace']){
  let p=fresh();
  beginHarborDossier(p,'informant');
  closeHarborDossier(p,'accuse');
  const coins=p.coins,rep=p.politics.reputation,corruption=p.politics.corruption;
  p=reload(p);
  assert.ok(investigateCourier(p,first));
  p=reload(p);
  assert.equal(investigateCourier(p,'clerk'),false);
  if(compare){
   assert.ok(investigateCourier(p,'compare'));
   p=reload(p);
   assert.equal(investigateCourier(p,'compare'),false);
  }
  assert.ok(investigateCourier(p,decision));
  const saved=reload(p);
  assert.equal(saved.coins,coins-(compare?10:0));
  assert.deepEqual(courierFile(saved),courierFile(p));
  assert.equal(investigateCourier(saved,'trace'),false);
  assert.equal(investigateCourier(saved,'compare'),false);
  assert.deepEqual(saved.politics,p.politics);
  if(decision==='money')assert.equal(saved.politics.reputation,rep-5);
  if(decision==='trace')assert.equal(saved.politics.corruption,corruption-(compare?4:first==='clerk'?2:0));
  if(decision==='seal')assert.equal(saved.politics.corruption,corruption+1);
 }
});
