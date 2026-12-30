import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,upgradeSave} from '../engine.js';
import {GRAND_ROUTES} from '../grand-map-data.js';

test('eastern site migration reprojects old anchors without moving troops or replacing local decisions',()=>{
 const s=newGrandGame('armenia');
 const points=[['t095',31.501,39.366,31.5836,39.3329],['t097',36.83,45.19,36.9597,45.2763],['t100',44.04,40.15,44.0336,40.0816]];
 const armies=s.armies.map(a=>[a.id,a.region,a.men]);
 for(const [id,lon,lat] of points)Object.assign(s.regions.find(r=>r.id===id),{lon,lat,x:0,y:0,loyalty:67});
 let loaded=s;
 for(let n=0;n<2;n++){
  loaded=upgradeSave(JSON.parse(JSON.stringify(loaded)));
  assert.deepEqual(loaded.armies.map(a=>[a.id,a.region,a.men]),armies);
  for(const [id,,,lon,lat] of points){
   const r=loaded.regions.find(r=>r.id===id);
   assert.deepEqual([r.lon,r.lat,r.x,r.y,r.loyalty],[lon,lat,(lon+12)/62*1200,(55-lat)/31*650,67]);
  }
 }
});

test('the two Phanagoria sailing routes retain their ports and approach through the gulf',()=>{
 const routes=GRAND_ROUTES.filter(r=>r[1]==='t097');
 assert.deepEqual(routes.map(([from,,kind,meta])=>[from,kind,meta.distance]),[['bosporus','sea',41],['t092','sea',415]]);
 for(const route of routes)assert.deepEqual(route[3].waypoints.at(-1),[36.96,45.29]);
});
