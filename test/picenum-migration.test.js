import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame, upgradeSave, region, adjacent, previewMarch} from '../engine.js';
import {localEntity} from '../local-polities.js';
import {transferTerritory, territoryRecord} from '../territory.js';

const picene = new Set(['auximum', 'cingulum', 'asculum', 'firmum']);

test('Picenum is a reachable theater with its own economy and civic decisions', () => {
 const state = newGame('caesar');
 assert.ok(adjacent('italiaN').some(edge => edge.to === 'picenum' && !edge.sea));
 assert.ok(adjacent('picenum').some(edge => edge.to === 'roma' && !edge.sea));
 assert.equal(state.regions.filter(r => ['italiaN', 'picenum'].includes(r.id)).reduce((sum,r) => sum+r.food,0), 6);
 assert.equal(state.regions.filter(r => ['italiaN', 'picenum'].includes(r.id)).reduce((sum,r) => sum+r.tax,0), 6);
 assert.equal(territoryRecord(state,'picenum').maritimeConnections.length,0);
 for(const id of picene)assert.equal(localEntity(state,id).theater,'picenum');
 const legion=state.armies.find(unit=>unit.id==='xiii');legion.region='italiaN';
 assert.equal(previewMarch(state,legion.id,'picenum').ok,true);
 assert.equal(transferTerritory(state,'picenum','caesar').ok,true);
 assert.equal(region(state,'picenum').legalSovereign,'senate');
 assert.equal(region(state,'italiaN').owner,'senate');
});

test('old northern theater saves split Picenum deterministically without duplicating people, stores or orders', () => {
 const legacy=newGame('caesar'),north=region(legacy,'italiaN'),picenum=region(legacy,'picenum');
 for(const key of ['food','tax','supply'])north[key]+=picenum[key];
 for(const key of ['total','baseline','householdWealth'])north.population[key]+=picenum.population[key];
 for(const entity of picenum.localEntities){entity.theater='italiaN';north.localEntities.push(entity)}
 const beforeTown=structuredClone(north.localEntities.find(entity=>entity.id==='asculum'));
 beforeTown.food=17;north.localEntities.find(entity=>entity.id==='asculum').food=17;
 const olderMarket=legacy.markets.regions.italiaN,splitMarket=legacy.markets.regions.picenum;
 for(const [good,item] of Object.entries(splitMarket.goods))for(const key of ['production','consumption','stock'])olderMarket.goods[good][key]+=item[key];
 delete legacy.markets.regions.picenum;
 const grain=olderMarket.goods.grain.stock,population=north.population.total,food=north.food,tax=north.tax,supply=north.supply;
 legacy.regions=legacy.regions.filter(item=>item.id!=='picenum');
 for(const reports of Object.values(legacy.controlKnowledge||{}))delete reports.picenum;
 transferTerritory(legacy,'italiaN','caesar');
 const besieger=legacy.armies.find(unit=>unit.id==='xiii');besieger.region='italiaN';besieger.siege={region:'italiaN',localEntityId:'asculum',remaining:2};
 const expedition=legacy.armies.find(unit=>unit.id==='viii');expedition.region='cisalpine';expedition.move={to:'italiaN',remaining:1};expedition.expedition={destination:'italiaN',nodes:['cisalpine','italiaN'],nextIndex:1,status:'active',localObjectiveId:'auximum'};
 const loaded=upgradeSave(structuredClone(legacy)),loadedNorth=region(loaded,'italiaN'),loadedPicenum=region(loaded,'picenum');
 assert.equal(loadedPicenum.owner,'caesar');
 assert.equal(loadedPicenum.legalSovereign,'senate');
 for(const [key,total] of [['food',food],['tax',tax],['supply',supply]])assert.equal(loadedNorth[key]+loadedPicenum[key],total);
 assert.equal(loadedNorth.population.total+loadedPicenum.population.total,population);
 assert.equal(loaded.markets.regions.italiaN.goods.grain.stock+loaded.markets.regions.picenum.goods.grain.stock,grain);
 assert.equal(localEntity(loaded,'asculum').food,beforeTown.food);
 for(const id of picene){assert.equal(localEntity(loaded,id).theater,'picenum');assert.equal(loadedNorth.localEntities.some(entity=>entity.id===id),false)}
 assert.equal(loaded.armies.find(unit=>unit.id==='xiii').region,'picenum');
 assert.equal(loaded.armies.find(unit=>unit.id==='xiii').siege.region,'picenum');
 assert.deepEqual(loaded.armies.find(unit=>unit.id==='viii').expedition.nodes,['cisalpine','italiaN','picenum']);
 assert.equal(loaded.armies.find(unit=>unit.id==='viii').move.to,'italiaN');
 const again=upgradeSave(structuredClone(loaded));
 assert.equal(again.regions.filter(item=>item.id==='picenum').length,1);
 assert.equal(again.regions.filter(item=>item.id==='italiaN').length,1);
 assert.equal(again.markets.regions.italiaN.goods.grain.stock+again.markets.regions.picenum.goods.grain.stock,grain);
});
