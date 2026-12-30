import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,newGrandGame,army,armySupply,trainArmy,strategicRetreat,holdPosition,adjacent,moveArmy,previewMarch,region,tick,upgradeSave,aiTurn,resolveBattle,adoptIdea,researchInnovation,nationalBudget,reserveFleet} from '../engine.js';
import {assessment,firstHostileOnRoute,sendScouts,probePositions,latestRecon,reconReports,delayAttack,markReconRegion,advanceRecon,requestReinforcements} from '../reconnaissance.js';
import {development,activeEffects,IDEAS,ideaAdoptionPlan} from '../development.js';
import {developmentPanel} from '../development-ui.js';
import {intelligenceHtml,afterActionHtml,fortificationText,reconSummaryHtml,reconResourceNotice,reconFailureText} from '../recon-ui.js';
import {eventText} from '../campaign-reports.js';
import {briefingHtml,chronicleHtml} from '../reports-ui.js';

test('unaffordable reconnaissance is explained before and after an attempted order in both languages',()=>{
 const s=newGrandGame('caesar'),f=s.factions.caesar;
 f.treasury=0;f.food=1;f.manpower=2000;
 assert.equal(sendScouts(s,'xiii','italiaN').reason,'resources');
 assert.match(reconResourceNotice(f,'scouts','en'),/Scouts unavailable now: requires treasury 4, food 2/);
 assert.match(reconResourceNotice(f,'scouts','zh'),/斥候目前无法执行：需要国库 4、粮食 2/);
 assert.match(reconResourceNotice(f,'probe','en'),/food 3/);
 assert.match(reconResourceNotice(f,'reinforce','zh'),/国库 24、粮食 6、兵源 3,000/);
 assert.match(reconFailureText('resources','scouts',f,'en'),/Scouts unavailable now/);
 assert.match(reconFailureText('resources','scouts',f,'zh'),/斥候目前无法执行/);
 assert.match(reconFailureText('unavailable','scouts',f,'zh'),/军队目前无法执行/);
 f.treasury=24;f.food=6;f.manpower=3000;
 assert.equal(reconResourceNotice(f,'scouts','en'),'');
 assert.equal(reconResourceNotice(f,'probe','zh'),'');
 assert.equal(reconResourceNotice(f,'reinforce','en'),'');
});

test('a march to friendly territory assesses the first hostile theater along its actual route',()=>{
 const s=newGrandGame('caesar');
 region(s,'t010').owner='caesar';
 let plan=previewMarch(s,'xiii','t010');
 assert.deepEqual(plan.path.map(step=>step.id),['italiaN','t011','t010']);
 let threat=firstHostileOnRoute(s,'xiii','t010',plan);
 assert.deepEqual(threat,{regionId:'italiaN',adjacent:true,travelMonths:1});
 assert.equal(assessment(s,'xiii',threat.regionId,plan).owner,'senate');
 region(s,'italiaN').owner='caesar';
 plan=previewMarch(s,'xiii','t010');
 threat=firstHostileOnRoute(s,'xiii','t010',plan);
 assert.equal(plan.path[1].riverDelay,1);
 assert.deepEqual(threat,{regionId:'t011',adjacent:false,travelMonths:3});
 region(s,'italiaN').buildings.push('bridge');
 plan=previewMarch(s,'xiii','t010');
 assert.deepEqual(firstHostileOnRoute(s,'xiii','t010',plan),{regionId:'t011',adjacent:false,travelMonths:2});
 assert.equal(sendScouts(s,'xiii',threat.regionId).ok,false,'distant enemy territory cannot be scouted from the origin');
 region(s,'t011').owner='caesar';
 plan=previewMarch(s,'xiii','t010');
 assert.equal(firstHostileOnRoute(s,'xiii','t010',plan),null);
});

test('army scouts and probes cannot observe a hostile port across an unmanned sea edge',()=>{
 const s=newGrandGame('senate'),unit=army(s,'spain'),f=s.factions.senate;
 unit.region='t046';region(s,'t046').owner='senate';region(s,'t060').owner='caesar';
 f.treasury=100;f.food=100;
 const threat=firstHostileOnRoute(s,unit.id,'t060',{hostile:true,path:[{id:'t060',sea:true,months:3}],months:3});
 assert.deepEqual(threat,{regionId:'t060',adjacent:false,travelMonths:3});
 assert.equal(sendScouts(s,unit.id,'t060').reason,'unavailable');
 assert.equal(probePositions(s,unit.id,'t060').reason,'unavailable');
 assert.equal(delayAttack(s,unit.id,'t060').reason,'unavailable');
 assert.equal(markReconRegion(s,unit.id,'t060').reason,'unavailable');
 assert.equal(f.treasury,100);assert.equal(f.food,100);
 assert.ok(!unit.reconPending);
});

test('prebattle supply follows current territory control rather than the previous monthly cache',()=>{
 const s=newGrandGame('caesar'),unit=army(s,'xiii');
 for(const site of s.regions)if(site.owner==='caesar')site.owner='senate';
 region(s,'t012').owner='caesar';region(s,'t012').food=0;
 unit.region='t012';unit.operationalSupply=1;s.factions.caesar.food=80;
 assert.equal(armySupply(s,unit),.18);
 assert.equal(assessment(s,'xiii','t014').supply,18);
 assert.match(intelligenceHtml(assessment(s,'xiii','t014'),region(s,'t014'),'en'),/Commander \/ local supply[\s\S]*\/ 18%/);
 region(s,'roma').owner='caesar';unit.region='roma';unit.operationalSupply=.18;
 assert.equal(armySupply(s,unit),1);
 assert.equal(assessment(s,'xiii','t017').supply,100);
 assert.equal(assessment(upgradeSave(JSON.parse(JSON.stringify(s))),'xiii','t017').supply,100);
});

