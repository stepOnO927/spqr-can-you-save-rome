import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,upgradeSave,region} from '../engine.js';
import {configureStartingDifficulty} from '../difficulty.js';
import {startLocalCampaign} from '../local-campaign.js';
import {localCourtKnowsPeer,localDiscoveryLevel,recordLocalDiscovery} from '../local-discovery.js';
import {localEntity,besiegeLocalEntity,advanceLocalEntities} from '../local-polities.js';
import {proposeLocalLeaguesAI,proposeLocalLeague,advanceLocalLeagueOffers,advanceLocalLeagues,localLeagueDefensePartners,observeLocalLeagues,knownLocalLeagues,leaveLocalLeague} from '../local-leagues.js';
import {syncLocalLeagueLetters,replyToLetter} from '../epistulae.js';
import {validPlayableCampaign} from '../local-campaign-save.js';
import {knownOrganizations,organizationMapColor} from '../map-lab/organization-map.js';

const hardSeed=()=>configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:6});
function advance(state,months,actions){
 for(let i=0;i<months;i++){
  state.month++;if(state.month>12){state.month=1;state.year++}
  actions(state);
 }
}

test('generated city courts autonomously form and fund a three-court league without a theater transfer',()=>{
 const state=hardSeed(),owner=region(state,'anatolia').owner,openingReports=structuredClone(state.localDiscovery||{});
 advance(state,36,s=>{advanceLocalLeagues(s);advanceLocalLeagueOffers(s);proposeLocalLeaguesAI(s,{autoplayPlayer:true})});
 const league=state.world.localLeagues.find(item=>item.status==='active');
 assert.ok(league,'a regional league formed through AI proposals and courier replies');
 assert.equal(league.members.length,3);
 assert.ok(league.members.some(id=>id.startsWith('generated:')));
 const newIntroductions=[];
 for(const member of league.members)for(const peer of league.members)if(member!==peer){
  assert.ok(localDiscoveryLevel(state,member,peer)>=3,'a charter signatory knows each other member');
  if((openingReports[member]?.[peer]?.level||0)<3)newIntroductions.push([member,peer]);
 }
 assert.ok(newIntroductions.length>0,'the charter made a previously unknown member identifiable');
 assert.deepEqual(state.localDiscovery.caesar,openingReports.caesar,'an outside player receives no private charter roster');
 assert.equal(league.reserve,30,'quarterly dues accumulate up to the charter cap');
 assert.equal(region(state,'anatolia').owner,owner);
 assert.equal(localEntity(state,league.founder).legalSovereign,league.founder);
 assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))),true);
});

test('a player city must discover peers, pays for invitations and can exit its own league',()=>{
 const state=hardSeed();startLocalCampaign(state,'generated:anatolia');
 assert.equal(proposeLocalLeague(state,state.player,['commagene','chalcis']).ok,false,'undiscovered courts cannot be invited');
 for(const id of ['commagene','chalcis'])recordLocalDiscovery(state,state.player,id,3,'council_contact');
 const treasury=state.factions[state.player].treasury;
 assert.equal(proposeLocalLeague(state,state.player,['commagene','chalcis']).ok,true);
 assert.equal(state.factions[state.player].treasury,treasury-3);
 advance(state,4,advanceLocalLeagueOffers);
 const league=state.world.localLeagues[0];
 assert.equal(league.status,'active');
 assert.deepEqual(localLeagueDefensePartners(state,'chalcis').sort(),['commagene','generated:anatolia'].sort());
 assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))),true);
 const forged=structuredClone(state);forged.world.localLeagues[0].reserve=-1;
 assert.equal(validPlayableCampaign(forged),false);
 assert.equal(leaveLocalLeague(state,league.id,state.player).ok,true);
 assert.equal(league.status,'dissolved');
 assert.equal(localEntity(state,state.player).legalSovereign,state.player);
});

