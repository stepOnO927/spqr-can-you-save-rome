import {caesarPlayerStrategy} from './roman-opening.mjs';
import {balance} from '../front.js';
import {writeFileSync} from 'node:fs';
const idx=Number(process.argv[2]);
Object.assign(balance,{shipping:idx&1?1.5:1.35,defence:1.03,veteran:[1.9,1.96,2.02,2.08][idx>>1&3],screen:idx&8?1.16:1.12});
const result={};
const entries=[];
for(const plan of ['guard','levy_guard','replenish_guard','replenish_levy_guard','push','push_levy','feint_guard','travel_guard']){
 const runs=Array.from({length:6},(_,i)=>caesarPlayerStrategy(i+1,plan));
 entries.push(...runs);
 console.log("SUPPLIED",plan,runs.filter(run=>{
  const last=run.trace.at(-1);
  return run.months===36&&!run.defeat&&last.regions>=1&&last.armies>=1&&last.treasury>=0&&last.food>=0;
 }).length);
 result[plan]=runs.map(run=>run.defeat||!run.trace.at(-1).armies?-run.months:run.months);
}
console.log('MATCHED',idx,JSON.stringify(result));
writeFileSync('matched-'+idx+'.json',JSON.stringify({balance,entries}));
