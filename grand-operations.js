import {moraleAfterLoss} from './morale.js';
import {GRAND_ROUTES} from './grand-map-data.js?v=20261215j';
import {accessibleFleet,fleetCapacity,transportCrewReady,isPortBlockaded} from './naval.js?v=20261213';
import {activeEffects,localBuildingEffects} from './development.js?v=20261213';

const byId=s=>Object.fromEntries(s.regions.map(r=>[r.id,r]));
const OPENING_LIFT={caesar:1,senate:2,egypt:2,numidia:1,mauretania:1,armenia:0,parthia:0,galatia:0,bosporus:1,rebels:0};
export function navalCapacity(s,owner){const faction=s.factions[owner];if(!faction)return 0;return Math.max(0,faction.navalLift??OPENING_LIFT[owner]??0)+s.regions.filter(r=>r.owner===owner&&r.port&&(r.buildings||[]).includes('shipyard')).length}
export function availableNavalLift(s,owner,unitId){return navalCapacity(s,owner)-s.armies.filter(a=>a.owner===owner&&a.id!==unitId&&a.move?.sea).length}
export function canEmbark(s,unit,from,to){return !!(from?.port&&to?.port&&s.factions[unit.owner]?.treasury>=8&&(s.naval?accessibleFleet(s,unit.owner,from.id,unit.men):availableNavalLift(s,unit.owner,unit.id)>0))}
export function grandAdjacent(id){return GRAND_ROUTES.filter(r=>r[0]===id||r[1]===id).map(r=>({to:r[0]===id?r[1]:r[0],sea:r[2]==='sea',...r[3]}))}
export function embarkationBlock(s,unit,destination,isWar){
 const from=s.regions.find(r=>r.id===unit.region),to=s.regions.find(r=>r.id===destination);
 if(!from?.port||!to?.port||!grandAdjacent(from.id).some(edge=>edge.to===destination&&edge.sea)||to.owner!==unit.owner&&!isWar(s,unit.owner,to.owner))return null;
 if(s.factions[unit.owner]?.treasury<8)return {ok:false,reason:'transport',cost:8};
 if(!s.naval)return null;
 const docked=s.naval.fleets.filter(f=>f.owner===unit.owner&&f.port===from.id&&fleetCapacity(f,s)>0);
 const ready=docked.filter(f=>!f.reserve&&!f.mobilizing&&!f.order?.armyId&&transportCrewReady(f)&&f.hull>=40&&f.supply>=20);
 const available=Math.max(0,...ready.map(f=>fleetCapacity(f,s)));
 if(available>=unit.men)return null;
 if(!ready.length&&docked.length)return {ok:false,reason:'transport-fleet',required:unit.men,available:0};
 return {ok:false,reason:'transport-capacity',required:unit.men,available};
}
function riverDelay(edge,destination,origin){
 if(edge.sea||!edge.river)return 0;
 const bridges=[origin,destination].filter(site=>site?.buildings?.includes('bridge')).length;
 return Math.max(0,(edge.riverCount||1)-(edge.existingBridges||0)-bridges);
}
export function edgeMonths(edge,destination,origin=null,fieldMarch=0){
 const travel=Math.floor((edge.distance||0)/(edge.sea?270:180));
 const terrain=destination.terrain==='hills'||destination.terrain==='forest'?1:0;
 const pass=edge.pass?1:0;
 if(edge.sea){
  const shipyard=origin?Math.min(1,localBuildingEffects(origin).seaSpeed||0):0;
  return Math.max(1,2+travel+terrain+pass-shipyard);
 }
 const road=edge.road||origin?.buildings?.includes('road')||destination.buildings?.includes('road')?1:0;
 // A road cannot remove the crossing cost on an explicitly mapped game link.
 // Retain legacy travel estimates for inferred river tags without a named crossing.
 const overland=Math.max(edge.riverName?1:0,1+travel+terrain+pass-road);
 return Math.max(1,overland+riverDelay(edge,destination,origin)-Math.min(1,fieldMarch));
}
export function grandRoute(s,unit,destination,isWar){
 const regions=byId(s),start=unit.region;if(!regions[start]||!regions[destination])return null;
 const fieldMarch=activeEffects(s,unit.owner).march||0;
 // A real transport docks after a friendly landing. Track that convoy at its
 // landing harbor so a paid multi-leg crossing can be planned in one order.
 // A land march leaves it behind; the next leg is checked again on arrival.
 const key=(id,convoy)=>`${id}|${Number(convoy)}`,startKey=key(start,false);
 const distances=new Map([[startKey,0]]),previous=new Map(),queue=new Set([startKey]);let finalKey=null;
 while(queue.size){const currentKey=[...queue].sort((a,b)=>distances.get(a)-distances.get(b))[0];queue.delete(currentKey);
  const [current,flag]=currentKey.split('|'),convoyHere=flag==='1';if(current===destination){finalKey=currentKey;break}
  for(const edge of grandAdjacent(current)){const next=regions[edge.to];if(!next||next.owner!==unit.owner&&!isWar(s,unit.owner,next.owner))continue;
   if(edge.sea&&!canEmbark(s,unit,regions[current],next)&&!(convoyHere&&regions[current].owner===unit.owner&&regions[current].port&&next.port&&s.factions[unit.owner]?.treasury>=8))continue;
   // A fleet deliberately staged at the origin makes a direct port-to-port
   // voyage a valid tie with a land detour. Other sea legs keep their transfer
   // preference so pathfinding does not board a ship between every land hop.
   const directVoyage=edge.sea&&current===start&&next.id===destination;
   const nextKey=key(next.id,edge.sea&&next.owner===unit.owner),cost=distances.get(currentKey)+edgeMonths(edge,next,regions[current],fieldMarch)+(next.owner!==unit.owner?1:0)+(edge.sea&&!directVoyage?1:0),old=distances.get(nextKey);
   if(old==null||cost<old){distances.set(nextKey,cost);previous.set(nextKey,{from:currentKey,edge});queue.add(nextKey)}
  }
 }
 if(!finalKey||!previous.has(finalKey))return null;
 const path=[];let nodeKey=finalKey;while(nodeKey!==startKey){const entry=previous.get(nodeKey),node=nodeKey.split('|')[0],from=entry.from.split('|')[0];path.unshift({id:node,sea:entry.edge.sea,months:edgeMonths(entry.edge,regions[node],regions[from],fieldMarch),distance:entry.edge.distance,road:entry.edge.road,river:entry.edge.river,riverName:entry.edge.riverName,...(entry.edge.river?{riverCount:entry.edge.riverCount||1,...(entry.edge.existingBridges?{existingBridges:entry.edge.existingBridges}:{}),riverDelay:riverDelay(entry.edge,regions[node],regions[from])}:{}),mountain:entry.edge.mountain,pass:entry.edge.pass,...(entry.edge.ancientRiverApproach?{ancientRiverApproach:entry.edge.ancientRiverApproach}:{})});nodeKey=entry.from}
 const seaLegs=path.filter(step=>step.sea).length;
 return {path,months:path.reduce((n,x)=>n+x.months,0),sea:seaLegs>0,seaLegs,transportCost:seaLegs*8,supplyConcern:path.some(x=>regions[x.id].supply<7),hostile:path.some(x=>regions[x.id].owner!==unit.owner)};
}
// A rural store anchors supply only while it holds real grain. Towns and
// functioning ports retain their separate distribution roles.
export function supplySources(s,owner,established=false){return s.regions.filter(r=>r.owner===owner&&(
 r.terrain==='urban'||((r.buildings||[]).some(x=>['granary','supply-depot'].includes(x))&&Number(r.grainReserve)>0)||
 r.port&&(!established||r.food>=.6)||
 // Smaller inland commands recruit and provision at their home theater.
 // They still need local production and national reserves for an established line.
 r.id===owner&&(!established||r.food>=.6&&s.factions[owner]?.food>=0)
))}
export function supplyNetwork(s,owner,established=false){
 const regions=byId(s),sources=supplySources(s,owner,established);
 const distance=new Map(sources.map(r=>[r.id,0])),queue=new Set(sources.map(r=>r.id));
 while(queue.size){const id=[...queue].sort((a,b)=>distance.get(a)-distance.get(b))[0];queue.delete(id);for(const edge of grandAdjacent(id)){const next=regions[edge.to];if(!next||next.owner!==owner||edge.sea)continue;const cost=distance.get(id)+(edge.road?.8:1)+(edge.mountain?.8:0);if(cost<(distance.get(next.id)??Infinity)){distance.set(next.id,cost);queue.add(next.id)}}}
 if(established)for(const [port,store] of Object.entries(s.naval?.provisions||{})){
  if(store.owner!==owner||store.food<=0||regions[port]?.owner!==owner)continue;
  const steps=new Map([[port,0]]),frontier=[port];
  while(frontier.length){const id=frontier.shift(),depth=steps.get(id);distance.set(id,Math.min(distance.get(id)??Infinity,depth));if(depth>=3)continue;
   for(const edge of grandAdjacent(id)){const next=regions[edge.to];if(edge.sea||next?.owner!==owner||steps.has(next.id))continue;steps.set(next.id,depth+1);frontier.push(next.id)}
  }
 }
 if(established)for(const [depot,store] of Object.entries(s.naval?.inlandProvisions||{})){
  if(store.owner!==owner||store.food<=0||regions[depot]?.owner!==owner)continue;
  distance.set(depot,Math.min(distance.get(depot)??Infinity,0));
  for(const edge of grandAdjacent(depot)){const next=regions[edge.to];if(!edge.sea&&next?.owner===owner)distance.set(next.id,Math.min(distance.get(next.id)??Infinity,1))}
 }
 return distance;
}
export function supplyBottlenecks(s,owner){
 const owned=s.regions.filter(r=>r.owner===owner),sources=supplySources(s,owner);
 const connected=supplyNetwork(s,owner),positions=new Set(s.armies.filter(a=>a.owner===owner&&a.men>0&&!a.move?.sea&&connected.has(a.region)).map(a=>a.region));
 const vital=new Set();if(!sources.length||!positions.size)return vital;
 const regions=byId(s);
 for(const candidate of owned){
  const seen=new Set(sources.map(r=>r.id).filter(id=>id!==candidate.id)),queue=[...seen];
  while(queue.length){const id=queue.shift();for(const edge of grandAdjacent(id)){const next=regions[edge.to];if(next?.owner!==owner||next.id===candidate.id||seen.has(next.id)||edge.sea)continue;seen.add(next.id);queue.push(next.id)}}
  if([...positions].some(id=>id!==candidate.id&&!seen.has(id)))vital.add(candidate.id);
 }
 return vital;
}
export function armySupply(s,unit){if(!s.grandMap)return 1;
 // An embarked army is physically aboard its assigned fleet. The region field
 // records its last land position, which may have changed hands meanwhile.
 if(unit.move?.sea){const convoy=s.naval?.fleets.find(f=>f.id===unit.move.transportFleetId&&f.owner===unit.owner);return convoy?Math.max(0,Math.min(1,convoy.supply/100)):0}
 const site=s.regions.find(r=>r.id===unit.region);if(!site)return 0;const network=supplyNetwork(s,unit.owner);let distance=network.get(site.id);if(distance==null&&unit.siege)distance=Math.min(...grandAdjacent(site.id).filter(e=>!e.sea).map(e=>network.get(e.to)).filter(Number.isFinite).map(x=>x+1),Infinity);
 let base=!Number.isFinite(distance)?site.food>=1?.36:.18:Math.max(.38,Math.min(1,1-distance*.075+(site.food>=1?.08:0)+((site.buildings||[]).includes('supply-depot')&&Number(site.grainReserve)>0?.2:0)));
 const established=supplyNetwork(s,unit.owner,true);
 if(!established.has(site.id)&&!(unit.siege&&grandAdjacent(site.id).some(e=>!e.sea&&established.has(e.to))))base=Math.min(base,.68);
 if(site.owner===unit.owner&&site.culture==='armenia'&&site.terrain==='hills'&&Number.isFinite(distance))base=Math.min(1,base+(activeEffects(s,unit.owner).armenianHighlandSupply||0));
 const blockaded=site.port&&isPortBlockaded(s,site.id);
 return blockaded?Math.max(.18,Math.round(base*.7*100)/100):base;
}
export function encircled(s,unit){if(!s.grandMap||unit.move?.sea)return false;const network=supplyNetwork(s,unit.owner);if(network.has(unit.region))return false;return !grandAdjacent(unit.region).some(e=>{const r=s.regions.find(x=>x.id===e.to);return !e.sea&&r?.owner===unit.owner&&network.has(r.id)})}
export function advanceOperationalState(s){if(!s.grandMap)return;for(const unit of s.armies){if(unit.men<=0)continue;if(unit.stance==='hold'&&!unit.move)unit.prepared=Math.min(3,(unit.prepared||0)+1);else if(unit.move)unit.prepared=0;
  unit.encircled=encircled(s,unit);const supply=armySupply(s,unit);unit.operationalSupply=supply;
  // Naval combat, fleet stores and national food already resolve at sea.
  // Do not apply land-route isolation losses to a unit still on its convoy.
  if(unit.move?.sea)continue;
  if(supply<.5){unit.men=Math.max(0,unit.men-Math.max(1,Math.round(unit.men*(unit.encircled?.06:.02))));unit.morale=moraleAfterLoss(unit.morale,(unit.encircled?5:2),15)}
 }}
