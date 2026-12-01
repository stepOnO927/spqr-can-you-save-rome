import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,estimatedStrength,upgradeSave,tick,isWar} from '../engine.js?v=world-main-merge-1';
import {formCoalition} from '../coalitions.js?v=world-main-merge-1';
import {sendCoalitionInvitation,advanceCoalitionInvitations} from '../coalition-negotiations.js?v=world-main-merge-1';
import {proposeCoalitionMotion,advanceCoalitionMotions} from '../coalition-motions.js?v=world-main-merge-1';
import {coalitionCouncilHtml} from '../coalition-council-ui.js?v=world-main-merge-1';
import {syncCoalitionMotionLetters,receivedMail} from '../epistulae.js?v=world-main-merge-1';
import {knownTreatyDocuments} from '../treaty-observation.js?v=treaty-observation-1';
import {knownOrganizations} from '../map-lab/organization-map.js';
import {inspectState} from '../inspector-diagnostics.js?v=world-main-merge-1';

const key=(a,b)=>[a,b].sort().join(':');
function fixture(){
 const s=newGame('caesar');s.wars=[];
 for(const id of ['caesar','egypt','numidia','mauretania','galatia']){
  s.factions[id].treasury=65;s.relations[key(id,'senate')]=-35;
  for(const other of ['caesar','egypt','numidia','mauretania','galatia'])if(id!==other)s.relations[key(id,other)]=40;
 }
 return s;
}
test('federal charter delegates a shared external stance while preserving five sovereign courts',()=>{
 let s=fixture();const result=formCoalition(s,'egypt',['caesar','numidia','mauretania','galatia'],'senate',estimatedStrength,{kind:'federal',allowPlayer:true,consentingPlayer:true,consentingLeader:true,priorConsent:true});
 assert.ok(result.ok,JSON.stringify(result));const c=result.coalition;
 assert.equal(c.charter.externalPolicy,'binding_two_thirds_council_position');
 assert.deepEqual(c.obligations,['enact_council_external_position']);
 assert.equal(c.reserve,undefined);assert.ok(c.parties.every(id=>c.contributions[id].policy==='diplomacy'));
 assert.match(coalitionCouncilHtml(s,'en',id=>id,x=>x,(_,year)=>String(year)),/two-thirds vote binds all members/);
 assert.equal(knownTreatyDocuments(s,'caesar','coalition')[0].type,'federal');
 s=upgradeSave(structuredClone(s));assert.equal(s.coalitions[0].charter.externalPolicy,'binding_two_thirds_council_position');
 assert.equal(knownOrganizations(s,'caesar')[0].type,'federal');
 assert.equal(inspectState(s).some(x=>x.severity==='fatal'),false);
 assert.ok(!isWar(s,'caesar','senate'));
});
test('three of five cannot bind a federation, but four votes bind a dissenting member without war',()=>{
 const s=fixture(),c=formCoalition(s,'egypt',['caesar','numidia','mauretania','galatia'],'senate',estimatedStrength,{kind:'federal',allowPlayer:true,consentingPlayer:true,consentingLeader:true,priorConsent:true}).coalition;
 const original=s.relations[key('mauretania','senate')];
 const rejected=proposeCoalitionMotion(s,c.id,'egypt','position','senate',{policy:'oppose'}).motion;
 Object.assign(rejected.votes,{caesar:'yes',numidia:'yes',mauretania:'no',galatia:'no'});
 s.month+=4;advanceCoalitionMotions(s);
 assert.equal(rejected.status,'rejected');assert.equal(s.relations[key('mauretania','senate')],original);
 const passed=proposeCoalitionMotion(s,c.id,'egypt','position','senate',{policy:'oppose'}).motion;
 s.month++;syncCoalitionMotionLetters(s);
 const ballot=receivedMail(s).find(x=>x.context?.motionId===passed.id);
 assert.ok(ballot);assert.match(ballot.body[0],/two-thirds vote binds all members/);
 Object.assign(passed.votes,{caesar:'yes',numidia:'yes',galatia:'yes',mauretania:'no'});
 s.month+=3;advanceCoalitionMotions(s);syncCoalitionMotionLetters(s);
 assert.equal(passed.status,'passed');assert.equal(s.relations[key('mauretania','senate')],original-4);
 assert.ok(receivedMail(s).some(x=>x.context?.kind==='coalition_motion_result'&&x.context.motionId===passed.id&&/binds every member/.test(x.body[0])));
 assert.equal(c.resolutions[0].binding,true);assert.deepEqual(c.resolutions[0].adopters,c.parties);
 assert.deepEqual(s.wars,[]);assert.equal(inspectState(upgradeSave(structuredClone(s))).some(x=>x.code==='invalid-coalition-motion'),false);
});
test('a courier-signed federation waits for every charter before asking for a binding vote',()=>{
 const s=fixture();s.world.diplomaticKnowledge.caesar={egypt:{id:'egypt',kind:'agreement',status:'active',parties:['caesar','egypt'],year:s.year,month:s.month},numidia:{id:'numidia',kind:'agreement',status:'active',parties:['caesar','numidia'],year:s.year,month:s.month}};
 assert.ok(sendCoalitionInvitation(s,'caesar',['egypt','numidia'],'senate',{kind:'federal'}).ok);
 for(let i=0;i<4;i++){s.month++;advanceCoalitionInvitations(s,estimatedStrength,()=>.5)}
 const c=s.coalitions[0];assert.equal(c.kind,'federal');
 assert.equal(proposeCoalitionMotion(s,c.id,'caesar','position','senate',{policy:'oppose'}).reason,'signatures');
 for(let i=0;i<2;i++){s.month++;advanceCoalitionInvitations(s,estimatedStrength,()=>.5)}
 assert.equal(knownTreatyDocuments(s,'egypt','coalition')[0].type,'federal');
 assert.ok(proposeCoalitionMotion(s,c.id,'caesar','position','senate',{policy:'oppose'}).ok);
});
test('an AI court with exceptional legitimacy can independently propose a diplomatic federation',()=>{
 const s=fixture();s.difficulty='expert';s.month=4;s.seed=31;s.factions.egypt.treasury=65;s.factions.egypt.legitimacy=95;
 s.world.strategicPlans={egypt:{goal:'diplomacy',signature:'',date:s.year*12+5}};
 s.world.diplomaticKnowledge.egypt={numidia:{id:'numidia',kind:'agreement',status:'active',parties:['egypt','numidia'],year:s.year,month:s.month},galatia:{id:'galatia',kind:'agreement',status:'active',parties:['egypt','galatia'],year:s.year,month:s.month}};
 tick(s);const invite=s.world.coalitionInvitations.find(x=>x.leader==='egypt'&&x.target==='senate');
 assert.ok(invite);assert.equal(invite.kind,'federal');assert.ok(!invite.members.includes(s.player));
});
