import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {contestLeadership} from '../character-system.js?v=world-main-merge-1';
import {startDynasticWar,settleDynasticWar,resolveDynasticWars} from '../civil-war.js?v=world-main-merge-1';
import {initializeCursus} from '../cursus-honorum.js';
import {advanceAiSocialGatherings,initializeAiSocialGatherings} from '../ai-social-gatherings.js';
import {advancePersonalDiplomacy} from '../personal-diplomacy.js?v=world-main-merge-1';

function visit(){
 const s=newGame('caesar'),c=initializeCursus(s);
 assert.ok(contestLeadership(s,'egypt','cleopatra'));
 assert.ok(startDynasticWar(s,'egypt','cleopatra'));
 s.year=-48;s.month=8;
 s.knowledge=Object.fromEntries(Object.keys(s.knowledge).map(actor=>[actor,{}]));
 const actor='parthia',target='egypt_claimant',id='cleopatra';
 s.controlKnowledge[actor].egyptUpper={owner:target,year:s.year,month:s.month,source:'army'};
 s.factions[actor].treasury=100;
 c.contacts.push({actor,target,id,status:'open',trust:35,relationship:{trust:35,respect:40},nameSnapshot:['Cleopatra','克娄巴特拉']});
 advanceAiSocialGatherings(s);
 const event=s.world.aiSocialGatherings[0];
 assert.equal(event.target,target);
 assert.equal(event.status,'scheduled');
 assert.ok(event.travelCost>0);
 return s;
}

function month(s){
 if(++s.month>12){s.month=1;s.year++}
 advancePersonalDiplomacy(s);
 advanceAiSocialGatherings(s);
}

test('a claimant peace lapses a paid invitation and brings the guest home on a funded return',()=>{
 let s=visit();
 assert.ok(settleDynasticWar(s,'egypt'));
 const balance=s.factions.parthia.treasury;
 s=upgradeSave(JSON.parse(JSON.stringify(s)));
 const event=s.world.aiSocialGatherings[0];
 assert.deepEqual(event.retiredCourts,['egypt_claimant']);
 assert.equal(event.target,'egypt_claimant');
 assert.equal(event.status,'lapsed');
 assert.equal(s.factions.parthia.treasury,balance);
 assert.equal(event.returnTrip.status,'waiting');
 for(let i=0;i<15;i++)month(s);
 assert.equal(event.returnTrip.status,'home');
 assert.ok(event.returnTrip.cost>0);
 assert.equal(s.factions.parthia.treasury,balance-event.returnTrip.cost);
 assert.equal(s.world.characters[event.guestId].location,'parthia');
 assert.equal(event.noShow,undefined);
 assert.equal(event.outcome,undefined);
 assert.deepEqual(upgradeSave(JSON.parse(JSON.stringify(s))).world.aiSocialGatherings[0],event);
});

test('retiring a court preserves a held reception and does not transfer the guest to the winner',()=>{
 const s=visit(),event=s.world.aiSocialGatherings[0];
 for(let i=0;i<12&&event.status==='scheduled';i++)month(s);
 assert.equal(event.status,'held');
 const past=structuredClone(event.outcome);
 s.regions.find(r=>r.id==='egyptUpper').owner='egypt';
 s.armies=s.armies.filter(a=>a.owner!=='egypt_claimant');
 resolveDynasticWars(s);
 assert.ok(!s.factions.egypt_claimant);
 advanceAiSocialGatherings(s);
 assert.equal(event.status,'held');
 assert.deepEqual(event.outcome,past);
 assert.equal(event.target,'egypt_claimant');
 assert.deepEqual(event.retiredCourts,['egypt_claimant']);
});

test('a vanished court still requires a recorded resolution and valid gathering details',()=>{
 const s=visit();
 delete s.factions.egypt_claimant;
 assert.throws(()=>initializeAiSocialGatherings(s),/Invalid AI gathering ledger/);
 s.world.aiSocialGatherings[0].retiredCourts=['egypt_claimant'];
 assert.throws(()=>initializeAiSocialGatherings(s),/Invalid AI gathering ledger/);
 const peace=visit();
 assert.ok(settleDynasticWar(peace,'egypt'));
 peace.world.aiSocialGatherings[0].travelCost=-1;
 assert.throws(()=>initializeAiSocialGatherings(peace),/Invalid AI gathering ledger/);
});
