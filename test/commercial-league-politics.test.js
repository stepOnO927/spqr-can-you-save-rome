import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {proposeCommercialLeague,advanceCommercialLeagueOffers,advanceCommercialLeagues,settleCommercialLeagueArrears,admitCommercialLeagueMember,leaveCommercialLeague} from '../commercial-leagues.js?v=city-league-2';
import {proposeCommercialLeagueMotion,voteCommercialLeagueMotion,advanceCommercialLeagueMotions,advanceCommercialLeagueAdmissions,eligibleCommercialLeagueTargets,proposeCommercialLeagueMotionsAI} from '../commercial-league-politics.js?v=city-league-1';
import {syncCommercialLeagueMotionLetters,syncCommercialLeagueAdmissionLetters,receivedMail,replyToLetter} from '../epistulae.js?v=world-main-merge-1';
import {commercialLeagueCouncilHtml} from '../commercial-league-council-ui.js?v=world-main-merge-1';
import {validPlayableCampaign} from '../local-campaign-save.js';
import {initializeCursus} from '../cursus-honorum.js';

const roll=()=>.5;
const month=s=>{s.month++;if(s.month>12){s.month=1;s.year++}};
function council(){
 const s=newGame('caesar');
 for(const [a,b] of [['caesar','egypt'],['caesar','numidia'],['egypt','numidia'],['caesar','armenia'],['egypt','armenia'],['numidia','armenia']])s.relations[[a,b].sort().join(':')]=50;
 s.world.diplomaticKnowledge.caesar={egypt:{kind:'agreement',status:'active',parties:['caesar','egypt']},numidia:{kind:'agreement',status:'active',parties:['caesar','numidia']},armenia:{kind:'agreement',status:'active',parties:['caesar','armenia']}};
 const proposed=proposeCommercialLeague(s,'caesar',['egypt','numidia']);assert.ok(proposed.ok,JSON.stringify(proposed));
 for(let i=0;i<4;i++){month(s);advanceCommercialLeagueOffers(s,roll)}
 const c=s.world.commercialLeagues[0];assert.ok(c);return {s,c};
}

test('a departing commercial coordinator leaves an acting member until a majority confirms the office',()=>{
 const {s,c}=council();
 assert.equal(admitCommercialLeagueMember(s,c.id,'armenia').ok,true);
 const owners=s.regions.map(region=>region.owner);
 assert.equal(leaveCommercialLeague(s,c.id,'caesar').ok,true);
 assert.equal(c.status,'active');assert.deepEqual(c.parties,['egypt','numidia','armenia']);
 assert.equal(c.leader,'egypt');assert.equal(c.actingLeader,true);
 assert.equal(validPlayableCampaign(s),true);
 const restored=upgradeSave(structuredClone(s)),league=restored.world.commercialLeagues[0];
 assert.equal(league.actingLeader,true);assert.equal(league.leader,'egypt');
 restored.player='egypt';assert.match(commercialLeagueCouncilHtml(restored,'en',id=>id,x=>x),/Acting coordinator: egypt.*SEEK FORMAL MANDATE/s);restored.player='caesar';
 const oldBroken=structuredClone(restored);oldBroken.world.commercialLeagues[0].leader='caesar';delete oldBroken.world.commercialLeagues[0].actingLeader;delete oldBroken.world.commercialLeagues[0].actingSince;
 assert.equal(upgradeSave(oldBroken).world.commercialLeagues[0].actingLeader,true);
 const forged=structuredClone(restored);forged.world.commercialLeagues[0].leader='caesar';
 assert.equal(validPlayableCampaign(forged),false);
 restored.month=12;proposeCommercialLeagueMotionsAI(restored);
 const motion=restored.world.commercialLeagueMotions.at(-1);
 assert.equal(motion.kind,'leadership');assert.equal(motion.sponsor,'egypt');
 for(let i=0;i<4;i++){month(restored);advanceCommercialLeagueMotions(restored)}
 assert.equal(motion.status,'passed');assert.equal(league.leader,'egypt');assert.equal(league.actingLeader,undefined);
 assert.deepEqual(restored.regions.map(region=>region.owner),owners);
 assert.equal(validPlayableCampaign(restored),true);
});

