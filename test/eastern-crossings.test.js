import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {GRAND_ROUTES,grandRouteCoordinates} from '../grand-map-data.js';
import {edgeMonths} from '../grand-operations.js';
import {newGrandGame,army,region,previewMarch,moveArmy,tick,upgradeSave} from '../engine.js';

const routes=[
 ['armenia','t100',0],['armenia','t099',1],['t090','t092',2],
 ['t092','t088',2],['t100','t099',2],['mauretania','t109',1],
 ['t111','t112',1],['egypt','t112',2],['t120','t118',1],
 ['t092','syria',2],['t092','t114',2],['t116','t112',1],
 ['t092','t099',4],['t092','t100',4],['t099','t119',3],
 ['t094','t099',4],['galatia','t099',4]
];

test('eastern corridors match mapped crossings with explicit historical exceptions',()=>{
 const audit=JSON.parse(execFileSync(process.execPath,['tools/river-link-audit.mjs'],{encoding:'utf8'}));
 assert.deepEqual(audit.unmarked,[]);
 for(const [a,b,count] of routes){
  const path=grandRouteCoordinates(a,b);
  assert.ok(path.length>3);
  assert.deepEqual(path,grandRouteCoordinates(b,a).reverse());
  const hits=audit.marked.find(row=>[a,b].includes(row.from)&&[a,b].includes(row.to))?.hits??[];
  if(a==='egypt')assert.deepEqual(hits.map(h=>h.name).filter(Boolean).sort(),['Damietta Branch','Rosetta Branch']);
  else if(b==='syria'||b==='t114')assert.deepEqual(hits.map(h=>h.name),['Ceyhan']); // Sarus absent from layer
  else if(b==='t119')assert.deepEqual(hits.map(h=>h.name),['Dicle','Tigris']); // Great Zab absent
  else assert.equal(hits.length,count,a+' to '+b);
 }
});

for(const [a,b,count] of routes)test(a+' to '+b+' charges only unbridged crossings in either direction',()=>{
 const s=newGrandGame('senate');
 const edge=GRAND_ROUTES.find(([x,y])=>[a,b].includes(x)&&[a,b].includes(y))[3];
 assert.equal(edge.river,!!count);
 assert.equal(edge.riverCount??0,count);
 if(count)assert.ok(edge.riverName.length===2&&edge.riverName.every(Boolean));
 for(const [from,to] of [[a,b],[b,a]]){
  const origin={...region(s,from),buildings:[]},target={...region(s,to),buildings:[]};
  const base=edgeMonths(edge,target,origin);
  for(const mask of [1,2,3]){
   origin.buildings=mask&1?['bridge']:[];
   target.buildings=mask&2?['bridge']:[];
   assert.equal(edgeMonths(edge,target,origin),base-Math.min(count,mask===3?2:1));
  }
 }
});

test('a four-crossing order survives reload and arrives on the advertised month',()=>{
 let s=newGrandGame('senate');
 army(s,'italy').region='t094';
 for(const id of ['t094','t099']){
  region(s,id).owner='senate';
  region(s,id).buildings.push('bridge');
 }
 const plan=previewMarch(s,'italy','t099');
 assert.equal(plan.path[0].riverDelay,2);
 assert.equal(plan.months,7);
 assert.equal(moveArmy(s,'italy','t099').months,7);
 for(let month=1;month<=7;month++){
  tick(s);
  if(month===3)s=upgradeSave(JSON.parse(JSON.stringify(s)));
  assert.equal(army(s,'italy').region,month===7?'t099':'t094');
 }
});
