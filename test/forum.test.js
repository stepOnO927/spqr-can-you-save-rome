import test from 'node:test';
import assert from 'node:assert/strict';
import {courtList,serviceRecord} from '../forum.js';
import {newGame,readFormation,army,region,resolveBattle} from '../engine.js?v=world-main-merge-1';

test('foreign seals show both reported sovereigns without exposing a secret succession',()=>{
 const s=newGame('caesar');
 s.world.leadership.egypt=['arsinoe'];
 assert.deepEqual(courtList(s,['caesar','egypt','rebels']),[{id:'egypt',people:['cleopatra','ptolemy']}]);
 s.knowledge.caesar.egypt.reportedLeaders=['arsinoe'];
 assert.deepEqual(courtList(s,['egypt'])[0].people,['arsinoe']);
});
test('a legion counts its own share of losses, including supporting detachments',()=>{
 const s={player:'senate',battles:[{attacker:{owner:'caesar'},defender:{owner:'senate',id:'a',units:[{id:'a',loss:70},{id:'b',loss:20}]},lossD:90,attackerWins:false}]};
 assert.equal(serviceRecord(s,'b')[0].loss,20);
 assert.equal(serviceRecord(s,'a')[0].win,true);
 assert.deepEqual(serviceRecord(s,'other'),[]);
});
test('hard defenders adapt to recent repeated charges but forget old tactics',()=>{
 const s=newGame('caesar'),a=army(s,'xiii'),d=army(s,'italy');
 const prior={year:s.year,month:s.month,attacker:{owner:a.owner},defender:{owner:d.owner},tactic:'charge'};
 s.battles=[prior,prior];
 assert.equal(readFormation(s,a.owner,d.owner),null);
 s.difficulty='hard';
 assert.equal(readFormation(s,a.owner,d.owner),'charge');
 assert.equal(readFormation(s,a.owner,'egypt'),null);
 a.move={to:'italiaN',tactic:'charge'};
 resolveBattle(s,a,d,region(s,'italiaN'));
 assert.ok(s.battles[0].countered);
 s.year+=2;
 assert.equal(readFormation(s,a.owner,d.owner),null);
});

import {publicPathname} from '../server.mjs';

test('serve the campaign key art but keep developer screenshots private',()=>{
 assert.equal(publicPathname('/roma-ranks.jpg'),'/roma-ranks.jpg');
 assert.equal(publicPathname('/roma-dusk.jpg'),'/roma-dusk.jpg');
 assert.equal(publicPathname('/docs/screens/home.jpg'),null);
 assert.equal(publicPathname('/another-image.jpg'),null);
});

import {hemJoint} from '../dusk.js';

test('cape joints rotate with a delayed gust without stretching the fabric',()=>{
 for(const side of [-1,1]){
  const length=(side<0?590:494)/8;
  for(let time=0;time<20;time+=.125){
   let lift=0;
   for(let i=0;i<8;i++){
    const segment=hemJoint(side,i,time);
    assert.ok(Math.abs(Math.hypot(...segment)-length)<1e-8);
    lift+=segment[1];
   }
   assert.ok(Math.abs(lift)<55);
  }
  assert.notDeepEqual(hemJoint(side,0,1),hemJoint(side,6,1));
  assert.notDeepEqual(hemJoint(side,0,1),hemJoint(side,0,2));
 }
});
