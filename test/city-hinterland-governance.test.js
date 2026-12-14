import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {startLocalCampaign} from '../local-campaign.js?v=world-main-merge-1';
import {localEntity} from '../local-polities.js';
import {advanceAICityHinterlands,advanceVillages,startVillageProject} from '../local-villages.js';
import {replyToLetter} from '../epistulae.js?v=world-main-merge-1';
import {advanceOffices,appointLocalAdministrator,localAdministrator,localAdministratorCandidates} from '../office-system.js?v=world-main-merge-1';
import {inspectState} from '../inspector-diagnostics.js';
import {advanceLocalResistance} from '../local-resistance.js';

const setup=()=>{
  const state=configureStartingDifficulty(newGame('caesar'),'expert',false,{localSeed:9});
  const city=localEntity(state,'massilia');
  const village=state.regions.flatMap(region=>region.localEntities||[]).find(site=>site.proceduralCityVillage&&site.sponsor===city.id);
  assert.ok(village);
  const host=state.regions.find(region=>region.id===city.theater);
  return {state,city,village,host};
};

test('an independent city funds development and buys only surplus food with its own resources',()=>{
  const {state,city,village,host}=setup(),owner=host.owner;
  Object.assign(city,{treasury:50,food:20});
  Object.assign(village.village,{road:0,granary:1,market:0,marketAccess:30,satisfaction:70,security:70,foodProduction:village.village.foodNeed+2,storedFood:12,localIssue:null});
  for(const other of host.localEntities.filter(site=>site.proceduralCityVillage&&site.sponsor===city.id&&site.id!==village.id)){other.village.satisfaction=25;other.village.storedFood=0}
  state.month=2;
  advanceAICityHinterlands(state);
  assert.equal(village.village.project?.kind,'road');
  assert.equal(city.treasury,36);
  assert.equal(city.food,18);
  assert.equal(host.owner,owner);
  assert.equal(state.factions.massilia,undefined);
  city.food=0;city.treasury=30;village.village.storedFood=12;
  state.month=5;
  advanceAICityHinterlands(state);
  assert.ok(city.food>0);
  assert.ok(city.treasury<30);
  assert.ok(village.village.storedFood>=village.village.foodNeed*2);
  assert.equal(host.owner,owner);
  assert.deepEqual(localEntity(upgradeSave(structuredClone(state)),village.id).village.project,village.village.project);
  city.controller=owner;state.month=8;
  const budget=city.treasury;
  advanceAICityHinterlands(state);
  assert.equal(city.treasury,budget);
});

test('a playable city receives and answers a local village petition without claiming its host theater',()=>{
  const {state,city,village,host}=setup(),owner=host.owner;
  startLocalCampaign(state,city.id);
  state.factions[city.id].treasury=50;state.factions[city.id].food=20;city.treasury=50;city.food=20;
  Object.assign(village.village,{road:0,market:0,storedFood:0,satisfaction:70,security:65,localIssue:null});
  state.month=6;advanceVillages(state);
  const letter=state.mail.messages.find(mail=>mail.context?.kind==='village_petition'&&mail.context.villageId===village.id);
  assert.ok(letter);
  assert.equal(letter.context.issue,'road_request');
  assert.equal(letter.destination,city.theater);
  assert.equal(letter.arrival,state.year*12+state.month+1);
  letter.delivery='received';
  assert.equal(replyToLetter(state,letter.id,'fund_village_road',{startVillageProject}).ok,true);
  assert.equal(village.village.project?.kind,'road');
  assert.equal(state.factions[city.id].treasury,36);
  assert.equal(city.treasury,36);
  assert.equal(city.food,state.factions[city.id].food);
  assert.equal(host.owner,owner);
  assert.deepEqual(localEntity(upgradeSave(structuredClone(state)),village.id).village.project,village.village.project);
});

