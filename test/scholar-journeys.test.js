import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,upgradeSave,tick} from '../engine.js?v=world-main-merge-1';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {previewPersonTravel,startPersonTravel,advancePersonalDiplomacy} from '../personal-diplomacy.js?v=world-main-merge-1';
import {localDiscoveryLevel} from '../local-discovery.js?v=world-main-merge-1';
import {setBorderPolicy} from '../border-access.js?v=world-main-merge-1';
import {validPlayableCampaign} from '../local-campaign-save.js';
import {inspectState} from '../inspector-diagnostics.js?v=world-main-merge-1';

const campaign=()=>configureStartingDifficulty(newGame('senate'),'expert',false,{localSeed:1});
function advanceMonths(s,months){for(let i=0;i<months;i++){if(++s.month>12){s.month=1;s.year++}advancePersonalDiplomacy(s)}}

test('a real scholar pays for travel and a two-month stay, then surveys only one local site',()=>{
 let s=campaign(),sites=s.regions.find(r=>r.id==='numidia').localEntities;
 assert.equal(previewPersonTravel(s,'cato','numidia',{purpose:'scholarly'}).reason,'scholar');
 const ordinary=previewPersonTravel(s,'cicero','numidia'),plan=previewPersonTravel(s,'cicero','numidia',{purpose:'scholarly'});
 assert.equal(plan.ok,true);assert.equal(plan.cost,ordinary.cost+6);assert.equal(plan.months,ordinary.months+2);
 const treasury=s.factions.senate.treasury;
 assert.equal(startPersonTravel(s,'cicero','numidia',{purpose:'scholarly'}).ok,true);
 assert.equal(s.factions.senate.treasury,treasury-plan.cost);
 s=upgradeSave(structuredClone(s));assert.equal(validPlayableCampaign(s),true);
 advanceMonths(s,plan.months-2);
 assert.equal(s.world.characters.cicero.location,'numidia');assert.equal(s.world.characters.cicero.travel.studyRemaining,2);
 assert.equal(sites.filter(site=>localDiscoveryLevel(s,'senate',site.id)>=4).length,0);
 advanceMonths(s,1);s=upgradeSave(structuredClone(s));assert.equal(s.world.characters.cicero.travel.studyRemaining,1);
 advanceMonths(s,1);
 assert.equal(s.world.characters.cicero.travel,undefined);
 const surveyed=sites.filter(site=>localDiscoveryLevel(s,'senate',site.id)>=4);
 assert.equal(surveyed.length,1);assert.equal(s.localDiscovery.senate[surveyed[0].id].source,'scholar_journey');
 assert.equal(validPlayableCampaign(s),true);
});

test('ordinary civilian passage yields at most one local lead, not a full survey',()=>{
 const s=campaign(),sites=s.regions.find(r=>r.id==='numidia').localEntities;
 const before=Object.fromEntries(sites.map(site=>[site.id,localDiscoveryLevel(s,'senate',site.id)]));
 const plan=startPersonTravel(s,'cicero','numidia');assert.equal(plan.ok,true);
 advanceMonths(s,plan.months);
 const changed=sites.filter(site=>localDiscoveryLevel(s,'senate',site.id)>before[site.id]);
 assert.ok(changed.length<=1);
 assert.equal(sites.filter(site=>localDiscoveryLevel(s,'senate',site.id)>=4).length,0);
});

test('a newly closed destination denies a scholar entry and reveals no local sites',()=>{
 const s=campaign(),sites=s.regions.find(r=>r.id==='numidia').localEntities;
 const before=Object.fromEntries(sites.map(site=>[site.id,localDiscoveryLevel(s,'senate',site.id)]));
 const plan=startPersonTravel(s,'cicero','numidia',{purpose:'scholarly'});assert.equal(plan.ok,true);
 s.regions.find(r=>r.id==='numidia').owner='egypt';setBorderPolicy(s,'egypt','civilian','closed');
 advanceMonths(s,plan.months);
 assert.equal(s.world.characters.cicero.travel,undefined);
 assert.notEqual(s.world.characters.cicero.location,'numidia');
 assert.equal(s.controlKnowledge.senate.numidia.owner,'egypt');
 for(const site of sites)assert.equal(localDiscoveryLevel(s,'senate',site.id),before[site.id]);
});

test('loss of civilian access during the study stops further surveying',()=>{
 const s=campaign(),sites=s.regions.find(r=>r.id==='numidia').localEntities;
 const plan=startPersonTravel(s,'cicero','numidia',{purpose:'scholarly'});assert.equal(plan.ok,true);
 advanceMonths(s,plan.months-2);
 assert.equal(s.world.characters.cicero.travel.studyRemaining,2);
 assert.equal(setBorderPolicy(s,'numidia','civilian','closed').ok,true);
 advanceMonths(s,2);
 assert.equal(s.world.characters.cicero.travel,undefined);
 assert.equal(sites.filter(site=>s.localDiscovery.senate[site.id]?.source==='scholar_journey').length,0);
});

test('an unreported controller does not change a personal route preview',()=>{
 const a=campaign(),b=structuredClone(a);
 delete a.controlKnowledge.senate.numidia;delete b.controlKnowledge.senate.numidia;
 b.regions.find(r=>r.id==='numidia').owner='egypt';setBorderPolicy(b,'egypt','civilian','closed');
 assert.deepEqual(previewPersonTravel(a,'cicero','numidia',{purpose:'scholarly'}),previewPersonTravel(b,'cicero','numidia',{purpose:'scholarly'}));
});

test('save import and Inspector reject malformed scholarly travel without changing older journeys',()=>{
 const s=campaign();assert.equal(startPersonTravel(s,'cicero','numidia',{purpose:'scholarly'}).ok,true);
 assert.equal(validPlayableCampaign(s),true);
 s.world.characters.cicero.travel.studyRemaining=999;
 assert.equal(validPlayableCampaign(s),false);
 assert.ok(inspectState(s).some(item=>item.code==='invalid-scholar-journey'));
 const old=campaign();assert.equal(startPersonTravel(old,'cicero','numidia').ok,true);
 assert.equal(validPlayableCampaign(upgradeSave(structuredClone(old))),true);
});

test('ordinary campaign turns complete a saved scholarly journey',()=>{
 let s=campaign();const plan=startPersonTravel(s,'cicero','numidia',{purpose:'scholarly'});assert.equal(plan.ok,true);
 for(let i=0;i<plan.months;i++){
  if(i===3)s=upgradeSave(structuredClone(s));
  tick(s);
 }
 assert.equal(s.world.characters.cicero.travel,undefined);
 assert.equal(s.world.characters.cicero.location,'numidia');
 assert.equal(s.regions.find(r=>r.id==='numidia').localEntities.filter(site=>s.localDiscovery.senate[site.id]?.source==='scholar_journey').length,1);
});
