import assert from 'node:assert/strict';
import test from 'node:test';
import {terrainCatchment} from '../tools/terrain-catchment.mjs';
import {GRAND_SITES} from '../grand-map-data.js';
import polygons from '../grand-territory-polygons.js';

test('Aquileia uses the relief-limited patch in the shipped map',()=>{
 const site=GRAND_SITES.find(site=>site.id==='t003');
 const cell=polygons.features.find(feature=>feature.properties.id===site.id);
 const scale=Math.cos(42*Math.PI/180),radius=.68;
 const boundary=terrainCatchment(site,radius,scale);
 const distances=boundary.map(([x,y])=>Math.hypot((x-site.lon)*scale,y-site.lat));
 assert.ok(distances.every(d=>d>0&&d<=radius+1e-8));
 assert.ok(distances[0]<.5,'the higher eastern approaches limit the patch');
 assert.ok(distances[boundary.length/4]<.5,'the Alpine foothills interrupt the old arc');
 assert.ok(distances[boundary.length/2]>.6,'retain access to the western lowland');
 const vertices=cell.geometry.coordinates.flat(2);
 // Coast clipping removes some samples and the build rounds to five decimals.
 const retained=boundary.filter(([x,y])=>vertices.some(([a,b])=>Math.hypot(a-x,b-y)<.00001));
 assert.ok(retained.length>boundary.length/2,'the published cell must use the sampled edge');
 assert.ok(Math.max(...vertices.map(p=>p[1]))<46.3);
});