test('isolated local reinforcements disclose loyalty and supply costs without denying a legal order',()=>{
 const s=newGrandGame('senate'),unit=army(s,'spain'),f=s.factions.senate;
 for(const site of s.regions)if(site.owner==='senate')site.owner='caesar';
 const site=region(s,'t037'),target=region(s,'t038');site.owner='senate';site.loyalty=45;unit.region=site.id;
 f.treasury=100;f.food=100;f.manpower=6000;
 const intel=assessment(s,unit.id,target.id);
 assert.equal(intel.supply,18);assert.equal(intel.reinforcementIsolated,true);assert.equal(intel.reinforcementLocalLoyalty,45);
 assert.equal(intel.reinforcementProjectedLoss,582);assert.equal(intel.reinforcementMoraleLoss,5);
 assert.match(intelligenceHtml(intel,target,'en'),/Local reinforcement tradeoff[\s\S]*local loyalty 45 → 42 \(−3\)[\s\S]*only 18% supply[\s\S]*Reinforcements do not restore it[\s\S]*about 582 soldiers and up to 5 morale/);
 assert.match(intelligenceHtml(intel,target,'zh'),/本地征募代价[\s\S]*当地忠诚 45 → 42（−3）[\s\S]*补给仅 18%[\s\S]*增援不会恢复补给[\s\S]*约 582 名士兵、至多 5 点士气/);
 assert.deepEqual(requestReinforcements(s,unit.id),{ok:true,months:1});
 assert.equal(site.loyalty,42);assert.equal(f.treasury,76);assert.equal(f.food,94);assert.equal(f.manpower,3000);
 assert.equal(armySupply(s,unit),.18);
 const restored=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.equal(restored.armies.find(a=>a.id===unit.id).reconPending?.kind,'reinforce');
 assert.equal(assessment(restored,unit.id,target.id).reinforcementLocalLoyalty,42);
 tick(restored);
 assert.equal(army(restored,unit.id).men,unit.men+3000-intel.reinforcementProjectedLoss,'the forecast matches supply attrition after reinforcements arrive when conditions stay fixed');
 assert.equal(armySupply(restored,army(restored,unit.id)),.18);
 site.loyalty=1;
 assert.match(intelligenceHtml(assessment(s,unit.id,target.id),target,'en'),/local loyalty 1 → 0 \(−1\)/);
 target.loyalty=73;unit.region=target.id;
 const hostileCamp=assessment(s,unit.id,site.id);
 assert.equal(hostileCamp.reinforcementLocalLoyalty,null,'a force in hostile territory cannot see its loyalty or order local levies');
 assert.doesNotMatch(intelligenceHtml(hostileCamp,site,'en'),/Local reinforcement tradeoff/);
 assert.equal(requestReinforcements(s,unit.id).reason,'unavailable');
});

test('prebattle campaign resources show only the player budget and respond to a real fleet decision',()=>{
 const s=newGrandGame('caesar'),target=region(s,'italiaN');
 const before=assessment(s,'xiii',target.id),oldNet=before.campaignBudget.treasuryNet;
 assert.equal(oldNet,nationalBudget(s,'caesar').projectedNet);
 assert.equal(before.campaignBudget.foodNet,nationalBudget(s,'caesar').foodNet);
 assert.match(intelligenceHtml(before,target,'en'),/Treasury \/ food and monthly balance[\s\S]*Treasury 180 \(about -13\/month\); food 65 \(about -1\/month\)/);
 assert.match(intelligenceHtml(before,target,'zh'),/当前国库／粮食与月度收支[\s\S]*国库 180（约 -13\/月）；粮食 65（约 -1\/月）/);
 assert.match(intelligenceHtml(before,target,'en'),/Monthly balances estimate current conditions/);
 assert.match(intelligenceHtml(before,target,'zh'),/月度收支只是现有局面的估算/);
 assert.equal(reserveFleet(s,'caesar','caesar-adriatic').ok,true);
 const after=assessment(upgradeSave(JSON.parse(JSON.stringify(s))),'xiii',target.id);
 assert.equal(after.campaignBudget.treasuryNet,nationalBudget(s,'caesar').projectedNet);
 assert.ok(after.campaignBudget.treasuryNet>oldNet);
 assert.match(intelligenceHtml(after,target,'en'),/about -5\/month/);
 assert.doesNotMatch(intelligenceHtml(after,target,'en'),/actual enemy|exact enemy/i);
 assert.doesNotMatch(intelligenceHtml(after,target,'en'),/Campaign supply warning/);
 s.factions.caesar.food=4;s.factions.caesar.treasury=9;
 const strained=assessment(upgradeSave(JSON.parse(JSON.stringify(s))),'xiii',target.id);
 assert.equal(strained.supply,armySupply(s,army(s,'xiii'))*100,'national food must not already be multiplied into local supply');
 const foodMonths=Math.floor(strained.campaignBudget.food/-strained.campaignBudget.foodNet)+1;
 const cashMonths=Math.floor(strained.campaignBudget.treasury/-strained.campaignBudget.treasuryNet)+1;
 assert.match(intelligenceHtml(strained,target,'en'),new RegExp(`Campaign supply warning[\\s\\S]*food may fall below zero in about ${foodMonths} months?[\\s\\S]*treasury may fall below zero in about ${cashMonths} months?`));
 assert.match(intelligenceHtml(strained,target,'zh'),new RegExp(`战役供给预警[\\s\\S]*存粮约${foodMonths}个月后跌破零[\\s\\S]*国库约${cashMonths}个月后跌破零`));
 assert.match(intelligenceHtml(strained,target,'en'),/National food combat factor<\/dt><dd>65% · multiplies the army supply factor at battle/);
 assert.match(intelligenceHtml(strained,target,'zh'),/全国粮食战力系数<\/dt><dd>65% · 另乘交战时的部队补给系数/);
 assert.match(intelligenceHtml(strained,target,'en'),/Commander \/ local supply<\/dt><dd>[^<]+\/ 100%/);
 assert.match(intelligenceHtml(strained,target,'zh'),/指挥官／当地补给<\/dt><dd>[^<]+\/ 100%/);
 s.factions.caesar.food=-3;s.factions.caesar.treasury=-2;
 const inDebt=assessment(s,'xiii',target.id);
 assert.match(intelligenceHtml(inDebt,target,'en'),/food is already below zero[\s\S]*Treasury is already below zero/);
 assert.match(intelligenceHtml(inDebt,target,'zh'),/存粮已低于零[\s\S]*国库已低于零/);
 assert.match(intelligenceHtml(inDebt,target,'en'),/after naval settlement.*stability falls by 3.*up to 4 morale.*Lower morale stays unchanged/);
 assert.match(intelligenceHtml(inDebt,target,'zh'),/海军结算后仍负债.*稳定度另减 3.*最多 4 点士气.*已低于 20 的部队保持原值/);
});

