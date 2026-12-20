import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,estimatedStrength,upgradeSave,tick,isWar} from '../engine.js?v=world-main-merge-1';
import {formCoalition,advanceCoalitions} from '../coalitions.js?v=world-main-merge-1';
import {sendCoalitionInvitation,advanceCoalitionInvitations} from '../coalition-negotiations.js?v=world-main-merge-1';
import {proposeCoalitionMotion,voteCoalitionMotion,advanceCoalitionMotions,proposeCoalitionMotionsAI} from '../coalition-motions.js?v=world-main-merge-1';
import {coalitionCouncilHtml} from '../coalition-council-ui.js?v=world-main-merge-1';
import {syncCoalitionMotionLetters,receivedMail,replyToLetter} from '../epistulae.js?v=world-main-merge-1';
import {validPlayableCampaign} from '../local-campaign-save.js';
import {knownOrganizations} from '../map-lab/organization-map.js';
import {knownTreatyDocuments} from '../treaty-observation.js?v=treaty-observation-1';
import {inspectState} from '../inspector-diagnostics.js?v=world-main-merge-1';

const key=(a,b)=>[a,b].sort().join(':');
function fixture(){
 const s=newGame('caesar');s.wars=[];
 for(const [a,b] of [['caesar','egypt'],['caesar','numidia'],['egypt','numidia']])s.relations[key(a,b)]=40;
 for(const id of ['caesar','egypt','numidia'])s.relations[key(id,'senate')]=-35;
 for(const id of ['caesar','egypt','numidia'])s.factions[id].treasury=50;
 return s;
}
test('a sovereign confederation collects only eligible quarterly dues and preserves its charter in a save',()=>{
 let s=fixture();const formed=formCoalition(s,'egypt',['caesar','numidia'],'senate',estimatedStrength,{kind:'confederal',allowPlayer:true,consentingPlayer:true,consentingLeader:true,priorConsent:true});
 assert.ok(formed.ok,JSON.stringify(formed));const c=formed.coalition;
 assert.equal(c.charter.dues,'quarterly_common_reserve');assert.equal(c.charter.participation,'member_vote_only');
 assert.deepEqual(c.obligations,['fund_common_reserve','consult_on_target_policy']);
 assert.ok(c.parties.every(id=>c.contributions[id].policy==='diplomacy'));
 assert.equal(knownTreatyDocuments(s,'caesar','coalition')[0].type,'confederal');
 s.month=3;const before=Object.fromEntries(c.parties.map(id=>[id,s.factions[id].treasury]));advanceCoalitions(s);
 assert.equal(c.reserve,3);for(const id of c.parties)assert.equal(s.factions[id].treasury,before[id]-1);
 s.factions.numidia.treasury=10;s.month=6;advanceCoalitions(s);
 assert.equal(c.reserve,5);assert.equal(s.factions.numidia.treasury,10);
 s=upgradeSave(structuredClone(s));assert.equal(s.coalitions[0].reserve,5);
 assert.equal(knownOrganizations(s,'caesar')[0].reserve,5);
 assert.equal(inspectState(s).some(x=>x.severity==='fatal'),false);
 assert.ok(!isWar(s,'caesar','senate'));
});
test('courier ratification charges quarterly dues only after each court receives its signed charter',()=>{
 const s=fixture();s.world.diplomaticKnowledge.caesar={egypt:{id:'egypt',kind:'agreement',status:'active',parties:['caesar','egypt'],year:s.year,month:s.month},numidia:{id:'numidia',kind:'agreement',status:'active',parties:['caesar','numidia'],year:s.year,month:s.month}};
 assert.ok(sendCoalitionInvitation(s,'caesar',['egypt','numidia'],'senate',{kind:'confederal'}).ok);
 for(let i=0;i<4;i++){s.month++;advanceCoalitionInvitations(s,estimatedStrength,()=>.5)}
 const c=s.coalitions[0];assert.equal(c.kind,'confederal');assert.ok(c.reference);
 assert.equal(proposeCoalitionMotion(s,c.id,'caesar','position','senate',{policy:'oppose'}).reason,'signatures');
 const balance=s.factions.egypt.treasury;s.month=6;advanceCoalitions(s);
 assert.equal(s.factions.egypt.treasury,balance);assert.equal(c.reserve,1);
 for(let i=0;i<2;i++){s.month++;advanceCoalitionInvitations(s,estimatedStrength,()=>.5)}
 assert.equal(knownTreatyDocuments(s,'egypt','coalition')[0].type,'confederal');
 assert.ok(proposeCoalitionMotion(s,c.id,'caesar','position','senate',{policy:'oppose'}).ok);
});
test('a council grant needs a majority, transfers exactly six from the reserve, and survives save and mail',()=>{
 let s=fixture();const c=formCoalition(s,'egypt',['caesar','numidia'],'senate',estimatedStrength,{kind:'confederal',allowPlayer:true,consentingPlayer:true,consentingLeader:true,priorConsent:true}).coalition;
 c.reserve=12;const html=coalitionCouncilHtml(s,'en',id=>id,x=>x,(_,year)=>String(year));
 assert.match(html,/Common reserve 12\/60/);assert.match(html,/Propose 6 treasury grant/);
 const proposed=proposeCoalitionMotion(s,c.id,'egypt','grant','caesar');assert.ok(proposed.ok);
 assert.equal(proposed.motion.amount,6);const recipientBefore=s.factions.caesar.treasury;
 s.month++;advanceCoalitionMotions(s);syncCoalitionMotionLetters(s);
 const letter=receivedMail(s).find(x=>x.context?.motionId===proposed.motion.id);
 assert.ok(letter);assert.match(letter.body[0],/granting 6 treasury/);
 assert.ok(voteCoalitionMotion(s,proposed.motion.id,'caesar','yes').ok);
 s.month+=3;advanceCoalitionMotions(s);
 assert.equal(proposed.motion.status,'passed');assert.equal(c.reserve,6);assert.equal(s.factions.caesar.treasury,recipientBefore+6);
 assert.deepEqual(s.wars,[]);s=upgradeSave(structuredClone(s));
 assert.equal(s.coalitions[0].motions.at(-1).amount,6);
 assert.equal(inspectState(s).some(x=>x.code==='invalid-coalition-motion'),false);
});
test('wealthy diplomatic AI can invite a confederation without revealing foreign resources',()=>{
 const s=fixture();s.difficulty='expert';s.month=4;s.seed=31;s.factions.egypt.treasury=120;
 s.relations[key('egypt','galatia')]=40;
 s.world.strategicPlans={egypt:{goal:'diplomacy',signature:'',date:s.year*12+5}};
 s.world.diplomaticKnowledge.egypt={numidia:{id:'numidia',kind:'agreement',status:'active',parties:['egypt','numidia'],year:s.year,month:s.month},galatia:{id:'galatia',kind:'agreement',status:'active',parties:['egypt','galatia'],year:s.year,month:s.month}};
 tick(s);const invite=s.world.coalitionInvitations.find(x=>x.leader==='egypt'&&x.target==='senate');
 assert.ok(invite);assert.equal(invite.kind,'confederal');assert.ok(!invite.members.includes(s.player));
});

