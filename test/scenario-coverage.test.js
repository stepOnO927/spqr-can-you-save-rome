import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame} from '../engine.js';
import {REGIONS} from '../data.js';
import {contextAreas} from '../context-areas.js';
import {geographyAt} from '../map-lab/geographic-scope.js';
import {territoryChoices,territoryLayers} from '../map-lab/territory-interaction.js';
import {scenarioDirectory,installScope,paintScope} from '../map-lab/scenario-coverage.js';

test('scenario coverage counts theaters once across solo, shared, approximate and unavailable areas',()=>{
 for(const [player,eurasia,guides,inactive] of [['caesar',false,1,10],['han',false,6,5],['caesar',true,11,0],['han',true,11,0]]){
  const {regions}=newGame(player,{eurasia,seed:13});
  const rows=scenarioDirectory(regions);
  assert.deepEqual(rows,scenarioDirectory(regions.map(({id})=>({id}))));
  assert.deepEqual(new Set(rows.map(r=>r.id)),new Set(REGIONS.map(r=>r.id)));
  assert.deepEqual(['single','shared','guide','inactive'].map(k=>rows.filter(r=>r.kind===k).length),[11,16,guides,inactive]);
  for(const row of rows){
   const layer=row.outline?'control':'context-hit';
   const choices=territoryChoices([{layer:{id:layer},properties:{id:row.outline||row.id}}],regions);
   if(row.kind==='inactive'){
    assert.deepEqual(choices,[]);
    assert.equal(geographyAt(regions,...row.point).inactive,row.id);
   }else{
    assert.ok(choices.includes(row.id));
    assert.equal(choices.length>1,row.kind==='shared');
   }
  }
 }
});

test('the guide camera fits every part, including both separate Shanshan sites',()=>{
 const rows=scenarioDirectory(REGIONS);
 for(const f of contextAreas.features){
  const {bounds:[[w,s],[e,n]],evidence,point}=rows.find(r=>r.id===f.properties.id);
  for(const [x,y] of [point,...f.geometry.coordinates.flat(2)])assert.ok(w<=x&&x<=e&&s<=y&&y<=n);
  assert.equal(evidence.kind,'operational');
  assert.ok(evidence.en&&evidence.zh&&evidence.source&&evidence.url.startsWith('https://'));
 }
});

test('coverage layers never intercept orders or turn off-scenario guides into selectable territories',()=>{
 const layers=new Map(),sources=new Map();
 const map={
  addSource:(k,v)=>sources.set(k,v),
  addLayer:l=>layers.set(l.id,l),
  getLayer:id=>layers.get(id),
  setFilter:(id,f)=>{layers.get(id).filter=f},
  setLayoutProperty:(id,k,v)=>{layers.get(id).layout[k]=v}
 };
 installScope(map);
 assert.ok([...layers.values()].every(l=>l.layout.visibility==='none'&&!territoryLayers.includes(l.id)));
 assert.deepEqual(layers.get('scope-outlines').filter,['!=',['get','id'],'roman-extent']);
 const classic=newGame('caesar').regions;
 paintScope(map,true,classic);
 assert.ok([...layers.values()].every(l=>l.layout.visibility==='visible'));
 for(const k of ['scope-inactive','scope-edge']){
  const ids=layers.get(k).filter[2][1];
  assert.equal(ids.length,10);
  assert.ok(ids.includes('puli')&&!ids.includes('illyricum'));
 }
 paintScope(map,true,REGIONS);
 assert.deepEqual(layers.get('scope-edge').filter,['==',['get','id'],'']);
 paintScope(map,false,classic);
 assert.ok([...layers.values()].every(l=>l.layout.visibility==='none'));
});
