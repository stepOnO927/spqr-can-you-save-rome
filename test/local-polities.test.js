import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame, upgradeSave, tick, forecastEconomy, region} from '../engine.js';
import {configureStartingDifficulty} from '../difficulty.js';
import {localEntity, localEntityRevenue, localContactQuote, offerLocalContact, advanceLocalEntities, localSiegeQuote, besiegeLocalEntity, localAdministrationQuote, startLocalAdministration} from '../local-polities.js';
import {startupDiagnostics} from '../inspector-diagnostics.js';
import {startLocalCampaign} from '../local-campaign.js';
import {validPlayableCampaign} from '../local-campaign-save.js';

test('Massilia is an independent city inside, not the owner of, Narbonensis', () => {
  const state = newGame('caesar'), city = localEntity(state, 'massilia');
  assert.equal(region(state, 'narbo').owner, 'caesar');
  assert.equal(city.type, 'city_state');
  assert.equal(city.controller, 'massilia');
  assert.equal(city.legalSovereign, 'massilia');
  assert.equal(city.theater, 'narbo');
  assert.equal(localEntityRevenue(state, 'caesar'), 0);
});

test('a threatened nonplayer city pays for its own defense envoy and gains finite siege aid',()=>{
 const state=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:273}),city=localEntity(state,'generated:narbo'),peer=localEntity(state,'massilia'),owner=region(state,city.theater).owner;
 state.relations[[city.id,peer.id].sort().join(':')]=30;
 state.armies.push({id:'foreign-threat',owner:'egypt',region:city.theater,men:4000,move:null,siege:null});
 state.wars.push([owner,'egypt']);
 state.month=4;const treasury=city.treasury;
 advanceLocalEntities(state);
 assert.equal(city.treasury,treasury-5);assert.deepEqual([city.npcPeerDefenseOffer.host,city.npcPeerDefenseOffer.remaining],[peer.id,2]);
 startLocalCampaign(state,'generated:africa');
 assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))),true,'an AI envoy can coexist with another playable city');
 state.month=5;advanceLocalEntities(state);assert.equal(city.npcPeerDefenseOffer.remaining,1);
 state.month=6;advanceLocalEntities(state);
 assert.equal(city.npcPeerDefenseOffer,null);assert.equal(city.lastNpcDefenseOutcome.accepted,true);
 assert.equal(city.peerDefenseRights[peer.id],peer.peerDefenseRights[city.id]);
 assert.equal(region(state,city.theater).owner,owner);
 assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))),true);
 state.factions.caesar.food=50;
 state.armies.push({id:'city-sieger',name:['Siege army','围城军'],owner:'caesar',region:city.theater,men:10000,morale:70,skill:3,experience:0,commander:['Captain','军官'],move:null,siege:null});
 assert.equal(besiegeLocalEntity(state,city.id,'city-sieger','caesar').ok,true);
 const peerFood=peer.food,peerMilitia=peer.militia;
 state.month=7;advanceLocalEntities(state);
 assert.equal(city.lastDefenseAid.peerId,peer.id);assert.equal(peer.food,peerFood-2);
 assert.equal(peer.militia,peerMilitia-city.lastDefenseAid.soldiers);
 assert.equal(state.armies.find(unit=>unit.id==='city-sieger').siege.localEntityId,city.id);
 assert.equal(region(state,city.theater).owner,owner);
});

