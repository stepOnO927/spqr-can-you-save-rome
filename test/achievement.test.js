import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,tick,upgradeSave} from '../engine.js';
import {ACHIEVEMENTS,achievementDefinition,evaluateAchievements,endCampaign,revealedAchievements} from '../achievement-system.js';
import {normalizeProfile,recordCampaign,createScenario} from '../legacy/legacy-core.js';
import {campaignEndingHtml} from '../achievement-ui.js';
import {archivePanelHtml} from '../legacy/archive-ui.js';
import {objectiveDefinitions,eventText} from '../campaign-reports.js';

const profile=()=>normalizeProfile(null);
test('achievements and ending records cross 1 BCE to 1 CE without a year zero',()=>{
 const s=newGrandGame('senate'),p=profile();s.startYear=-1;s.startMonth=12;s.year=-1;s.month=12;
 evaluateAchievements(s);
 assert.equal(s.achievementState.completed['survive:12'],undefined);
 s.year=1;s.month=1;s.militaryRecon=[{owner:'senate',source:'scouts'}];
 s.campaignEvents=[{type:'warContribution',year:1,month:1,regions:1,income:2}];
 evaluateAchievements(s);
 assert.equal(s.achievementState.completed['survive:12'],undefined,'one real month must not award a year of survival');
 assert.deepEqual({year:s.achievementState.completed['first-recon'].year,month:s.achievementState.completed['first-recon'].month,turn:s.achievementState.completed['first-recon'].turn},{year:1,month:1,turn:1});
 assert.deepEqual(revealedAchievements(s),[]);
 endCampaign(s,'retired');
 assert.equal(s.achievementState.summary.duration,1);
 const en=campaignEndingHtml(s,'en'),zh=campaignEndingHtml(s,'zh');
 assert.match(en,/Hidden · 1\/1 CE/);assert.match(en,/REVIEW CHRONICLE/);assert.match(en,/1\/1 CE/);
 assert.match(zh,/隐藏 · 公元1年1月/);assert.match(zh,/公元1年1月/);
 assert.doesNotMatch(en,/1\/1 BCE/);assert.doesNotMatch(zh,/公元前1年1月/);
 const scout={type:'scoutReturn',regionId:'roma',observationYear:1,observationMonth:1,reportConfidence:'unverified'};
 assert.match(eventText(s,scout,'en').description,/Observed 1\/1 CE/);
 assert.match(eventText(s,scout,'zh').description,/观察于公元1年1月/);
 const earned=recordCampaign(p,upgradeSave(structuredClone(s)));
 assert.ok(earned.includes('first-recon'));assert.ok(!earned.includes('survive:12'));const coins=p.coins;
 assert.deepEqual(recordCampaign(p,upgradeSave(structuredClone(s))),[]);assert.equal(p.coins,coins);
 const archiveEn=archivePanelHtml(p,'en'),archiveZh=archivePanelHtml(p,'zh');
 assert.match(archiveEn,/1 CE · month 1/);assert.match(archiveZh,/公元1年1月/);assert.doesNotMatch(archiveZh,/公元后|公元前1年1月/);
});
test('different completed objectives reveal distinct bilingual stories only after ending',()=>{
 const s=newGrandGame('caesar'),p=profile();s.year=-48;s.month=1;
 for(const goal of ['frontier','rome','field'])s.objectiveProgress[goal]={status:'completed',changedTurn:1};
 evaluateAchievements(s);
 assert.deepEqual(revealedAchievements(s),[]);
 assert.equal(campaignEndingHtml(s,'en'),'');
 endCampaign(s,'retired');
 const en=campaignEndingHtml(s,'en'),zh=campaignEndingHtml(s,'zh');
 for(const goal of ['frontier','rome','field']){
  const definition=achievementDefinition(`objective:${goal}`);
  assert.ok(en.includes(definition.name[0]));
  assert.ok(zh.includes(definition.name[1]));
 }
 assert.doesNotMatch(en,/A Campaign Objective/);
 assert.deepEqual(recordCampaign(p,s).filter(id=>id.startsWith('objective:')).sort(),['objective:field','objective:frontier','objective:rome']);
 const coins=p.coins;assert.deepEqual(recordCampaign(p,upgradeSave(structuredClone(s))),[]);assert.equal(p.coins,coins);
});
test('unfinished campaigns keep all achievement details and Laurel Coins private',()=>{
 const s=newGrandGame('senate'),p=profile();s.year=-48;s.month=1;evaluateAchievements(s);
 assert.ok(s.achievementState.completed['survive:12']);assert.deepEqual(revealedAchievements(s),[]);assert.equal(campaignEndingHtml(s,'en'),'');assert.equal(campaignEndingHtml(s,'zh'),'');assert.deepEqual(recordCampaign(p,s),[]);assert.equal(p.coins,150);assert.deepEqual(p.achievements,[]);
});
test('independent kingdoms earn delayed milestones and keep their own archive identity',()=>{
 const s=newGrandGame('egypt'),p=profile();
 assert.deepEqual(objectiveDefinitions(s).map(g=>g.id),['home','field']);
 assert.equal(objectiveDefinitions(s)[0].regionId,'egypt');
 assert.doesNotMatch(objectiveDefinitions(s).map(g=>g.en).join(' '),/northern Italy|Latium/i);
 s.year=-48;s.month=1;evaluateAchievements(s);
 assert.ok(s.achievementState.completed['survive:12']);
 assert.deepEqual(revealedAchievements(s),[]);
 assert.equal(recordCampaign(p,s).length,0);
 assert.equal(p.coins,150);
 assert.equal(endCampaign(s,'retired').ok,true);
 assert.deepEqual(recordCampaign(p,s),['survive:12']);
 assert.equal(p.coins,210);
 assert.equal(p.archive[0].faction,'egypt');
 assert.match(campaignEndingHtml(s,'en'),/Independent campaign concluded/);
 assert.match(campaignEndingHtml(s,'zh'),/独立势力战役结束/);
 const restored=upgradeSave(structuredClone(s));
 assert.deepEqual(recordCampaign(p,restored),[]);
 assert.equal(p.coins,210);
 assert.equal(p.archive.length,1);
 assert.equal(p.achievements.some(a=>a.id==='victory'),false);
});
test('a military victory remains silent while play continues, then reveals once on ending',()=>{
 const s=newGrandGame('caesar'),p=profile();s.victory=true;evaluateAchievements(s);assert.deepEqual(recordCampaign(p,s),[]);const month=s.month;tick(s);assert.notEqual(s.month,month);assert.equal(s.achievementState.finalized,false);assert.deepEqual(revealedAchievements(s),[]);
 assert.equal(endCampaign(s,'retired').ok,true);assert.equal(s.achievementState.result,'victory');const done=recordCampaign(p,s);assert.ok(done.includes('victory'));assert.equal(recordCampaign(p,s).length,0);assert.equal(endCampaign(s,'retired').ok,false);assert.match(campaignEndingHtml(s,'zh'),/执掌历史/);assert.match(campaignEndingHtml(s,'en'),/History in Your Hands/);
});
test('a victorious command that later collapses receives a truthful defeat ending',()=>{
 const s=newGrandGame('caesar'),p=profile();
 s.campaignOutcome={kind:'military',winner:'caesar',loser:'senate',year:-48,month:1,basis:'field-collapse'};
 s.victory=true;s.wars=[];evaluateAchievements(s);
 assert.deepEqual(revealedAchievements(s),[]);
 for(const territory of s.regions)if(territory.owner==='caesar')territory.owner='rebels';
 s.armies=s.armies.filter(unit=>unit.owner!=='caesar');
 tick(s);
 assert.equal(s.achievementState.result,'defeat');
 assert.equal(s.achievementState.summary.winner,null);
 assert.equal(s.achievementState.summary.method,'post-victory-collapse');
 assert.equal(s.achievementState.summary.civilWarOutcome.winner,'caesar');
 const en=campaignEndingHtml(s,'en'),zh=campaignEndingHtml(s,'zh');
 assert.match(en,/Defeat/);assert.match(en,/Post-victory collapse/);
 assert.match(en,/won the Roman civil war earlier/);assert.match(en,/Roman civil war: Caesar prevailed/);
 assert.doesNotMatch(en,/Outcome: Military victory/);
 assert.match(zh,/战败/);assert.match(zh,/胜后覆灭/);assert.match(zh,/此前赢得罗马内战/);
 const awards=recordCampaign(p,s),coins=p.coins;
 assert.ok(awards.includes('victory'),'the earlier civil-war milestone remains earned');
 assert.equal(p.archive[0].result,'defeat');assert.equal(p.triumphs.length,0);
 assert.ok(!p.titles.includes('Caesarian Victor'));
 assert.equal(normalizeProfile(structuredClone(p)).triumphs.length,0,'a milestone award must not become a final triumph on profile reload');
 const stale=structuredClone(p);stale.triumphs.push({id:s.legacyRunId,faction:'caesar',year:s.year,month:s.month});
 assert.equal(normalizeProfile(stale).triumphs.length,0,'an older contradictory triumph is repaired from its archived ending');
 assert.deepEqual(recordCampaign(p,upgradeSave(structuredClone(s))),[]);assert.equal(p.coins,coins);
 const old=structuredClone(s);old.achievementState.summary.winner='caesar';old.achievementState.summary.method='military';old.achievementState.summary.civilWarOutcome=null;
 const migrated=upgradeSave(old);
 assert.equal(migrated.achievementState.summary.method,'post-victory-collapse');
 assert.equal(migrated.achievementState.summary.civilWarOutcome.winner,'caesar');
 assert.deepEqual(recordCampaign(p,migrated),[]);assert.equal(p.coins,coins);
});
test('formal ending cannot turn an extinct post-victory command into a victory',()=>{
 const s=newGrandGame('senate');s.campaignOutcome={kind:'military',winner:'senate',loser:'caesar',year:s.year,month:s.month};s.victory=true;
 for(const territory of s.regions)if(territory.owner==='senate')territory.owner='rebels';
 s.armies=s.armies.filter(unit=>unit.owner!=='senate');
 const ended=endCampaign(s,'retired');
 assert.equal(ended.state.result,'defeat');
 assert.equal(ended.state.summary.method,'post-victory-collapse');
 assert.equal(ended.state.summary.civilWarOutcome.winner,'senate');
});
test('a terminal defeat finalizes without a victory award',()=>{
 const s=newGrandGame('senate'),p=profile();s.terminalResult='defeat';tick(s);assert.equal(s.achievementState.finalized,true);assert.equal(s.achievementState.result,'defeat');assert.equal(s.achievementState.completed.victory,undefined);recordCampaign(p,s);assert.equal(p.achievements.some(a=>a.id==='victory'),false);
});
test('military defeat explains observed shortages without presenting them as a certain cause',()=>{
 const s=newGrandGame('caesar');s.factions.caesar.food=-100;s.factions.caesar.treasury=-100;
 for(const r of s.regions)if(r.owner==='caesar')r.owner='senate';
 s.campaignOutcome={kind:'military',winner:'senate',loser:'caesar',basis:'collapse'};
 assert.equal(endCampaign(s,'defeat').ok,true);
 const en=campaignEndingHtml(s,'en'),zh=campaignEndingHtml(s,'zh');
 assert.match(en,/lost all territory/);assert.match(en,/Final food -100/);assert.match(en,/Final treasury -100/);assert.match(en,/None of these choices guarantees victory/);
 assert.match(zh,/失去全部领土/);assert.match(zh,/终局存粮 -100/);assert.match(zh,/终局国库 -100/);assert.match(zh,/不能保证胜利/);
});
test('defeat review explains a positive battle record without claiming the rival won the war of battles',()=>{
 const s=newGrandGame('caesar');
 s.battles=[true,true,true,false].map((won,i)=>({region:'roma',attacker:{owner:'caesar'},defender:{owner:'senate'},attackerWins:won,lossA:100+i,lossD:80+i}));
 s.campaignOutcome={kind:'military',winner:'senate',loser:'caesar',basis:'territorial-rout',enemyFieldStrength:3130,enemyTerritories:6};
 assert.equal(endCampaign(s,'defeat').ok,true);
 for(const [lang,expected,misleading] of [['en','You won 3 battles and lost 1','rival held its decisive objective and won battles'],['zh','你赢得了 3 场战斗，输掉 1 场','对方控制决定性目标并赢得战斗']]){
  const html=campaignEndingHtml(upgradeSave(structuredClone(s)),lang);
  assert.ok(html.includes(expected));assert.ok(!html.includes(misleading));
 }
});
test('older defeat saves without an outcome basis still receive a factual final review',()=>{
 const s=newGrandGame('senate');s.factions.senate.food=-8;s.factions.senate.treasury=-3;
 assert.equal(endCampaign(s,'defeat').ok,true);
 assert.match(campaignEndingHtml(s,'en'),/This save has no more detailed result basis/);
 assert.match(campaignEndingHtml(s,'zh'),/没有记录更详细的终局判定依据/);
});
test('formally ending a wiped-out command records defeat',()=>{
 const s=newGrandGame('senate');for(const r of s.regions)if(r.owner==='senate')r.owner='caesar';s.armies=s.armies.filter(a=>a.owner!=='senate');const done=endCampaign(s,'retired');assert.equal(done.ok,true);assert.equal(done.state.result,'defeat');assert.equal(revealedAchievements(s).some(a=>a.id==='victory'),false)
});
test('a command without territory or troops ends in defeat on the next turn',()=>{
 const s=newGrandGame('senate');for(const r of s.regions)if(r.owner==='senate')r.owner='caesar';s.armies=s.armies.filter(a=>a.owner!=='senate');tick(s);assert.equal(s.terminalResult,'defeat');assert.equal(s.achievementState.finalized,true);assert.equal(s.achievementState.result,'defeat');
});
test('legacy imports gain a stable campaign key while new campaigns remain distinct',()=>{
 const first=newGrandGame('senate'),second=newGrandGame('senate');assert.notEqual(first.legacyRunId,second.legacyRunId);
 const older=structuredClone(first);delete older.legacyRunId;const a=upgradeSave(structuredClone(older)),b=upgradeSave(structuredClone(older));assert.equal(a.legacyRunId,b.legacyRunId);assert.equal(upgradeSave(structuredClone(a)).legacyRunId,a.legacyRunId);
});
test('voluntary endings preserve dated evidence through saves without duplicate claims',()=>{
 const s=newGrandGame('senate'),p=profile();s.year=-48;s.month=1;evaluateAchievements(s);const evidence=structuredClone(s.achievementState.completed['survive:12']);endCampaign(s,'retired');recordCampaign(p,s);const coins=p.coins;const restored=upgradeSave(structuredClone(s));assert.deepEqual(restored.achievementState.completed['survive:12'],evidence);assert.equal(restored.achievementState.result,'retired');assert.equal(recordCampaign(p,restored).length,0);assert.equal(p.coins,coins);assert.equal(tick(restored).month,1);
});
test('hidden and legendary entries have no active campaign representation',()=>{
 assert.deepEqual(new Set(ACHIEVEMENTS.map(a=>a.category)),new Set(['ordinary','hidden','legendary']));const s=newGrandGame('senate');s.victory=true;evaluateAchievements(s);assert.equal(campaignEndingHtml(s,'en'),'');assert.equal(revealedAchievements(s).length,0)
});

