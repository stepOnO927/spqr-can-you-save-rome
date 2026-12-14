import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {visibleSocialLinks,visiblePoliticalLinks,visibleForeignPoliticalLinks,visibleGatherings} from '../map-lab/social-network.js';
import {rememberTreatyCopy} from '../treaty-observation.js?v=treaty-observation-1';
import {sendLetter,replyToLetter,advanceMail} from '../epistulae.js?v=world-main-merge-1';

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

test('foreign political ties come only from delivered dated reports, never live foreign papers',()=>{
 let state=newGame('caesar');
 rememberTreatyCopy(state,{id:'private-trade',kind:'agreement',type:'trade',parties:['egypt','numidia'],status:'active'},['egypt','numidia']);
 assert.deepEqual(visibleForeignPoliticalLinks(state),[]);
 const report={id:'foreign-league',kind:'coalition',type:'defensive',parties:['egypt','numidia'],status:'active',year:state.year,month:state.month,source:'frontier'};
 state.world.diplomaticKnowledge.caesar||={};
 state.world.diplomaticKnowledge.caesar[report.id]=report;
 assert.deepEqual(visibleForeignPoliticalLinks(state),[{id:report.id,kind:'coalition',type:'defensive',parties:['egypt','numidia'],status:'active',year:state.year,month:state.month}]);
 state.wars.push(['egypt','numidia']);
 assert.deepEqual(visibleForeignPoliticalLinks(state)[0].parties,['egypt','numidia'],'live foreign charter changes must not overwrite our report');
 report.receivedYear=state.year+1;report.receivedMonth=1;
 assert.deepEqual(visibleForeignPoliticalLinks(state),[]);
 delete report.receivedYear;delete report.receivedMonth;
 state=upgradeSave(structuredClone(state));
 assert.equal(visibleForeignPoliticalLinks(state)[0].status,'active');
 state.world.diplomaticKnowledge.caesar[report.id].status='ended';state.world.diplomaticKnowledge.caesar[report.id].month=2;state.month=2;
 assert.equal(visibleForeignPoliticalLinks(state)[0].status,'ended');
});

test('gathering calendar follows received invitations, venue, actual attendance and save format',()=>{
 let state=newGame('caesar');const host=state.world.characters['fictional:1'],guest=state.world.characters.caesar;
 host.location=guest.location='cisalpine';state.wars=[];
 const result=sendLetter(state,{senderId:host.id,senderFaction:'caesar',recipient:'caesar',category:'invitations',subject:['A court gathering','宫廷聚会'],body:['Please attend','请出席'],options:['accept'],context:{kind:'banquet',leader:guest.id}});
 result.letter.delivery='received';assert.equal(replyToLetter(state,result.letter.id,'accept',{}).ok,true);
 let rows=visibleGatherings(state);assert.equal(rows.length,1);assert.deepEqual([rows[0].venue,rows[0].status,rows[0].reason[0]],['cisalpine','scheduled','A court gathering']);
 state=upgradeSave(structuredClone(state));rows=visibleGatherings(state);assert.equal(rows[0].status,'scheduled');
 state.year=Math.floor((rows[0].year*12+rows[0].month-1)/12);state.month=rows[0].year*12+rows[0].month-state.year*12;advanceMail(state);
 assert.equal(visibleGatherings(state)[0].status,'held');
 const hidden=structuredClone(state);hidden.mail.messages.find(m=>m.id===result.letter.id).delivery='traveling';assert.deepEqual(visibleGatherings(hidden),[]);
});
