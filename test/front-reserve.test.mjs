import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,aiTurn,army,region,upgradeSave,previewMarch} from '../engine.js';
import {sendScouts,advanceRecon,latestRecon} from '../reconnaissance.js';
import {reconSummaryHtml} from '../recon-ui.js';

function front(){
 const s=newGrandGame('parthia');
 s.month=4;s.wars=[['senate','parthia']];
 const a=army(s,'italy');
 a.region='syria';a.men=3000;
 s.factions.senate.treasury=450;
 s.militaryRecon=[{owner:'senate',regionId:'t119',year:s.year,month:3,source:'scouts',min:3000,max:8000}];
 return s;
}
const orders=s=>s.armies.filter(a=>a.owner==='senate'&&a.reconPending?.kind==='reinforce');
test('a funded local reserve responds to the report and pays for a real one-month levy',()=>{
 const s=front(),other=structuredClone(s);
 other.militaryRecon[0].min=0;
 for(const a of other.armies)if(a.owner==='parthia')a.men=50000;
 aiTurn(s,'senate');aiTurn(other,'senate');
 assert.equal(orders(s).length,1);
 assert.equal(orders(other).length,0);
 assert.equal(army(s,'italy').men,3000);
 assert.equal(other.factions.senate.treasury-s.factions.senate.treasury,24);
 assert.equal(other.factions.senate.food-s.factions.senate.food,6);
 assert.equal(other.factions.senate.manpower-s.factions.senate.manpower,3000);
 assert.equal(region(other,'syria').loyalty-region(s,'syria').loyalty,3);
 const saved=upgradeSave(structuredClone(s));
 saved.month++;advanceRecon(saved);
 assert.equal(army(saved,'italy').men,6000);
});
for(const [name,change] of Object.entries({
 stale:s=>s.militaryRecon[0].year--,
 disputed:s=>s.militaryRecon.push({...s.militaryRecon[0],source:'probe',min:100,max:900}),
 rumor:s=>s.militaryRecon[0].min=null,
 food:s=>s.factions.senate.food=30,
 reserve:s=>s.factions.senate.treasury=120,
 hidden:s=>s.militaryRecon[0].owner='parthia',
 excess:s=>army(s,'italy').men=6500
}))test('no front levy for '+name,()=>{
 const s=front();change(s);aiTurn(s,'senate');assert.equal(orders(s).length,0);
});
test('reinforcement depends on simultaneous arrival across the river crossings',()=>{
 for(const fast of [false,true]){
  const s=front(),ally=s.armies.find(a=>a.owner==='senate'&&a.id!=='italy');
  ally.region='t115';ally.men=3000;
  if(fast)region(s,'t115').buildings.push('bridge');
  assert.equal(previewMarch(s,ally.id,'t119').months===previewMarch(s,'italy','t119').months,!fast);
  aiTurn(s,'senate');
  assert.equal(orders(s).length,Number(fast));
 }
});
function patrol(seed,to='italiaN',sea=false){
 let s=newGrandGame('senate');s.reconSeed=seed;
 const column=army(s,'xiii');
 column.men=12347;column.move={to,sea,remaining:3};
 assert.ok(sendScouts(s,'italy','cisalpine').ok);
 s=upgradeSave(structuredClone(s));
 army(s,'xiii').move=null;
 s.month++;advanceRecon(s);
 return latestRecon(s,'senate','cisalpine');
}
test('a road warning survives load without counting marching troops as a garrison',()=>{
 const r=patrol(1);
 assert.equal(r.roadWarning.to,'italiaN');
 assert.equal(r.max,500);
 assert.equal(r.age,1);
 for(const lang of ['en','zh']){
  const html=reconSummaryHtml(r,lang);
  assert.match(html,lang==='zh'?/疑似行军迹象/:/possible column/);
  assert.doesNotMatch(html,/12,?347|no formation found on observed route/i);
 }
});
test('scouts can miss a column and do not track other roads or voyages',()=>{
 assert.equal(patrol(1100).roadWarning,undefined);
 assert.equal(patrol(1,'roma').roadWarning,undefined);
 assert.equal(patrol(1,'italiaN',true).roadWarning,undefined);
});
