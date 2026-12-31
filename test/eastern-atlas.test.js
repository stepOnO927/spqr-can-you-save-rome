import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame} from '../engine.js?v=world-main-merge-1';
import {drawMap} from '../map.js?v=world-main-merge-1';
import {MARCH_POINTS} from '../march-geography.js';
import {referencesFor,referenceChoices,referenceAt,referenceForTheater,referenceNote} from '../eastern-atlas.js';
import outlines from '../eastern-outlines.js';
import {territoryChoices,installGuides,scenarioGuides} from '../map-lab/territory-interaction.js';
import {windows} from '../map-lab/geographic-scope.js';
import {auditLandWindows} from '../scripts/territory-coverage.mjs';
import historical from '../historical-territories.js';
import {contextAreas} from '../context-areas.js';
import land from '../land.js';

const west=newGame('caesar'),han=newGame('han'),shared=newGame('han',{eurasia:true,seed:13});
const ids=(name,s)=>referenceChoices(name,s.regions).map(r=>r.id);
test('eastern reference provenance and closed rings span the opening year',()=>{
 assert.deepEqual(outlines.features.map(f=>[f.properties.key,f.properties.period,f.geometry.coordinates[0].length]),
  [['cn_western_han_dyn',[-50,-37],534],['af_tocharian',[-50,0],73]]);
 for(const {properties:p,geometry:g} of outlines.features){
  assert.ok(p.period[0]<=-49&&p.period[1]>=-49);
  assert.equal(g.type,'Polygon');
  for(const ring of g.coordinates)assert.deepEqual(ring[0],ring.at(-1));
  assert.deepEqual(Object.keys(p).sort(),['id','key','name','period']);
 }
});
test('eastern reference seats use public anchors and filter by enabled scenario',()=>{
 assert.deepEqual(referencesFor(west.regions).features,[]);
 assert.deepEqual(ids('han-49',han),['hanGuanzhong','hanHenan','hanShu','hanHexi','shanshanOasis']);
 assert.deepEqual(ids('yuezhi-49',han),[]);
 assert.deepEqual(ids('han-49',shared),['hanGuanzhong','hanHenan','hanShu','hanHexi','yutian','qiemo','shanshanOasis']);
 assert.deepEqual(ids('yuezhi-49',shared),['bactra']);
 const publicOnly=shared.regions.map(({id})=>({id,get name(){throw Error('live name')},get owner(){throw Error('live control')}}));
 for(const {properties:{id}} of outlines.features){
  assert.deepEqual(referenceChoices(id,publicOnly),referenceChoices(id,shared.regions));
  for(const seat of ids(id,shared)){
   assert.equal(referenceForTheater(seat),id);
   assert.equal(referenceAt(publicOnly,...MARCH_POINTS[seat]),id);
  }
  assert.deepEqual(territoryChoices([{layer:{id:'east-reference'},properties:{id}}],shared.regions),[]);
 }
 assert.deepEqual(contextAreas.features.map(f=>f.properties.id).filter(id=>!referenceForTheater(id)).sort(),['illyricum','puli','shache']);
 assert.equal(referenceAt(publicOnly,474,31),'han-49');
 assert.equal(referenceAt(publicOnly,67.4,37.2),'yuezhi-49');
 assert.equal(referenceAt(west.regions,114,31),undefined);
 assert.equal(referenceAt(publicOnly,13,42),undefined);
});
test('both maps use only active operational districts and keep their hit areas independent from ownership',()=>{
 for(const s of [west,han,shared]){
  const before=JSON.stringify(s),layers=[],sources={};
  installGuides({addLayer:layer=>layers.push(layer),addSource:(id,source)=>sources[id]=source},s.regions);
  const ids=scenarioGuides(s.regions).features.map(f=>f.properties.id);
  if(s===shared)assert.equal(ids.length,11);
  assert.deepEqual(sources.contextAreas.data.features.map(f=>f.properties.id),ids);
  assert.equal(layers.find(l=>l.id==='guide-theme').type,'line');
  assert.ok(layers.find(l=>l.id==='district-control').paint['fill-opacity']>0);
  assert.equal(layers.find(l=>l.id==='context-hit').paint['fill-opacity'],0);
  for(const lang of ['zh','en']){
   const svg=drawMap(s,{selectedRegion:'illyricum',reachable:['hanHexi'],lang,ordering:true,mode:'political',view:[0,0,1200,650]});
   assert.deepEqual([...svg.matchAll(/data-theater-guide="([^"]+)"/g)].map(m=>m[1]),ids);
   assert.match(svg,/data-theater-guide="illyricum" role="button" tabindex="0" [^>]*aria-pressed="true"/);
   assert.ok(svg.includes(lang==='zh'?'推定战区，非历史疆界':'Reconstructed campaign district'));
   if(s===shared){
    assert.match(svg,/data-theater-guide="hanHexi"[^>]+stroke="#99f5dc"/);
    assert.match(svg,/data-theater-guide="shanshanOasis"[^>]+d="M[^"]+ZM/);
   }
  }
  assert.equal(JSON.stringify(s),before);
 }
});
test('eastern reference buttons cannot issue orders or mutate the campaign',()=>{
 const draw=(s,ordering=false)=>drawMap(s,{mode:'political',lang:'zh',ordering,view:[1664,94,969,556],worldW:2710});
 const before=JSON.stringify(shared);
 const svg=draw(shared);
 assert.ok(svg.includes('data-east-reference="han-49" role="button" tabindex="0"'));
 assert.ok(svg.includes('月氏 · 约公元前49年'));
 assert.equal(draw(west).includes('data-east-reference'),false);
 assert.equal(draw(shared,true).includes('data-east-reference'),false);
 assert.match(referenceNote(true),/通行权/);
 assert.match(referenceNote(false),/passage rights/);
 assert.equal(JSON.stringify(shared),before);
});
test('eastern reference area partitions only uncovered land and rejects malformed outlines',()=>{
 const scan=refs=>auditLandWindows(shared.regions,historical,contextAreas,land,windows,.02,refs);
 const before=scan(),after=scan(outlines);
 for(const [i,a] of after.entries()){
  const b=before[i],area=a.easternContextKm2WithinReference;
  for(const key of ['land','playable','guide','inactive'])assert.equal(a.km2[key],b.km2[key]);
  assert.equal(a.percentOfWindowLandInPlayableOutlines,b.percentOfWindowLandInPlayableOutlines);
  assert.ok(Math.abs(a.km2.reference-b.km2.reference-area)<=1);
  assert.ok(Math.abs(b.km2.unmodeled-a.km2.unmodeled-area)<=1);
  assert.equal(area>0,['centralAsia','east'].includes(a.id));
 }
 assert.throws(()=>scan({features:[...outlines.features,outlines.features[0]]}),/repeated reference/);
 const malformed=structuredClone(outlines);
 malformed.features[0].geometry.coordinates[0].pop();
 assert.throws(()=>scan(malformed),/Malformed geography/);
});
