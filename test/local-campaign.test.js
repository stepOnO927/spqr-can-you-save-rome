import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,tick,upgradeSave,issueMilitaryOrder} from '../engine.js';
import {configureStartingDifficulty} from '../difficulty.js';
import {playableLocalCities,startLocalCampaign,localCampaignCity,localRecruit,incorporatedMusterQuote,musterIncorporatedGuard,localTradeOffer,localTradePartners,localPeerCities,localPeerTradeOffer,localPeerAidOffer,localPeerGiftOffer,localPeerDefenseOffer,localPeerFactionOffer,peerTradeTrustNeeded,peerDefenseTrustNeeded,localProtectionOffer,localIndependenceOffer,advanceLocalCampaign,reconcileLocalCampaignRuler,reconcileLocalCampaignOfficers,hireLocalOfficer,localOfficerActive} from '../local-campaign.js';
import {createFictionalPerson} from '../dynasties.js';
import {assignSuccession} from '../characters.js';
import {localCareerPortraitUrl,localCivicOfficePosition,localRulerPortraitUrl} from '../local-ruler-portrait.js';
import {FACTIONS} from '../data.js?v=world-main-merge-1';
import {inspectState} from '../inspector-diagnostics.js';
import {receivedMail} from '../epistulae.js';
import {armyExpeditionSupply} from '../expedition-supply.js';
import {validPlayableCampaign} from '../local-campaign-save.js';
import {importSaves} from '../save-transfer.js';
import {localCouncilHtml} from '../local-campaign-ui.js';
import {captureOwnOrders,ownOrderUpdates,formatOwnOrder} from '../map-lab/turn-report.js';
import {localEntity,offerLocalContact,advanceLocalEntities,advanceLocalTrade,advanceLocalCivicEconomy,besiegeLocalEntity} from '../local-polities.js';
import {villageProjectQuote,startVillageProject,villageFoodQuote,takeVillageFood,advanceVillages} from '../local-villages.js';

const opening=(difficulty='standard')=>{const state=configureStartingDifficulty(newGame('caesar'),difficulty,false,{localSeed:2});const city=playableLocalCities(state).find(entity=>entity.procedural);assert.ok(city);const host=state.regions.find(region=>region.id===city.theater);const owner=host.owner;startLocalCampaign(state,city.id);return {state,city,host,owner}};

test('a player-controlled generated city does not send NPC offers or spend on autonomous defense',()=>{
 const {state,city,owner}=opening('expert');
 city.strategy=5;city.food=30;city.treasury=40;city.fort=0;
 for(const court of Object.values(state.factions))court.food=100;
 state.factions[owner].food=10;state.factions[owner].treasury=40;
 state.localDiscovery[owner][city.id]={level:3,year:state.year,month:state.month,source:'frontier'};
 state.month=4;advanceLocalEntities(state);
 assert.equal(city.npcTradeOffer,undefined);
 assert.equal(city.npcProtectorateOffer,undefined);
 state.month=12;advanceLocalEntities(state);
 assert.equal(city.lastFortified,undefined);
 assert.equal(city.fort,0);
});

test('a playable city may build and buy finite food in its own hinterland without taking the host theater',()=>{
 const state=configureStartingDifficulty(newGame('caesar'),'expert',false,{localSeed:9}),city=localEntity(state,'massilia');
 const village=state.regions.flatMap(region=>region.localEntities||[]).find(site=>site.proceduralCityVillage&&site.sponsor===city.id);
 assert.ok(village);startLocalCampaign(state,city.id);
 const host=state.regions.find(region=>region.id===city.theater),originalOwner=host.owner;
 state.factions[city.id].treasury=50;state.factions[city.id].food=20;city.treasury=50;city.food=20;
 assert.equal(villageProjectQuote(state,village.id,'granary').ok,true);
 assert.equal(startVillageProject(state,village.id,'granary').ok,true);
 assert.equal(state.factions[city.id].treasury,42);assert.equal(city.treasury,42);
 assert.equal(state.factions[city.id].food,18);assert.equal(city.food,18);
 const quote=villageFoodQuote(state,village.id),localFood=village.village.storedFood;
 assert.equal(quote.ok,true);assert.ok(quote.food<=localFood-village.village.foodNeed*2);
 assert.equal(takeVillageFood(state,village.id).ok,true);
 assert.equal(village.village.storedFood,localFood-quote.food);
 assert.equal(state.factions[city.id].food,18+quote.food);assert.equal(city.food,state.factions[city.id].food);
 assert.equal(city.treasury,state.factions[city.id].treasury);
 assert.equal(host.owner,originalOwner);
 village.village.market=1;
 const treasuryBeforeBudget=city.treasury;
 advanceLocalCivicEconomy(state);
 assert.equal(city.lastCivicBudget.hinterlandRevenue,1);
 assert.equal(city.treasury,treasuryBeforeBudget+city.lastCivicBudget.tax+1-city.lastCivicBudget.upkeep);
 host.owner=originalOwner==='caesar'?'senate':'caesar';
 advanceVillages(state);
 assert.equal(village.controller,city.id);assert.equal(village.legalSovereign,city.id);
 assert.equal(village.lastHostOwner,host.owner);
 city.controller=originalOwner;advanceVillages(state);
 assert.equal(village.controller,originalOwner);assert.equal(village.legalSovereign,city.id);
 assert.equal(village.administrativeStatus,'occupied');
 assert.equal(villageFoodQuote(state,village.id).reason,'control');
 assert.equal(inspectState(state).filter(f=>['invalid-generated-city-village','invalid-local-controller'].includes(f.code)).length,0);
 const saved=upgradeSave(structuredClone(state));
 assert.deepEqual(localEntity(saved,village.id),village);
});

test('an incorporated local guard can be mustered into a real field army without creating soldiers or theater title',()=>{
 const state=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:273});
 startLocalCampaign(state,'massilia');
 const city=localEntity(state,'massilia'),site=localEntity(state,'generated:narbo'),theater=state.regions.find(region=>region.id===site.theater),owner=theater.owner;
 assert.equal(incorporatedMusterQuote(state,site.id).ok,false);
 site.seed=2000000000;assert.equal(offerLocalContact(state,site.id,state.player,'incorporation').ok,true);
 for(let month=0;month<3;month++)tick(state);
 assert.equal(site.lastOutcome.accepted,true);
 const army=state.armies.find(unit=>unit.owner===state.player&&unit.region===site.theater&&!unit.move),before={militia:site.militia,food:site.food,treasury:state.factions.massilia.treasury,men:army.men};
 assert.equal(incorporatedMusterQuote(state,site.id).ok,true);
 assert.equal(musterIncorporatedGuard(state,site.id).ok,true);
 assert.equal(site.militia,before.militia-100);assert.equal(site.food,before.food-2);
 assert.equal(army.men,before.men+100);assert.equal(state.factions.massilia.treasury,before.treasury-4);
 assert.equal(city.treasury,state.factions.massilia.treasury);assert.equal(theater.owner,owner);
 assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))),true);
 site.militia=299;assert.equal(incorporatedMusterQuote(state,site.id).reason,'local_reserve');
 const blocked=localEntity(state,'bibracte');blocked.controller='massilia';blocked.legalSovereign='massilia';blocked.administrativeStatus='integrated';blocked.incorporatedAt={actor:'massilia',year:state.year,month:state.month,previousTitle:blocked.id};
 assert.equal(incorporatedMusterQuote(state,blocked.id).reason,'military_route_closed');
});

