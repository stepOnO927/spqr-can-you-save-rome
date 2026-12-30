import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,tick,upgradeSave,army,region,convoyPackQuote,packConvoyFood,cancelExpedition} from '../engine.js?v=world-main-merge-1';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {validPlayableCampaign} from '../local-campaign-save.js';
import {inspectState} from '../inspector-diagnostics.js';
import {rationPanel} from '../field-rations-ui.js';
import {militaryAccessStatus} from '../border-access.js?v=world-main-merge-1';
import {reportedControl} from '../control-intelligence.js?v=world-main-merge-1';

function opening(seed=230,localSeed=seed){
 const s=configureStartingDifficulty(newGame('egypt',{eurasia:true,seed}),'expert',false,{localSeed});
 // Alternate war only. No free passage, intelligence, posts, money,
 // deployment, movement orders or control changes.
 s.wars=[['senate','han']];
 return s;
}
function reload(s){
 const raw=JSON.parse(JSON.stringify(s));
 assert.ok(validPlayableCampaign(raw));
 const loaded=upgradeSave(raw);
 const supplies=g=>g.armies.map(a=>[a.id,a.men,a.provisions,a.fieldRations,a.landSupplyCargo?.stockFood,a.seaSupplyCargo?.stockFood]);
 assert.deepEqual(supplies(loaded),supplies(s));
 assert.deepEqual(inspectState(loaded).filter(i=>['error','fatal'].includes(i.severity)||i.code==='invalid-distant-campaign'),[]);
 return loaded;
}
const column=s=>s.armies.find(a=>a.owner==='senate'&&a.expedition?.advance);
const passage=s=>s.world.agreementLetters?.findLast(l=>l.actor==='senate'&&l.target==='parthia'&&l.type==='military_access');
const advance=(s,n)=>{for(let i=0;i<n;i++)tick(s);return s};

test('two remote AI courts dispatch real armies, use scoped passage and withdraw under pressure',()=>{
 let s=opening();
 const men=army(s,'pompey').men;
 const route=[],seen=new Set();
 let id,refused=false,renewal=false,waited=false,outbound=false,returned=false,recall=false;
 for(let i=1;i<=120;i++){
  tick(s);
  if(i===3||i%6===0||i===23)s=reload(s);
  if(i===3){
   const a=column(s);id=a.id;
   assert.ok(a.detachment);
   assert.equal(a.men+army(s,'pompey').men,men);
   assert.equal(a.expedition.advance.target,'hanHexi');
   assert.equal(army(s,'hanEasternReserve').expedition.advance.target,'syria');
   assert.ok(!s.armies.some(x=>x.owner===s.player&&x.expedition?.advance));
  }
  if(!id)continue;
  const unit=army(s,id);
  assert.ok(unit);
  if(route.at(-1)!==unit.region)route.push(unit.region);
  if(passage(s)?.status==='pending'){
   assert.ok(!unit.move);
   if(!outbound){waited=true;assert.equal(unit.region,'syria')}
   else{
    assert.equal(unit.region,'aria');
    assert.equal(unit.expedition.returning,true);
    renewal=true;
   }
  }
  if(unit.move?.to==='parthia'&&unit.region==='syria'){
   const letter=passage(s);
   assert.equal(letter.status,'accepted');
   assert.deepEqual(letter.access.permittedTerritories,['parthia','media','hecatompylos','aria','merv']);
   assert.equal(letter.compensation,12);
   assert.equal(militaryAccessStatus(s,'senate','parthia',reportedControl(s,'senate','parthia').owner).allowed,true);
   assert.ok(unit.fieldRations>0);outbound=true;
  }
  if(renewal&&passage(s)?.status==='refused'){
   assert.equal(unit.region,'aria');
   assert.ok(!unit.move);
   assert.equal(militaryAccessStatus(s,'senate','hecatompylos','parthia').allowed,false);
   refused=true;
  }
  if(renewal&&unit.region==='aria'&&unit.move?.to==='hecatompylos'){
   assert.equal(refused,true);
   assert.equal(militaryAccessStatus(s,'senate','hecatompylos','parthia').allowed,true);
   assert.equal(passage(s)?.status,'accepted');
   assert.ok(passage(s).access.permittedTerritories.includes('hecatompylos'));
  }
  if(['parthia','media','hecatompylos','aria','merv'].includes(unit.region)){
   assert.equal(region(s,unit.region).legalSovereign,'parthia');
   assert.notEqual(region(s,unit.region).owner,'senate');
   if(unit.landSupplyCargo?.shipments?.length)seen.add(unit.region);
  }
  if(unit.expedition?.returning){
   assert.ok(!unit.expedition.advance);recall=true;
   if(unit.region==='syria'){returned=true;break}
  }
 }
 assert.deepEqual({waited,outbound,recall,renewal,returned},
  {waited:true,outbound:true,recall:true,renewal:true,returned:true});
 assert.ok(seen.size>=2);
 assert.deepEqual(route,['roma','italiaS','epirus','achaia','anatolia','syria','parthia','media','hecatompylos','aria','merv','aria','hecatompylos','media','parthia','syria']);
});

