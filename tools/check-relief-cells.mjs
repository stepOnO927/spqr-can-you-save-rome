// Compare the shipped operational map with its last pre-expansion revision.
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {limitStandaloneCells} from './relief-cells.mjs';
import {sharedEdges} from '../map-lab/control-borders.js';
import current from '../grand-territory-polygons.js';

const raw=execFileSync('git',['show','86eed316:grand-territory-polygons.js'],{encoding:'utf8',maxBuffer:4e6});
const original=JSON.parse(raw.split('export default ')[1].trim().replace(/;$/,''));
const pairs=g=>[...new Set(sharedEdges(g.features).map(e=>[e.id,e.other].sort().join('/')))].sort();
assert.deepEqual(pairs(current),pairs(original),'Shared border pairs changed');
const regenerated=structuredClone(original.features);
limitStandaloneCells(regenerated);
const changed=[];
for(const old of original.features){
 const id=old.properties.id;
 const next=current.features.find(f=>f.properties.id===id);
 if(!old.properties.source.startsWith('GSHHG modern land + approximate settlement catchment')&&!['t069','t116'].includes(id)){
  assert.deepEqual(next,old,id);
  continue;
 }
 if(old.properties.source.startsWith('GSHHG modern land +'))assert.deepEqual(next,regenerated.find(f=>f.properties.id===id),id+' regeneration drift');
 const a=old.geometry.coordinates,b=next.geometry.coordinates;
 assert.equal(a.length,b.length,id+' disconnected or lost components');
 assert.match(next.properties.source,/Terrarium/);
 assert.notDeepEqual(a,b,id+' unchanged');
 const preserved=a.filter(r=>b.some(p=>JSON.stringify(r)===JSON.stringify(p))).length;
 assert.equal(preserved,a.length-1,id+' changed detached islands');
 changed.push(id);
}
assert.equal(changed.length,14);
console.log({changed,sharedPairs:pairs(current).length});
