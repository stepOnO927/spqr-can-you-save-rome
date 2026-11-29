import test from 'node:test';
import assert from 'node:assert/strict';
import {newHanGame,loadHanSave,serialize,tick} from '../han/engine.js?v=world-main-merge-1';
import {declareWar,propose,setRelation} from '../han/frontier.js?v=world-main-merge-1';
import {activeEasternMerchantPrivilege,advanceEasternMarkets,advanceHanMilitarySupply,cancelEasternSale,grantEasternMerchantPrivilege,placeEasternTrade,postEasternSale,quoteEasternTrade,easternAvailableMerchants,easternMarketOffers,proposeEasternSupplyContract,cancelEasternSupplyContract,requisitionEasternHorses,setEasternExportRestriction,setEasternTariffPolicy} from '../han/markets.js?v=world-main-merge-1';
import {recruit,recruitQuote,provisionArmy} from '../han/military.js?v=world-main-merge-1';
import {advanceSilk,protectRoute,ROUTE_PROTECTION_COST} from '../han/silk-road.js?v=world-main-merge-1';
import {roll} from '../han/util.js?v=world-main-merge-1';
import {createMarketMerchant} from '../han/field-identities.js';

const next=s=>{if(++s.month>12){s.month=1;s.year++}advanceEasternMarkets(s)};

test('player carrier choice changes the paid route and cannot dispatch an unavailable merchant',()=>{
 let s=newHanGame('han',{seed:216});s.tradeMarkets.embeddedRoman=true;s.factions.han.treasury=1000;
 const request={seller:'han',buyer:'han',origin:'dunhuang',destination:'changan',commodity:'silk',quantity:20};
 s.tradeMarkets.regions.dunhuang.goods.silk.stock=50;
 const general=createMarketMerchant(s,'han','dunhuang'),specialist=createMarketMerchant(s,'han','dunhuang');
 s.persons[general].specialization='horses';s.persons[specialist].specialization='silk';s.tradeMarkets.merchants.han=[general,specialist];
 assert.deepEqual(easternAvailableMerchants(s,'han','dunhuang','changan','silk'),[specialist,general]);
 assert.deepEqual(easternAvailableMerchants(s,'parthia','dunhuang','changan','silk'),[],'foreign carriers are not presented as player choices');
 const automatic=quoteEasternTrade(s,request),chosen=quoteEasternTrade(s,{...request,carrierId:general});
 assert.equal(automatic.merchantId,specialist);assert.equal(chosen.merchantId,general);
 assert.ok(chosen.transport>automatic.transport,'carrier specialization changes a real transport charge');
 const before={cash:s.factions.han.treasury,stock:s.tradeMarkets.regions.dunhuang.goods.silk.stock};
 assert.equal(placeEasternTrade(s,{...request,carrierId:'merchant:missing'}).reason,'merchant');
 assert.equal(s.factions.han.treasury,before.cash);assert.equal(s.tradeMarkets.regions.dunhuang.goods.silk.stock,before.stock);
 const sent=placeEasternTrade(s,{...request,carrierId:general});assert.equal(sent.ok,true,sent.reason);
 assert.equal(sent.shipment.merchantId,general);assert.equal(sent.shipment.transport,chosen.transport);
 assert.equal(s.factions.han.treasury,before.cash-chosen.total);assert.equal(s.tradeMarkets.regions.dunhuang.goods.silk.stock,before.stock-20);
 assert.equal(quoteEasternTrade(s,{...request,carrierId:general}).reason,'merchant','busy carriers cannot be selected twice');
 assert.equal(quoteEasternTrade(s,request).merchantId,specialist,'another free carrier remains available');
 s=loadHanSave(serialize(s));assert.equal(s.tradeMarkets.shipments.find(x=>x.id===sent.shipment.id).merchantId,general);
 assert.equal(quoteEasternTrade(s,{...request,carrierId:general}).reason,'merchant');
});

test('named merchant specialization chooses the carrier and survives a saved caravan',()=>{
 let s=newHanGame('han',{seed:215});s.tradeMarkets.embeddedRoman=true;s.factions.han.treasury=1000;
 const request={seller:'han',buyer:'han',origin:'dunhuang',destination:'changan',commodity:'silk',quantity:20};
 s.tradeMarkets.regions.dunhuang.goods.silk.stock=50;
 const ordinary=quoteEasternTrade(s,request);assert.equal(ordinary.ok,true,ordinary.reason);
 const general=createMarketMerchant(s,'han','dunhuang'),specialist=createMarketMerchant(s,'han','dunhuang');
 s.persons[general].specialization='horses';s.persons[specialist].specialization='silk';
 s.tradeMarkets.merchants.han=[general,specialist];
 const preferred=quoteEasternTrade(s,request);
 assert.equal(preferred.merchantId,specialist);
 assert.equal(preferred.merchantSpecialist,true);
 assert.ok(preferred.transport<ordinary.transport,'cargo expertise reduces a sufficiently long caravan cost');
 s=loadHanSave(serialize(s));
 assert.equal(s.persons[specialist].specialization,'silk');
 assert.equal(quoteEasternTrade(s,request).merchantId,specialist);
 const sent=placeEasternTrade(s,request);assert.equal(sent.ok,true,sent.reason);
 assert.equal(sent.shipment.merchantId,specialist);assert.equal(sent.shipment.merchantSpecialist,true);
 assert.equal(loadHanSave(serialize(s)).tradeMarkets.shipments.find(x=>x.id===sent.shipment.id).merchantSpecialist,true);
});

test('grain becomes finite carried field rations, delivered before they can prevent losses',()=>{
 let s=newHanGame('han',{seed:214});s.tradeMarkets.embeddedRoman=true;
 const from=s.tradeMarkets.regions.hongnong.goods,to=s.tradeMarkets.regions.changan.goods;
 Object.assign(from.grain,{stock:2,production:0,consumption:0});Object.assign(from.provisions,{stock:0,production:1,consumption:0});
 Object.assign(to.provisions,{stock:0,production:0,consumption:0});
 next(s);assert.equal(from.grain.stock,1);assert.equal(from.grain.usedForManufacture,1);
 assert.equal(from.provisions.stock,1);assert.equal(from.provisions.produced,1);
 const army=s.armies.find(a=>a.owner==='han'&&a.region==='changan');
 assert.equal(provisionArmy(s,'han',army.id).reason,'provisions');
 const order=placeEasternTrade(s,{seller:'han',buyer:'han',origin:'hongnong',destination:'changan',commodity:'provisions',quantity:1});
 assert.equal(order.ok,true,order.reason);assert.equal(from.provisions.stock,0);
 assert.equal(provisionArmy(s,'han',army.id).reason,'provisions','in-flight rations are unusable');
 s=loadHanSave(serialize(s));for(let i=0;i<order.quote.months;i++)next(s);
 assert.equal(s.tradeMarkets.shipments.find(x=>x.id===order.shipment.id).status,'delivered');
 const before=s.factions.han.grain,loaded=provisionArmy(s,'han',army.id);
 assert.equal(loaded.ok,true);assert.equal(loaded.fieldRations,6000);
 assert.equal(s.factions.han.grain,before,'loading moves market stock, not the separate grain budget');
 assert.equal(s.tradeMarkets.regions.changan.goods.provisions.stock,0);
 assert.equal(s.tradeMarkets.regions.changan.goods.provisions.usedForMilitary,1);
 s=loadHanSave(serialize(s));const dry=loadHanSave(serialize(s));
 const ready=s.armies.find(a=>a.id===army.id),unready=dry.armies.find(a=>a.id===army.id);
 unready.fieldRations=0;
 ready.region='dunhuang';unready.region='dunhuang';ready.men=6000;unready.men=6000;
 s.regions.find(r=>r.id==='dunhuang').supply=0;dry.regions.find(r=>r.id==='dunhuang').supply=0;
 tick(s);tick(dry);assert.ok(ready.men>unready.men,'carried rations prevent actual attrition');
 assert.ok(ready.provisionsUsed>0);assert.ok(ready.fieldRations<6000);
});

test('forged Han weapons consume local iron and cannot equip recruits before delivery',()=>{
 let s=newHanGame('han',{seed:215});s.tradeMarkets.embeddedRoman=true;
 const source=s.tradeMarkets.regions.henan.goods,destination=s.tradeMarkets.regions.changan.goods;
 Object.assign(source.iron,{stock:1,production:0,consumption:0});Object.assign(source.weapons,{stock:0,production:1,consumption:0});
 Object.assign(destination.weapons,{stock:0,production:0,consumption:0});
 Object.assign(destination.iron,{stock:1,production:0,consumption:0});
 next(s);assert.equal(source.iron.stock,0);assert.equal(source.iron.usedForManufacture,1);
 assert.equal(source.weapons.stock,1);assert.equal(source.weapons.produced,1);
 assert.ok(recruitQuote(s,'han','changan','field',500).problems.includes('weapons'));
 const order=placeEasternTrade(s,{seller:'han',buyer:'han',origin:'henan',destination:'changan',commodity:'weapons',quantity:1});
 assert.equal(order.ok,true,order.reason);assert.ok(recruitQuote(s,'han','changan','field',500).problems.includes('weapons'));
 s=loadHanSave(serialize(s));for(let i=0;i<order.quote.months;i++)next(s);
 assert.equal(s.tradeMarkets.shipments.find(x=>x.id===order.shipment.id).status,'delivered');
 const recruited=recruit(s,'han','changan','field',{men:500});assert.equal(recruited.ok,true);
 assert.equal(s.tradeMarkets.regions.changan.goods.weapons.stock,0);
 assert.equal(s.tradeMarkets.regions.changan.goods.weapons.usedForRecruitment,1);
 assert.equal(s.armies.find(a=>a.id===recruited.id).equipmentMaterials.weapons,1);
});