test('a playable city has two saved, local council officers in the character system',()=>{
 const {state,city,host,owner}=opening(),ids=[];
 for(const role of ['steward','captain']){
  const office=city.civicOfficers[role],person=state.world.characters[office.personId],profile=state.world.dynasties.catalog[office.personId];
  ids.push(office.personId);assert.ok(person?.alive&&office.active);assert.equal(person.faction,city.id);
  assert.equal(person.location,city.theater);assert.equal(person.localOffice,role);
  assert.deepEqual(profile.name,office.name);assert.match(profile.culture[0],/game reconstruction/);
  assert.match(localCouncilHtml(state),new RegExp(office.name[0]));
  assert.match(localCouncilHtml(state),new RegExp(`data-local-officer-portrait="${role}"`));
  assert.ok(localCouncilHtml(state).includes(localRulerPortraitUrl(office.personId)));
  assert.equal(localCareerPortraitUrl(state,office.personId),localRulerPortraitUrl(office.personId));
  assert.equal(localCareerPortraitUrl(state,office.personId,'caesar'),null);
  assert.deepEqual(localCivicOfficePosition(state,office.personId),{role,current:true,cityId:city.id});
  assert.equal(localCivicOfficePosition(state,office.personId,'caesar'),null);
 }
 assert.notEqual(ids[0],ids[1]);assert.equal(host.owner,owner);
 const field=state.armies.find(army=>army.owner===city.id&&army.men>0);
 assert.ok(field.characterId&&state.world.characters[field.characterId]);
 assert.notEqual(field.characterId,city.civicOfficers.captain.personId);
 assert.deepEqual(field.commander,state.world.dynasties.catalog[field.characterId].name);
 const saved=upgradeSave(JSON.parse(JSON.stringify(state))),restored=localCampaignCity(saved);
 assert.deepEqual(['steward','captain'].map(role=>restored.civicOfficers[role].personId),ids);
 assert.equal(inspectState(saved).filter(item=>item.code==='invalid-local-city-officer-character').length,0);
});

test('death vacates a real city office, removes its economic benefit and permits a funded replacement',()=>{
 const {state,city,host,owner}=opening(),office=city.civicOfficers.steward,formerId=office.personId;
 office.skill=5;advanceLocalCivicEconomy(state);assert.equal(city.lastCivicBudget.stewardBenefit,2);
 state.world.characters[formerId].health='deceased';tick(state);
 assert.equal(office.active,false);assert.equal(state.world.characters[formerId].alive,false);
 assert.equal(localCareerPortraitUrl(state,formerId),localRulerPortraitUrl(formerId));
 assert.deepEqual(localCivicOfficePosition(state,formerId),{role:'steward',current:false,cityId:city.id});
 assert.match(localCouncilHtml(state),/Steward vacant/);assert.match(localCouncilHtml(state),/RECRUIT AND APPOINT/);
 assert.doesNotMatch(localCouncilHtml(state),/data-local-officer-portrait="steward"/);
 tick(state);assert.equal(city.lastCivicBudget.stewardBenefit,0);
 const before=state.factions[state.player].treasury;assert.equal(hireLocalOfficer(state,'steward'),true);
 const replacement=city.civicOfficers.steward;assert.notEqual(replacement.personId,formerId);
 assert.match(localCouncilHtml(state),/data-local-officer-portrait="steward"/);
 assert.ok(localCouncilHtml(state).includes(localRulerPortraitUrl(replacement.personId)));
 assert.ok(!localCouncilHtml(state).includes(localRulerPortraitUrl(formerId)));
 assert.equal(localCareerPortraitUrl(state,replacement.personId),localRulerPortraitUrl(replacement.personId));
 assert.deepEqual(localCivicOfficePosition(state,replacement.personId),{role:'steward',current:true,cityId:city.id});
 assert.equal(state.factions[state.player].treasury,before-8);assert.equal(city.treasury,before-8);
 assert.equal(localOfficerActive(state,replacement),true);assert.equal(city.civicOfficeHistory[0].personId,formerId);
 assert.equal(hireLocalOfficer(state,'steward'),false);assert.equal(host.owner,owner);
 const saved=upgradeSave(JSON.parse(JSON.stringify(state)));
 assert.equal(localCampaignCity(saved).civicOfficers.steward.personId,replacement.personId);
 assert.equal(inspectState(saved).filter(item=>item.severity==='fatal').length,0);
});

test('an absent or foreign city officer cannot supply an office bonus or be restored on save upgrade',()=>{
 const {state,city}=opening(),captain=city.civicOfficers.captain,id=captain.personId;
 const field=state.armies.find(army=>army.owner===city.id&&army.men>0),fieldCommander=field.characterId;
 captain.skill=5;state.world.characters[id].location='roma';
 advanceLocalCivicEconomy(state);assert.equal(city.lastCivicBudget.captainBenefit,0);
 reconcileLocalCampaignOfficers(state);assert.equal(captain.active,false);
 assert.equal(hireLocalOfficer(state,'captain'),true);const replacement=city.civicOfficers.captain.personId;
 state.world.characters[replacement].faction='caesar';reconcileLocalCampaignOfficers(state);
 assert.equal(city.civicOfficers.captain.active,false);
 assert.equal(field.characterId,fieldCommander);
 const saved=upgradeSave(JSON.parse(JSON.stringify(state)));
 assert.equal(localCampaignCity(saved).civicOfficers.captain.active,false);
 assert.equal(localCampaignCity(saved).civicOfficers.captain.personId,replacement);
});

test('an older city save gains officer identities once and does not revive a vacant seat',()=>{
 const {state,city}=opening(),old=city.civicOfficers.steward.personId;
 delete city.civicOfficers.steward.personId;delete city.civicOfficers.steward.active;
 delete state.world.characters[old];delete state.world.dynasties.catalog[old];
 city.civicOfficers.captain.active=false;
 const upgraded=upgradeSave(JSON.parse(JSON.stringify(state))),restored=localCampaignCity(upgraded),newId=restored.civicOfficers.steward.personId;
 assert.ok(newId&&newId!==old);assert.equal(restored.civicOfficers.captain.active,false);
 const again=upgradeSave(JSON.parse(JSON.stringify(upgraded)));
 assert.equal(localCampaignCity(again).civicOfficers.steward.personId,newId);
 assert.equal(localCampaignCity(again).civicOfficers.captain.active,false);
});

test('an occupied or underfunded city cannot hire a replacement official',()=>{
 const {state,city,host,owner}=opening(),office=city.civicOfficers.steward,person=state.world.characters[office.personId];
 person.alive=false;person.health='deceased';reconcileLocalCampaignOfficers(state);
 state.factions[state.player].treasury=7;assert.equal(hireLocalOfficer(state,'steward'),false);
 state.factions[state.player].treasury=20;city.controller='caesar';assert.equal(hireLocalOfficer(state,'steward'),false);
 city.controller=city.id;assert.equal(hireLocalOfficer(state,'invalid'),false);
 assert.equal(state.factions[state.player].treasury,20);assert.equal(host.owner,owner);
});

test('a playable fictional city leader has one saved character, culture, family and matching portrait',()=>{
 const {state,city,host,owner}=opening(),id=city.rulerPersonId,person=state.world.characters[id];
 assert.ok(id&&person&&person.alive);assert.equal(person.faction,city.id);assert.equal(person.location,city.theater);
 assert.deepEqual(state.world.leadership[city.id],[id]);assert.equal(state.world.dynasties.catalog[id].name[0],city.ruler.name[0]);
 assert.match(state.world.dynasties.catalog[id].culture[0],/game reconstruction/);
 assert.equal(localCareerPortraitUrl(state,id),localRulerPortraitUrl(city.ruler.id));
 assert.match(localCouncilHtml(state),/class="local-ruler-portrait"/);
 assert.match(localCouncilHtml(state),/fictional campaign artwork/);
 const saved=upgradeSave(JSON.parse(JSON.stringify(state)));
 assert.equal(localCampaignCity(saved).rulerPersonId,id);assert.deepEqual(saved.world.leadership[city.id],[id]);
 assert.equal(localCareerPortraitUrl(saved,id),localRulerPortraitUrl(city.ruler.id));
 assert.equal(host.owner,owner);assert.equal(inspectState(saved).filter(item=>item.severity==='fatal').length,0);
});

