import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,upgradeSave} from '../engine.js';
import {eligibleCulturalTraditions,proposeCulturalLeague,advanceCulturalLeagueOffers,advanceCulturalLeagues,leaveCulturalLeague,answerCulturalLeagueOffer,proposeCulturalLeaguesAI,settleCulturalLeagueArrears,admitCulturalLeagueMember,expelCulturalLeagueMember} from '../cultural-leagues.js';
import {knownOrganizations} from '../map-lab/organization-map.js';
import {validPlayableCampaign} from '../local-campaign-save.js';
import {eligibleCulturalLeagueTargets,proposeCulturalLeagueMotion,voteCulturalLeagueMotion,advanceCulturalLeagueMotions,advanceCulturalLeagueAdmissions,answerCulturalLeagueAdmission,proposeCulturalLeagueMotionsAI} from '../cultural-league-politics.js';
import {culturalLeagueCouncilHtml} from '../cultural-league-council-ui.js';
import {syncCulturalLeagueLetters} from '../cultural-league-mail.js';
import {replyToLetter} from '../epistulae.js';
import {initializeCursus} from '../cursus-honorum.js';

function fixture(){
 const s=newGame('egypt');
 s.world.diplomaticKnowledge.egypt||={};
 for(const id of ['galatia','bosporus']){
  s.world.diplomaticKnowledge.egypt[`contact:${id}`]={id:`contact:${id}`,kind:'agreement',type:'trade',status:'active',parties:['egypt',id],year:s.year,month:s.month};
  s.relations[['egypt',id].sort().join(':')]=80;
 }
 return s;
}
function nextMonth(s){if(++s.month>12){s.month=1;s.year++}}
test('cultural charter requires contact, shared community and round-trip consent',()=>{
 const s=fixture();
 assert.ok(eligibleCulturalTraditions(s,['egypt','galatia','bosporus']).includes('greek'));
 assert.equal(proposeCulturalLeague(s,'egypt',['galatia','bosporus'],'roman').reason,'tradition');
 const before=s.factions.egypt.treasury;
 const sent=proposeCulturalLeague(s,'egypt',['galatia','bosporus'],'greek');
 assert.equal(sent.ok,true);assert.equal(s.factions.egypt.treasury,before-2);
 assert.equal(s.world.culturalLeagues.length,0);
 const roll=()=>.5;
 for(let i=0;i<3;i++)advanceCulturalLeagueOffers(s,roll);
 assert.equal(s.world.culturalLeagues.length,0);
 advanceCulturalLeagueOffers(s,roll);
 const league=s.world.culturalLeagues[0];
 assert.equal(league.tradition,'greek');assert.equal(league.parties.length,3);
 assert.equal(league.reserve,9);assert.equal(league.charter.militaryObligations,'none');
 assert.equal(validPlayableCampaign(s),true);
 assert.equal(upgradeSave(structuredClone(s)).world.culturalLeagues[0].id,league.id);
 assert.equal(knownOrganizations(s,'egypt').find(c=>c.id===league.id)?.own,true);
 assert.equal(knownOrganizations(s,'caesar').some(c=>c.id===league.id),false);
 s.month=3;const stability=s.factions.egypt.stability,treasury=s.factions.egypt.treasury;
 advanceCulturalLeagues(s);
 assert.equal(s.factions.egypt.treasury,treasury-1);assert.equal(s.factions.egypt.stability,stability+1);
 assert.equal(league.exchanges.length,1);
 advanceCulturalLeagues(s);assert.equal(league.exchanges.length,1);
 assert.equal(leaveCulturalLeague(s,league.id,'galatia').ok,true);
 assert.equal(league.status,'dissolved');assert.equal(league.parties.length,2);
 assert.equal(validPlayableCampaign(s),true);
});