test('Han crossbow recruits consume delivered local iron once, including after a save reload',()=>{
 let s=newHanGame('han',{seed:212});s.tradeMarkets.embeddedRoman=true;
 const depot=s.tradeMarkets.regions.changan.goods.iron,source=s.tradeMarkets.regions.hongnong.goods.iron;
 Object.assign(depot,{stock:0,production:0,consumption:0});Object.assign(source,{stock:5,production:0,consumption:0});
 const before={treasury:s.factions.han.treasury,manpower:s.factions.han.manpower};
 assert.ok(recruitQuote(s,'han','changan','field',500).problems.includes('iron'));
 assert.equal(recruit(s,'han','changan','field',{men:500}).ok,false);
 assert.equal(s.factions.han.treasury,before.treasury);assert.equal(s.factions.han.manpower,before.manpower);
 const order=placeEasternTrade(s,{seller:'han',buyer:'han',origin:'hongnong',destination:'changan',commodity:'iron',quantity:1});
 assert.equal(order.ok,true,order.reason);assert.equal(source.stock,4);
 assert.ok(recruitQuote(s,'han','changan','field',500).problems.includes('iron'),'iron in transit cannot equip a recruit');
 s=loadHanSave(serialize(s));for(let i=0;i<order.quote.months;i++)next(s);
 assert.equal(s.tradeMarkets.shipments.find(x=>x.id===order.shipment.id).status,'delivered');
 assert.equal(recruitQuote(s,'han','changan','field',500).ok,true);
 const result=recruit(s,'han','changan','field',{men:500});assert.equal(result.ok,true);
 assert.deepEqual(s.armies.find(a=>a.id===result.id).equipmentMaterials,{iron:1,weapons:1});
 assert.equal(s.tradeMarkets.regions.changan.goods.iron.stock,0);
 assert.equal(s.tradeMarkets.regions.changan.goods.iron.usedForRecruitment,1);
 assert.equal(s.tradeMarkets.regions.changan.goods.weapons.stock,0);
 assert.equal(s.tradeMarkets.regions.changan.goods.weapons.usedForRecruitment,1);
 s=loadHanSave(serialize(s));assert.equal(s.tradeMarkets.regions.changan.goods.iron.stock,0);
 assert.equal(s.tradeMarkets.regions.changan.goods.iron.usedForRecruitment,1);
 assert.equal(s.tradeMarkets.regions.changan.goods.weapons.usedForRecruitment,1);
 assert.ok(recruitQuote(s,'han','changan','field',500).problems.includes('iron'));
});

test('threatened NPC Han routes finite paid iron to its reserve depot',()=>{
 let s=newHanGame(null,{seed:213});s.tradeMarkets.embeddedRoman=true;
 s.wars.push(['han','huhanye']);s.aiHanDefense={reserveDepot:'changan'};
 Object.assign(s.tradeMarkets.regions.changan.goods.iron,{stock:0,production:0,consumption:0});
 Object.assign(s.tradeMarkets.regions.hongnong.goods.iron,{stock:5,production:0,consumption:0});
 const cash=s.factions.han.treasury,shipment=advanceHanMilitarySupply(s);
 assert.equal(shipment?.purpose,'military_recruitment');assert.equal(shipment.commodity,'iron');
 assert.equal(shipment.origin,'hongnong');assert.equal(shipment.destination,'changan');
 assert.ok(s.factions.han.treasury<cash);assert.equal(s.tradeMarkets.regions.hongnong.goods.iron.stock,4);
 assert.equal(advanceHanMilitarySupply(s),null,'no duplicate while cargo is in transit');
 s=loadHanSave(serialize(s));for(let i=0;i<shipment.legs.reduce((n,leg)=>n+leg.months,0);i++)next(s);
 assert.equal(s.tradeMarkets.shipments.find(x=>x.id===shipment.id).status,'delivered');
 assert.equal(s.tradeMarkets.regions.changan.goods.iron.stock,1);
 assert.equal(recruitQuote(s,'han','changan','field',5000).ok,true);
});

test('Han merchant privileges reduce a real caravan cost and survive save/load',()=>{
 let s=newHanGame('han',{seed:57});s.tradeMarkets.embeddedRoman=true;setRelation(s,'han','kangju',70);propose(s,'han','kangju','market');
 const request={seller:'kangju',buyer:'han',origin:'kangju',destination:'dunhuang',commodity:'horses',quantity:1};
 const first=placeEasternTrade(s,request);assert.equal(first.ok,true);
 const id=first.shipment.merchantId,cash=s.factions.han.treasury,wealth=s.persons[id].wealth;
 const privilege=grantEasternMerchantPrivilege(s,id,24);assert.equal(privilege.ok,true);
 assert.equal(privilege.privilege.status,'pending');
 assert.equal(s.factions.han.treasury,cash-5);assert.equal(s.persons[id].wealth,wealth+5);
 assert.equal(s.tradeMarkets.merchantPrivilegeFees,5);
 assert.equal(first.shipment.transport,first.quote.transport,'the existing caravan retains its paid terms');
 assert.equal(grantEasternMerchantPrivilege(s,id,12).reason,'invalid');
 s=loadHanSave(serialize(s));assert.equal(activeEasternMerchantPrivilege(s,id,'han'),true);
 for(let i=0;i<first.quote.months*2;i++)next(s);
 assert.equal(s.persons[id].location,'kangju');assert.equal(s.persons[id].marketReturn,undefined);
 const larger={...request,quantity:5},quoted=quoteEasternTrade(s,larger);
 assert.equal(quoted.ok,true);assert.equal(quoted.merchantId,id);assert.equal(quoted.merchantPrivilege,true);
 assert.equal(quoted.transport,Math.max(1,Math.ceil(Math.ceil(quoted.months*5/5)*.8)));
 assert.ok(quoted.transport<Math.ceil(quoted.months*5/5));
 const second=placeEasternTrade(s,larger);assert.equal(second.ok,true);assert.equal(second.shipment.merchantId,id);assert.equal(second.shipment.transport,quoted.transport);
 assert.equal(s.tradeMarkets.merchantPrivileges[id].status,'active');
 assert.equal(s.tradeMarkets.merchantPrivileges[id].startsAt,s.year*12+s.month);
 s.year+=2;assert.equal(activeEasternMerchantPrivilege(s,id,'han'),false);
});

test('a merchant learns a delivered route, keeps experience on reload, and reduces the next caravan risk',()=>{
 let s=newHanGame('han',{seed:57});s.tradeMarkets.embeddedRoman=true;setRelation(s,'han','kangju',70);propose(s,'han','kangju','market');
 const request={seller:'kangju',buyer:'han',origin:'kangju',destination:'dunhuang',commodity:'horses',quantity:5};
 const first=placeEasternTrade(s,request);assert.equal(first.ok,true,first.reason);
 const id=first.shipment.merchantId;assert.equal(first.shipment.merchantExperience,0);
 for(let i=0;i<first.quote.months*2;i++)next(s);
 assert.equal(s.tradeMarkets.shipments.find(x=>x.id===first.shipment.id).status,'delivered');
 assert.equal(s.persons[id].marketRoutes['kangju:dunhuang'],1);
 assert.equal(s.persons[id].marketReputation,1);
 s=loadHanSave(serialize(s));
 const quote=quoteEasternTrade(s,request);assert.equal(quote.merchantId,id);assert.equal(quote.merchantExperience,1);
 assert.equal(quote.transport,Math.max(1,Math.ceil(Math.ceil(quote.months*request.quantity/5)*.95)));
 const second=placeEasternTrade(s,request);assert.equal(second.ok,true,second.reason);
 assert.equal(second.shipment.merchantExperience,1);assert.equal(second.shipment.transport,quote.transport);
 const nextRegion=s.regions.find(r=>r.id===second.shipment.legs[0].to);
 nextRegion.unrest=1;nextRegion.fort=0;for(const army of s.armies.filter(a=>a.region===nextRegion.id))army.men=0;
 second.shipment.remaining=1;
 const targetMonth={...s,month:s.month===12?1:s.month+1,year:s.month===12?s.year+1:s.year};
 let selected=null;for(let seed=1;seed<10000;seed++){s.seed=seed;targetMonth.seed=seed;const chance=roll(targetMonth,`market-bandit:${second.shipment.id}:${nextRegion.id}`);if(chance>=.07&&chance<.08){selected=seed;break}}
 assert.ok(selected);
 const inexperienced=loadHanSave(serialize(s)),experienced=loadHanSave(serialize(s));
 inexperienced.tradeMarkets.shipments.find(x=>x.id===second.shipment.id).merchantExperience=0;
 next(inexperienced);next(experienced);
 assert.equal(inexperienced.tradeMarkets.shipments.find(x=>x.id===second.shipment.id).status,'lost');
 assert.equal(experienced.tradeMarkets.shipments.find(x=>x.id===second.shipment.id).status,'traveling');
 assert.equal(inexperienced.persons[id].marketReputation,-1);
 assert.equal(experienced.persons[id].marketReputation,1);
 const legacy=JSON.parse(serialize(experienced));delete legacy.persons[id].marketRoutes;delete legacy.persons[id].marketReputation;
 assert.equal(loadHanSave(JSON.stringify(legacy)).persons[id].marketRoutes,undefined);
});