test('a deceased city leader leaves a council until an existing adult child is present locally',()=>{
 const {state,city,host,owner}=opening(),founder=state.world.characters[city.rulerPersonId],oldRuler=city.ruler.id;
 createFictionalPerson(state,{name:['Absent city child','外地城邦子女'],faction:city.id,birthYear:state.year-26,parents:[founder.id],location:'roma'});
 createFictionalPerson(state,{name:['Minor city child','未成年城邦子女'],faction:city.id,birthYear:state.year-13,parents:[founder.id],location:city.theater});
 founder.alive=false;founder.health='deceased';founder.deathYear=state.year;founder.deathMonth=state.month;
 assignSuccession(state,city.id);reconcileLocalCampaignRuler(state);
 assert.deepEqual(state.world.leadership[city.id],[]);assert.equal(state.world.localRulers[oldRuler].alive,false);
 assert.deepEqual(FACTIONS[city.id].ruler,['City council','城邦议会']);assert.equal(host.owner,owner);
 assert.match(localCouncilHtml(state),/<dt>Ruler<\/dt><dd>City council<\/dd>/);
 assert.doesNotMatch(localCouncilHtml(state),/class="local-ruler-portrait"/);
 const adult=createFictionalPerson(state,{name:['Local city heir','当地城邦继承人'],faction:city.id,birthYear:state.year-22,parents:[founder.id],location:city.theater});
 reconcileLocalCampaignRuler(state);
 assert.deepEqual(state.world.leadership[city.id],[adult]);assert.equal(city.rulerPersonId,adult);
 assert.equal(city.ruler.name[0],'Local city heir');assert.equal(city.lastSuccession.successorPersonId,adult);
 assert.equal(localCareerPortraitUrl(state,adult),localRulerPortraitUrl(city.ruler.id));
 assert.equal(host.owner,owner);assert.equal(city.controller,city.id);
 const saved=upgradeSave(JSON.parse(JSON.stringify(state)));
 assert.equal(localCampaignCity(saved).rulerPersonId,adult);assert.deepEqual(saved.world.leadership[city.id],[adult]);
 assert.equal(inspectState(saved).filter(item=>item.severity==='fatal').length,0);
});

test('a normal city turn records leader death without appointing a minor or remote child',()=>{
 const {state,city,host,owner}=opening(),founder=state.world.characters[city.rulerPersonId];
 createFictionalPerson(state,{name:['Remote adult','外地成年子女'],faction:city.id,birthYear:state.year-26,parents:[founder.id],location:'roma'});
 createFictionalPerson(state,{name:['Local minor','当地未成年子女'],faction:city.id,birthYear:state.year-15,parents:[founder.id],location:city.theater});
 founder.health='deceased';tick(state);
 assert.equal(founder.alive,false);assert.deepEqual(state.world.leadership[city.id],[]);
 assert.equal(state.world.localRulers[city.ruler.id].alive,false);
 assert.deepEqual(FACTIONS[city.id].ruler,['City council','城邦议会']);
 assert.equal(host.owner,owner);assert.equal(city.controller,city.id);
 assert.equal(inspectState(state).filter(item=>item.code==='invalid-local-city-ruler-character').length,0);
});

test('an older city save without a ruler character gains one stable identity on upgrade',()=>{
 const {state,city}=opening(),former=city.rulerPersonId;
 delete city.rulerPersonId;delete state.world.characters[former];delete state.world.dynasties.catalog[former];
 state.world.leadership[city.id]=[];delete state.world.dynasties.rulingHouses[city.id];
 const upgraded=upgradeSave(JSON.parse(JSON.stringify(state))),restored=localCampaignCity(upgraded),id=restored.rulerPersonId;
 assert.ok(id&&id!==former);assert.equal(upgraded.world.characters[id].faction,city.id);
 assert.deepEqual(upgraded.world.leadership[city.id],[id]);
 const again=upgradeSave(JSON.parse(JSON.stringify(upgraded)));
 assert.equal(localCampaignCity(again).rulerPersonId,id);
 assert.equal(Object.values(again.world.characters).filter(person=>person.localOrigin===city.id&&person.localRulerId===city.ruler.id).length,1);
});

test('an ordinary city turn elevates only a recorded adult child present in the local court',()=>{
 const {state,city,host,owner}=opening(),founder=state.world.characters[city.rulerPersonId];
 createFictionalPerson(state,{name:['Remote city adult','外地城邦成年子女'],faction:city.id,birthYear:state.year-27,parents:[founder.id],location:'roma'});
 createFictionalPerson(state,{name:['Young city child','年幼城邦子女'],faction:city.id,birthYear:state.year-14,parents:[founder.id],location:city.theater});
 const adult=createFictionalPerson(state,{name:['Present city adult','在场城邦成年子女'],faction:city.id,birthYear:state.year-22,parents:[founder.id],location:city.theater});
 founder.health='deceased';tick(state);
 assert.equal(city.rulerPersonId,adult);assert.deepEqual(state.world.leadership[city.id],[adult]);
 assert.equal(city.ruler.name[0],'Present city adult');assert.equal(city.lastSuccession.kind,'adult_child');
 assert.equal(host.owner,owner);assert.equal(city.controller,city.id);
 assert.equal(inspectState(state).filter(item=>item.severity==='fatal').length,0);
});

test('generated city is a playable site without transferring its host theater',()=>{
 const {state,city,host,owner}=opening(),f=state.factions[state.player];
 assert.equal(host.owner,owner);assert.notEqual(host.owner,state.player);
 assert.equal(f.treasury,city.treasury);assert.equal(f.food,city.food);
 assert.ok(state.armies.some(army=>army.owner===state.player&&army.region===city.theater));
 assert.equal(armyExpeditionSupply(state,state.armies.find(army=>army.owner===state.player)).status,'full');
 assert.equal(validPlayableCampaign(state),true);
 assert.match(localCouncilHtml(state),/CAMPAIGN COUNCIL/);
 assert.match(localCouncilHtml(state),/Steward/);
 assert.equal(localRecruit(state),true);
 assert.equal(city.population,localCampaignCity(state).population);
});

test('historical Massilia starts a city campaign with explicitly simulated leadership and transferable saves',()=>{
 const make=(difficulty='standard',seed=273)=>configureStartingDifficulty(newGame('caesar'),difficulty,false,{localSeed:seed});
 const state=make(),city=playableLocalCities(state).find(entity=>entity.id==='massilia');
 assert.ok(city);assert.equal(city.historical,true);assert.equal(city.procedural,undefined);
 assert.equal(city.ruler.fictional,true);assert.deepEqual(city.ruler,playableLocalCities(make()).find(entity=>entity.id==='massilia').ruler);
 assert.notDeepEqual(city.ruler,playableLocalCities(make('standard',274)).find(entity=>entity.id==='massilia').ruler);
 assert.equal(state.world.localRulers[city.ruler.id].polityId,'massilia');
 const host=state.regions.find(region=>region.id===city.theater),owner=host.owner;
 startLocalCampaign(state,city.id);
 assert.equal(state.player,'massilia');assert.equal(host.owner,owner);assert.equal(city.controller,'massilia');
 assert.equal(validPlayableCampaign(state),true);
 assert.match(localCouncilHtml(state),/HISTORICAL CITY · SIMULATED LEADERSHIP/);
 assert.match(localCouncilHtml(state),/not verified historical identities or counts/);
 const storage=new Map(),wrapper={getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value),removeItem:key=>storage.delete(key)};
 assert.deepEqual(importSaves({format:'spqr-save-transfer',version:1,saves:{'spqr-save-1':JSON.stringify(state)}},wrapper).imported,['spqr-save-1']);
 const restored=upgradeSave(JSON.parse(storage.get('spqr-save-1')));
 assert.equal(restored.player,'massilia');assert.equal(validPlayableCampaign(restored),true);
 assert.deepEqual(localCampaignCity(restored).ruler,city.ruler);
 assert.equal(restored.regions.find(region=>region.id===city.theater).owner,owner);
 const legacy=upgradeSave(JSON.parse(JSON.stringify(newGame('caesar'))));
 assert.equal(legacy.regions.flatMap(region=>region.localEntities||[]).find(entity=>entity.id==='massilia').ruler,undefined);
});

test('every generated city-state at expert difficulty can start and save its own campaign',()=>{
 const seed=273,preview=configureStartingDifficulty(newGame('caesar'),'expert',false,{localSeed:seed});
 const choices=playableLocalCities(preview).filter(city=>city.procedural).map(city=>city.id);
 assert.ok(choices.length>=2,'expert should expose more than the first generated city');
 for(const id of choices){
  const state=configureStartingDifficulty(newGame('caesar'),'expert',false,{localSeed:seed});
  const city=playableLocalCities(state).find(item=>item.id===id),host=state.regions.find(region=>region.id===city.theater),owner=host.owner;
  startLocalCampaign(state,id);
  assert.equal(state.player,id);assert.equal(localCampaignCity(state)?.id,id);
  assert.equal(host.owner,owner);assert.equal(city.controller,id);
  assert.equal(validPlayableCampaign(state),true);
  assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))),true);
 }
});