test('player may refuse an AI invitation; war prevents formation',()=>{
 const s=fixture();s.player='galatia';
 const sent=proposeCulturalLeague(s,'egypt',['galatia','bosporus'],'greek');assert.equal(sent.ok,true);
 advanceCulturalLeagueOffers(s,()=>.5);advanceCulturalLeagueOffers(s,()=>.5);
 assert.equal(sent.offer.phase,'awaiting_player');
 assert.equal(answerCulturalLeagueOffer(s,sent.offer.id,'refuse').ok,true);
 advanceCulturalLeagueOffers(s,()=>.5);advanceCulturalLeagueOffers(s,()=>.5);
 assert.equal(sent.offer.status,'refused');assert.equal(s.world.culturalLeagues.length,0);
 const second=proposeCulturalLeague(s,'egypt',['galatia','bosporus'],'greek');assert.equal(second.ok,true);
 advanceCulturalLeagueOffers(s,()=>.5,{autoplayPlayer:true});advanceCulturalLeagueOffers(s,()=>.5,{autoplayPlayer:true});
 s.wars.push(['egypt','galatia']);
 for(let i=0;i<2;i++)advanceCulturalLeagueOffers(s,()=>.5,{autoplayPlayer:true});
 assert.equal(second.offer.status,'lapsed');
 assert.equal(s.world.culturalLeagues.length,0);
});

test('league dues remain finite across missed payments, catch-up and save/load',()=>{
 const {s,c}=councilFixture();s.month=3;
 const previous=structuredClone(s);delete previous.world.culturalLeagues[0].duesArrears;
 assert.equal(upgradeSave(previous).world.culturalLeagues[0].duesArrears.egypt,0);
 s.factions.egypt.treasury=0;s.factions.galatia.treasury=0;
 advanceCulturalLeagues(s);
 assert.equal(c.duesArrears.egypt,1);assert.equal(c.duesArrears.galatia,1);
 assert.equal(settleCulturalLeagueArrears(s,c.id,'egypt').ok,false);
 s.factions.egypt.treasury=1;
 const reserve=c.reserve,cohesion=c.cohesion;
 assert.equal(settleCulturalLeagueArrears(s,c.id,'egypt').ok,true);
 assert.equal(c.reserve,reserve+1);assert.equal(c.duesArrears.egypt,0);
 assert.equal(c.financialCommitments.egypt,4);assert.equal(c.cohesion,Math.min(100,cohesion+2));
 assert.equal(settleCulturalLeagueArrears(s,c.id,'egypt').ok,false);
 s.factions.galatia.treasury=10;s.month=6;
 advanceCulturalLeagues(s);
 assert.equal(c.duesArrears.galatia,0);assert.equal(c.financialCommitments.galatia,5);
 assert.equal(validPlayableCampaign(s),true);
 assert.equal(upgradeSave(structuredClone(s)).world.culturalLeagues[0].duesArrears.galatia,0);
 const corrupt=structuredClone(s);corrupt.world.culturalLeagues[0].duesArrears.egypt=999;
 assert.equal(validPlayableCampaign(corrupt),false);
});

test('member vote changes the next quarterly charge and survives a save upgrade',()=>{
 const {s,c}=councilFixture();
 const older=structuredClone(s);delete older.world.culturalLeagues[0].charter.dues;
 assert.equal(upgradeSave(older).world.culturalLeagues[0].charter.dues,1);
 assert.equal(proposeCulturalLeagueMotion(s,c.id,'egypt','dues','egypt',{dues:4}).reason,'dues');
 const before=s.factions.egypt.treasury;
 const motion=proposeCulturalLeagueMotion(s,c.id,'egypt','dues','egypt',{dues:2}).motion;
 assert.equal(s.factions.egypt.treasury,before-2);
 assert.equal(c.charter.dues,1);
 for(let i=0;i<4;i++){nextMonth(s);advanceCulturalLeagueMotions(s)}
 assert.equal(motion.status,'passed');assert.equal(c.charter.dues,2);
 assert.equal(c.motions.at(-1).previousDues,1);
 assert.equal(validPlayableCampaign(s),true);
 assert.equal(upgradeSave(structuredClone(s)).world.culturalLeagues[0].charter.dues,2);
 s.month=9;
 const egyptTreasury=s.factions.egypt.treasury,paid=c.financialCommitments.egypt;
 advanceCulturalLeagues(s);
 assert.equal(s.factions.egypt.treasury,egyptTreasury-2);
 assert.equal(c.financialCommitments.egypt,paid+2);
 const bad=structuredClone(s);bad.world.culturalLeagues[0].charter.dues=8;
 assert.equal(validPlayableCampaign(bad),false);
 const malformed=structuredClone(s);malformed.world.culturalLeagueMotions[0].dues=-1;
 assert.equal(validPlayableCampaign(malformed),false);
});