test('a raided merchant autonomously pays for a later escort without charging the court',()=>{
 let s=newHanGame('han',{seed:1});s.tradeMarkets.embeddedRoman=true;setRelation(s,'han','kangju',70);propose(s,'han','kangju','market');
 const request={seller:'kangju',buyer:'han',origin:'kangju',destination:'dunhuang',commodity:'horses',quantity:1};
 const first=placeEasternTrade(s,request);assert.equal(first.ok,true,first.reason);
 const id=first.shipment.merchantId;assert.equal(s.persons[id].riskTolerance,50);
 assert.equal(grantEasternMerchantPrivilege(s,id,12).ok,true);
 const hazard=s.regions.find(r=>r.id===first.shipment.legs[0].to);
 hazard.unrest=1;hazard.fort=0;for(const army of s.armies.filter(a=>a.region===hazard.id))army.men=0;
 first.shipment.remaining=1;
 const upcoming=state=>({...state,month:state.month===12?1:state.month+1,year:state.month===12?state.year+1:state.year});
 let selected=null;for(let seed=1;seed<10000;seed++){const chance=roll({...upcoming(s),seed},`market-bandit:${first.shipment.id}:${hazard.id}`);if(chance<.08){selected=seed;break}}
 assert.ok(selected);s.seed=selected;next(s);
 assert.equal(first.shipment.status,'lost');assert.equal(s.persons[id].marketLossRoutes['kangju:dunhuang'],1);
 for(let i=0;i<first.quote.months;i++)next(s);
 assert.equal(s.persons[id].location,'kangju');
 const courtCash=s.factions.han.treasury,wealth=s.persons[id].wealth,second=placeEasternTrade(s,request);
 assert.equal(second.ok,true,second.reason);assert.equal(second.shipment.merchantId,id);
 assert.equal(second.shipment.merchantEscortCost,2);assert.equal(s.persons[id].wealth,wealth-2);
 assert.equal(s.tradeMarkets.merchantEscortSpent,2);assert.equal(s.factions.han.treasury,courtCash-second.quote.total);
 s=loadHanSave(serialize(s));assert.equal(s.tradeMarkets.shipments.find(x=>x.id===second.shipment.id).merchantEscortCost,2);
 const nextHazard=s.regions.find(r=>r.id===second.shipment.legs[0].to);nextHazard.unrest=1;nextHazard.fort=0;for(const army of s.armies.filter(a=>a.region===nextHazard.id))army.men=0;
 s.tradeMarkets.shipments.find(x=>x.id===second.shipment.id).remaining=1;
 selected=null;for(let seed=1;seed<10000;seed++){const chance=roll({...upcoming(s),seed},`market-bandit:${second.shipment.id}:${nextHazard.id}`);if(chance>=.06&&chance<.08){selected=seed;break}}
 assert.ok(selected);s.seed=selected;
 const unescorted=loadHanSave(serialize(s)),escorted=loadHanSave(serialize(s));
 unescorted.tradeMarkets.shipments.find(x=>x.id===second.shipment.id).merchantEscortCost=0;
 next(unescorted);next(escorted);
 assert.equal(unescorted.tradeMarkets.shipments.find(x=>x.id===second.shipment.id).status,'lost');
 assert.equal(escorted.tradeMarkets.shipments.find(x=>x.id===second.shipment.id).status,'traveling');
});

test('Eastern markets use measured stock and a real Kangju–Han horse route',()=>{
 const s=newHanGame('han',{seed:49});
 for(const faction of ['han','kangju','yuezhi','parthia'])assert.ok(s.regions.some(r=>r.owner===faction&&s.tradeMarkets.regions[r.id]));
 assert.equal(propose(s,'han','kangju','market').proposal.status,'accepted');
 const request={seller:'kangju',buyer:'han',origin:'kangju',destination:'dunhuang',commodity:'horses',quantity:1};
 const quote=quoteEasternTrade(s,request),source=s.tradeMarkets.regions.kangju.goods.horses.stock,cash=s.factions.han.treasury;
 assert.equal(quote.ok,true);assert.ok(quote.months>=5);assert.ok(quote.path.length>=4);
 const result=placeEasternTrade(s,request);assert.equal(result.ok,true);
 assert.equal(s.tradeMarkets.regions.kangju.goods.horses.stock,source-1);
 assert.equal(s.factions.han.treasury,cash-quote.total);
 assert.ok(s.persons[result.shipment.merchantId]);
 const loaded=loadHanSave(serialize(s));assert.equal(loaded.tradeMarkets.shipments[0].merchantId,result.shipment.merchantId);
 for(let i=0;i<quote.months;i++)next(loaded);
 assert.equal(loaded.tradeMarkets.shipments[0].status,'delivered');
 assert.equal(loaded.tradeMarkets.transactions.filter(x=>x.shipment===result.shipment.id).length,1);
 const effect=loaded.tradeMarkets.transactions.find(x=>x.shipment===result.shipment.id).marketEffect;
 assert.equal(effect.stockAfter-effect.stockBefore,request.quantity);
 assert.ok(effect.priceAfter>0&&effect.priceAfter<=effect.priceBefore);
 assert.equal(loaded.tradeMarkets.transportSpent+loaded.tradeMarkets.merchantFees+loaded.tradeMarkets.marketHouseRent,loaded.tradeMarkets.transactions.reduce((sum,x)=>sum+x.transport,0));
});

test('arrived horse batches become cavalry remounts exactly once across saves',()=>{
 let s=newHanGame('han',{seed:49});s.tradeMarkets.embeddedRoman=true;s.factions.han.horses=0;
 const depot=s.tradeMarkets.regions.dunhuang.goods.horses;depot.stock=0;depot.production=0;depot.consumption=0;
 assert.equal(propose(s,'han','kangju','market').proposal.status,'accepted');
 const request={seller:'kangju',buyer:'han',origin:'kangju',destination:'dunhuang',commodity:'horses',quantity:2};
 const first=placeEasternTrade(s,request);assert.equal(first.ok,true,first.reason);
 assert.equal(requisitionEasternHorses(s,'dunhuang',1).reason,'unavailable','in-flight horses cannot be used');
 assert.equal(requisitionEasternHorses(s,'kangju',1).reason,'invalid','foreign stock cannot be assigned');
 assert.ok(recruitQuote(s,'han','wuwei','cavalry',500).problems.includes('horses'));
 s=loadHanSave(serialize(s));for(let i=0;i<first.quote.months;i++)next(s);
 assert.equal(s.tradeMarkets.regions.dunhuang.goods.horses.stock,2);
 const transfer=requisitionEasternHorses(s,'dunhuang',2);assert.equal(transfer.ok,true);
 assert.equal(transfer.transfer.head,200);
 assert.equal(s.tradeMarkets.regions.dunhuang.goods.horses.stock,0);
 assert.equal(s.factions.han.horses,200);
 assert.equal(requisitionEasternHorses(s,'dunhuang',1).reason,'unavailable');
 assert.equal(recruitQuote(s,'han','wuwei','cavalry',500).ok,true);
 assert.equal(recruit(s,'han','wuwei','cavalry',{men:500}).ok,true);
 s=loadHanSave(serialize(s));
 assert.equal(s.factions.han.horses,39);
 assert.equal(s.tradeMarkets.regions.dunhuang.goods.horses.stock,0);
 assert.equal(s.tradeMarkets.requisitionedHorses,2);
 assert.equal(s.tradeMarkets.militaryHorseTransfers.length,1);
 const old=JSON.parse(serialize(s));delete old.tradeMarkets.militaryHorseTransfers;delete old.tradeMarkets.requisitionedHorses;
 const migrated=loadHanSave(old);assert.deepEqual(migrated.tradeMarkets.militaryHorseTransfers,[]);assert.equal(migrated.tradeMarkets.requisitionedHorses,0);
});

test('eastern bids have a bounded premium and cannot alter a supply agreement',()=>{
 const s=newHanGame('han',{seed:49});setRelation(s,'han','kangju',70);propose(s,'han','kangju','market');
 const request={seller:'kangju',buyer:'han',origin:'kangju',destination:'dunhuang',commodity:'horses',quantity:1};
 const base=quoteEasternTrade(s,request),bid=quoteEasternTrade(s,{...request,bidPremium:2});
 assert.equal(base.ok,true);assert.equal(bid.ok,true);assert.equal(bid.price,base.price+2);
 assert.equal(quoteEasternTrade(s,{...request,bidPremium:-1}).reason,'invalid');
 assert.equal(quoteEasternTrade(s,{...request,bidPremium:4}).reason,'invalid');
 const contract=proposeEasternSupplyContract(s,{...request,interval:3,duration:12});assert.equal(contract.ok,true);
 assert.equal(quoteEasternTrade(s,{...request,contractId:contract.contract.id,bidPremium:1}).reason,'contract');
});

test('a player bid premium reaches the seller only after a paid caravan arrives',()=>{
 let s=newHanGame('han',{seed:50});s.tradeMarkets.embeddedRoman=true;setRelation(s,'han','kangju',70);propose(s,'han','kangju','market');
 const request={seller:'kangju',buyer:'han',origin:'kangju',destination:'dunhuang',commodity:'horses',quantity:2};
 const base=quoteEasternTrade(s,request),bid=quoteEasternTrade(s,{...request,bidPremium:2});
 assert.equal(bid.ok,true,bid.reason);assert.equal(bid.price,base.price+4);
 const buyerCash=s.factions.han.treasury,sellerCash=s.factions.kangju.treasury,stock=s.tradeMarkets.regions.kangju.goods.horses.stock;
 const placed=placeEasternTrade(s,{...request,bidPremium:2});assert.equal(placed.ok,true,placed.reason);
 assert.equal(s.factions.han.treasury,buyerCash-bid.total);
 assert.equal(s.factions.kangju.treasury,sellerCash,'seller is paid on delivery');
 assert.equal(s.tradeMarkets.regions.kangju.goods.horses.stock,stock-2);
 for(const leg of placed.shipment.legs){const region=s.regions.find(r=>r.id===leg.to);region.fort=5;region.unrest=0}
 s=loadHanSave(serialize(s));for(let i=0;i<bid.months;i++)next(s);
 assert.equal(s.tradeMarkets.shipments.find(x=>x.id===placed.shipment.id).status,'delivered');
 assert.equal(s.factions.kangju.treasury,sellerCash+bid.price);
 assert.equal(s.tradeMarkets.transactions.find(x=>x.shipment===placed.shipment.id).price,bid.price);
});

test('Han recurring horse agreement uses real caravans, locked goods price and saved obligations',()=>{
 let s=newHanGame('han',{seed:49});s.tradeMarkets.embeddedRoman=true;setRelation(s,'han','kangju',70);
 assert.equal(propose(s,'han','kangju','market').proposal.status,'accepted');
 const request={seller:'kangju',buyer:'han',origin:'kangju',destination:'dunhuang',commodity:'horses',quantity:1};
 const cash=s.factions.han.treasury,created=proposeEasternSupplyContract(s,{...request,interval:12,duration:24});
 assert.equal(created.ok,true,created.reason);assert.equal(s.factions.han.treasury,cash-created.quote.total-2);
 assert.equal(s.tradeMarkets.shipments[0].contractId,created.contract.id);
 assert.equal(placeEasternTrade(s,{...request,contractId:created.contract.id}).reason,'contract');
 s=loadHanSave(serialize(s));assert.equal(s.tradeMarkets.supplyContracts[0].unitPrice,created.quote.unitPrice);
 for(let i=0;i<12;i++)next(s);
 assert.equal(s.tradeMarkets.supplyContracts[0].dispatched,2);
 assert.equal(s.tradeMarkets.shipments[1].price,created.quote.price);
 assert.ok(s.tradeMarkets.shipments[0].status==='delivered');
 const before=s.relations['han:kangju'];assert.equal(cancelEasternSupplyContract(s,created.contract.id).ok,true);
 assert.equal(s.relations['han:kangju'],before-8);
 assert.equal(s.tradeMarkets.shipments.length,2);
 assert.equal(loadHanSave(serialize(s)).tradeMarkets.supplyContracts[0].status,'withdrawn');
});

