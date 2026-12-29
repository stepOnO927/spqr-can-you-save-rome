import assert from 'node:assert/strict';
import {newGame,tick,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {offerLocalContact} from '../local-polities.js';
import {replyToLetter} from '../epistulae.js?v=world-main-merge-1';
import {requestNeighborIntroduction} from '../neighbor-introductions.js';
import {localDiscoveryLevel} from '../local-discovery.js?v=world-main-merge-1';

const now=s=>s.year*12+s.month;
const reload=s=>upgradeSave(JSON.parse(JSON.stringify(s)));

// No adjustment to armies, cash, rights, wars, votes or diplomatic rolls.
export function chalcisIntroduction(seed=29){
 const actor='galatia',source='generated:anatolia';
 let s=configureStartingDifficulty(newGame(actor,{eurasia:true,seed}),'expert',false,{localSeed:seed});
 assert.ok(offerLocalContact(s,source,actor,'access').ok);
 for(let i=0;i<9;i++)tick(s);
 const invite=s.mail.messages.find(m=>m.context?.gatheringKind==='council_visit'&&m.senderFaction===source);
 while(now(s)<invite.arrival)tick(s);
 assert.ok(replyToLetter(s,invite.id,'accept',{}).ok);
 const event=s.mail.events.find(e=>e.letterId===invite.id);
 while(now(s)<event.date)tick(s);
 assert.equal(event.status,'held');
 s=reload(s);
 assert.ok(replyToLetter(s,event.sceneId,'market_talk',{}).ok);
 const letter=s.mail.messages.find(m=>m.context?.kind==='council_visit_result'&&m.context.eventId===event.id);
 while(now(s)<letter.arrival)tick(s);
 assert.equal(localDiscoveryLevel(s,actor,'chalcis'),0);
 assert.ok(requestNeighborIntroduction(s,source,'syria',actor,event.id).ok);
 tick(s);s=reload(s);tick(s);s=reload(s);
 assert.equal(s.world.neighborIntroductions.find(t=>t.councilEvent===event.id).found,'chalcis');
 assert.equal(localDiscoveryLevel(s,actor,'chalcis'),3);
 return s;
}
