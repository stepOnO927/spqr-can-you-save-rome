import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,upgradeSave} from '../engine.js';
import {configureStartingDifficulty} from '../difficulty.js';
import {advanceLocalEntities,localEntity} from '../local-polities.js';
import {startupDiagnostics} from '../inspector-diagnostics.js';

const month=state=>state.year*12+state.month;
const pair=(state,a,b)=>state.relations[[a.id,b.id].sort().join(':')]=30;

function syrianMarket(){
 const state=configureStartingDifficulty(newGame('senate'),'hard',false,{localSeed:3});
 const buyer=localEntity(state,'generated:syria'),seller=localEntity(state,'commagene');
 assert.equal(buyer.type,'microstate');
 assert.equal(seller.type,'microstate');
 buyer.food=3;buyer.treasury=20;seller.food=60;
 localEntity(state,'chalcis').food=0;
 pair(state,buyer,seller);
 return {state,buyer,seller};
}

test('a seeded microstate negotiates finite food access with a neighboring court and pays for a real shipment',()=>{
 const {state,buyer,seller}=syrianMarket();
 state.month=5;advanceLocalEntities(state);
 assert.deepEqual([buyer.npcPeerTradeOffer?.host,buyer.npcPeerTradeOffer?.remaining,buyer.treasury],[seller.id,2,18]);
 state.month=6;advanceLocalEntities(state);
 assert.equal(buyer.npcPeerTradeOffer.remaining,1);
 state.month=7;advanceLocalEntities(state);
 assert.equal(buyer.lastNpcPeerTradeOutcome.accepted,true);
 assert.equal(buyer.peerTradeRights[seller.id],month(state)+24);
 assert.equal(localEntity(upgradeSave(structuredClone(state)),buyer.id).peerTradeRights[seller.id],month(state)+24);
 const baseline=structuredClone(state);
 localEntity(baseline,buyer.id).peerTradeRights={};
 state.month=baseline.month=9;
 advanceLocalEntities(state);advanceLocalEntities(baseline);
 const quietBuyer=localEntity(baseline,buyer.id),quietSeller=localEntity(baseline,seller.id);
 assert.deepEqual([buyer.food-quietBuyer.food,buyer.treasury-quietBuyer.treasury,seller.food-quietSeller.food,seller.treasury-quietSeller.treasury],[2,-3,-2,3]);
 assert.deepEqual([buyer.lastNpcPeerTradeShipment.host,buyer.lastNpcPeerTradeShipment.food,buyer.lastNpcPeerTradeShipment.price],[seller.id,2,3]);
 assert.equal(startupDiagnostics(state).fatal.length,0);
});

test('two seeded tribes can trade without transferring either local or Numidian sovereignty',()=>{
 const state=configureStartingDifficulty(newGame('senate'),'hard',false,{localSeed:6});
 const buyer=localEntity(state,'generated:numidia'),seller=localEntity(state,'generated:numidia:cirta-hinterland');
 assert.equal(buyer.type,'tribe');assert.equal(seller.type,'tribe');
 buyer.food=3;buyer.treasury=20;seller.food=40;pair(state,buyer,seller);
 const before=[buyer.controller,buyer.legalSovereign,seller.controller,seller.legalSovereign,state.regions.find(r=>r.id==='numidia').owner];
 state.month=5;advanceLocalEntities(state);assert.equal(buyer.npcPeerTradeOffer?.host,seller.id);
 state.month=6;advanceLocalEntities(state);state.month=7;advanceLocalEntities(state);
 assert.equal(buyer.lastNpcPeerTradeOutcome.accepted,true);
 assert.ok(buyer.peerTradeRights[seller.id]>month(state));
 assert.deepEqual([buyer.controller,buyer.legalSovereign,seller.controller,seller.legalSovereign,state.regions.find(r=>r.id==='numidia').owner],before);
});

test('occupation cancels a traveling microstate envoy and unprofiled old courts do not gain AI actions',()=>{
 const {state,buyer,seller}=syrianMarket();
 state.month=5;advanceLocalEntities(state);assert.equal(buyer.npcPeerTradeOffer?.host,seller.id);
 seller.controller='caesar';state.month=6;advanceLocalEntities(state);state.month=7;advanceLocalEntities(state);
 assert.equal(buyer.lastNpcPeerTradeOutcome.accepted,false);
 assert.equal(buyer.peerTradeRights?.[seller.id],undefined);
 const old=syrianMarket();delete old.buyer.strategy;
 old.state.month=5;advanceLocalEntities(old.state);
 assert.equal(old.buyer.npcPeerTradeOffer,undefined);
});
