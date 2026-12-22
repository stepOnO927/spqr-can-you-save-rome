import {militaryResult} from '../campaign-outcome.js';
import assert from 'node:assert/strict';
import {setTax,holdPosition,reserveFleet,collectWarContributions,newGrandGame,tick,region,upgradeSave,recruitmentQuote,recruit} from '../engine.js';
import {constructionCheck,researchInnovation,startConstruction} from '../development.js';

for(const side of ['senate','caesar','egypt']){
 let s=newGrandGame(side),turn=0;
 if(side==='caesar')assert.ok(reserveFleet(s,side,'caesar-adriatic').ok);
 const next=()=>{
  for(const a of s.armies.filter(a=>a.owner===side&&!a.siege&&!a.move&&a.stance!=='hold'))holdPosition(s,a.id);
  if(side==='caesar'&&[9,13].includes(turn))setTax(s,side,turn===9?'high':'normal');
  if(cash()<30)collectWarContributions(s,side);
  tick(s);turn++;
  if(turn%6===0)s=upgradeSave(JSON.parse(JSON.stringify(s)));
  assert.ok(turn<=36,JSON.stringify({turn,cash:cash(),result:s.campaignOutcome}));
 };
 const d=()=>s.development[side],cash=()=>s.factions[side].treasury;
 for(const id of ['quarrying','metal-extraction','armory-craft']){
  if(d().knownMaterial.includes(id))continue;
  const before=cash();
  assert.ok(researchInnovation(s,side,'material',id).ok,id);
  assert.ok(cash()<before);
  while(d().research)next();
  assert.ok(d().knownMaterial.includes(id));
 }
 const site=side==='senate'?'roma':s.regions.find(r=>r.owner===side&&constructionCheck(s,side,r.id,'armory').ok)?.id;
 console.log(side,turn,cash(),site,region(s,site).owner,d().materials);
 assert.equal(recruitmentQuote(s,site).cost,24);
 const prior=cash(),materials={...d().materials};
 assert.deepEqual(startConstruction(s,side,site,'armory'),{ok:true});
 assert.ok(cash()<prior);
 for(const key of ['stone','timber','metal'])assert.equal(d().materials[key],materials[key]-2);
 while(region(s,site).construction){
  assert.equal(recruitmentQuote(s,site).cost,24);
  next();
 }
 const completed=turn;
 assert.equal(recruitmentQuote(s,site).cost,21);
 while(cash()<21)next();
 const before=cash();
 assert.equal(recruit(s,site),true);
 assert.equal(cash(),before-21);
 if(side==='caesar'){
  next();
  s=upgradeSave(JSON.parse(JSON.stringify(s)));
  assert.ok(cash()>=21&&cash()<24);
  assert.equal(militaryResult(s,'senate'),null);
  assert.ok(!s.terminalResult);
  // Matched counterfactual at the same treasury and troop levels.
  const control=structuredClone(s),district=region(control,site);
  district.buildings=district.buildings.filter(id=>id!=='armory');
  assert.equal(militaryResult(control,'senate')?.basis,'field-collapse');
  const reserve=cash();
  assert.ok(recruit(s,site));
  assert.equal(cash(),reserve-21);
  console.log({turn,reserve,after:cash()});
 }
 while(!s.terminalResult&&turn<36)next();
 if(side==='caesar'){
  assert.notEqual(region(s,site).owner,side);
  assert.equal(s.campaignOutcome.replacement.cost,24);
 }else assert.equal(turn,36);
 console.log({side,completed,turn,result:s.campaignOutcome,cash:cash(),owner:region(s,site).owner,buildings:region(s,site).buildings});
}