test('a failed founding invitation does not reveal the other invitee',()=>{
 const state=hardSeed();startLocalCampaign(state,'generated:anatolia');
 for(const id of ['commagene','chalcis'])recordLocalDiscovery(state,state.player,id,3,'council_contact');
 const before=localDiscoveryLevel(state,'commagene','chalcis');
 assert.equal(proposeLocalLeague(state,state.player,['commagene','chalcis']).ok,true);
 advance(state,2,advanceLocalLeagueOffers);
 localEntity(state,'chalcis').food=0;
 advance(state,2,advanceLocalLeagueOffers);
 assert.equal(state.world.localLeagues.length,0);
 assert.equal(localDiscoveryLevel(state,'commagene','chalcis'),before);
 assert.ok(localDiscoveryLevel(state,'commagene',state.player)>=3,'a delivered invitation still identifies its sender');
});

test('an introduced league member can approach a formerly unknown neighboring court',()=>{
 const state=configureStartingDifficulty(newGame('caesar'),'expert',false,{localSeed:5});state.seed=3;
 const founder=localEntity(state,'generated:anatolia'),hungry=localEntity(state,'generated:galatia'),supplier=localEntity(state,'generated:armenia');
 assert.equal(localCourtKnowsPeer(state,hungry.id,supplier),false);
 for(const peer of [hungry,supplier])state.relations[[founder.id,peer.id].sort().join(':')]=80;
 assert.equal(proposeLocalLeague(state,founder.id,[hungry.id,supplier.id]).ok,true);
 advance(state,4,advanceLocalLeagueOffers);
 assert.equal(state.world.localLeagues[0]?.status,'active',JSON.stringify(state.world.localLeagueOffers));
 assert.equal(localCourtKnowsPeer(state,hungry.id,supplier),true);
 hungry.food=3;hungry.treasury=20;
 state.relations[[hungry.id,supplier.id].sort().join(':')]=90;
 state.relations[[hungry.id,founder.id].sort().join(':')]=0;
 advanceLocalEntities(state);
 assert.equal(hungry.npcPeerTradeOffer?.host,supplier.id,'charter introduction enables a real AI trade envoy');
});

test('a local AI invitation reaches the player mailbox and needs a real reply',()=>{
 const state=hardSeed();startLocalCampaign(state,'massilia');
 delete state.localDiscovery.massilia['generated:narbo'];
 assert.equal(proposeLocalLeague(state,'generated:narbo',['massilia','bibracte']).ok,true);
 advance(state,2,advanceLocalLeagueOffers);
 syncLocalLeagueLetters(state);
 const letter=state.mail.messages.find(item=>item.context?.kind==='local_league_invitation');
 assert.ok(letter);assert.deepEqual(letter.senderName,localEntity(state,'generated:narbo').name);
 assert.equal(state.localDiscovery.massilia['generated:narbo'].source,'league_envoy');
 assert.equal(letter.delivery,'received');
 assert.equal(state.world.localLeagues.length,0);
 assert.equal(replyToLetter(state,letter.id,'accept_local_league',{}).ok,true);
 advance(state,2,advanceLocalLeagueOffers);
 assert.equal(state.world.localLeagues[0].status,'active');
 assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))),true);
});

