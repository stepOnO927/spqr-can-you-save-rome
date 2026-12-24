import {advanceObservedMonth,observationEnd} from './observed-month.mjs';
import {newGrandGame,upgradeSave,nationalBudget} from '../engine.js';
const months=Number(process.argv[2]||24);
// Separate starts from the original regression set. Space initial states
// across the unsigned 32-bit range and stop at settlement unless --long.
const fresh=process.argv.includes('--fresh'),extra=process.argv.includes('--extra');
if(extra&&fresh)throw Error('Select only one additional cohort');
const spacing=extra?12:15;
const seeds=(extra||fresh)?Array.from({length:spacing},(_,i)=>Math.floor((i+.5)*4294967296/spacing)):[503,2027,29,211,49049,8191,12345,83,7321,9191,101,17,402,914,4109];
const seedFilter=['--long','--fresh','--extra'].includes(process.argv[3])?undefined:Number(process.argv[3]);
if(!Number.isInteger(months)||months<1||months>360||process.argv[3]&&seedFilter!==undefined&&!seeds.includes(seedFilter))throw Error('Use months 1-360 and optionally a cohort seed, --long, --fresh or --extra');
for(const seed of seeds){
 if(seedFilter&&seed!==seedFilter)continue;
 let s=newGrandGame('parthia');s.seed=seed;
 const stats={};
 for(const owner of ['senate','caesar'])stats[owner]={grainSales:0,shortages:0,minCash:Infinity,minStability:Infinity,warTaxMonths:0,lowCash:0,debt:0,doubleOrders:0,unfunded:0,embarked:0};
 let n=0,settlementMonth=null;
 const long=process.argv.includes('--long');
 while(n<months&&(long||!s.civilWarOutcome)){
  if(!advanceObservedMonth(s))break;
  n++;
  // A quicker defeat can lower debt merely by shortening the war.
  if(s.civilWarOutcome&&settlementMonth===null)settlementMonth=n;
  if(n%6===0)s=upgradeSave(JSON.parse(JSON.stringify(s)));
  for(const [owner,row] of Object.entries(stats)){
   const units=s.armies.filter(a=>a.owner===owner);
   const cash=s.factions[owner].treasury;
   const orders=units.filter(a=>a.reconPending?.kind==='reinforce').length;
   const sale=s.factions[owner].lastGrainSale;
   row.grainSales+=Number(sale?.year===s.year&&sale.month===s.month);
   row.shortages+=Number(!!s.factions[owner].lastFoodShortage);
   row.minCash=Math.min(row.minCash,cash);
   row.minStability=Math.min(row.minStability,s.factions[owner].stability);
   row.warTaxMonths+=Number(s.factions[owner].aiWarTax===true);
   row.lowCash+=Number(cash<24);
   row.debt+=Number(cash<0);
   row.doubleOrders+=Number(orders>=2);
   row.embarked+=Number(units.some(a=>a.move?.sea));
   if(orders){
    const forecast={...s,armies:[...s.armies,{owner,men:3000*orders}]};
    row.unfunded+=Number(cash+6*nationalBudget(forecast,owner).projectedNet<0);
   }
  }
 }
 console.log(JSON.stringify({seed,n,...observationEnd(s,months,n),settlementMonth,result:s.civilWarOutcome?.winner||'open',...stats}));
}
