import {advanceObservedMonth,observationEnd} from './observed-month.mjs';
import {newGrandGame,upgradeSave,nationalBudget,isWar} from '../engine.js';

import {grandAdjacent,canEmbark} from '../grand-operations.js';
import {reportedTransportDanger,fleetCapacity,fleetUpkeepDue,maritimeReportAge,portZone} from '../naval.js';
// Classify by the first binding constraint. Short land approaches are a
// separate measure and can overlap any of the fleet categories.
function blockedLift(state,owner,army,targets,item){
 const capable=state.naval.fleets.filter(f=>f.owner===owner&&fleetCapacity(f,state)>=army.men);
 const active=capable.filter(f=>!f.reserve&&!f.mobilizing);
 const local=active.filter(f=>f.port===army.region);
 const key=!capable.length?'capacity':!active.length?'reserve':local.length?'localUnavailable':
  active.some(f=>f.order?.kind==='return'&&f.order.targetPort===army.region)?'inbound':'elsewhere';
 item.liftReasons[key]++;
 if(key==='reserve'){
  // Upper bound only. A paid refit also needs a safe route, crew and an
  // actual field mission. These are month-end snapshots, not AI decisions.
  const budget=nationalBudget(state,owner),counts=item.reserveFinance;
  if(state.factions[owner].treasury<41)counts.belowCashFloor++;
  else if(budget.projectedNet<=0)counts.noSurplus++;
  else counts.cashAndSurplus++;
 }
 const sites=new Map(state.regions.map(r=>[r.id,r.owner]));
 const seen=new Set([army.region]),queue=[[army.region,0]];
 for(const [here,steps] of queue){
  if(targets.some(t=>t.id===here)){item.shortLandMonths++;break}
  if(steps>=5)continue;
  for(const {sea,to} of grandAdjacent(here)){
   if(sea||seen.has(to)||sites.get(to)!==owner&&!isWar(state,owner,sites.get(to)))continue;
   seen.add(to);queue.push([to,steps+1]);
  }
 }
}
// End-of-month opportunities, not a reconstruction of decisions made earlier
// in the turn. Count a command once even when several beaches are available.
function observePorts(state,owner,item){
 if(!state.wars.some(w=>w.includes(owner)))return;
 for(const a of state.armies){
  if(a.owner!==owner||a.men<1200||a.move||a.siege||a.reconPending||a.trainingRemaining||a.aiGarrisonRegion===a.region)continue;
  const from=state.regions.find(r=>r.id===a.region);
  if(!from?.port||from.owner!==owner)continue;
  item.readyPortMonths++;
  const targets=grandAdjacent(from.id).filter(e=>e.sea).map(e=>state.regions.find(r=>r.id===e.to)).filter(r=>r?.port&&isWar(state,owner,r.owner));
  if(!targets.length)continue;
  item.hostileCoastMonths++;
  if(state.factions[owner].treasury<8){item.cashBlocked++;continue}
  if(!targets.some(r=>canEmbark(state,a,from,r))){item.liftBlocked++;blockedLift(state,owner,a,targets,item);continue}
  if(targets.every(r=>reportedTransportDanger(state,a,r))){item.dangerBlocked++;continue}
  item.openLandingMonths++;
 }
}

