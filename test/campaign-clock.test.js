import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newGame,tick,upgradeSave} from '../engine.js';
import {clocks,startClock,pledge,advanceClock,standings} from '../campaign-clock.js';
const fresh=()=>{const s=newGame();startClock(s,'blitz');return s};
test('old games stay open and pledges survive a real engine tick and reload',()=>{
 const old=newGame();startClock(old,'open');assert.equal(old.race,undefined);
 const s=fresh();
 assert.ok(pledge(s,'caesar','study'));
 assert.ok(!pledge(s,'caesar','march'));
 tick(s);
 assert.ok(s.race.players.senate.target);
 assert.deepEqual(upgradeSave(JSON.parse(JSON.stringify(s))).race,s.race);
});
test('all five deadlines award ties, freeze scores and leave path victories untouched',()=>{
 for(const [key,[,,months,span]] of Object.entries(clocks)){
  const s=newGame();startClock(s,key);
  // No food for relief or cash for provincial investment. Isolate the tie rule.
  for(const f of Object.values(s.factions)){f.food=0;f.treasury=0}
  for(let i=1;i<=months;i++){
   if(++s.month===13){s.year++;s.month=1}
   advanceClock(s,false);
   assert.equal(s.race.round,Math.floor(i/span));
   assert.equal(!!s.race.result,i===months);
  }
  const snapshot=structuredClone(s.race);
  assert.ok(snapshot.result.filter(r=>r.score===snapshot.result[0].score).length>1);
  s.paths.nations.caesar.progress[0]=70;
  s.year++;advanceClock(s,true);
  assert.deepEqual(s.race,snapshot);assert.deepEqual(s.paths.wins,[]);
 }
});
test('no late bets, no repeat rewards, no repeat successful pledge',()=>{
 const s=fresh(),f=s.factions.caesar;
 assert.ok(pledge(s,'caesar','march'));
 s.month=5;assert.ok(!pledge(s,'senate','relief'));
 s.regions.find(r=>r.owner==='senate').owner='caesar';
 const before=f.food;
 s.year++;s.month=1;advanceClock(s,false);advanceClock(s,false);
 assert.equal(f.food,before+24);assert.equal(s.race.players.caesar.points,4);
 assert.ok(!pledge(s,'caesar','march'));assert.ok(pledge(s,'caesar','study'));
 s.year++;advanceClock(s,false);assert.equal(s.race.players.caesar.points,4);
});
test('loss of a pledged city fails relief and the last country ends the race early',()=>{
 const s=fresh();pledge(s,'caesar','relief');
 s.regions.find(r=>r.id===s.race.players.caesar.town).owner='senate';
 s.year++;advanceClock(s,false);
 assert.equal(s.race.players.caesar.last.ok,false);
 s.paths.nations.caesar.progress=[31,2,19,1];
 assert.equal(standings(s).find(r=>r.id==='caesar').score,40);
 for(const r of s.regions)r.owner='caesar';
 s.month++;advanceClock(s,false);
 assert.deepEqual(s.race.result,[{id:'caesar',score:40}]);assert.equal(s.race.finished,13);
});
