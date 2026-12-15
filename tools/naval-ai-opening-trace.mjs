// Read-only ordinary-resource opening trace for both Roman naval AIs.
import {newGrandGame,tick,nationalBudget} from '../engine.js';
import {reportedHostileFleets,isPortBlockaded} from '../naval.js';

const seed=Number(process.argv.find(arg=>arg.startsWith('--seed='))?.slice(7)??29);
const months=Number(process.argv.find(arg=>arg.startsWith('--months='))?.slice(9)??36);
if(!Number.isInteger(seed)||!Number.isInteger(months)||months<1||months>120)throw Error('Use --seed=N and --months=1..120');
const s=newGrandGame('parthia');s.seed=seed;
for(let month=0;month<=months;month++){
 const courts=Object.fromEntries(['senate','caesar'].map(owner=>{
  const f=s.naval.fleets.find(fleet=>fleet.id===`${owner}-adriatic`),budget=nationalBudget(s,owner),reports=reportedHostileFleets(s,owner);
  return [owner,{treasury:s.factions[owner].treasury,net:budget.projectedNet,land:s.regions.filter(r=>r.owner===owner).length,hostileReports:reports.map(r=>({zone:r.zone,year:r.year,month:r.month,range:r.warshipRange})),fleet:f&&{port:f.port,zone:f.zone,reserve:!!f.reserve,mobilizing:f.mobilizing||0,order:f.order?.kind||null,target:f.order?.target||null,supply:f.supply,hull:f.hull,ships:f.ships},homeBlockaded:!!f?.port&&isPortBlockaded(s,f.port)}];
 }));
 console.log(JSON.stringify({seed,month,year:s.year,calendarMonth:s.month,war:s.wars.some(w=>w.includes('senate')&&w.includes('caesar')),courts,battles:s.naval.reports.filter(r=>r.kind==='battle').length}));
 if(month<months)tick(s);
}
