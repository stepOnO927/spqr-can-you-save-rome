import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,tick,upgradeSave,issueMilitaryOrder,previewMarch,previewRoute,startExpedition,resumeExpedition} from '../engine.js?v=world-main-merge-1';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {generatedWildernessSites} from '../local-generation.js';
import {localEntity} from '../local-polities.js';
import {wildernessSurveyQuote,startWildernessSurvey,advanceWildernessSurveys,chooseAiWildernessSurvey,wildernessCharterQuote,requestWildernessCharter} from '../frontier-wilderness.js';
import {footholdQuote,startFoothold,chooseAiFoothold,footholdSupplyRoute,footholdShipmentQuote,footholdShipmentRouteOpen,stockFoothold,advanceFootholds} from '../foothold.js';
import {supplyNetwork} from '../expedition-supply.js';
import {planRoutes} from '../route-planner.js';
import {proposeAgreement} from '../agreements.js?v=world-main-merge-1';
import {startLocalCampaign,localRecruit} from '../local-campaign.js';
import {militaryAccessStatus,activeWildernessCharter} from '../border-access.js?v=world-main-merge-1';
import {validPlayableCampaign} from '../local-campaign-save.js';
import {localDiscoveryLevel} from '../local-discovery.js?v=world-main-merge-1';
import {inspectState} from '../inspector-diagnostics.js?v=world-main-merge-1';

const start=(seed=1)=>configureStartingDifficulty(newGame('senate'),'expert',false,{localSeed:seed});
const wilds=state=>state.regions.flatMap(region=>region.localEntities||[]).filter(entity=>entity.proceduralWilderness);

test('a city rents a neighboring frontier, surveys it, builds and supplies a camp without gaining title',()=>{
 const state=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:273});
 startLocalCampaign(state,'generated:narbo');
 const city=localEntity(state,state.player),site=localEntity(state,'generated-wilderness:gaul');
 const host=state.regions.find(region=>region.id===site.theater),owner=host.owner;
 const militia=state.armies.find(army=>army.owner===state.player);
 assert.equal(wildernessCharterQuote(state,site.id).ok,true);
 assert.equal(militaryAccessStatus(state,state.player,site.theater).allowed,false);
 state.factions[state.player].treasury=150;state.factions[state.player].food=100;state.factions[state.player].manpower=1000;
 const hostTreasury=state.factions[owner].treasury;
 const charter=requestWildernessCharter(state,site.id);
 assert.equal(charter.accepted,true);assert.equal(state.factions[owner].treasury,hostTreasury+4);
 assert.equal(city.treasury,state.factions[state.player].treasury);
 assert.equal(activeWildernessCharter(state,site,state.player),true);
 assert.equal(militaryAccessStatus(state,state.player,site.theater).basis,'outpost_charter');
 assert.equal(militaryAccessStatus(state,state.player,'hispaniaN').allowed,false);
 assert.equal(footholdQuote(state,site.id).reason,'no_rights');
 for(let i=0;i<6;i++)assert.equal(localRecruit(state),true);
 assert.ok(militia.men>=1000);militia.region=site.theater;
 assert.equal(startWildernessSurvey(state,site.id).ok,true);
 state.month=2;advanceWildernessSurveys(state);
 state.month=3;advanceWildernessSurveys(state);
 assert.ok(site.wilderness.surveyedBy[state.player]);
 const route=footholdSupplyRoute(state,site.id,state.player);
 assert.deepEqual(route.nodes,['narbo','gaul']);
 assert.equal(startFoothold(state,site.id).ok,true);
 state.month=4;advanceFootholds(state);assert.equal(site.foothold.level,1);
 assert.equal(stockFoothold(state,site.id,state.player,4).ok,true);
 for(let i=0;i<route.months;i++){state.month=5+i;advanceFootholds(state)}
 assert.equal(site.foothold.stockFood,4);
 assert.equal(site.controller,null);assert.equal(site.legalSovereign,owner);assert.equal(host.owner,owner);
 assert.equal(validPlayableCampaign(state),true);
 const restored=upgradeSave(JSON.parse(JSON.stringify(state)));
 assert.equal(activeWildernessCharter(restored,localEntity(restored,site.id),restored.player),true);
 assert.equal(inspectState(restored).filter(f=>f.severity==='fatal').length,0);
 host.owner='senate';assert.equal(activeWildernessCharter(state,site,state.player),false);
 assert.equal(wildernessCharterQuote(state,site.id).ok,true,'a changed host may issue a new charter');
 advanceFootholds(state);assert.equal(site.foothold,null);
 const forged=JSON.parse(JSON.stringify(restored));
 localEntity(forged,site.id).wilderness.charter.until=forged.year*12+forged.month+300;
 assert.equal(validPlayableCampaign(forged),false);
 assert.ok(inspectState(forged).some(f=>f.code==='invalid-wilderness-charter'));
});

test('a hostile host can refuse an outpost charter without opening passage',()=>{
 const state=configureStartingDifficulty(newGame('caesar'),'expert',false,{localSeed:273});
 startLocalCampaign(state,'generated:narbo');
 const site=localEntity(state,'generated-wilderness:gaul'),before=state.factions[state.player].treasury;
 const reply=requestWildernessCharter(state,site.id);
 assert.equal(reply.ok,true);assert.equal(reply.accepted,false);assert.equal(reply.fee,2);
 assert.equal(state.factions[state.player].treasury,before-2);
 assert.equal(site.wilderness.charter,undefined);
 assert.equal(militaryAccessStatus(state,state.player,site.theater).allowed,false);
 assert.equal(validPlayableCampaign(state),true);
});

