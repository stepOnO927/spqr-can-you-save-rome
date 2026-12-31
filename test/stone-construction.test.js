import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {newHanGame,loadHanSave} from '../han/engine.js?v=world-main-merge-1';
import {MATERIALS,canConstruct,startConstruction} from '../inventions.js?v=world-main-merge-1';
import {placeTradeOrder,advanceMarkets} from '../trade-markets.js?v=world-main-merge-1';
import {placeEasternTrade,advanceEasternMarkets} from '../han/markets.js?v=world-main-merge-1';
import {advanceDate} from '../han/util.js?v=world-main-merge-1';
import {COMMODITIES,marketPrice} from '../market-goods.js?v=world-main-merge-1';
import {constructionMaterialText,inventionReason} from '../map-lab/invention-ui.js?v=world-main-merge-1';

test('bridge projects require a mapped river or river crossing before any funds are spent',()=>{
 const state=newGame('senate');state.inventions.senate.knownMaterial.push('bridges');
 const before=state.factions.senate.treasury,manpower=state.factions.senate.manpower;
 assert.equal(canConstruct(state,'senate','sicilia','bridges'),'site');
 assert.deepEqual(startConstruction(state,'senate','sicilia','bridges'),{ok:false,reason:'site'});
 assert.equal(state.factions.senate.treasury,before);
 assert.equal(state.factions.senate.manpower,manpower);
 assert.notEqual(canConstruct(state,'senate','roma','bridges'),'site');
});

test('quarried stone is a measured good in both campaigns and old saves',()=>{
 assert.deepEqual(COMMODITIES.stone.unit,['20 tons','二十吨']);
 let roman=newGame('senate');const treasury=roman.factions.senate.treasury;
 for(const market of Object.values(roman.markets.regions))delete market.goods.stone;
 roman=upgradeSave(structuredClone(roman));
 assert.equal(roman.factions.senate.treasury,treasury);
 assert.ok(roman.markets.regions.italiaS.goods.stone.production>0);
 assert.equal(roman.markets.regions.roma.goods.stone.production,0);
 assert.ok(MATERIALS.find(x=>x.id==='bridges').stoneCost>0);
 let han=newHanGame('han',{seed:49});const hanCash=han.factions.han.treasury;
 for(const market of Object.values(han.tradeMarkets.regions))delete market.goods.stone;
 han=loadHanSave(structuredClone(han));
 assert.equal(han.factions.han.treasury,hanCash);
 assert.ok(han.tradeMarkets.regions.hongnong.goods.stone.production>0);
 assert.equal(han.tradeMarkets.regions.changan.goods.stone.production,0);
});

test('a bridge needs delivered local stone and consumes the exact paid batch once',()=>{
 let s=newGame('senate');s.inventions.senate.knownMaterial.push('bridges');
 const source=s.markets.regions.italiaS.goods.stone,destination=s.markets.regions.roma.goods.stone;
 Object.assign(source,{stock:10,production:0,consumption:0});Object.assign(destination,{stock:0,production:0,consumption:0});
 const cash=s.factions.senate.treasury,manpower=s.factions.senate.manpower;
 assert.equal(canConstruct(s,'senate','roma','bridges'),'stone');
 assert.equal(startConstruction(s,'senate','roma','bridges').reason,'stone');
 assert.equal(s.factions.senate.treasury,cash);assert.equal(s.factions.senate.manpower,manpower);
 const order=placeTradeOrder(s,{seller:'senate',buyer:'senate',origin:'italiaS',destination:'roma',commodity:'stone',quantity:2});
 assert.equal(order.ok,true,order.reason);assert.equal(destination.stock,0);assert.equal(source.stock,8);
 s=upgradeSave(structuredClone(s));advanceDate(s);advanceMarkets(s);
 const shipment=s.markets.shipments.find(x=>x.id===order.shipment.id),local=s.markets.regions.roma.goods.stone;
 assert.equal(shipment.status,'delivered');assert.equal(local.stock,2);
 assert.equal(startConstruction(s,'senate','roma','bridges').ok,true);
 assert.equal(local.stock,0);assert.equal(local.usedForConstruction,2);
 assert.equal(s.regions.find(r=>r.id==='roma').construction.materials.stone,2);
 assert.ok(marketPrice(s.markets.regions.roma,'stone')>marketPrice(s.markets.regions.italiaS,'stone'));
 s=upgradeSave(structuredClone(s));advanceDate(s);advanceMarkets(s);
 assert.equal(s.markets.regions.roma.goods.stone.stock,0);
 assert.equal(s.markets.regions.roma.goods.stone.usedForConstruction,2);
 assert.equal(s.markets.transactions.filter(x=>x.shipment===shipment.id).length,1);
});

