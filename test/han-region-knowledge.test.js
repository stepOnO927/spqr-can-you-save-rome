import test from 'node:test';
import assert from 'node:assert/strict';
import {newHanGame,loadHanSave,serialize} from '../han/engine.js';
import {regionFactsForViewer} from '../han/region-knowledge.js';
import {drawMap} from '../han/map.js';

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
