import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,tick,aiTurn,diplomacy,respondCivilSettlement,upgradeSave} from '../engine.js';
import {publicSettlementTerms,settlementEligible} from '../campaign-outcome.js';
import {settlementAdvice} from '../settlement-ui.js';
import {campaignSettlementHtml} from '../achievement-ui.js';

test('civil settlement advice shows only public and own conditions in both languages',()=>{
 const s=newGrandGame('caesar'),before=publicSettlementTerms(s,'caesar','senate');
 assert.equal(before.strategicReady,false);
 assert.equal(before.held,before.initial);
 assert.match(settlementAdvice(s,'caesar','senate','en'),/Control Rome/);
 assert.match(settlementAdvice(s,'caesar','senate','zh'),/须控制罗马/);
 s.regions.find(r=>r.id==='roma').owner='caesar';
 const underPressure=settlementAdvice(s,'caesar','senate','en');
 assert.match(underPressure,/territorial losses since the opening: 1\/9/);
 assert.match(settlementAdvice(s,'caesar','senate','zh'),/领土损失为1\/9/);
 const unchanged=settlementAdvice(s,'caesar','senate','en');
 for(const army of s.armies.filter(a=>a.owner==='senate'))army.men=1;
 assert.equal(settlementAdvice(s,'caesar','senate','en'),unchanged,'advice must not inspect concealed enemy troops');
 for(const army of s.armies.filter(a=>a.owner==='senate'))army.men=12000;
 s.factions.caesar.legitimacy=30;s.factions.caesar.stability=20;
 assert.match(settlementAdvice(s,'caesar','senate','en'),/legitimacy must reach 35 and stability 30/);
 s.factions.caesar.legitimacy=50;s.factions.caesar.stability=50;
 for(const site of s.regions.filter(r=>r.owner==='senate').slice(0,before.requiredLosses-1))site.owner='caesar';
 assert.equal(publicSettlementTerms(s,'caesar','senate').held,before.initial-before.requiredLosses);
 assert.match(settlementAdvice(s,'caesar','senate','en'),/conditions appear met/);
 assert.equal(settlementEligible(s,'caesar','senate'),false,'public readiness must not predict private acceptance');
 const now=s.year*12+s.month;s.lastSettlementOffer={'caesar:senate':now-1};
 assert.match(settlementAdvice(s,'caesar','senate','en'),/Wait 2 more month/);
 assert.match(settlementAdvice(s,'caesar','senate','zh'),/等待2个月/);
});

test('AI does not fund a civil settlement mission before visible territorial pressure exists',()=>{
 const scenario=losses=>{
  const s=newGrandGame('senate');s.year=-49;s.month=12;
  Object.assign(s.factions.caesar,{treasury:500,food:100,legitimacy:60,stability:60,manpower:0});
  s.armies.find(a=>a.id==='xiii').men=30000;
  for(const site of s.regions.filter(r=>r.owner==='senate').slice(0,losses))site.owner='caesar';
  s.regions.find(r=>r.id==='roma').owner='caesar';
  aiTurn(s,'caesar');return s;
 };
 assert.equal(scenario(1).lastSettlementOffer?.['caesar:senate'],undefined);
 assert.equal(scenario(10).lastSettlementOffer?.['caesar:senate'],-49*12+12,'once public losses are sufficient the mission can still be sent and refused privately');
});

test('declining a civil settlement gives the player two years without repeat offers while preserving their own diplomacy',()=>{
 const s=newGrandGame('senate'),key='caesar:senate',initial=s.year*12+s.month;
 s.pendingCivilSettlement={actor:'caesar',target:'senate',year:s.year,month:s.month,territory:null};
 assert.match(campaignSettlementHtml(s,'en'),/24 months/);
 assert.match(campaignSettlementHtml(s,'zh'),/24个月/);
 assert.equal(respondCivilSettlement(s,false).ok,true);
 const loaded=upgradeSave(structuredClone(s));
 assert.equal(loaded.lastSettlementDecline[key],initial);
 const own=upgradeSave(structuredClone(loaded)),ownCash=own.factions.senate.treasury;
 diplomacy(own,'senate','caesar','settlement');
 assert.equal(own.lastSettlementOffer[key],initial,'the player may still initiate a settlement mission');
 assert.equal(own.factions.senate.treasury,ownCash-4);
 const cash=loaded.factions.caesar.treasury;
 loaded.year+=1;
 assert.equal(diplomacy(loaded,'caesar','senate','settlement'),false);
 assert.equal(loaded.factions.caesar.treasury,cash,'suppressed offers must not charge the rival');
 assert.equal(loaded.lastSettlementOffer,undefined);
 loaded.year+=1;
 diplomacy(loaded,'caesar','senate','settlement');
 assert.equal(loaded.lastSettlementOffer[key],initial+24,'the rival may try again after two years');
 assert.ok(loaded.factions.caesar.treasury<cash);
});