test('Han supply obligations stop after repeated shortage or a war while existing cargo remains accounted for',()=>{
 const s=newHanGame('han',{seed:50});s.tradeMarkets.embeddedRoman=true;setRelation(s,'han','kangju',70);propose(s,'han','kangju','market');
 const request={seller:'kangju',buyer:'han',origin:'kangju',destination:'dunhuang',commodity:'horses',quantity:1};
 const first=proposeEasternSupplyContract(s,{...request,interval:3,duration:12});assert.equal(first.ok,true,first.reason);
 const stock=s.tradeMarkets.regions.kangju.goods.horses;stock.production=0;stock.consumption=0;stock.stock=0;
 for(let i=0;i<6;i++)next(s);
 assert.equal(first.contract.status,'breached');assert.equal(first.contract.missed,2);
 assert.equal(s.tradeMarkets.shipments.length,1);
 const wartime=newHanGame('han',{seed:51});setRelation(wartime,'han','kangju',70);propose(wartime,'han','kangju','market');
 const second=proposeEasternSupplyContract(wartime,{...request});assert.equal(second.ok,true,second.reason);
 declareWar(wartime,'han','kangju');next(wartime);
 assert.equal(second.contract.status,'terminated');assert.equal(second.shipment.status,'blocked');
});

test('a transit state can set customs duties without repricing a caravan already underway',()=>{
 let s=newHanGame('yuezhi',{seed:21});s.tradeMarkets.embeddedRoman=true;
 for(const r of s.regions){r.fort=2;r.unrest=0}
 s.treaties.push({type:'market',parties:['han','parthia']});s.factions.parthia.treasury=2000;
 s.tradeMarkets.regions.changan.goods.silk.stock=60;
 const request={seller:'han',buyer:'parthia',origin:'changan',destination:'parthia',commodity:'silk',quantity:10};
 const standard=quoteEasternTrade(s,request);assert.equal(standard.ok,true,standard.reason);
 assert.ok(standard.tariffs.some(t=>t.owner==='yuezhi'),'the caravan must actually cross Yuezhi territory');
 assert.equal(setEasternTariffPolicy(s,'han','high').ok,false,'a player cannot change a foreign policy');
 assert.equal(setEasternTariffPolicy(s,'yuezhi','extreme').ok,false);
 assert.equal(setEasternTariffPolicy(s,'yuezhi','high').ok,true);
 const high=quoteEasternTrade(s,request);assert.equal(high.ok,true);assert.ok(high.total>standard.total);
 const duty=high.tariffs.find(t=>t.owner==='yuezhi').amount,cash=s.factions.yuezhi.treasury;
 const placed=placeEasternTrade(s,request);assert.equal(placed.ok,true,placed.reason);
 assert.equal(placed.shipment.tariffs.find(t=>t.owner==='yuezhi').amount,duty);
 assert.equal(setEasternTariffPolicy(s,'yuezhi','low').ok,true);
 const low=quoteEasternTrade(s,request);assert.ok(low.total<high.total);
 s=loadHanSave(serialize(s));assert.equal(s.tradeMarkets.tariffs.yuezhi,.02);
 const shipment=s.tradeMarkets.shipments.find(x=>x.id===placed.shipment.id);
 assert.equal(shipment.tariffs.find(t=>t.owner==='yuezhi').amount,duty);
 for(let i=0;i<high.months;i++)next(s);
 assert.equal(shipment.status,'delivered');
 assert.equal(s.factions.yuezhi.treasury,cash+duty,'the actual transit government receives the locked duty exactly once');
 assert.equal(s.tradeMarkets.transactions.filter(t=>t.shipment===shipment.id).length,1);
 s.tradeMarkets.tariffs.yuezhi=.2;
 s=loadHanSave(serialize(s));assert.equal(s.tradeMarkets.tariffs.yuezhi,.2,'an older custom rate remains compatible');
 s.tradeMarkets.tariffs.yuezhi=NaN;
 s=loadHanSave(serialize(s));assert.equal(s.tradeMarkets.tariffs.yuezhi,.05,'an invalid saved rate cannot poison future quotes');
});

test('an export restriction blocks new foreign silk contracts but honors an existing caravan',()=>{
 let s=newHanGame('han',{seed:49});s.tradeMarkets.embeddedRoman=true;
 s.treaties.push({type:'market',parties:['han','kangju']});s.factions.kangju.treasury=1000;
 for(const r of s.regions){r.fort=2;r.unrest=0}
 const request={seller:'han',buyer:'kangju',origin:'changan',destination:'kangju',commodity:'silk',quantity:1};
 const before=quoteEasternTrade(s,request);assert.equal(before.ok,true,before.reason);
 const placed=placeEasternTrade(s,request);assert.equal(placed.ok,true,placed.reason);
 assert.equal(setEasternExportRestriction(s,'kangju','silk',true).ok,false,'a player cannot edit a foreign policy');
 assert.equal(setEasternExportRestriction(s,'han','unknown',true).ok,false);
 assert.equal(setEasternExportRestriction(s,'han','silk',true).ok,true);
 assert.equal(quoteEasternTrade(s,request).reason,'export_restricted');
 assert.equal(quoteEasternTrade(s,{...request,buyer:'external',destination:'mediterranean_gate'}).reason,'export_restricted');
 assert.equal(easternMarketOffers(s).some(offer=>offer.seller==='han'&&offer.commodity==='silk'),false);
 assert.equal(quoteEasternTrade(s,{...request,buyer:'han',destination:'dunhuang'}).ok,true,'domestic transport remains possible');
 s=loadHanSave(serialize(s));assert.deepEqual(s.tradeMarkets.exportRestrictions.han,['silk']);
 for(let i=0;i<before.months;i++)next(s);
 assert.equal(s.tradeMarkets.shipments.find(x=>x.id===placed.shipment.id).status,'delivered');
 assert.equal(setEasternExportRestriction(s,'han','silk',false).ok,true);
 assert.equal(quoteEasternTrade(s,request).ok,true);
});

test('a player sale reserves goods and an AI court buys only the listed stock',()=>{
 let s=newHanGame('han',{seed:49});s.treaties.push({type:'market',parties:['han','kangju']});
 for(const r of s.regions){r.fort=2;r.unrest=0}
 for(const market of Object.values(s.tradeMarkets.regions))for(const item of Object.values(market.goods)){item.stock=0;item.production=0;item.consumption=0}
 for(const [id,faction] of Object.entries(s.factions))faction.treasury=id==='kangju'?1000:0;
 const source=s.tradeMarkets.regions.changan.goods.silk;source.stock=10;
 assert.equal(easternMarketOffers(s).some(o=>o.seller==='han'&&o.commodity==='silk'),false,'AI cannot take unlisted player stock');
 const posted=postEasternSale(s,{origin:'changan',commodity:'silk',quantity:5,unitPrice:1});assert.equal(posted.ok,true,posted.reason);
 assert.equal(source.stock,5);assert.equal(easternMarketOffers(s).find(o=>o.saleOrderId===posted.order.id).available,5);
 s.month=3;advanceEasternMarkets(s);
 const shipment=s.tradeMarkets.shipments.find(x=>x.saleOrderId===posted.order.id&&x.buyer==='kangju');
 assert.ok(shipment,'the AI buyer should purchase a treaty-backed player listing');
 assert.equal(shipment.price,shipment.quantity);assert.equal(source.stock,5);
 assert.equal(posted.order.available,5-shipment.quantity);
 const blocked=quoteEasternTrade(s,{seller:'han',buyer:'kangju',origin:'changan',destination:'kangju',commodity:'silk',quantity:5,saleOrderId:posted.order.id});
 assert.equal(blocked.reason,'unavailable','reserved stock cannot be sold twice');
 s=loadHanSave(serialize(s));const saved=s.tradeMarkets.saleOrders.find(x=>x.id===posted.order.id);
 assert.equal(saved.available,5-shipment.quantity);
 assert.equal(cancelEasternSale(s,posted.order.id).ok,true);
 assert.equal(s.tradeMarkets.regions.changan.goods.silk.stock,10-shipment.quantity,'the remainder returns to market stock');
 s.tradeMarkets.nextSaleOrder=1;
 const another=postEasternSale(s,{origin:'changan',commodity:'silk',quantity:1,unitPrice:2});assert.equal(another.ok,true);
 assert.notEqual(another.order.id,posted.order.id,'a stale save counter cannot overwrite a listed sale');
 assert.equal(cancelEasternSale(s,another.order.id).ok,true);
 for(let i=0;i<shipment.legs.reduce((n,leg)=>n+leg.months,0);i++)next(s);
 assert.equal(s.tradeMarkets.shipments.find(x=>x.id===shipment.id).status,'delivered');
 assert.equal(s.factions.han.treasury,shipment.price);
 assert.equal(s.tradeMarkets.regions.kangju.goods.silk.stock,shipment.quantity);
});

test('a conquered market releases an unsold listing into the captured local stock',()=>{
 const s=newHanGame('han',{seed:49});s.tradeMarkets.embeddedRoman=true;
 const item=s.tradeMarkets.regions.changan.goods.silk,starting=item.stock;
 const posted=postEasternSale(s,{origin:'changan',commodity:'silk',quantity:2,unitPrice:10});assert.equal(posted.ok,true);
 s.regions.find(r=>r.id==='changan').owner='xiongnu';next(s);
 assert.equal(posted.order.status,'seized');assert.equal(posted.order.available,0);
 assert.equal(item.stock,starting+item.production-item.consumption);
 assert.equal(cancelEasternSale(s,posted.order.id).ok,false);
});