test('enemy fortification remains hidden until a dated military report is available',()=>{
 const s=newGame('senate'),target=s.regions.find(r=>r.id==='cisalpine');target.fort=3;
 assert.equal(fortificationText(s,'senate',target.id,'en'),'Unknown');
 assert.equal(fortificationText(s,'senate',target.id,'zh'),'未知');
 assert.equal(fortificationText(s,'caesar',target.id,'en'),'3');
 s.militaryRecon=[];
 s.militaryRecon.unshift({owner:'senate',armyId:'italy',regionId:target.id,year:-49,month:1,observationYear:-49,observationMonth:1,arrivalYear:-49,arrivalMonth:1,source:'probe',min:3000,max:7000,defensive:{fort:2}});
 s.militaryRecon.unshift({owner:'senate',armyId:'italy',regionId:target.id,year:-49,month:2,observationYear:-49,observationMonth:1,arrivalYear:-49,arrivalMonth:2,source:'scouts',min:null,max:null,defensive:null});
 s.month=2;
 assert.equal(assessment(s,'italy',target.id).fort,2,'a newer strength report must not erase an older fort observation');
 assert.match(intelligenceHtml(assessment(s,'italy',target.id),target,'en'),/≈2 \(1\/49 BCE\)/);
 assert.equal(fortificationText(s,'senate',target.id,'en'),'≈2 · 1/49 BCE');
 assert.equal(fortificationText(s,'senate',target.id,'zh'),'≈2 · 公元前49年1月');
 target.fort=7;
 assert.equal(fortificationText(upgradeSave(JSON.parse(JSON.stringify(s))),'senate',target.id,'en'),'≈2 · 1/49 BCE','the interface must show the observed estimate, never the new hidden value');
 s.month=5;
 assert.match(fortificationText(s,'senate',target.id,'en'),/may be outdated/);
});

