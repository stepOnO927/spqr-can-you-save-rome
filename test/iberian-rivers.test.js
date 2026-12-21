import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {newGrandGame,previewMarch,moveArmy,tick,region,upgradeSave} from '../engine.js';
import {development,constructionCheck,startConstruction} from '../development.js';
import {grandRouteCoordinates} from '../grand-map-data.js';

test('Iberian river corridors cross once per barrier and avoid same-bank detours',()=>{
 const {marked,unmarked}=JSON.parse(execFileSync(process.execPath,['tools/river-link-audit.mjs'],{encoding:'utf8'}));
 function check(a,b,...rivers){
  const row=[...marked,...unmarked].find(r=>[r.from,r.to].includes(a)&&[r.from,r.to].includes(b));
  if(rivers.length)assert.ok(row?.river,a+' '+b);
  else assert.ok(grandRouteCoordinates(a,b).length>2);
  assert.deepEqual(row?.hits.map(h=>h.name).sort()??[],rivers,a+' '+b);
 }
 check('t053','t054','Ebro');
 check('hispaniaN','t053','Segre');
 for(const id of ['t069','t064'])check(id,'t070','Guadiana','Tejo');
 for(const [a,b] of [['hispaniaS','t065'],['hispaniaS','t068'],['t062','t064'],['t063','t064'],
  ['t064','t065'],['t067','t068'],['t057','t067']])check(a,b,'Guadalquivir');
 check('t062','t063');
 check('hispaniaS','t067');
});

test('two paid bridge projects allow a one-month Senate march to Olisipo after reload',()=>{
 let s=newGrandGame('senate');
 const origin='t069',destination='t070';
 s.armies.find(a=>a.id==='spain').region=origin;
 development(s,'senate').knownMaterial.push('bridge-engineering');
 const plan=()=>previewMarch(s,'spain',destination);
 for(const [site,delay] of [[origin,2],[destination,1]]){
  const cash=s.factions.senate.treasury,quote=constructionCheck(s,'senate',site,'bridge');
  assert.ok(quote.ok,quote.reason);
  assert.ok(startConstruction(s,'senate',site,'bridge').ok);
  assert.equal(s.factions.senate.treasury,cash-quote.cost);
  assert.equal(plan().months,1+delay);
  for(let i=0;i<4;i++)tick(s);
  s=upgradeSave(JSON.parse(JSON.stringify(s)));
  assert.ok(region(s,site).buildings.includes('bridge'));
  assert.equal(plan().path[0].riverDelay,delay-1);
 }
 assert.equal(moveArmy(s,'spain',destination).months,1);
 tick(s);
 assert.equal(s.armies.find(a=>a.id==='spain').region,destination);
});