test('an AI city defense envoy can be refused after a neighbor loses autonomy',()=>{
 const state=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:273}),city=localEntity(state,'generated:narbo'),peer=localEntity(state,'massilia'),owner=region(state,city.theater).owner;
 state.relations[[city.id,peer.id].sort().join(':')]=30;
 state.armies.push({id:'foreign-threat',owner:'egypt',region:city.theater,men:4000,move:null,siege:null});
 state.wars.push([owner,'egypt']);
 state.month=4;const treasury=city.treasury;advanceLocalEntities(state);
 assert.equal(city.npcPeerDefenseOffer.host,peer.id);
 const broken=structuredClone(state);localEntity(broken,city.id).npcPeerDefenseOffer.host='__proto__';
 assert.ok(startupDiagnostics(broken).warnings.some(item=>item.code==='invalid-local-defense-envoy'));
 startLocalCampaign(state,'generated:africa');
 const invalid=structuredClone(state);localEntity(invalid,city.id).npcPeerDefenseOffer.host='__proto__';
 assert.equal(validPlayableCampaign(invalid),false);
 const noReply=structuredClone(state);localEntity(noReply,city.id).npcPeerDefenseOffer=null;
 peer.controller='caesar';localEntity(noReply,peer.id).controller='caesar';
 for(const month of [5,6]){state.month=month;noReply.month=month;advanceLocalEntities(state);advanceLocalEntities(noReply)}
 assert.equal(city.lastNpcDefenseOutcome.accepted,false);assert.equal(city.peerDefenseRights?.[peer.id],undefined);
 assert.equal(city.treasury,localEntity(noReply,city.id).treasury,'the rejected reply does not refund the dispatched courier');
 assert.ok(city.treasury<=treasury-5);
});

test('a neutral visiting army does not create a false city defense emergency',()=>{
 const state=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:273}),city=localEntity(state,'generated:narbo'),owner=region(state,city.theater).owner;
 state.armies.push({id:'neutral-visitor',owner:'egypt',region:city.theater,men:4000,move:null,siege:null});
 state.month=4;advanceLocalEntities(state);
 assert.equal(city.npcPeerDefenseOffer,undefined);
 state.wars.push([owner,'egypt']);city.access.egypt=state.year*12+state.month+2;advanceLocalEntities(state);
 assert.equal(city.npcPeerDefenseOffer,undefined,'a locally invited army is not a defense emergency');
 assert.equal(city.npcProtectorateOffer,undefined,'a locally invited army does not justify a protection petition');
 delete city.access.egypt;advanceLocalEntities(state);
 assert.equal(city.npcPeerDefenseOffer?.remaining,2);
});

test('two nonplayer cities negotiate food trade and settle a finite quarterly shipment',()=>{
 const state=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:273}),city=localEntity(state,'generated:narbo'),peer=localEntity(state,'massilia');
 city.food=3;city.treasury=20;state.relations[[city.id,peer.id].sort().join(':')]=30;
 state.month=5;advanceLocalEntities(state);
 assert.deepEqual([city.npcPeerTradeOffer?.host,city.npcPeerTradeOffer?.remaining,city.treasury],[peer.id,2,18]);
 state.month=6;advanceLocalEntities(state);assert.equal(city.npcPeerTradeOffer.remaining,1);
 state.month=7;advanceLocalEntities(state);
 assert.equal(city.lastNpcPeerTradeOutcome.accepted,true);assert.equal(city.peerTradeRights[peer.id],state.year*12+state.month+24);
 state.month=8;advanceLocalEntities(state);
 city.strategy=2;
 const noTrade=structuredClone(state);localEntity(noTrade,city.id).peerTradeRights={};
 state.month=9;noTrade.month=9;advanceLocalEntities(state);advanceLocalEntities(noTrade);
 const baselineCity=localEntity(noTrade,city.id),baselinePeer=localEntity(noTrade,peer.id);
 assert.deepEqual([city.food,city.treasury,peer.food,peer.treasury],[baselineCity.food+2,baselineCity.treasury-3,baselinePeer.food-2,baselinePeer.treasury+3]);
 assert.deepEqual([city.lastNpcPeerTradeShipment.host,city.lastNpcPeerTradeShipment.food,city.lastNpcPeerTradeShipment.price],[peer.id,2,3]);
});

test('a hungry nonplayer city still buys food after a full turn without spending on a friendly host garrison',()=>{
 const state=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:273}),city=localEntity(state,'generated:narbo'),peer=localEntity(state,'massilia');
 city.food=0;city.treasury=20;state.relations[[city.id,peer.id].sort().join(':')]=30;state.month=4;
 const startingMilitia=city.militia;
 for(let month=5;month<=7;month++)tick(state);
 assert.equal(state.month,7);
 assert.equal(city.militia,startingMilitia,'the host army did not consume a false local defense budget');
 assert.equal(city.lastNpcPeerTradeOutcome?.accepted,true);
 assert.ok(city.peerTradeRights?.[peer.id]>state.year*12+state.month);
});

