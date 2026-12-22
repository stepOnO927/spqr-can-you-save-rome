import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,aiTurn,nationalBudget,upgradeSave,tick,setTax} from '../engine.js';

function peace(count=8){
 const s=newGrandGame('parthia');
 s.wars=[];s.month=1;s.factions.senate.treasury=600;
 for(const r of s.regions.filter(r=>r.owner==='senate').slice(0,count))r.buildings.push('workshop');
 return s;
}

test('a peace dividend uses the reduced tax forecast and survives a save',()=>{
 const s=peace();
 const normal=nationalBudget(s,'senate');
 aiTurn(s,'senate');
 const loaded=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.equal(loaded.factions.senate.tax,'low');
 assert.equal(loaded.factions.senate.aiPeaceRelief,true);
 assert.ok(nationalBudget(loaded,'senate').tax<normal.tax);
 loaded.month=2;
 loaded.factions.senate.treasury=300;
 aiTurn(loaded,'senate');
 assert.equal(loaded.factions.senate.tax,'low');
});

test('relief requires peace, annual review, cash and a surplus after the cut',()=>{
 for(const change of [
  s=>s.wars.push(['senate','caesar']),s=>s.month=2,
  s=>s.factions.senate.treasury=599,s=>s.player='senate',
  s=>s.regions.find(r=>r.owner==='senate'&&r.buildings.includes('workshop')).buildings=[]
 ]){
  const s=peace();change(s);
  aiTurn(s,'senate');
  assert.equal(s.factions.senate.tax,'normal',String(change));
 }
});

test('war, a shrinking reserve or insufficient income ends only AI relief',()=>{
 for(const change of [
  s=>s.wars.push(['senate','caesar']),s=>s.factions.senate.treasury=299,
  s=>s.regions.filter(r=>r.owner==='senate').forEach(r=>r.tax=0)
 ]){
  const s=peace();aiTurn(s,'senate');s.month=2;change(s);
  aiTurn(s,'senate');
  assert.equal(s.factions.senate.tax,'normal');
  assert.equal(s.factions.senate.aiPeaceRelief,undefined);
 }
 for(const level of ['low','high']){
  const s=peace();aiTurn(s,'senate');setTax(s,'senate',level);
  s.wars.push(['senate','caesar']);aiTurn(s,'senate');
  assert.equal(s.factions.senate.tax,level);
  assert.equal(s.factions.senate.aiPeaceRelief,undefined);
 }
});

test('after reload the next settlement passes the tax cut through to communities',()=>{
 const s=peace();aiTurn(s,'senate');
 const relief=upgradeSave(JSON.parse(JSON.stringify(s))),normal=structuredClone(relief);
 setTax(normal,'senate','normal');
 const province=relief.regions.find(r=>r.owner==='senate').id;
 const site=state=>state.regions.find(r=>r.id===province);
 for(const state of [normal,relief]){
  state.seed=503;
  Object.assign(site(state),{civicSatisfaction:60,loyalty:60});
  tick(state);
 }
 assert.equal(site(relief).civicSatisfaction,site(normal).civicSatisfaction+2);
 assert.equal(site(relief).loyalty,site(normal).loyalty+1);
 assert.ok(relief.factions.senate.treasury<normal.factions.senate.treasury);
});
