import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {PROJECTS,advanceInventions,buildingModifiers,canConstruct,canResearch,faithIncome,spendFaith,startConstruction,startResearch} from '../inventions.js?v=world-main-merge-1';

const own=s=>s.inventions.senate;
const site=s=>s.regions.find(r=>r.id==='picenum');
function learn(s,id){
 assert.ok(startResearch(s,'senate',id).ok,id);
 while(own(s).research)advanceInventions(s);
}
function build(s,id){
 assert.ok(startConstruction(s,'senate','picenum',id).ok,id);
 while(site(s).construction)advanceInventions(s);
}
test('precinct and monastery yield only after completion, survive reload and follow ownership',()=>{
 let s=newGame('senate');
 delete own(s).faith;
 learn(s,'ritual_precinct');
 assert.equal(own(s).faith,0);
 assert.equal(canConstruct(s,'senate','picenum','monastery'),'foundation');
 build(s,'ritual_precinct');
 assert.equal(own(s).faith,0);
 assert.equal(canConstruct(s,'senate','picenum','church'),'knowledge');
 build(s,'monastery');
 s=upgradeSave(JSON.parse(JSON.stringify(s)));
 const before=own(s).faith;
 advanceInventions(s);
 assert.equal(own(s).faith,before+3);
 assert.equal(buildingModifiers(site(s)).research,1);
 site(s).owner='caesar';
 assert.equal(faithIncome(s,'caesar'),3);
 assert.equal(faithIncome(s,'senate'),0);
 assert.equal(spendFaith(s,'senate','picenum','relief').reason,'owner');
});
test('church requires a civic, benefits do not require enacting the policy',()=>{
 const s=newGame('senate');
 learn(s,'ritual_precinct');learn(s,'religious_accommodation');
 build(s,'ritual_precinct');build(s,'church');
 assert.equal(faithIncome(s,'senate'),4);
 assert.equal(canConstruct(s,'senate','picenum','monastery'),'exclusive');
 assert.equal(canConstruct(s,'senate','picenum','church'),'built');
 assert.equal(own(s).active.culture.includes('religious_accommodation'),false);
 assert.equal(spendFaith(s,'senate','picenum','teach').reason,'foundation');
});
test('faith spending checks the target, price, and remaining research time',()=>{
 const s=newGame('senate'),x=own(s);
 site(s).buildings.push('ritual_precinct','monastery');
 site(s).population.satisfaction=85;
 assert.equal(spendFaith(s,'senate','picenum','relief').reason,'faith');
 x.faith=48;
 assert.ok(spendFaith(s,'senate','picenum','relief').ok);
 assert.equal(site(s).population.satisfaction,91);
 assert.equal(spendFaith(s,'senate','picenum','teach').reason,'study');
 startResearch(s,'senate','granaries');
 x.research.remaining=2;
 assert.ok(spendFaith(s,'senate','picenum','teach').ok);
 assert.equal(x.research.remaining,1);
 assert.equal(spendFaith(s,'senate','picenum','teach').reason,'study');
 assert.equal(x.faith,18);
});
for(const p of PROJECTS)test('project unlock and cost · '+p.id,()=>{
 const s=newGame('senate'),x=own(s),f=s.factions.senate;
 assert.equal(canResearch(s,'senate',p.id),'unknown');
 learn(s,p.foundation);
 site(s).buildings.push(p.foundation);
 if(p.requires[1]){
  assert.equal(canConstruct(s,'senate','picenum',p.id),'knowledge');
  learn(s,p.requires[1]);
 }
 const money=f.treasury,workers=f.manpower,goods=s.markets.regions.picenum.goods,stone=goods.stone.stock;
 build(s,p.id);
 assert.equal(f.treasury,money-p.buildCost);
 assert.equal(f.manpower,workers-400);
 assert.equal(goods.stone.stock,stone-p.stoneCost);
 assert.equal(canConstruct(s,'senate','picenum',p.id),'built');
});
