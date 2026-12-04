import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,tick,upgradeSave} from '../engine.js';
import {borderCrisisAssessment,recordUnauthorizedCrossing} from '../border-access.js';

const hasWar=s=>s.wars.some(pair=>pair.includes('numidia')&&pair.includes('mauretania'));
const target=s=>s.regions.find(region=>region.id==='mauretania');

test('a repeat incursion within a year becomes a diplomatic crisis without automatic war',()=>{
 const s=newGame('numidia'),army=s.armies.find(unit=>unit.owner==='numidia');
 s.armies=s.armies.filter(unit=>unit.owner!=='mauretania');
 const first=recordUnauthorizedCrossing(s,army,target(s));
 assert.equal(first.escalation,'protest');
 const relation=s.relations['mauretania:numidia'],credibility=s.diplomaticCredibility.numidia;
 army.region='numidia';
 const second=recordUnauthorizedCrossing(s,army,target(s));
 assert.equal(second.escalation,'crisis');assert.equal(second.crisisReason,'repeated_incursion');
 assert.equal(borderCrisisAssessment(s,second).recent,1);
 assert.equal(s.relations['mauretania:numidia'],relation-18,'repeat entry has an added diplomatic cost');
 assert.equal(s.diplomaticCredibility.numidia,credibility-5,'the intruder loses added credibility');
 assert.equal(hasWar(s),false);
 assert.equal(upgradeSave(structuredClone(s)).borderIncidents.at(-1).crisisReason,'repeated_incursion');
});

test('a first skirmish with heavy actual defending losses can be a crisis',()=>{
 const s=newGame('numidia'),army=s.armies.find(unit=>unit.owner==='numidia'),guard=s.armies.find(unit=>unit.owner==='mauretania');
 guard.region='mauretania';guard.move=null;guard.men=20000;
 const incident=recordUnauthorizedCrossing(s,army,target(s));
 assert.ok(incident.defenderLoss>=600);assert.equal(incident.escalation,'crisis');
 assert.equal(incident.crisisReason,'serious_skirmish');assert.equal(hasWar(s),false);
});

test('a capable hard AI defender may declare war after repeated opposed entries',()=>{
 const s=newGame('numidia');s.difficulty='hard';s.relations['mauretania:numidia']=-40;
 const army=s.armies.find(unit=>unit.owner==='numidia'),guard=s.armies.find(unit=>unit.owner==='mauretania');
 guard.region='mauretania';guard.move=null;guard.men=12000;army.men=3000;
 const first=recordUnauthorizedCrossing(s,army,target(s));assert.equal(first.escalation,'skirmish');
 const second=recordUnauthorizedCrossing(s,army,target(s));assert.equal(second.escalation,'crisis');
 assert.equal(hasWar(s),false);tick(s);
 assert.equal(second.resolution,'war');assert.equal(first.resolution,'war','the wider war supersedes the earlier local case');assert.equal(hasWar(s),true);
});

test('standard AI still protests a repeated incursion instead of automatically declaring war',()=>{
 const s=newGame('numidia');s.difficulty='standard';s.relations['mauretania:numidia']=-40;
 const army=s.armies.find(unit=>unit.owner==='numidia'),guard=s.armies.find(unit=>unit.owner==='mauretania');
 guard.region='mauretania';guard.move=null;guard.men=12000;army.men=3000;
 recordUnauthorizedCrossing(s,army,target(s));
 const second=recordUnauthorizedCrossing(s,army,target(s));tick(s);
 assert.equal(second.status,'protested');assert.equal(hasWar(s),false);
});

test('a hard AI without nearby defensive strength protests rather than starting a losing war',()=>{
 const s=newGame('numidia');s.difficulty='hard';s.relations['mauretania:numidia']=-40;
 const army=s.armies.find(unit=>unit.owner==='numidia'),guard=s.armies.find(unit=>unit.owner==='mauretania');
 for(const unit of s.armies.filter(unit=>unit.owner==='mauretania')){unit.region='mauretania';unit.move=null;unit.men=500}
 army.men=3000;
 recordUnauthorizedCrossing(s,army,target(s));army.region='numidia';
 const second=recordUnauthorizedCrossing(s,army,target(s));assert.equal(second.escalation,'crisis');
 tick(s);assert.equal(second.status,'protested');assert.equal(hasWar(s),false);
});

test('an old incursion no longer counts toward a new crisis',()=>{
 const s=newGame('numidia'),army=s.armies.find(unit=>unit.owner==='numidia');
 s.armies=s.armies.filter(unit=>unit.owner!=='mauretania');
 const first=recordUnauthorizedCrossing(s,army,target(s));
 army.region='numidia';s.year=first.start.year+2;
 const second=recordUnauthorizedCrossing(s,army,target(s));
 assert.equal(second.escalation,'protest');assert.equal(borderCrisisAssessment(s,second).recent,0);
});