test('unanimous nomination sends a separate invitation and charges dues only on acceptance',()=>{
 let {s,c}=council();const owners=s.regions.map(r=>r.owner),memberCash=s.factions.armenia.treasury,sponsorCash=s.factions.caesar.treasury;
 assert.ok(eligibleCommercialLeagueTargets(s,c,'caesar').includes('armenia'));
 const p=proposeCommercialLeagueMotion(s,c.id,'caesar','admission','armenia');assert.ok(p.ok,JSON.stringify(p));
 assert.equal(s.factions.caesar.treasury,sponsorCash-5);assert.equal(c.parties.length,3);
 s=upgradeSave(structuredClone(s));c=s.world.commercialLeagues[0];
 for(let i=0;i<4;i++){month(s);advanceCommercialLeagueMotions(s)}
 assert.equal(s.world.commercialLeagueMotions[0].status,'passed');assert.equal(s.world.commercialLeagueAdmissions.length,1);assert.equal(c.parties.length,3);
 for(let i=0;i<4;i++){month(s);advanceCommercialLeagueAdmissions(s,roll)}
 assert.equal(c.parties.includes('armenia'),true);assert.equal(s.factions.armenia.treasury,memberCash-3);assert.equal(c.reserve,12);
 assert.deepEqual(s.regions.map(r=>r.owner),owners);
});

test('a nominee court weighs its own named contact when answering a commercial invitation',()=>{
 const answer=warm=>{
  const {s,c}=council();
  if(warm)initializeCursus(s).contacts.push({actor:'armenia',target:'caesar',id:'caesar',status:'open',trust:35,relationship:{diplomaticSympathy:24}});
  assert.ok(proposeCommercialLeagueMotion(s,c.id,'caesar','admission','armenia').ok);
  for(let i=0;i<4;i++){month(s);advanceCommercialLeagueMotions(s)}
  for(let i=0;i<4;i++){month(s);advanceCommercialLeagueAdmissions(s,()=>.79)}
  return s.world.commercialLeagueAdmissions[0].status;
 };
 assert.equal(answer(false),'refused');
 assert.equal(answer(true),'accepted');
});

test('human member receives a ballot and a no vote blocks unanimous admission',()=>{
 const {s,c}=council(),cash=s.factions.egypt.treasury;
 const p=proposeCommercialLeagueMotion(s,c.id,'egypt','admission','armenia');assert.equal(p.ok,false); // Contact belongs to the sponsor.
 s.world.diplomaticKnowledge.egypt={armenia:{kind:'agreement',status:'active',parties:['egypt','armenia']}};
 const motion=proposeCommercialLeagueMotion(s,c.id,'egypt','admission','armenia');assert.ok(motion.ok,JSON.stringify(motion));
 month(s);advanceCommercialLeagueMotions(s);syncCommercialLeagueMotionLetters(s);
 const letter=receivedMail(s).find(m=>m.context?.kind==='commercial_league_motion');assert.ok(letter);
 assert.equal(motion.motion.votes.caesar,undefined);
 assert.equal(replyToLetter(s,letter.id,'no',{}).ok,true);
 for(let i=0;i<3;i++){month(s);advanceCommercialLeagueMotions(s)}
 assert.equal(motion.motion.status,'rejected');assert.equal(s.world.commercialLeagueAdmissions.length,0);
 assert.equal(s.factions.egypt.treasury,cash-2);syncCommercialLeagueMotionLetters(s);
 assert.ok(receivedMail(s).some(m=>m.context?.kind==='commercial_league_motion_result'));
});

