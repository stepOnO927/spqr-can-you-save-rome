import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,army,region,resolveBattle,recruit,tick,upgradeSave} from '../engine.js';
import {orderFleet,resolveBattle as resolveNavalBattle} from '../naval.js';
import {activeEffects,researchInnovation,adoptIdea} from '../development.js';
import {afterActionHtml} from '../recon-ui.js';
import {battleReportHtml} from '../reports-ui.js';

const trained=state=>{
 const copy=structuredClone(state),ideas=copy.development.caesar;
 ideas.knownIdeas.push('legion-training');ideas.slots.military[0]='legion-training';
 return copy;
};

const borderDefense=state=>{
 const copy=structuredClone(state),ideas=copy.development.caesar;
 ideas.knownIdeas.push('frontier-defense');ideas.slots.military[0]='frontier-defense';
 return copy;
};

test('prepared border defense trades attack power for defense in actual battles',()=>{
 const opening=newGrandGame('caesar');
 const run=(state,attackerId,defenderId,targetId)=>{
  const attacker=army(state,attackerId),target=region(state,targetId);
  attacker.move={to:targetId,remaining:1};
  resolveBattle(state,attacker,army(state,defenderId),target);
  return state.battles[0];
 };
 const plainDefense=run(structuredClone(opening),'italy','xiii','cisalpine');
 const preparedDefense=run(borderDefense(opening),'italy','xiii','cisalpine');
 assert.equal(preparedDefense.roll,plainDefense.roll);
 assert.equal(preparedDefense.attacker.power,plainDefense.attacker.power);
 assert.ok(Math.abs(preparedDefense.defender.power/plainDefense.defender.power-1.09)<.001);

 const plainAttack=run(structuredClone(opening),'xiii','italy','italiaN');
 const preparedAttack=run(borderDefense(opening),'xiii','italy','italiaN');
 assert.equal(preparedAttack.roll,plainAttack.roll);
 assert.equal(preparedAttack.defender.power,plainAttack.defender.power);
 assert.ok(Math.abs(preparedAttack.attacker.power/plainAttack.attacker.power-.98)<.001);
});

test('adopted legion training changes a real civil-war attack and a later levy',()=>{
 const opening=newGrandGame('caesar'),plain=structuredClone(opening),equipped=trained(opening);
 for(const state of [plain,equipped]){
  const attacker=army(state,'xiii');
  attacker.move={to:'italiaN',remaining:1};
  resolveBattle(state,attacker,army(state,'italy'),region(state,'italiaN'));
 }
 const without=plain.battles[0],withIdea=equipped.battles[0];
 assert.equal(withIdea.roll,without.roll,'the same campaign opening and random draw isolate the active idea');
 assert.equal(withIdea.defender.power,without.defender.power);
 assert.ok(Math.abs(withIdea.attacker.power/without.attacker.power-1.06)<.001);
 assert.ok(withIdea.lossA<=without.lossA);

 const untrainedLevy=structuredClone(opening),trainedLevy=trained(opening);
 assert.equal(recruit(untrainedLevy,'cisalpine','caesar'),true);
 assert.equal(recruit(trainedLevy,'cisalpine','caesar'),true);
 assert.equal(trainedLevy.armies.at(-1).morale-untrainedLevy.armies.at(-1).morale,6);
});

