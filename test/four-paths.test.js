import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,upgradeSave,diplomacy} from '../engine.js?v=world-main-merge-1';
import {action,advancePaths,metrics,judge,census,journey,milestones,share} from '../paths.js';

const region=(s,id)=>s.regions.find(r=>r.id===id);
const take=(s,o,k,key,r='roma',to)=>action(s,o,k,key,r,to);
const play=(s,k,key,r,to)=>take(s,'senate',k,key,r,to);
function months(s,m){for(let i=0;i<m;i++){if(++s.month===13){s.year++;s.month=1}advancePaths(s,false)}}
function seat(){
 const s=newGame('senate');
 region(s,'roma').buildings.push('ritual_precinct');
 s.inventions.senate.knownMaterial.push('ritual_precinct');
 s.inventions.senate.faith=120;
 return s;
}
function found(s){
 assert.equal(play(s,'recruit','prophet'),'ok');
 assert.equal(play(s,'found','mission'),'ok');
 return s.paths.nations.senate.faith;
}
test('legacy saves reconstruct original seats from scenario data, never current control',()=>{
 const s=newGame('han');delete s.paths;
 region(s,'roma').owner='egypt';
 const r=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.equal(r.paths.seats.senate,'roma');assert.equal(r.paths.seats.han,'hanGuanzhong');
 assert.ok(journey(r,'roma','hanGuanzhong','senate').includes('shanshanOasis'));
});
test('no purchase credit, one work per paid commission, copies and originals split',()=>{
 const s=seat();
 assert.equal(play(s,'train','author'),'ok');
 assert.equal(play(s,'train','historian'),'busy');
 months(s,4);
 const n=s.paths.nations.senate;
 const p=n.people[0],stock=s.markets.regions.roma.goods;stock.papyrus.stock=3;
 assert.equal(play(s,'commission',p.id),'ok');months(s,3);
 const a=s.paths.works.find(a=>a.origin==='senate');
 assert.equal(a.author,p.id);assert.equal(stock.papyrus.stock,2);
 assert.equal(play(s,'copy',a.id),'ok');assert.equal(a.copies,3);
 assert.equal(play(s,'gift',a.id,'roma','egypt'),'ok');assert.equal(a.origin,'senate');assert.equal(a.holder,'egypt');
 assert.equal(play(s,'copy',a.id),'owner');
 assert.equal(play(s,'buy',a.id),'ok');assert.equal(a.holder,'senate');
 a.condition=0;months(s,1);assert.equal(a.destroyed,true);assert.equal(a.lost,false);
});
test('faith action prerequisites, real travel, population conservation and breach',()=>{
 const s=seat();assert.equal(play(s,'found','mission'),'followers');
 const rite=found(s),u=s.paths.units[0];
 assert.equal(play(s,'travel',u.id,'egypt'),'ok');
 assert.equal(play(s,'spread',u.id),'unit');
 months(s,u.route.length);
 assert.equal(u.place,'egypt');
 const r=region(s,'egypt'),before=share(r,rite);
 assert.equal(take(s,'egypt','treaty','stop','egypt','senate'),'ok');
 const treaty=s.paths.treaties.at(-1);
 months(s,1);assert.ok(!treaty.broken);
 assert.equal(play(s,'spread',u.id),'ok');assert.ok(share(r,rite)>before);assert.ok(treaty.broken);
 assert.equal(Object.values(census(r)).reduce((a,b)=>a+b),r.population.total);
 const legitimacy=s.factions.egypt.legitimacy;
 assert.ok(diplomacy(s,'egypt','senate','war'));assert.equal(s.factions.egypt.legitimacy,legitimacy);
});
test('passive conversion respects promises and they expire',()=>{
 const s=seat();found(s);
 assert.equal(play(s,'treaty','mutual','roma','egypt'),'ok');
 const agreements=s.paths.treaties.slice();months(s,24);
 assert.ok(agreements.every(t=>!t.broken&&!s.paths.treaties.includes(t)));
});
test('debaters need local opponents, a peaceful execution needs arrest, a martyr can gain followers',()=>{
 const s=seat();const rite=found(s);
 const u=s.paths.units[0];u.place='egypt';
 region(s,'egypt').buildings.push('ritual_precinct');s.inventions.egypt.faith=20;
 take(s,'egypt','recruit','apostle','egypt');
 const a=s.paths.units.at(-1);
 assert.equal(take(s,'egypt','debate',a.id,'egypt',u.id),'ok');
 assert.ok(u.hp<100||a.hp<100);
 const g=s.armies.find(a=>a.owner==='egypt');g.region='egypt';
 assert.equal(take(s,'egypt','execute',u.id,'egypt'),'arrest');
 assert.equal(take(s,'egypt','arrest',u.id,'egypt'),'ok');
 const before=share(region(s,'egypt'),rite);
 assert.equal(take(s,'egypt','execute',u.id,'egypt'),'ok');
 assert.ok(!s.paths.units.includes(u));assert.ok(share(region(s,'egypt'),rite)>before);
});
test('science cannot skip prerequisites and pays materials only on acceptance',()=>{
 const s=seat(),n=s.paths.nations.senate;
 assert.equal(play(s,'discipline','power'),'requires');
 assert.equal(play(s,'milestone','workshop'),'requires');
 n.labs.repository='roma';n.levels.fill(3);n.people.push({role:'architect'});
 const stock=s.markets.regions.roma.goods;
 stock.iron.stock=2;stock.copper.stock=0;
 const money=s.factions.senate.treasury;
 assert.equal(play(s,'milestone','workshop'),'materials');
 assert.equal(stock.iron.stock,2);assert.equal(s.factions.senate.treasury,money);
 stock.copper.stock=1;assert.equal(play(s,'milestone','workshop'),'ok');
 assert.equal(stock.copper.stock,0);assert.equal(stock.iron.stock,1);
 region(s,'roma').owner='caesar';months(s,8);assert.ok(!n.labs.workshop);
});
const settle=(s,m)=>{for(let i=0;i<m;i++){s.paths.time++;judge(s);judge(s)}};
test('all four detectors hold independently, siege resets clock, wins survive reload without duplicates',()=>{
 const s=seat(),w=s.paths,n=w.nations.senate,faith=found(s);
 s.wars=[];
 for(const r of s.regions){r.owner='senate';r.population.traditions={[faith]:90,local:10}}
 for(let i=0;i<12;i++)w.works.push({id:100+i,origin:'senate',quality:i<3?5:4,role:i%4,reach:Object.fromEntries(s.regions.map(r=>[r.id,70]))});
 n.levels.fill(3);n.machines=n.core.slice();for(const k of milestones)n.labs[k]='roma';
 assert.ok(metrics(s,'senate').every(m=>m.ready));
 settle(s,5);assert.equal(w.wins.length,0);
 const army=s.armies.find(a=>a.owner==='caesar');army.siege={region:'egypt'};
 settle(s,1);assert.equal(n.streak[2],0);
 army.siege=null;settle(s,6);
 assert.deepEqual(w.wins.map(v=>v.path).sort(),[0,1,2,3]);
 const restored=upgradeSave(JSON.parse(JSON.stringify(s)));
 settle(restored,14);assert.equal(restored.paths.wins.length,4);
});
test('foreign majorities and strict 90% are per population, not a count of districts',()=>{
 const s=seat(),faith=found(s);
 for(const r of s.regions)r.population.traditions={[faith]:80,local:20};
 assert.equal(metrics(s,'senate')[1].ready,true);
 s.paths.extreme=true;assert.equal(metrics(s,'senate')[1].ready,false);
 s.paths.extreme=false;region(s,'armenia').population.traditions={[faith]:50,local:50};
 assert.equal(metrics(s,'senate')[1].ready,false);
});