test('human invitee can refuse or accept, and acceptance waits for confirmation',()=>{
 const {s,c}=council();s.player='armenia';const cash=s.factions.armenia.treasury;
 const motion=proposeCommercialLeagueMotion(s,c.id,'caesar','admission','armenia');assert.ok(motion.ok);
 for(let i=0;i<4;i++){month(s);advanceCommercialLeagueMotions(s)}
 for(let i=0;i<2;i++){month(s);advanceCommercialLeagueAdmissions(s,roll)}
 syncCommercialLeagueAdmissionLetters(s);
 const letter=receivedMail(s).find(m=>m.context?.kind==='commercial_league_admission');assert.ok(letter);
 assert.equal(replyToLetter(s,letter.id,'accept_commercial_admission',{}).ok,true);
 assert.equal(c.parties.includes('armenia'),false);assert.equal(s.factions.armenia.treasury,cash);
 for(let i=0;i<2;i++){month(s);advanceCommercialLeagueAdmissions(s,roll)}
 assert.equal(c.parties.includes('armenia'),false);
 for(let i=0;i<2;i++){month(s);advanceCommercialLeagueAdmissions(s,roll)}
 assert.equal(c.parties.includes('armenia'),true);assert.equal(s.factions.armenia.treasury,cash-3);
 syncCommercialLeagueAdmissionLetters(s);assert.ok(receivedMail(s).some(m=>m.context?.kind==='commercial_league_admission_result'));
});

test('leadership, expulsion and dissolution change only organization membership and reserve',()=>{
 const {s,c}=council(),owners=s.regions.map(r=>r.owner);
 s.relations['caesar:egypt']=-30;s.relations['caesar:numidia']=-20;s.relations['egypt:numidia']=60;
 const leadership=proposeCommercialLeagueMotion(s,c.id,'egypt','leadership','egypt');assert.ok(leadership.ok);
 for(let i=0;i<4;i++){month(s);advanceCommercialLeagueMotions(s)}
 assert.equal(leadership.motion.status,'passed');assert.equal(c.leader,'egypt');
 c.parties.push('armenia');c.financialCommitments.armenia=3;c.reserve+=3;
 s.relations['caesar:numidia']=-70;s.relations['egypt:numidia']=-70;s.relations['armenia:numidia']=-70;
 const expelled=proposeCommercialLeagueMotion(s,c.id,'egypt','expulsion','numidia');assert.ok(expelled.ok);
 month(s);advanceCommercialLeagueMotions(s);assert.ok(voteCommercialLeagueMotion(s,expelled.motion.id,'caesar','yes').ok);
 for(let i=0;i<3;i++){month(s);advanceCommercialLeagueMotions(s)}
 assert.equal(expelled.motion.status,'passed');assert.equal(c.parties.includes('numidia'),false);
 c.cohesion=20;const dissolve=proposeCommercialLeagueMotion(s,c.id,'egypt','dissolution','egypt');assert.ok(dissolve.ok);
 for(let i=0;i<4;i++){month(s);advanceCommercialLeagueMotions(s)}
 assert.equal(dissolve.motion.status,'passed');assert.equal(c.status,'dissolved');assert.equal(c.reserve,0);
 assert.deepEqual(s.regions.map(r=>r.owner),owners);
});

test('old commercial league saves gain council records without changing member sovereignty',()=>{
 const {s,c}=council();delete c.motions;delete c.admissions;delete c.departures;c.charter.admission='founders_unanimous';
 const restored=upgradeSave(structuredClone(s)),copy=restored.world.commercialLeagues[0];
 assert.deepEqual(copy.motions,[]);assert.deepEqual(copy.admissions,[]);assert.deepEqual(copy.departures,[]);
 assert.equal(copy.charter.admission,'unanimous_member_vote_and_invitee_consent');
 assert.deepEqual(copy.parties,c.parties);
});

