import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,estimatedStrength,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {formCoalition} from '../coalitions.js?v=world-main-merge-1';
import {proposeCoalitionMotion} from '../coalition-motions.js?v=world-main-merge-1';
import {coalitionCouncilHtml} from '../coalition-council-ui.js?v=world-main-merge-1';
import {campaignDate} from '../campaign-date.js?v=world-main-merge-1';

test('council displays the correct BCE ballot deadline and only known nominees',()=>{
 const s=newGame('caesar');s.relations['caesar:egypt']=40;s.relations['caesar:numidia']=40;s.relations['egypt:senate']=-30;s.relations['numidia:senate']=-30;
 const formed=formCoalition(s,'caesar',['egypt','numidia'],'senate',estimatedStrength);assert.ok(formed.ok);formed.coalition.leader='egypt';
 s.world.diplomaticKnowledge.caesar||={};s.world.diplomaticKnowledge.caesar.armenia={id:'contact',kind:'agreement',status:'active',parties:['caesar','armenia'],year:s.year,month:s.month};
 const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;'),name=id=>id;
 let html=coalitionCouncilHtml(s,'en',name,esc,campaignDate);
 assert.match(html,/Nominate member/);assert.match(html,/armenia/);assert.doesNotMatch(html,/mauretania/);
 const motion=proposeCoalitionMotion(s,formed.coalition.id,'caesar','admission','armenia');assert.ok(motion.ok);
 html=coalitionCouncilHtml(s,'en',name,esc,campaignDate);
 assert.match(html,/Closes 5\/49 BCE/);assert.match(html,/Member nomination/);
});

test('coalition charter records keep admission terms, shared goal and obligations through old-save upgrade',()=>{
 const s=newGame('caesar');s.relations['caesar:egypt']=40;s.relations['caesar:numidia']=40;s.relations['egypt:senate']=-30;s.relations['numidia:senate']=-30;
 const formed=formCoalition(s,'caesar',['egypt','numidia'],'senate',estimatedStrength,{name:'Jupiter Council'});
 assert.ok(formed.ok);const c=formed.coalition;
 assert.deepEqual(c.requirements,{minimumMembers:3,maximumMembers:5,entryTreasury:5,leaderRelation:15,consent:true});
 assert.deepEqual(c.goals,['defend_against_threat']);
 assert.equal(c.charter.militaryObligations,'defense_request_requires_consent');
 assert.equal(c.charter.diplomaticObligations,'none_beyond_charter');
 const html=coalitionCouncilHtml(s,'en',id=>id,x=>x,campaignDate);
 for(const phrase of ['CHARTER AND COMMITMENTS','Founding members','Current members','Shared goal','Membership requirements','Defense requests require each court’s consent','Your commitment'])assert.ok(html.includes(phrase),phrase);
 const old=structuredClone(s);delete old.coalitions[0].requirements;delete old.coalitions[0].goals;delete old.coalitions[0].charter.militaryObligations;delete old.coalitions[0].charter.diplomaticObligations;
 const restored=upgradeSave(old).coalitions[0];
 assert.deepEqual(restored.requirements,c.requirements);assert.deepEqual(restored.goals,c.goals);
 assert.equal(restored.charter.militaryObligations,c.charter.militaryObligations);
 assert.equal(restored.charter.diplomaticObligations,c.charter.diplomaticObligations);
});