test('a paid Bactra report cannot keep a low-morale column advancing from Merv',()=>{
 let s=opening(13),id,delivered=false,retreated=false;
 for(let i=1;i<=80;i++){
  tick(s);
  if(i===3)id=column(s).id;
  if(!id)continue;
  if(i%6===0||[27,51,55,59,62].includes(i))s=reload(s);
  const unit=army(s,id);
  const op=s.controlScouts?.find(x=>x.actor==='senate'&&x.region==='bactra');
  if(op?.status==='complete'){
   assert.equal(op.origin,'syria');
   assert.equal(op.cost,25);
   delivered=true;
  }
  assert.notEqual(unit.region,'bactra');
  assert.notEqual(unit.move?.to,'bactra');
  assert.equal(militaryAccessStatus(s,'senate','bactra','yuezhi').allowed,false);
  if(unit.region==='merv'&&unit.move?.to==='aria'){
   assert.ok(delivered);
   assert.ok(unit.morale<35);
   assert.ok(unit.expedition?.returning);
   assert.ok(!unit.expedition.advance);
   assert.equal(militaryAccessStatus(s,'senate','aria','parthia').allowed,true);
   retreated=true;break;
  }
 }
 assert.ok(retreated);
});

test('a paid traveler precedes the Senate into Bactra and approval still gates the second frontier',()=>{
 verifySecondFrontier(opening(23),false);
});

test('a second paid scout cannot carry a Bactra permit into Puli',()=>{
 // Same war and world seed as the retreat test. Only the random
 // settlement draw differs. No one is granted an access agreement.
 verifySecondFrontier(opening(13,9),true);
});

function verifySecondFrontier(s,scoutPuli){
 let id;
 const report=state=>state.controlScouts?.find(x=>x.actor==='senate'&&x.region==='bactra');
 const request=state=>state.world.agreementLetters?.findLast(l=>l.actor==='senate'&&l.target==='yuezhi'&&l.type==='military_access');
 const access=state=>militaryAccessStatus(state,'senate','bactra',reportedControl(state,'senate','bactra')?.owner);
 let sent=false,delivered=false,applied=false,waited=false,crossed=false,arrived=false,withdrawing=false,returned=false;
 for(let i=1;i<=120;i++){
  tick(s);
  if(i===3)id=column(s).id;
  if(!id)continue;
  if(i%6===0||[27,51,55,59,62].includes(i))s=reload(s);
  const unit=army(s,id),op=report(s),letter=request(s);
  if(op?.status==='pending'){
   assert.equal(op.fieldArmyId,undefined);
   assert.equal(op.origin,'syria');
   assert.deepEqual(op.route,['syria','parthia','media','hecatompylos','aria','merv','bactra']);
   assert.equal(op.cost,25);
   if(!sent){
    assert.equal(unit.region,'syria');
    assert.equal(unit.move?.to,'parthia');
    assert.equal(op.remaining,24);
    sent=true;
   }
   assert.notEqual(reportedControl(s,'senate','bactra')?.source,'travelers');
   assert.ok(!letter);
   assert.equal(access(s).allowed,false);
  }
  if(op?.status==='complete'&&!delivered){
   assert.equal(unit.region,'aria');
   assert.equal(reportedControl(s,'senate','bactra').source,'travelers');
   assert.equal(access(s).allowed,false);
   delivered=true;
  }
  if(letter?.status==='pending'){
   assert.ok(delivered);
   if(unit.region==='aria'){
    assert.equal(unit.move?.to,'merv');
    applied=true;
   }else{
    assert.equal(unit.region,'merv');
    assert.ok(!unit.move);
    waited=true;
   }
   assert.equal(access(s).allowed,false);
  }
  if(unit.move?.to==='bactra'){
   assert.equal(letter.status,'accepted');
   assert.equal(letter.compensation,12);
   assert.deepEqual(letter.access,{permittedParty:'senate',permittedTerritories:['bactra']});
   assert.equal(access(s).basis,'limited_treaty');
   assert.equal(militaryAccessStatus(s,'senate','puli','puli').allowed,false);
   crossed=true;
  }
  if(unit.region==='bactra'){
   assert.equal(region(s,'bactra').owner,'yuezhi');
   assert.equal(region(s,'bactra').legalSovereign,'yuezhi');
   if(scoutPuli){
    const next=s.controlScouts.find(x=>x.actor==='senate'&&x.region==='puli');
    assert.equal(next?.status,'pending');
    assert.equal(next.cost,29);
   }else{
    assert.ok(unit.morale<35);
    assert.ok(unit.expedition?.returning);
   }
   assert.equal(militaryAccessStatus(s,'senate','puli','puli').allowed,false);
   assert.notEqual(unit.move?.to,'puli');
   arrived=true;
   if(unit.move?.to==='merv'){
    assert.equal(militaryAccessStatus(s,'senate','merv','parthia').allowed,true);
    assert.ok(unit.expedition?.returning);
    withdrawing=true;
   }
  }
  if(withdrawing&&unit.region==='syria'){
   if(scoutPuli)assert.equal(s.controlScouts.find(x=>x.actor==='senate'&&x.region==='puli')?.status,'complete');
   assert.ok(unit.morale<35);
   assert.ok(unit.expedition?.returning);
   returned=true;break;
  }
 }
 assert.deepEqual([sent,delivered,applied,waited,crossed,arrived,withdrawing,returned],Array(8).fill(true));
}