test('an absent trade agreement is not mistaken for a future expiry in BCE',()=>{
 const {state}=opening();
 assert.match(localCouncilHtml(state),/No active trade compact/);
 assert.match(localCouncilHtml(state),/data-local-trade[^>]*>OFFER TRADE/);
 assert.equal(localTradeOffer(state),true);
 assert.match(localCouncilHtml(state),/data-local-trade[^>]*disabled/);
});

test('city trade moves actual goods and qualifies a surviving city for victory',()=>{
 const {state,city,host,owner}=opening(),before=state.factions[owner].food;
 assert.equal(localTradeOffer(state),true);
 for(let month=0;month<24;month++)tick(state);
 assert.equal(state.localCampaign.survived,24);
 assert.ok(state.localCampaign.tradeCompleted>0);
 assert.ok(state.factions[owner].food>before);
 assert.equal(state.victory,true);
 assert.equal(host.owner,owner);
});

test('a generated city can negotiate a funded trade compact with a reachable neighboring court',()=>{
 const state=configureStartingDifficulty(newGame('caesar'),'standard',false,{localSeed:6}),city=playableLocalCities(state).find(entity=>entity.id==='generated:anatolia');
 assert.equal(city.theater,'anatolia');startLocalCampaign(state,city.id);
 assert.ok(localTradePartners(state).includes('armenia'));
 assert.match(localCouncilHtml(state),/data-local-trade-partner/);
 assert.equal(localTradeOffer(state,'parthia'),false,'a distant court is not an eligible route');
 const cash=state.factions[city.id].treasury;
 assert.equal(localTradeOffer(state,'armenia'),true);
 assert.equal(state.factions[city.id].treasury,cash-3);
 assert.equal(state.localCampaign.tradeOffer.host,'armenia');
 assert.equal(upgradeSave(JSON.parse(JSON.stringify(state))).localCampaign.tradeOffer.host,'armenia');
 tick(state);assert.equal(city.tradeRights?.armenia,undefined);
 tick(state);assert.ok(city.tradeRights.armenia>state.year*12+state.month);
 assert.match(localCouncilHtml(state),/A nearby trade compact is active/);
 for(let i=0;i<4;i++)tick(state);
 assert.equal(city.lastTrade.actor,'armenia');
 assert.equal(city.lastTrade.food,2);assert.equal(city.lastTrade.price,3);
 assert.ok(state.localCampaign.tradeCompleted>0);
 assert.ok(receivedMail(state).some(letter=>letter.context?.proposal==='trade'&&letter.context.host==='armenia'&&letter.context.accepted));
});

test('generated city can make a real finite-resource compact with another autonomous city',()=>{
 const state=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:273});
 const city=playableLocalCities(state).find(item=>item.id==='generated:narbo');
 startLocalCampaign(state,city.id);
 const peer=localPeerCities(state).find(item=>item.id==='massilia');
 assert.ok(peer);assert.match(localCouncilHtml(state),/SEND CITY TRADE ENVOYS/);
 assert.equal(localPeerTradeOffer(state,'generated:africa'),false,'uncontacted distant city is not eligible');
 const cash=state.factions[city.id].treasury;
 assert.equal(localPeerTradeOffer(state,peer.id),true);
 assert.equal(state.factions[city.id].treasury,cash-3);
 assert.equal(localTradeOffer(state),false,'a second mission must wait');
 assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))),true);
 tick(state);assert.equal(city.peerTradeRights?.[peer.id],undefined);
 tick(state);assert.ok(city.peerTradeRights?.[peer.id]>state.year*12+state.month);
 assert.ok(receivedMail(state).some(letter=>letter.context?.kind==='local_peer_trade_result'&&letter.context.host===peer.id&&letter.context.accepted));
 const reply=receivedMail(state).find(letter=>letter.context?.kind==='local_peer_trade_result'&&letter.context.host===peer.id);
 assert.equal(reply.context.rulerId,peer.ruler.id);assert.deepEqual(reply.senderName,peer.ruler.name);
 assert.equal(state.localCampaign.peerContacts[peer.id].rulerId,peer.ruler.id);
 assert.match(localCouncilHtml(state),/CITY CORRESPONDENCE/);
 assert.match(localCouncilHtml(state),new RegExp(peer.ruler.name[0]));
 assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))),true);
 const before={cityFood:state.factions[city.id].food,cityCash:state.factions[city.id].treasury,peerFood:peer.food,peerCash:peer.treasury,trades:state.localCampaign.tradeCompleted};
 for(let i=0;i<4;i++)tick(state);
 assert.ok(state.localCampaign.tradeCompleted>before.trades);
 assert.ok(peer.food<before.peerFood+8,'peer food is a finite source');
 assert.ok(peer.treasury>=before.peerCash+3);
 assert.ok(state.factions[city.id].food>=before.cityFood);
});

test('a hungry city may ask a known neighbor for finite emergency grain with a dated reply',()=>{
 const state=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:273});
 startLocalCampaign(state,'generated:narbo');
 const city=localCampaignCity(state),peer=localPeerCities(state).find(item=>item.id==='massilia');
 assert.ok(peer);
 city.food=0;state.factions[state.player].food=0;peer.food=100;
 state.relations[[city.id,peer.id].sort().join(':')]=30;
 assert.match(localCouncilHtml(state),/REQUEST EMERGENCY GRAIN/);
 assert.equal(localPeerAidOffer(state,peer.id),true);
 assert.equal(localPeerTradeOffer(state,peer.id),false,'one envoy at a time');
 assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))),true);
 const withoutAid=structuredClone(state);withoutAid.localCampaign.peerAidOffer=null;
 tick(state);tick(withoutAid);
 assert.equal(city.peerTradeRights?.[peer.id],undefined,'aid grants no trade rights');
 tick(state);tick(withoutAid);
 const other=localEntity(withoutAid,peer.id),otherCity=localEntity(withoutAid,city.id);
 assert.equal(city.food-otherCity.food,3);
 assert.equal(other.food-peer.food,3);
 assert.equal(state.localCampaign.peerAidOffer,null);
 assert.equal(state.localCampaign.peerContacts[peer.id].purpose,'aid');
 assert.ok(receivedMail(state).some(letter=>letter.context?.kind==='local_peer_aid_result'&&letter.context.host===peer.id&&letter.context.accepted));
 assert.match(localCouncilHtml(state),/Sent grain aid/);
 assert.equal(localPeerAidOffer(state,peer.id),false,'a city cannot be asked again during cooldown');
 assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))),true);
});

test('emergency grain envoy cannot reveal or spend an occupied neighbor reserve',()=>{
 const state=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:273});
 startLocalCampaign(state,'generated:narbo');
 const city=localCampaignCity(state),peer=localPeerCities(state).find(item=>item.id==='massilia');
 city.food=5;state.factions[state.player].food=5;peer.food=100;
 state.relations[[city.id,peer.id].sort().join(':')]=30;
 assert.equal(localPeerAidOffer(state,peer.id),true);
 peer.controller=state.regions.find(region=>region.id===peer.theater).owner;
 const withoutAid=structuredClone(state);withoutAid.localCampaign.peerAidOffer=null;
 tick(state);tick(state);
 tick(withoutAid);tick(withoutAid);
 assert.equal(peer.food,localEntity(withoutAid,peer.id).food,'occupied city must send no grain');
 assert.equal(receivedMail(state).find(letter=>letter.context?.kind==='local_peer_aid_result')?.context.accepted,false);
 assert.equal(state.localCampaign.peerContacts[peer.id],undefined,'occupied speaker identity is not reported');
});