test('an oasis intermediary resells delivered Han silk as a second paid shipment',()=>{
 let s=newHanGame('han',{seed:15});s.tradeMarkets.embeddedRoman=true;
 for(const r of s.regions){r.fort=2;r.unrest=0}
 s.treaties.push({type:'market',parties:['han','shanshan']},{type:'market',parties:['shanshan','qiemo']});
 s.factions.shanshan.treasury=1000;s.factions.qiemo.treasury=1000;
 const source=s.tradeMarkets.regions.changan.goods.silk,middle=s.tradeMarkets.regions.shanshan.goods.silk,destination=s.tradeMarkets.regions.qiemo.goods.silk;
 source.stock=20;source.production=0;source.consumption=0;middle.production=0;middle.consumption=0;middle.stock=2;destination.production=0;destination.consumption=0;
 assert.equal(easternMarketOffers(s).some(o=>o.origin==='shanshan'&&o.commodity==='silk'),false);
 const first=placeEasternTrade(s,{seller:'han',buyer:'shanshan',origin:'changan',destination:'shanshan',commodity:'silk',quantity:4});
 assert.equal(first.ok,true,first.reason);
 for(let i=0;i<first.quote.months;i++)next(s);
 assert.equal(first.shipment.status,'delivered');
 const offer=easternMarketOffers(s).find(o=>o.origin==='shanshan'&&o.commodity==='silk');
 assert.ok(offer?.resale);assert.ok(offer.available>=4);
 const middleBefore=middle.stock,destBefore=destination.stock,cashBefore=s.factions.shanshan.treasury;
 const second=placeEasternTrade(s,{seller:'shanshan',buyer:'qiemo',origin:'shanshan',destination:'qiemo',commodity:'silk',quantity:2});
 assert.equal(second.ok,true,second.reason);assert.equal(middle.stock,middleBefore-2);
 s=loadHanSave(serialize(s));for(let i=0;i<second.quote.months;i++)next(s);
 assert.equal(s.tradeMarkets.shipments.find(x=>x.id===second.shipment.id).status,'delivered');
 assert.equal(s.tradeMarkets.regions.qiemo.goods.silk.stock,destBefore+2);
 assert.equal(s.factions.shanshan.treasury,cashBefore+second.quote.price);
 assert.equal(s.tradeMarkets.transactions.filter(x=>x.commodity==='silk').length,2);
});

test('oasis AI can finance and resell physical silk when the direct Han offer closes',()=>{
 let s=newHanGame('parthia',{seed:49});
 // Keep competing courts outside this corridor unfunded so both decisions
 // and the two real payments belong to the autonomous oasis buyers.
 for(const id of Object.keys(s.factions))if(!['han','shanshan','parthia'].includes(id))s.factions[id].treasury=0;
 let first;
 for(let i=0;i<24&&!first;i++){
  next(s);
  first=s.tradeMarkets.shipments.find(x=>x.seller==='han'&&x.buyer==='shanshan'&&x.commodity==='silk'&&x.status==='delivered');
 }
 assert.ok(first,'Shanshan should independently buy and receive real Han silk');
 const offer=easternMarketOffers(s).find(x=>x.origin==='shanshan'&&x.commodity==='silk');
 assert.ok(offer?.resale&&offer.available>0);
 s.tradeMarkets.exportRestrictions.han=['silk'];
 // Qiemo also buys a real horse lot first; fund both that order and its
 // subsequent silk purchase without inventing an immediate income grant.
 s.factions.qiemo.treasury=25;
 s=loadHanSave(serialize(s));
 let second;
 for(let i=0;i<48&&!second;i++){
  next(s);
  second=s.tradeMarkets.shipments.find(x=>x.seller==='shanshan'&&x.buyer==='qiemo'&&x.commodity==='silk'&&x.status==='delivered');
 }
 assert.ok(second,'Qiemo should independently take the nearby intermediary offer');
 assert.ok(second.year*12+second.month>first.year*12+first.month);
 assert.equal(s.tradeMarkets.transactions.filter(x=>x.shipment===first.id||x.shipment===second.id).length,2);
 assert.equal(s.tradeMarkets.regions.qiemo.goods.silk.stock,2+second.quantity);
 assert.ok(second.price>0&&second.transport>0&&s.persons[second.merchantId]?.profession==='merchant');
 assert.equal(second.escrow,0);
 assert.ok(s.factions.qiemo.treasury>=0);
});

test('a normal four-year campaign produces an autonomous two-court silk chain alongside other goods',()=>{
 let s=newHanGame('parthia',{seed:1});
 for(let i=0;i<48;i++){
  tick(s);
  if(i===19)s=loadHanSave(serialize(s));
 }
 const deliveries=s.tradeMarkets.transactions.filter(x=>x.commodity==='silk');
 const first=deliveries.find(x=>x.seller==='han'&&x.buyer==='qiuci');
 const second=deliveries.find(x=>x.seller==='qiuci'&&x.buyer==='shule');
 assert.ok(first&&second,'the funded intermediary should buy and resell without player orders');
 assert.ok(second.year*12+second.month>first.year*12+first.month);
 assert.ok(s.factions.qiuci.treasury>=0&&s.factions.shule.treasury>=0);
});

test('Han, Kangju, Yuezhi and Parthia can negotiate and trade without player orders',()=>{
 const s=newHanGame(null,{seed:82});s.month=3;
 const powers=['han','kangju','yuezhi','parthia'];
 for(const a of powers)for(const b of powers)if(a!==b)setRelation(s,a,b,65);
 for(const market of Object.values(s.tradeMarkets.regions))for(const item of Object.values(market.goods)){item.stock=0;item.production=0;item.consumption=0}
 for(const [id,good] of [['kangju','horses'],['qi','silk'],['hyrcania','timber'],['changan','grain']]){
  const item=s.tradeMarkets.regions[id].goods[good];item.stock=80;item.production=3;
 }
 for(const id of powers)s.factions[id].treasury=250;
 advanceEasternMarkets(s);
 const buyers=new Set(s.tradeMarkets.shipments.map(x=>x.buyer));
 for(const id of powers)assert.ok(buyers.has(id),`${id} placed no autonomous order`);
 for(const id of powers)assert.ok(s.treaties.some(x=>x.type==='market'&&x.parties.includes(id)),`${id} has no market agreement`);
 assert.ok(s.tradeMarkets.diplomacy.attempts.some(x=>x.status==='accepted'));
 assert.ok(s.tradeMarkets.shipments.every(x=>s.persons[x.merchantId]?.profession==='merchant'));
});

test('autonomous Han replaces a blocked Kangju horse route with a paid Yuezhi source',()=>{
 const s=newHanGame(null,{seed:83});s.month=3;
 for(const [id,faction] of Object.entries(s.factions))faction.treasury=id==='han'?1000:0;
 for(const market of Object.values(s.tradeMarkets.regions))for(const item of Object.values(market.goods)){item.stock=100;item.production=0;item.consumption=0}
 for(const market of Object.values(s.tradeMarkets.regions))market.goods.horses.stock=0;
 s.tradeMarkets.regions.kangju.goods.horses.stock=20;
 s.treaties.push({type:'market',parties:['han','kangju']},{type:'market',parties:['han','yuezhi']});
 advanceEasternMarkets(s);
 const first=s.tradeMarkets.shipments.find(x=>x.buyer==='han'&&x.commodity==='horses');
 assert.ok(first&&first.seller==='kangju','Han should initially fund the available Kangju supply');
 s.tradeMarkets.regions.yuezhi.goods.horses.stock=20;
 assert.equal(declareWar(s,'han','kangju').ok,true);
 const monthly=()=>{if(++s.month>12){s.month=1;s.year++}advanceEasternMarkets(s)};
 for(let i=0;i<18&&!s.tradeMarkets.shipments.some(x=>x.buyer==='han'&&x.seller==='yuezhi'&&x.commodity==='horses');i++)monthly();
 const alternative=s.tradeMarkets.shipments.find(x=>x.buyer==='han'&&x.seller==='yuezhi'&&x.commodity==='horses');
 assert.ok(alternative,'Han should independently seek a reachable supplier after Kangju blocks trade');
 assert.ok(['blocked','stranded'].includes(first.status),'the wartime route must actually be disrupted');
 assert.ok(alternative.escrow>0&&alternative.path.includes('bactra'));
 assert.equal(s.factions.yuezhi.treasury,0,'Yuezhi receives payment only after delivery');
 const destinationStock=s.tradeMarkets.regions[alternative.destination].goods.horses.stock;
 const saved=loadHanSave(serialize(s));
 for(let i=0;i<24&&saved.tradeMarkets.shipments.find(x=>x.id===alternative.id).status==='traveling';i++){
  if(++saved.month>12){saved.month=1;saved.year++}advanceEasternMarkets(saved);
 }
 const delivered=saved.tradeMarkets.shipments.find(x=>x.id===alternative.id);
 assert.equal(delivered.status,'delivered');
 assert.equal(saved.factions.yuezhi.treasury,alternative.price);
 assert.equal(saved.tradeMarkets.regions[alternative.destination].goods.horses.stock,destinationStock+alternative.quantity);
 assert.equal(saved.tradeMarkets.transactions.filter(x=>x.shipment===alternative.id).length,1);
});

test('an AI seller can reject market access before accepting a later improved relationship',()=>{
 const s=newHanGame(null,{seed:84});s.month=3;
 for(const [id,faction] of Object.entries(s.factions))faction.treasury=id==='han'?1000:0;
 for(const market of Object.values(s.tradeMarkets.regions))for(const item of Object.values(market.goods)){item.stock=100;item.production=0;item.consumption=0}
 for(const market of Object.values(s.tradeMarkets.regions))market.goods.horses.stock=0;
 s.tradeMarkets.regions.kangju.goods.horses.stock=20;
 setRelation(s,'han','kangju',-80);
 advanceEasternMarkets(s);
 assert.ok(s.tradeMarkets.diplomacy.attempts.some(x=>x.buyer==='han'&&x.seller==='kangju'&&x.status==='rejected'));
 assert.equal(s.tradeMarkets.shipments.some(x=>x.buyer==='han'&&x.seller==='kangju'),false);
 setRelation(s,'han','kangju',65);
 for(let i=0;i<12;i++){if(++s.month>12){s.month=1;s.year++}advanceEasternMarkets(s)}
 assert.ok(s.tradeMarkets.diplomacy.attempts.some(x=>x.buyer==='han'&&x.seller==='kangju'&&x.status==='accepted'));
 assert.ok(s.treaties.some(x=>x.type==='market'&&x.parties.includes('han')&&x.parties.includes('kangju')));
 assert.ok(s.tradeMarkets.shipments.some(x=>x.buyer==='han'&&x.seller==='kangju'&&x.commodity==='horses'));
});

