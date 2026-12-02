import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {visibleSocialLinks,visiblePoliticalLinks} from '../map-lab/social-network.js';
import {rememberTreatyCopy} from '../treaty-observation.js?v=treaty-observation-1';

test('social overview exposes own trust and delivered personal contact without foreign private trust',()=>{
 let state=newGame('caesar');
 state.world.personalRelations['antony:caesar']={trust:34,meetings:2};
 state.world.personalRelations['caesar:cleopatra']={trust:88,meetings:40};
 assert.deepEqual(visibleSocialLinks(state).filter(link=>link.kind==='own'&&[link.from,link.to].includes('caesar')&&[link.from,link.to].includes('antony')).map(link=>[link.trust,link.meetings]),[[34,2]]);
 assert.equal(visibleSocialLinks(state).some(link=>link.kind==='contact'),false);
 state.meetings.push({actor:'senate',targetFaction:'egypt',person:'pompey',target:'cleopatra',status:'met',year:state.year,month:state.month,contactCredit:9});
 state.meetings.push({actor:'caesar',targetFaction:'egypt',person:'caesar',target:'cleopatra',status:'met',year:state.year+1,month:state.month,contactCredit:8});
 assert.equal(visibleSocialLinks(state).some(link=>link.kind==='contact'),false);
 state.meetings.push({actor:'egypt',targetFaction:'caesar',person:'cleopatra',target:'caesar',status:'met',year:state.year,month:state.month,contactCredit:2});
 let contact=visibleSocialLinks(state).filter(link=>link.kind==='contact');
 assert.deepEqual(contact.map(link=>[link.from,link.to,link.credit,link.year,link.month]),[['caesar','cleopatra',2,state.year,state.month]]);
 assert.ok(!('trust' in contact[0]));
 state=upgradeSave(structuredClone(state));
 assert.deepEqual(visibleSocialLinks(state).filter(link=>link.kind==='contact'),contact);
});

test('missing own people do not expose their internal trust in the overview',()=>{
 const state=newGame('caesar');state.world.personalRelations['antony:caesar']={trust:71,meetings:1};
 assert.equal(visibleSocialLinks(state).filter(link=>link.kind==='own').length,1);
 state.world.characters.caesar.missing={year:state.year,month:state.month};
 assert.equal(visibleSocialLinks(state).filter(link=>link.kind==='own').length,0);
});

test('political overview uses only active copies held by the player',()=>{
 const state=newGame('caesar');
 rememberTreatyCopy(state,{id:'foreign-paper',kind:'agreement',type:'trade',parties:['egypt','senate'],status:'active'},['egypt','senate']);
 assert.deepEqual(visiblePoliticalLinks(state),[]);
 rememberTreatyCopy(state,{id:'own-paper',kind:'agreement',type:'trade',parties:['caesar','egypt'],status:'active'},['caesar','egypt']);
 assert.deepEqual(visiblePoliticalLinks(state).map(link=>[link.id,link.parties]),[['own-paper',['caesar','egypt']]]);
});