test('local league sends limited siege aid and its remote existence stays hidden until reported',()=>{
 const state=hardSeed();startLocalCampaign(state,'generated:anatolia');
 for(const id of ['commagene','chalcis'])recordLocalDiscovery(state,state.player,id,3,'council_contact');
 assert.equal(proposeLocalLeague(state,state.player,['commagene','chalcis']).ok,true);
 advance(state,4,advanceLocalLeagueOffers);
 const target=localEntity(state,'chalcis'),peer=localEntity(state,'commagene'),before=peer.food;
 const league=state.world.localLeagues[0],reserve=league.reserve;
 const own=knownLocalLeagues(state,state.player)[0];
 assert.equal(own.start.year,league.start.year);
 assert.deepEqual(own.foundingMembers,league.foundingMembers);
 assert.equal(own.charter.militaryObligations,league.charter.militaryObligations);
 assert.equal(own.financialCommitments[league.founder],3);
 state.armies.push({id:'league-siege-test',name:['Siege army','围城军'],owner:'caesar',region:target.theater,men:10000,morale:70,skill:3,experience:0,commander:['Captain','军官'],move:null,siege:null});
 assert.equal(besiegeLocalEntity(state,target.id,'league-siege-test','caesar').ok,true);
 advance(state,1,advanceLocalEntities);
 assert.ok(target.siege.defenseAidFrom.includes(peer.id));
 assert.ok(peer.food<=before-2,'the aid subtracts food from a member, even as its own monthly budget advances');
 assert.equal(target.lastDefenseAid.source,'local_league');
 assert.equal(league.reserve,reserve-target.siege.defenseAidFrom.length);
 assert.equal(league.aidLedger.length,target.siege.defenseAidFrom.length);
 assert.ok(league.aidLedger.every(item=>item.subsidy===1&&item.food===2));
 assert.equal(organizationMapColor(['caesar'],knownOrganizations(state,state.player).find(x=>x.type==='local_defensive')),'#65756d');
 const remote=hardSeed();advance(remote,36,s=>{advanceLocalLeagues(s);advanceLocalLeagueOffers(s);proposeLocalLeaguesAI(s,{autoplayPlayer:true})});
 for(const league of remote.world.localLeagues)for(const id of league.foundingMembers)delete remote.localDiscovery.caesar[id];
 observeLocalLeagues(remote,'caesar');assert.equal(knownLocalLeagues(remote,'caesar').length,0);
 for(const id of remote.world.localLeagues[0].foundingMembers)recordLocalDiscovery(remote,'caesar',id,5,'diplomatic_report');
 observeLocalLeagues(remote,'caesar');assert.equal(knownLocalLeagues(remote,'caesar').length,1);
 const outsider=knownLocalLeagues(remote,'caesar')[0];
 assert.equal(outsider.own,undefined);assert.equal(outsider.charter,undefined);
 assert.equal(outsider.financialCommitments,undefined);assert.equal(outsider.aidLedger,undefined);
});

test('an empty league reserve cannot finance siege aid, while a bilateral compact still can',()=>{
 const state=hardSeed();startLocalCampaign(state,'generated:anatolia');state.seed=1;
 for(const id of ['commagene','chalcis']){recordLocalDiscovery(state,state.player,id,3,'council_contact');state.relations[[state.player,id].sort().join(':')]=80}
 assert.equal(proposeLocalLeague(state,state.player,['commagene','chalcis']).ok,true);
 advance(state,4,advanceLocalLeagueOffers);
 const league=state.world.localLeagues[0],target=localEntity(state,'chalcis'),peer=localEntity(state,'commagene');league.reserve=0;
 state.armies.push({id:'unfunded-siege',name:['Siege army','围城军'],owner:'caesar',region:target.theater,men:10000,morale:70,skill:3,experience:0,commander:['Captain','军官'],move:null,siege:null});
 assert.equal(besiegeLocalEntity(state,target.id,'unfunded-siege','caesar').ok,true);
 advance(state,1,advanceLocalEntities);
 assert.equal(target.siege.defenseAidFrom?.length||0,0);assert.equal(league.aidLedger?.length||0,0);
 const until=state.year*12+state.month+12;target.peerDefenseRights||={};peer.peerDefenseRights||={};target.peerDefenseRights[peer.id]=until;peer.peerDefenseRights[target.id]=until;
 advance(state,1,advanceLocalEntities);
 assert.ok(target.siege.defenseAidFrom.includes(peer.id));assert.equal(target.lastDefenseAid.source,'bilateral_compact');
 assert.equal(league.reserve,0);assert.equal(league.aidLedger?.length||0,0);
 assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))),true);
});
