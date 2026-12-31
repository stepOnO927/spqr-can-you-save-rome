import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,tick,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {localDiscoveryLevel} from '../local-discovery.js?v=world-main-merge-1';
import {sendAutonomousLocalScout,advanceAutonomousLocalScouts} from '../autonomous-local-scouts.js';
import {setBorderPolicy} from '../border-access.js?v=world-main-merge-1';
import {validPlayableCampaign} from '../local-campaign-save.js';
import {inspectState} from '../inspector-diagnostics.js?v=world-main-merge-1';

const campaign=()=>configureStartingDifficulty(newGame('senate'),'expert',false,{localSeed:137});
const city=s=>s.regions.flatMap(region=>region.localEntities||[]).find(site=>site.id==='massilia');
const gaul=s=>s.regions.find(region=>region.id==='gaul');

test('a city funds its own adjacent scout and keeps its report private across a save',()=>{
 let s=campaign();
 const sites=gaul(s).localEntities,playerBefore=sites.map(site=>localDiscoveryLevel(s,'senate',site.id));
 const treasury=city(s).treasury,factionCount=Object.keys(s.factions).length;
 const quote=sendAutonomousLocalScout(s,'massilia','gaul');
 assert.equal(quote.ok,true);
 assert.equal(city(s).treasury,treasury-quote.cost);
 assert.equal(localDiscoveryLevel(s,'massilia','massilia'),5);
 assert.deepEqual(sites.map(site=>localDiscoveryLevel(s,'massilia',site.id)),[0,0]);
 s=upgradeSave(structuredClone(s));
 assert.equal(validPlayableCampaign(s),true);
 tick(s);
 assert.deepEqual(sites.map(site=>localDiscoveryLevel(s,'massilia',site.id)),[0,0]);
 tick(s);
 const learned=sites.filter(site=>localDiscoveryLevel(s,'massilia',site.id)>0);
 assert.equal(learned.length,1);
 assert.equal(s.localDiscovery.massilia[learned[0].id].source,'local_court_scout');
 assert.equal(city(s).lastNpcScoutOutcome.status,'complete');
 assert.deepEqual(sites.map(site=>localDiscoveryLevel(s,'senate',site.id)),playerBefore);
 assert.equal(Object.keys(s.factions).length,factionCount);
 assert.equal(validPlayableCampaign(s),true);
 assert.equal(inspectState(s).some(item=>item.code==='invalid-local-discovery'||item.code==='invalid-local-court-scout'),false);
});

test('a closed border cancels the return without revealing the destination',()=>{
 const s=campaign(),sites=gaul(s).localEntities;
 assert.equal(sendAutonomousLocalScout(s,'massilia','gaul').ok,true);
 assert.equal(setBorderPolicy(s,gaul(s).owner,'civilian','closed').ok,true);
 for(let i=0;i<2;i++){if(++s.month>12){s.month=1;s.year++}advanceAutonomousLocalScouts(s)}
 assert.equal(city(s).lastNpcScoutOutcome.status,'no_reply');
 assert.ok(sites.every(site=>localDiscoveryLevel(s,'massilia',site.id)===0));
 assert.equal(validPlayableCampaign(s),true);
});

test('forged court scout timing is rejected on import and flagged by the inspector',()=>{
 const s=campaign();assert.equal(sendAutonomousLocalScout(s,'massilia','gaul').ok,true);
 city(s).npcScout.remaining=999;
 assert.equal(validPlayableCampaign(s),false);
 assert.ok(inspectState(s).some(item=>item.code==='invalid-local-court-scout'));
 const forged=campaign();
 forged.localDiscovery['imaginary-court']={bibracte:{level:5,year:forged.year,month:forged.month,source:'forged'}};
 assert.equal(validPlayableCampaign(forged),false);
 assert.ok(inspectState(forged).some(item=>item.code==='invalid-local-discovery'));
});

test('autonomous courts initiate scouts during monthly play without player orders',()=>{
 const s=campaign();
 for(let i=0;i<12;i++)tick(s);
 const missions=s.regions.flatMap(region=>region.localEntities||[]).filter(site=>site.npcScout||site.lastNpcScoutOutcome);
 assert.ok(missions.length>0);
 assert.ok(missions.some(site=>site.lastNpcScoutAt!==undefined&&site.treasury>=0));
 assert.equal(validPlayableCampaign(s),true);
});
