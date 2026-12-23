import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,tick,upgradeSave,nationalBudget} from '../engine.js';
import {knowledgeBuyerReserve,sellKnowledge,knowledgeTrade,proposeKnowledgePurchase,acceptKnowledgePurchase} from '../development.js';
import {developmentPanel} from '../development-ui.js';

function offer(){
 const s=newGrandGame('egypt');
 s.relations['caesar:egypt']=50;
 return s;
}
test('a pressured AI buyer keeps the levy and three months of losses on every sale path',()=>{
 const s=offer(),cost=22,reserve=24-3*nationalBudget(s,'caesar').projectedNet;
 assert.equal(knowledgeBuyerReserve(s,'caesar'),reserve);
 s.factions.caesar.treasury=reserve+cost;
 assert.ok(proposeKnowledgePurchase(s,'caesar','egypt','material','water-control').ok);
 s.factions.caesar.treasury--;
 const loaded=upgradeSave(JSON.parse(JSON.stringify(s)));
 const seller=loaded.factions.egypt.treasury;
 for(const language of ['en','zh']){
  const panel=developmentPanel(loaded,language,'material');
  assert.match(panel,/data-accept-purchase-buyer="caesar"[^>]*data-purchase-id="water-control"[^>]*disabled/);
  assert.match(panel,/data-sell-buyer="caesar"[^>]*data-sell-id="water-control"[^>]*disabled/);
 }
 assert.equal(acceptKnowledgePurchase(loaded,'egypt','caesar','material','water-control').reason,'buyer treasury');
 assert.equal(sellKnowledge(loaded,'egypt','caesar','material','water-control').reason,'buyer treasury');
 assert.equal(loaded.factions.egypt.treasury,seller);
 assert.equal(loaded.factions.caesar.treasury,reserve+cost-1);
 loaded.factions.caesar.treasury++;
 assert.ok(acceptKnowledgePurchase(loaded,'egypt','caesar','material','water-control').ok);
 assert.equal(loaded.factions.caesar.treasury,reserve);
 assert.equal(loaded.factions.egypt.treasury,seller+cost);
});
test('foreign knowledge does not consume the AI operating reserve, but a human can spend it',()=>{
 const s=offer();s.player='parthia';
 s.factions.caesar.treasury=60;
 assert.equal(knowledgeTrade(s,'caesar','egypt','material','water-control').reason,'treasury');
 assert.equal(s.factions.caesar.treasury,60);
 s.player='caesar';
 assert.equal(knowledgeBuyerReserve(s,'caesar'),0);
 assert.ok(knowledgeTrade(s,'caesar','egypt','material','water-control').ok);
});
test('the evacuated squadron can cover its books without an unaffordable sortie',()=>{
 let s=newGrandGame('parthia');s.seed=2027;
 for(let i=1;i<=12;i++){
  tick(s);
  if(i===8){
   assert.equal(s.factions.caesar.treasury,41);
   s=upgradeSave(JSON.parse(JSON.stringify(s)));
  }
 }
 const fleet=s.naval.fleets.find(f=>f.id==='caesar-adriatic');
 assert.ok(fleet.reserve&&fleet.port==='t044');
 assert.ok(s.factions.caesar.treasury>0&&nationalBudget(s,'caesar').projectedNet>=0);
});
