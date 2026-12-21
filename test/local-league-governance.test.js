import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,tick,upgradeSave,region} from '../engine.js';
import {configureStartingDifficulty} from '../difficulty.js';
import {startLocalCampaign} from '../local-campaign.js';
import {localDiscoveryLevel,recordLocalDiscovery} from '../local-discovery.js';
import {proposeLocalLeague,advanceLocalLeagueOffers,advanceLocalLeagues,localLeagueEntity,observeLocalLeagues,knownLocalLeagues,leaveLocalLeague} from '../local-leagues.js';
import {eligibleLocalLeagueAdmissionTargets,proposeLocalLeagueMotion,advanceLocalLeagueMotions,advanceLocalLeagueAdmissions,proposeLocalLeagueMotionsAI} from '../local-league-governance.js';
import {syncLocalLeagueAdmissionLetters,syncLocalLeagueMotionLetters,replyToLetter} from '../epistulae.js';
import {validPlayableCampaign} from '../local-campaign-save.js';

const prepared=()=>configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:6});
function step(state,months,actions){for(let i=0;i<months;i++){state.month++;if(state.month>12){state.month=1;state.year++}actions(state)}}
function playerLeague(){
 const state=prepared();startLocalCampaign(state,'generated:anatolia');state.seed=2;
 for(const id of ['commagene','chalcis','generated:armenia']){recordLocalDiscovery(state,state.player,id,3,'council_contact');state.relations[[state.player,id].sort().join(':')]=80}
 assert.equal(proposeLocalLeague(state,state.player,['commagene','chalcis']).ok,true);
 for(let i=0;i<4;i++)tick(state);
 assert.equal(state.world.localLeagues[0].status,'active');
 return state;
}
function fourMemberLeague(){
 const state=playerLeague(),c=state.world.localLeagues[0];
 assert.equal(proposeLocalLeagueMotion(state,c.id,state.player,'admission','generated:armenia').ok,true);
 for(let i=0;i<7;i++)tick(state);
 assert.ok(c.members.includes('generated:armenia'));
 return state;
}

test('member majority admits a consenting autonomous court after real votes and courier travel',()=>{
 const state=playerLeague(),c=state.world.localLeagues[0],owner=region(state,'armenia').owner;
 assert.equal(localDiscoveryLevel(state,'chalcis','generated:armenia'),0,'a member has not met the proposed court yet');
 assert.deepEqual(eligibleLocalLeagueAdmissionTargets(state,c.id,state.player,{knownOnly:true}).map(x=>x.id),['generated:armenia']);
 assert.equal(proposeLocalLeagueMotion(state,c.id,state.player,'admission','generated:armenia').ok,true);
 for(let i=0;i<7;i++)tick(state);
 const motion=state.world.localLeagueMotions[0],invitation=state.world.localLeagueAdmissions[0];
 assert.equal(motion.status,'passed');assert.equal(motion.threshold,2);
 assert.equal(invitation.status,'accepted');assert.ok(c.members.includes('generated:armenia'));
 assert.equal(state.controlKnowledge[state.player].armenia.source,'league_admission_reply');
 for(const member of c.foundingMembers){
  assert.ok(localDiscoveryLevel(state,member,'generated:armenia')>=3);
  assert.ok(localDiscoveryLevel(state,'generated:armenia',member)>=3);
 }
 assert.equal(state.localDiscovery.chalcis['generated:armenia'].source,'league_admission');
 assert.equal(c.financialCommitments['generated:armenia'],2);
 assert.equal(localLeagueEntity(state,'generated:armenia').legalSovereign,'generated:armenia');
 assert.equal(region(state,'armenia').owner,owner);
 for(const id of c.foundingMembers)recordLocalDiscovery(state,'caesar',id,5,'diplomatic_report');
 observeLocalLeagues(state,'caesar');assert.equal(knownLocalLeagues(state,'caesar').length,0,'a new member is not leaked through the known founders');
 recordLocalDiscovery(state,'caesar','generated:armenia',3,'diplomatic_report');
 observeLocalLeagues(state,'caesar');assert.equal(knownLocalLeagues(state,'caesar').length,1);
 assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))),true);
 const forged=structuredClone(state);forged.world.localLeagueMotions[0].votes.caesar='yes';assert.equal(validPlayableCampaign(forged),false);
});

