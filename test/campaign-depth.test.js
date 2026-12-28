import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,upgradeSave} from '../engine.js';
import {advanceClock,startClock} from '../campaign-clock.js';
import {challenge,sponsor,contest} from '../campaign-rivals.js';
const fresh=key=>{const s=newGame();startClock(s,key);return s};
const step=(s,n)=>{const when=s.race.start+n;s.year=Math.floor((when-1)/12);s.month=when-s.year*12;advanceClock(s,false)};
test('epic: symmetric scoring, restricted funding window and paid comeback after reload',()=>{
 let s=fresh('epic');
 assert.equal(contest(s,'caesar'),0);
 assert.ok(!challenge(s,'caesar','caesar'));
 assert.ok(challenge(s,'caesar','senate'));
 assert.ok(!challenge(s,'caesar','egypt'));
 assert.ok(!sponsor(s,'caesar','gold'));
 step(s,12);
 assert.ok(!challenge(s,'egypt','senate'));
 s=upgradeSave(JSON.parse(JSON.stringify(s)));
 const f=s.factions.caesar,before=f.treasury;
 assert.ok(sponsor(s,'caesar','gold'));
 assert.ok(!sponsor(s,'caesar','grain'));
 assert.equal(f.treasury,before-12);
 for(const [id,k] of [['caesar',2],['senate',3]]){
  s.paths.nations[id].progress=[...s.race.games.start[id]];
  s.paths.nations[id].progress[2]+=k;
 }
 step(s,24);
 assert.equal(s.race.players.caesar.duel.points,6);
 assert.equal(s.race.games.path,3);
 assert.ok(!s.race.games.entries.caesar);
});
test('epic: no points without real gains even with paid backing',()=>{
 const s=fresh('epic');challenge(s,'caesar','senate');step(s,12);
 assert.ok(sponsor(s,'caesar','grain'));
 step(s,24);assert.equal(s.race.players.caesar.duel.points,0);
});
import {charter,networkScore} from '../campaign-network.js';
test('marathon: a siege pauses a job, relocation costs supplies, occupation cuts yields and score',()=>{
 let s=fresh('marathon');
 assert.ok(!charter(s,'caesar','begin','roma'));
 assert.ok(charter(s,'caesar','begin','gaul'));
 assert.ok(!charter(s,'caesar','begin','narbo'));
 for(let i=1;i<=5;i++)step(s,i);
 s.armies.push({siege:{region:'gaul'}});step(s,6);
 assert.equal(s.race.players.caesar.job.left,7);s.armies.pop();
 const food=s.factions.caesar.food;
 assert.ok(charter(s,'caesar','move','narbo'));assert.equal(s.factions.caesar.food,food-6);
 s=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.ok(!charter(s,'caesar','market','narbo'));
 for(let i=7;i<=16;i++)step(s,i);
 assert.ok(charter(s,'caesar','market','narbo'));
 assert.ok(!charter(s,'caesar','granary','narbo'));
 const f=s.factions.caesar,gold=f.treasury;
 step(s,18);step(s,18);assert.equal(f.treasury,gold+3);
 assert.equal(networkScore(s,'caesar'),3);
 s.regions.find(r=>r.id==='narbo').owner='senate';
 step(s,24);assert.equal(f.treasury,gold+3);assert.equal(networkScore(s,'caesar'),0);
});
test('marathon: diversity bonus only for active sites, repeated conversion cannot farm points',()=>{
 const s=fresh('marathon'),id='caesar';
 let n=0;
 for(const [place,kind] of [['narbo','forum'],['gaul','market'],['cisalpine','granary']]){
  assert.ok(charter(s,id,'begin',place));
  for(let i=0;i<12;i++)step(s,++n);
  assert.ok(charter(s,id,kind,place));
 }
 assert.equal(networkScore(s,id),15);
 assert.ok(charter(s,id,'market','narbo'));assert.equal(networkScore(s,id),9);
 assert.ok(!charter(s,id,'forum','narbo'));
});
import {fair} from '../campaign-network.js';
test('marathon: two harvests forgone, no double dipping, actual control required every month',()=>{
 const s=fresh('marathon'),id='caesar',p=s.race.players[id],f=s.factions[id];
 p.sites=['gaul','narbo','cisalpine'].map((place,i)=>({place,kind:['forum','market','granary'][i],since:0}));
 assert.ok(!fair(s,id,3));
 step(s,24);step(s,48);
 const before=[f.food,f.treasury];
 assert.ok(fair(s,id,3));assert.ok(!fair(s,id,2));
 assert.ok(!charter(s,id,'market','gaul'));
 for(let i=49;i<=60;i++)step(s,i);
 assert.equal(p.points,6);assert.deepEqual([f.food,f.treasury],before);
 assert.ok(!fair(s,id,2));step(s,66);assert.equal(f.treasury,before[1]+3);
 step(s,72);assert.ok(fair(s,id,2));
 s.armies.push({siege:{region:p.fair.members[0].place}});step(s,73);
 assert.equal(p.lastFair.award,0);assert.equal(p.points,6);assert.ok(!p.fair);
});
import {spectatorBoard} from '../campaign-race-ui.js';
import {pledge,standings} from '../campaign-clock.js';
test('loss of the last province preserves a readable table and allows reconquest without carrying expired pledges',()=>{
 const s=newGame('han');startClock(s,'epic');
 const home=s.regions.filter(r=>r.owner==='han');
 assert.ok(pledge(s,'han','march'));
 for(const r of home)r.owner='senate';
 step(s,24);
 assert.equal(s.race.players.han.target,null);
 assert.match(spectatorBoard(s,true,k=>k),/收复领土/);
 assert.ok(!standings(s).some(r=>r.id==='han'));
 home[0].owner='han';step(s,25);
 assert.ok(standings(s).some(r=>r.id==='han'));
 assert.equal(s.race.players.han.size,1);
 home[0].owner='senate';step(s,240);
 assert.match(spectatorBoard(s,false,k=>k),/Final · /);
});