test('a funded city gift reaches a known autonomous peer and changes real diplomatic trust',()=>{
 const state=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:273});
 startLocalCampaign(state,'generated:narbo');
 const city=localCampaignCity(state),peer=localPeerCities(state).find(item=>item.id==='massilia'),key=[city.id,peer.id].sort().join(':');
 state.relations[key]=10;state.factions[city.id].treasury=30;city.treasury=30;
 const withoutGift=structuredClone(state);
 assert.match(localCouncilHtml(state),/SEND GIFT ENVOY/);
 assert.equal(localPeerGiftOffer(state,'generated:africa'),false,'distant city is not a known peer');
 assert.equal(localPeerGiftOffer(state,peer.id),true);
 assert.equal(state.factions[city.id].treasury,25);
 assert.equal(localPeerTradeOffer(state,peer.id),false,'a second envoy must wait');
 assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))),true);
 tick(state);tick(state);tick(withoutGift);tick(withoutGift);
 assert.equal(state.localCampaign.peerGiftOffer,null);
 assert.equal(state.factions[city.id].treasury,withoutGift.factions[city.id].treasury-5);
 assert.equal(peer.treasury,localEntity(withoutGift,peer.id).treasury+4);
 assert.equal(state.relations[key],18);assert.equal(localPeerGiftOffer(state,peer.id),false,'cooldown prevents repeated gifts');
 const reply=receivedMail(state).find(letter=>letter.context?.kind==='local_peer_gift_result');
 assert.equal(reply?.context.accepted,true);assert.equal(reply.context.amount,4);assert.deepEqual(reply.senderName,peer.ruler.name);
 assert.equal(state.localCampaign.peerContacts[peer.id].purpose,'gift');
 assert.match(localCouncilHtml(state),/Accepted gift/);
 assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))),true);
});

test('a lost city gift returns escrow without exposing an occupied neighbor',()=>{
 const state=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:273});
 startLocalCampaign(state,'generated:narbo');
 const city=localCampaignCity(state),peer=localPeerCities(state).find(item=>item.id==='massilia'),key=[city.id,peer.id].sort().join(':');
 state.factions[city.id].treasury=30;city.treasury=30;state.relations[key]=10;
 assert.equal(localPeerGiftOffer(state,peer.id),true);
 const malformed=structuredClone(state);malformed.localCampaign.peerGiftOffer.escrow=400;
 assert.equal(validPlayableCampaign(malformed),false);
 peer.controller=state.regions.find(region=>region.id===peer.theater).owner;
 const withoutGift=structuredClone(state);withoutGift.localCampaign.peerGiftOffer=null;
 tick(state);tick(state);tick(withoutGift);tick(withoutGift);
 assert.equal(state.factions[city.id].treasury,withoutGift.factions[city.id].treasury+4);
 assert.equal(peer.treasury,localEntity(withoutGift,peer.id).treasury);
 assert.equal(state.relations[key],10);
 assert.equal(state.localCampaign.peerContacts[peer.id],undefined);
 const reply=receivedMail(state).find(letter=>letter.context?.kind==='local_peer_gift_result');
 assert.equal(reply?.context.accepted,false);assert.equal(reply.context.amount,0);
 assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))),true);
});

test('funding a neighboring merchant faction changes a later trade decision but costs trust and expires',()=>{
 const state=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:273});
 startLocalCampaign(state,'generated:narbo');
 const city=localCampaignCity(state),peer=localPeerCities(state).find(item=>item.id==='massilia'),key=[city.id,peer.id].sort().join(':');
 peer.ruler.personality='pragmatic';
 const baseNeeded=peerTradeTrustNeeded(peer);state.relations[key]=baseNeeded+1;
 state.factions[city.id].treasury=30;city.treasury=30;
 assert.match(localCouncilHtml(state),/BACK MERCHANT COUNCIL/);
 assert.equal(localPeerFactionOffer(state,peer.id),true);
 assert.equal(localPeerTradeOffer(state,peer.id),false,'a city sends one envoy at a time');
 assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))),true);
 const forged=structuredClone(state);forged.localCampaign.peerFactionOffer.escrow=400;
 assert.equal(validPlayableCampaign(forged),false);
 tick(state);assert.equal(peer.civicCouncil.support,undefined);
 tick(state);
 assert.deepEqual(peer.civicCouncil.support,{from:city.id,until:state.year*12+state.month+12,amount:4,kind:'merchants'});
 assert.equal(state.relations[key],baseNeeded-3);
 assert.ok(state.relations[key]<baseNeeded);
 assert.ok(state.relations[key]>=peerTradeTrustNeeded(peer,city.id,state));
 assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))),true);
 assert.ok(receivedMail(state).some(letter=>letter.context?.kind==='local_peer_faction_result'&&letter.context.accepted&&letter.context.amount===4));
 assert.match(localCouncilHtml(state),/Backed merchant council/);
 assert.equal(localPeerFactionOffer(state,peer.id),false,'active foreign backing cannot be stacked');
 const olderSave=structuredClone(state);delete localEntity(olderSave,peer.id).civicCouncil.support.kind;
 delete olderSave.localCampaign.peerContacts[peer.id].faction;
 assert.equal(validPlayableCampaign(olderSave),true,'an older merchant-council save needs no new discriminator');
 assert.ok(peerTradeTrustNeeded(localEntity(olderSave,peer.id),city.id,olderSave)<baseNeeded);
 assert.equal(localPeerTradeOffer(state,peer.id),true);
 tick(state);tick(state);
 assert.ok(city.peerTradeRights?.[peer.id]>state.year*12+state.month);
 const expired=structuredClone(state);expired.year+=2;
 assert.equal(peerTradeTrustNeeded(localEntity(expired,peer.id),city.id,expired),baseNeeded);
});

test('a neighboring guard council can favor defense without granting a pact or trade influence',()=>{
 const state=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:273});
 startLocalCampaign(state,'generated:narbo');
 const city=localCampaignCity(state),peer=localPeerCities(state).find(item=>item.id==='massilia'),key=[city.id,peer.id].sort().join(':');
 peer.ruler.personality='pragmatic';
 const baseNeeded=peerDefenseTrustNeeded(peer);state.relations[key]=baseNeeded+1;
 state.factions[city.id].treasury=30;city.treasury=30;
 assert.match(localCouncilHtml(state),/BACK GUARD COUNCIL/);
 assert.equal(localPeerFactionOffer(state,peer.id,'guards'),true);
 assert.equal(localPeerDefenseOffer(state,peer.id),false,'only one envoy may travel');
 const forged=structuredClone(state);forged.localCampaign.peerFactionOffer.kind='forged';
 assert.equal(validPlayableCampaign(forged),false);
 tick(state);tick(state);
 assert.equal(peer.civicCouncil.support.kind,'guards');
 assert.equal(state.relations[key],baseNeeded-3);
 assert.equal(peerTradeTrustNeeded(peer,city.id,state),peerTradeTrustNeeded(peer));
 assert.ok(peerDefenseTrustNeeded(peer,city.id,state)<=state.relations[key]);
 assert.ok(receivedMail(state).some(letter=>letter.context?.kind==='local_peer_faction_result'&&letter.context.faction==='guards'&&letter.context.accepted));
 assert.match(localCouncilHtml(state),/Backed guard council/);
 const unsupported=structuredClone(state);delete localEntity(unsupported,peer.id).civicCouncil.support;
 assert.equal(localPeerDefenseOffer(state,peer.id),true);
 assert.equal(localPeerDefenseOffer(unsupported,peer.id),true);
 tick(state);tick(state);tick(unsupported);tick(unsupported);
 assert.ok(city.peerDefenseRights?.[peer.id]>state.year*12+state.month);
 assert.equal(localEntity(unsupported,city.id).peerDefenseRights?.[peer.id],undefined);
 assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))),true);
 const expired=structuredClone(state);expired.year+=2;
 assert.equal(peerDefenseTrustNeeded(localEntity(expired,peer.id),city.id,expired),baseNeeded);
 const corrupt=structuredClone(state);localEntity(corrupt,peer.id).civicCouncil.support.kind='war';
 assert.equal(validPlayableCampaign(corrupt),false);
});