export function holdPosition(s,armyId){const unit=s.armies.find(a=>a.id===armyId);if(!s.grandMap||!unit||unit.owner!==s.player||unit.move||unit.siege||unit.reconPending||unit.trainingRemaining)return {ok:false,reason:'unavailable'};if(unit.stance==='hold')return {ok:true};unit.stance='hold';unit.prepared=0;return {ok:true}}
export function strategicRetreat(s,armyId,to,actor=s.player){
 const unit=s.armies.find(a=>a.id===armyId),target=s.regions.find(r=>r.id===to);
 if(!s.grandMap||!unit||unit.owner!==actor||unit.men<=0||unit.move||unit.siege||unit.reconPending||unit.trainingRemaining||!target||target.owner!==unit.owner||!grandAdjacent(unit.region).some(e=>e.to===to&&!e.sea))return {ok:false,reason:'route'};
 if(unit.lastStrategicRetreat?.year===s.year&&unit.lastStrategicRetreat.month===s.month)return {ok:false,reason:'already-retreated'};
 const stillCutOff=encircled(s,{...unit,region:to}),priorMorale=unit.morale;
 unit.region=to;unit.stance=null;unit.prepared=0;unit.morale=moraleAfterLoss(priorMorale,stillCutOff?8:4,15);
 unit.lastStrategicRetreat={year:s.year,month:s.month};
 return {ok:true,moraleCost:priorMorale-unit.morale,stillCutOff};
}
export function flankFactor(s,attacker,target){if(!s.grandMap||!attacker.coordinated||!grandAdjacent(attacker.region).some(e=>e.to===target.id&&!e.sea))return 1;const directions=new Set(s.armies.filter(a=>a.owner===attacker.owner&&a.id!==attacker.id&&a.region!==attacker.region&&a.men>=1000&&!a.move&&armySupply(s,a)>=.5&&grandAdjacent(a.region).some(e=>e.to===target.id&&!e.sea)).map(a=>a.region));return 1+Math.min(.12,directions.size*.06)}
