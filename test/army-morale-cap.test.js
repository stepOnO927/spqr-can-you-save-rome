import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,army,region,resolveBattle,upgradeSave} from '../engine.js';

test('a victorious attack or defense cannot lift an army above 100 morale',()=>{
 const attacking=newGrandGame('caesar'),assault=army(attacking,'xiii'),guard=army(attacking,'italy');
 assault.morale=98;guard.men=100;guard.morale=20;assault.move={to:'italiaN',remaining:1};
 resolveBattle(attacking,assault,guard,region(attacking,'italiaN'));
 assert.equal(attacking.battles[0].attackerWins,true);
 assert.equal(assault.morale,100);

 const defending=newGrandGame('caesar'),border=army(defending,'xiii'),raider=army(defending,'italy');
 border.morale=98;raider.men=100;raider.morale=20;raider.move={to:'cisalpine',remaining:1};
 resolveBattle(defending,raider,border,region(defending,'cisalpine'));
 assert.equal(defending.battles[0].attackerWins,false);
 assert.equal(border.morale,100);
});

test('loading an old over-cap army normalizes live morale without erasing its battle record',()=>{
 const s=newGrandGame('caesar'),assault=army(s,'xiii'),guard=army(s,'italy');
 assault.morale=98;guard.men=100;guard.morale=20;assault.move={to:'italiaN',remaining:1};
 resolveBattle(s,assault,guard,region(s,'italiaN'));
 assault.morale=103;s.battles[0].attacker.morale=103;
 const loaded=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.equal(army(loaded,'xiii').morale,100);
 assert.equal(loaded.battles[0].attacker.morale,103);
 assert.equal(army(upgradeSave(loaded),'xiii').morale,100);
});