// Ordinary-resource AI-versus-AI futures: observe orders and finances without
// changing either court's rules, ships, treasury or available information.
const seeds=[29,503,2027,211,49049,8191,12345,83,7321,9191,101,17,402,914,4109];
const months=Number(process.argv.find(arg=>arg.startsWith('--months='))?.slice(9)??120);
const count=Number(process.argv.find(arg=>arg.startsWith('--count='))?.slice(8)??seeds.length);
if(!Number.isInteger(months)||months<12||months>360||!Number.isInteger(count)||count<1||count>seeds.length)throw Error('Use --months=12..360 and --count=1..15');
const requestedSeed=process.argv.find(arg=>arg.startsWith('--seed='));
const selectedSeeds=requestedSeed?[Number(requestedSeed.slice(7))]:seeds.slice(0,count);
if(selectedSeeds.some(seed=>!seeds.includes(seed)))throw Error('Unknown cohort seed');
for(const seed of selectedSeeds){
 let state=newGrandGame('parthia');state.seed=seed;
 const owners=['senate','caesar'];
 const stats=Object.fromEntries(owners.map(owner=>[owner,{readyPortMonths:0,hostileCoastMonths:0,cashBlocked:0,liftBlocked:0,reserveFinance:{belowCashFloor:0,noSurplus:0,cashAndSurplus:0},liftReasons:{capacity:0,reserve:0,localUnavailable:0,inbound:0,elsewhere:0},shortLandMonths:0,dangerBlocked:0,openLandingMonths:0,combatFleetMonths:0,combatReserveMonths:0,merchantFleetMonths:0,transportStarts:0,armySeaMonths:0,warMonths:0,negativeCashMonths:0,treasuryMin:Infinity,treasuryMax:-Infinity,reportedEnemyMonths:0,wartimeReserveMonths:0,shortSortieBudgetMonths:0,fundedDisputedWaters:0,fundedPirateThreat:0,orders:{},shipsAtEnd:0}]));
 const priorOrder=new Map(),seenReports=new Set();
 const navalBattles=[],transportDisruptions=[],caesarActive=[];let sameZoneWarMonths=0;
 let elapsed=0;
 for(let month=1;month<=months;month++){
  if(!advanceObservedMonth(state))break;
  elapsed++;
  if(month%24===0)state=upgradeSave(structuredClone(state));
  for(const owner of owners){
   const item=stats[owner],court=state.factions[owner],budget=nationalBudget(state,owner),fleets=state.naval.fleets.filter(f=>f.owner===owner&&Object.values(f.ships||{}).some(n=>n>0));
   const combatFleets=fleets.filter(f=>(f.ships.light||0)+(f.ships.trireme||0)+(f.ships.quadrireme||0)+(f.ships.quinquereme||0)>0);
   item.combatFleetMonths+=combatFleets.filter(f=>!f.reserve&&!f.mobilizing).length;
   item.combatReserveMonths+=combatFleets.filter(f=>f.reserve).length;
   item.merchantFleetMonths+=fleets.filter(f=>!combatFleets.includes(f)&&!f.reserve).length;
   item.armySeaMonths+=state.armies.filter(a=>a.owner===owner&&a.move?.sea).length;
   item.warMonths+=Number(state.wars.some(w=>w.includes(owner)));
   item.negativeCashMonths+=Number(budget.projectedNet<0);
   item.treasuryMin=Math.min(item.treasuryMin,court.treasury);item.treasuryMax=Math.max(item.treasuryMax,court.treasury);
   const hostile=id=>id!==owner&&state.wars.some(w=>w.includes(owner)&&w.includes(id));
   const contacts=Object.values(state.naval.intel?.[owner]||{}).filter(report=>hostile(report.owner)&&maritimeReportAge(state,report)<=4);
   item.reportedEnemyMonths+=Number(contacts.length>0);
   // Count fleet-months. A two-month refit and two active months for a
   // local search and return leave funds for one levy. No future income
   // beyond the current forecast, tactical readiness or demand is assumed.
   if(state.wars.some(w=>w.includes(owner)))for(const fleet of combatFleets){
    if(!fleet.reserve||!fleet.port||fleet.mobilizing)continue;
    item.wartimeReserveMonths++;
    const active=budget.projectedNet+fleetUpkeepDue(fleet)-fleetUpkeepDue({...fleet,reserve:false});
    const cost=6+24+2*Math.max(0,-budget.projectedNet)+2*Math.max(0,-active);
    if(court.treasury<cost||court.food<2+4*Math.max(0,-budget.foodNet))continue;
    item.shortSortieBudgetMonths++;
    if(state.regions.some(r=>r.port&&hostile(r.owner)&&portZone(r.id)===fleet.zone))item.fundedDisputedWaters++;
    if(state.naval.pirates.some(p=>p.zone===fleet.zone&&p.pressure>18))item.fundedPirateThreat++;
   }
   observePorts(state,owner,item);
   for(const fleet of combatFleets){
    const kind=fleet.order?.kind||'idle';item.orders[kind]=(item.orders[kind]||0)+1;
   }
   for(const fleet of fleets){
    const kind=fleet.order?.kind||'idle';
    if(kind==='transport'&&priorOrder.get(fleet.id)!=='transport')item.transportStarts++;
    priorOrder.set(fleet.id,kind);
   }
  }
  const active=owner=>state.naval.fleets.filter(f=>f.owner===owner&&!f.port&&!f.reserve&&!f.mobilizing&&(f.ships.light||0)+(f.ships.trireme||0)+(f.ships.quadrireme||0)+(f.ships.quinquereme||0)>0);
  const senateActive=active('senate'),caesarNow=active('caesar');
  if(state.wars.some(w=>w.includes('senate')&&w.includes('caesar'))&&caesarNow.some(f=>senateActive.some(other=>other.zone===f.zone)))sameZoneWarMonths++;
  for(const fleet of caesarNow)caesarActive.push({month,zone:fleet.zone,order:fleet.order?.kind||'idle',supply:fleet.supply,treasury:state.factions.caesar.treasury,net:nationalBudget(state,'caesar').projectedNet,senateZones:senateActive.map(other=>other.zone)});
  for(const report of state.naval.reports){
   if(seenReports.has(report.id))continue;seenReports.add(report.id);
   if(report.kind==='battle'){
    navalBattles.push({month,zone:report.zone,participants:report.participants,winner:report.winner});
    for(const [fleetId,outcome] of Object.entries(report.transportDisruptions||{}))transportDisruptions.push({month,reportId:report.id,fleetId,...outcome});
   }
  }
 }
 for(const owner of owners){
  const item=stats[owner];item.treasury=state.factions[owner].treasury;item.net=nationalBudget(state,owner).projectedNet;
  item.land=state.regions.filter(r=>r.owner===owner).length;
  item.shipsAtEnd=state.naval.fleets.filter(f=>f.owner===owner).reduce((sum,f)=>sum+Object.values(f.ships||{}).reduce((a,b)=>a+b,0),0);
 }
 console.log(JSON.stringify({seed,months:elapsed,...observationEnd(state,months,elapsed),stats,sameZoneWarMonths,caesarActive,navalBattles,transportDisruptions,civilWarOutcome:state.civilWarOutcome||null,caesarArmies:state.armies.filter(a=>a.owner==='caesar').map(a=>({id:a.id,men:a.men,region:a.region,move:a.move?.to})),caesarFleets:state.naval.fleets.filter(f=>f.owner==='caesar').map(f=>({id:f.id,zone:f.zone,port:f.port,reserve:f.reserve,supply:f.supply,order:f.order?.kind})),caesarWars:state.wars.filter(w=>w.includes('caesar'))}));
}