test('a refused merchant-faction mission returns escrow and creates no influence',()=>{
 const state=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:273});
 startLocalCampaign(state,'generated:narbo');
 const city=localCampaignCity(state),peer=localPeerCities(state).find(item=>item.id==='massilia'),key=[city.id,peer.id].sort().join(':');
 peer.ruler.personality='cautious';state.relations[key]=-5;
 state.factions[city.id].treasury=30;city.treasury=30;
 assert.equal(localPeerFactionOffer(state,peer.id),true);
 const noMission=structuredClone(state);noMission.localCampaign.peerFactionOffer=null;
 tick(state);tick(state);tick(noMission);tick(noMission);
 assert.equal(city.treasury,localEntity(noMission,city.id).treasury+4);
 assert.equal(peer.civicCouncil.support,undefined);
 assert.equal(state.relations[key],-5);
 assert.ok(receivedMail(state).some(letter=>letter.context?.kind==='local_peer_faction_result'&&!letter.context.accepted&&letter.context.amount===0));
 assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))),true);
});

test('a negotiated city defense compact sends finite food and militia into a real siege',()=>{
 const state=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:273});
 startLocalCampaign(state,'generated:narbo');
 const city=localCampaignCity(state),peer=localPeerCities(state).find(item=>item.id==='massilia'),key=[city.id,peer.id].sort().join(':'),hostOwner=state.regions.find(region=>region.id===city.theater).owner;
 state.relations[key]=35;state.factions[city.id].treasury=30;city.treasury=30;
 assert.match(localCouncilHtml(state),/NEGOTIATE DEFENSE COMPACT/);
 assert.equal(localPeerDefenseOffer(state,peer.id),true);
 assert.equal(localPeerGiftOffer(state,peer.id),false,'only one envoy may travel');
 assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))),true);
 tick(state);assert.equal(city.peerDefenseRights?.[peer.id],undefined);
 tick(state);assert.ok(city.peerDefenseRights?.[peer.id]>state.year*12+state.month);
 assert.equal(city.peerDefenseRights[peer.id],peer.peerDefenseRights[city.id]);
 assert.equal(state.factions[city.id].treasury,city.treasury);
 assert.ok(receivedMail(state).some(letter=>letter.context?.kind==='local_peer_defense_result'&&letter.context.accepted));
 assert.match(localCouncilHtml(state),/Local defense compacts/);
 assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))),true);
 const broken=structuredClone(state);delete localEntity(broken,peer.id).peerDefenseRights[city.id];
 assert.ok(inspectState(broken).some(item=>item.code==='broken-local-defense-compact'));
 broken.factions.caesar.food=50;
 broken.armies.push({id:'test-unilateral-sieger',name:['Siege army','围城军'],owner:'caesar',region:city.theater,men:10000,morale:70,skill:3,experience:0,commander:['Siege captain','围城军官'],move:null,siege:null});
 assert.equal(besiegeLocalEntity(broken,city.id,'test-unilateral-sieger','caesar').ok,true);
 tick(broken);assert.equal(localEntity(broken,city.id).lastDefenseAid,undefined,'a forged one-sided pact sends no aid');
 const occupiedPeer=structuredClone(state);localEntity(occupiedPeer,peer.id).controller=hostOwner;advanceLocalEntities(occupiedPeer);
 assert.equal(localEntity(occupiedPeer,city.id).peerDefenseRights[peer.id],undefined);
 state.factions.caesar.food=50;
 state.armies.push({id:'test-city-sieger',name:['Siege army','围城军'],owner:'caesar',region:city.theater,men:10000,morale:70,skill:3,experience:0,commander:['Siege captain','围城军官'],move:null,siege:null});
 assert.equal(besiegeLocalEntity(state,city.id,'test-city-sieger','caesar').ok,true);
 const withoutAid=structuredClone(state);localEntity(withoutAid,city.id).peerDefenseRights={};
 tick(state);tick(withoutAid);
 const aid=city.lastDefenseAid,otherPeer=localEntity(withoutAid,peer.id),otherCity=localEntity(withoutAid,city.id);
 assert.equal(aid.peerId,peer.id);assert.equal(aid.food,2);assert.ok(aid.soldiers>0);
 assert.equal(peer.food,otherPeer.food-2);assert.equal(peer.militia,otherPeer.militia-aid.soldiers);
 assert.equal(city.food,otherCity.food+2);assert.ok(city.militia>otherCity.militia);
 assert.deepEqual(city.siege.defenseAidFrom,[peer.id]);
 assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))),true);
 city.siege.remaining=1;tick(state);
 assert.equal(city.controller,'caesar');assert.equal(peer.peerDefenseRights[city.id],undefined);
 assert.equal(state.regions.find(region=>region.id===city.theater).owner,hostOwner);
});

test('a dissolved neighbor cannot conclude a city defense compact or reveal its speaker',()=>{
 const state=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:273});
 startLocalCampaign(state,'generated:narbo');
 const city=localCampaignCity(state),peer=localPeerCities(state).find(item=>item.id==='massilia'),host=state.regions.find(region=>region.id===city.theater).owner;
 state.relations[[city.id,peer.id].sort().join(':')]=35;
 assert.equal(localPeerDefenseOffer(state,peer.id),true);
 const corrupt=structuredClone(state);corrupt.localCampaign.peerDefenseOffer.host='__proto__';assert.equal(validPlayableCampaign(corrupt),false);
 peer.controller=host;tick(state);tick(state);
 assert.equal(city.peerDefenseRights?.[peer.id],undefined);assert.equal(state.localCampaign.peerContacts[peer.id],undefined);
 assert.equal(receivedMail(state).find(letter=>letter.context?.kind==='local_peer_defense_result')?.context.accepted,false);
 assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))),true);
});

test('a cross-theater defense compact respects commercial and military border rights',()=>{
 const state=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:5});
 startLocalCampaign(state,'generated:sicilia');
 const city=localCampaignCity(state),peer=localPeerCities(state).find(item=>item.id==='generated:africa');
 assert.ok(peer);state.relations[[city.id,peer.id].sort().join(':')]=40;
 assert.equal(localPeerDefenseOffer(state,peer.id),true);tick(state);tick(state);
 assert.ok(city.peerDefenseRights?.[peer.id]);peer.food=30;state.factions.caesar.food=50;
 state.armies.push({id:'test-strait-sieger',name:['Siege army','围城军'],owner:'caesar',region:city.theater,men:10000,morale:70,skill:3,experience:0,commander:['Siege captain','围城军官'],move:null,siege:null});
 assert.equal(besiegeLocalEntity(state,city.id,'test-strait-sieger','caesar').ok,true);
 state.borderPolicies.senate.commercial='closed';tick(state);
 assert.equal(city.lastDefenseAid,undefined,'a closed commercial border blocks even food');
 assert.equal(state.armies.find(army=>army.id==='test-strait-sieger').move,null,'the besieging army remains at the city');
 state.borderPolicies.senate.commercial='open';tick(state);
 assert.equal(city.lastDefenseAid.peerId,peer.id);assert.equal(city.lastDefenseAid.food,2);
 assert.equal(city.lastDefenseAid.soldiers,0,'a trade route grants no military passage');
 assert.deepEqual(city.siege.defenseAidFrom,[peer.id]);
 assert.equal(state.regions.find(region=>region.id===city.theater).owner,'senate');
});

test('a local siege holds its army and a deliberate cancellation releases the city',()=>{
 const state=newGame('caesar'),city=localEntity(state,'massilia'),owner=state.regions.find(region=>region.id===city.theater).owner;
 state.factions.caesar.food=50;
 state.armies.push({id:'test-local-siege-cancel',name:['Siege army','围城军'],owner:'caesar',region:city.theater,men:10000,morale:70,skill:3,experience:0,commander:['Siege captain','围城军官'],move:null,siege:null});
 assert.equal(besiegeLocalEntity(state,city.id,'test-local-siege-cancel','caesar').ok,true);
 const army=state.armies.find(unit=>unit.id==='test-local-siege-cancel');
 assert.equal(army.siege.localEntityId,city.id);
 const broken=structuredClone(state);localEntity(broken,city.id).siege=null;
 assert.ok(inspectState(broken).some(item=>item.code==='orphan-local-siege-army'));
 const prior=captureOwnOrders(state);tick(state);
 const update=ownOrderUpdates(prior,state).find(item=>item.name[0]==='Siege army');
 assert.match(formatOwnOrder(update,'en'),/Massilia/);
 assert.equal(issueMilitaryOrder(state,army.id,'cancel',null,'caesar').ok,true);
 assert.equal(army.siege,null);assert.equal(city.siege,null);
 assert.equal(city.controller,city.id);assert.equal(state.regions.find(region=>region.id===city.theater).owner,owner);
});

