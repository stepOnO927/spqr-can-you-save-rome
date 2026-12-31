import test from 'node:test';
import assert from 'node:assert/strict';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {newGame,tick,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {createFictionalPerson} from '../dynasties.js?v=world-main-merge-1';
import {initializeCursus,reviewApplicant} from '../cursus-honorum.js?v=world-main-merge-1';
import {appointGovernor,appointOffice,localGovernor,governorLoyaltyEffect,officeEffects,officeOf,
        officeCandidates,governorPromotions,promoteGovernor,advanceOffices} from '../office-system.js?v=world-main-merge-1';

const reload=s=>upgradeSave(JSON.parse(JSON.stringify(s)));
function setup(){
 const s=newGame('senate');
 s.month=1;
 initializeCursus(s).talents.push({id:'cicero',actor:'senate',field:'provincial',regionId:'roma',found:{year:s.year,month:1}});
 assert.equal(appointGovernor(s,'roma','cicero').ok,true);
 return s;
}

test('a year in the same theater lets an official transfer once without dismissal or double benefits',()=>{
 let s=setup();
 const promote=()=>promoteGovernor(s,'finance','cicero','roma');
 s.month=12;
 assert.equal(promote().ok,false);
 s=reload(s);
 s.year++;s.month=1;
 assert.deepEqual(governorPromotions(s),[{id:'cicero',theater:'roma',months:12}]);
 assert.ok(!officeCandidates(s,'senate','finance').includes('cicero'));
 assert.equal(appointOffice(s,'finance','cicero').ok,false);
 assert.ok(appointOffice(s,'finance','cato').ok);
 const cash=s.factions.senate.treasury;
 s.month=3;
 assert.equal(governorLoyaltyEffect(s,'roma'),1);
 assert.deepEqual(promote(),{ok:true,cost:5});
 assert.equal(promote().ok,false);
 assert.equal(s.factions.senate.treasury,cash-5);
 assert.deepEqual(s.world.politicalMemories.slice(-2).map(e=>[e.person,e.kind]),[['cato','dismissal'],['cicero','appointment']]);
 s=reload(s);
 assert.equal(officeOf(s,'senate','cicero'),'finance');
 assert.equal(s.world.localGovernors.roma,undefined);
 assert.equal(governorLoyaltyEffect(s,'roma'),0);
 assert.equal(officeEffects(s,'senate').treasury,2);
 assert.match(s.world.dynasties.lives.cicero.at(-1).zh,/14个月后，调任中央财务/);
});

test('failed promotion leaves the governor, incumbent, treasury and personal memories intact',()=>{
 for(const reason of ['rejected','postponed','treasury','sick','lost','travel','foreign','wrong theater','bad post']){
  const s=setup();s.year++;
  assert.ok(appointOffice(s,'supply','cato').ok);
  if(reason==='rejected'||reason==='postponed')assert.ok(reviewApplicant(s,'cicero',reason==='rejected'?'reject':'postpone').ok);
  if(reason==='treasury')s.factions.senate.treasury=4;
  if(reason==='sick')s.world.characters.cicero.health='seriously_ill';
  if(reason==='lost')s.regions.find(r=>r.id==='roma').owner='caesar';
  if(reason==='travel')s.world.characters.cicero.travel={remaining:1};
  const before=JSON.stringify([s.world.localGovernors,s.world.offices,s.factions.senate.treasury,s.world.politicalMemories]);
  const result=promoteGovernor(s,reason==='bad post'?'consul':'supply','cicero',reason==='wrong theater'?'epirus':'roma',reason==='foreign'?'caesar':'senate');
  assert.equal(result.reason,['treasury','rejected','postponed'].includes(reason)?reason:'unavailable',reason);
  assert.equal(JSON.stringify([s.world.localGovernors,s.world.offices,s.factions.senate.treasury,s.world.politicalMemories]),before,reason);
  if(reason==='postponed'){s.month+=3;assert.ok(promoteGovernor(s,'supply','cicero','roma').ok)}
 }
});

test('a generated chief earns a central appointment through ordinary AI turns without opening the court',()=>{
 const seed=101;
 let s=configureStartingDifficulty(newGame('caesar',{eurasia:true,seed}),'expert',false,{localSeed:seed});
 let governor;
 for(let turn=1;turn<=60;turn++){
  tick(s,{autoplayPlayer:true});
  if(turn%12===0)s=reload(s);
  if(turn===24){
   governor=localGovernor(s,'cisalpine');
   assert.ok(governor);
   const chief=s.regions.find(r=>r.id==='cisalpine').localEntities.find(c=>c.careerPersonId===governor);
   assert.equal(chief?.type,'strongman');
   assert.equal(chief.careerActor,'senate');
   assert.ok(s.world.localCareerTalents.some(t=>t.id===governor));
  }
 }
 assert.equal(s.world.cursus,undefined);
 assert.equal(s.world.offices.senate.administration,governor);
 assert.equal(localGovernor(s,'cisalpine'),null);
 assert.ok(s.world.dynasties.lives[governor].some(e=>e.en.includes('Promoted from Cisalpine Gaul after 36 months')));
});

test('old undated posts start accruing service on first observation',()=>{
 const s=setup();delete s.world.localGovernors.roma.since;
 s.year+=2;
 const copy=reload(s);
 assert.equal(governorPromotions(copy).length,0);
 advanceOffices(copy);advanceOffices(copy);
 assert.equal(governorPromotions(copy).length,0);
 copy.year++;
 assert.equal(governorPromotions(copy)[0].months,12);
});

test('an AI court weighs merit, stability, war, decisions and reserves before recalling a provincial official',()=>{
 for(const condition of ['ready','unopened court','player','poor','young term','weak','siege','qualified incumbent','postponed']){
  const s=setup();
  assert.ok(appointOffice(s,'finance','varro').ok);
  const aide=createFictionalPerson(s,{name:['Test officer','测试官员'],birthYear:s.year-30,location:'roma',faction:'senate'});
  s.world.characters[aide].loyalty=75;
  assert.ok(appointOffice(s,'supply',aide).ok);
  assert.ok(appointOffice(s,'administration','cato').ok);
  s.year+=condition==='young term'?1:2;
  for(const r of s.regions)if(r.owner==='senate')r.loyalty=85;
  if(condition==='weak')s.regions.find(r=>r.id==='roma').loyalty=59;
  if(condition==='siege')s.armies.find(a=>a.owner==='caesar').siege={region:'roma'};
  Object.assign(s.world.characters.cicero,{education:85,loyalty:80});
  Object.assign(s.world.characters.cato,{education:condition==='qualified incumbent'?85:60,loyalty:80});
  if(condition==='postponed')assert.ok(reviewApplicant(s,'cicero','postpone').ok);
  if(condition==='unopened court'){
   s.world.localCareerTalents=s.world.cursus.talents.slice();
   delete s.world.cursus;
  }
  const cash=s.factions.senate.treasury=condition==='poor'?24:90;
  advanceOffices(s,{autoplayPlayer:condition!=='player'});
  const ready=condition==='ready'||condition==='unopened court';
  if(condition==='unopened court')assert.equal(s.world.cursus,undefined);
  assert.equal(s.world.offices.senate.administration,ready?'cicero':'cato',condition);
  assert.equal(localGovernor(s,'roma'),ready?null:'cicero',condition);
  if(ready)assert.equal(s.factions.senate.treasury,cash-5);
 }
});