test('an admission vote uses the sponsor report, while a closed actual route stops the invitation',()=>{
 const base=playerLeague(),founder=base.player,target='generated:armenia',c=base.world.localLeagues[0];
 const open=structuredClone(base),closed=structuredClone(base);
 region(closed,'armenia').owner='egypt';closed.borderPolicies.egypt.diplomatic='closed';
 assert.equal(closed.controlKnowledge[founder].armenia.owner,'armenia','the founder still has its old opening report');
 assert.deepEqual(eligibleLocalLeagueAdmissionTargets(closed,c.id,founder,{knownOnly:true}).map(site=>site.id),eligibleLocalLeagueAdmissionTargets(open,c.id,founder,{knownOnly:true}).map(site=>site.id));
 assert.equal(proposeLocalLeagueMotion(closed,c.id,founder,'admission',target).ok,true);
 step(closed,3,advanceLocalLeagueMotions);
 assert.equal(closed.world.localLeagueMotions[0].status,'passed');
 step(closed,2,advanceLocalLeagueAdmissions);
 assert.equal(closed.world.localLeagueAdmissions[0].status,'no_reply');
 assert.equal(localDiscoveryLevel(closed,target,founder),0,'a closed route cannot deliver the sponsor identity');

 const informed=structuredClone(base);region(informed,'armenia').owner='egypt';informed.borderPolicies.egypt.diplomatic='closed';
 informed.controlKnowledge[founder][region(informed,'armenia').id]={owner:'egypt',year:informed.year,month:informed.month,source:'local_court_scout'};
 assert.ok(!eligibleLocalLeagueAdmissionTargets(informed,c.id,founder,{knownOnly:true}).some(site=>site.id===target));
 assert.equal(proposeLocalLeagueMotion(informed,c.id,founder,'admission',target).ok,false);
});

test('members vote without secret invitee funds, then the invitee decides from its real reserves',()=>{
 const base=playerLeague(),c=base.world.localLeagues[0],target='generated:armenia';
 const funded=structuredClone(base),poor=structuredClone(base);localLeagueEntity(poor,target).treasury=0;
 for(const s of [funded,poor]){
  assert.ok(eligibleLocalLeagueAdmissionTargets(s,c.id,s.player,{knownOnly:true}).some(site=>site.id===target));
  assert.equal(proposeLocalLeagueMotion(s,c.id,s.player,'admission',target).ok,true);
  step(s,1,advanceLocalLeagueMotions);
 }
 assert.deepEqual(poor.world.localLeagueMotions[0].votes,funded.world.localLeagueMotions[0].votes);
 step(poor,2,advanceLocalLeagueMotions);
 step(poor,2,advanceLocalLeagueAdmissions);
 assert.equal(poor.world.localLeagueAdmissions[0].reply,'refused');
 step(poor,2,advanceLocalLeagueAdmissions);
 assert.equal(poor.world.localLeagueAdmissions[0].status,'refused');
 assert.equal(poor.world.localLeagues[0].members.includes(target),false);
 assert.equal(poor.controlKnowledge[poor.player].armenia.source,'league_admission_reply');
 assert.equal(validPlayableCampaign(upgradeSave(structuredClone(poor))),true);
});

test('a sponsor cannot infer a different leader’s private relationship from admission candidates',()=>{
 const base=playerLeague(),target='generated:armenia';
 base.world.localLeagues[0].leader='commagene';
 const friendly=structuredClone(base),hostile=structuredClone(base);
 friendly.relations[['commagene',target].sort().join(':')]=80;
 hostile.relations[['commagene',target].sort().join(':')]=-80;
 const id=base.world.localLeagues[0].id;
 assert.deepEqual(eligibleLocalLeagueAdmissionTargets(hostile,id,hostile.player,{knownOnly:true}).map(site=>site.id),eligibleLocalLeagueAdmissionTargets(friendly,id,friendly.player,{knownOnly:true}).map(site=>site.id));
 assert.equal(proposeLocalLeagueMotion(hostile,id,hostile.player,'admission',target).ok,true);
});

test('a border closed after an accepted admission reply prevents a phantom member',()=>{
 const state=playerLeague(),c=state.world.localLeagues[0],target='generated:armenia';
 assert.equal(proposeLocalLeagueMotion(state,c.id,state.player,'admission',target).ok,true);
 step(state,3,advanceLocalLeagueMotions);
 step(state,2,advanceLocalLeagueAdmissions);
 assert.equal(state.world.localLeagueAdmissions[0].reply,'accepted');
 const owner=region(state,'armenia').owner;state.borderPolicies[owner].diplomatic='closed';
 step(state,2,advanceLocalLeagueAdmissions);
 assert.equal(state.world.localLeagueAdmissions[0].status,'no_reply');
 assert.equal(c.members.includes(target),false);
 assert.equal(state.controlKnowledge[state.player].armenia.source,undefined,'a blocked return does not deliver a new report');
 assert.ok(localDiscoveryLevel(state,target,state.player)>=3,'the outbound invitation reached the candidate');
});

