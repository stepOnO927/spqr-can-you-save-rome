import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,tick,upgradeSave} from '../engine.js';
import {initializeCursus} from '../cursus-honorum.js';
import {advancePersonalDiplomacy,previewPersonTravel} from '../personal-diplomacy.js';
import {advanceAiSocialGatherings} from '../ai-social-gatherings.js';
import {personalMemoryAdjustment} from '../political-memory.js';
import {visibleSocialLinks} from '../map-lab/social-network.js';

const date=s=>s.year*12+s.month;
const next=s=>{if(++s.month>12){s.month=1;s.year++}advancePersonalDiplomacy(s);advanceAiSocialGatherings(s)};
function fixture(){
 const s=newGame('caesar'),c=initializeCursus(s),hostId=c.foreignPosts.parthia.administration;
 s.wars=[];s.year=-48;s.month=8;s.factions.egypt.treasury=100;
 c.contacts.push({actor:'egypt',target:'parthia',id:hostId,status:'open',trust:35,relationship:{trust:35,respect:40},nameSnapshot:[...s.world.dynasties.catalog[hostId].name]});
 return {s,hostId};
}

test('two AI courts plan a paid lawful journey, hold a dated gathering and remember it without informing the player',()=>{
 let {s,hostId}=fixture();
 const route=previewPersonTravel(s,'cleopatra','parthia',{actor:'egypt',purpose:'diplomatic'});
 assert.equal(route.ok,true);
 const treasury=s.factions.egypt.treasury,playerTreasury=s.factions.caesar.treasury,hostTreasury=s.factions.parthia.treasury,hostFood=s.factions.parthia.food;
 advanceAiSocialGatherings(s);
 const event=s.world.aiSocialGatherings.find(e=>e.actor==='egypt'&&e.target==='parthia');
 assert.ok(event);assert.equal(event.hostId,hostId);assert.equal(event.guestId,'cleopatra');
 assert.deepEqual(event.hostName,s.world.dynasties.catalog[hostId].name);
 assert.match(event.guestName[0],/Cleopatra/);assert.match(event.guestName[1],/克娄巴特拉/);
 assert.equal(event.venue,'parthia');assert.equal(event.date,date(s)+route.months+2);
 assert.equal(s.factions.egypt.treasury,treasury-route.cost);assert.equal(s.factions.caesar.treasury,playerTreasury);
 assert.ok(s.world.characters.cleopatra.travel);
 s=upgradeSave(structuredClone(s));
 while(date(s)<event.date)next(s);
 const resolved=s.world.aiSocialGatherings.find(e=>e.id===event.id),bond=s.world.personalRelations[[hostId,'cleopatra'].sort().join(':')];
 assert.equal(resolved.status,'held');assert.equal(bond.meetings,1);assert.equal(bond.trust,2);
 assert.equal(s.factions.parthia.treasury,hostTreasury-2);assert.equal(s.factions.parthia.food,hostFood-1);
 assert.equal(s.relations['egypt:parthia'],1);
 assert.ok(personalMemoryAdjustment(s,hostId,'egypt')>0);
 assert.equal(s.world.cursus.contacts.find(c=>c.actor==='egypt'&&c.id===hostId).relationship.diplomaticSympathy,4);
 assert.ok(!visibleSocialLinks(s).some(link=>link.from===hostId||link.to===hostId),'the player has no report of this private AI meeting');
 assert.equal(upgradeSave(structuredClone(s)).world.aiSocialGatherings.find(e=>e.id===event.id).status,'held');
});

test('a moved host or revoked access makes an AI gathering miss without a free relation gain',()=>{
 for(const cause of ['host_moved','war']){
  const {s,hostId}=fixture();advanceAiSocialGatherings(s);
  const event=s.world.aiSocialGatherings.find(e=>e.actor==='egypt'&&e.target==='parthia');assert.ok(event);
  if(cause==='host_moved')s.world.characters[hostId].location='syria';
  else s.wars.push(['egypt','parthia']);
  while(date(s)<event.date)next(s);
  assert.equal(event.status,'missed',cause);
  assert.equal(s.world.personalRelations[[hostId,event.guestId].sort().join(':')]?.meetings,undefined,cause);
  assert.equal(s.relations['egypt:parthia']||0,0,cause);
 }
});

test('AI cannot fund a foreign gathering from the player treasury',()=>{
 const {s}=fixture();s.factions.egypt.treasury=2;
 advanceAiSocialGatherings(s);
 assert.equal(s.world.aiSocialGatherings.length,0);
 assert.equal(s.factions.caesar.treasury,90);
});

test('the ordinary campaign month schedules AI social diplomacy',()=>{
 const {s}=fixture();s.month=7;
 tick(s);
 assert.equal(s.month,8);
 const event=s.world.aiSocialGatherings.find(event=>event.actor==='egypt'&&event.target==='parthia');
 assert.equal(event?.status,'scheduled');
 while(date(s)<event.date)tick(s);
 assert.equal(event.status,'held');
 assert.equal(s.world.characters.cleopatra.location,'parthia');
});

test('120 autonomous campaign months create contacts and held AI visits without opening a political panel',()=>{
 const s=newGame('caesar');
 assert.equal(s.world.cursus,undefined);
 for(let month=0;month<120;month++)tick(s,{autoplayPlayer:true});
 assert.ok(s.world.cursus.contacts.some(contact=>contact.actor==='senate'&&contact.target==='numidia'&&contact.status==='open'));
 const visits=s.world.aiSocialGatherings.filter(event=>event.actor==='senate'&&event.target==='numidia'&&event.status==='held');
 assert.ok(visits.length>=1,'foreign contacts should lead to at least one paid and attended AI visit');
 assert.ok(visits.every(event=>event.travelCost>0&&event.resolved&&event.hostId&&event.guestId));
 assert.equal(upgradeSave(structuredClone(s)).world.aiSocialGatherings.filter(event=>event.status==='held').length,visits.length);
});

test('older saves acquire an empty AI gathering ledger and malformed imported events are rejected',()=>{
 const {s}=fixture();delete s.world.aiSocialGatherings;
 assert.deepEqual(upgradeSave(structuredClone(s)).world.aiSocialGatherings,[]);
 s.world.aiSocialGatherings=[{id:'forged',actor:'egypt',target:'parthia',hostId:'missing',guestId:'cleopatra',venue:'parthia',date:0,sentYear:-48,sentMonth:8,status:'held',travelCost:0}];
 assert.throws(()=>upgradeSave(structuredClone(s)),/Invalid AI gathering ledger/);
});