test('naval crew training changes a matched fleet encounter and casualties',()=>{
 const opening=newGrandGame('senate');
 const equipped=structuredClone(opening);
 equipped.development.senate.knownIdeas.push('naval-crew-training');
 equipped.development.senate.slots.military[0]='naval-crew-training';
 assert.equal(activeEffects(equipped,'senate').navalPower,.08);
 const fight=state=>{
  const a=state.naval.fleets.find(f=>f.id==='senate-adriatic'),b=state.naval.fleets.find(f=>f.id==='caesar-adriatic');
  for(const fleet of [a,b])Object.assign(fleet,{port:null,zone:'adriatic',ships:{trireme:2},sailors:360,morale:70,hull:100,supply:100,experience:0,tactic:'ramming',commanderId:null,order:{kind:'intercept',target:'adriatic',path:[]}});
  state.seed=3;state.naval.pirates=[];
  resolveNavalBattle(state,a,b,'adriatic',()=>{});
  return state.naval.reports.find(report=>report.kind==='battle');
 };
 const plain=fight(structuredClone(opening)),trained=fight(equipped);
 assert.equal(plain.weather,trained.weather,'the matched battle must use the same weather roll');
 assert.equal(plain.winner,'caesar');
 assert.equal(trained.winner,'senate');
 assert.ok(trained.damage['senate-adriatic']<plain.damage['senate-adriatic']);
 assert.ok(trained.losses['senate-adriatic'].sailors<plain.losses['senate-adriatic'].sailors);
});

test('paid Parthian arrow trains aid a supplied home plain defense after adoption and save reload',()=>{
 let campaign=newGrandGame('parthia');campaign.seed=101;
 const idea='parthian-arrow-trains',startingCash=campaign.factions.parthia.treasury;
 assert.equal(researchInnovation(campaign,'parthia','idea',idea).ok,true);
 assert.ok(campaign.factions.parthia.treasury<startingCash,'research takes the ordinary treasury payment');
 assert.equal(activeEffects(campaign,'parthia').parthianArrowTrains,undefined);
 for(let month=0;month<4;month++)tick(campaign);
 assert.ok(campaign.development.parthia.knownIdeas.includes(idea));
 const cashBeforeAdoption=campaign.factions.parthia.treasury;
 assert.equal(adoptIdea(campaign,'parthia',idea).ok,true);
 assert.ok(campaign.factions.parthia.treasury<cashBeforeAdoption,'adoption charges a second, separate payment');
 assert.equal(activeEffects(campaign,'parthia').parthianArrowTrains,undefined,'research alone grants no combat bonus');
 tick(campaign);assert.equal(activeEffects(campaign,'parthia').parthianArrowTrains,undefined);
 tick(campaign);campaign=upgradeSave(JSON.parse(JSON.stringify(campaign)));
 assert.equal(activeEffects(campaign,'parthia').parthianArrowTrains,.10);
 const battle=change=>{
  const state=structuredClone(campaign);change?.(state);
  const attacker=army(state,'armeniaarmy');
  attacker.move={to:'parthia',remaining:1};
  resolveBattle(state,attacker,army(state,'parthiaarmy'),region(state,'parthia'));
  return state.battles[0];
 };
 const control=battle(state=>{state.development.parthia.slots.military[0]=null}),trained=battle();
 assert.equal(trained.roll,control.roll);
 assert.equal(trained.attacker.power,control.attacker.power);
 assert.equal(control.arrowTrainFactor,0);
 assert.equal(trained.arrowTrainFactor,.10);
 assert.ok(Math.abs(trained.defender.power/control.defender.power-1.10)<.001);
 assert.ok(trained.lossA>control.lossA&&trained.lossD<control.lossD,'the defense bonus changes actual casualties');
 const hills=battle(state=>{region(state,'parthia').terrain='hills'});
 const otherCulture=battle(state=>{region(state,'parthia').culture='roman'});
 const lowSupply=battle(state=>{state.factions.parthia.food=0});
 assert.equal(hills.arrowTrainFactor,0,'arrow trains do not grant their plain defense in hills');
 assert.equal(otherCulture.arrowTrainFactor,0,'the doctrine requires a supportive Parthian local base');
 assert.equal(lowSupply.arrowTrainFactor,0,'starved defenders cannot use the supply-train bonus');
 assert.ok(lowSupply.defender.supply<.8);
 for(const [language,doctrine] of [['en','Friendly arrow supply trains'],['zh','己方箭矢补给队']]){
  assert.match(afterActionHtml(trained,'parthia',language),new RegExp(doctrine));
  assert.doesNotMatch(afterActionHtml(hills,'parthia',language),new RegExp(doctrine));
  assert.equal(afterActionHtml(trained,'senate',language),'','a neutral third party cannot read either army\'s private review');
  const outsider=structuredClone(campaign);outsider.player='senate';
  const publicReport=battleReportHtml(outsider,trained,language);
  assert.doesNotMatch(publicReport,/AFTER-ACTION REVIEW|战后复盘|Friendly initial strength|己方初始兵力/);
  assert.doesNotMatch(publicReport,/arrow supply trains|箭矢补给队/i);
 }
});