test('rejected dues ballot keeps the charge and informs a human voter',()=>{
 const {s,c}=councilFixture();
 s.player='galatia';s.factions.bosporus.treasury=0;c.reserve=0;
 const motion=proposeCulturalLeagueMotion(s,c.id,'egypt','dues','egypt',{dues:2}).motion;
 nextMonth(s);advanceCulturalLeagueMotions(s);syncCulturalLeagueLetters(s);
 const letter=s.mail.messages.find(m=>m.id===motion.mailId);
 assert.match(letter.body[0],/from 1 to 2/);
 assert.equal(motion.votes.galatia,undefined);
 assert.equal(replyToLetter(s,letter.id,'no',{}).ok,true);
 for(let i=0;i<3;i++){nextMonth(s);advanceCulturalLeagueMotions(s)}
 syncCulturalLeagueLetters(s);
 assert.equal(motion.status,'rejected');assert.equal(c.charter.dues,1);
 assert.match(s.mail.messages.find(m=>m.id===motion.resultMailId).body[0],/former rate remains/);
 assert.equal(validPlayableCampaign(s),true);
});

test('AI member can ask for dues relief while the council exposes the rate',()=>{
 const {s,c}=councilFixture();s.month=12;c.duesArrears.galatia=2;
 proposeCulturalLeagueMotionsAI(s);
 const motion=s.world.culturalLeagueMotions.at(-1);
 assert.equal(motion.kind,'dues');assert.equal(motion.sponsor,'galatia');assert.equal(motion.dues,0);
 assert.equal(motion.votes.egypt,undefined);
 assert.match(culturalLeagueCouncilHtml(s,'en',id=>id,x=>x),/Current quarterly dues per member · 1¤/);
 assert.match(culturalLeagueCouncilHtml(s,'en',id=>id,x=>x),/0 treasury per member each quarter/);
 assert.equal(validPlayableCampaign(s),true);
});

test('AI courts may initiate a charter but cannot enroll a human silently',()=>{
 const s=fixture();s.player='galatia';s.month=7;s.difficulty='hard';
 proposeCulturalLeaguesAI(s,()=>.1);
 const offer=s.world.culturalLeagueOffers.find(o=>o.leader==='egypt');
 assert.ok(offer);assert.equal(offer.humanRecipient,'galatia');
 advanceCulturalLeagueOffers(s,()=>.5);advanceCulturalLeagueOffers(s,()=>.5);
 assert.equal(offer.phase,'awaiting_player');assert.equal(s.world.culturalLeagues.length,0);
 assert.equal(validPlayableCampaign(s),true);
});

