import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,tick,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {sendAutonomousLocalScout} from '../autonomous-local-scouts.js';
import {localCourtKnowsPeer,localDiscoveryLevel,recordLocalDiscovery} from '../local-discovery.js?v=world-main-merge-1';
import {advanceLocalEntities,localEntity} from '../local-polities.js';
import {localLeagueCandidates} from '../local-leagues.js';
import {setBorderPolicy} from '../border-access.js?v=world-main-merge-1';
import {validPlayableCampaign} from '../local-campaign-save.js';

const campaign=seed=>configureStartingDifficulty(newGame('senate'),'expert',false,{localSeed:seed});

test('a private scout report enables a cross-theater AI food approach after a real delay',()=>{
 let s=campaign(137),city=localEntity(s,'massilia'),peer=localEntity(s,'generated:hispaniaN');
 assert.equal(localCourtKnowsPeer(s,city.id,peer),false);
 const playerKnowledge=localDiscoveryLevel(s,'senate',peer.id);
 assert.equal(sendAutonomousLocalScout(s,city.id,'hispaniaN').ok,true);
 s=upgradeSave(structuredClone(s));city=localEntity(s,'massilia');peer=localEntity(s,'generated:hispaniaN');
 for(let i=0;i<2;i++)tick(s);
 assert.equal(localCourtKnowsPeer(s,city.id,peer),false);
 tick(s);
 assert.equal(city.lastNpcScoutOutcome.found,peer.id);
 assert.equal(s.controlKnowledge[city.id].hispaniaN.owner,s.regions.find(region=>region.id==='hispaniaN').owner);
 assert.equal(localCourtKnowsPeer(s,city.id,peer),true);
 assert.equal(localDiscoveryLevel(s,'senate',peer.id),playerKnowledge);
 // The campaign-to-map handoff reloads after the scout reports, before the
 // court chooses its trade partner. Preserve this court's report only.
 const report=structuredClone(s.localDiscovery[city.id][peer.id]);
 s.localDiscovery['removed-court']={[peer.id]:structuredClone(report)};
 s=upgradeSave(JSON.parse(JSON.stringify(s)));
 city=localEntity(s,'massilia');peer=localEntity(s,'generated:hispaniaN');
 assert.deepEqual(s.localDiscovery[city.id][peer.id],report);
 assert.equal(s.localDiscovery['removed-court'],undefined);
 assert.equal(localDiscoveryLevel(s,'senate',peer.id),playerKnowledge);
 city.food=3;s.relations[[city.id,peer.id].sort().join(':')]=30;
 tick(s);
 assert.equal(city.npcPeerTradeOffer?.host,peer.id);
 assert.equal(validPlayableCampaign(s),true);
});

test('AI dispatch does not read a newly identified foreign court’s live food',()=>{
 const base=campaign(137),city=localEntity(base,'massilia'),peer=localEntity(base,'generated:hispaniaN');
 recordLocalDiscovery(base,city.id,peer.id,3,'local_court_scout');
 city.food=3;base.month=5;base.relations[[city.id,peer.id].sort().join(':')]=30;
 const outcomes=[];
 for(const stock of [3,50]){
  const s=structuredClone(base),buyer=localEntity(s,city.id),seller=localEntity(s,peer.id);
  seller.food=stock;advanceLocalEntities(s);
  assert.equal(buyer.npcPeerTradeOffer?.host,peer.id);
  for(const month of [6,7]){s.month=month;advanceLocalEntities(s)}
  outcomes.push(buyer.lastNpcPeerTradeOutcome.accepted);
  assert.equal(s.localDiscovery[seller.id][buyer.id].source,'peer_envoy');
  assert.equal(s.controlKnowledge[buyer.id][seller.theater].source,'peer_envoy');
  assert.equal(validPlayableCampaign(s),true);
 }
 assert.deepEqual(outcomes,[false,true]);
});

