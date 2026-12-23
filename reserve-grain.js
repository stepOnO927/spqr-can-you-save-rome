import {nationalBudget} from './national-budget.js?v=20261224i';
import {campaignMonthsBetween} from './campaign-calendar.js';

// Emergency sales draw from existing public stores. They never convert the
// current harvest, which belongs to the grain commutation idea.
export function grainSalePlan(s,owner=s.player){
 const f=s.factions[owner];
 if(!s.grandMap||!f||owner==='rebels'||s.achievementState?.finalized)return null;
 const last=f.lastGrainSale;
 const age=last&&campaignMonthsBetween(last.year,last.month,s.year,s.month);
 if(last&&age===0){
  if(!Number.isInteger(last.income)||last.income<1||last.income>32||last.food!==2*last.income)return null;
  return {receipt:last};
 }
 if(!Number.isFinite(f.food)||!Number.isFinite(f.treasury)||f.treasury>=0)return null;
 // A concluded Roman war can leave fleet crews at sea on active pay.
 // The original sale receipt remains binding during demobilization.
 const end=s.civilWarOutcome;
 const elapsed=end&&campaignMonthsBetween(end.year,end.month,s.year,s.month);
 const rebuilding=end&&[end.winner,end.loser].includes(owner)&&elapsed!=null&&elapsed>=0&&elapsed<12;
 const wartime=s.wars.some(w=>w.includes(owner));
 if(!wartime&&(!rebuilding||f.food<90))return null;
 if(last&&age!=null&&age<12)return {remaining:12-age};
 const budget=nationalBudget(s,owner);
 if(!wartime&&budget.foodNet<0)return null;
 const reserve=45+6*Math.max(0,-budget.foodNet);
 const income=Math.min(32,Math.floor((f.food-reserve)/2));
 if(!Number.isFinite(income))return null;
 if(income<1)return {reserve};
 return {ok:true,reserve,income,food:income*2};
}

export function sellReserveGrain(s,owner=s.player){
 const quote=grainSalePlan(s,owner);
 if(!quote?.ok)return false;
 const f=s.factions[owner];
 f.food-=quote.food;
 f.treasury+=quote.income;
 f.lastGrainSale={year:s.year,month:s.month,food:quote.food,income:quote.income};
 return true;
}
