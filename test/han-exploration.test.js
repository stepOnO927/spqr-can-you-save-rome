import test from 'node:test';
import assert from 'node:assert/strict';
import {newHanGame,tick,serialize,loadHanSave} from '../han/engine.js';
import {frontierEnvoyQuote,sendFrontierEnvoy,advanceExploration} from '../han/exploration.js';
import {regionExplorationKnowledge,regionPoliticalKnowledge} from '../han/region-knowledge.js';
import {setRelation,propose} from '../han/frontier.js';
import {drawMap} from '../han/map.js';
import {visibleHanLog} from '../han/log-text.js';

const site=(s,id='jushi')=>s.regions.find(r=>r.id===id);
const level=s=>regionExplorationKnowledge(s,site(s)).level;
const finish=(s,months)=>{for(let i=0;i<months;i++)tick(s)};

test('paid civilian journeys gradually reveal a court without granting army access',()=>{
 const s=newHanGame('han',{seed:49}),target=site(s),opening=regionPoliticalKnowledge(s,target);
 assert.equal(opening.known,false);assert.equal(level(s),'unknown');
 assert.equal(frontierEnvoyQuote(s,'jushi').from,'shanshan');
 assert.equal(drawMap(s).includes('<g class="seat-g" data-region="jushi"'),false);
 const bands=['geographic','contacted','identified','surveyed','well_documented'];
 let spent=0;
 for(const [index,expected] of bands.entries()){
  const quote=frontierEnvoyQuote(s,'jushi'),treasury=s.factions.han.treasury;
  assert.equal(quote.ok,true);assert.equal(quote.stage,expected);
  const order=sendFrontierEnvoy(s,'jushi');assert.equal(order.ok,true);
  assert.equal(s.factions.han.treasury,treasury-quote.cost);spent+=quote.cost;
  assert.equal(sendFrontierEnvoy(s,'jushi').reason,'already_sent');
  finish(s,quote.months-1);
  assert.equal(level(s),index?bands[index-1]:'unknown');
  finish(s,1);assert.equal(level(s),expected);
  const political=regionPoliticalKnowledge(s,target);
  if(index<2){assert.equal(political.known,false);assert.equal(political.owner,null)}
  if(index===1){assert.equal(political.contacted,true);assert.match(drawMap(s),/Contacted community/)}
  if(index>=2){assert.equal(political.owner,'jushi');assert.equal(political.leader.personId,s.rulers.jushi.personId)}
 }
 assert.ok(spent>0);
 assert.equal(frontierEnvoyQuote(s,'jushi').reason,'documented');
 const report=regionPoliticalKnowledge(s,target);
 assert.ok(['small','medium','large'].includes(report.populationBand));
 assert.ok(['light','moderate','strong'].includes(report.defenseBand));
 assert.equal(s.regions.find(r=>r.id==='jushi').owner,'jushi');
 assert.equal(s.treaties.some(t=>t.parties?.includes('han')&&t.parties.includes('jushi')),false);
});

test('save reload preserves an envoy in flight and does not fabricate old-save discovery',()=>{
 const s=newHanGame('han',{seed:50}),order=sendFrontierEnvoy(s,'jushi');
 assert.equal(order.ok,true);tick(s);
 const restored=loadHanSave(serialize(s));
 assert.equal(restored.discovery.missions[0].remaining,order.months-1);
 finish(restored,order.months-1);
 assert.equal(level(restored),'geographic');
 const old=JSON.parse(serialize(s));delete old.discovery;
 const migrated=loadHanSave(old);
 assert.equal(migrated.discovery.missions.length,0);
 assert.equal(level(migrated),'unknown');
});

test('revoked corridor and hostile reception cannot reveal a hidden government',()=>{
 const blocked=newHanGame('han',{seed:51}),order=sendFrontierEnvoy(blocked,'jushi');
 assert.equal(order.ok,true);
 blocked.protectorate.oasis.shanshan.han=0;setRelation(blocked,'han','shanshan',-70);
 advanceExploration(blocked);
 assert.equal(blocked.discovery.missions.length,0);
 assert.equal(level(blocked),'unknown');
 assert.notEqual(frontierEnvoyQuote(blocked,'jushi').from,'shanshan');
 const hostile=newHanGame('han',{seed:52});setRelation(hostile,'han','jushi',-70);
 const mission=sendFrontierEnvoy(hostile,'jushi');assert.equal(mission.ok,true);
 for(let i=0;i<mission.months;i++){hostile.month++;advanceExploration(hostile)}
 assert.equal(level(hostile),'geographic');
 assert.equal(regionPoliticalKnowledge(hostile,site(hostile)).owner,null);
});

test('unseen succession and conquest leave a dated envoy report unchanged',()=>{
 const s=newHanGame('han',{seed:53});
 for(let i=0;i<3;i++){const q=sendFrontierEnvoy(s,'jushi');finish(s,q.months)}
 const report=regionPoliticalKnowledge(s,site(s));
 assert.equal(report.owner,'jushi');
 site(s).owner='wujie';s.rulers.jushi.name=['A new ruler','新首领'];
 assert.equal(regionPoliticalKnowledge(s,site(s)).owner,'jushi');
 assert.deepEqual(regionPoliticalKnowledge(s,site(s)).leader.name,report.leader.name);
 const restored=loadHanSave(serialize(s));
 assert.equal(regionPoliticalKnowledge(restored,site(restored)).owner,'jushi');
});

test('foreign AI events stay out of the player chronicle without a delivered report',()=>{
 const s=newHanGame('kangju',{seed:54});
 const hidden={year:s.year,month:s.month,kind:'war',faction:'jushi',faction2:'wujie',region:'jushi',text:['Secret war','秘密战争']};
 assert.equal(visibleHanLog(s,hidden),false);
 assert.equal(visibleHanLog(s,{year:s.year,month:s.month,text:['Unattributed rumor','无来源传闻']}),false);
 s.discovery.political.kangju={jushi:{level:2,owner:'jushi',month:s.year*12+s.month,source:'envoy'}};
 assert.equal(visibleHanLog(s,hidden),false,'later identification does not retroactively deliver an event');
 const result=propose(s,'kangju','sogd_samarkand','caravan');assert.equal(result.ok,true);
 const own=s.log.findLast(entry=>entry.kind==='diplomacy'&&entry.parties?.includes('kangju'));
 assert.ok(own);assert.equal(visibleHanLog(s,own),true);
 for(let i=0;i<12;i++)tick(s);
 assert.ok(s.log.some(entry=>entry.kind==='focus'&&entry.faction!==s.player));
 assert.ok(s.log.filter(entry=>entry.kind==='focus'&&entry.faction!==s.player).every(entry=>!visibleHanLog(s,entry)));
 assert.equal(visibleHanLog(loadHanSave(serialize(s)),hidden),false);
});

test('future or ownerless identified envoy reports do not expose a hidden court',()=>{
 const s=newHanGame('han',{seed:55}),now=s.year*12+s.month;
 s.discovery.political.han={jushi:{level:2,owner:'jushi',month:now+1,source:'envoy'}};
 assert.equal(regionPoliticalKnowledge(s,site(s)).known,false);
 s.discovery.political.han.jushi.month=now;s.discovery.political.han.jushi.owner=null;
 assert.equal(regionPoliticalKnowledge(s,site(s)).known,false);
 const restored=loadHanSave(serialize(s));
 assert.equal(regionPoliticalKnowledge(restored,site(restored)).known,false);
});
