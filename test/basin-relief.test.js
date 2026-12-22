import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {physicalStyle,terrainSwatches} from '../map-lab/physical-style.js';
import {basinStops} from '../map-lab/relief-key.js';

test('ten adjoining Mercator panels cover the atlas below water and city layers',()=>{
 const {layers,sources}=physicalStyle;
 const tiles=layers.filter(layer=>layer.id.startsWith('overview-shade-'));
 assert.equal(tiles.length,10);
 const coordinates=(row,col)=>sources['overview-shade-'+row+'-'+col].coordinates;
 const water=layers.findIndex(l=>l.id==='sea-final');
 let bytes=0;
 for(let row=0;row<2;row++)for(let col=0;col<5;col++){
  const name='overview-shade-'+row+'-'+col;
  const layer=tiles.find(l=>l.id===name);
  assert.equal(layer.source,name);
  assert.ok(layers.indexOf(layer)<water);
  const [nw,ne,se,sw]=coordinates(row,col);
  assert.equal(nw[0],-20+20*col);
  assert.equal(ne[0],Math.min(nw[0]+20,70));
  if(col<4)assert.deepEqual([ne,se],[coordinates(row,col+1)[0],coordinates(row,col+1)[3]]);
  if(row===0)assert.deepEqual([sw,se],coordinates(1,col).slice(0,2));
  assert.ok(Math.abs((row?sw[1]:nw[1])-(row?18:58))<1e-6);
  const file=readFileSync(new URL('../map-lab/'+sources[name].url.split('?')[0],import.meta.url));
  assert.equal(file.toString('ascii',8,12),'WEBP');
  const offset=file.toString('ascii',12,16)==='VP8X'?1:0;
  assert.equal(file.readUIntLE(24,offset?3:2)+offset,col===4?900:1800);
  assert.equal(file.readUIntLE(offset?27:26,offset?3:2)+offset,2048);
  bytes+=file.length;
 }
 assert.ok(bytes<4932228,'stay below the previous ten-panel payload');
});

test('the regional legend follows the baked terrain stops, including pale summit rock',()=>{
 const layer=physicalStyle.layers.find(l=>l.id==='land-elevation-fine');
 assert.deepEqual(layer.paint['color-relief-color'].slice(5),basinStops.flat());
 assert.equal(terrainSwatches.regional,'linear-gradient(90deg,'+basinStops.map(s=>s[1]).join(',')+')');
 assert.notEqual(terrainSwatches.egypt,terrainSwatches.local);
 assert.ok(basinStops.every(([h],i)=>!i||h>basinStops[i-1][0]));
});