test('an AI league invites a player city by mailbox and respects refusal or accepted reply',()=>{
 const state=prepared();startLocalCampaign(state,'massilia');state.seed=1;
 for(const x of ['generated:narbo','bibracte','generated:hispaniaN'])for(const y of ['generated:narbo','bibracte','generated:hispaniaN','massilia'])if(x!==y)state.relations[[x,y].sort().join(':')]=80;
 recordLocalDiscovery(state,'generated:narbo','generated:hispaniaN',3,'local_court_scout');
 assert.equal(proposeLocalLeague(state,'generated:narbo',['bibracte','generated:hispaniaN']).ok,true);
 step(state,4,advanceLocalLeagueOffers);
 const c=state.world.localLeagues[0];assert.equal(c.status,'active');
 assert.equal(proposeLocalLeagueMotion(state,c.id,'generated:narbo','admission','massilia').ok,true);
 const blocked=structuredClone(state);step(blocked,3,advanceLocalLeagueMotions);
 blocked.borderPolicies[region(blocked,'narbo').owner].diplomatic='closed';
 step(blocked,2,advanceLocalLeagueAdmissions);syncLocalLeagueAdmissionLetters(blocked);
 assert.equal(blocked.world.localLeagueAdmissions[0].status,'no_reply');
 assert.equal(blocked.mail.messages.some(item=>item.context?.kind==='local_league_admission'),false,'a stopped envoy creates no player letter');
 step(state,5,s=>{advanceLocalLeagueMotions(s);advanceLocalLeagueAdmissions(s)});
 syncLocalLeagueAdmissionLetters(state);
 const letter=state.mail.messages.find(item=>item.context?.kind==='local_league_admission');
 assert.ok(letter);assert.deepEqual(letter.senderName,localLeagueEntity(state,'generated:narbo').name);
 assert.equal(c.members.includes('massilia'),false);
 const unanswered=structuredClone(state);step(unanswered,6,advanceLocalLeagueAdmissions);
 assert.equal(unanswered.world.localLeagueAdmissions[0].status,'no_reply','a timed-out player letter cannot become a fictional refusal');
 const refusal=structuredClone(state),refusalLetter=refusal.mail.messages.find(item=>item.id===letter.id),treasury=refusal.factions.massilia.treasury;
 const outsiderBefore=localDiscoveryLevel(refusal,'massilia','bibracte');
 assert.equal(replyToLetter(refusal,refusalLetter.id,'refuse',{}).ok,true);
 step(refusal,2,advanceLocalLeagueAdmissions);
 assert.equal(refusal.world.localLeagueAdmissions[0].status,'refused');assert.equal(refusal.world.localLeagues[0].members.includes('massilia'),false);assert.equal(refusal.factions.massilia.treasury,treasury);
 assert.equal(localDiscoveryLevel(refusal,'massilia','bibracte'),outsiderBefore,'refusal does not disclose the other signatories');
 assert.equal(replyToLetter(state,letter.id,'accept_local_league_admission',{}).ok,true);
 // The council has already approved this candidate. A subsequent private
 // quarrel between its leader and the player cannot silently overturn consent.
 state.relations[[c.leader,'massilia'].sort().join(':')]=-80;
 step(state,2,advanceLocalLeagueAdmissions);
 assert.equal(state.world.localLeagueAdmissions[0].status,'accepted');assert.ok(c.members.includes('massilia'));
 assert.ok(localDiscoveryLevel(state,'massilia','bibracte')>=3,'the joining court receives its charter roster');
 assert.ok(localDiscoveryLevel(state,'bibracte','massilia')>=3,'existing members learn the joining court');
 assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))),true);
});