test('field scout coordination improves reports without revealing exact troops',()=>{
 const base=newGame('senate');
 const idea=IDEAS.find(x=>x.id==='field-reconnaissance');
 assert.match(idea.source.url,/work-caesar-gallic-war#par-e12-p3/);
 for(const [lang,label] of [['en','Field Scout Coordination'],['zh','战场斥候编组']])assert.match(developmentPanel(base,lang,'idea'),new RegExp(label));
 assert.match(developmentPanel(base,'en','idea'),/Scouts and probes: detection chance \+12 percentage points/);
 assert.match(developmentPanel(base,'en','idea'),/Strength estimates and misinformation risk also improve; reports can still miss/);
 assert.match(developmentPanel(base,'zh','idea'),/斥候与试探侦察：发现概率 \+12 个百分点/);
 assert.match(developmentPanel(base,'zh','idea'),/兵力估算误差与误报概率也会降低；仍可能漏报/);
 const outcomes={plain:0,trained:0,narrower:0,trainedMisses:0};
 for(let i=1;i<=128;i++){
  const reports={};
  for(const kind of ['plain','trained']){
   const s=structuredClone(base);s.reconSeed=Math.imul(i,0x9e3779b9)>>>0;
   if(kind==='trained')development(s,'senate').slots.military[0]=idea.id;
   assert.equal(activeEffects(s,'senate').scoutReliability||0,kind==='trained' ? .12 : 0);
   assert.equal(sendScouts(s,'italy','cisalpine').ok,true);
   assert.equal(s.armies.find(a=>a.id==='italy').reconPending.scoutBonus,kind==='trained' ? .12 : 0);
   advanceRecon(s);reports[kind]=latestRecon(s,'senate','cisalpine');
   if(reports[kind].min!=null)outcomes[kind]++;
   else if(kind==='trained')outcomes.trainedMisses++;
   if(reports[kind].min!=null)assert.ok(reports[kind].max>reports[kind].min);
  }
  if(reports.plain.min!=null&&reports.trained.min!=null&&reports.trained.max-reports.trained.min<reports.plain.max-reports.plain.min)outcomes.narrower++;
 }
 assert.ok(outcomes.trained>outcomes.plain,'coordination should increase detection over seeded encounters');
 assert.ok(outcomes.narrower>0,'some estimates should become narrower');
 assert.ok(outcomes.trainedMisses>0,'training must not make detection certain');
});
test('field scout coordination also improves limited-contact probes without certainty',()=>{
 const base=newGame('senate'),found={plain:0,trained:0,trainedMisses:0,narrower:0};
 for(let seed=1;seed<=128;seed++){
  const reports={};
  for(const kind of ['plain','trained']){
   const s=structuredClone(base);s.reconSeed=Math.imul(seed,0x9e3779b9)>>>0;
   if(kind==='trained')development(s,'senate').slots.military[0]='field-reconnaissance';
   assert.equal(probePositions(s,'italy','cisalpine').ok,true);
   reports[kind]=latestRecon(s,'senate','cisalpine');
   if(reports[kind].min!=null)found[kind]++;
   else if(kind==='trained')found.trainedMisses++;
  }
  if(reports.plain.min!=null&&reports.trained.min!=null&&reports.trained.max-reports.trained.min<reports.plain.max-reports.plain.min)found.narrower++;
 }
 assert.ok(found.trained>found.plain,'the same policy must affect probes as well as scouts');
 assert.ok(found.narrower>0,'some probe estimates should narrow');
 assert.ok(found.trainedMisses>0,'even trained probes can miss an enemy formation');
});
test('Numidian mounted scouts require a supportive local base and improve uncertain field reports only after adoption',()=>{
 const s=newGrandGame('numidia'),idea=IDEAS.find(x=>x.id==='numidian-mounted-scouts');
 assert.match(idea.source.url,/work-caesar-civil-war#par-e14-p5/);
 for(const [lang,label] of [['en','Numidian Mounted Scouts'],['zh','努米底亚骑马斥候']])assert.match(developmentPanel(s,lang,'idea'),new RegExp(label));
 const original=s.factions.numidia.treasury;
 assert.equal(researchInnovation(s,'numidia','idea',idea.id).ok,true);
 assert.equal(activeEffects(s,'numidia').scoutReliability||0,0,'research alone has no effect');
 for(let i=0;i<5&&s.development.numidia.research;i++)tick(s);
 assert.equal(ideaAdoptionPlan(s,'numidia',idea.id).ok,true);
 assert.equal(adoptIdea(s,'numidia',idea.id).ok,true);
 assert.equal(activeEffects(s,'numidia').scoutReliability||0,0,'transition alone has no effect');
 for(let i=0;i<5&&s.development.numidia.adoption;i++)tick(s);
 assert.equal(activeEffects(s,'numidia').scoutReliability,.08);
 const loaded=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.equal(activeEffects(loaded,'numidia').scoutReliability,.08);
 assert.ok(loaded.factions.numidia.treasury<original,'research, adoption and upkeep cost treasury');
 const encounter=newGame('senate');development(encounter,'senate').slots.military[0]=idea.id;
 assert.equal(sendScouts(encounter,'italy','cisalpine').ok,true);
 assert.equal(army(encounter,'italy').reconPending.scoutBonus,.08);
 advanceRecon(encounter);
 const fieldReport=latestRecon(encounter,'senate','cisalpine');
 assert.equal(fieldReport.source,'scouts');
 assert.ok(fieldReport.min==null||fieldReport.max>fieldReport.min,'mounted scouts still produce uncertain ranges');

 const outsider=newGrandGame('caesar');outsider.development.caesar.knownIdeas.push(idea.id);outsider.factions.caesar.treasury=200;
 assert.equal(ideaAdoptionPlan(outsider,'caesar',idea.id).reason,'cultural-base');
 const local=outsider.regions.find(r=>r.owner==='numidia'&&r.culture==='north-african');local.owner='caesar';local.civicSatisfaction=44;
 assert.equal(ideaAdoptionPlan(outsider,'caesar',idea.id).reason,'local-support');
 local.civicSatisfaction=45;
 assert.equal(ideaAdoptionPlan(outsider,'caesar',idea.id).ok,true);
 assert.ok(ideaAdoptionPlan(outsider,'caesar',idea.id).months>ideaAdoptionPlan(s,'numidia',idea.id).months,'foreign court needs adaptation time');
});
test('Senate can assess, scout, then attack without a scripted outcome or exact intelligence',()=>{
 const s=newGame('senate'),unit=army(s,'italy'),actual=army(s,'xiii').men;
 const initial=assessment(s,'italy','cisalpine');
 assert.equal(initial.friendly,5200);assert.equal(initial.report,null);
 assert.doesNotMatch(JSON.stringify(initial),new RegExp(`"men":${actual}`));
 assert.match(intelligenceHtml(initial,s.regions.find(r=>r.id==='cisalpine'),'en'),/Unknown/);
 assert.match(intelligenceHtml(initial,s.regions.find(r=>r.id==='cisalpine'),'zh'),/未知/);
 const treasury=s.factions.senate.treasury,food=s.factions.senate.food;
 assert.equal(sendScouts(s,'italy','cisalpine').ok,true);
 assert.equal(s.factions.senate.treasury,treasury-4);assert.equal(s.factions.senate.food,food-2);
 assert.equal(moveArmy(s,'italy','cisalpine').ok,false);
 tick(s);
 const report=latestRecon(s,'senate','cisalpine');assert.equal(report.source,'scouts');assert.equal(report.month,s.month);
 assert.ok(report.min===null||report.max>report.min);
 assert.equal(report.misinformationRisk,'high');
 const scoutEvent=s.campaignEvents.find(e=>e.type==='scoutReturn'&&e.regionId==='cisalpine');
 assert.equal(scoutEvent.observationMonth,1);assert.equal(scoutEvent.month,2);
 assert.equal(scoutEvent.reportConfidence,report.confidence);
 for(const [language,title] of [['en','Scouts returned'],['zh','斥候回报']]){
  assert.match(eventText(s,scoutEvent,language).title,new RegExp(title));
  assert.match(briefingHtml(s,language),new RegExp(title));
  assert.match(chronicleHtml(s,language),new RegExp(title));
 }
 assert.equal(upgradeSave(JSON.parse(JSON.stringify(s))).campaignEvents.filter(e=>e.type==='scoutReturn').length,1);
 assert.deepEqual(reconReports(upgradeSave(JSON.parse(JSON.stringify(s))),'senate','cisalpine')[0],report);
 const order=moveArmy(s,'italy','cisalpine');assert.equal(order.ok,true);
 assert.ok(unit.attackIntel);assert.equal(unit.attackIntel.report?.source,'scouts');
 for(let i=0;i<3&&!s.battles?.length;i++)tick(s);
 assert.ok(s.battles?.length);
 const battle=s.battles[0];assert.equal(typeof battle.attackerWins,'boolean');
 const battleContact=latestRecon(s,'senate','cisalpine');assert.equal(battleContact.source,'battle');assert.equal(battleContact.confidence,'confirmed');assert.ok(battleContact.max>battleContact.min);
 for(const language of ['en','zh'])assert.match(afterActionHtml(battle,'senate',language),language==='zh'?/战后复盘/:/AFTER-ACTION REVIEW/);
 const rumorBattle={...battle,attacker:{...battle.attacker,owner:'senate'},defender:{...battle.defender,owner:'caesar'},preBattleIntel:{travelMonths:1,report:{source:'scouts',year:-49,month:1,observationYear:-49,observationMonth:1,min:null,max:null,confidence:'rumor'}}};
 assert.match(afterActionHtml(rumorBattle,'senate','en'),/The attack was ordered with incomplete intelligence/);
 assert.match(afterActionHtml(rumorBattle,'senate','zh'),/本次选择在情报不足时进攻/);
 const hungryBattle={...rumorBattle,attacker:{...rumorBattle.attacker,food:0,supply:.52}};
 assert.match(afterActionHtml(hungryBattle,'senate','en'),/National food shortage weakened friendly readiness/);
 assert.doesNotMatch(afterActionHtml(hungryBattle,'senate','en'),/Poor local supply/,'80% local supply must not be blamed for a 65% national food factor');
 assert.match(afterActionHtml(hungryBattle,'senate','zh'),/全国粮食不足削弱了作战准备/);
 const cutOffBattle={...hungryBattle,attacker:{...hungryBattle.attacker,supply:.32}};
 assert.match(afterActionHtml(cutOffBattle,'senate','en'),/Poor local supply weakened friendly readiness/);
 assert.match(afterActionHtml(cutOffBattle,'senate','zh'),/己方当地补给不足削弱了作战准备/);
 const meetingBattle={...rumorBattle,meeting:true,attacker:{...rumorBattle.attacker,owner:'caesar'},defender:{...rumorBattle.defender,owner:'senate'},defenderPreBattleIntel:rumorBattle.preBattleIntel};
 assert.match(afterActionHtml(meetingBattle,'senate','en'),/The attack was ordered with incomplete intelligence/,'a player who ordered a meeting engagement may appear as the defender');
 assert.doesNotMatch(afterActionHtml({...meetingBattle,meeting:false},'senate','en'),/The attack was ordered with incomplete intelligence/,'an army defending at home made no offensive choice');
 const credibleBattle={...rumorBattle,preBattleIntel:{...rumorBattle.preBattleIntel,report:{...rumorBattle.preBattleIntel.report,min:3000,max:6000,confidence:'highly credible'}}};
 assert.doesNotMatch(afterActionHtml(credibleBattle,'senate','en'),/The attack was ordered with incomplete intelligence/);
});
test('AI scouts in later campaigns but sometimes attacks on incomplete intelligence',()=>{
 const scout=newGame('senate');scout.year=-48;scout.month=3;scout.seed=1;scout.factions.caesar.treasury=200;scout.factions.caesar.food=100;
 aiTurn(scout,'caesar');assert.equal(scout.armies.find(a=>a.id==='xiii').reconPending?.kind,'scouts');
 tick(scout);assert.ok(reconReports(scout,'caesar','italiaN').some(r=>r.source==='scouts'));
 const rash=newGame('senate');rash.year=-48;rash.month=3;rash.seed=2;rash.factions.caesar.treasury=200;rash.factions.caesar.food=100;
 aiTurn(rash,'caesar');assert.equal(rash.armies.find(a=>a.id==='xiii').move?.to,'italiaN');
});
test('reports preserve observation and arrival, age without leaking fortifications, and compare sources',()=>{
 const s=newGame('senate'),target=s.regions.find(r=>r.id==='cisalpine');target.fort=3;
 assert.equal(assessment(s,'italy','cisalpine').fort,null);
 assert.equal(markReconRegion(s,'italy','cisalpine').marked,true);
 assert.equal(markReconRegion(s,'italy','cisalpine').marked,false);
 assert.equal(delayAttack(s,'italy','cisalpine').ok,true);
 assert.equal(s.armies.find(a=>a.id==='italy').delayedTarget.regionId,'cisalpine');
 assert.equal(sendScouts(s,'italy','cisalpine').ok,true);tick(s);
 const scout=latestRecon(s,'senate','cisalpine');
 assert.equal(scout.observationMonth,1);assert.equal(scout.arrivalMonth,2);assert.equal(scout.age,1);
 assert.equal(scout.reliability,'low');assert.equal(assessment(s,'italy','cisalpine').fort,null);
 const chineseSummary=reconSummaryHtml(scout,'zh');
 assert.match(chineseSummary,/观察 公元前49年1月/);assert.match(chineseSummary,/送达 公元前49年2月/);
 assert.match(chineseSummary,/斥候/);assert.match(chineseSummary,/误报风险 高/);
 assert.doesNotMatch(chineseSummary,/\b(?:scouts|rumor|unverified|confirmed)\b/);
 const englishSummary=reconSummaryHtml(scout,'en');
 assert.match(englishSummary,/Observed 1\/49 BCE/);assert.match(englishSummary,/Arrived 2\/49 BCE/);
 assert.match(englishSummary,/Age 1 month/);
 assert.match(englishSummary,/Misinformation risk High/);
 s.armies.find(a=>a.id==='italy').reconPending=null;
 assert.equal(probePositions(s,'italy','cisalpine').ok,true);
 const reports=reconReports(s,'senate','cisalpine');assert.equal(reports.length,2);
 assert.ok(['highly credible','disputed','unverified','rumor'].includes(reports[0].confidence));
 const html=intelligenceHtml(assessment(s,'italy','cisalpine'),target,'en');
 assert.match(html,/Latest report observed \/ arrived/);assert.match(html,/Compare intelligence reports/);
 assert.doesNotMatch(html,/1 months/);
 assert.match(intelligenceHtml(assessment(s,'italy','cisalpine'),target,'zh'),/比较情报报告/);
});
test('military reports from different observation months do not invent a dispute or corroboration',()=>{
 const s=newGame('senate'),base={owner:'senate',armyId:'italy',regionId:'cisalpine',year:-49,arrivalYear:-49,positions:'enemy formations suspected in theater'};
 s.month=4;
 s.militaryRecon=[
  {...base,source:'scouts',month:1,observationYear:-49,observationMonth:1,arrivalMonth:2,min:2000,max:4000},
  {...base,source:'probe',month:3,observationYear:-49,observationMonth:3,arrivalMonth:3,min:8000,max:11000}
 ];
 let reports=reconReports(s,'senate','cisalpine');
 assert.ok(reports.every(r=>!r.disputed&&!r.corroborated&&r.confidence==='unverified'));
 assert.match(intelligenceHtml(assessment(s,'italy','cisalpine'),region(s,'cisalpine'),'en'),/Compare intelligence reports[\s\S]*Only separate sources observing the same month/);
 assert.match(intelligenceHtml(assessment(s,'italy','cisalpine'),region(s,'cisalpine'),'zh'),/比较情报报告[\s\S]*只有同月观察、来源不同的报告/);
 s.militaryRecon[0].observationMonth=3;
 s.militaryRecon[0].arrivalMonth=4;
 reports=reconReports(s,'senate','cisalpine');
 assert.ok(reports.every(r=>r.disputed&&r.confidence==='disputed'),'same-month independent estimates that cannot overlap are conflicting');
 s.militaryRecon[0].min=8500;s.militaryRecon[0].max=9500;
 reports=reconReports(upgradeSave(JSON.parse(JSON.stringify(s))),'senate','cisalpine');
 assert.ok(reports.every(r=>r.corroborated&&!r.disputed&&r.confidence==='highly credible'),'same-month independent overlapping estimates corroborate after reload');
 s.militaryRecon.push({...base,source:'battle',month:3,observationYear:-49,observationMonth:3,arrivalMonth:4,min:16000,max:18000});
 reports=reconReports(s,'senate','cisalpine');
 assert.equal(reports.find(r=>r.source==='scouts').confidence,'disputed','a contradictory third source must not be hidden by a corroborating source');
});
test('a real conflicting probe and scout pair survives battle and is explained in both after-action languages',()=>{
 const s=newGrandGame('senate');
 army(s,'pompey').region='italiaN';s.reconSeed=7;
 assert.equal(probePositions(s,'italy','cisalpine').ok,true);
 assert.equal(sendScouts(s,'pompey','cisalpine').ok,true);
 s.month=2;advanceRecon(s);
 const before=reconReports(s,'senate','cisalpine');
 assert.deepEqual(before.map(report=>[report.source,report.min,report.max,report.confidence]),[
  ['scouts',1500,6500,'disputed'],['probe',10500,20500,'disputed']
 ]);
 assert.equal(assessment(s,'italy','cisalpine').risk,'high uncertainty');
 const restored=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.deepEqual(reconReports(restored,'senate','cisalpine').map(report=>report.confidence),['disputed','disputed']);
 for(const language of ['en','zh']){
  const briefing=intelligenceHtml(assessment(restored,'italy','cisalpine'),region(restored,'cisalpine'),language);
  assert.match(briefing,/<details class="intel-comparison" open>/);
  assert.match(briefing,language==='zh'?/互相矛盾/:/Conflicting/);
  assert.match(briefing,/1,500–6,500/);assert.match(briefing,/10,500–20,500/);
 }
 assert.equal(moveArmy(restored,'italy','cisalpine').ok,true);
 const snapshot=army(restored,'italy').attackIntel;
 assert.equal(snapshot.report.confidence,'disputed');
 assert.equal(snapshot.reports.length,2);
 assert.equal(moveArmy(s,'italy','cisalpine').ok,true);
 tick(s);
 assert.equal(s.battles?.length,1);
 const battle=s.battles[0],saved=upgradeSave(JSON.parse(JSON.stringify(s))).battles[0];
 assert.equal(battle.attackerWins,false);
 for(const [language,phrase] of [['en','same-month reports conflicted'],['zh','互相矛盾的同月报告']]){
  const review=afterActionHtml(saved,'senate',language);
  assert.match(review,new RegExp(phrase));
  assert.match(review,/1,500–6,500/);assert.match(review,/10,500–20,500/);
  assert.doesNotMatch(review,/7,200/,'the review must not disclose an exact hidden enemy count');
 }
});
test('an empty scout route does not masquerade as enemy presence in either language',()=>{
 const s=newGame('senate'),target=region(s,'cisalpine');s.month=5;
 s.militaryRecon=[
  {owner:'senate',armyId:'italy',regionId:target.id,source:'scouts',year:-49,month:5,observationYear:-49,observationMonth:4,min:0,max:500,positions:'no formation found on observed route'},
  {owner:'senate',armyId:'italy',regionId:target.id,source:'probe',year:-49,month:2,observationYear:-49,observationMonth:2,min:3000,max:5000,positions:'enemy formations suspected in theater'}
 ];
 const en=intelligenceHtml(assessment(s,'italy',target.id),target,'en');
 const zh=intelligenceHtml(assessment(s,'italy',target.id),target,'zh');
 assert.match(en,/<dt>Last reported presence<\/dt><dd>Cisalpine Gaul · 2\/49 BCE<\/dd>/);
 assert.match(zh,/<dt>最后目击地点<\/dt><dd>山南高卢 · 公元前49年2月<\/dd>/);
 const newerSighting=assessment(s,'italy',target.id);newerSighting.sighting={region:target.id,year:-49,month:3};
 assert.match(intelligenceHtml(newerSighting,target,'en'),/<dt>Last reported presence<\/dt><dd>Cisalpine Gaul · 3\/49 BCE<\/dd>/,'a later border sighting outranks an older positive probe');
 s.militaryRecon.pop();
 const noPresenceAssessment=assessment(s,'italy',target.id);
 assert.equal(noPresenceAssessment.risk,'high uncertainty','an unverified low estimate cannot make a missed army look safe');
 assert.match(intelligenceHtml(noPresenceAssessment,target,'en'),/<dt>Last reported presence<\/dt><dd>Cisalpine Gaul · 1\/49 BCE<\/dd>/,'the earlier border sighting remains dated');
 noPresenceAssessment.sighting=null;
 const noPresence=intelligenceHtml(noPresenceAssessment,target,'en');
 assert.match(noPresence,/<dt>Last reported presence<\/dt><dd>Unknown<\/dd>/);
 assert.match(noPresence,/<dt>Positions \/ misinformation<\/dt><dd>No formation found on observed route/);
});
test('probe has a real resource and readiness cost; delay lets AI advance',()=>{
 const s=newGame('senate'),food=s.factions.senate.food;
 const out=probePositions(s,'italy','cisalpine');assert.equal(out.ok,true);
 assert.equal(s.factions.senate.food,food-3);assert.ok(out.loss>=0);
 assert.equal(s.armies.find(a=>a.id==='italy').reconPending.kind,'probe');
 assert.equal(moveArmy(s,'italy','cisalpine').ok,false);
 const before=s.month;tick(s);assert.notEqual(s.month,before);
 assert.equal(s.armies.find(a=>a.id==='italy')?.reconPending,null);
 assert.equal(latestRecon(s,'senate','cisalpine').source,'probe');
});
test('amphibious attacks pay a combat readiness cost disclosed in the review',()=>{
 const land=newGame('caesar'),sea=structuredClone(land);
 const fight=(s,isSea)=>{const attacker=army(s,'xiii'),defender=army(s,'italy'),target=s.regions.find(r=>r.id==='italiaN');attacker.move={sea:isSea};resolveBattle(s,attacker,defender,target);return s.battles[0]};
 const ground=fight(land,false),landing=fight(sea,true);
 assert.ok(landing.attacker.power<ground.attacker.power);assert.ok(landing.landingFactor<1);
 assert.match(afterActionHtml(landing,'caesar','en'),/landing factor/);
 assert.match(afterActionHtml(landing,'caesar','zh'),/登陆战力系数/);
});

test('training and probe recovery survive reload and exclude competing field orders without extra charges',()=>{
 for(const order of ['training','probe']){
  const s=newGrandGame('senate'),id='italy',target='cisalpine';
  const first=order==='training'?trainArmy(s,id):probePositions(s,id,target);
  assert.ok(first.ok);
  const restored=upgradeSave(JSON.parse(JSON.stringify(s)));
  if(order==='probe')assert.equal(army(restored,id).reconPending.loss,first.loss);
  const friendly=adjacent(army(restored,id).region,restored).find(e=>!e.sea&&region(restored,e.to).owner==='senate');
  assert.ok(friendly);
  const before=JSON.stringify(restored);
  assert.equal(strategicRetreat(restored,id,friendly.to).ok,false);
  assert.equal(holdPosition(restored,id).ok,false);
  for(const action of [sendScouts,probePositions,delayAttack])assert.equal(action(restored,id,target).ok,false);
  assert.equal(requestReinforcements(restored,id).ok,false);
  assert.equal(trainArmy(restored,id).ok,false);
  assert.equal(JSON.stringify(restored),before);
  tick(restored);
  assert.ok(!army(restored,id).trainingRemaining&&!army(restored,id).reconPending);
 }
});

test('the council retains dissent even behind four same-month battle and scout reports',()=>{
 const s=newGrandGame('senate');
 const base={owner:'senate',armyId:'italy',regionId:'cisalpine',year:s.year,month:s.month,min:2000,max:4000,source:'battle',reliability:'high'};
 s.militaryRecon=[base,...Array.from({length:3},()=>({...base,source:'scouts'})),{...base,source:'probe',min:9500,max:14000}];
 const loaded=upgradeSave(JSON.parse(JSON.stringify(s)));
 const review=()=>assessment(loaded,'italy','cisalpine');
 const a=review();
 assert.equal(a.report.corroborated,true);
 assert.equal(a.report.confidence,'disputed');
 assert.equal(a.risk,'high uncertainty');
 assert.equal(a.reports.length,4);
 assert.equal(a.reports.at(-1).source,'probe');
 for(const lang of ['en','zh']){
  const text=intelligenceHtml(a,region(loaded,'cisalpine'),lang);
  assert.match(text,/9,500–14,000/);
  assert.match(text,lang==='zh'?/军议建议.*同月报告互相矛盾/:/War Council advice.*Reports from the same month conflict/);
  assert.match(text,lang==='zh'?/来源可靠度／互证.*互相矛盾/:/Reliability \/ corroboration.*Conflicting/);
 }
 army(loaded,'xiii').men=99;
 assert.deepEqual(review(),a);
 assert.ok(moveArmy(loaded,'italy','cisalpine').ok);
 const saved=upgradeSave(JSON.parse(JSON.stringify(loaded)));
 const snapshot=army(saved,'italy').attackIntel;
 assert.equal(snapshot.report.confidence,'disputed');
 assert.equal(snapshot.reports.at(-1).max,14000);
});
test('the adviser considers intelligence age at arrival without consulting undelivered estimates',()=>{
 const s=newGrandGame('senate');s.month=6;
 const base={owner:'senate',armyId:'italy',regionId:'cisalpine',year:s.year,month:1,min:2000,max:4000,source:'battle'};
 s.militaryRecon=[base,{...base,arrivalMonth:7,source:'probe',min:10500,max:13000}];
 const near=assessment(s,'italy','cisalpine',{months:1}),far=assessment(s,'italy','cisalpine',{months:2});
 assert.equal(near.risk,'uncertain');
 assert.equal(far.risk,'high uncertainty');
 assert.equal(far.reports.length,1);
 for(const lang of ['en','zh']){
  const text=intelligenceHtml(far,region(s,'cisalpine'),lang);
  assert.match(text,lang==='zh'?/抵达时这份情报将过时/:/outdated on arrival/);
  assert.doesNotMatch(text,/10,500|13,000/);
 }
});

test('a broad lead cannot hide a split between two other sources from briefing or battle review',()=>{
 const base=newGrandGame('senate');
 const wide={owner:'senate',armyId:'italy',regionId:'cisalpine',year:base.year,month:1,min:1000,max:15000,source:'battle'};
 const low={...wide,min:1500,max:3500,source:'scouts'};
 const high={...wide,min:9500,max:12000,source:'probe'};
 for(const pair of [[low,high],[high,low]]){
  const s=structuredClone(base);
  s.militaryRecon=[wide,...[1,2,3].map(()=>({...wide})),...pair];
  const a=assessment(s,'italy','cisalpine');
  assert.equal(a.report.corroborated,true);
  assert.equal(a.report.confidence,'disputed');
  assert.equal(a.risk,'high uncertainty');
  assert.equal(a.reports.length,4);
  assert.ok(a.reports.some(r=>r.min===1500)&&a.reports.some(r=>r.min===9500));
  assert.ok(moveArmy(s,'italy','cisalpine').ok);
  tick(s);
  const battle=upgradeSave(JSON.parse(JSON.stringify(s))).battles[0];
  for(const lang of ['zh','en']){
   const text=afterActionHtml(battle,'senate',lang);
   assert.match(text,/1,500–3,500/);
   assert.match(text,/9,500–12,000/);
   assert.doesNotMatch(text,/7,200/);
  }
 }
 for(const edit of [{arrivalMonth:2},{owner:'caesar'},{regionId:'roma'},{source:'scouts'},{min:null,max:null}]){
  base.militaryRecon=[wide,low,{...high,...edit}];
  assert.equal(latestRecon(base,'senate','cisalpine').confidence,'confirmed');
 }
});

test('field summaries avoid repeated labels and translate opposing marches',()=>{
 const report={year:-49,month:1,age:1,source:'scouts',positions:'positions unconfirmed'};
 assert.match(reconSummaryHtml(report,'en'),/Positions unconfirmed/);
 assert.doesNotMatch(reconSummaryHtml(report,'en'),/Positions Positions/);
 assert.doesNotMatch(reconSummaryHtml(report,'zh'),/\u90e8\u7f72\s*\u90e8\u7f72/);
 const clash={...report,source:'battle',positions:'opposing march'};
 assert.match(reconSummaryHtml(clash,'zh'),/\u8fce\u9762\u906d\u9047\u654c\u519b/);
 assert.match(reconSummaryHtml(clash,'en'),/Opposing march/);
});