test('an older saved local siege gains an army lock before AI can move it',()=>{
 const state=newGame('caesar'),city=localEntity(state,'massilia');
 state.armies.push({id:'legacy-local-sieger',name:['Legacy siege army','旧档围城军'],owner:'senate',region:city.theater,men:10000,morale:70,skill:3,experience:0,commander:['Siege captain','围城军官'],move:null,siege:null});
 city.siege={actor:'senate',armyId:'legacy-local-sieger',remaining:3};
 const loaded=upgradeSave(structuredClone(state)),army=loaded.armies.find(unit=>unit.id==='legacy-local-sieger');
 tick(loaded);
 assert.equal(localEntity(loaded,'massilia').siege.armyMarked,true);
 assert.equal(army.siege.localEntityId,'massilia');assert.equal(army.move,null);
 assert.equal(loaded.regions.find(region=>region.id===city.theater).owner,state.regions.find(region=>region.id===city.theater).owner);
});

test('a generated peer ruler personality changes a real trade decision at the same trust',()=>{
 const scenario=personality=>{
  const state=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:273});
  startLocalCampaign(state,'generated:narbo');
  const peer=localPeerCities(state).find(item=>item.id==='massilia');
  peer.ruler.personality=personality;
  state.relations[[state.player,peer.id].sort().join(':')]=-15;
  assert.equal(localPeerTradeOffer(state,peer.id),true);
  tick(state);tick(state);
  return {state,peer,reply:receivedMail(state).find(letter=>letter.context?.kind==='local_peer_trade_result'&&letter.context.host===peer.id)};
 };
 const cautious=scenario('cautious'),pragmatic=scenario('pragmatic');
 assert.ok(peerTradeTrustNeeded(cautious.peer)>-15);
 assert.ok(peerTradeTrustNeeded(pragmatic.peer)<=-15);
 assert.equal(cautious.reply.context.accepted,false);
 assert.equal(pragmatic.reply.context.accepted,true);
 assert.equal(cautious.state.localCampaign.peerContacts.massilia.accepted,false);
 assert.equal(pragmatic.state.localCampaign.peerContacts.massilia.accepted,true);
 const tampered=structuredClone(pragmatic.state);tampered.localCampaign.peerContacts.massilia.name=['<script>','x'];
 assert.equal(validPlayableCampaign(tampered),true,'a displayed name is escaped rather than rejected for punctuation');
 assert.doesNotMatch(localCouncilHtml(tampered),/<script>/);
 tampered.localCampaign.peerContacts.massilia.rulerId='forged';
 assert.equal(validPlayableCampaign(tampered),false);
});

test('peer compact stops when food reserve or city treasury cannot fund a shipment',()=>{
 const state=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:273}),city=playableLocalCities(state).find(item=>item.id==='generated:narbo');
 startLocalCampaign(state,city.id);const peer=localPeerCities(state).find(item=>item.id==='massilia'),reserve=Math.max(4,Math.ceil((peer.population||3000)/3000));
 city.peerTradeRights={[peer.id]:state.year*12+20};state.month=3;peer.food=reserve+1;
 const before=state.localCampaign.tradeCompleted;advanceLocalCampaign(state);
 assert.equal(state.localCampaign.tradeCompleted,before);assert.equal(peer.food,reserve+1);
 state.month=6;peer.food=reserve+4;state.factions[city.id].treasury=city.treasury=2;advanceLocalCampaign(state);
 assert.equal(state.localCampaign.tradeCompleted,before);
 state.month=9;state.factions[city.id].treasury=city.treasury=3;const food=city.food,cash=peer.treasury;advanceLocalCampaign(state);
 assert.equal(state.localCampaign.tradeCompleted,before+1);assert.equal(city.food,food+2);assert.equal(peer.food,reserve+2);assert.equal(peer.treasury,cash+3);assert.equal(state.factions[city.id].treasury,0);
});

test('city trade envoy fails if peer loses autonomy or a crossing closes',()=>{
 const make=()=>{const state=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:273}),city=playableLocalCities(state).find(item=>item.id==='generated:narbo');startLocalCampaign(state,city.id);return {state,city,peer:localPeerCities(state).find(item=>item.id==='massilia')}};
 const fallen=make();assert.equal(localPeerTradeOffer(fallen.state,fallen.peer.id),true);fallen.peer.controller='senate';tick(fallen.state);tick(fallen.state);
 assert.equal(fallen.city.peerTradeRights?.[fallen.peer.id],undefined);
 assert.ok(receivedMail(fallen.state).some(letter=>letter.context?.kind==='local_peer_trade_result'&&!letter.context.accepted));
 const corrupt=make().state;corrupt.localCampaign.peerTradeOffer={host:'__proto__',remaining:1};assert.equal(validPlayableCampaign(corrupt),false);
});

test('adjacent city trade checks commercial borders at reply without exposing a hidden change at dispatch',()=>{
 const make=()=>{const state=configureStartingDifficulty(newGame('caesar'),'expert',false,{localSeed:5});startLocalCampaign(state,'generated:anatolia');const peer=localPeerCities(state).find(item=>item.id==='generated:bosporus');assert.ok(peer);return {state,peer}};
 const blocked=make();blocked.state.borderPolicies.bosporus.commercial='closed';assert.equal(localPeerTradeOffer(blocked.state,blocked.peer.id),true);
 tick(blocked.state);tick(blocked.state);assert.ok(receivedMail(blocked.state).some(letter=>letter.context?.kind==='local_peer_trade_result'&&!letter.context.accepted));
 const delayed=make();assert.equal(localPeerTradeOffer(delayed.state,delayed.peer.id),true);delayed.state.borderPolicies.bosporus.commercial='closed';tick(delayed.state);tick(delayed.state);
 assert.equal(delayed.state.regions.flatMap(region=>region.localEntities||[]).find(item=>item.id===delayed.state.player).peerTradeRights?.[delayed.peer.id],undefined);
 assert.ok(receivedMail(delayed.state).some(letter=>letter.context?.kind==='local_peer_trade_result'&&!letter.context.accepted));
});

test('stale neighboring control does not leak a new owner or create trade across a closed route',()=>{
 const state=configureStartingDifficulty(newGame('caesar'),'standard',false,{localSeed:6}),city=playableLocalCities(state).find(entity=>entity.id==='generated:anatolia');
 startLocalCampaign(state,city.id);
 assert.equal(localTradeOffer(state,'armenia'),true);
 state.regions.find(region=>region.id==='armenia').owner='parthia';
 assert.ok(localTradePartners(state).includes('armenia'),'a dated contact remains until new evidence arrives');
 assert.ok(!localTradePartners(state).includes('parthia'),'the actual new owner is not silently disclosed');
 tick(state);tick(state);
 assert.equal(city.tradeRights?.armenia,undefined);
 assert.ok(receivedMail(state).some(letter=>letter.context?.proposal==='trade'&&letter.context.host==='armenia'&&!letter.context.accepted));
});

test('a save keeps a paid envoy after its recipient court dissolves',()=>{
 const state=configureStartingDifficulty(newGame('caesar'),'standard',false,{localSeed:6}),city=playableLocalCities(state).find(entity=>entity.id==='generated:anatolia');
 startLocalCampaign(state,city.id);
 assert.equal(localTradeOffer(state,'armenia'),true);
 delete state.factions.armenia;
 assert.equal(validPlayableCampaign(state),true);
 const storage=new Map(),wrapper={getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value),removeItem:key=>storage.delete(key)};
 assert.deepEqual(importSaves({format:'spqr-save-transfer',version:1,saves:{'spqr-save-1':JSON.stringify(state)}},wrapper).imported,['spqr-save-1']);
 const restored=upgradeSave(JSON.parse(storage.get('spqr-save-1')));
 assert.equal(restored.localCampaign.tradeOffer.host,'armenia');
 advanceLocalCampaign(restored);advanceLocalCampaign(restored);
 assert.equal(restored.localCampaign.tradeOffer,null);
 assert.equal(restored.regions.flatMap(region=>region.localEntities||[]).find(entity=>entity.id===city.id).tradeRights?.armenia,undefined);
 assert.ok(restored.log.some(entry=>entry.en?.includes('no surviving court')));
});