test('majority can replace a leader and a two-thirds expulsion dissolves a three-court league',()=>{
 const state=playerLeague(),c=state.world.localLeagues[0];
 state.relations[['chalcis','commagene'].sort().join(':')]=80;state.relations[['chalcis',state.player].sort().join(':')]=-80;
 assert.equal(proposeLocalLeagueMotion(state,c.id,state.player,'leadership','commagene').ok,true);
 step(state,3,advanceLocalLeagueMotions);
 assert.equal(state.world.localLeagueMotions[0].status,'passed');assert.equal(c.leader,'commagene');
 c.cohesion=40;state.relations[['commagene','chalcis'].sort().join(':')]=-80;
 assert.equal(proposeLocalLeagueMotion(state,c.id,state.player,'expulsion','chalcis').ok,true);
 step(state,3,advanceLocalLeagueMotions);
 assert.equal(state.world.localLeagueMotions[1].threshold,2);assert.equal(state.world.localLeagueMotions[1].status,'passed');
 assert.equal(c.status,'dissolved');assert.equal(c.departures.at(-1).reason,'expelled_by_vote');
 assert.equal(localLeagueEntity(state,'chalcis').legalSovereign,'chalcis');
 assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))),true);
});

test('a departed local coordinator is replaced provisionally and confirmed by member majority',()=>{
 const state=fourMemberLeague(),c=state.world.localLeagues[0];
 for(const id of ['chalcis','generated:armenia'])state.relations[[id,'commagene'].sort().join(':')]=100;
 assert.equal(proposeLocalLeagueMotion(state,c.id,state.player,'leadership','commagene').ok,true);
 step(state,3,advanceLocalLeagueMotions);assert.equal(c.leader,'commagene');
 assert.equal(leaveLocalLeague(state,c.id,'commagene').ok,true);
 assert.equal(c.status,'active');assert.equal(c.leader,state.player,'the oldest remaining signatory acts until a vote');
 assert.equal(c.actingLeader,true);assert.deepEqual(c.actingSince,{year:state.year,month:state.month});
 assert.equal(knownLocalLeagues(state,state.player).find(row=>row.id===c.id).actingLeader,true);
 assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))),true);
 const forged=structuredClone(state);forged.world.localLeagues[0].actingSince.month=13;
 assert.equal(validPlayableCampaign(forged),false,'an imported save cannot forge an impossible acting date');
 assert.equal(proposeLocalLeagueMotion(state,c.id,state.player,'leadership',state.player).ok,true);
 step(state,3,advanceLocalLeagueMotions);
 assert.equal(state.world.localLeagueMotions.at(-1).status,'passed');assert.equal(c.leader,state.player);
 assert.equal(c.actingLeader,undefined);assert.equal(c.actingSince,undefined);
 assert.equal(knownLocalLeagues(state,state.player).find(row=>row.id===c.id).actingLeader,false);
 assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))),true);
});

test('autonomous members can request an acting-coordinator confirmation ballot',()=>{
 const state=fourMemberLeague(),c=state.world.localLeagues[0];
 for(const id of ['chalcis','generated:armenia'])state.relations[[id,'commagene'].sort().join(':')]=100;
 assert.equal(proposeLocalLeagueMotion(state,c.id,state.player,'leadership','commagene').ok,true);
 step(state,3,advanceLocalLeagueMotions);assert.equal(leaveLocalLeague(state,c.id,'commagene').ok,true);
 const refused=structuredClone(state);
 for(const id of ['chalcis','generated:armenia'])refused.relations[[id,refused.player].sort().join(':')]=-80;
 proposeLocalLeagueMotionsAI(refused,{autoplayPlayer:true});
 step(refused,3,s=>advanceLocalLeagueMotions(s,{autoplayPlayer:true}));
 assert.equal(refused.world.localLeagueMotions.at(-1).status,'rejected');
 const attempts=refused.world.localLeagueMotions.length;
 step(refused,1,s=>proposeLocalLeagueMotionsAI(s,{autoplayPlayer:true}));
 assert.equal(refused.world.localLeagueMotions.length,attempts,'AI does not buy another ballot immediately after rejection');
 proposeLocalLeagueMotionsAI(state,{autoplayPlayer:true});
 const motion=state.world.localLeagueMotions.at(-1);
 assert.equal(motion.kind,'leadership');assert.equal(motion.target,c.leader);
 step(state,3,s=>advanceLocalLeagueMotions(s,{autoplayPlayer:true}));
 assert.equal(motion.status,'passed');assert.equal(c.actingLeader,undefined);
});

