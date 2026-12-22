import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,tick,upgradeSave,removeIdea,region} from '../engine.js';
import {advanceNaval,maritimeExchangePriorQuarterRoutes} from '../naval.js';
import {nationalBudget} from '../national-budget.js';
import {budgetHtml} from '../budget-ui.js';

function departure(){
 const s=newGrandGame('senate');
 s.wars=[];s.naval.pirates=[];
 s.naval.routes=s.naval.routes.filter(r=>r.id==='african-oil');
 s.naval.fleets=s.naval.fleets.filter(f=>f.id==='market-africa');
 const d=s.development.senate;
 d.knownIdeas.push('maritime-cultural-exchange');
 d.slots.culture[0]='maritime-cultural-exchange';
 advanceNaval(s);
 assert.equal(s.naval.routes[0].lastExchangeCargoUse?.buyer,'senate');
 return s;
}

test('retiring the idea before review preserves a single charge across a reload',()=>{
 const s=departure();
 assert.equal(removeIdea(s,'senate','culture').months,2);
 tick(s);
 const loaded=upgradeSave(JSON.parse(JSON.stringify(s)));
 tick(loaded);
 assert.ok(!loaded.development.senate.slots.culture.includes('maritime-cultural-exchange'));
 assert.equal(loaded.factions.senate.stability,56);
 for(let i=0;i<3;i++)tick(loaded);
 assert.equal(loaded.factions.senate.stability,56);
});

test('a captured port does not cancel the prior buyer’s obligation or charge the new owner',()=>{
 const s=departure(),r=s.naval.routes[0];
 region(s,r.to).owner='caesar';s.month=3;
 assert.equal(maritimeExchangePriorQuarterRoutes(s,'caesar').length,0);
 assert.equal(nationalBudget(s,'senate').stability,-1);
});

test('the budget shows a pending charge in both languages, clearing after review',()=>{
 const s=departure();
 assert.match(budgetHtml(s,'en'),/Maritime Cultural Exchange.*−1/);
 assert.match(budgetHtml(s,'zh'),/海上文化交流.*−1/);
 tick(s);tick(s);
 assert.doesNotMatch(budgetHtml(s,'en'),/data-exchange-due/);
});

test('a second buyer on one route retains both liabilities until review',()=>{
 const s=newGrandGame('senate');
 s.wars=[];s.naval.pirates=[];s.month=2;
 s.naval.routes=s.naval.routes.filter(r=>r.id==='african-oil');
 s.naval.fleets=s.naval.fleets.filter(f=>f.id==='market-africa');
 const route=s.naval.routes[0];
 route.lastExchangeCargoUse={buyer:'caesar',year:s.year,month:1};
 const d=s.development.senate;
 d.knownIdeas.push('maritime-cultural-exchange');
 d.slots.culture[0]='maritime-cultural-exchange';
 advanceNaval(s);
 assert.equal(route.lastExchangeCargoUse.buyer,'senate');
 const loaded=upgradeSave(JSON.parse(JSON.stringify(s)));
 loaded.month=3;
 for(const owner of ['senate','caesar']){
  assert.equal(maritimeExchangePriorQuarterRoutes(loaded,owner).length,1);
  loaded.month=6;
  assert.equal(maritimeExchangePriorQuarterRoutes(loaded,owner).length,0);
  loaded.month=3;
 }
});

test('multiple December departures across the BCE boundary cost one point in March',()=>{
 const s=departure(),r=s.naval.routes[0];
 s.year=-1;s.month=12;
 r.lastExchangeCargoUse={buyer:'senate',year:-1,month:12};
 s.naval.routes.push({...r,id:'second-test-route'});
 assert.equal(maritimeExchangePriorQuarterRoutes(s,'senate').length,0);
 assert.match(budgetHtml(s,'zh'),/data-exchange-due/);
 s.year=1;s.month=3;
 assert.equal(maritimeExchangePriorQuarterRoutes(s,'senate').length,2);
 assert.equal(nationalBudget(s,'senate').stability,-1);
});
