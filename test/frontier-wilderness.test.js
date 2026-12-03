import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,tick,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {generatedWildernessSites} from '../local-generation.js';
import {localEntity} from '../local-polities.js';
import {wildernessSurveyQuote,startWildernessSurvey,advanceWildernessSurveys,chooseAiWildernessSurvey} from '../frontier-wilderness.js';
import {footholdQuote,startFoothold,chooseAiFoothold} from '../foothold.js';
import {localDiscoveryLevel} from '../local-discovery.js?v=world-main-merge-1';
import {inspectState} from '../inspector-diagnostics.js?v=world-main-merge-1';

const start=(seed=1)=>configureStartingDifficulty(newGame('senate'),'expert',false,{localSeed:seed});
const wilds=state=>state.regions.flatMap(region=>region.localEntities||[]).filter(entity=>entity.proceduralWilderness);

test('wilderness sites are seeded, sparse, classified and never free sovereign claims',()=>{
 for(const seed of [1,2,42,71]){
  const state=start(seed),sites=wilds(state),again=wilds(start(seed));
  assert.ok(sites.length>=3&&sites.length<=4);
  assert.deepEqual(sites,again);
  assert.equal(state.world.localGeneration.wildernessCount,sites.length);
  assert.equal(new Set(sites.map(site=>site.theater)).size,sites.length);
  assert.equal(state.regions.length-sites.length>sites.length,true);
  for(const site of sites){
   const host=state.regions.find(region=>region.id===site.theater);
   assert.equal(site.controller,null);
   assert.equal(site.legalSovereign,host.owner);
   assert.equal(site.administrativeStatus,'unadministered_land');
   assert.equal(site.historical,false);
   assert.equal(site.spatialAccuracy,'fictional_approximate_point');
   assert.ok(['difficult','seasonal','impassable'].includes(site.wilderness.passability));
   assert.equal(footholdQuote(state,site.id,'senate').ok,false);
  }
  assert.equal(inspectState(state).filter(f=>f.code.startsWith('invalid-generated-wilderness')||f.code==='invalid-local-controller').length,0);
 }
 const options=generatedWildernessSites(1,new Set(['gaul']));assert.equal(options.length,1);
 const syrian=generatedWildernessSites(1,new Set(['syria']))[0];
 assert.equal(syrian.contextSource,'https://pleiades.stoa.org/places/668331');
 assert.match(syrian.description[0],/fictional gameplay estimates/);
 assert.equal(syrian.historical,false);
 for(const [theater,place] of [['gaul','138207'],['egyptUpper','786123']]){
  const site=generatedWildernessSites(1,new Set([theater]))[0];
  assert.equal(site.contextSource,`https://pleiades.stoa.org/places/${place}`);
  assert.match(site.description[0],/simulated/);
  assert.equal(site.spatialAccuracy,'fictional_approximate_point');
 }
});

test('survey costs resources, needs a local party, pauses when it leaves and preserves legal title',()=>{
 const state=start(1),site=localEntity(state,'generated-wilderness:hispaniaN');
 assert.ok(site);const owner=site.legalSovereign,host=state.regions.find(region=>region.id===site.theater);
 const first=footholdQuote(state,site.id,'senate');assert.equal(first.reason,'no_rights');
 const party=state.armies.find(army=>army.owner==='senate'&&army.region===site.theater&&army.men>=1000);
 assert.ok(party);const treasury=state.factions.senate.treasury,food=state.factions.senate.food;
 assert.equal(startWildernessSurvey(state,site.id,'senate').ok,true);
 assert.equal(state.factions.senate.treasury,treasury-4);assert.equal(state.factions.senate.food,food-1);
 assert.equal(startWildernessSurvey(state,site.id,'senate').reason,'busy');
 party.region='italiaN';state.month=2;assert.equal(advanceWildernessSurveys(state).length,0);assert.equal(site.wilderness.surveyProject.remaining,2);
 party.region=site.theater;assert.equal(advanceWildernessSurveys(state).length,0);assert.equal(site.wilderness.surveyProject.remaining,1);
 assert.equal(advanceWildernessSurveys(state).length,0);assert.equal(site.wilderness.surveyProject.remaining,1);
 state.month=3;assert.deepEqual(advanceWildernessSurveys(state),[{id:site.id,actor:'senate',theater:site.theater}]);
 assert.equal(site.wilderness.surveyProject,null);assert.ok(site.wilderness.surveyedBy.senate);
 assert.equal(localDiscoveryLevel(state,'senate',site.id),4);
 assert.equal(site.controller,null);assert.equal(site.legalSovereign,owner);assert.equal(host.owner,owner);
 assert.equal(footholdQuote(state,site.id,'senate').ok,true);
 assert.equal(startFoothold(state,site.id,'senate').ok,true);
 assert.equal(site.foothold.owner,'senate');assert.equal(site.foothold.level,0);
 const loaded=upgradeSave(JSON.parse(JSON.stringify(state)));
 assert.deepEqual(localEntity(loaded,site.id),site);
 assert.equal(footholdQuote(loaded,site.id,'senate').reason,'in_progress');
 assert.equal(inspectState(loaded).filter(f=>f.code.startsWith('invalid-generated-wilderness')||f.code==='invalid-local-controller').length,0);
});