test('a December 1 BCE mission keeps the three actual months of cooldown after reload',()=>{
 const s=newGrandGame('caesar'),key='caesar:senate';
 s.year=-1;s.month=12;
 diplomacy(s,'caesar','senate','settlement');
 assert.equal(s.lastSettlementOffer[key],0);
 const restored=upgradeSave(JSON.parse(JSON.stringify(s)));
 restored.year=1;
 const cash=restored.factions.caesar.treasury;
 for(const month of [1,2]){
  restored.month=month;
  assert.equal(publicSettlementTerms(restored,'caesar','senate').waitMonths,3-month);
  assert.equal(diplomacy(restored,'caesar','senate','settlement'),false);
  assert.equal(restored.factions.caesar.treasury,cash);
 }
 restored.month=3;
 assert.equal(publicSettlementTerms(restored,'caesar','senate').waitMonths,0);
 diplomacy(restored,'caesar','senate','settlement');
 assert.equal(restored.factions.caesar.treasury,cash-4);
});

test('declining across the era boundary protects the player for 24 actual months',()=>{
 const s=newGrandGame('senate');
 s.year=-1;s.month=12;
 s.pendingCivilSettlement={actor:'caesar',target:'senate',year:-1,month:12};
 assert.equal(respondCivilSettlement(s,false).accepted,false);
 const t=upgradeSave(JSON.parse(JSON.stringify(s))),cash=t.factions.caesar.treasury;
 t.year=2;t.month=11;
 diplomacy(t,'caesar','senate','settlement');
 assert.equal(t.factions.caesar.treasury,cash);
 t.month=12;
 diplomacy(t,'caesar','senate','settlement');
 assert.equal(t.factions.caesar.treasury,cash-4);
});

test('a costly victory opens talks without reading concealed rival strength or replacing player consent',()=>{
 let s=newGrandGame('parthia');s.seed=503;
 for(let m=1;m<=21;m++){
  tick(s);
  if(m%6===0)s=upgradeSave(JSON.parse(JSON.stringify(s)));
 }
 s.player='senate';
 // Model the extra provincial loss needed to reach the nine-site threshold.
 const province=s.regions.find(r=>r.owner==='senate'&&r.macro==='africa'&&!r.port&&!s.armies.some(a=>a.region===r.id));
 province.owner='caesar';
 tick(s);
 assert.equal(s.month,11);
 assert.equal(s.pendingCivilSettlement.actor,'caesar');
 assert.equal(s.campaignOutcome,undefined);
 assert.equal(s.achievementState.finalized,false);
 const loaded=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.equal(respondCivilSettlement(loaded,false).accepted,false);
 assert.ok(loaded.wars.some(w=>w.includes('caesar')&&w.includes('senate')));
 const promised=s.pendingCivilSettlement.territory;
 assert.ok(promised);
 const lost=structuredClone(s);
 lost.regions.find(r=>r.id===promised).owner='egypt';
 assert.equal(respondCivilSettlement(lost,true).reason,'terms-changed');
 assert.equal(lost.achievementState.finalized,false);
 const noLand=structuredClone(s);
 noLand.pendingCivilSettlement.territory=null;
 assert.ok(respondCivilSettlement(noLand,true).accepted);
 assert.equal(noLand.civilSettlement.territory,null);
 assert.equal(noLand.regions.find(r=>r.id===promised).owner,'senate');
 s.regions.reverse();
 assert.equal(respondCivilSettlement(s,true).accepted,true);
 assert.equal(s.civilSettlement.territory,promised);
 assert.equal(s.regions.find(r=>r.id===promised).owner,'caesar');
 assert.equal(s.relations['caesar:senate'],0);
 assert.ok(!s.wars.some(w=>w.includes('senate')&&w.includes('caesar')));
 assert.equal(s.achievementState.result,'defeat');
});

test('the extra review requires a current win against the rival and a strained budget',()=>{
 function trial({month=5,loser='senate',won=true,food=10,hidden=30000}={}){
  const s=newGrandGame('senate');s.month=5;
  s.lastEmergencyProvisions={caesar:s.year*12+s.month};
  Object.assign(s.factions.caesar,{treasury:500,food,legitimacy:60,stability:60,manpower:0});
  s.armies.find(a=>a.id==='xiii').men=30000;
  for(const a of s.armies.filter(a=>a.owner==='senate'))a.men=hidden;
  for(const r of s.regions.filter(r=>r.owner==='senate').slice(0,10))r.owner='caesar';
  s.regions.find(r=>r.id==='roma').owner='caesar';
  s.battles=[{year:s.year,month,region:'roma',attackerWins:won,attacker:{owner:'caesar'},defender:{owner:loser}}];
  aiTurn(s,'caesar');
  return s;
 }
 for(const setup of [{month:4},{loser:'rebels'},{won:false},{food:100}])
  assert.equal(trial(setup).lastSettlementOffer,undefined);
 const strong=trial(),weak=trial({hidden:100});
 assert.equal(strong.lastSettlementOffer['caesar:senate'],strong.year*12+5);
 assert.deepEqual(weak.lastSettlementOffer,strong.lastSettlementOffer);
 assert.ok(!strong.pendingCivilSettlement);
 assert.equal(weak.pendingCivilSettlement.actor,'caesar');
});
