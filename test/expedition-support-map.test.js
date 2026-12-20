import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame, startExpedition, resumeExpedition, tick, upgradeSave} from '../engine.js';
import {localEntity} from '../local-polities.js';
import {proposeAgreement} from '../agreements.js?v=world-main-merge-1';
import {expeditionSupportMap} from '../map-lab/expedition-support-map.js';
import {planRoutes} from '../route-planner.js';
import {advanceExpeditionSupply} from '../expedition-supply.js';

test('a paid land route is visible in the campaign support ledger', () => {
 const state=newGame('caesar'),army=state.armies.find(unit=>unit.id==='xiii');
 state.wars=[];state.relations['caesar:senate']=70;
 assert.equal(proposeAgreement(state,'caesar','senate','military_access',{priorConsent:true,access:{permittedParty:'caesar',permittedTerritories:['hispaniaN','hispaniaS']}}).ok,true);
 army.region='hispaniaS';
 const coordinates={narbo:[2,43],hispaniaN:[0,40],hispaniaS:[-4,38]};
 const view=expeditionSupportMap(state,coordinates);
 assert.ok(view.entries.some(item=>item.kind==='land_supply'&&item.id==='xiii'&&item.route.join(':')==='narbo:hispaniaN:hispaniaS'&&item.food===2&&item.treasury===6));
 assert.ok(view.lines.features.some(item=>item.properties.kind==='land_supply'&&item.geometry.coordinates.length===3));
 advanceExpeditionSupply(state);
 const cargo=expeditionSupportMap(state,coordinates);
 assert.ok(cargo.entries.some(item=>item.kind==='land_cargo'&&item.id==='xiii'&&item.current==='hispaniaN'&&item.food===2));
 assert.ok(cargo.lines.features.some(item=>item.properties.kind==='land_cargo'&&item.properties.id==='xiii'&&item.geometry.coordinates.length===2));
 assert.deepEqual(expeditionSupportMap(upgradeSave(structuredClone(state)),coordinates).entries,cargo.entries);
 state.factions.caesar.food=0;
 assert.equal(expeditionSupportMap(state,coordinates).entries.some(item=>item.kind==='land_supply'&&item.id==='xiii'),false);
 assert.ok(expeditionSupportMap(state,coordinates).entries.some(item=>item.kind==='land_cargo'&&item.id==='xiii'));
 army.region='hispaniaN';
 assert.equal(expeditionSupportMap(state,coordinates).entries.find(item=>item.kind==='land_cargo'&&item.id==='xiii').destination,'hispaniaS');
});
const coordinates={cisalpine:[11.6,44.75],narbo:[3.3,43.4],gaul:[4.5,47.54],egypt:[29.92,31.2],egyptUpper:[32.632,25.665],parthia:[44.5,33.1]};

test('guarded multi-port supply appears as a full own route on the expedition map',()=>{
 const state=newGame('senate'),army=state.armies.find(unit=>unit.id==='pompey');
 army.region='hispaniaS';
 state.regions.find(region=>region.id==='hispaniaN').owner='caesar';
 for(const id of ['sicilia','africa','hispaniaS'])state.regions.find(region=>region.id===id).administrativeStatus='occupied';
 for(const id of ['sicilia','africa'])state.armies.push({...army,id:`${id}-map-guard`,name:['Port guard','港口守军'],region:id,men:1500,move:null,siege:null});
 const points={italiaS:[14,41],sicilia:[14,38],africa:[11,33],hispaniaS:[-4,37]};
 const before=JSON.stringify(state),view=expeditionSupportMap(state,points);
 assert.equal(JSON.stringify(state),before);
 assert.ok(view.entries.some(item=>item.kind==='sea_supply'&&item.id==='pompey'&&item.route.length===4));
 assert.ok(view.lines.features.some(item=>item.properties.kind==='sea_supply'&&item.properties.id==='pompey'&&item.geometry.coordinates.length===4));
 advanceExpeditionSupply(state);
 const cargo=expeditionSupportMap(state,points);
 assert.ok(cargo.entries.some(item=>item.kind==='sea_cargo'&&item.id==='pompey'&&item.current==='sicilia'&&item.food===2));
 assert.ok(cargo.lines.features.some(item=>item.properties.kind==='sea_cargo'&&item.properties.id==='pompey'&&item.geometry.coordinates.length===3));
 assert.deepEqual(expeditionSupportMap(upgradeSave(structuredClone(state)),points).entries,cargo.entries);
 state.armies.find(unit=>unit.id==='africa-map-guard').move={to:'sicilia',remaining:1};
 assert.equal(expeditionSupportMap(state,points).entries.some(item=>item.kind==='sea_supply'&&item.id==='pompey'),false);
 assert.ok(expeditionSupportMap(state,points).entries.some(item=>item.kind==='sea_cargo'&&item.id==='pompey'));
});