test('two funded compacts count both actual shipments in one quarter',()=>{
 const state=configureStartingDifficulty(newGame('caesar'),'standard',false,{localSeed:6}),city=playableLocalCities(state).find(entity=>entity.id==='generated:anatolia');
 startLocalCampaign(state,city.id);
 state.month=3;city.food=30;city.tradeRights={senate:state.year*12+15,armenia:state.year*12+15};
 const senateFood=state.factions.senate.food,armenianFood=state.factions.armenia.food;
 advanceLocalTrade(state);advanceLocalCampaign(state);
 assert.equal(city.lastTrade.count,2);
 assert.equal(state.localCampaign.tradeCompleted,2);
 assert.equal(state.factions.senate.food,senateFood+2);
 assert.equal(state.factions.armenia.food,armenianFood+2);
});

test('a city can seek delayed protection without surrendering self-government',()=>{
 const {state,city,host,owner}=opening(),treasury=state.factions[state.player].treasury;
 assert.match(localCouncilHtml(state),/REQUEST PROTECTION/);
 assert.equal(localProtectionOffer(state),true);
 assert.equal(state.factions[state.player].treasury,treasury-6);
 assert.equal(localTradeOffer(state),false,'only one diplomatic mission may be in transit');
 assert.equal(upgradeSave(JSON.parse(JSON.stringify(state))).localCampaign.protectionOffer.remaining,3);
 for(let month=0;month<3;month++)tick(state);
 assert.equal(city.overlord,owner);
 assert.equal(city.controller,city.id);
 assert.equal(host.owner,owner);
 assert.match(localCouncilHtml(state),/Protected by/);
 assert.ok(receivedMail(state).some(letter=>letter.context?.kind==='local_city_offer_result'&&letter.context.proposal==='protection'&&letter.context.accepted));
});

test('a foreign court may refuse protection or trade without creating rights',()=>{
 const protectedCity=opening();
 assert.equal(localProtectionOffer(protectedCity.state),true);
 protectedCity.state.relations[[protectedCity.city.id,protectedCity.owner].sort().join(':')]=-60;
 for(let month=0;month<3;month++)tick(protectedCity.state);
 assert.equal(protectedCity.city.overlord,null);
 assert.ok(receivedMail(protectedCity.state).some(letter=>letter.context?.proposal==='protection'&&!letter.context.accepted));
 const tradedCity=opening();
 assert.equal(localTradeOffer(tradedCity.state),true);
 tradedCity.state.relations[[tradedCity.city.id,tradedCity.owner].sort().join(':')]=-60;
 for(let month=0;month<3;month++)tick(tradedCity.state);
 assert.ok(!tradedCity.city.tradeRights?.[tradedCity.owner]);
 assert.equal(tradedCity.state.localCampaign.tradeCompleted,0);
 assert.ok(receivedMail(tradedCity.state).some(letter=>letter.context?.proposal==='trade'&&!letter.context.accepted));
});

test('a protected city can petition for independence with a delayed court decision',()=>{
 const {state,city,host,owner}=opening();
 assert.equal(localProtectionOffer(state),true);
 for(let month=0;month<3;month++)tick(state);
 assert.equal(city.overlord,owner);
 const key=[city.id,owner].sort().join(':');state.relations[key]=30;
 const cash=state.factions[city.id].treasury;
 assert.match(localCouncilHtml(state),/PETITION FOR INDEPENDENCE/);
 assert.equal(localIndependenceOffer(state),true);
 assert.equal(state.factions[city.id].treasury,cash-4);
 assert.equal(localTradeOffer(state),false);
 assert.equal(upgradeSave(JSON.parse(JSON.stringify(state))).localCampaign.independenceOffer.remaining,2);
 const storage=new Map(),wrapper={getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value),removeItem:key=>storage.delete(key)};
 assert.deepEqual(importSaves({format:'spqr-save-transfer',version:1,saves:{'spqr-save-1':JSON.stringify(state)}},wrapper).imported,['spqr-save-1']);
 assert.equal(JSON.parse(storage.get('spqr-save-1')).localCampaign.independenceOffer.remaining,2);
 tick(state);assert.equal(city.overlord,owner,'the court has not yet decided');
 tick(state);
 assert.equal(city.overlord,null);
 assert.equal(city.controller,city.id);
 assert.equal(host.owner,owner);
 assert.ok(receivedMail(state).some(letter=>letter.context?.proposal==='independence'&&letter.context.accepted));
 assert.match(localCouncilHtml(state),/city remains independent/);
});

test('a host may refuse a weak independence petition without ending protection',()=>{
 const {state,city,owner}=opening();
 assert.equal(localProtectionOffer(state),true);
 for(let month=0;month<3;month++)tick(state);
 assert.equal(city.overlord,owner);
 const key=[city.id,owner].sort().join(':');state.relations[key]=-20;
 assert.equal(localIndependenceOffer(state),true);
 tick(state);tick(state);
 assert.equal(city.overlord,owner);
 assert.equal(state.relations[key],-23);
 assert.ok(receivedMail(state).some(letter=>letter.context?.proposal==='independence'&&!letter.context.accepted));
});

test('harder host courts require stronger relations before releasing a protected city',()=>{
 const {state,city,owner}=opening('hard');city.overlord=owner;
 state.relations[[city.id,owner].sort().join(':')]=30;
 assert.equal(localIndependenceOffer(state),true);
 tick(state);tick(state);
 assert.equal(city.overlord,owner);
});

test('a dissolved protector ends tribute and cancels an unanswered petition',()=>{
 const {state,city,owner}=opening();city.overlord=owner;
 state.localCampaign.independenceOffer={host:owner,remaining:1};
 delete state.factions[owner];
 advanceLocalEntities(state);
 assert.equal(city.overlord,null);
 assert.equal(state.localCampaign.independenceOffer,null);
 assert.equal(city.lastProtectorateEnd.reason,'protector_dissolved');
});

test('occupation defeats a city and save transfer retains its identity',()=>{
 const {state,city}=opening();
 const storage=new Map(),wrapper={getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value),removeItem:key=>storage.delete(key)};
 const result=importSaves({format:'spqr-save-transfer',version:1,saves:{'spqr-save-1':JSON.stringify(state)}},wrapper);
 assert.deepEqual(result.imported,['spqr-save-1']);
 assert.equal(upgradeSave(JSON.parse(storage.get('spqr-save-1'))).player,city.id);
 city.controller='senate';tick(state);assert.equal(state.defeat,true);
});

test('save transfer rejects an invalid city diplomatic mission without changing older saves',()=>{
 const {state}=opening();
 const old=JSON.parse(JSON.stringify(state));delete old.localCampaign.protectionOffer;delete old.localCampaign.independenceOffer;
 assert.equal(validPlayableCampaign(old),true);
 const corrupt=JSON.parse(JSON.stringify(state));corrupt.localCampaign.protectionOffer={host:'missing',remaining:-1};
 assert.equal(validPlayableCampaign(corrupt),false);
 corrupt.localCampaign.protectionOffer={host:'__proto__',remaining:1};
 assert.equal(validPlayableCampaign(corrupt),false);
 const storage=new Map(),wrapper={getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value),removeItem:key=>storage.delete(key)};
 const result=importSaves({format:'spqr-save-transfer',version:1,saves:{'spqr-save-1':JSON.stringify(corrupt)}},wrapper);
 assert.deepEqual(result.imported,[]);
 assert.equal(storage.size,0);
 const conflicting=JSON.parse(JSON.stringify(state));conflicting.localCampaign.protectionOffer={host:'senate',remaining:1};conflicting.localCampaign.independenceOffer={host:'senate',remaining:1};
 assert.equal(validPlayableCampaign(conflicting),false);
});
