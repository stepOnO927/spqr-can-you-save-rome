import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {newGrandGame} from '../engine.js';

test('a delayed border download takes the latest owners and mode, including when the overview image fails',async t=>{
 const previous=new Map(['document','Image','fetch'].map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]));
 t.after(()=>{for(const [key,descriptor] of previous)if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key]});
 globalThis.document={createElement:()=>({getContext:()=>({})})};
 globalThis.Image=class{async decode(){throw Error('unavailable mask')}};
 const pending=Promise.withResolvers(),installed=Promise.withResolvers();
 globalThis.fetch=()=>pending.promise;
 const layers=new Map(),sources=new Map();
 const map={
  addSource(id,source){sources.set(id,{...source,setData(data){this.data=data}})},
  getSource:id=>sources.get(id),
  addLayer(layer){layers.set(layer.id,layer);if(layer.id==='frontier-ink')installed.resolve()},
  getLayer:id=>layers.get(id),
  setLayoutProperty(id,key,value){layers.get(id).layout[key]=value}
 };
 const {addPoliticalWash,updatePoliticalWash}=await import('../map-lab/political-wash.js');
 const s=newGrandGame('caesar');
 await addPoliticalWash(map,s);
 const count=()=>map.getSource('control-fronts').data.features.length;
 const initial=count();
 assert.ok(initial);
 s.regions.find(r=>r.id==='roma').owner='caesar';
 assert.equal(updatePoliticalWash(map,s,'terrain'),false);
 assert.notEqual(count(),initial);
 pending.resolve({ok:true,json:async()=>JSON.parse(await readFile(new URL('../map-lab/frontier-ink.json',import.meta.url),'utf8'))});
 await installed.promise;
 const visibility=()=>map.getLayer('frontier-ink').layout.visibility;
 assert.equal(visibility(),'none');
 const changed=map.getSource('frontier-ink').data;
 s.regions.find(r=>r.id==='roma').owner='senate';
 for(const mode of ['political','terrain','military','supply','economy','stability','maritime']){
  assert.equal(updatePoliticalWash(map,s,mode),false);
  assert.equal(count(),initial);
  assert.equal(visibility(),['political','military','maritime'].includes(mode)?'visible':'none',mode);
 }
 assert.notEqual(changed.features.length,map.getSource('frontier-ink').data.features.length);
});
