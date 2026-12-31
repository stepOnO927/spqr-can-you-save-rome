import test from 'node:test';
import assert from 'node:assert/strict';
import {newHanGame,loadHanSave,serialize} from '../han/engine.js';
import {regionFactsForViewer,regionPoliticalKnowledge} from '../han/region-knowledge.js';
import {drawMap} from '../han/map.js';
import {observe} from '../han/frontier.js';

const regionPath=(svg,id)=>svg.match(new RegExp(`<path class="territory[^>]*data-region="${id}"[^>]*>`))?.[0];

test('foreign census, depot, tax, fort and unseen damage do not become map intelligence',()=>{
 const s=newHanGame('han',{seed:49}),foreign=s.regions.find(r=>r.id==='shanshan'),own=s.regions.find(r=>r.id==='changan');
 foreign.pop=987654;foreign.supply=9;foreign.tax=9;foreign.fort=9;foreign.siege={attacker:'zhizhi'};foreign.disaster={type:'flood'};
 const facts=regionFactsForViewer(s,foreign);
 assert.deepEqual(facts,{own:false,population:null,supply:null,tax:null,fort:null,siege:false,disaster:false});
 assert.equal(regionFactsForViewer(s,own).population,own.pop);
 for(const mode of ['supply','economy']){
  const foreignPath=regionPath(drawMap(s,{mode}),foreign.id),ownPath=regionPath(drawMap(s,{mode}),own.id);
  assert.match(foreignPath,/fill="#a99b7e"/);
  assert.doesNotMatch(foreignPath,/besieged|calamity/);
  assert.ok(ownPath&&!ownPath.includes('fill="#a99b7e"'));
 }
 const restored=loadHanSave(serialize(s));
 assert.equal(regionFactsForViewer(restored,restored.regions.find(r=>r.id==='shanshan')).population,null);
});

test('Han map begins with border reports and major powers, while unknown courts stay unnamed',()=>{
 const s=newHanGame('han',{seed:49}),at=id=>s.regions.find(r=>r.id===id);
 assert.equal(regionPoliticalKnowledge(s,at('shanshan')).source,'sighting');
 assert.equal(regionPoliticalKnowledge(s,at('shanshan')).leader?.personId,s.rulers.shanshan.personId);
 assert.equal(regionPoliticalKnowledge(s,at('kangju')).source,'opening');
 assert.equal(regionPoliticalKnowledge(s,at('jushi')).known,false);
 const map=drawMap(s,{colors:{shanshan:'#123456',jushi:'#abcdef'}});
 assert.match(regionPath(map,'shanshan'),/fill="#123456"/);
 assert.match(regionPath(map,'jushi'),/fill="#9a9080"/);
 assert.match(map,/Unsurveyed area/);
 assert.doesNotMatch(map,/<g class="seat-g" data-region="jushi"/);
});

test('unobserved conquest and succession do not update old reports; scouting and saves do',()=>{
 const s=newHanGame('han',{seed:49}),site=s.regions.find(r=>r.id==='shanshan');
 const before=regionPoliticalKnowledge(s,site),oldLeader=before.leader.name;
 site.owner='kangju';s.rulers.shanshan.name=['New ruler','新首领'];
 assert.equal(regionPoliticalKnowledge(s,site).owner,'shanshan');
 assert.deepEqual(regionPoliticalKnowledge(s,site).leader.name,oldLeader);
 assert.match(regionPath(drawMap(s,{colors:{shanshan:'#123456',kangju:'#654321'}}),'shanshan'),/fill="#123456"/);
 const restored=loadHanSave(serialize(s)),savedSite=restored.regions.find(r=>r.id==='shanshan');
 assert.equal(regionPoliticalKnowledge(restored,savedSite).owner,'shanshan');
 observe(s);
 assert.equal(regionPoliticalKnowledge(s,site).owner,'kangju');
 assert.match(regionPath(drawMap(s,{colors:{shanshan:'#123456',kangju:'#654321'}}),'shanshan'),/fill="#654321"/);
});

test('future and missing foreign reports cannot reveal current control',()=>{
 const s=newHanGame('han',{seed:49}),site=s.regions.find(r=>r.id==='jushi');
 s.intel.han.jushi={month:s.year*12+s.month+1,owner:'jushi',armies:[]};
 assert.equal(regionPoliticalKnowledge(s,site).known,false);
 delete s.intel.han.jushi;
 assert.equal(regionPoliticalKnowledge(loadHanSave(serialize(s)),site).known,false);
});
