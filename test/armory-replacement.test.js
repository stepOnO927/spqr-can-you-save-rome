import {endCampaign} from '../achievement-system.js';
import {campaignEndingHtml} from '../achievement-ui.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,aiTurn,recruitmentQuote,recruit,upgradeSave,region} from '../engine.js';
import {militaryResult} from '../campaign-outcome.js';

function crisis(loser='senate'){
 const s=newGrandGame(loser),winner=loser==='senate'?'caesar':'senate';
 region(s,loser==='senate'?'roma':'cisalpine').owner=winner;
 s.armies=s.armies.filter(a=>a.owner!==loser);
 s.battles=[{year:s.year-1,month:1,attacker:{owner:winner},defender:{owner:loser},attackerWins:true}];
 Object.assign(s.factions[loser],{treasury:21,food:6,manpower:3000});
 const site=s.regions.filter(r=>r.owner===loser).at(-1);
 site.buildings.push('armory');
 return {s,winner,site};
}

for(const side of ['caesar','senate']){
 test(side+' can replace a broken field army at an affordable local armory after reload',()=>{
  const {s,winner,site}=crisis(side);
  for(const treasury of [20,21,22,23,24]){
   s.factions[side].treasury=treasury;
   const state=upgradeSave(JSON.parse(JSON.stringify(s)));
   assert.equal(recruitmentQuote(state,site.id).cost,21);
   assert.equal(militaryResult(state,winner)===null,treasury>=21);
   assert.equal(recruit(state,site.id),treasury>=21);
   assert.equal(state.factions[side].treasury,treasury>=21?treasury-21:treasury);
  }
 });
 test(side+' cannot claim a lost armory, unfinished construction or missing supplies',()=>{
  for(const change of ['food','manpower','capture','unfinished']){
   const {s,winner,site}=crisis(side);
   if(change==='capture')site.owner=winner;
   else if(change==='unfinished'){site.buildings.pop();site.construction={buildingId:'armory',owner:side,remaining:1}}
   else s.factions[side][change]--;
   assert.equal(militaryResult(s,winner)?.basis,'field-collapse');
  }
 });
 test(side+' AI uses the affordable armory when the normal emergency levy would fail',()=>{
  const {s,site}=crisis(side);s.player='parthia';
  s.lastWarContribution={[side]:s.year*12+s.month};
  aiTurn(s,side);
  const levy=s.armies.find(a=>a.owner===side);
  assert.equal(levy?.region,site.id);
  assert.equal(levy.men,3000);
  assert.equal(s.factions[side].manpower,0);
  assert.equal(s.factions[side].food,0);
 });
}

test('only the defeated player sees their dated, discounted resource gaps after reload',()=>{
 const {s}=crisis();
 Object.assign(s.factions.senate,{treasury:20,food:4,manpower:2800});
 s.player='caesar';
 assert.equal(militaryResult(s,'caesar').replacement,undefined);
 s.player='senate';
 s.campaignOutcome=militaryResult(s,'caesar');
 assert.equal(endCampaign(s,'defeat').ok,true);
 const loaded=upgradeSave(JSON.parse(JSON.stringify(s)));
 loaded.factions.senate.treasury=100;
 assert.match(campaignEndingHtml(loaded,'en'),/short of 1 treasury, 2 food, 200 manpower/);
 assert.match(campaignEndingHtml(loaded,'zh'),/尚缺1金、2粮食、200兵源/);
 delete loaded.campaignOutcome.replacement;
 assert.doesNotMatch(campaignEndingHtml(loaded,'zh'),/尚缺/);
});
