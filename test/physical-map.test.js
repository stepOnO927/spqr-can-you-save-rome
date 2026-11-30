import {test} from 'node:test';
import assert from 'node:assert/strict';
import rawRivers from '../mediterranean-rivers.js';
import {physicalStyle} from '../map-lab/physical-style.js';

test('Nile close map omits only the sparse unnamed western delta line',()=>{
 const shown=physicalStyle.sources.rivers.data.features;
 assert.equal(rawRivers.features.length-shown.length,1);
 const omitted=rawRivers.features.filter(feature=>!shown.includes(feature));
 assert.equal(omitted[0].properties.name,null);
 assert.deepEqual(omitted[0].geometry.coordinates[0],[30.75488,30.76435]);
 assert.deepEqual(omitted[0].geometry.coordinates.at(-1),[29.95825,31.24938]);
 for(const name of ['Rosetta Branch','Damietta Branch'])assert.ok(shown.some(feature=>feature.properties.name===name),`${name} remains on the map`);
});
