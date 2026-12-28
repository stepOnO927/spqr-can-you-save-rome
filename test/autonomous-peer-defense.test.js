import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,upgradeSave} from '../engine.js';
import {configureStartingDifficulty} from '../difficulty.js';
import {advanceLocalEntities,besiegeLocalEntity,localEntity} from '../local-polities.js';
import {startLocalCampaign} from '../local-campaign.js';
import {startupDiagnostics} from '../inspector-diagnostics.js';
import {validPlayableCampaign} from '../local-campaign-save.js';
import {exportSaves,importSaves} from '../save-transfer.js';

const month=state=>state.year*12+state.month;
function threatenedTribes(){
 const state=configureStartingDifficulty(newGame('senate'),'hard',false,{localSeed:6});
 const court=localEntity(state,'generated:numidia'),neighbor=localEntity(state,'generated:numidia:cirta-hinterland');
 assert.equal(court.type,'tribe');assert.equal(neighbor.type,'tribe');
 state.relations[[court.id,neighbor.id].sort().join(':')]=30;
 state.factions.numidia.treasury=0; // The host cannot finance a protectorate instead.
 state.armies.push({id:'local-threat',owner:'egypt',region:'numidia',men:4000,move:null,siege:null});
 state.wars.push(['numidia','egypt']);
 return {state,court,neighbor};
}

test('seeded tribes independently negotiate reciprocal defense, supply a real siege, and preserve title',()=>{
 const {state,court,neighbor}=threatenedTribes(),owner=state.regions.find(r=>r.id==='numidia').owner;
 const before=[court.controller,court.legalSovereign,neighbor.controller,neighbor.legalSovereign];
 state.month=4;const treasury=court.treasury;advanceLocalEntities(state);
 assert.deepEqual([court.npcPeerDefenseOffer?.host,court.npcPeerDefenseOffer?.remaining,court.treasury],[neighbor.id,2,treasury-5]);
 assert.equal(validPlayableCampaign(structuredClone(state)),true);
 assert.equal(localEntity(upgradeSave(structuredClone(state)),court.id).npcPeerDefenseOffer.host,neighbor.id);
 assert.equal(startupDiagnostics(state).warnings.some(item=>item.code==='invalid-local-defense-envoy'),false);
 const storage={getItem:key=>key==='spqr-save-1'?JSON.stringify(state):null},moved=new Map();
 const target={getItem:key=>moved.get(key)??null,setItem:(key,value)=>moved.set(key,value)};
 assert.deepEqual(importSaves(exportSaves(storage),target).imported,['spqr-save-1']);
 assert.equal(JSON.parse(moved.get('spqr-save-1')).regions.find(r=>r.id==='numidia').localEntities.find(x=>x.id===court.id).npcPeerDefenseOffer.host,neighbor.id);
 const forged=structuredClone(state);localEntity(forged,court.id).npcPeerDefenseOffer.host='__proto__';
 assert.equal(validPlayableCampaign(forged),false);
 assert.equal(startupDiagnostics(forged).warnings.some(item=>item.code==='invalid-local-defense-envoy'),true);
 state.month=5;advanceLocalEntities(state);assert.equal(court.npcPeerDefenseOffer.remaining,1);
 state.month=6;advanceLocalEntities(state);
 assert.equal(court.lastNpcDefenseOutcome.accepted,true);
 assert.equal(court.peerDefenseRights[neighbor.id],neighbor.peerDefenseRights[court.id]);
 assert.equal(court.peerDefenseRights[neighbor.id],month(state)+24);
 assert.equal(validPlayableCampaign(structuredClone(state)),true);
 const later=structuredClone(state);later.year=-46;later.month=1;
 startLocalCampaign(later,'massilia');
 assert.equal(validPlayableCampaign(later),true,'an expired foreign compact predating a new city campaign remains a valid save');
 state.armies=state.armies.filter(army=>army.id!=='local-threat');state.wars=state.wars.filter(war=>!war.includes('egypt'));
 state.wars.push(['caesar','numidia']);state.factions.caesar.food=50;
 state.armies.push({id:'tribe-sieger',name:['Siege army','围城军'],owner:'caesar',region:'numidia',men:10000,morale:70,skill:3,experience:0,commander:['Captain','军官'],move:null,siege:null});
 assert.equal(besiegeLocalEntity(state,court.id,'tribe-sieger','caesar').ok,true);
 const food=neighbor.food,militia=neighbor.militia;
 state.month=7;advanceLocalEntities(state);
 assert.equal(court.lastDefenseAid.peerId,neighbor.id);
 assert.equal(court.lastDefenseAid.food,2);
 assert.equal(neighbor.food,food-2);
 assert.equal(neighbor.militia,militia-court.lastDefenseAid.soldiers);
 assert.deepEqual([court.controller,court.legalSovereign,neighbor.controller,neighbor.legalSovereign],before);
 assert.equal(state.regions.find(r=>r.id==='numidia').owner,owner);
 assert.equal(validPlayableCampaign(structuredClone(state)),true);
 const badRight=structuredClone(state);
 // JSON input can carry a forged own key even though ordinary assignment cannot.
 Object.defineProperty(localEntity(badRight,court.id).peerDefenseRights,'__proto__',{value:month(state)+12,enumerable:true});
 assert.equal(validPlayableCampaign(badRight),false);
});

test('generated microstates can agree, while an occupied peer rejects an envoy',()=>{
 const state=configureStartingDifficulty(newGame('senate'),'hard',false,{localSeed:3});
 const court=localEntity(state,'generated:syria'),peer=localEntity(state,'commagene');
 court.food=15;court.treasury=25;court.militia=900;peer.food=20;peer.militia=1000;
 state.factions.senate.treasury=0;state.relations[[court.id,peer.id].sort().join(':')]=30;
 state.armies.push({id:'eastern-threat',owner:'egypt',region:'syria',men:4000,move:null,siege:null});state.wars.push(['senate','egypt']);
 state.month=4;advanceLocalEntities(state);assert.equal(court.npcPeerDefenseOffer.host,peer.id);
 const refused=structuredClone(state);localEntity(refused,peer.id).controller='caesar';
 for(const month of [5,6]){state.month=month;refused.month=month;advanceLocalEntities(state);advanceLocalEntities(refused)}
 assert.equal(court.lastNpcDefenseOutcome.accepted,true);
 assert.equal(localEntity(refused,court.id).lastNpcDefenseOutcome.accepted,false);
 assert.equal(localEntity(refused,court.id).peerDefenseRights?.[peer.id],undefined);
 assert.equal(validPlayableCampaign(refused),true);
 const old=configureStartingDifficulty(newGame('senate'),'hard',false,{localSeed:3});
 const oldCourt=localEntity(old,'generated:syria');delete oldCourt.strategy;
 old.month=4;advanceLocalEntities(old);assert.equal(oldCourt.npcPeerDefenseOffer,undefined);
});
