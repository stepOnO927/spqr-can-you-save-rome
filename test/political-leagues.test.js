import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,estimatedStrength,upgradeSave,tick,isWar} from '../engine.js?v=world-main-merge-1';
import {formCoalition,admitCoalitionMember,coalitionPoliticalInterest} from '../coalitions.js?v=world-main-merge-1';
import {sendCoalitionInvitation,advanceCoalitionInvitations} from '../coalition-negotiations.js?v=world-main-merge-1';
import {proposeCoalitionMotion,voteCoalitionMotion,advanceCoalitionMotions,proposeCoalitionMotionsAI} from '../coalition-motions.js?v=world-main-merge-1';
import {coalitionCouncilHtml} from '../coalition-council-ui.js?v=world-main-merge-1';
import {syncCoalitionMotionLetters,receivedMail} from '../epistulae.js?v=world-main-merge-1';
import {knownTreatyDocuments} from '../treaty-observation.js?v=treaty-observation-1';
import {knownOrganizations} from '../map-lab/organization-map.js';
import {inspectState} from '../inspector-diagnostics.js?v=world-main-merge-1';

const key=(a,b)=>[a,b].sort().join(':');
function fixture(){const s=newGame('caesar');s.wars=[];s.relations[key('caesar','egypt')]=40;s.relations[key('egypt','numidia')]=40;s.relations[key('caesar','numidia')]=40;for(const id of ['caesar','egypt','numidia'])s.relations[key(id,'senate')]=-35;return s}
test('a political league signs by courier, preserves its type in saves and creates no military obligation',()=>{
 let s=fixture();s.world.diplomaticKnowledge.caesar={egypt:{id:'egypt',kind:'agreement',status:'active',parties:['caesar','egypt'],year:s.year,month:s.month},numidia:{id:'numidia',kind:'agreement',status:'active',parties:['caesar','numidia'],year:s.year,month:s.month}};
 assert.ok(coalitionPoliticalInterest(s,'egypt','senate').interested);
 assert.ok(sendCoalitionInvitation(s,'caesar',['egypt','numidia'],'senate',{kind:'political',name:'League of Three Courts'}).ok);
 for(let i=0;i<4;i++){s.month++;advanceCoalitionInvitations(s,estimatedStrength,()=>.5)}
 assert.equal(s.world.coalitionInvitations[0].status,'accepted');assert.equal(s.coalitions[0].kind,'political');
 for(let i=0;i<2;i++){s.month++;advanceCoalitionInvitations(s,estimatedStrength,()=>.5)}
 s=upgradeSave(structuredClone(s));const c=s.coalitions[0];
 assert.equal(c.charter.purpose,'coordinate_diplomacy');assert.equal(c.charter.participation,'member_vote_only');
 assert.ok(c.parties.every(id=>c.contributions[id].policy==='diplomacy'));
 assert.equal(knownTreatyDocuments(s,'egypt','coalition')[0].type,'political');
 assert.equal(knownOrganizations(s,'caesar')[0].type,'political');
 assert.ok(!isWar(s,'caesar','senate'));assert.ok(!isWar(s,'egypt','senate'));
 assert.equal((s.world.coalitionDefenseCalls||[]).length,0);
 assert.equal(inspectState(s).some(x=>x.severity==='fatal'),false);
});
test('a passed political position changes only approving courts and never declares war',()=>{
 const s=fixture();const result=formCoalition(s,'egypt',['caesar','numidia'],'senate',estimatedStrength,{kind:'political',allowPlayer:true,consentingPlayer:true,consentingLeader:true,priorConsent:true});
 assert.ok(result.ok,JSON.stringify(result));const c=result.coalition;
 assert.match(coalitionCouncilHtml(s,'en',id=>id,x=>x,(_,year)=>String(year)),/Propose position vote/);
 const before=Object.fromEntries(c.parties.map(id=>[id,s.relations[key(id,'senate')]]));
 const proposed=proposeCoalitionMotion(s,c.id,'egypt','position','senate',{policy:'oppose'});assert.ok(proposed.ok);
 s.month++;advanceCoalitionMotions(s);syncCoalitionMotionLetters(s);
 const letter=receivedMail(s).find(x=>x.context?.kind==='coalition_motion'&&x.context.motionId===proposed.motion.id);
 assert.ok(letter);assert.match(letter.body[0],/only approving courts adopt/);
 assert.ok(voteCoalitionMotion(s,proposed.motion.id,'caesar','no').ok);
 s.month+=3;advanceCoalitionMotions(s);
 assert.equal(proposed.motion.status,'passed');assert.deepEqual(c.resolutions[0].adopters,['egypt','numidia']);
 assert.equal(s.relations[key('egypt','senate')],before.egypt-6);
 assert.equal(s.relations[key('numidia','senate')],before.numidia-6);
 assert.equal(s.relations[key('caesar','senate')],before.caesar);
 assert.deepEqual(s.wars,[]);
 const saved=upgradeSave(structuredClone(s));assert.deepEqual(saved.coalitions[0].resolutions,c.resolutions);
 assert.deepEqual(knownOrganizations(saved,'caesar')[0].resolutions,c.resolutions);
 assert.equal(inspectState(saved).some(x=>x.code==='invalid-coalition-motion'),false);
});
test('an AI court pursuing diplomacy can independently propose a political league',()=>{
 const s=fixture();s.difficulty='expert';s.month=4;s.seed=31;s.factions.egypt.treasury=60;s.factions.egypt.legitimacy=50;
 s.relations[key('egypt','galatia')]=40;s.world.strategicPlans={egypt:{goal:'diplomacy',signature:'',date:s.year*12+5}};
 s.world.diplomaticKnowledge.egypt={numidia:{id:'numidia',kind:'agreement',status:'active',parties:['egypt','numidia'],year:s.year,month:s.month},galatia:{id:'galatia',kind:'agreement',status:'active',parties:['egypt','galatia'],year:s.year,month:s.month}};
 tick(s);const invite=s.world.coalitionInvitations.find(x=>x.leader==='egypt'&&x.target==='senate');
 assert.ok(invite);assert.equal(invite.kind,'political');assert.ok(!invite.members.includes(s.player));
});
test('a political member may retain a non-aggression treaty with the diplomatic focus',()=>{
 const s=fixture();const formed=formCoalition(s,'caesar',['egypt','numidia'],'senate',estimatedStrength,{kind:'political',priorConsent:true,consentingLeader:true});assert.ok(formed.ok);
 s.relations[key('caesar','mauretania')]=40;s.relations[key('mauretania','senate')]=-35;
 s.agreements.push({id:'mauretania-senate-nonaggression',type:'non_aggression',parties:['mauretania','senate'],status:'active',expiresAt:s.year*12+s.month+12});
 const joined=admitCoalitionMember(s,formed.coalition.id,'caesar','mauretania',estimatedStrength);assert.ok(joined.ok,JSON.stringify(joined));
 assert.equal(formed.coalition.contributions.mauretania.policy,'diplomacy');assert.equal(s.agreements.at(-1).status,'active');
 assert.ok(!isWar(s,'mauretania','senate'));
});
test('AI political courts can reconcile after relations change without repeating recent positions',()=>{
 const s=fixture();const formed=formCoalition(s,'egypt',['caesar','numidia'],'senate',estimatedStrength,{kind:'political',allowPlayer:true,consentingPlayer:true,consentingLeader:true,priorConsent:true});assert.ok(formed.ok);
 s.month=12;proposeCoalitionMotionsAI(s);let motions=s.world.coalitionMotions.filter(m=>m.kind==='position');assert.equal(motions.length,1);assert.equal(motions[0].policy,'oppose');
 s.year++;s.month=5;advanceCoalitionMotions(s);assert.equal(formed.coalition.resolutions.at(-1).policy,'oppose');
 s.month=6;proposeCoalitionMotionsAI(s);assert.equal(s.world.coalitionMotions.filter(m=>m.kind==='position').length,1);
 s.year++;s.month=6;proposeCoalitionMotionsAI(s);assert.equal(s.world.coalitionMotions.filter(m=>m.kind==='position').length,1,'an adopted stance is not repeated after the cooldown');
 s.relations[key('egypt','senate')]=5;s.relations[key('numidia','senate')]=5;
 proposeCoalitionMotionsAI(s);motions=s.world.coalitionMotions.filter(m=>m.kind==='position');assert.equal(motions.length,2);assert.equal(motions[1].policy,'conciliate');
 s.month=10;advanceCoalitionMotions(s);assert.equal(motions[1].status,'passed');assert.equal(formed.coalition.resolutions.at(-1).policy,'conciliate');assert.deepEqual(s.wars,[]);
});
