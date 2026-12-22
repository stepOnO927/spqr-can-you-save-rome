import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,upgradeSave,tick} from '../engine.js?v=world-main-merge-1';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {quoteLocalGuide,requestLocalGuide,advanceLocalGuides} from '../local-guides.js';
import {localDiscoveryLevel} from '../local-discovery.js?v=world-main-merge-1';
import {setBorderPolicy} from '../border-access.js?v=world-main-merge-1';
import {validPlayableCampaign} from '../local-campaign-save.js';
import {inspectState} from '../inspector-diagnostics.js?v=world-main-merge-1';

const campaign=()=>configureStartingDifficulty(newGame('senate'),'expert',false,{localSeed:1});
const numidia=s=>s.regions.find(region=>region.id==='numidia');

test('a controlled local guide costs treasury and discovers at most one limited lead after travel',()=>{
 let s=campaign(),sites=numidia(s).localEntities;
 const before=Object.fromEntries(sites.map(site=>[site.id,localDiscoveryLevel(s,'senate',site.id)]));
 const quote=quoteLocalGuide(s,'utica','numidia');assert.equal(quote.ok,true);
 const treasury=s.factions.senate.treasury;
 assert.equal(requestLocalGuide(s,'utica','numidia').ok,true);
 assert.equal(s.factions.senate.treasury,treasury-quote.cost);
 assert.equal(quoteLocalGuide(s,'utica','numidia').reason,'pending');
 s=upgradeSave(structuredClone(s));assert.equal(validPlayableCampaign(s),true);
 for(let i=0;i<quote.months-1;i++){
  tick(s);
  assert.deepEqual(Object.fromEntries(sites.map(site=>[site.id,localDiscoveryLevel(s,'senate',site.id)])),before);
 }
 tick(s);
 assert.equal(s.world.localGuideMissions[0].status,'complete');
 const changed=sites.filter(site=>localDiscoveryLevel(s,'senate',site.id)>before[site.id]);
 assert.equal(changed.length,1);
 assert.ok(localDiscoveryLevel(s,'senate',changed[0].id)<=2);
 assert.equal(s.localDiscovery.senate[changed[0].id].source,'local_guide');
 assert.equal(validPlayableCampaign(s),true);
});

test('a newly closed border stops the guide without disclosing interior locations',()=>{
 const s=campaign(),sites=numidia(s).localEntities;
 const before=sites.map(site=>localDiscoveryLevel(s,'senate',site.id));
 assert.equal(requestLocalGuide(s,'utica','numidia').ok,true);
 setBorderPolicy(s,'numidia','civilian','closed');
 for(let i=0;i<3;i++)advanceLocalGuides(s);
 assert.equal(s.world.localGuideMissions[0].status,'no_reply');
 assert.deepEqual(sites.map(site=>localDiscoveryLevel(s,'senate',site.id)),before);
});

test('an unreported controller does not alter a guide quote, but reported closure blocks dispatch',()=>{
 const a=campaign(),b=structuredClone(a);
 delete a.controlKnowledge.senate.numidia;delete b.controlKnowledge.senate.numidia;
 numidia(b).owner='egypt';setBorderPolicy(b,'egypt','civilian','closed');
 assert.deepEqual(quoteLocalGuide(a,'utica','numidia'),quoteLocalGuide(b,'utica','numidia'));
 b.controlKnowledge.senate.numidia={owner:'egypt',year:b.year,month:b.month,source:'frontier'};
 const treasury=b.factions.senate.treasury;
 assert.equal(requestLocalGuide(b,'utica','numidia').reason,'access');
 assert.equal(b.factions.senate.treasury,treasury);
});

test('losing the origin or forging mission timing prevents discovery or save import',()=>{
 const s=campaign();assert.equal(requestLocalGuide(s,'utica','numidia').ok,true);
 s.regions.find(region=>region.id==='africa').owner='egypt';
 advanceLocalGuides(s);advanceLocalGuides(s);
 assert.equal(s.world.localGuideMissions[0].status,'no_reply');
 const invalid=campaign();assert.equal(requestLocalGuide(invalid,'utica','numidia').ok,true);
 invalid.world.localGuideMissions[0].remaining=999;
 assert.equal(validPlayableCampaign(invalid),false);
 assert.ok(inspectState(invalid).some(item=>item.code==='invalid-local-guide-mission'));
 assert.equal(validPlayableCampaign(campaign()),true);
});