test('a local court plans from its own control report and checks the real border at delivery',()=>{
 const base=campaign(137),city=localEntity(base,'massilia'),peer=localEntity(base,'generated:hispaniaN');
 recordLocalDiscovery(base,city.id,peer.id,3,'local_court_scout');
 city.food=3;base.month=5;base.relations[[city.id,peer.id].sort().join(':')]=30;
 const destination=base.regions.find(region=>region.id===peer.theater);
 destination.owner='egypt';base.borderPolicies.egypt.commercial='closed';
 assert.equal(base.controlKnowledge?.[city.id]?.[peer.theater],undefined);

 const unknown=structuredClone(base),buyer=localEntity(unknown,city.id);
 advanceLocalEntities(unknown);
 assert.equal(buyer.npcPeerTradeOffer?.host,peer.id,'an unreported border change cannot alter dispatch');
 const open=structuredClone(base),openBuyer=localEntity(open,city.id);
 open.regions.find(region=>region.id===peer.theater).owner='senate';
 advanceLocalEntities(open);
 assert.deepEqual(buyer.npcPeerTradeOffer,openBuyer.npcPeerTradeOffer,'the same private knowledge gives the same plan');
 for(const month of [6,7]){unknown.month=month;advanceLocalEntities(unknown)}
 assert.equal(buyer.lastNpcPeerTradeOutcome.accepted,false,'the actual closed border stops delivery');
 assert.equal(localDiscoveryLevel(unknown,peer.id,city.id),0,'an undelivered envoy reveals no sender');

 const informed=structuredClone(base),informedBuyer=localEntity(informed,city.id);
 informed.controlKnowledge||={};informed.controlKnowledge[city.id]={[peer.theater]:{owner:'egypt',year:informed.year,month:informed.month,source:'local_court_scout'}};
 advanceLocalEntities(informed);
 assert.notEqual(informedBuyer.npcPeerTradeOffer?.host,peer.id,'a received control report changes the court plan');
 assert.equal(validPlayableCampaign(upgradeSave(structuredClone(unknown))),true);
 assert.equal(validPlayableCampaign(upgradeSave(structuredClone(informed))),true);
});

test('automatic local-league contacts exclude unknown generated neighbors until discovery',()=>{
 const s=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:6});
 const founder=localEntity(s,'generated:narbo'),unknown=localEntity(s,'generated:hispaniaN'),historical=localEntity(s,'bibracte');
 const playerKnowledge=localDiscoveryLevel(s,'caesar',unknown.id);
 assert.equal(localCourtKnowsPeer(s,founder.id,unknown),false);
 assert.equal(localCourtKnowsPeer(s,founder.id,historical),true);
 assert.ok(!localLeagueCandidates(s,founder.id,{knownOnly:true}).some(site=>site.id===unknown.id));
 recordLocalDiscovery(s,founder.id,unknown.id,3,'local_court_scout');
 assert.ok(localLeagueCandidates(s,founder.id,{knownOnly:true}).some(site=>site.id===unknown.id));
 assert.equal(localDiscoveryLevel(s,'caesar',unknown.id),playerKnowledge);
});

test('a revoked commercial corridor does not give the recipient a phantom envoy report',()=>{
 const s=campaign(137),city=localEntity(s,'massilia'),peer=localEntity(s,'generated:hispaniaN');
 recordLocalDiscovery(s,city.id,peer.id,3,'local_court_scout');
 city.food=3;s.month=5;s.relations[[city.id,peer.id].sort().join(':')]=30;
 advanceLocalEntities(s);assert.equal(city.npcPeerTradeOffer?.host,peer.id);
 assert.equal(setBorderPolicy(s,s.regions.find(region=>region.id===peer.theater).owner,'commercial','closed').ok,true);
 for(const month of [6,7]){s.month=month;advanceLocalEntities(s)}
 assert.equal(city.lastNpcPeerTradeOutcome.accepted,false);
 assert.equal(localDiscoveryLevel(s,peer.id,city.id),0);
 assert.equal(validPlayableCampaign(s),true);
});