function councilFixture(){
 const s=fixture(),sent=proposeCulturalLeague(s,'egypt',['galatia','bosporus'],'greek');
 assert.equal(sent.ok,true);
 for(let i=0;i<4;i++)advanceCulturalLeagueOffers(s,()=>.5);
 const c=s.world.culturalLeagues[0];assert.ok(c);
 s.world.diplomaticKnowledge.egypt['contact:senate']={id:'contact:senate',kind:'agreement',status:'active',parties:['egypt','senate'],year:s.year,month:s.month};
 for(const member of c.parties)s.relations[[member,'senate'].sort().join(':')]=80;
 return {s,c};
}
test('a cultural league uses an acting coordinator after founder withdrawal and confirms by ballot',()=>{
 const {s,c}=councilFixture();
 assert.equal(admitCulturalLeagueMember(s,c.id,'senate').ok,true);
 const owners=s.regions.map(region=>region.owner);
 assert.equal(leaveCulturalLeague(s,c.id,'egypt').ok,true);
 assert.equal(c.status,'active');assert.deepEqual(c.parties,['galatia','bosporus','senate']);
 assert.equal(c.leader,'galatia');assert.equal(c.actingLeader,true);
 assert.equal(validPlayableCampaign(s),true);
 const restored=upgradeSave(structuredClone(s)),league=restored.world.culturalLeagues[0];
 assert.equal(league.actingLeader,true);
 restored.player='galatia';assert.match(culturalLeagueCouncilHtml(restored,'en',id=>id,x=>x),/Acting coordinator: galatia.*SEEK FORMAL MANDATE/s);restored.player='egypt';
 const forged=structuredClone(restored);forged.world.culturalLeagues[0].actingSince.month=13;
 assert.equal(validPlayableCampaign(forged),false);
 restored.month=12;proposeCulturalLeagueMotionsAI(restored);
 const motion=restored.world.culturalLeagueMotions.at(-1);
 assert.equal(motion.kind,'leadership');assert.equal(motion.sponsor,'galatia');
 for(let i=0;i<4;i++){nextMonth(restored);advanceCulturalLeagueMotions(restored)}
 assert.equal(motion.status,'passed');assert.equal(league.leader,'galatia');assert.equal(league.actingLeader,undefined);
 assert.deepEqual(restored.regions.map(region=>region.owner),owners);
 assert.equal(validPlayableCampaign(restored),true);
});
test('expelling a cultural founder leaves three members with an acting chair',()=>{
 const {s,c}=councilFixture();assert.equal(admitCulturalLeagueMember(s,c.id,'senate').ok,true);
 assert.equal(expelCulturalLeagueMember(s,c.id,'egypt',12).ok,true);
 assert.equal(c.status,'active');assert.equal(c.leader,'galatia');assert.equal(c.actingLeader,true);
 assert.equal(validPlayableCampaign(s),true);
});
test('unanimous member ballot sends a paid invitation and an AI court joins only on return',()=>{
 const {s,c}=councilFixture(),before=s.factions.egypt.treasury;
 assert.ok(eligibleCulturalLeagueTargets(s,c,'egypt').includes('senate'));
 const proposed=proposeCulturalLeagueMotion(s,c.id,'egypt','admission','senate');assert.equal(proposed.ok,true);
 assert.equal(s.factions.egypt.treasury,before-4);assert.equal(c.parties.length,3);
 for(let i=0;i<4;i++){nextMonth(s);advanceCulturalLeagueMotions(s)}
 assert.equal(proposed.motion.status,'passed');assert.equal(proposed.motion.courierEscrow,0);
 assert.equal(c.parties.length,3);assert.equal(s.world.culturalLeagueAdmissions[0].status,'pending');
 const senateTreasury=s.factions.senate.treasury;
 for(let i=0;i<4;i++){nextMonth(s);advanceCulturalLeagueAdmissions(s,()=>.5)}
 assert.equal(s.world.culturalLeagueAdmissions[0].status,'accepted');assert.equal(c.parties.length,4);
 assert.equal(s.factions.senate.treasury,senateTreasury-3);assert.equal(c.reserve,12);
 assert.equal(validPlayableCampaign(s),true);
 assert.equal(upgradeSave(structuredClone(s)).world.culturalLeagueMotions[0].status,'passed');
 const older=structuredClone(s);older.world.culturalLeagues[0].charter.leadership='founding_coordinator';
 assert.equal(upgradeSave(older).world.culturalLeagues[0].charter.leadership,'member_majority');
 const corrupt=structuredClone(s);corrupt.world.culturalLeagues[0].motions={};
 assert.equal(validPlayableCampaign(corrupt),false);
});

