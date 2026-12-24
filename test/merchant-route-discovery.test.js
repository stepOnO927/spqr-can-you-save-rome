import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {proposeAgreement} from '../agreements.js?v=world-main-merge-1';
import {placeTradeOrder,advanceMarkets} from '../trade-markets.js?v=world-main-merge-1';
import {localDiscoveryLevel} from '../local-discovery.js?v=world-main-merge-1';

const order={seller:'senate',buyer:'armenia',origin:'syria',destination:'armenia',commodity:'grain',quantity:1};
function start(){
 const s=newGame('armenia');s.relations['armenia:senate']=45;
 assert.equal(proposeAgreement(s,'armenia','senate','trade').ok,true);
 const result=placeTradeOrder(s,order);assert.equal(result.ok,true,result.reason);
 assert.deepEqual(result.shipment.route,['syria','anatolia','armenia']);
 return {s,result};
}
function nextMonth(s){if(++s.month>12){s.month=1;s.year++}advanceMarkets(s)}
const syrianSites=s=>s.regions.find(r=>r.id==='syria').localEntities.map(e=>e.id);

test('a delivered paid caravan returns only one anonymous local lead along its actual route',()=>{
 const {s,result}=start(),sites=syrianSites(s),seed=s.world.intelSeed,other=sites.map(id=>localDiscoveryLevel(s,'parthia',id));
 assert.equal(sites.length,2);
 assert.ok(sites.every(id=>localDiscoveryLevel(s,'armenia',id)===0),'order placement does not reveal a locality');
 assert.equal(localDiscoveryLevel(s,'armenia','bibracte'),0);
 const loaded=upgradeSave(structuredClone(s));
 nextMonth(loaded);
 assert.equal(loaded.markets.shipments[0].status,'traveling');
 assert.ok(sites.every(id=>localDiscoveryLevel(loaded,'armenia',id)===0),'in-transit reports have not returned');
 nextMonth(loaded);
 assert.equal(loaded.markets.shipments[0].status,'delivered');
 assert.equal(sites.filter(id=>localDiscoveryLevel(loaded,'armenia',id)===2).length,1);
 assert.equal(sites.filter(id=>localDiscoveryLevel(loaded,'armenia',id)===0).length,1);
 assert.equal(localDiscoveryLevel(loaded,'armenia','bibracte'),0,'the rest of the world stays unknown');
 assert.deepEqual(sites.map(id=>localDiscoveryLevel(loaded,'parthia',id)),other,'an unrelated court receives no buyer report');
 assert.equal(loaded.world.intelSeed,seed,'a trade report does not perturb simulation randomness');
 const found=sites.find(id=>localDiscoveryLevel(loaded,'armenia',id)===2);
 assert.equal(loaded.localDiscovery.armenia[found].source,'merchant_route');
 assert.match(loaded.log[0].en,/one local lead/);
 assert.equal(localDiscoveryLevel(upgradeSave(structuredClone(loaded)),'armenia',found),2);
 assert.equal(result.shipment.status,'traveling','the source state remains independent of the loaded campaign');
});

test('a blocked caravan provides no local lead to the buyer or an unrelated court',()=>{
 const {s}=start(),sites=syrianSites(s),unrelated=sites.map(id=>localDiscoveryLevel(s,'parthia',id));
 s.wars.push(['armenia','senate']);
 for(let i=0;i<14;i++)nextMonth(s);
 assert.equal(s.markets.shipments[0].status,'stranded');
 assert.ok(sites.every(id=>localDiscoveryLevel(s,'armenia',id)===0));
 assert.deepEqual(sites.map(id=>localDiscoveryLevel(s,'parthia',id)),unrelated);
});
