import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,region,upgradeSave} from '../engine.js';
import {advanceDevelopment,startConstruction} from '../development.js';
import {endCampaign,evaluateAchievements} from '../achievement-system.js';
import {normalizeProfile,recordCampaign,exportProfile,importProfile,PROFILE_FILE_BYTES} from '../legacy/legacy-core.js';
import {stoneGalleryHtml} from '../legacy/archive-ui.js';

function inscribe(){
 const s=newGrandGame('senate');
 s.development.senate.knownMaterial.push('stone-inscription');
 s.development.senate.materials.stone=10;
 assert.ok(startConstruction(s,'senate','roma','monument','ROMA <b> & SPQR').ok);
 for(let i=0;i<4;i++)advanceDevelopment(s);
 return upgradeSave(JSON.parse(JSON.stringify(s)));
}
test('a continued victory keeps the inscription private until the formal ending, even after capture',()=>{
 const p=normalizeProfile({}),s=inscribe();
 region(s,'roma').owner='caesar';
 region(s,'cisalpine').inscriptions=[{owner:'caesar',text:'foreign',year:-49,month:1}];
 s.victory=true;evaluateAchievements(s);
 assert.deepEqual(recordCampaign(p,s),[]);
 assert.equal(stoneGalleryHtml(p,'en'),'');
 endCampaign(s,'retired');recordCampaign(p,s);
 const after=importProfile(exportProfile(p));
 const balance=after.coins;
 recordCampaign(after,s);
 assert.equal(after.coins,balance);
 assert.equal(after.museumStones.length,1);
 for(const lang of ['zh','en']){
  const html=stoneGalleryHtml(after,lang);
  assert.match(html,lang==='zh'?/战役铭文拓本.*元老院/:/Campaign inscription rubbings.*Senate/);
  assert.match(html,/ROMA &lt;b&gt; &amp; SPQR/);
  assert.doesNotMatch(html,/foreign|<b>/);
 }
 delete after.museumStones;delete after.archive[0].stonesRecorded;
 recordCampaign(after,s);
 assert.deepEqual(after.museumStones,p.museumStones);
 assert.equal(after.coins,balance);
});
test('same-date replays cannot add a new award or replace a rubbing',()=>{
 const s=inscribe(),p=normalizeProfile({}),alternative=structuredClone(s);
 endCampaign(s,'defeat');recordCampaign(p,s);
 const original=structuredClone(p);
 region(alternative,'roma').inscriptions[0].text='replacement';
 alternative.militaryRecon=[{owner:'senate',source:'scouts'}];
 endCampaign(alternative,'defeat');
 assert.ok(alternative.achievementState.completed['first-recon']);
 assert.deepEqual(recordCampaign(p,alternative),[]);
 assert.deepEqual(p,original);
});
test('a settled run cannot award anything after rolling out of a full archive',()=>{
 const s=inscribe(),p=normalizeProfile({}),later=structuredClone(s);
 endCampaign(s,'retired');recordCampaign(p,s);
 const next=newGrandGame('egypt');endCampaign(next,'retired');
 for(let i=0;i<50;i++){next.legacyRunId='other-'+i;recordCampaign(p,next)}
 const loaded=importProfile(exportProfile(p));
 assert.equal(loaded.archive.length,50);
 assert.ok(!loaded.archive.some(a=>a.id===s.legacyRunId));
 assert.equal(loaded.museumStones.length,1);
 later.year=-45;later.victory=true;endCampaign(later,'victory');
 const before=structuredClone(loaded);
 assert.deepEqual(recordCampaign(loaded,later),[]);
 assert.deepEqual(loaded,before);
});
test('expanded city backups round-trip both compact and earlier indented records',()=>{
 const s=newGrandGame('egypt'),p=normalizeProfile({purchases:['archive-capacity']});
 s.battles=Array.from({length:80},()=>({region:'roma',year:-49,month:1,attacker:{owner:'egypt',commander:['Cleopatra','克娄巴特拉']},defender:{owner:'senate'},lossA:300,attackerWins:true}));
 endCampaign(s,'retired');
 for(let i=0;i<100;i++){s.legacyRunId='expanded-'+i;recordCampaign(p,s)}
 const compact=exportProfile(p),old=JSON.stringify(JSON.parse(compact),null,2);
 assert.ok(old.length>2_000_000);
 assert.ok(compact.length<old.length);
 for(const file of [old,compact])assert.deepEqual(importProfile(file).archive,p.archive);
 assert.throws(()=>importProfile(compact+' '.repeat(PROFILE_FILE_BYTES)));
});