test('an autonomous member can initiate dissolution when cohesion collapses',()=>{
 const state=playerLeague(),c=state.world.localLeagues[0];c.cohesion=20;state.month=10;
 proposeLocalLeagueMotionsAI(state);
 const motion=state.world.localLeagueMotions[0];assert.equal(motion.kind,'dissolution');assert.notEqual(motion.sponsor,state.player);
 step(state,3,advanceLocalLeagueMotions);
 assert.equal(motion.status,'passed');assert.equal(c.status,'dissolved');
 assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))),true);
});

test('a member receives a dated ballot and votes in the mailbox before the deadline',()=>{
 const state=playerLeague(),c=state.world.localLeagues[0];
 assert.equal(proposeLocalLeagueMotion(state,c.id,'chalcis','leadership','commagene').ok,true);
 step(state,1,advanceLocalLeagueMotions);syncLocalLeagueMotionLetters(state);
 const letter=state.mail.messages.find(item=>item.context?.kind==='local_league_motion');
 assert.ok(letter);assert.equal(letter.delivery,'received');
 assert.equal(replyToLetter(state,letter.id,'yes',{}).ok,true);
 step(state,2,advanceLocalLeagueMotions);
 assert.equal(state.world.localLeagueMotions[0].status,'passed');assert.equal(c.leader,'commagene');
 assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))),true);
});

test('members renew a local charter for three years without losing the remaining term',()=>{
 const state=playerLeague(),c=state.world.localLeagues[0],originalExpiry=c.expiresAt;
 step(state,originalExpiry-(state.year*12+state.month)-6,()=>{});
 assert.equal(proposeLocalLeagueMotion(state,c.id,state.player,'renewal',state.player).ok,true);
 step(state,3,advanceLocalLeagueMotions);
 const motion=state.world.localLeagueMotions.at(-1);
 assert.equal(motion.status,'passed');assert.equal(motion.threshold,2);
 assert.equal(c.expiresAt,originalExpiry+36);
 assert.deepEqual(c.renewals,[{motionId:motion.id,priorExpiry:originalExpiry,newExpiry:originalExpiry+36,year:state.year,month:state.month}]);
 assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))),true);
 const forged=structuredClone(state);forged.world.localLeagues[0].renewals[0].newExpiry+=12;
 assert.equal(validPlayableCampaign(forged),false);
 const detached=structuredClone(state);detached.world.localLeagueMotions=[];
 assert.equal(validPlayableCampaign(detached),false,'a renewed term needs its passed member ballot');
 delete detached.world.localLeagueMotions;delete detached.world.localLeagueAdmissions;
 assert.equal(validPlayableCampaign(detached),false,'removing governance arrays cannot conceal a forged renewal');
 assert.equal(proposeLocalLeagueMotion(state,c.id,state.player,'renewal',state.player).ok,false,'one renewal vote per term');
});

test('AI can seek renewal while a rejected vote leaves the original expiration in force',()=>{
 const state=playerLeague(),c=state.world.localLeagues[0],originalExpiry=c.expiresAt;
 step(state,originalExpiry-(state.year*12+state.month)-6,()=>{});
 proposeLocalLeagueMotionsAI(state);
 const motion=state.world.localLeagueMotions.at(-1);
 assert.equal(motion.kind,'renewal');assert.notEqual(motion.sponsor,state.player);
 c.cohesion=25;
 step(state,3,advanceLocalLeagueMotions);
 assert.equal(motion.status,'rejected');assert.equal(c.expiresAt,originalExpiry);
 assert.equal(proposeLocalLeagueMotion(state,c.id,state.player,'renewal',state.player).ok,false,'a rejected term cannot be resubmitted');
 step(state,originalExpiry-(state.year*12+state.month),s=>advanceLocalLeagues(s));
 assert.equal(c.status,'expired');assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))),true);
});

test('an AI renewal ballot reaches a player member by mailbox',()=>{
 const state=playerLeague(),c=state.world.localLeagues[0],originalExpiry=c.expiresAt;
 step(state,originalExpiry-(state.year*12+state.month)-6,()=>{});
 proposeLocalLeagueMotionsAI(state);
 step(state,1,advanceLocalLeagueMotions);syncLocalLeagueMotionLetters(state);
 const letter=state.mail.messages.find(item=>item.context?.kind==='local_league_motion');
 assert.ok(letter);assert.match(letter.body[0],/renew the charter for three years/);
 assert.equal(replyToLetter(state,letter.id,'yes',{}).ok,true);
 step(state,2,advanceLocalLeagueMotions);
 assert.equal(state.world.localLeagueMotions[0].status,'passed');
 assert.equal(c.expiresAt,originalExpiry+36);
 assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))),true);
});
