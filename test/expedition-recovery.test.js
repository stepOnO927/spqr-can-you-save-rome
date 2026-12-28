import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,recoverExpedition,upgradeSave,tick} from '../engine.js';
import {configureStartingDifficulty} from '../difficulty.js';
import {observeControl} from '../control-intelligence.js';
import {advanceAgreementProposals} from '../agreement-negotiations.js';
import {validPlayableCampaign} from '../local-campaign-save.js';

const unit=s=>s.armies.find(a=>a.id==='italy');
function stranded(seed){
 const s=configureStartingDifficulty(newGame('senate',{eurasia:true,seed:230}),'expert',false,{localSeed:230});
 s.seed=seed;
 Object.assign(unit(s),{region:'media',men:750,provisions:0,
  expedition:{nodes:['parthia','media'],destination:'media',nextIndex:2,status:'completed',
   started:{year:-50,month:6},finished:{year:-50,month:10}},
  expeditionSupply:{status:'cut_off',strainMonths:3}});
 s.relations['parthia:senate']=60;
 observeControl(s);
 return s;
}

test('a cut-off remnant pays for a scoped letter, waits through reload, and marches only on consent',()=>{
 for(const seed of [1,2]){
  let s=stranded(seed);
  const before=s.factions.senate.treasury;
  assert.equal(recoverExpedition(s,unit(s)),true);
  assert.equal(s.factions.senate.treasury,before-2);
  assert.deepEqual(s.world.agreementLetters[0].access,{permittedParty:'senate',permittedTerritories:['parthia']});
  assert.equal(recoverExpedition(s,unit(s)),false);
  assert.equal(s.world.agreementLetters.length,1);
  for(let i=0;i<4;i++){
   assert.ok(!unit(s).move);
   s.month++;advanceAgreementProposals(s,{autoplayPlayer:true});
   if(i===1)s=upgradeSave(JSON.parse(JSON.stringify(s)));
  }
  const granted=seed===1;
  assert.equal(s.world.agreementLetters[0].status,granted?'accepted':'refused');
  assert.equal(s.factions.senate.treasury,before-(granted?19:2));
  assert.equal(recoverExpedition(s,unit(s)),granted);
  assert.equal(unit(s).move?.to,granted?'parthia':undefined);
  assert.equal(unit(s).region,'media');
  assert.equal(validPlayableCampaign(s),true);
 }
});

test('recovery respects existing orders, supply and treasury reservations',()=>{
 for(const change of [{men:1201},{provisions:2},{reorg:{}},{siege:{}},{expedition:{status:'active'}},
   {expedition:{status:'completed',southernPost:true}},{landSupplyCargo:{shipments:[{}]}}]){
  const s=stranded(1);
  Object.assign(unit(s),change);
  assert.equal(recoverExpedition(s,unit(s)),false);
 }
 const s=stranded(1);
 assert.equal(recoverExpedition(s,unit(s),s.factions.senate.treasury),false);
 assert.equal(s.world.agreementLetters?.length||0,0);
});

test('recovery pays for a stale report without reading a hidden controller',()=>{
 const states=[stranded(1),stranded(1)];
 states[1].regions.find(r=>r.id==='parthia').owner='egypt';
 for(const s of states){
  s.controlKnowledge.senate.parthia.year-=2;
  const cash=s.factions.senate.treasury;
  assert.equal(recoverExpedition(s,unit(s)),true);
  const scout=s.controlScouts[0];
  assert.equal(scout.actor,'senate');
  assert.equal(scout.region,'parthia');
  assert.equal(cash-s.factions.senate.treasury,scout.cost);
  assert.equal(scout.status,'pending');
  assert.ok(!unit(s).move);
 }
 assert.deepEqual(states[0].controlScouts,states[1].controlScouts);
});

test('only the automated court takes over a player remnant',()=>{
 for(const autoplayPlayer of [false,true]){
  const s=stranded(1);
  tick(s,{autoplayPlayer});
  const letters=s.world.agreementLetters.filter(l=>l.actor==='senate'&&l.type==='military_access'&&l.target==='parthia');
  assert.equal(letters.length,autoplayPlayer?1:0);
 }
});