test('own depot, in-transit food and expedition order appear without changing the save',()=>{
 const state=newGame('caesar'),farm=localEntity(state,'ravenna-farms');
 farm.foothold={owner:'caesar',level:1,stockFood:4,shipments:[{id:'shipment-1',owner:'caesar',food:2,route:['cisalpine'],remaining:1}]};
 assert.equal(startExpedition(state,'xiii',['cisalpine','narbo','gaul']).ok,true);
 const before=JSON.stringify(state),view=expeditionSupportMap(state,coordinates);
 assert.equal(JSON.stringify(state),before);
 assert.ok(view.entries.some(entry=>entry.kind==='depot'&&entry.id===farm.id&&entry.food===4));
 assert.ok(view.entries.some(entry=>entry.kind==='objective'&&entry.theaterId==='gaul'));
 assert.ok(view.points.features.some(item=>item.properties.kind==='objective'));
 assert.ok(view.lines.features.some(item=>item.properties.kind==='expedition'));
 assert.deepEqual(expeditionSupportMap(upgradeSave(structuredClone(state)),coordinates).entries,view.entries);
});

test('a selected staging order appears on the map until the army resumes its next leg',()=>{
 const state=newGame('caesar'),route=['cisalpine','narbo','gaul'];
 assert.equal(startExpedition(state,'xiii',route,state.player,{stagingStops:['narbo']}).ok,true);
 const planned=expeditionSupportMap(state,coordinates);
 assert.ok(planned.entries.some(entry=>entry.kind==='staging'&&entry.id==='xiii'&&entry.theaterId==='narbo'&&entry.status==='planned'));
 assert.ok(planned.points.features.some(item=>item.properties.kind==='staging'&&item.properties.theaterId==='narbo'));
 assert.deepEqual(expeditionSupportMap(upgradeSave(structuredClone(state)),coordinates).entries,planned.entries);
 const monthsToStaging=state.armies.find(army=>army.id==='xiii').move.remaining;
 for(let month=0;month<monthsToStaging;month++)tick(state);
 assert.ok(expeditionSupportMap(state,coordinates).entries.some(entry=>entry.kind==='staging'&&entry.status==='arrived'));
 assert.equal(resumeExpedition(state,'xiii').ok,true);
 assert.equal(expeditionSupportMap(state,coordinates).entries.some(entry=>entry.kind==='staging'),false);
});

test('a saved town objective uses its own site point and name in the expedition map',()=>{
 const state=newGame('caesar'),town=localEntity(state,'corfinium');
 const route=planRoutes(state,'viii','italiaS').routes.find(item=>item.status==='legal').nodes;
 assert.equal(startExpedition(state,'viii',route,state.player,{localObjectiveId:town.id}).ok,true);
 const saved=upgradeSave(structuredClone(state)),view=expeditionSupportMap(saved,coordinates);
 const marker=view.points.features.find(item=>item.properties.kind==='objective'&&item.properties.id==='viii');
 assert.deepEqual(marker.geometry.coordinates,town.coordinates);
 assert.equal(marker.properties.localObjectiveId,town.id);
 assert.deepEqual(view.entries.find(item=>item.kind==='objective'&&item.id==='viii').localGoalName,town.name);
 const army=saved.armies.find(item=>item.id==='viii');
 army.region='italiaS';army.expedition.status='completed';army.expedition.nextIndex=army.expedition.nodes.length;
 const arrived=expeditionSupportMap(saved,coordinates);
 assert.equal(arrived.entries.find(item=>item.kind==='objective'&&item.id==='viii').status,'completed');
 assert.deepEqual(arrived.points.features.find(item=>item.properties.kind==='objective'&&item.properties.id==='viii').geometry.coordinates,town.coordinates);
 army.region='italiaN';
 assert.equal(expeditionSupportMap(saved,coordinates).entries.some(item=>item.kind==='objective'&&item.id==='viii'),false);
 army.region='italiaS';
 localEntity(saved,town.id).controller=saved.player;
 assert.equal(expeditionSupportMap(saved,coordinates).entries.some(item=>item.kind==='objective'&&item.id==='viii'),false);
});

test('severed local rights mark an own depot isolated, and foreign depots stay hidden',()=>{
 const state=newGame('caesar'),port=localEntity(state,'massilia');
 port.access.caesar=state.year*12+state.month+12;
 port.foothold={owner:'caesar',level:1,stockFood:2,shipments:[]};
 let view=expeditionSupportMap(state,coordinates);
 assert.ok(view.entries.some(entry=>entry.kind==='depot'&&entry.id===port.id));
 delete port.access.caesar;
 localEntity(state,'bibracte').foothold={owner:'senate',level:2,stockFood:8,shipments:[]};
 view=expeditionSupportMap(state,coordinates);
 assert.ok(view.entries.some(entry=>entry.kind==='isolated'&&entry.id===port.id));
 assert.equal(view.entries.some(entry=>entry.id==='bibracte'),false);
});

test('access markers require a player treaty and a delivered foreign control report',()=>{
 const state=newGame('caesar');state.relations['caesar:egypt']=70;
 assert.equal(proposeAgreement(state,'caesar','egypt','military_access',{access:{permittedParty:'caesar',permittedTerritories:['egypt']}}).ok,true);
 let view=expeditionSupportMap(state,coordinates);
 assert.ok(view.entries.some(entry=>entry.kind==='access'&&entry.theaterId==='egypt'));
 assert.equal(view.entries.some(entry=>entry.theaterId==='egyptUpper'),false);
 delete state.controlKnowledge.caesar.egypt;
 view=expeditionSupportMap(state,coordinates);
 assert.equal(view.entries.some(entry=>entry.kind==='access'&&entry.theaterId==='egypt'),false);
 state.regions.find(item=>item.id==='parthia').owner='egypt';
 assert.equal(view.entries.some(entry=>entry.kind==='access'&&entry.theaterId==='parthia'),false);
});
