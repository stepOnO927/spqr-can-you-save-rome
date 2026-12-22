import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,upgradeSave,tick} from '../engine.js?v=world-main-merge-1';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {localEntity,offerLocalContact,advanceLocalEntities} from '../local-polities.js';
import {quoteNeighborIntroduction,requestNeighborIntroduction,advanceNeighborIntroductions} from '../neighbor-introductions.js';
import {localDiscoveryLevel} from '../local-discovery.js?v=world-main-merge-1';
import {setBorderPolicy} from '../border-access.js?v=world-main-merge-1';
import {validPlayableCampaign} from '../local-campaign-save.js';
import {inspectState} from '../inspector-diagnostics.js?v=world-main-merge-1';

function connectedCourt(){
 const s=configureStartingDifficulty(newGame('caesar'),'expert',false,{localSeed:1});s.wars=[];
 assert.equal(quoteNeighborIntroduction(s,'massilia','hispaniaN').reason,'contact');
 assert.equal(offerLocalContact(s,'massilia','caesar','access').ok,true);
 for(let i=0;i<2;i++){s.month++;advanceLocalEntities(s)}
 assert.equal(localEntity(s,'massilia').lastOutcome.accepted,true);
 return s;
}
const sites=s=>s.regions.find(r=>r.id==='hispaniaN').localEntities;

test('an accepted local relationship buys one adjacent named introduction after two months',()=>{
 let s=connectedCourt();const before=Object.fromEntries(sites(s).map(site=>[site.id,localDiscoveryLevel(s,'caesar',site.id)]));
 const quote=quoteNeighborIntroduction(s,'massilia','hispaniaN');assert.equal(quote.ok,true);
 const treasury=s.factions.caesar.treasury;
 assert.equal(requestNeighborIntroduction(s,'massilia','hispaniaN').ok,true);
 assert.equal(s.factions.caesar.treasury,treasury-5);
 assert.equal(quoteNeighborIntroduction(s,'massilia','hispaniaN').reason,'pending');
 s=upgradeSave(structuredClone(s));assert.equal(validPlayableCampaign(s),true);
 advanceNeighborIntroductions(s);assert.equal(s.world.neighborIntroductions[0].status,'pending');
 assert.deepEqual(Object.fromEntries(sites(s).map(site=>[site.id,localDiscoveryLevel(s,'caesar',site.id)])),before);
 advanceNeighborIntroductions(s);
 assert.equal(s.world.neighborIntroductions[0].status,'complete');
 const changed=sites(s).filter(site=>localDiscoveryLevel(s,'caesar',site.id)>before[site.id]);
 assert.equal(changed.length,1);assert.notEqual(changed[0].type,'wilderness');
 assert.equal(localDiscoveryLevel(s,'caesar',changed[0].id),3);
 assert.equal(s.localDiscovery.caesar[changed[0].id].source,'neighbor_introduction');
 assert.equal(validPlayableCampaign(s),true);
});

test('changed actual borders or local authority stop introductions without interior disclosure',()=>{
 for(const failure of ['border','court']){
  const s=connectedCourt(),before=sites(s).map(site=>localDiscoveryLevel(s,'caesar',site.id));
  assert.equal(requestNeighborIntroduction(s,'massilia','hispaniaN').ok,true);
  if(failure==='border')setBorderPolicy(s,'senate','civilian','closed');
  else localEntity(s,'massilia').controller='caesar';
  advanceNeighborIntroductions(s);advanceNeighborIntroductions(s);
  assert.equal(s.world.neighborIntroductions[0].status,'no_reply');
  assert.deepEqual(sites(s).map(site=>localDiscoveryLevel(s,'caesar',site.id)),before);
 }
});

test('an unreported controller does not alter the dispatch quote',()=>{
 const a=connectedCourt(),b=structuredClone(a);
 delete a.controlKnowledge.caesar.hispaniaN;delete b.controlKnowledge.caesar.hispaniaN;
 b.regions.find(r=>r.id==='hispaniaN').owner='egypt';setBorderPolicy(b,'egypt','civilian','closed');
 assert.deepEqual(quoteNeighborIntroduction(a,'massilia','hispaniaN'),quoteNeighborIntroduction(b,'massilia','hispaniaN'));
 b.controlKnowledge.caesar.hispaniaN={owner:'egypt',year:b.year,month:b.month,source:'frontier'};
 assert.equal(quoteNeighborIntroduction(b,'massilia','hispaniaN').reason,'access');
});

test('normal turns resolve saved introductions and malformed missions fail import',()=>{
 let s=connectedCourt();assert.equal(requestNeighborIntroduction(s,'massilia','hispaniaN').ok,true);
 tick(s);s=upgradeSave(structuredClone(s));tick(s);
 assert.equal(s.world.neighborIntroductions[0].status,'complete');
 const forged=structuredClone(s);forged.world.neighborIntroductions[0].found='invented:site';
 assert.equal(validPlayableCampaign(forged),false);
 assert.ok(inspectState(forged).some(item=>item.code==='invalid-neighbor-introduction'));
 assert.equal(validPlayableCampaign(connectedCourt()),true);
});