test('AI avoids buying back its recent export without permanently banning later trade',()=>{
 const s=newHanGame(null,{seed:85});s.month=3;
 for(const [id,faction] of Object.entries(s.factions))faction.treasury=id==='parthia'?500:0;
 for(const market of Object.values(s.tradeMarkets.regions))for(const item of Object.values(market.goods)){item.stock=100;item.production=0;item.consumption=0}
 for(const market of Object.values(s.tradeMarkets.regions))market.goods.copper.stock=0;
 s.tradeMarkets.regions.bactra.goods.copper.stock=6;
 s.treaties.push({type:'market',parties:['parthia','yuezhi']});
 s.tradeMarkets.transactions.push({seller:'parthia',buyer:'yuezhi',destination:'bactra',commodity:'copper',quantity:3,price:12,year:s.year,month:s.month});
 const future=loadHanSave(serialize(s));future.tradeMarkets.transactions[0].year++;
 advanceEasternMarkets(future);
 assert.ok(future.tradeMarkets.shipments.some(x=>x.buyer==='parthia'&&x.seller==='yuezhi'&&x.commodity==='copper'),'a future-dated record cannot inform current AI decisions');
 advanceEasternMarkets(s);
 assert.equal(s.tradeMarkets.shipments.some(x=>x.buyer==='parthia'&&x.seller==='yuezhi'&&x.commodity==='copper'),false);
 s.year+=2;advanceEasternMarkets(s);
 assert.ok(s.tradeMarkets.shipments.some(x=>x.buyer==='parthia'&&x.seller==='yuezhi'&&x.commodity==='copper'),'a new need can be funded after the recent-sale window expires');
});

test('AI remembers a real delivered export after the visible receipt ledger is full',()=>{
 let s=newHanGame(null,{seed:85});s.treaties.push({type:'market',parties:['parthia','yuezhi']});for(const r of s.regions){r.fort=5;r.unrest=0}
 for(const market of Object.values(s.tradeMarkets.regions))for(const item of Object.values(market.goods)){item.stock=100;item.production=0;item.consumption=0}
 for(const [id,faction] of Object.entries(s.factions))faction.treasury=['parthia','yuezhi'].includes(id)?500:0;
 const sale=placeEasternTrade(s,{seller:'parthia',buyer:'yuezhi',origin:'ctesiphon',destination:'bactra',commodity:'copper',quantity:3});
 assert.equal(sale.ok,true,sale.reason);for(let i=0;i<sale.quote.months;i++)next(s);
 assert.equal(s.tradeMarkets.shipments.find(x=>x.id===sale.shipment.id).status,'delivered');
 for(const market of Object.values(s.tradeMarkets.regions))market.goods.copper.stock=0;
 s.tradeMarkets.regions.bactra.goods.copper.stock=6;s.factions.yuezhi.treasury=0;
 for(let i=0;i<300;i++)s.tradeMarkets.transactions.push({seller:'han',buyer:'qiemo',destination:'qiemo',commodity:'grain',price:1,year:s.year,month:s.month});
 s.tradeMarkets.transactions=s.tradeMarkets.transactions.slice(-300);
 assert.equal(s.tradeMarkets.transactions.some(x=>x.shipment===sale.shipment.id),false,'the older receipt was truncated');
 assert.ok(Object.values(loadHanSave(serialize(s)).tradeMarkets.recentSales).includes(s.tradeMarkets.shipments.find(x=>x.id===sale.shipment.id).deliveredAt),'new saves keep compact provenance');
 delete s.tradeMarkets.recentSales;
 s=loadHanSave(serialize(s));while(s.month%3!==2)next(s);next(s);
 assert.equal(s.tradeMarkets.shipments.some(x=>x.buyer==='parthia'&&x.seller==='yuezhi'&&x.commodity==='copper'),false);
 s.year+=2;s.month=2;next(s);
 assert.equal(Object.keys(s.tradeMarkets.recentSales).length,0,'expired trade provenance is removed');
 assert.ok(s.tradeMarkets.shipments.some(x=>x.buyer==='parthia'&&x.seller==='yuezhi'&&x.commodity==='copper'),'the 24-month memory expires');
});

test('a small non-oasis kingdom autonomously buys and receives a paid lot across a save',()=>{
 let s=newHanGame('han',{seed:49});s.month=3;
 s.treaties.push({type:'market',parties:['armenia','atropatene']});
 for(const [id,faction] of Object.entries(s.factions))faction.treasury=['armenia','atropatene'].includes(id)?300:0;
 for(const market of Object.values(s.tradeMarkets.regions))for(const item of Object.values(market.goods))item.stock=100;
 s.tradeMarkets.regions.armenia.goods.grain.stock=0;
 s.regions.find(r=>r.id==='armenia').fort=5;
 advanceEasternMarkets(s);
 for(let i=0;i<3&&!s.tradeMarkets.shipments.some(x=>x.buyer==='armenia');i++)next(s);
 const shipment=s.tradeMarkets.shipments.find(x=>x.buyer==='armenia'&&x.seller==='atropatene'&&x.commodity==='grain');
 assert.ok(shipment,'population-four Armenia must be able to place its own real order');
 assert.equal(s.factions.armenia.treasury,300-shipment.escrow);
 assert.equal(s.factions.atropatene.treasury,300,'seller is paid only on arrival');
 s=loadHanSave(serialize(s));for(let i=0;i<3;i++)next(s);
 assert.equal(s.tradeMarkets.shipments.find(x=>x.id===shipment.id).status,'delivered');
 assert.equal(s.tradeMarkets.regions.armenia.goods.grain.stock,shipment.quantity);
 assert.equal(s.factions.atropatene.treasury,300+shipment.price);
 assert.equal(s.tradeMarkets.transactions.filter(x=>x.shipment===shipment.id).length,1);
});

test('independent Han markets award a scarce horse lot to the stronger funded bid',()=>{
 const s=newHanGame('shanshan',{seed:99});s.month=3;
 s.treaties.push({type:'market',parties:['han','kangju']},{type:'market',parties:['yuezhi','kangju']});
 for(const market of Object.values(s.tradeMarkets.regions))for(const [good,item] of Object.entries(market.goods))item.stock=good==='horses'?0:100;
 const source=s.tradeMarkets.regions.kangju.goods.horses;source.stock=5;source.production=0;source.consumption=1;
 for(const id of ['jiuquan','yuezhi']){const item=s.tradeMarkets.regions[id].goods.horses;item.stock=0;item.production=0}
 s.factions.han.treasury=300;s.factions.yuezhi.treasury=20;
 advanceEasternMarkets(s);
 const lot=s.tradeMarkets.shipments.filter(x=>x.origin==='kangju'&&x.commodity==='horses');
 assert.equal(lot.length,1);assert.equal(lot[0].buyer,'han');assert.ok(lot[0].price>5);
 assert.equal(source.stock,3);
 assert.equal(s.factions.han.treasury,300-lot[0].escrow);
 s.tradeMarkets.embeddedRoman=true;
 const loaded=loadHanSave(serialize(s)),sellerCash=loaded.factions.kangju.treasury;
 for(let i=0;i<lot[0].legs.reduce((n,leg)=>n+leg.months,0);i++)next(loaded);
 const delivered=loaded.tradeMarkets.shipments.find(x=>x.id===lot[0].id);
 assert.equal(delivered.status,'delivered');
 assert.equal(loaded.factions.kangju.treasury,sellerCash+lot[0].price);
 assert.ok(loaded.tradeMarkets.transactions.some(x=>x.shipment===lot[0].id&&x.price===lot[0].price));
});

test('a closed route settles its escrow and goods after twelve months',()=>{
 const s=newHanGame('han',{seed:77});s.tradeMarkets.embeddedRoman=true;assert.equal(propose(s,'han','kangju','market').proposal.status,'accepted');
 const request={seller:'kangju',buyer:'han',origin:'kangju',destination:'dunhuang',commodity:'horses',quantity:1};
 const startingCash=s.factions.han.treasury,startingStock=s.tradeMarkets.regions.kangju.goods.horses.stock;
 const placed=placeEasternTrade(s,request);assert.equal(placed.ok,true);
 const source=s.tradeMarkets.regions.kangju.goods.horses;source.production=0;source.consumption=0;
 declareWar(s,'han','kangju');for(let i=0;i<13;i++)next(s);
 assert.equal(placed.shipment.status,'stranded');assert.equal(placed.shipment.escrow,0);
 assert.equal(source.stock,startingStock);
 assert.equal(s.factions.han.treasury,startingCash-placed.shipment.transport);
 assert.equal(s.tradeMarkets.transactions.filter(x=>x.shipment===placed.shipment.id).length,1);
 const receipt=s.tradeMarkets.transactions.find(x=>x.shipment===placed.shipment.id);
 assert.equal(receipt.destination,'kangju');assert.equal(receipt.refund,placed.shipment.price+placed.shipment.tariffs.reduce((sum,t)=>sum+t.amount,0));
 assert.deepEqual(loadHanSave(serialize(s)).tradeMarkets.transactions.find(x=>x.shipment===placed.shipment.id),receipt);
 assert.equal(s.tradeMarkets.transportSpent+s.tradeMarkets.merchantFees+s.tradeMarkets.marketHouseRent,s.tradeMarkets.transactions.reduce((sum,x)=>sum+x.transport,0));
});

