// Same-seed, already-equipped policy comparison. Measures cargo that actually
// reaches Senate ports, rather than only the planned loading preview.
import assert from 'node:assert/strict';
import {newGrandGame,tick,upgradeSave} from '../engine.js';
import {merchantShipmentCapacity} from '../naval.js';

const seeds=(process.env.SPQR_DELIVERY_SEEDS||'101,503,2027').split(',').map(Number);
const months=Number(process.env.SPQR_DELIVERY_MONTHS||120);
const stacked=process.env.SPQR_DELIVERY_STACKED!=='0';
assert.ok(seeds.length&&seeds.every(Number.isFinite)&&Number.isInteger(months)&&months>=1&&months<=360);

function run(seed,exchange){
 let s=newGrandGame('senate');s.seed=seed;
 const d=s.development.senate;
 for(const [category,id] of [...(stacked?[['government','maritime-administration'],['diplomacy','commercial-treaties']]:[]),...(exchange?[['culture','maritime-cultural-exchange']]:[])]){
  assert.ok(d.slots[category]?.length,`${category} has no slot`);
  if(!d.knownIdeas.includes(id))d.knownIdeas.push(id);
  d.slots[category][0]=id;
 }
 const delivered={amount:0,shipments:0,byRoute:{}},reasons={},snapshots=[];
 let activeMonths=0;
 for(let month=1;month<=months;month++){
  const before=s.year*12+s.month;
  tick(s);
  if(s.year*12+s.month===before)break;
  activeMonths++;
  for(const route of s.naval.routes){
   const destination=s.regions.find(r=>r.id===route.to);
   if(destination?.owner!=='senate')continue;
   const last=route.last;
   if(last?.year===s.year&&last.month===s.month)reasons[last.reason]=(reasons[last.reason]||0)+1;
   const arrived=route.lastDelivered;
   if(arrived?.year!==s.year||arrived.month!==s.month||arrived.amount<=0)continue;
   delivered.amount+=arrived.amount;delivered.shipments++;
   const row=delivered.byRoute[route.id]||={amount:0,shipments:0};
   row.amount+=arrived.amount;row.shipments++;
  }
  if(month%12===0)snapshots.push({month,land:s.regions.filter(r=>r.owner==='senate').length,treasury:s.factions.senate.treasury,stability:s.factions.senate.stability,food:s.factions.senate.food,delivered:delivered.amount,seaRoutes:s.naval.routes.filter(r=>s.regions.find(t=>t.id===r.to)?.owner==='senate'&&merchantShipmentCapacity(s,r)>0).length});
  if(month%24===0)s=upgradeSave(structuredClone(s));
 }
 return {seed,exchange,stacked,activeMonths,delivered,reasons,snapshots};
}

for(const seed of seeds){
 const control=run(seed,false),policy=run(seed,true);
 assert.equal(control.activeMonths,months,`seed ${seed}: control ended early`);
 assert.equal(policy.activeMonths,months,`seed ${seed}: policy ended early`);
 console.log(JSON.stringify({seed,stacked,control,policy,delta:{delivered:policy.delivered.amount-control.delivered.amount,shipments:policy.delivered.shipments-control.delivered.shipments,treasury:policy.snapshots.at(-1).treasury-control.snapshots.at(-1).treasury,stability:policy.snapshots.at(-1).stability-control.snapshots.at(-1).stability}}));
}
