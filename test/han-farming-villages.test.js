import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {REGIONS} from '../data.js?v=world-main-merge-1';
import {VILLAGE_GENERATION_BANDS,INDEPENDENT_VILLAGE_SITES,generatedIndependentVillages,nextVillageLeader} from '../local-generation.js?v=world-main-merge-1';
import {startVillageProject,advanceVillages,takeVillageFood} from '../local-villages.js';
import {localDiscoveryLevel} from '../local-discovery.js';
import {validPlayableCampaign} from '../local-campaign-save.js';

const core=['hanGuanzhong','hanHenan','hanShu'];
const ids=new Set(REGIONS.map(r=>r.id));
const oldIds=new Set([...ids].filter(id=>!core.includes(id)));
const opening=seed=>configureStartingDifficulty(newGame('han'),'expert',false,{localSeed:seed});
const villages=s=>s.regions.flatMap(r=>r.localEntities||[]).filter(e=>e.proceduralIndependentVillage);
const get=(s,theater)=>villages(s).find(e=>e.theater===theater);

test('Han farming settlements use regional names, coexist with sparse frontier and respect the shared budget',()=>{
 const appearances={},names=new Map(),leaders=new Map();
 for(const id of core){
  names.set(id,new Set());leaders.set(id,new Set());
  const site=INDEPENDENT_VILLAGE_SITES.find(s=>s.theater===id);
  assert.match(site.contextSource,/漢書\/卷028$/);
 }
 for(let seed=1;seed<=512;seed++){
  let previous=[];
  for(const [mode,[min,max]] of Object.entries(VILLAGE_GENERATION_BANDS)){
   const group=generatedIndependentVillages(seed,mode,ids);
   assert.ok(group.length>=min&&group.length<=max);
   assert.equal(new Set(group.map(e=>e.name[1])).size,group.length);
   assert.equal(new Set(group.map(e=>e.theater)).size,group.length);
   for(const before of previous){
    const after=group.find(v=>v.id===before.id);
    assert.ok(after);
    assert.deepEqual(after.name,before.name);
    for(const key of ['population','foodProduction','storedFood'])assert.ok(after.village[key]>=before.village[key],key);
    assert.ok(after.treasury>=before.treasury);
   }
   previous=group;
   for(const e of group){
    const v=e.village;
    assert.ok(v.storedFood>=2*v.foodNeed&&v.storedFood<=12);
    if(mode==='expert')appearances[e.theater]=(appearances[e.theater]||0)+1;
    if(!core.includes(e.theater))continue;
    assert.match(e.description[1],/架空模拟/);
    assert.equal(e.historical,false);
    assert.ok(v.foodProduction>v.foodNeed);
    names.get(e.theater).add(e.name[1]);
    leaders.get(e.theater).add(v.leader[1]);
    assert.notDeepEqual(nextVillageLeader(e.theater,v.leader,seed),v.leader);
   }
  }
 }
 for(const id of core){
  assert.ok(appearances[id]<512&&appearances[id]>appearances.hanHexi&&appearances[id]>appearances.shanshanOasis);
  assert.ok(names.get(id).size>=12&&leaders.get(id).size===8);
  for(const other of core.filter(x=>x!==id)){
   assert.ok([...names.get(id)].every(n=>!names.get(other).has(n)));
   assert.ok([...leaders.get(id)].every(n=>!leaders.get(other).has(n)));
  }
 }
});

test('a full Eurasian farming draw keeps a random Han basin without displacing oasis sites or adding free stock',()=>{
 const farmCount=new Set(),available=new Set(core),chosen=new Set();
 for(let seed=1;seed<=512;seed++){
  const drawn=generatedIndependentVillages(seed,'expert',ids);
  const farms=drawn.filter(e=>available.has(e.theater));
  assert.ok(farms.length>=1&&farms.length<=3);
  farmCount.add(farms.length);
  if(farms.length===1)chosen.add(farms[0].theater);
  const classic=generatedIndependentVillages(seed,'expert',oldIds);
  assert.equal(drawn.length,classic.length);
  assert.ok(!classic.some(e=>available.has(e.theater)));
 }
 assert.deepEqual(farmCount,new Set([1,2,3]));
 assert.deepEqual(chosen,available);
 // The original last slot is Hexi, so an earlier non-oasis slot must move.
 const group=generatedIndependentVillages(85,'expert',ids);
 assert.equal(group.at(-1).theater,'hanHexi');
 assert.ok(group.some(e=>available.has(e.theater)));
});

test('a Shu irrigation order uses real monthly village rules after save and does not change neighboring settlements',()=>{
 let s=opening(48);
 for(const theater of core){
  const site=get(s,theater);
  assert.equal(site.controller,'han');
  assert.equal(site.legalSovereign,'han');
  assert.equal(localDiscoveryLevel(s,'han',site.id),5);
  assert.equal(localDiscoveryLevel(s,'caesar',site.id),0);
  assert.equal(takeVillageFood(s,site.id,'caesar').reason,'control');
 }
 const shu=get(s,'hanShu'),funds=s.factions.han.treasury,food=s.factions.han.food;
 assert.ok(startVillageProject(s,shu.id,'irrigation').ok);
 assert.equal(s.factions.han.treasury,funds-10);
 assert.equal(s.factions.han.food,food-2);
 for(let month=1;month<=3;month++){
  s=upgradeSave(JSON.parse(JSON.stringify(s)));
  assert.ok(validPlayableCampaign(s));
  s.month++;
  advanceVillages(s);
  assert.equal(get(s,'hanShu').village.irrigation,month===3?1:0);
  assert.equal(get(s,'hanHenan').village.irrigation,0);
  assert.equal(get(s,'hanGuanzhong').village.irrigation,0);
 }
});

test('the expanded village list never redraws an existing pre-expansion oasis save',()=>{
 const s=opening(36);
 const old=generatedIndependentVillages(36,'expert',oldIds);
 assert.ok(old.some(e=>e.theater==='shanshanOasis'));
 assert.equal(get(s,'shanshanOasis'),undefined);
 for(const r of s.regions){
  const i=r.localEntities?.findIndex(e=>e.proceduralIndependentVillage)??-1;
  const prior=old.find(e=>e.theater===r.id);
  if(i>=0)r.localEntities.splice(i,1);
  if(prior){
   r.localEntities??=[];
   r.localEntities.push({...prior,controller:r.owner,legalSovereign:r.owner,militaryOccupier:null,administrativeStatus:'integrated',overlord:null,access:{},pending:null,siege:null,administrationProject:null,resistance:0,lastOfferAt:{}});
  }
 }
 const restored=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.deepEqual(villages(restored).map(e=>e.id).sort(),old.map(e=>e.id).sort());
 assert.deepEqual(get(restored,'shanshanOasis').village,old.find(e=>e.theater==='shanshanOasis').village);
 assert.equal(core.some(id=>get(restored,id)),false);
});
