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

function refusedReturn(){
 const s=stranded(2);
 assert.ok(recoverExpedition(s,unit(s)));
 for(let i=0;i<6;i++){
  s.month++;
  advanceAgreementProposals(s,{autoplayPlayer:true});
 }
 const letter=s.world.agreementLetters[0];
 assert.equal(letter.status,'refused');
 assert.equal(letter.phase,'delivered');
 s.relations['parthia:senate']=-40;
 s.factions.senate.treasury=200;
 return s;
}

test('a refused remnant budgets outreach across reloads and still needs a new permit',()=>{
 let s=refusedReturn();
 const act=reserve=>recoverExpedition(s,unit(s),reserve);
 assert.equal(act(152),false);
 assert.equal(s.factions.senate.treasury,200);
 assert.ok(act());
 assert.equal(s.relations['parthia:senate'],-25);
 assert.equal(s.factions.senate.treasury,190);
 s=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.ok(validPlayableCampaign(s));
 assert.deepEqual(s.world.agreementLetters[0].returnOutreach,{month:s.year*12+s.month,count:1});
 assert.equal(act(),false);
 s.month++;
 assert.equal(act(),false);
 assert.equal(s.factions.senate.treasury,190);
 s.month++;
 s.relations['parthia:senate']=10;
 assert.ok(act());
 assert.equal(act(),false);
 assert.equal(s.factions.senate.treasury,180);
 assert.equal(s.world.agreementLetters.length,1);
 s.month++;
 assert.ok(act());
 assert.equal(s.world.agreementLetters[1].status,'pending');
 assert.equal(s.factions.senate.treasury,178);
 assert.equal(unit(s).move?.to,undefined);
});

test('a refused remnant respects the spending cap, abandoned petitions and stale reports',()=>{
 for(const reason of ['cap','abandoned','stale','pending']){
  const s=refusedReturn(),letter=s.world.agreementLetters[0],now=s.year*12+s.month;
  if(reason==='cap')letter.returnOutreach={month:now-2,count:12};
  if(reason==='abandoned')letter.abandonedUntil=now+2;
  if(reason==='pending')s.world.agreementLetters.push({...letter,id:2,type:'trade',status:'pending'});
  if(reason==='stale'){
   s.controlKnowledge.senate.parthia.year-=2;
   s.controlScouts=[{actor:'senate',region:'parthia',status:'pending'}];
  }
  assert.equal(recoverExpedition(s,unit(s)),false,reason);
  assert.equal(s.factions.senate.treasury,200);
  assert.equal(s.relations['parthia:senate'],-40);
  assert.equal(unit(s).move?.to,undefined);
 }
});

test('a long caravan can support negotiations after delivery without refreshing its observation',()=>{
 for(const elapsed of [0,24,25]){
  const s=refusedReturn(),report=s.controlKnowledge.senate.parthia;
  report.year-=4;
  report.source='travelers';
  const dated={...report};
  const at=s.year*12+s.month-elapsed;
  s.controlScouts=[
   {actor:'senate',region:'parthia',status:'pending'},
   {actor:'senate',region:'parthia',year:report.year-1,month:1,status:'complete',
    resolvedYear:Math.floor((at-1)/12),resolvedMonth:at-12*Math.floor((at-1)/12)}
  ];
  assert.equal(recoverExpedition(s,unit(s)),elapsed<=24);
  assert.equal(s.factions.senate.treasury,elapsed<=24?190:200);
  assert.deepEqual(s.controlKnowledge.senate.parthia,dated);
  assert.equal(unit(s).move?.to,undefined);
 }
});

test('a withdrawing column loads only actual provisions from a post with a current local right',()=>{
 for(const allowed of [true,false]){
  const s=stranded(1),a=unit(s);
  a.men=2100;a.expeditionSupply.strainMonths=4;
  assert.ok(recoverExpedition(s,a));
  for(let i=0;i<4;i++){
   s.month++;advanceAgreementProposals(s,{autoplayPlayer:true});
  }
  const site=s.regions.find(r=>r.id==='media').localEntities.find(e=>e.id==='generated:media');
  site.foothold={owner:'senate',level:1,stockFood:4};
  site.access={senate:s.year*12+s.month+(allowed?1:0)};
  const budget=s.factions.senate.food;
  assert.ok(recoverExpedition(s,a));
  assert.equal(a.move.to,'parthia');
  assert.equal(a.provisions,allowed?4:0);
  assert.equal(a.provisions+site.foothold.stockFood,4);
  assert.equal(s.factions.senate.food,budget);
  assert.equal(upgradeSave(JSON.parse(JSON.stringify(s))).armies.find(r=>r.id===a.id).provisions,a.provisions);
 }
});

test('a convoy sustains an ongoing return, including after an interrupted border crossing',()=>{
 for(const status of ['completed','paused']){
  const s=stranded(1),a=unit(s);
  a.region='parthia';
  a.expedition={...a.expedition,status,returning:true,reason:status==='paused'?'permission':null,
   nodes:status==='paused'?['parthia','syria']:['media','parthia'],
   destination:status==='paused'?'syria':'parthia',nextIndex:1};
  a.expeditionSupply.status='land_supply';
  assert.equal(recoverExpedition(s,a),true);
  assert.equal(a.move.to,'syria');
  assert.equal(a.region,'parthia');
  assert.equal(a.expedition.returning,true);
  assert.equal(upgradeSave(JSON.parse(JSON.stringify(s))).armies.find(u=>u.id===a.id).move.to,'syria');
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