test('a city petition becomes stale when the city loses control',()=>{
  const {state,city,village}=setup();startLocalCampaign(state,city.id);
  Object.assign(village.village,{road:0,market:0,storedFood:0,satisfaction:70,security:65,localIssue:null});
  state.month=6;advanceVillages(state);
  const letter=state.mail.messages.find(mail=>mail.context?.villageId===village.id);
  assert.ok(letter);letter.delivery='received';
  city.controller='caesar';
  assert.equal(replyToLetter(state,letter.id,'fund_village_road',{startVillageProject}).reason,'changed_state');
  assert.equal(letter.responses.length,0);
});

test('a city receives its own half-year village digest by local courier',()=>{
  const {state,city,village}=setup();startLocalCampaign(state,city.id);
  Object.assign(village.village,{road:1,market:0,storedFood:14,satisfaction:70,security:65,localIssue:null});
  state.month=6;advanceVillages(state);
  const digest=state.mail.messages.find(mail=>mail.context?.kind==='village_digest'&&mail.context.sites.includes(village.name[0]));
  assert.ok(digest);
  assert.equal(digest.source,city.theater);
  assert.equal(digest.destination,city.theater);
  assert.equal(digest.arrival,state.year*12+state.month+1);
});

test('a developed city village can petition for a paid city councillor without owning the host theater',()=>{
  const {state,city,village,host}=setup(),owner=host.owner;
  startLocalCampaign(state,city.id);
  const steward=city.civicOfficers.steward.personId;
  assert.ok(steward);
  Object.assign(village.village,{population:950,market:1,road:1,marketAccess:40,storedFood:0,satisfaction:70,security:70,localIssue:null});
  state.factions[city.id].treasury=30;city.treasury=30;
  assert.ok(localAdministratorCandidates(state,village.id).includes(steward));
  state.month=6;advanceVillages(state);
  const letter=state.mail.messages.find(mail=>mail.context?.issue==='appointment_request'&&mail.context.villageId===village.id);
  assert.ok(letter);
  assert.equal(letter.destination,city.theater);
  assert.ok(letter.body[0].includes(state.world.dynasties.catalog[letter.context.candidateId].name[0]));
  state.month=7;advanceVillages(state);
  assert.equal(village.village.localIssue,'appointment_request');
  letter.delivery='received';
  assert.equal(replyToLetter(state,letter.id,'appoint_village_official',{appointLocalAdministrator}).ok,true);
  assert.equal(localAdministrator(state,village.id),letter.context.candidateId);
  assert.equal(state.factions[city.id].treasury,25);
  assert.equal(city.treasury,25);
  assert.equal(host.owner,owner);
  assert.equal(inspectState(state).filter(item=>item.code==='invalid-local-administrator').length,0);
  const restored=upgradeSave(structuredClone(state));
  assert.equal(localAdministrator(restored,village.id),letter.context.candidateId);
  const beforeSecurity=village.village.security,beforeSatisfaction=village.village.satisfaction;
  state.month=9;advanceVillages(state);
  assert.equal(village.village.security,beforeSecurity+2);
  assert.ok(village.village.satisfaction>=beforeSatisfaction+1);
  city.controller=owner;advanceOffices(state);
  assert.equal(localAdministrator(state,village.id),null);
  assert.equal(state.world.localAdministrators[village.id],undefined);
});

test('a city that regains independence also restores its dependent villages immediately',()=>{
  const {state,city,village,host}=setup(),owner=host.owner;
  city.controller=owner;city.militaryOccupier=owner;city.administrativeStatus='occupied';
  advanceVillages(state);
  assert.equal(village.controller,owner);
  const before=village.village.storedFood;
  city.resistance=100;
  state.armies=state.armies.filter(a=>a.region!==city.theater);
  advanceLocalResistance(state);
  assert.equal(city.controller,city.id);
  assert.equal(village.controller,city.id);
  assert.equal(village.lastPatronController,city.id);
  assert.equal(village.militaryOccupier,null);
  assert.equal(village.legalSovereign,city.id);
  assert.equal(host.owner,owner);
  assert.equal(village.village.storedFood,before,'ownership reconciliation cannot advance food production again');
  assert.equal(inspectState(state).filter(f=>f.code==='invalid-generated-city-village').length,0);
  assert.equal(localEntity(upgradeSave(structuredClone(state)),village.id).controller,city.id);
});