test('reforms have research, treasury and time gates',()=>{
 const s=seat(),n=s.paths.nations.senate;
 assert.equal(play(s,'reformLaw','liberty'),'requires');
 s.inventions.senate.knownIdeas.push('labor_mobility');
 const before=s.factions.senate.treasury;
 assert.equal(play(s,'reformLaw','liberty'),'ok');
 assert.equal(s.factions.senate.treasury,before-15);
 months(s,2);assert.ok(!n.laws);
 months(s,1);assert.ok(n.laws.includes('liberty'));
 assert.equal(play(s,'reformLaw','liberty'),'requires');
});
test('a battlefield account requires a living participant and cannot be published twice',()=>{
 const s=seat();
 const a=s.armies.find(a=>a.owner==='senate'&&a.characterId);
 assert.ok(a);
 s.battles=[{id:'battle:9',region:'gaul',attacker:{owner:'caesar'},defender:{owner:'senate',characterId:a.characterId,commander:a.commander},attackerWins:false}];
 assert.equal(play(s,'memoir','battle:11'),'person');
 assert.equal(play(s,'memoir','battle:9'),'ok');
 months(s,4);
 const work=s.paths.works.find(x=>x.battle==='battle:9');
 assert.equal(work.author,a.characterId);
 assert.equal(work.context,'gaul');
 assert.equal(play(s,'memoir','battle:9'),'person');
});