test('impassable local features cannot be surveyed or settled',()=>{
 const state=start(3),site=localEntity(state,'generated-wilderness:media');assert.ok(site);
 state.armies.push({owner:'senate',region:'media',men:2000,move:null});
 assert.equal(wildernessSurveyQuote(state,site.id,'senate').reason,'unavailable');
 assert.equal(startWildernessSurvey(state,site.id,'senate').ok,false);
 assert.equal(footholdQuote(state,site.id,'senate').reason,'maximum');
 assert.equal(site.maxFootholdLevel,0);
});

test('an advanced AI surveys only a held, supplied frontier and pays the ordinary field-party cost',()=>{
 const state=configureStartingDifficulty(newGame('caesar'),'expert',false,{localSeed:1});
 const site=localEntity(state,'generated-wilderness:hispaniaN'),party=state.armies.find(army=>army.id==='spain');
 assert.equal(chooseAiWildernessSurvey(state,'senate')?.id,site.id);
 state.difficulty='standard';assert.equal(chooseAiWildernessSurvey(state,'senate'),null);
 state.difficulty='expert';state.factions.senate.treasury=44;assert.equal(chooseAiWildernessSurvey(state,'senate'),null);
 state.factions.senate.treasury=100;party.move={to:'italiaN'};assert.equal(chooseAiWildernessSurvey(state,'senate'),null);
 const region=state.regions.find(place=>place.id===site.theater);
 party.move=null;region.supply=0;assert.equal(chooseAiWildernessSurvey(state,'senate'),null);
 region.supply=11;region.administrativeStatus='occupied';assert.equal(chooseAiWildernessSurvey(state,'senate'),null);
 region.administrativeStatus='integrated';region.owner='caesar';assert.equal(chooseAiWildernessSurvey(state,'senate'),null);
 region.owner='senate';
 const before={treasury:state.factions.senate.treasury,food:state.factions.senate.food};
 const selected=chooseAiWildernessSurvey(state,'senate');assert.equal(selected?.id,site.id);
 assert.equal(startWildernessSurvey(state,selected.id,'senate').ok,true);
 assert.equal(state.factions.senate.treasury,before.treasury-4);
 assert.equal(state.factions.senate.food,before.food-1);
 assert.equal(chooseAiWildernessSurvey(state,'senate'),null,'one court does not fund overlapping surveys');
 assert.equal(site.controller,null);assert.equal(site.legalSovereign,'senate');
});

test('an AI turn completes a paid survey then may build an outpost without annexing the wilderness',()=>{
 const state=configureStartingDifficulty(newGame('caesar'),'expert',false,{localSeed:1});
 const site=localEntity(state,'generated-wilderness:hispaniaN');
 const playerKnowledge=localDiscoveryLevel(state,'caesar',site.id);
 state.month=6;state.wars=[];
 tick(state);assert.equal(state.month,7);assert.equal(site.wilderness.surveyProject?.actor,'senate');
 tick(state);assert.equal(site.wilderness.surveyProject?.remaining,1);
 tick(state);assert.equal(site.wilderness.surveyProject,null);
 assert.equal(localDiscoveryLevel(state,'senate',site.id),4);
 assert.equal(localDiscoveryLevel(state,'caesar',site.id),playerKnowledge,'a foreign survey does not reveal its findings to the player');
 assert.equal(chooseAiFoothold(state,'senate')?.id,site.id,'the short surveyed-access window matters to the AI plan');
 tick(state);assert.equal(site.foothold?.project?.actor,'senate');
 assert.equal(site.foothold.level,0,'a funded outpost still takes time');
 tick(state);assert.equal(site.foothold.level,1);
 assert.equal(site.controller,null);assert.equal(site.legalSovereign,'senate');
 assert.equal(state.regions.find(region=>region.id===site.theater).owner,'senate');
 const loaded=upgradeSave(structuredClone(state));
 assert.equal(localEntity(loaded,site.id).foothold.level,1);
 assert.equal(localEntity(loaded,site.id).controller,null);
 assert.equal(inspectState(loaded).filter(f=>f.code.startsWith('invalid-generated-wilderness')||f.code==='invalid-local-controller').length,0);
});