test('Han quarry stone takes an actual route to the capital',()=>{
 let s=newHanGame('han',{seed:49});
 const source=s.tradeMarkets.regions.hongnong.goods.stone,destination=s.tradeMarkets.regions.changan.goods.stone;
 Object.assign(source,{stock:4,production:0,consumption:0});Object.assign(destination,{stock:0,production:0,consumption:0});
 const order=placeEasternTrade(s,{seller:'han',buyer:'han',origin:'hongnong',destination:'changan',commodity:'stone',quantity:2});
 assert.equal(order.ok,true,order.reason);assert.equal(destination.stock,0);assert.equal(source.stock,2);
 s=loadHanSave(structuredClone(s));
 for(let i=0;i<order.quote.months;i++){advanceDate(s);advanceEasternMarkets(s)}
 assert.equal(s.tradeMarkets.shipments.find(x=>x.id===order.shipment.id).status,'delivered');
 assert.equal(s.tradeMarkets.regions.changan.goods.stone.stock,2);
 assert.equal(s.tradeMarkets.transactions.filter(x=>x.shipment===order.shipment.id).length,1);
});

test('delivered timber and iron enter construction once and survive save reload',()=>{
 let bridge=newGame('senate');bridge.inventions.senate.knownMaterial.push('bridges');
 Object.assign(bridge.markets.regions.roma.goods.stone,{stock:2,production:0,consumption:0});
 Object.assign(bridge.markets.regions.roma.goods.timber,{stock:0,production:0,consumption:0});
 Object.assign(bridge.markets.regions.italiaS.goods.timber,{stock:4,production:0,consumption:0});
 assert.equal(canConstruct(bridge,'senate','roma','bridges'),'timber');
 const wood=placeTradeOrder(bridge,{seller:'senate',buyer:'senate',origin:'italiaS',destination:'roma',commodity:'timber',quantity:2});
 assert.equal(wood.ok,true,wood.reason);bridge=upgradeSave(structuredClone(bridge));advanceDate(bridge);advanceMarkets(bridge);
 assert.equal(bridge.markets.shipments.find(x=>x.id===wood.shipment.id).status,'delivered');
 assert.equal(startConstruction(bridge,'senate','roma','bridges').ok,true);
 assert.deepEqual(bridge.regions.find(r=>r.id==='roma').construction.materials,{stone:2,timber:2});
 assert.equal(bridge.markets.regions.roma.goods.timber.stock,0);
 bridge=upgradeSave(structuredClone(bridge));assert.equal(bridge.markets.regions.roma.goods.timber.usedForConstruction,2);

 let forge=newGame('senate');forge.inventions.senate.knownMaterial.push('metalworking');
 Object.assign(forge.markets.regions.roma.goods.iron,{stock:0,production:0,consumption:0});
 Object.assign(forge.markets.regions.italiaS.goods.iron,{stock:4,production:0,consumption:0});
 assert.equal(canConstruct(forge,'senate','roma','metalworking'),'iron');
 const metal=placeTradeOrder(forge,{seller:'senate',buyer:'senate',origin:'italiaS',destination:'roma',commodity:'iron',quantity:1});
 assert.equal(metal.ok,true,metal.reason);forge=upgradeSave(structuredClone(forge));advanceDate(forge);advanceMarkets(forge);
 assert.equal(startConstruction(forge,'senate','roma','metalworking').ok,true);
 assert.deepEqual(forge.regions.find(r=>r.id==='roma').construction.materials,{iron:1});
 forge=upgradeSave(structuredClone(forge));assert.equal(forge.markets.regions.roma.goods.iron.usedForConstruction,1);
 assert.equal(forge.markets.regions.roma.goods.iron.stock,0);

 const bridgeWork=MATERIALS.find(x=>x.id==='bridges'),forgeWork=MATERIALS.find(x=>x.id==='metalworking');
 assert.equal(constructionMaterialText(bridgeWork,'en'),'2 batches of building stone, 2 batches of timber');
 assert.equal(constructionMaterialText(bridgeWork,'zh'),'2批石材、2批木材');
 assert.equal(constructionMaterialText(bridgeWork,'zh',{compact:true}),' + 2批石材 + 2批木材');
 assert.equal(constructionMaterialText({},'en'),'');
 assert.match(constructionMaterialText(forgeWork,'en'),/1 batch of iron/);
 assert.equal(inventionReason('timber','zh'),'当地木材不足');
 assert.equal(inventionReason('iron','en'),'Insufficient local iron');
});