test('safe conduct and compensation are enforceable and compensation is not repeatable',()=>{
 const s=seat();found(s);const u=s.paths.units[0];
 u.place='egypt';
 assert.equal(play(s,'treaty','pass','roma','egypt'),'ok');
 assert.equal(take(s,'egypt','arrest',u.id,'egypt'),'protected');
 assert.equal(take(s,'egypt','treaty','stop','egypt','senate'),'ok');
 assert.equal(play(s,'spread',u.id),'ok');
 const cash=s.factions.egypt.treasury;
 assert.equal(take(s,'egypt','treaty','reparations','egypt','senate'),'ok');
 assert.equal(s.factions.egypt.treasury,cash+15);
 assert.equal(take(s,'egypt','treaty','reparations','egypt','senate'),'refuse');
});

import {canFinalizeCampaign,earnedPaths,finalizeCampaign} from '../legacy.js?v=world-main-merge-1';
test('only earned, dated paths unlock an archive, with no effect on civil-war outcomes',()=>{
 const s=seat(),w=s.paths;
 const date={year:s.year,month:s.month};
 w.wins.push({id:'egypt',path:3,...date},{id:'senate',path:9,...date},{id:'senate',path:2,month:13,year:-49});
 assert.equal(canFinalizeCampaign(s),false);
 assert.equal(finalizeCampaign(s).reason,'unfinished');
 for(const path of [0,1,2,3]){
  const restored=upgradeSave(JSON.parse(JSON.stringify(s)));
  const win={id:s.player,path,...date};
  restored.paths.wins.push(win,{...win});
  assert.ok(canFinalizeCampaign(restored));
  assert.deepEqual(earnedPaths(restored),[win]);
  assert.ok(!restored.victory&&!restored.defeat&&!restored.world.dynasties.finalized);
  const {ok,archive}=finalizeCampaign(restored);
  assert.ok(ok&&archive.victory&&!archive.defeat);
  assert.deepEqual(archive.pathWins,[win]);
  assert.equal(archive.achievements.filter(a=>a.id.startsWith('immortality_')).length,1);
  win.year=999;
  assert.equal(archive.pathWins[0].year,date.year);
  assert.equal(finalizeCampaign(restored).reason,'already');
 }
});
test('a defeat after continuing retains prior achievements without changing the defeat',()=>{
 const s=seat();
 s.paths.wins.push({id:s.player,path:0,year:s.year,month:s.month});
 s.defeat=true;
 const {archive}=finalizeCampaign(s);
 assert.equal(archive.defeat,true);assert.equal(archive.victory,false);
 assert.deepEqual(archive.pathWins,s.paths.wins);
});