test('an eastern caravan reroutes around a wartime transit state and pays the revised costs',()=>{
 let s=newHanGame('han',{seed:49});s.tradeMarkets.embeddedRoman=true;
 assert.equal(propose(s,'han','kangju','market').proposal.status,'accepted');
 const order={seller:'kangju',buyer:'han',origin:'kangju',destination:'dunhuang',commodity:'horses',quantity:1};
 const placed=placeEasternTrade(s,order);assert.equal(placed.ok,true);
 assert.deepEqual(placed.shipment.path,['kangju','wusun','qiuci','wulei','shanshan','dunhuang']);
 const cash=s.factions.han.treasury,duty=placed.shipment.tariffs.find(x=>x.owner==='wusun').amount;
 const quotedQiuci=placed.shipment.tariffs.find(x=>x.owner==='qiuci').amount;
 s.tradeMarkets.tariffs.qiuci=.3;
 assert.equal(declareWar(s,'han','wusun').ok,true);
 next(s);
 const rerouted=s.tradeMarkets.shipments[0];
 assert.deepEqual(rerouted.path.slice(0,3),['kangju','dayuan','shule']);
 assert.equal(rerouted.reroutes.length,1);assert.equal(rerouted.status,'traveling');
 assert.ok(!rerouted.tariffs.some(x=>x.owner==='wusun'));
 assert.equal(rerouted.tariffs.find(x=>x.owner==='qiuci').amount,quotedQiuci,'an existing transit duty keeps its prepaid rate');
 assert.equal(s.factions.han.treasury,cash-rerouted.reroutes[0].extraTransport-rerouted.reroutes[0].tariffChange);
 assert.equal(rerouted.escrow,rerouted.price+rerouted.transport+rerouted.tariffs.reduce((sum,t)=>sum+t.amount,0));
 s=loadHanSave(serialize(s));const shipment=s.tradeMarkets.shipments[0];
 for(let i=0;i<30&&shipment.status!=='delivered';i++)next(s);
 assert.equal(shipment.status,'delivered');assert.equal(shipment.escrow,0);
 assert.equal(s.tradeMarkets.transactions.filter(x=>x.shipment===shipment.id).length,1);
 assert.equal(s.tradeMarkets.transitTreasury.wusun||0,0);
 assert.equal(s.tradeMarkets.transportSpent+s.tradeMarkets.merchantFees+s.tradeMarkets.marketHouseRent,shipment.transport);
 assert.equal(s.tradeMarkets.regions.dunhuang.goods.horses.stock>0,true);
 assert.ok(duty>0);
});

test('an eastern merchant returns over time before serving the same origin again',()=>{
 let s=newHanGame('han',{seed:77});s.tradeMarkets.embeddedRoman=true;
 assert.equal(propose(s,'han','kangju','market').proposal.status,'accepted');
 const request={seller:'kangju',buyer:'han',origin:'kangju',destination:'dunhuang',commodity:'horses',quantity:1};
 const first=placeEasternTrade(s,request);assert.equal(first.ok,true);
 for(let i=0;i<first.quote.months;i++)next(s);
 const person=s.persons[first.shipment.merchantId];
 assert.equal(person.location,'dunhuang');assert.equal(person.marketReturn.to,'kangju');
 const second=placeEasternTrade(s,request);assert.equal(second.ok,true);
 assert.notEqual(second.shipment.merchantId,first.shipment.merchantId);
 s=loadHanSave(serialize(s));
 for(let i=0;i<first.quote.months;i++)next(s);
 assert.equal(s.persons[first.shipment.merchantId].location,'kangju');
 assert.equal(s.persons[first.shipment.merchantId].marketReturn,undefined);
 const third=placeEasternTrade(s,request);assert.equal(third.ok,true);
 assert.equal(third.shipment.merchantId,first.shipment.merchantId);
});

test('an eastern merchant does not return through a newly closed border',()=>{
 const s=newHanGame('han',{seed:77});s.tradeMarkets.embeddedRoman=true;
 assert.equal(propose(s,'han','kangju','market').proposal.status,'accepted');
 const first=placeEasternTrade(s,{seller:'kangju',buyer:'han',origin:'kangju',destination:'dunhuang',commodity:'horses',quantity:1});assert.equal(first.ok,true);
 for(let i=0;i<first.quote.months;i++)next(s);
 const person=s.persons[first.shipment.merchantId];assert.equal(person.location,'dunhuang');
 assert.equal(declareWar(s,'han','kangju').ok,true);
 for(let i=0;i<first.quote.months;i++)next(s);
 assert.equal(person.location,'dunhuang');assert.ok(person.marketReturn);
});

test('120 autonomous market months conserve goods and money through save reload',()=>{
 let s=newHanGame(null,{seed:93});const powers=['han','kangju','yuezhi','parthia'];
 for(const a of powers)for(const b of powers)if(a!==b)setRelation(s,a,b,55);
 const goods=Object.keys(s.tradeMarkets.regions.changan.goods);
 const quantity=good=>Object.values(s.tradeMarkets.regions).reduce((n,m)=>n+m.goods[good].stock,0)+s.tradeMarkets.shipments.filter(x=>['traveling','blocked'].includes(x.status)&&x.commodity===good).reduce((n,x)=>n+x.quantity,0);
 const initial=Object.fromEntries(goods.map(good=>[good,quantity(good)]));
 const cash=()=>Object.values(s.factions).reduce((n,f)=>n+f.treasury,0)+Object.values(s.tradeMarkets.merchants).flat().reduce((n,id)=>n+(s.persons[id]?.wealth||0),0)+s.tradeMarkets.shipments.reduce((n,x)=>n+(x.escrow||0),0)+s.tradeMarkets.transportSpent+s.tradeMarkets.merchantEscortSpent+s.tradeMarkets.marketHouseSpent+Object.values(s.tradeMarkets.transitTreasury).reduce((n,x)=>n+x,0);
 const initialCash=cash();
 for(let i=0;i<120;i++){next(s);if(i===59)s=loadHanSave(serialize(s))}
 for(const good of goods){
  const items=Object.values(s.tradeMarkets.regions).map(m=>m.goods[good]);
  const production=items.reduce((n,x)=>n+x.produced,0);
  const consumed=items.reduce((n,x)=>n+x.consumed+(x.usedForManufacture||0),0);
  const discarded=items.reduce((n,x)=>n+x.surplusDiscarded,0);
  assert.equal(quantity(good)+consumed+discarded+(s.tradeMarkets.lostGoods[good]||0),initial[good]+production,`${good} was created or lost`);
 }
 assert.equal(cash(),initialCash,'market payments must balance');
 assert.ok(s.tradeMarkets.transactions.length>0);
 assert.ok(s.tradeMarkets.shipments.every(x=>!['traveling','blocked'].includes(x.status)||x.escrow>0));
});

test('the far-west caravan reserves real silk and a finite buyer budget',()=>{
 let s=newHanGame('han',{seed:38});s.month=2;s.tradeMarkets.embeddedRoman=true;
 const request={seller:'han',buyer:'external',origin:'changan',destination:'mediterranean_gate',commodity:'silk',quantity:1};
 const quote=quoteEasternTrade(s,request);assert.equal(quote.ok,true);
 s.tradeMarkets.externalTreasury=quote.total;
 const source=s.tradeMarkets.regions.changan.goods.silk,destination=s.tradeMarkets.regions.mediterranean_gate.goods.silk;
 const initialStock=source.stock,initialDestination=destination.stock,initialHan=s.factions.han.treasury;
 const cash=()=>Object.values(s.factions).reduce((sum,f)=>sum+f.treasury,0)+s.tradeMarkets.externalTreasury+s.tradeMarkets.shipments.reduce((sum,x)=>sum+x.escrow,0)+Object.values(s.tradeMarkets.merchants).flat().reduce((sum,id)=>sum+(s.persons[id]?.wealth||0),0)+s.tradeMarkets.transportSpent+s.tradeMarkets.merchantEscortSpent;
 const initialCash=cash();advanceSilk(s);
 const caravan=s.silk.caravans.find(c=>c.shipmentId),shipment=s.tradeMarkets.shipments.find(x=>x.id===caravan?.shipmentId);
 assert.ok(caravan);assert.ok(s.persons[caravan.merchantId]);assert.equal(source.stock,initialStock-1);
 assert.equal(s.tradeMarkets.externalTreasury,0);assert.equal(s.factions.han.treasury,initialHan);assert.equal(cash(),initialCash);
 source.production=0;source.consumption=0;
 s=loadHanSave(serialize(s));
 for(let i=0;i<quote.months+2;i++){next(s);advanceSilk(s)}
 const delivered=s.tradeMarkets.shipments.find(x=>x.id===shipment.id),arrival=s.silk.caravans.find(x=>x.shipmentId===shipment.id);
 assert.equal(delivered.status,'delivered');assert.equal(arrival.status,'arrived');
 assert.equal(s.tradeMarkets.regions.mediterranean_gate.goods.silk.stock,initialDestination+1);
 assert.equal(s.factions.han.treasury,initialHan+quote.price);
 assert.equal(s.silk.farWestDeliveries,1);assert.equal(s.silk.income.han,quote.price);
 assert.equal(cash(),initialCash);
 assert.equal(s.tradeMarkets.transactions.filter(x=>x.shipment===shipment.id).length,1);
});

test('a Silk Road caravan marker follows the saved paid shipment after a detour',()=>{
 const s=newHanGame('han',{seed:38});s.month=2;s.tradeMarkets.embeddedRoman=true;
 const order={seller:'han',buyer:'external',origin:'changan',destination:'mediterranean_gate',commodity:'silk',quantity:1};
 const quote=quoteEasternTrade(s,order);assert.equal(quote.ok,true);
 s.tradeMarkets.externalTreasury=quote.total+10;advanceSilk(s);
 const caravan=s.silk.caravans.find(x=>x.shipmentId),shipment=s.tradeMarkets.shipments.find(x=>x.id===caravan?.shipmentId);
 assert.ok(caravan);assert.deepEqual(caravan.path,shipment.path);
 assert.equal(declareWar(s,'han','yuezhi').ok,true);
 for(let i=0;i<40&&!shipment.reroutes?.length;i++){next(s);advanceSilk(s)}
 assert.equal(shipment.reroutes?.length,1);assert.ok(!shipment.path.includes('bactra'));
 assert.deepEqual(caravan.path,shipment.path);assert.equal(caravan.pos,shipment.leg);
 const restored=loadHanSave(serialize(s)),savedCaravan=restored.silk.caravans.find(x=>x.id===caravan.id);
 assert.deepEqual(savedCaravan.path,restored.tradeMarkets.shipments.find(x=>x.id===shipment.id).path);
});