test('an occupied city cannot deliver food to a nonplayer buyer after the envoy travels',()=>{
 const state=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:273}),city=localEntity(state,'generated:narbo'),peer=localEntity(state,'massilia');
 city.food=3;city.treasury=20;state.relations[[city.id,peer.id].sort().join(':')]=30;
 state.month=5;advanceLocalEntities(state);assert.equal(city.npcPeerTradeOffer?.host,peer.id);
 const broken=structuredClone(state);localEntity(broken,city.id).npcPeerTradeOffer.host='__proto__';
 assert.ok(startupDiagnostics(broken).warnings.some(item=>item.code==='invalid-local-peer-trade-envoy'));
 peer.controller='caesar';state.month=6;advanceLocalEntities(state);state.month=7;advanceLocalEntities(state);
 assert.equal(city.lastNpcPeerTradeOutcome.accepted,false);assert.equal(city.peerTradeRights?.[peer.id],undefined);
 assert.ok(city.treasury<=18,'the courier fee stays spent');
});

test('a city that refills its stores before the answer arrives declines unnecessary trade',()=>{
 const state=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:273}),city=localEntity(state,'generated:narbo'),peer=localEntity(state,'massilia');
 city.food=3;city.treasury=20;state.relations[[city.id,peer.id].sort().join(':')]=30;
 state.month=5;advanceLocalEntities(state);assert.equal(city.npcPeerTradeOffer?.host,peer.id);
 state.month=6;advanceLocalEntities(state);city.food=30;
 state.month=7;advanceLocalEntities(state);
 assert.equal(city.lastNpcPeerTradeOutcome?.accepted,false);assert.equal(city.peerTradeRights?.[peer.id],undefined);
 assert.ok(city.treasury<=18);
});

test('a travelling nonplayer food envoy blocks a second city defense envoy',()=>{
 const state=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:273}),city=localEntity(state,'generated:narbo'),peer=localEntity(state,'massilia'),owner=region(state,city.theater).owner;
 city.food=3;city.treasury=20;state.relations[[city.id,peer.id].sort().join(':')]=30;
 state.month=5;advanceLocalEntities(state);assert.equal(city.npcPeerTradeOffer?.remaining,2);
 state.armies.push({id:'hostile-arrival',owner:'egypt',region:city.theater,men:4000,move:null,siege:null});state.wars.push([owner,'egypt']);
 state.month=6;advanceLocalEntities(state);assert.equal(city.npcPeerTradeOffer?.remaining,1);
 city.food=6;state.month=7;advanceLocalEntities(state);
 assert.equal(city.npcPeerDefenseOffer,undefined);
 assert.equal(city.lastNpcPeerTradeOutcome?.accepted,true);
});

test('port access is negotiated with cost, travel time, refusal and no sovereignty transfer', () => {
  const state = newGame('caesar'), city = localEntity(state, 'massilia');
  const before = state.factions.caesar.treasury;
  city.seed = 0;
  assert.equal(offerLocalContact(state, 'massilia', 'caesar', 'access').ok, true);
  assert.equal(state.factions.caesar.treasury, before - 8);
  assert.equal(localContactQuote(state, 'massilia', 'caesar', 'access').reason, 'busy');
  advanceLocalEntities(state);
  assert.equal(city.pending.remaining, 1);
  advanceLocalEntities(state);
  assert.equal(city.lastOutcome.accepted, true);
  assert.equal(city.controller, 'massilia');
  assert.equal(city.overlord, null);
  assert.equal(localEntityRevenue(state, 'caesar'), 1);
  assert.equal(localContactQuote(state, 'massilia', 'caesar', 'access').reason, 'cooldown');
  const loaded = upgradeSave(JSON.parse(JSON.stringify(state)));
  assert.equal(localEntity(loaded, 'massilia').access.caesar, city.access.caesar);

  const refused = newGame('caesar'), other = localEntity(refused, 'massilia');
  other.seed = 1000;
  offerLocalContact(refused, 'massilia', 'caesar', 'access');
  advanceLocalEntities(refused);advanceLocalEntities(refused);
  assert.equal(other.lastOutcome.accepted, false);
  assert.equal(localEntityRevenue(refused, 'caesar'), 0);
});