test('member ballot changes confederation dues and a saved quarter collects exactly once',()=>{
 let s=fixture();let c=formCoalition(s,'egypt',['caesar','numidia'],'senate',estimatedStrength,{kind:'confederal',allowPlayer:true,consentingPlayer:true,consentingLeader:true,priorConsent:true}).coalition;
 assert.equal(c.charter.quarterlyDues,1);
 assert.equal(proposeCoalitionMotion(s,c.id,'caesar','dues','caesar',{quarterlyDues:4}).ok,false);
 assert.equal(proposeCoalitionMotion(s,c.id,'caesar','dues','caesar',{quarterlyDues:1}).ok,false);
 const motion=proposeCoalitionMotion(s,c.id,'caesar','dues','caesar',{quarterlyDues:2});assert.ok(motion.ok);
 assert.match(coalitionCouncilHtml(s,'en',id=>id,x=>x,(_,year)=>String(year)),/Quarterly dues/);
 assert.equal(inspectState(s).some(x=>x.code==='invalid-coalition-motion'),false);
 s=upgradeSave(structuredClone(s));c=s.coalitions[0];assert.equal(validPlayableCampaign(s),true);
 s.month++;assert.equal(voteCoalitionMotion(s,motion.motion.id,'egypt','yes').ok,true);
 for(let i=0;i<3;i++){s.month++;advanceCoalitionMotions(s)}
 assert.equal(s.world.coalitionMotions[0].status,'passed');assert.equal(c.charter.quarterlyDues,2);
 while(s.month%3!==0)s.month++;
 const before=c.reserve,cash=s.factions.caesar.treasury;
 advanceCoalitions(s);advanceCoalitions(s);
 assert.equal(c.reserve,before+6);assert.equal(s.factions.caesar.treasury,cash-2);
 assert.equal(validPlayableCampaign(s),true);
 const invalid=structuredClone(s);invalid.world.coalitionMotions[0].quarterlyDues=9;
 assert.equal(validPlayableCampaign(invalid),false);
});

test('old confederation save keeps its former one treasury rate',()=>{
 const s=fixture(),c=formCoalition(s,'egypt',['caesar','numidia'],'senate',estimatedStrength,{kind:'confederal',allowPlayer:true,consentingPlayer:true,consentingLeader:true,priorConsent:true}).coalition;
 delete c.charter.quarterlyDues;
 const restored=upgradeSave(structuredClone(s));
 assert.equal(restored.coalitions[0].charter.quarterlyDues,1);
});

test('human member gets the proposed confederation dues in a ballot letter',()=>{
 const s=fixture(),c=formCoalition(s,'egypt',['caesar','numidia'],'senate',estimatedStrength,{kind:'confederal',allowPlayer:true,consentingPlayer:true,consentingLeader:true,priorConsent:true}).coalition;
 const motion=proposeCoalitionMotion(s,c.id,'egypt','dues','egypt',{quarterlyDues:0});assert.ok(motion.ok);
 s.month++;syncCoalitionMotionLetters(s);
 const letter=receivedMail(s).find(x=>x.context?.motionId===motion.motion.id);
 assert.ok(letter);assert.match(letter.body[0],/from 1 to 0 treasury per court/);
 assert.equal(replyToLetter(s,letter.id,'yes',{}).ok,true);
});

test('confederation AI suggests lower dues when a member is strained',()=>{
 const s=fixture(),c=formCoalition(s,'egypt',['caesar','numidia'],'senate',estimatedStrength,{kind:'confederal',allowPlayer:true,consentingPlayer:true,consentingLeader:true,priorConsent:true}).coalition;
 s.month=12;s.factions.numidia.treasury=12;
 proposeCoalitionMotionsAI(s);
 assert.equal(s.world.coalitionMotions.at(-1)?.kind,'dues');
 assert.equal(s.world.coalitionMotions.at(-1)?.quarterlyDues,0);
});
