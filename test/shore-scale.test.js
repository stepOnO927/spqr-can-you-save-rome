import test from 'node:test';
import assert from 'node:assert/strict';
import {physicalStyle as style} from '../map-lab/physical-style.js';
import land from '../mediterranean-land.js';
import {realCoastline} from '../coastline.js';
import {omitCanalBanks} from '../map-lab/isthmus.js';

test('shore scaling preserves geography and treats clipped coasts as mainland',()=>{
 const source=omitCanalBanks(realCoastline(land)).features;
 const drawn=style.sources.coastline.data.features;
 assert.equal(drawn.length,source.length);
 let open=0,tiny=0;
 drawn.forEach(({geometry,properties},i)=>{
  assert.deepEqual(geometry,source[i].geometry);
  const points=geometry.coordinates;
  if(points[0].some((v,j)=>v!==points.at(-1)[j])){
   open++;
   assert.equal(properties.shoreSpan,512);
  }else if(properties.shoreSpan*2**5.45<2)tiny++;
 });
 assert.ok(open>0&&tiny>1000);
});

test('tiny islands retain ink and regain ornament when zoomed in',()=>{
 const span=1/2**5.5;
 function opacity(id,z,width=span){
  const expr=style.layers.find(l=>l.id===id).paint['line-opacity'];
  const [,,,lo,,hi,max]=expr[expr.indexOf(z)+1];
  return max*Math.max(0,Math.min(1,(width-lo)/(hi-lo)));
 }
 for(const id of ['coastal-halo','coastline-finish']){
  assert.equal(opacity(id,5.5),0);
  assert.ok(opacity(id,9)>0);
  assert.ok(opacity(id,5.5,512)>0);
 }
 assert.ok(opacity('shore-ink',5.5)>0);
 assert.ok(opacity('shore-ink',5.5)<opacity('shore-ink',5.5,512));
});

test('inland waters stay above campaign overlays at overview and detail scales',()=>{
 const ids=style.layers.map(l=>l.id);
 assert.ok(ids.indexOf('province-outline')>ids.indexOf('control')&&ids.includes('control'));
 for(const id of ['natural-lakes','fucino-historical-fill','garda-overview','garda-close','waterways-major']){
  assert.ok(ids.indexOf(id)>ids.indexOf('province-outline'),id);
 }
});
