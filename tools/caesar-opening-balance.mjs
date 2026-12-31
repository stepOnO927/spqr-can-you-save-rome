import assert from 'node:assert/strict';
import {emergencyRelease,emergencyReleasePlan} from '../civic-relief.js';
import {newGrandGame,collectEmergencyProvisions,nationalBudget,reserveFleet,moveArmy,adjacent,previewMarch,region,setTax,upgradeSave,diplomacy,seizeAerarium} from '../engine.js';
import {requestReinforcements} from '../reconnaissance.js';
import {advanceObservedMonth} from './observed-month.mjs';

// Only use public control, own units and legal order previews. Keep playing
// through the full horizon if a surviving command settles the civil war.
const horizon=Number(process.env.SPQR_MONTHS||120);
assert.ok([120,144].includes(horizon));
const paired=process.argv.includes('--paired');
for(const seed of paired?[17,401,2027]:[101,503])for(const faction of paired?['caesar','senate']:['caesar']){
 const rival=faction==='caesar'?'senate':'caesar';
 const goal=faction==='caesar'?'roma':'cisalpine';
 const leader=faction==='caesar'?'xiii':'pompey';
 let s=newGrandGame(faction);
 s.seed=seed;
 const orders={reinforcements:0,marches:0,reloads:0,releases:0};
 assert.ok(reserveFleet(s,faction,faction+'-adriatic').ok);
 assert.ok(setTax(s,faction,'high'));
 let won=null,debt=0,months=0;
 for(let month=1;month<=horizon&&!s.achievementState?.finalized;month++){
  const captured=region(s,goal).owner===faction;
  if(captured&&!s.campaignOutcome){
   if(faction==='caesar')seizeAerarium(s);
   diplomacy(s,faction,rival,'settlement');
  }
  if(s.campaignOutcome?.winner===faction&&!won){
   won=months;
  }
  if(won){
   const b=nationalBudget(s,faction),f=s.factions[faction];
   if(f.food<18&&b.foodNet<0)collectEmergencyProvisions(s,faction);
   if(f.tax==='high'&&b.projectedNet>=4)setTax(s,faction,'normal');
   const release=emergencyReleasePlan(s)?.options.sort((a,b)=>b.saving-a.saving)[0];
   if(release&&emergencyRelease(s,release.id).ok)orders.releases++;
  }
  if(!s.campaignOutcome)for(const unit of s.armies.filter(a=>a.owner===faction&&!a.move&&!a.reconPending&&!a.siege)){
   if(month<=2&&requestReinforcements(s,unit.id).ok){orders.reinforcements++;continue}
   const id=unit.id===leader&&!captured?goal:adjacent(unit.region,s).find(l=>region(s,l.to)?.owner===rival&&previewMarch(s,unit.id,l.to).ok)?.to;
   if(id&&moveArmy(s,unit.id,id).ok)orders.marches++;
  }
  if(!advanceObservedMonth(s))break;
  months++;
  if(s.factions[faction].treasury<0)debt++;
  if([15,21,53,64,120,144].includes(month)){
   const f=s.factions[faction],b=nationalBudget(s,faction);
   console.log(JSON.stringify({seed,faction,month,cash:f.treasury,food:f.food,stability:f.stability,net:b.projectedNet,grain:b.foodNet,remaining:b.peace,rome:region(s,'roma').owner,tax:f.tax}));
  }
  if(month%12===0){
   const cash=s.factions[faction].treasury;
   s=upgradeSave(JSON.parse(JSON.stringify(s)));
   assert.equal(s.factions[faction].treasury,cash);
   orders.reloads++;
  }
 }
 console.log(JSON.stringify({seed,faction,months,won,orders,debt,cash:s.factions[faction].treasury,food:s.factions[faction].food,winner:s.campaignOutcome?.winner,kind:s.campaignOutcome?.kind,result:s.achievementState?.result}));
}
