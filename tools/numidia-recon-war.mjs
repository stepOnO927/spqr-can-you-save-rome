// Controlled comparison: only the reconnaissance random stream is held at a
// roll between the two exposure thresholds. No free technology or soldiers.
import assert from 'node:assert/strict';
import {newGrandGame,tick,army,region,diplomacy,holdPosition,moveArmy,adoptIdea,researchInnovation,upgradeSave} from '../engine.js';
import {probePositions} from '../reconnaissance.js';

const owner='numidia',target='mauretania';
const natural=process.argv.includes('--natural');
const hold=process.argv.includes('--hold');
for(const seed of [14,2027]){
 for(const idea of [null,'field-reconnaissance','numidian-mounted-scouts']){
  let s=newGrandGame(owner);
  s.seed=seed;
  if(idea)assert.ok(researchInnovation(s,owner,'idea',idea).ok);
  for(let month=0;month<6;month++){
   if(idea&&month===4)assert.ok(adoptIdea(s,owner,idea,0).ok);
   tick(s);
  }
  if(idea)assert.equal(s.development[owner].slots.military[0],idea);
  assert.ok(diplomacy(s,owner,target,'war'));
  if(!natural)s.reconSeed=2;
  const contact=probePositions(s,'numidiaarmy',target);
  assert.ok(contact.ok);
  if(!natural)assert.equal(contact.enemyDetected,idea!=='numidian-mounted-scouts');
  s=upgradeSave(JSON.parse(JSON.stringify(s)));
  tick(s);
  const defender=army(s,'mauretaniaarmy');
  const response=defender.move?.to||defender.reconPending?.kind||'held';
  const order=hold?holdPosition(s,'numidiaarmy'):moveArmy(s,'numidiaarmy',target);
  assert.ok(order.ok);
  let deficit=0;
  for(let i=7;i<36&&!s.achievementState?.finalized;i++){
   tick(s);
   if(s.factions[owner].treasury<0)deficit++;
   if(i===17)s=upgradeSave(JSON.parse(JSON.stringify(s)));
  }
  const battles=(s.battles||[]).filter(b=>[b.attacker.owner,b.defender.owner].includes(owner));
  console.log(JSON.stringify({natural,hold,seed,idea,alert:contact.enemyDetected,response,date:[s.year,s.month],deficit,
   battles:battles.length,territories:s.regions.filter(r=>r.owner===owner).length,
   home:region(s,owner).owner,objective:region(s,target).owner,treasury:s.factions[owner].treasury}));
 }
}