test('council changes quarterly reserve dues and collections survive save upgrade',()=>{
 let {s,c}=council();
 assert.equal(c.charter.quarterlyDues,0);
 assert.equal(proposeCommercialLeagueMotion(s,c.id,'caesar','dues','caesar',{quarterlyDues:4}).ok,false);
 assert.equal(proposeCommercialLeagueMotion(s,c.id,'caesar','dues','caesar',{quarterlyDues:0}).ok,false);
 const proposal=proposeCommercialLeagueMotion(s,c.id,'caesar','dues','caesar',{quarterlyDues:2});assert.ok(proposal.ok,JSON.stringify(proposal));
 assert.match(commercialLeagueCouncilHtml(s,'en',id=>id,x=>x),/Quarterly dues per member/);
 s=upgradeSave(structuredClone(s));c=s.world.commercialLeagues[0];
 assert.equal(validPlayableCampaign(s),true);
 month(s);
 assert.equal(voteCommercialLeagueMotion(s,proposal.motion.id,'egypt','yes').ok,true);
 assert.equal(voteCommercialLeagueMotion(s,proposal.motion.id,'numidia','yes').ok,true);
 advanceCommercialLeagueMotions(s);
 for(let i=0;i<3;i++){month(s);advanceCommercialLeagueMotions(s)}
 assert.equal(s.world.commercialLeagueMotions[0].status,'passed');
 assert.equal(c.charter.quarterlyDues,2);
 s.factions.caesar.treasury=10;s.factions.egypt.treasury=0;s.factions.numidia.treasury=10;
 while((s.year*12+s.month)%3!==0)month(s);
 c.lastTradeAt=s.year*12+s.month;
 const reserve=c.reserve;
 advanceCommercialLeagues(s);advanceCommercialLeagues(s);
 assert.equal(s.factions.caesar.treasury,8);assert.equal(s.factions.numidia.treasury,8);
 assert.equal(c.reserve,reserve+4);assert.equal(c.duesArrears.egypt,2);
 s.factions.egypt.treasury=1;
 assert.equal(settleCommercialLeagueArrears(s,c.id,'egypt').ok,true);
 assert.equal(c.reserve,reserve+5);assert.equal(c.duesArrears.egypt,1);
 assert.equal(validPlayableCampaign(s),true);
 const broken=structuredClone(s);broken.world.commercialLeagueMotions[0].quarterlyDues=99;
 assert.equal(validPlayableCampaign(broken),false);
});

test('old commercial league saves retain one-time founding contribution and no quarterly charge',()=>{
 const {s,c}=council();delete c.charter.quarterlyDues;delete c.duesArrears;
 const restored=upgradeSave(structuredClone(s)),old=restored.world.commercialLeagues[0];
 assert.equal(old.charter.dues,3);assert.equal(old.charter.quarterlyDues,0);
 assert.deepEqual(old.duesArrears,Object.fromEntries(old.parties.map(id=>[id,0])));
});

test('a commercial dues ballot reaches a human member with the exact proposed rate',()=>{
 const {s,c}=council();
 const proposal=proposeCommercialLeagueMotion(s,c.id,'egypt','dues','egypt',{quarterlyDues:1});assert.ok(proposal.ok);
 month(s);syncCommercialLeagueMotionLetters(s);
 const letter=receivedMail(s).find(m=>m.context?.kind==='commercial_league_motion');
 assert.ok(letter);assert.match(letter.body[0],/from 0 to 1 treasury per member/);
 assert.equal(replyToLetter(s,letter.id,'yes',{}).ok,true);
 assert.equal(proposal.motion.votes.caesar,'yes');
});

test('an AI member proposes reserve funding or relief according to league finances',()=>{
 const {s,c}=council();s.difficulty='standard';s.month=6;c.start.year=s.year-1;c.reserve=2;s.factions.egypt.treasury=20;
 proposeCommercialLeagueMotionsAI(s);
 assert.equal(s.world.commercialLeagueMotions.at(-1)?.quarterlyDues,1);
 s.world.commercialLeagueMotions.at(-1).status='rejected';
 c.charter.quarterlyDues=2;s.month=12;s.factions.egypt.treasury=4;
 proposeCommercialLeagueMotionsAI(s);
 assert.equal(s.world.commercialLeagueMotions.at(-1)?.quarterlyDues,1);
});
