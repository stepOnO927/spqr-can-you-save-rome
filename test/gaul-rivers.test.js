import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {newGrandGame,previewMarch,moveArmy,tick,region,upgradeSave} from '../engine.js';
import {development,constructionCheck,startConstruction} from '../development.js';
import {grandRouteCoordinates} from '../grand-map-data.js';
import allier from '../allier-river.js';
import {physicalStyle} from '../map-lab/physical-style.js';

test('the Allier joins the mapped Loire and the close atlas credits its source',()=>{
 const source=physicalStyle.sources.rivers;
 assert.match(source.attribution,/IGN BD TOPO/);
 assert.ok(source.data.features.includes(allier));
 const join=allier.geometry.coordinates.at(-1);
 assert.ok(source.data.features.some(f=>f.properties.name==='Loire'&&f.geometry.coordinates.some(([x,y])=>x===join[0]&&y===join[1])));
});

test('the actual campaign river layer intersects the intended Gaul corridors',()=>{
 const result=JSON.parse(execFileSync(process.execPath,['tools/river-link-audit.mjs'],{encoding:'utf8'}));
 function hits(a,b){
  const row=result.marked.find(r=>[r.from,r.to].includes(a)&&[r.from,r.to].includes(b));
  return row.hits.map(x=>x.name).sort();
 }
 for(const east of ['t032','t033','t047'])assert.deepEqual(hits('t036',east),['Allier','Loire']);
 assert.deepEqual(hits('t033','t034'),['Loire']);
 assert.deepEqual(hits('t036','t040'),['Dordogne','Garonne']);
 assert.deepEqual(hits('t040','t034'),['Dordogne','Garonne','Vienne']);
 for(const id of ['t046','t050'])assert.deepEqual(hits('t045',id),['Rhône']);
 assert.deepEqual(hits('t047','t050'),['Durance']);
 assert.ok(grandRouteCoordinates('t037','t038').length>2);
 assert.ok(!result.unmarked.some(r=>[r.from,r.to].includes('t037')&&[r.from,r.to].includes('t038')));
});

test('two paid bridge projects allow a one-month Caesarian march on Gergovia after reload',()=>{
 let s=newGrandGame('caesar');
 const origin='t033',destination='t036';
 s.armies.find(a=>a.id==='xiii').region=origin;
 development(s,'caesar').knownMaterial.push('bridge-engineering');
 const plan=()=>previewMarch(s,'xiii',destination);
 for(const [site,delay] of [[origin,2],[destination,1]]){
  const cash=s.factions.caesar.treasury,quote=constructionCheck(s,'caesar',site,'bridge');
  assert.ok(quote.ok,quote.reason);
  assert.ok(startConstruction(s,'caesar',site,'bridge').ok);
  assert.equal(s.factions.caesar.treasury,cash-quote.cost);
  assert.equal(plan().months,1+delay);
  for(let i=0;i<4;i++)tick(s);
  s=upgradeSave(JSON.parse(JSON.stringify(s)));
  assert.ok(region(s,site).buildings.includes('bridge'));
  assert.equal(plan().path[0].riverDelay,delay-1);
 }
 assert.equal(moveArmy(s,'xiii',destination).months,1);
 tick(s);
 assert.equal(s.armies.find(a=>a.id==='xiii').region,destination);
});
