import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,upgradeSave,tick} from '../engine.js';
import {sendScouts} from '../reconnaissance.js';
import {evaluateAchievements,endCampaign,revealedAchievements} from '../achievement-system.js';
import {normalizeProfile,recordCampaign,importProfile,exportProfile} from '../legacy/legacy-core.js';
import {achievementMuseumHtml} from '../legacy/archive-ui.js';

const dispatch={owner:'caesar',source:'scouts',regionId:'italiaN',year:-49,month:1,arrivalYear:-49,arrivalMonth:3};
const reload=s=>upgradeSave(JSON.parse(JSON.stringify(s)));

test('undelivered, invalid, foreign and pre-campaign reports never earn a reconnaissance award',()=>{
 const s=newGrandGame('caesar'),profile=normalizeProfile({});
 s.militaryRecon=[dispatch,{...dispatch,arrivalMonth:0},{...dispatch,arrivalMonth:1,observationMonth:2},
  {...dispatch,owner:'senate',arrivalMonth:1},{...dispatch,year:-50,arrivalYear:-50},
  {...dispatch,source:'battle',arrivalMonth:1}];
 s.regions.find(r=>r.id==='cisalpine').inscriptions=[{owner:'caesar',text:'LEGIO XIII',year:-49,month:1}];
 const saved=reload(s);
 endCampaign(saved,'retired');
 assert.deepEqual(recordCampaign(profile,saved),[]);
 assert.equal(profile.coins,150);
 const copy=importProfile(exportProfile(profile));
 for(const lang of ['en','zh']){
  const html=achievementMuseumHtml(copy,lang);
  assert.match(html,/LEGIO XIII/);
  assert.doesNotMatch(html,/Eyes Across|边境之眼|Legendary|传奇|Laurel Coins claimed/);
  assert.doesNotMatch(achievementMuseumHtml(copy,lang,'coins'),/LEGIO XIII/);
 }
});

test('earliest delivery survives delayed evaluation, continued victory, settlement and profile round trip',()=>{
 const s=newGrandGame('caesar'),p=normalizeProfile({});
 s.startYear=-1;s.startMonth=12;s.year=1;s.month=4;
 const early={...dispatch,year:-1,month:12,arrivalYear:1,arrivalMonth:1};
 s.militaryRecon=[{...early,source:'probe',arrivalMonth:2},early];
 s.battles=[{attacker:{owner:'egypt'},defender:{owner:'parthia'}},{attacker:{owner:'senate'},defender:{owner:'caesar'}}];
 s.victory=true;
 evaluateAchievements(s);
 assert.equal(s.achievementState.completed.victory.evidence.battles,1);
 assert.equal(s.achievementState.completed['first-recon'].turn,1);
 assert.deepEqual(revealedAchievements(s),[]);
 assert.deepEqual(recordCampaign(p,s),[]);
 const ended=reload(s);
 endCampaign(ended,'victory');
 assert.ok(recordCampaign(p,ended).includes('first-recon'));
 const copy=importProfile(exportProfile(p));
 assert.match(achievementMuseumHtml(copy,'en'),/Scouts · Ariminum · Observed 12\/1 BCE · Delivered 1\/1 CE/);
 assert.match(achievementMuseumHtml(copy,'zh'),/斥候.*观察日期 公元前1年12月.*送达日期 公元1年1月/);
 const before=copy.coins;
 assert.deepEqual(recordCampaign(copy,reload(ended)),[]);
 assert.equal(copy.coins,before);
 assert.equal(copy.achievements.filter(a=>a.id==='first-recon'&&a.coins===75).length,1);
});

test('a real dispatch remains private through a save before the scout returns',()=>{
 let s=newGrandGame('senate');
 assert.ok(sendScouts(s,'italy','cisalpine').ok);
 s=reload(s);
 assert.ok(!evaluateAchievements(s).completed['first-recon']);
 tick(s);
 const award=s.achievementState.completed['first-recon'];
 assert.equal(award.evidence.method,'scouts');
 assert.equal(award.evidence.regionId,'cisalpine');
 assert.equal(award.evidence.observationMonth,1);
 assert.equal(award.month,2);
 assert.deepEqual(revealedAchievements(s),[]);
});