test('paid Fleet Coordination survives reload, reduces offshore attrition and records the actual battle modifiers',()=>{
 const s=newGrandGame('senate'),id='fleet-coordination';
 s.seed=101;
 const cash=s.factions.senate.treasury;
 assert.ok(researchInnovation(s,'senate','idea',id).ok);
 assert.equal(s.factions.senate.treasury,cash-25);
 for(let i=0;i<4;i++)tick(s);
 const before=s.factions.senate.treasury;
 assert.ok(adoptIdea(s,'senate',id).ok);
 assert.equal(s.factions.senate.treasury,before-13);
 assert.equal(activeEffects(s,'senate').navalPower,undefined);
 for(let i=0;i<2;i++)tick(s);
 // Restore a merchant already leased out during research to isolate the departure threshold.
 for(const [enabled,supply,allowed] of [[false,31,false],[false,32,true],[true,24,false],[true,25,true]]){
  let state=upgradeSave(JSON.parse(JSON.stringify(s)));
  if(!enabled)state.development.senate.slots.military[0]=null;
  state.naval.pirates=[];state.wars=[];
  const merchant=()=>state.naval.fleets.find(f=>f.id==='market-africa');
  Object.assign(merchant(),{ships:{merchant:1},sailors:60,order:null,port:'africa',zone:'african',supply});
  const order=orderFleet(state,'senate',merchant().id,'freight','aegean-textiles');
  assert.equal(order.ok,allowed);
  if(!allowed){assert.equal(order.reason,'condition');assert.equal(merchant().port,'africa');continue}
  assert.equal(order.months,3);
  for(let i=1;i<=3;i++){
   tick(state);
   assert.equal(merchant().supply,supply-i*(enabled?5:8));
   if(i===1)state=upgradeSave(JSON.parse(JSON.stringify(state)));
  }
  assert.equal(merchant().port,'egypt');
 }
 const run=enabled=>{
  const state=upgradeSave(JSON.parse(JSON.stringify(s)));
  const slots=state.development.senate.slots.military;
  assert.ok(slots.includes(id));
  if(!enabled)slots[slots.indexOf(id)]=null;
  const a=state.naval.fleets.find(f=>f.id==='senate-adriatic'),b=state.naval.fleets.find(f=>f.id==='caesar-adriatic');
  state.naval.pirates=[];
  Object.assign(a,{port:null,zone:'ionian',supply:60,order:null,reserve:false});
  tick(state);
  const cash=state.factions.senate.treasury,supply=a.supply;
  for(const f of [a,b])Object.assign(f,{port:null,zone:'adriatic',ships:{trireme:2},sailors:360,morale:70,hull:100,supply:100,experience:0,tactic:'ramming',commanderId:null,order:{kind:'intercept',target:'adriatic',path:[]}});
  state.seed=3;
  resolveNavalBattle(state,a,b,'adriatic',()=>{});
  const report=upgradeSave(JSON.parse(JSON.stringify(state))).naval.reports.find(r=>r.kind==='battle');
  assert.equal(report.factors.senate.weather,report.weather);
  assert.equal(report.factors.caesar.weather,100);
  assert.equal(report.factors.senate.chance+report.factors.caesar.chance,200);
  assert.equal(report.snapshots[a.id].policyPower,enabled?.06:0);
  return {cash,supply,report};
 };
 const plain=run(false),trained=run(true);
 assert.equal(trained.cash,plain.cash-1);
 assert.equal(trained.supply,plain.supply+3);
 assert.deepEqual(trained.report.factors,plain.report.factors);
 assert.ok(trained.report.damage['senate-adriatic']<plain.report.damage['senate-adriatic']);
});