test('remote campaign orders stop on peace and never infer a new enemy from a missing report',()=>{
 const original=advance(opening(),15);
 for(const peace of [true,false]){
  const s=reload(original),a=column(s);
  assert.equal(a.region,'syria');
  if(peace)s.wars=[];
  else delete s.controlKnowledge.senate.hanHexi;
  tick(s);
  assert.ok(!a.expedition?.advance);
  assert.notEqual(a.move?.to,'parthia');
  assert.ok(!passage(s));
 }
});

test('campaign memory rejects fictitious stops, future dates and mixed commands, and respects cancellation',()=>{
 const s=advance(opening(),3);
 const a=column(s);
 for(const change of [
  p=>p.actor='han',p=>p.enemy='unknown',p=>p.target='missing',
  p=>p.visited=['roma','roma'],p=>p.visited=['merv','roma'],p=>p.started++,p=>p.outreach=p.started+1
 ]){
  const bad=structuredClone(s);
  change(column(bad).expedition.advance);
  assert.equal(validPlayableCampaign(bad),false);
  assert.ok(inspectState(bad).some(i=>i.code==='invalid-distant-campaign'));
  assert.throws(()=>upgradeSave(bad),/Invalid distant campaign/);
 }
 assert.equal(cancelExpedition(s,a.id,'senate').ok,true);
 assert.ok(!a.expedition.advance);
 reload(s);
});

test('delivered sea and land cargo share pack capacity and cannot be spent twice or taken from another army',()=>{
 let s=newGame('caesar');
 const id='xiii',a=army(s,id),stock=s.factions.caesar.food;
 a.provisions=15;
 a.landSupplyCargo={stockFood:4,shipments:[]};a.seaSupplyCargo={stockFood:3,shipments:[]};
 assert.match(rationPanel(s,a,'zh'),/装入行军背包 4/);
 assert.match(rationPanel(s,a,'en',true),/Pack 3 food/);
 const act=(q,mode='land',who='caesar')=>packConvoyFood(s,who,id,mode,q);
 for(const quantity of [-1,0,1.2,5,NaN])assert.equal(act(quantity).ok,false);
 assert.equal(act(1,'land','senate').ok,false);
 assert.equal(act(1,'other').ok,false);
 assert.equal(act(4).ok,true);
 assert.equal(act(1).ok,false);
 assert.equal(convoyPackQuote(s,'caesar',id,'sea').max,1);
 assert.equal(act(3,'sea').ok,false);
 assert.equal(act(1,'sea').ok,true);
 assert.equal(act(1,'sea').ok,false);
 s=reload(s);
 const loaded=army(s,id);
 assert.deepEqual([loaded.provisions,loaded.landSupplyCargo.stockFood,loaded.seaSupplyCargo.stockFood],[20,0,2]);
 assert.equal(s.factions.caesar.food,stock);
 loaded.provisions=0;
 for(const key of ['move','siege','reorg']){
  loaded[key]={};assert.equal(act(1,'sea').ok,false);delete loaded[key];
 }
 loaded.seaSupplyCargo.shipments=[{}];
 assert.equal(act(1,'sea').ok,false);
 assert.equal(loaded.seaSupplyCargo.stockFood,2);
});
