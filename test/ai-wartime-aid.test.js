import test from 'node:test';import assert from 'node:assert/strict';
import {newGame,tick,sendStrategicOffer,advanceStrategicOffers,answerStrategicOffer,replyToLetter,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {proposeAgreement} from '../agreements.js?v=world-main-merge-1';
import {observeDiplomacy} from '../diplomatic-knowledge.js?v=world-main-merge-1';
import {buildChessboard} from '../chessboard.js?v=world-main-merge-1';
import {receivedMail} from '../epistulae.js?v=world-main-merge-1';
import {mailboxHtml} from '../mail-ui.js?v=world-main-merge-1';
function setup(seed){const s=newGame('caesar');s.seed=seed;s.wars.push(['egypt','senate']);s.relations['egypt:parthia']=40;assert.ok(proposeAgreement(s,'egypt','parthia','trade').ok);observeDiplomacy(s);s.factions.parthia.treasury=100;s.factions.parthia.food=100;return s}
function advance(s,n){for(let i=0;i<n;i++){s.month++;advanceStrategicOffers(s)}}
test('aid requests hide foreign reserves, take time and do not bind a human recipient',()=>{
 const a=setup(37),b=setup(37);b.factions.parthia.treasury=0;
 assert.deepEqual(sendStrategicOffer(a,'egypt','parthia','senate',{kind:'request_aid'}),sendStrategicOffer(b,'egypt','parthia','senate',{kind:'request_aid'}));
 const balance=a.factions.egypt.treasury;advance(a,1);advance(b,1);assert.equal(a.world.strategicOffers[0].status,'pending');assert.equal(b.world.strategicOffers[0].status,'pending');assert.equal(a.factions.egypt.treasury,balance);
 advance(a,1);advance(b,1);assert.equal(a.world.strategicOffers[0].status,'pending');assert.equal(b.world.strategicOffers[0].status,'pending');
});
function playerRequest(){for(let seed=1;seed<100;seed++){const s=setup(seed*100000+17);s.world.diplomaticKnowledge.egypt.contact={id:'contact',kind:'agreement',status:'active',parties:['egypt','caesar'],year:s.year,month:s.month};assert.ok(sendStrategicOffer(s,'egypt','caesar','senate',{kind:'request_aid'}).ok);advance(s,2);if(s.world.strategicOffers[0].status==='awaiting_decision')return s}throw Error('no request arrived')}
test('a hidden change of leadership during transit does not rewrite the arriving court letter',()=>{
 let compared=false;for(let seed=1;seed<100&&!compared;seed++){const s=setup(seed*100000+17);s.world.diplomaticKnowledge.egypt.contact={id:'contact',kind:'agreement',status:'active',parties:['egypt','caesar'],year:s.year,month:s.month};assert.ok(sendStrategicOffer(s,'egypt','caesar','senate',{kind:'request_aid'}).ok);const other=structuredClone(s);other.world.characters[other.world.strategicOffers[0].senderSnapshot.id].alive=false;other.world.leadership.egypt=['arsinoe'];advance(s,2);advance(other,2);if(s.world.strategicOffers[0].status!=='awaiting_decision')continue;
  const a=receivedMail(s).find(x=>x.context?.kind==='strategic_offer'),b=receivedMail(other).find(x=>x.context?.kind==='strategic_offer');assert.ok(a&&b);assert.deepEqual([a.senderId,a.senderName,a.senderPortrait],[b.senderId,b.senderName,b.senderPortrait]);assert.equal(a.senderId,s.world.strategicOffers[0].senderSnapshot.id);compared=true;
 }assert.ok(compared);
});
test('an old pending strategic letter without an author snapshot falls back to the court',()=>{
 let checked=false;for(let seed=1;seed<100&&!checked;seed++){const s=setup(seed*100000+17);s.world.diplomaticKnowledge.egypt.contact={id:'contact',kind:'agreement',status:'active',parties:['egypt','caesar'],year:s.year,month:s.month};assert.ok(sendStrategicOffer(s,'egypt','caesar','senate',{kind:'request_aid'}).ok);delete s.world.strategicOffers[0].senderSnapshot;s.world.leadership.egypt=['arsinoe'];advance(s,2);if(s.world.strategicOffers[0].status!=='awaiting_decision')continue;const m=receivedMail(s).find(x=>x.context?.kind==='strategic_offer');assert.ok(m);assert.equal(m.senderId,null);assert.equal(m.senderInstitution,'egypt');checked=true}assert.ok(checked);
});
test('a player receives a distinct aid letter and decides before any resources are spent',()=>{
 let s=playerRequest(),offer=s.world.strategicOffers[0],m=receivedMail(s).find(x=>x.context?.offerId===offer.id),treasury=s.factions.caesar.treasury,food=s.factions.caesar.food;
 assert.ok(m);assert.ok(m.options.includes('send_war_aid'));assert.ok(!m.options.includes('join_war'));assert.match(mailboxHtml(s,{lang:'zh',selected:m.id}),/12国库.*8粮食/);
 s=upgradeSave(structuredClone(s));offer=s.world.strategicOffers[0];assert.equal(s.factions.caesar.treasury,treasury);assert.equal(s.factions.caesar.food,food);
 assert.ok(replyToLetter(s,m.id,'send_war_aid',{answerStrategicOffer}).ok);assert.equal(s.factions.caesar.treasury,treasury-12);assert.equal(s.factions.caesar.food,food-8);assert.equal(offer.status,'pending');assert.equal(offer.phase,'return');assert.equal(replyToLetter(s,m.id,'send_war_aid',{answerStrategicOffer}).ok,false);
 const before=s.factions.egypt.treasury;advance(s,2);if(offer.status==='accepted')assert.equal(s.factions.egypt.treasury,before+12);else assert.equal(offer.status,'no_reply');
});
test('declining or lacking supplies never spends resources or sends aid',()=>{
 let s=playerRequest(),m=receivedMail(s).find(x=>x.context?.kind==='strategic_offer');const before=s.factions.caesar.treasury;s.factions.caesar.food=0;assert.equal(replyToLetter(s,m.id,'send_war_aid',{answerStrategicOffer}).ok,false);assert.equal(s.factions.caesar.treasury,before);assert.ok(replyToLetter(s,m.id,'refuse',{answerStrategicOffer}).ok);assert.equal(s.factions.caesar.treasury,before);
});
test('an undiscovered AI aid request and sealed answer do not appear in the player network',()=>{
 const s=setup(123),other=structuredClone(s);assert.ok(sendStrategicOffer(s,'egypt','parthia','senate',{kind:'request_aid'}).ok);advance(s,2);advance(other,2);assert.deepEqual(buildChessboard(s,'caesar'),buildChessboard(other,'caesar'));
});
test('accepted aid consumes real donor resources and arrives only with the return courier',()=>{
 const results=new Set();let success=false;
 for(let seed=1;seed<=60;seed++){
  let s=setup(seed*100000+17),beforeDonor=s.factions.parthia.treasury,beforeFood=s.factions.parthia.food;
  assert.ok(sendStrategicOffer(s,'egypt','parthia','senate',{kind:'request_aid'}).ok);const beforeSender=s.factions.egypt.treasury,food=s.factions.egypt.food;
  advance(s,2);if(s.world.strategicOffers[0].sealed?.decision==='accepted'){assert.equal(s.factions.parthia.treasury,beforeDonor-12);assert.equal(s.factions.parthia.food,beforeFood-8);assert.equal(s.factions.egypt.treasury,beforeSender)}
  s=upgradeSave(structuredClone(s));advance(s,2);const offer=s.world.strategicOffers[0];results.add(offer.status);
  if(offer.status==='accepted'){success=true;assert.equal(s.factions.egypt.treasury,beforeSender+12);assert.equal(s.factions.egypt.food,food+8);assert.deepEqual(offer.deliveredAid,{treasury:12,food:8})}
 }
 assert.ok(success);assert.ok(results.has('refused'));assert.ok(results.has('no_reply'));
});
test('a Roman-Egyptian war prompts some autonomous Egyptian aid requests without forcing a response',()=>{
 for(const autoplayPlayer of [true,false]){const statuses=new Set();for(let seed=1;seed<=10;seed++){const s=newGame('caesar');s.difficulty='expert';s.seed=seed;s.wars.push(['caesar','egypt']);for(let month=0;month<24;month++)tick(s,{autoplayPlayer});for(const offer of s.world.strategicOffers||[])if(offer.actor==='egypt'&&offer.kind==='request_aid'){statuses.add(offer.status);if(!autoplayPlayer)assert.notEqual(offer.recipient,s.player)}}
  // A donor may now decline a direct request under a separate neutrality pledge.
  // Successful paid transfers are covered by the dedicated aid-delivery test.
  assert.ok(statuses.has('refused'));assert.ok(statuses.size>1);
 }
});
