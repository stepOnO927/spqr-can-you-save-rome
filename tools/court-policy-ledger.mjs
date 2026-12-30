import fs from 'node:fs';
import assert from 'node:assert/strict';
import {PLAYABLE} from '../engine.js';

// Arguments are the two original ten-year comparisons and the shorter replay.
const files=process.argv.slice(2);
assert.equal(files.length,3);
const rows=[];
for(const [index,file] of files.entries()){
 const data=fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'').trim().split(/\r?\n/).map(line=>JSON.parse(line));
 const seeds=index===2?[101]:[101,503];
 assert.deepEqual(data.map(x=>[x.court,x.seed]),PLAYABLE.flatMap(court=>seeds.map(seed=>[court,seed])));
 for(const {court,seed,runs} of data){
  assert.deepEqual(runs.map(run=>run.name),['coercive','civic','control']);
  for(const run of runs){
   const {name,orders,snapshots,debt,hunger,observedMonths,terminal,observerResult}=run;
   const {month,treasury,food,stability,loyalty,territories,active,known,budget,foodNet}=snapshots.at(-1);
   assert.equal(month,observedMonths);
   assert.equal(run.requestedMonths,index===2?36:120);
   assert.ok(terminal||month===run.requestedMonths);
   assert.ok([treasury,food,stability,loyalty,territories,budget,foodNet].every(Number.isFinite));
   const paid=kind=>orders.filter(o=>o.kind===kind).reduce((sum,o)=>sum+o.paid,0);
   if(name==='control')assert.equal(active.length+paid('adopt'),0);
   const skipped=orders.filter(o=>o.kind==='skip').map(o=>o.id+'='+o.reason);
   rows.push({series:['strict','flexible','replay'][index],court,seed,name,observedMonths,terminal,result:observerResult||'',debt,hunger,treasury,food,stability,loyalty,territories,known,research:paid('research'),adoption:paid('adopt'),budget,foodNet,active:active.join('|'),skipped:skipped.join('|')});
  }
 }
}
const encode=value=>'"'+String(value).replaceAll('"','""')+'"';
console.log([Object.keys(rows[0]),...rows.map(Object.values)].map(row=>row.map(encode).join(',')).join('\n'));