test('inherited Senate territory cannot fund repeated immediate retirements or a single empty turn',()=>{
 const p=profile(),balance=p.coins;
 for(const make of [()=>newGrandGame('senate'),()=>createScenario('scenario-rubicon',newGrandGame)]){
  for(const months of [0,0,1]){
   const s=make();
   assert.ok(s.regions.filter(r=>r.owner===s.player).length>=40);
   evaluateAchievements(s);
   if(months)tick(s);
   const loaded=upgradeSave(JSON.parse(JSON.stringify(s)));
   endCampaign(loaded);
   assert.deepEqual(revealedAchievements(loaded),[]);
   assert.deepEqual(recordCampaign(p,loaded),[]);
   assert.deepEqual(recordCampaign(p,upgradeSave(structuredClone(loaded))),[]);
   assert.equal(p.coins,balance);
  }
 }
 assert.deepEqual(p.achievements,[]);
 assert.ok(!p.collectibles.includes('captured-standard'));
});

test('Forty Standards is private until settlement and can be earned by capture or a year of holding territory',()=>{
 for(const capture of [true,false]){
  const s=newGrandGame('senate'),p=profile();
  s.month=capture?2:12;
  s.campaignEvents=[{type:'control',regionId:'italiaN',newOwner:'caesar',previousOwner:'senate'}];
  assert.equal(evaluateAchievements(s).completed['control:40'],undefined);
  if(capture){
   const r=s.regions.find(r=>r.owner==='caesar');
   r.owner='senate';
   s.campaignEvents.unshift({type:'control',regionId:r.id,previousOwner:'caesar',newOwner:'senate',year:s.year,month:s.month});
  }else{s.year++;s.month=1}
  const original=structuredClone(evaluateAchievements(s).completed['control:40']);
  assert.equal(original.turn,capture?1:12);
  assert.deepEqual(revealedAchievements(s),[]);
  const loaded=upgradeSave(JSON.parse(JSON.stringify(s)));
  loaded.month++;
  endCampaign(loaded);
  assert.deepEqual(loaded.achievementState.completed['control:40'],original);
  assert.ok(recordCampaign(p,loaded).includes('control:40'));
  assert.equal(p.achievements.find(a=>a.id==='control:40').coins,120);
  assert.deepEqual(recordCampaign(p,loaded),[]);
 }
});
