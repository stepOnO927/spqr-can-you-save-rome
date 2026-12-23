import {nationalBudget} from './national-budget.js?v=20261215b';
// Shared by the human and AI treasuries. A dated receipt also locks repeat orders.
export function civicReliefPlan(s,owner=s.player){
 const f=s.factions[owner],cost=10,gain=3;
 const paid=f?.lastCivicRelief?.year===s.year&&f?.lastCivicRelief?.month===s.month;
 const reason=!f||s.achievementState?.finalized?'campaign':paid?'paid':
  f.stability>=45?'stable':f.treasury<cost?'funds':null;
 return {ok:!reason,reason,paid,cost,gain};
}

export function fundCivicRelief(s,owner=s.player){
 const plan=civicReliefPlan(s,owner);
 if(!plan.ok)return plan;
 const f=s.factions[owner];
 f.treasury-=plan.cost;
 f.stability+=plan.gain;
 f.lastCivicRelief={year:s.year,month:s.month,cost:plan.cost};
 return {...plan,treasury:f.treasury,stability:f.stability};
}

export function emergencyReleasePlan(s,owner=s.player,limited=false){
 const f=s.factions[owner],last=f?.lastEmergencyRelease;
 if(!s.grandMap||!f||s.achievementState?.finalized||!s.wars.some(w=>w.includes(owner)))return null;
 if(last?.year===s.year&&last.month===s.month)return {receipt:last,options:[]};
 if(f.treasury>=0||f.stability>=45)return null;
 const before=nationalBudget(s,owner);
 const options=[];
 for(const a of s.armies){
  if(a.owner!==owner||a.men<=1500||a.move||a.siege||a.reconPending||a.trainingRemaining)continue;
  const site=s.regions.find(r=>r.id===a.region);
  if(site?.owner!==owner||s.armies.some(b=>b.owner!==owner&&b.region===site.id&&b.men>0&&!b.move&&s.wars.some(w=>w.includes(owner)&&w.includes(b.owner))))continue;
  // A smaller discharge keeps at least 4,000 in the field. Both orders
  // consume the same monthly authorization and return no cash up front.
  const released=limited?Math.min(a.men-4000,1500):Math.min(a.men-1500,3000);
  if(released<=0)continue;
  const remaining=a.men-released;
  const armies=s.armies.map(b=>b===a?{...b,men:remaining}:b);
  const next=nationalBudget({...s,armies},owner);
  options.push({id:a.id,name:a.name,site:site.name,released,remaining,returned:Math.floor(released*.75),
   saving:next.projectedNet-before.projectedNet,net:next.projectedNet});
 }
 return {options};
}

export function emergencyRelease(s,armyId,owner=s.player,limited=false){
 const option=emergencyReleasePlan(s,owner,limited)?.options.find(o=>o.id===armyId);
 if(!option)return {ok:false};
 const f=s.factions[owner],unit=s.armies.find(a=>a.id===armyId&&a.owner===owner);
 unit.men=option.remaining;
 f.manpower+=option.returned;
 f.lastEmergencyRelease={year:s.year,month:s.month,released:option.released,returned:option.returned,armyId};
 return {ok:true,...option};
}