test('bandit risk consumes real cargo while route security can protect it',()=>{
 const s=newHanGame('han',{seed:1});s.tradeMarkets.embeddedRoman=true;
 const request={seller:'han',buyer:'external',origin:'changan',destination:'mediterranean_gate',commodity:'silk',quantity:1};
 const placed=placeEasternTrade(s,request);assert.equal(placed.ok,true);
 const shipment=placed.shipment,nextRegion=s.regions.find(r=>r.id===shipment.legs[0].to);
 nextRegion.unrest=1;nextRegion.fort=0;for(const army of s.armies.filter(a=>a.region===nextRegion.id))army.men=0;
 s.month++;shipment.remaining=1;
 let selected=null;for(let seed=1;seed<10000;seed++){s.seed=seed;if(roll(s,`market-bandit:${shipment.id}:${nextRegion.id}`)<.08){selected=seed;break}}
 assert.ok(selected);
 const protectedState=loadHanSave(serialize(s));protectedState.silk.security=10;
 advanceEasternMarkets(protectedState);assert.equal(protectedState.tradeMarkets.shipments[0].status,'traveling');
 const externalBefore=s.tradeMarkets.externalTreasury,hanBefore=s.factions.han.treasury;
 advanceEasternMarkets(s);
 assert.equal(shipment.status,'lost');assert.equal(shipment.escrow,0);
 assert.equal(s.tradeMarkets.lostGoods.silk,1);assert.equal(s.tradeMarkets.externalTreasury,externalBefore+shipment.price+shipment.tariffs.reduce((n,t)=>n+t.amount,0));
 assert.equal(s.factions.han.treasury,hanBefore);
 assert.equal(s.tradeMarkets.transportSpent+s.tradeMarkets.merchantFees+s.tradeMarkets.marketHouseRent,shipment.transport);
 const receipt=s.tradeMarkets.transactions.find(x=>x.shipment===shipment.id);
 assert.equal(receipt.status,'lost');assert.equal(receipt.destination,nextRegion.id);
 assert.equal(receipt.refund,shipment.price+shipment.tariffs.reduce((sum,t)=>sum+t.amount,0));
});

test('paid Han route guards reduce real caravan risk without a negative-cost exploit',()=>{
 const s=newHanGame('han',{seed:1});s.tradeMarkets.embeddedRoman=true;
 const order=placeEasternTrade(s,{seller:'han',buyer:'external',origin:'changan',destination:'mediterranean_gate',commodity:'silk',quantity:1});
 assert.equal(order.ok,true,order.reason);
 const shipment=order.shipment,nextRegion=s.regions.find(r=>r.id===shipment.legs[0].to);
 nextRegion.unrest=1;nextRegion.fort=0;for(const army of s.armies.filter(a=>a.region===nextRegion.id))army.men=0;
 s.month++;shipment.remaining=1;
 let selected=null;for(let seed=1;seed<10000;seed++){s.seed=seed;const chance=roll(s,`market-bandit:${shipment.id}:${nextRegion.id}`);if(chance>=.03&&chance<.08){selected=seed;break}}
 assert.ok(selected,'a measurable risk difference must exist');
 const baseline=loadHanSave(serialize(s)),guarded=loadHanSave(serialize(s)),cash=guarded.factions.han.treasury;
 assert.equal(protectRoute(guarded,-100).reason,'invalid');assert.equal(guarded.factions.han.treasury,cash);
 const poor=loadHanSave(serialize(s));poor.factions.han.treasury=ROUTE_PROTECTION_COST-1;
 assert.equal(protectRoute(poor).reason,'treasury');assert.equal(poor.silk.security,0);
 const foreignPlayer=newHanGame('kangju');const foreignCash=foreignPlayer.factions.han.treasury;
 assert.equal(protectRoute(foreignPlayer).reason,'invalid');assert.equal(foreignPlayer.factions.han.treasury,foreignCash);
 for(let i=1;i<=5;i++)assert.equal(protectRoute(guarded).security,i);
 assert.equal(guarded.factions.han.treasury,cash-5*ROUTE_PROTECTION_COST);
 assert.equal(protectRoute(guarded).reason,'maximum');
 assert.equal(loadHanSave(serialize(guarded)).silk.security,5);
 advanceEasternMarkets(baseline);advanceEasternMarkets(guarded);
 assert.equal(baseline.tradeMarkets.shipments[0].status,'lost');
 assert.equal(guarded.tradeMarkets.shipments[0].status,'traveling');
});

test('a legacy caravan without prepaid goods carries reports without minting money or horses',()=>{
 const s=newHanGame('han',{seed:6});s.month=1;
 s.silk.caravans.push({id:777,path:['changan','kangju'],pos:1,wait:0,goods:['silk','lacquer','iron'],value:27,start:s.year*12+s.month,tolls:0,status:'travelling'});
 const treasury=s.factions.han.treasury,horses=s.factions.han.horses,deliveries=s.silk.farWestDeliveries||0;
 advanceSilk(s);
 assert.equal(s.silk.caravans.find(c=>c.id===777).status,'arrived');
 assert.equal(s.factions.han.treasury,treasury);assert.equal(s.factions.han.horses,horses);
 assert.equal(s.silk.farWestDeliveries||0,deliveries);
 s.silk.caravans.push({id:778,path:['changan','mediterranean_gate'],pos:1,wait:0,goods:['silk'],value:18,start:s.year*12+s.month,tolls:0,status:'travelling'});
 advanceSilk(s);assert.equal(s.silk.caravans.find(c=>c.id===778).status,'arrived');
 assert.equal(s.silk.farWestDeliveries||0,deliveries);
 assert.equal(s.factions.han.treasury,treasury);
});

test('a legacy caravan can traverse another route leg after loading without minting trade income',()=>{
 let s=newHanGame('han',{seed:6});s.month=1;s.silk.security=5;
 s.silk.caravans.push({id:779,path:['changan','tianshui'],pos:0,wait:0,goods:['silk'],value:18,start:s.year*12+s.month,tolls:0,status:'travelling'});
 s=loadHanSave(serialize(s));const before={treasury:s.factions.han.treasury,trade:s.silk.income.han||0,deliveries:s.silk.farWestDeliveries||0};
 advanceSilk(s);
 const caravan=s.silk.caravans.find(c=>c.id===779);
 assert.equal(caravan.pos,1);assert.equal(caravan.status,'travelling');assert.equal(s.factions.han.treasury,before.treasury);assert.equal(s.silk.income.han||0,before.trade);assert.equal(s.silk.farWestDeliveries||0,before.deliveries);
});

test('autonomous Han buyers seek another horse supplier after a wartime blockade',()=>{
 const s=newHanGame(null,{seed:48});s.month=3;
 for(const market of Object.values(s.tradeMarkets.regions))for(const item of Object.values(market.goods)){item.stock=0;item.production=0;item.consumption=0}
 for(const id of ['kangju','wusun']){const item=s.tradeMarkets.regions[id].goods.horses;item.stock=60;item.production=3;setRelation(s,'han',id,65)}
 for(const f of Object.values(s.factions))f.treasury=0;s.factions.han.treasury=600;
 advanceEasternMarkets(s);
 const first=s.tradeMarkets.shipments.find(x=>x.buyer==='han'&&x.commodity==='horses');
 assert.ok(first,'Han should initiate a horse import');
 assert.ok(['kangju','wusun'].includes(first.seller));
 const alternative=first.seller==='kangju'?'wusun':'kangju';
 assert.equal(declareWar(s,'han',first.seller).ok,true);
 for(let i=0;i<18;i++)next(s);
 assert.ok(s.tradeMarkets.shipments.some(x=>x.buyer==='han'&&x.seller===alternative&&x.commodity==='horses'),'Han did not seek the other supplier');
 assert.ok(['blocked','stranded'].includes(first.status));
});

test('Han AI considers a reachable supplier beyond four closer wartime offers',()=>{
 const s=newHanGame(null,{seed:48});s.month=3;
 for(const r of s.regions)if(r.owner==='han')r.pop=r.id==='dunhuang'?20:0;
 for(const market of Object.values(s.tradeMarkets.regions))for(const item of Object.values(market.goods)){item.stock=0;item.production=0;item.consumption=0}
 for(const id of ['shanshan','jushi','yanqi','qiang','monan']){
  const horses=s.tradeMarkets.regions[id].goods.horses;horses.stock=60;horses.production=3;
 }
 for(const faction of Object.values(s.factions))faction.treasury=0;
 s.factions.han.treasury=600;setRelation(s,'han','huhanye',85);
 for(const seller of ['shanshan','jushi','yanqi','qiang'])assert.equal(declareWar(s,'han',seller).ok,true);
 const source=s.tradeMarkets.regions.monan.goods.horses.stock,cash=s.factions.han.treasury;
 advanceEasternMarkets(s);
 const shipment=s.tradeMarkets.shipments.find(x=>x.buyer==='han'&&x.commodity==='horses');
 assert.ok(shipment,'Han should find a reachable fifth supplier');
 assert.equal(shipment.seller,'huhanye');assert.equal(shipment.destination,'dunhuang');
 assert.equal(s.tradeMarkets.regions.monan.goods.horses.stock,source+3-shipment.quantity);
 assert.equal(s.factions.han.treasury,cash-shipment.escrow);
});

test('local eastern prices react to actual scarcity and surplus',()=>{
 const s=newHanGame('han',{seed:12}),horses=s.tradeMarkets.regions.dunhuang.goods.horses;
 horses.stock=0;horses.production=0;horses.consumption=0;advanceEasternMarkets(s);
 const scarce=horses.price;horses.stock=80;next(s);
 assert.ok(scarce>horses.price,`scarce ${scarce}, surplus ${horses.price}`);
});