test('city siege needs an actual army and supply, inflicts losses, and preserves legal title', () => {
  const state = newGame('caesar'), city = localEntity(state, 'massilia');
  assert.equal(localSiegeQuote(state, 'massilia', 'xiii').ok, false);
  const army = state.armies.find(unit => unit.id === 'viii');
  const men = army.men, food = state.factions.caesar.food;
  const beforeRevenue = forecastEconomy(state, 'caesar').treasury;
  assert.equal(besiegeLocalEntity(state, 'massilia', army.id).ok, true);
  assert.equal(state.factions.caesar.food, food - 8);
  for (let i = 0; i < 3; i++) advanceLocalEntities(state);
  assert.equal(city.controller, 'caesar');
  assert.equal(city.legalSovereign, 'massilia');
  assert.equal(city.militaryOccupier, 'caesar');
  assert.equal(city.administrativeStatus, 'occupied');
  assert.equal(region(state, 'narbo').owner, 'caesar');
  assert.ok(army.men < men);
  assert.equal(localEntityRevenue(state, 'caesar'), 2);
  assert.ok(forecastEconomy(state, 'caesar').treasury > beforeRevenue);
  region(state, 'narbo').owner = 'senate';
  assert.equal(localEntityRevenue(state, 'caesar'), 0);
  assert.equal(localAdministrationQuote(state, 'massilia').reason, 'route_cut');
  region(state, 'narbo').owner = 'caesar';
  assert.equal(localAdministrationQuote(state, 'massilia').ok, true);
  const treasury = state.factions.caesar.treasury;
  assert.equal(startLocalAdministration(state, 'massilia').ok, true);
  assert.equal(state.factions.caesar.treasury, treasury - 12);
  army.region = 'cisalpine';
  advanceLocalEntities(state);
  assert.equal(city.administrationProject.remaining, 2);
  army.region = 'narbo';
  advanceLocalEntities(state);advanceLocalEntities(state);
  assert.equal(city.administrativeStatus, 'administered');
  assert.equal(city.legalSovereign, 'massilia');
  assert.equal(localEntityRevenue(state, 'caesar'), 3);
});

test('an accepted protectorate keeps city sovereignty and grants limited trade and tribute', () => {
  const state = newGame('caesar'), city = localEntity(state, 'massilia');
  city.seed = 1972;
  assert.equal(offerLocalContact(state, 'massilia', 'caesar', 'protectorate').ok, true);
  for (let i = 0; i < 3; i++) advanceLocalEntities(state);
  assert.equal(city.lastOutcome.accepted, true);
  assert.equal(city.controller, 'massilia');
  assert.equal(city.legalSovereign, 'massilia');
  assert.equal(city.overlord, 'caesar');
  assert.equal(localEntityRevenue(state, 'caesar'), 1);
  state.month = 12;
  const treasury = state.factions.caesar.treasury;
  advanceLocalEntities(state);
  assert.equal(state.factions.caesar.treasury, treasury + 1);
});

test('AI uses the same local contact path and legacy saves keep their original map', () => {
  const state = newGame('senate');
  tick(state);
  assert.equal(localEntity(state, 'massilia').pending?.actor, 'caesar');
  const old = newGame('caesar');
  delete region(old, 'narbo').localEntities;
  upgradeSave(old);
  assert.equal(localEntity(old, 'massilia'), null);
  assert.equal(region(old, 'narbo').owner, 'caesar');
});

test('inspector catches invalid local geography and controller without treating city autonomy as a missing faction', () => {
  const state = newGame('caesar');
  assert.equal(startupDiagnostics(state).fatal.length, 0);
  const city = localEntity(state, 'massilia');
  city.coordinates = [NaN, 43];
  city.controller = 'missing_power';
  const codes = startupDiagnostics(state).fatal.map(finding => finding.code);
  assert.ok(codes.includes('invalid-local-geography'));
  assert.ok(codes.includes('invalid-local-controller'));
});
