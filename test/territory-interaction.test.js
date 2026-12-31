import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame} from '../engine.js';
import {inspectState} from '../inspector-diagnostics.js';
import {REGIONS,ROUTES} from '../data.js';
import historical from '../historical-territories.js';
import {contextAreas} from '../context-areas.js';
import {territoryChoices,scenarioGuides} from '../map-lab/territory-interaction.js';
import {measureCoverage} from '../scripts/territory-coverage.mjs';
import {campaignTerritoryIssues,militaryNetwork} from '../territory-integrity.js';

const hit=(id,layer='control')=>({properties:{id,regions:'["forged"]'},layer:{id:layer}});
test('a shared or overlapping map hit keeps every playable choice once, independent of tile serialization',()=>{
 const caesar=newGame('caesar'),han=newGame('han');
 const hits=[hit('italy'),hit('illyricum','context-hit'),hit('italy'),hit('roman-extent'),hit('hanHexi','context-hit')];
 const west=['cisalpine','italiaN','picenum','roma','italiaS','illyricum'];
 assert.deepEqual(territoryChoices(hits,caesar.regions),west);
 assert.deepEqual(territoryChoices(hits,han.regions),[...west,'hanHexi']);
 assert.deepEqual(territoryChoices([hit('roman-extent'),hit('gaul','context-hit'),hit('unknown')],han.regions),[]);
 assert.deepEqual(scenarioGuides(caesar.regions).features.map(f=>f.properties.id),['illyricum']);
 assert.equal(scenarioGuides(han.regions).features.length,6);
});

test('all historical and schematic polygons resolve to the campaign registry with independent clickable samples',()=>{
 const g=measureCoverage(REGIONS,historical,contextAreas);
 for(const key of ['invalidGeometry','duplicateFeatureIds','unassigned','missingHandlers','territoriesMissingHitTarget','noDistinctSample'])assert.deepEqual(g[key],[],key);
 assert.deepEqual(g.nonPlayable,['roman-extent']);
 assert.equal(Object.keys(g.sampleLocations).length,27);
 assert.equal(g.percentOfAllIntendedLand,null);
 assert.ok(g.interactiveOutlineUnionKm2>0);
});

const rect=(a,b,c,d)=>[[a,b],[c,b],[c,d],[a,d],[a,b]];
const outline=(id,regions,...rings)=>({properties:{id,regions},geometry:{type:'Polygon',coordinates:rings}});
test('coverage excludes holes, guides and reference layers, counts overlaps once and exposes unassigned land',()=>{
 const regions=[{id:'A'},{id:'B'}];
 const a=outline('a',['A'],rect(0,0,4,2),rect(1,0.5,3,1.5));
 const b=outline('b',['B'],rect(3,0,5,2));
 const guides={features:[]};
 const measure=(...features)=>measureCoverage(regions,{features},guides,.01);
 const full=measure(a,b,outline('roman-extent',[],rect(-20,-20,20,20)));
 const single=measure(outline('a',['A'],rect(0,0,1,2)));
 assert.ok(Math.abs(full.modeledOutlineUnionKm2/single.modeledOutlineUnionKm2-4)<.001);
 assert.ok(Math.abs(full.overlapKm2['a + b']-single.modeledOutlineUnionKm2)<1);
 const broken=measure(a,outline('b',[],rect(3,0,5,2)));
 assert.deepEqual(broken.unassigned,['b']);
 assert.deepEqual(broken.territoriesMissingHitTarget,['B']);
 assert.ok(Math.abs(broken.percentOfModeledOutlinesWithTarget-75)<.01);
 assert.deepEqual(measure(a,a).duplicateFeatureIds,['a']);
 assert.deepEqual(measure(outline('bad',['B'],[[0,0],[1,1],[2,2],[0,0]])).invalidGeometry,['bad']);
});

test('campaign inspector distinguishes missing routes and damaged saved theater references from an absent optional world',()=>{
 for(const side of ['caesar','han'])assert.deepEqual(campaignTerritoryIssues(newGame(side)),[]);
 const s=newGame('han');
 s.regions=s.regions.filter(r=>r.id!=='hanHexi');
 s.regions[0].name[1]=' ';
 s.regions[0].militaryOccupier='vanished';
 s.armies[0].move={to:'missing',route:['gaul','hanShu']};
 const issues=inspectState(s);
 for(const code of ['missing-theater','disconnected-theater','missing-theater-label','invalid-territory-authority','invalid-march-destination','invalid-march-route'])assert.ok(issues.some(i=>i.code===code),code);
 assert.ok(issues.some(i=>i.code==='disconnected-theater'&&i.detail==='shanshanOasis'));
});

test('Southern Route connects the full scenario while classic campaigns retain their original networks',()=>{
 const valid=militaryNetwork(REGIONS,ROUTES);
 assert.deepEqual(valid.components.map(x=>x.length),[38]);
 const classic=newGame('han').regions,active=new Set(classic.map(r=>r.id));
 const classicGraph=militaryNetwork(classic,ROUTES.filter(([a,b])=>active.has(a)&&active.has(b)));
 assert.deepEqual(classicGraph.components.map(x=>x.length).sort((a,b)=>a-b),[5,28]);
 assert.deepEqual(valid.disconnected,[]);
 const broken=militaryNetwork(REGIONS,[...ROUTES.filter(edge=>!edge.includes('bosporus')),['narbo','gaul'],['gaul','absent']]);
 assert.deepEqual(broken.disconnected,['bosporus']);
 assert.deepEqual(broken.duplicates,[['narbo','gaul']]);
 assert.deepEqual(broken.broken,[['gaul','absent']]);
});
