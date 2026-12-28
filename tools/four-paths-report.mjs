// Keep the 240-month comparison separate from observation of unfinished wars.
import {readFileSync,readdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const directory=process.argv[2]||'trials';
const samples=readdirSync(directory).filter(name=>/^paths-\d+\.jsonl$/.test(name))
 .flatMap(name=>readFileSync(directory+'/'+name,'utf8').trim().split('\n').map(JSON.parse))
 .sort((a,b)=>a.i-b.i);
assert.equal(samples.length,300);
samples.forEach(({i,mode,turn,wins},index)=>{
 assert.equal(i,index);
 assert.equal(mode,'normal');
 assert.ok(Number.isInteger(turn)&&turn>0&&turn<=480);
 assert.ok(wins.length||turn===480);
 assert.ok(wins.every(w=>[0,1,2,3].includes(w.path)));
});
for(const [from,to] of [[0,200],[200,300]]){
 for(const horizon of [240,480]){
  const counts=[0,0,0,0];let ties=0,open=0;
  for(const row of samples.slice(from,to)){
   if(row.turn>horizon||!row.wins.length)open++;
   else{counts[row.wins[0].path]++;if(row.wins.length>1)ties++}
  }
  console.log('FOUR_PATHS',JSON.stringify({from,to:to-1,horizon,counts,ties,open}));
 }
}
