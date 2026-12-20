import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {localEntity,advanceLocalEntities} from '../local-polities.js';
import {inspectState} from '../inspector-diagnostics.js?v=world-main-merge-1';

const start=(player='caesar')=>configureStartingDifficulty(newGame(player),'expert',false,{localSeed:147});

test('a sourced Ituraean court pays finite reserves to mobilize against a real host enemy',()=>{
 const state=start(),court=localEntity(state,'chalcis'),host=state.regions.find(region=>region.id===court.theater).owner;
 assert.equal(host,'senate');
 court.strategy=5;court.treasury=24;court.food=12;
 court.militia=Math.min(court.militia,Math.floor(court.population*.22)-100);
 const before={militia:court.militia,treasury:court.treasury,food:court.food};
 state.armies.push({id:'chalcis-real-host-enemy',owner:'caesar',region:court.theater,men:court.militia+5000,move:null});
 state.month=3;advanceLocalEntities(state);
 assert.ok(court.militia>before.militia&&court.militia<=Math.floor(court.population*.22));
 assert.equal(court.treasury,before.treasury-4);assert.equal(court.food,before.food-2);
 assert.deepEqual(court.lastMobilized,{year:state.year,month:3});
 const once=court.militia;advanceLocalEntities(state);assert.equal(court.militia,once);
 assert.equal(court.controller,'chalcis');assert.equal(state.regions.find(region=>region.id==='syria').owner,'senate');
 assert.deepEqual(localEntity(upgradeSave(structuredClone(state)),'chalcis').lastMobilized,court.lastMobilized);
});

test('a quiet sourced court fortifies only once and older unprofiled saves keep their behavior',()=>{
 const state=start(),court=localEntity(state,'chalcis');
 state.armies=state.armies.filter(army=>army.region!==court.theater);
 court.strategy=5;court.treasury=30;court.food=10;court.fort=1;
 state.month=12;advanceLocalEntities(state);
 assert.equal(court.fort,2);assert.equal(court.treasury,18);assert.equal(court.food,8);
 advanceLocalEntities(state);assert.equal(court.fort,2);
 const older=newGame('caesar'),oldCourt=localEntity(older,'chalcis');
 assert.equal(oldCourt.population,undefined);
 older.month=12;advanceLocalEntities(older);
 assert.equal(oldCourt.lastFortified,undefined);
});

test('a sourced ruler can offer a dated food compact without being called fictional',()=>{
 const state=start('senate'),court=localEntity(state,'chalcis');
 state.factions.senate.food=5;state.factions.senate.treasury=50;
 court.strategy=5;court.food=Math.max(court.food,Math.ceil(court.population/3000)+8);court.treasury=20;
 state.month=4;advanceLocalEntities(state);
 const letter=state.mail.messages.find(item=>item.id===court.tradePetitionMailId);
 assert.ok(letter);assert.equal(letter.context.polityId,'chalcis');
 assert.match(letter.body[0],/Ptolemy son of Mennaeus/);
 assert.doesNotMatch(letter.body[0],/fictional local ruler/);
 assert.equal(court.controller,'chalcis');
 assert.equal(inspectState(state).filter(item=>item.code.startsWith('invalid-local')).length,0);
});

test('a threatened historical court can seek a nonplayer protector without ceding its site',()=>{
 const state=start(),court=localEntity(state,'chalcis'),theater=state.regions.find(region=>region.id==='syria');
 court.strategy=5;court.treasury=20;state.factions.senate.treasury=50;state.factions.senate.stability=80;
 state.armies=state.armies.filter(army=>army.region!=='syria');
 state.armies.push({id:'chalcis-protection-threat',owner:'caesar',region:'syria',men:court.militia+5000,move:null});
 state.month=4;advanceLocalEntities(state);
 assert.equal(court.npcProtectorateOffer?.host,'senate');
 assert.equal(court.npcProtectorateOffer.remaining,3);
 assert.equal(court.treasury,18);
 assert.equal(court.overlord,null);
 for(const month of [5,6,7]){state.month=month;advanceLocalEntities(state)}
 assert.equal(court.npcProtectorateOffer,null);assert.equal(court.overlord,'senate');
 assert.equal(court.controller,'chalcis');assert.equal(court.legalSovereign,'chalcis');
 assert.equal(theater.owner,'senate');
 assert.equal(inspectState(state).filter(item=>item.code.startsWith('invalid-local')).length,0);
});

test('a sourced autonomous city can fund a neighboring defense compact',()=>{
 const state=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:273});
 const city=localEntity(state,'massilia'),peer=localEntity(state,'generated:narbo');
 assert.ok(peer);
 city.strategy=5;city.treasury=30;city.food=15;city.militia=500;
 peer.strategy=1;peer.militia=400;peer.food=12;
 state.factions.caesar.food=100;
 state.relations[[city.id,peer.id].sort().join(':')]=30;
 state.armies.push({id:'massilia-defense-threat',owner:'egypt',region:'narbo',men:4000,move:null});
 state.wars.push(['caesar','egypt']);
 state.month=4;advanceLocalEntities(state);
 assert.deepEqual([city.npcPeerDefenseOffer?.host,city.npcPeerDefenseOffer?.remaining],[peer.id,2]);
 assert.equal(city.treasury,25);assert.equal(city.controller,'massilia');
 assert.equal(localEntity(upgradeSave(structuredClone(state)),'massilia').npcPeerDefenseOffer.remaining,2);
 for(const month of [5,6]){state.month=month;advanceLocalEntities(state)}
 assert.equal(city.lastNpcDefenseOutcome.accepted,true);
 assert.equal(city.peerDefenseRights[peer.id],peer.peerDefenseRights[city.id]);
 assert.equal(state.regions.find(region=>region.id==='narbo').owner,'caesar');
 assert.equal(inspectState(state).filter(item=>item.code==='invalid-local-defense-envoy').length,0);
});
