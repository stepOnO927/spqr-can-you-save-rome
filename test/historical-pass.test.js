import test from 'node:test';
import assert from 'node:assert/strict';
import {GRAND_ROUTES,grandRouteCoordinates} from '../grand-map-data.js';
import {newGrandGame,previewMarch,upgradeSave} from '../engine.js';
import {edgeMonths,grandAdjacent,supplyNetwork} from '../grand-operations.js';

test('Via Flaminia is a mapped, costly Apennine crossing rather than an indexed hill flag',()=>{
 const s=newGrandGame('senate');
 assert.equal(s.regions.some(region=>region.mountainPass),false);
 const edge=grandAdjacent('t014').find(route=>route.to==='italiaN');
 assert.equal(edge.pass,'via-flaminia');
 assert.equal(edge.mountain,true);
 assert.equal(edge.sea,false);
 assert.ok(edge.distance>=180&&edge.distance<=210);
 assert.equal(grandRouteCoordinates('italiaN','t014').length,12);
 const spoleto=s.regions.find(region=>region.id==='t014');
 const rimini=s.regions.find(region=>region.id==='italiaN');
 assert.equal(edgeMonths(edge,rimini,spoleto),2);
 assert.equal(edgeMonths(edge,spoleto,rimini),3);
 assert.equal(edgeMonths({...edge,pass:undefined},rimini,spoleto),1);
 const plan=previewMarch(s,'pompey','italiaN');
 assert.equal(plan.ok,true);
 assert.ok(plan.path.some(step=>step.pass==='via-flaminia'));
 assert.equal(upgradeSave(structuredClone(s)).regions.some(region=>region.mountainPass),false);
});

test('Flaminian passage charges its mountain supply cost when it is the only held link',()=>{
 const s=newGrandGame('senate');
 for(const region of s.regions)if(!['italiaN','t014'].includes(region.id))region.owner='caesar';
 const edge=GRAND_ROUTES.find(([a,b])=>[a,b].includes('t014')&&[a,b].includes('italiaN'));
 assert.equal(edge[3].pass,'via-flaminia');
 assert.equal(supplyNetwork(s,'senate').get('t014'),1.6);
});
