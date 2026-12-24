import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {campaignMonthIndex} from '../campaign-calendar.js';
import fs from 'node:fs';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const exec=promisify(execFile),seeds=[503,2027,29,211,49049,8191,12345,83,7321,9191,101,17,402,914,4109],queue=[];
for(const seed of seeds)queue.push(['sea',seed],['land',seed]);
for(const n of [15,12])for(let i=0;i<n;i++)queue.push([n===15?'fresh':'extra',Math.floor((i+.5)*4294967296/n)]);
queue.push(['extend',29]);
const expected=queue.slice();
const root=fileURLToPath(new URL('..',import.meta.url));
process.chdir(root);
fs.mkdirSync('outputs',{recursive:true});
const path='outputs/observer-audit.jsonl';

async function play(){
 while(queue.length){
  const [group,seed]=queue.shift(),sea=['sea','extend'].includes(group);
  const args=sea?['tools/natural-naval-contact-cohort.mjs','--months='+(group==='extend'?240:120),'--seed='+seed]:['tools/muster-budget-cohort.mjs','120',String(seed),'--long',...(group==='land'?[]:['--'+group])];
  const result=JSON.parse((await exec(process.execPath,args,{windowsHide:true})).stdout);
  fs.appendFileSync(path,JSON.stringify({group,...result})+'\n');
  if(!result.fullHorizon)console.log(group,seed,result.observedMonths,result.observerResult);
 }
}
const input=process.argv.find(arg=>arg.startsWith('--input='))?.slice(8);
if(!input){
 fs.writeFileSync(path,'');
 await Promise.all(Array.from({length:4},play));
}
const rows=fs.readFileSync(input||path,'utf8').trim().split(/\r?\n/).map(JSON.parse);
assert.equal(rows.length,expected.length);
const sinceStart=(year,month)=>campaignMonthIndex(year,month)-campaignMonthIndex(-49,1);
const csv=['sample,seed,requested,observed,lastYear,lastMonth,observer,romanOutcome,settlementMonth,battles,caesarActive,caesarReserved,wartimeDockedReserve,shortSortieBudget,disputedWaters,pirateThreat,caesarContactMonths,senateContactMonths'];
for(const [group,seed] of expected){
 const row=rows.find(r=>r.group===group&&r.seed===seed);
 assert.ok(row,group+' missing seed '+seed);
 const {requestedMonths,observedMonths,lastYear,lastMonth,terminal,observerResult,stats,civilWarOutcome:war}=row;
 assert.equal(requestedMonths,group==='extend'?240:120);
 assert.equal(observedMonths,sinceStart(lastYear,lastMonth));
 assert.ok(observedMonths>0&&observedMonths<=requestedMonths);
 assert.equal(row.fullHorizon,observedMonths===requestedMonths);
 assert.ok(row.fullHorizon||terminal);
 assert.equal(terminal,!!observerResult);
 const naval=group==='sea'||group==='extend';
 assert.equal(naval,!!stats);
 assert.equal(naval?row.months:row.n,observedMonths);
 const result=naval?war?.winner||'open':row.result;
 const settled=naval?(war?sinceStart(war.year,war.month):null):row.settlementMonth;
 if(group==='sea'){
  const pair=rows.find(r=>r.group==='land'&&r.seed===seed);
  assert.deepEqual([result,settled||null,observedMonths,observerResult],
   [pair.result,pair.settlementMonth||null,pair.observedMonths,pair.observerResult],'Reload comparison '+seed);
 }
 let detail=Array(9).fill('');
 if(naval){
  for(const a of [stats.caesar,stats.senate]){
   assert.ok(a.reportedEnemyMonths>=0&&a.reportedEnemyMonths<=observedMonths);
   assert.ok(a.shortSortieBudgetMonths<=a.wartimeReserveMonths&&a.wartimeReserveMonths<=a.combatReserveMonths);
  }
  const c=stats.caesar;
  detail=[row.navalBattles.length,c.combatFleetMonths,c.combatReserveMonths,c.wartimeReserveMonths,
   c.shortSortieBudgetMonths,c.fundedDisputedWaters,c.fundedPirateThreat,c.reportedEnemyMonths,stats.senate.reportedEnemyMonths];
  assert.ok(detail.every(Number.isSafeInteger));
 }
 csv.push([group,seed,requestedMonths,observedMonths,lastYear,lastMonth,observerResult||'ongoing',result,settled,...detail].join(','));
}
fs.writeFileSync('outputs/observer-audit.csv',csv.join('\n')+'\n');
console.log('Verified '+rows.length+' observations in outputs/observer-audit.csv');
