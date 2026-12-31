import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const [count,...files]=process.argv.slice(2);
const rows=files.flatMap(file=>readFileSync(file,'utf8').trim().split('\n').map(line=>JSON.parse(line)));
assert.equal(rows.length,+count);
assert.equal(new Set(rows.map(r=>r.i)).size,+count);
for(const r of rows){
 assert.ok(r.group==='hard'&&r.i>=0&&r.i<1000&&!r.error&&r.loaded);
 assert.equal(r.difficulty,Math.floor(r.i/2)%2?'expert':'hard');
}
for(const level of ['hard','expert','all']){
 const sample=rows.filter(r=>level==='all'||r.difficulty===level);
 const total=key=>sample.filter(r=>r[key]).length;
 const wins=id=>sample.filter(r=>r.winner===id).length;
 console.log('SUPPLY',JSON.stringify({level,n:sample.length,hunger:total('hunger'),debt:total('bankrupt'),
  caesar:wins('caesar'),senate:wins('senate'),peace:wins('peace'),open:wins('open'),
  saves:sample.reduce((n,r)=>n+r.checkpoints.length,0)}));
}
for(const row of rows){
 assert.equal(row.hunger,false,'negative food in campaign '+row.i);
 assert.equal(row.bankrupt,false,'unpaid expenses in campaign '+row.i);
 assert.ok(['caesar','senate','peace'].includes(row.winner),'unresolved campaign '+row.i);
}