test('a recipient court can favor a cultural league invitation after a named social encounter',()=>{
 const answer=warm=>{
  const {s,c}=councilFixture();
  if(warm)initializeCursus(s).contacts.push({actor:'senate',target:'egypt',id:'cleopatra',status:'open',trust:35,relationship:{diplomaticSympathy:16}});
  assert.ok(proposeCulturalLeagueMotion(s,c.id,'egypt','admission','senate').ok);
  for(let i=0;i<4;i++){nextMonth(s);advanceCulturalLeagueMotions(s)}
  for(let i=0;i<4;i++){nextMonth(s);advanceCulturalLeagueAdmissions(s,()=>.89)}
  return s.world.culturalLeagueAdmissions[0].status;
 };
 assert.equal(answer(false),'refused');
 assert.equal(answer(true),'accepted');
});

test('expulsion requires two thirds and returns the departing member share',()=>{
 const {s,c}=councilFixture();
 assert.equal(proposeCulturalLeagueMotion(s,c.id,'egypt','admission','senate').ok,true);
 for(let i=0;i<4;i++){nextMonth(s);advanceCulturalLeagueMotions(s)}
 for(let i=0;i<4;i++){nextMonth(s);advanceCulturalLeagueAdmissions(s,()=>.5)}
 for(const member of ['galatia','bosporus'])s.relations[['senate',member].sort().join(':')]=-80;
 const before=s.factions.senate.treasury,m=proposeCulturalLeagueMotion(s,c.id,'egypt','expulsion','senate').motion;
 for(let i=0;i<4;i++){nextMonth(s);advanceCulturalLeagueMotions(s)}
 assert.equal(m.status,'passed');assert.equal(c.parties.includes('senate'),false);
 assert.ok(s.factions.senate.treasury>before);assert.equal(c.departures.at(-1).motionId,m.id);
 assert.equal(validPlayableCampaign(s),true);
});

test('a human nominee must answer and may refuse without paying joining dues',()=>{
 const {s,c}=councilFixture();s.player='senate';
 const m=proposeCulturalLeagueMotion(s,c.id,'egypt','admission','senate').motion;
 for(let i=0;i<4;i++){nextMonth(s);advanceCulturalLeagueMotions(s)}
 assert.equal(m.status,'passed');const x=s.world.culturalLeagueAdmissions[0];
 const before=s.factions.senate.treasury;
 nextMonth(s);advanceCulturalLeagueAdmissions(s,()=>.5);nextMonth(s);advanceCulturalLeagueAdmissions(s,()=>.5);
 assert.equal(x.phase,'awaiting_player');assert.equal(c.parties.includes('senate'),false);
 assert.equal(answerCulturalLeagueAdmission(s,x.id,'refuse').ok,true);
 nextMonth(s);advanceCulturalLeagueAdmissions(s,()=>.5);nextMonth(s);advanceCulturalLeagueAdmissions(s,()=>.5);
 assert.equal(x.status,'refused');assert.equal(s.factions.senate.treasury,before);
 assert.equal(c.parties.includes('senate'),false);
});

test('member leadership and dissolution use separate majority rules',()=>{
 const {s,c}=councilFixture();
 const election=proposeCulturalLeagueMotion(s,c.id,'galatia','leadership','galatia').motion;
 nextMonth(s);advanceCulturalLeagueMotions(s);
 assert.equal(voteCulturalLeagueMotion(s,election.id,'egypt','yes').ok,true);
 for(let i=0;i<3;i++){nextMonth(s);advanceCulturalLeagueMotions(s)}
 assert.equal(election.status,'passed');assert.equal(c.leader,'galatia');
 c.cohesion=20;const dissolution=proposeCulturalLeagueMotion(s,c.id,'galatia','dissolution','galatia').motion;
 nextMonth(s);advanceCulturalLeagueMotions(s);
 assert.equal(voteCulturalLeagueMotion(s,dissolution.id,'egypt','yes').ok,true);
 for(let i=0;i<3;i++){nextMonth(s);advanceCulturalLeagueMotions(s)}
 assert.equal(dissolution.status,'passed');assert.equal(c.status,'dissolved');assert.equal(c.reserve,0);
 assert.equal(validPlayableCampaign(s),true);
});