test('a site charter supplies its own camp but cannot carry convoys through the host theater',()=>{
 const state=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:273});
 startLocalCampaign(state,'generated:narbo');
 const actor=state.player,site=localEntity(state,'generated-wilderness:hispaniaN'),village=localEntity(state,'generated-independent-village:hispaniaS');
 state.factions[actor].treasury=150;state.factions[actor].food=100;
 assert.equal(requestWildernessCharter(state,site.id).accepted,true);
 site.wilderness.surveyedBy[actor]={year:state.year,month:state.month};
 assert.deepEqual(footholdSupplyRoute(state,site.id,actor)?.nodes,['narbo','hispaniaN'],'the charter permits its own surveyed camp');
 const far=state.regions.find(region=>region.id==='hispaniaS');
 far.owner=actor;far.administrativeStatus='occupied';village.controller=actor;
 village.foothold={owner:actor,level:1,stockFood:0,project:null,shipments:[]};
 assert.equal(footholdSupplyRoute(state,village.id,actor),null,'a site-only charter cannot become a corridor to another theater');
 assert.equal(footholdShipmentQuote(state,village.id,actor,4).reason,'route_cut');
 const oldCargo={owner:actor,route:['narbo','hispaniaN','hispaniaS'],leg:0};
 assert.equal(footholdShipmentRouteOpen(state,village.id,oldCargo),false,'a saved convoy must recheck the charter boundary');
 const home=state.regions.find(region=>region.id==='narbo');home.owner=actor;home.administrativeStatus='integrated';
 assert.equal(supplyNetwork(state,actor).has('hispaniaS'),false,'field supply cannot pass through the site-only charter');
 const corridor=state.regions.find(region=>region.id==='hispaniaN');corridor.owner=actor;corridor.administrativeStatus='occupied';
 assert.deepEqual(footholdSupplyRoute(state,village.id,actor)?.nodes,['narbo','hispaniaN','hispaniaS']);
 assert.equal(footholdShipmentQuote(state,village.id,actor,4).ok,true);
 assert.equal(footholdShipmentRouteOpen(state,village.id,oldCargo),true);
 assert.equal(supplyNetwork(state,actor).has('hispaniaS'),true);
});

test('a chartered city militia can march along the real road into its frontier theater',()=>{
 const state=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:273});
 startLocalCampaign(state,'generated:narbo');
 const militia=state.armies.find(army=>army.owner===state.player);
 assert.equal(issueMilitaryOrder(state,militia.id,'move','gaul').ok,false);
 assert.equal(requestWildernessCharter(state,'generated-wilderness:gaul').accepted,true);
 assert.equal(issueMilitaryOrder(state,militia.id,'move','gaul').ok,true);
 const months=militia.move.totalMonths;
 for(let i=0;i<months;i++)tick(state);
 assert.equal(militia.region,'gaul');assert.equal(militia.move,null);
 assert.equal(state.regions.find(region=>region.id==='gaul').owner,'caesar');
});

test('a site charter admits a militia to its site but cannot carry a route or saved expedition onward',()=>{
 const state=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:273});
 startLocalCampaign(state,'generated:narbo');
 const actor=state.player,militia=state.armies.find(unit=>unit.owner===actor);
 state.factions[actor].treasury=150;state.factions[actor].food=100;
 assert.equal(requestWildernessCharter(state,'generated-wilderness:hispaniaN').accepted,true);
 const south=state.regions.find(region=>region.id==='hispaniaS');south.owner=actor;south.administrativeStatus='occupied';
 const route=['narbo','hispaniaN','hispaniaS'];
 assert.equal(previewRoute(state,militia.id,['hispaniaN']).ok,true,'the chartered site remains reachable');
 const candidate=planRoutes(state,militia.id,'hispaniaS').routes.find(item=>item.nodes.join('|')===route.join('|'));
 assert.equal(candidate?.status,'requires_permission');
 assert.equal(previewRoute(state,militia.id,['hispaniaS']).ok,false);
 assert.equal(startExpedition(state,militia.id,route).reason,'route_unconfirmed');
 militia.region='hispaniaN';
 assert.equal(previewMarch(state,militia.id,'narbo').ok,true,'the city militia may return home');
 assert.equal(previewMarch(state,militia.id,'hispaniaS').reason,'peace');
 militia.expedition={destination:'hispaniaS',nodes:route,nextIndex:1,status:'paused',reason:'permission'};
 const saved=upgradeSave(structuredClone(state));
 assert.equal(resumeExpedition(saved,militia.id).ok,false,'a saved order must recheck its passage right');
 assert.equal(saved.armies.find(unit=>unit.id===militia.id).expedition.reason,'permission');
 assert.equal(inspectState(saved).filter(f=>f.severity==='fatal').length,0);
 militia.region='narbo';militia.expedition=null;
 state.relations[[actor,'senate'].sort().join(':')]=70;
 assert.equal(proposeAgreement(state,actor,'senate','military_access',{
  access:{permittedParty:actor,permittedTerritories:['hispaniaN']}
 }).ok,true);
 assert.equal(militaryAccessStatus(state,actor,'hispaniaN').basis,'limited_treaty');
 assert.equal(previewRoute(state,militia.id,['hispaniaS']).ok,true,'the separate passage treaty opens the corridor');
 assert.equal(startExpedition(state,militia.id,route).ok,true);
});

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