test('a dated cultural charter letter records consent and sends one outcome',()=>{
 const s=fixture();s.player='galatia';
 const offer=proposeCulturalLeague(s,'egypt',['galatia','bosporus'],'greek').offer;
 for(let i=0;i<2;i++){nextMonth(s);advanceCulturalLeagueOffers(s,()=>.5)}
 syncCulturalLeagueLetters(s);syncCulturalLeagueLetters(s);
 const letter=s.mail.messages.find(m=>m.id===offer.mailId);
 assert.equal(letter.context.kind,'cultural_league_offer');assert.deepEqual(letter.created,offer.sent);
 assert.equal(letter.delivery,'received');assert.equal(s.mail.messages.filter(m=>m.context?.kind==='cultural_league_offer').length,1);
 const before=s.factions.galatia.treasury;
 assert.equal(replyToLetter(s,letter.id,'accept_cultural_league',{}).ok,true);
 assert.equal(offer.playerDecision,'accepted');assert.equal(s.factions.galatia.treasury,before);
 assert.equal(replyToLetter(s,letter.id,'refuse',{}).ok,false);
 for(let i=0;i<2;i++){nextMonth(s);advanceCulturalLeagueOffers(s,()=>.5)}
 syncCulturalLeagueLetters(s);syncCulturalLeagueLetters(s);
 assert.equal(offer.status,'accepted');assert.equal(s.factions.galatia.treasury,before-3);
 assert.equal(s.mail.messages.filter(m=>m.context?.kind==='cultural_league_result').length,1);
 assert.equal(validPlayableCampaign(s),true);
});

test('a membership letter waits for the return and confirms once',()=>{
 const {s,c}=councilFixture();s.player='senate';
 proposeCulturalLeagueMotion(s,c.id,'egypt','admission','senate');
 for(let i=0;i<4;i++){nextMonth(s);advanceCulturalLeagueMotions(s)}
 const admission=s.world.culturalLeagueAdmissions[0];
 for(let i=0;i<2;i++){nextMonth(s);advanceCulturalLeagueAdmissions(s,()=>.5)}
 syncCulturalLeagueLetters(s);
 const letter=s.mail.messages.find(m=>m.id===admission.mailId),before=s.factions.senate.treasury;
 assert.equal(letter.context.kind,'cultural_league_admission');
 assert.equal(replyToLetter(s,letter.id,'accept_cultural_admission',{}).ok,true);
 assert.equal(s.factions.senate.treasury,before);assert.equal(c.parties.includes('senate'),false);
 for(let i=0;i<4;i++){nextMonth(s);advanceCulturalLeagueAdmissions(s,()=>.5)}
 syncCulturalLeagueLetters(s);syncCulturalLeagueLetters(s);
 assert.equal(admission.status,'accepted');assert.equal(c.parties.includes('senate'),true);
 assert.equal(s.factions.senate.treasury,before-3);
 assert.equal(s.mail.messages.filter(m=>m.context?.kind==='cultural_league_admission_result').length,1);
 assert.equal(validPlayableCampaign(s),true);
});

test('a cultural council ballot can be answered in correspondence',()=>{
 const {s,c}=councilFixture();
 const motion=proposeCulturalLeagueMotion(s,c.id,'galatia','leadership','galatia').motion;
 nextMonth(s);advanceCulturalLeagueMotions(s);syncCulturalLeagueLetters(s);
 const letter=s.mail.messages.find(m=>m.id===motion.mailId);
 assert.equal(letter.context.kind,'cultural_league_motion');assert.deepEqual(letter.created,motion.opened);
 assert.equal(replyToLetter(s,letter.id,'yes',{}).ok,true);assert.equal(motion.votes.egypt,'yes');
 for(let i=0;i<3;i++){nextMonth(s);advanceCulturalLeagueMotions(s)}
 syncCulturalLeagueLetters(s);syncCulturalLeagueLetters(s);
 assert.equal(motion.status,'passed');assert.equal(c.leader,'galatia');
 assert.equal(s.mail.messages.filter(m=>m.context?.kind==='cultural_league_motion_result').length,1);
 assert.equal(validPlayableCampaign(s),true);
});
