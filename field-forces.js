import {assignFictionalFieldCommander} from './dynasties.js?v=world-main-merge-1';
import {planControlled} from './battle-plans.js?v=world-main-merge-1';
import {MARCH_CONFIG} from './march-geography.js';

// Keep both command identities when transferring forces. Only an explicit
// full transfer disbands the donor. An in-flight convoy stays with its unit.
export function canRestructure(s,unit){return canRestructureFor(s,unit,s.player)}
function canRestructureFor(s,unit,actor){
 return !!unit && unit.owner===actor && !s.defeat && unit.men>0 &&
  !unit.move && !unit.siege && !unit.reorg && !unit.training &&
  !['active','paused'].includes(unit.expedition?.status) &&
  !planControlled(s,unit.id);
}
export function staffLimit(s,actor=s.player){
 const staff=actor===s.player?s.fieldStaff:s.world?.fieldStaffByCourt?.[actor];
 const own=s.armies.filter(a=>a.owner===actor&&a.men>0);
 const cap=Math.max(2,Math.min(8,Math.floor(own.reduce((n,a)=>n+a.men,0)/3000)));
 return {cap,used:own.filter(a=>a.detachment).length,raised:staff?.period===s.year*12+s.month?staff.raised:0};
}
export function restructure(s,sourceId,count,targetId=null){
 return restructureFor(s,s.player,sourceId,count,targetId);
}
export function detachForCourt(s,actor,sourceId,count){
 return restructureFor(s,actor,sourceId,count,null);
}
function committedCargo(source){
 return [source.landSupplyCargo,source.seaSupplyCargo].some(c=>c?.stockFood>0||c?.shipments?.length>0);
}
// When two equipped units pool their baggage at home, stow the excess
// as land cargo. One pack unit costs one food. Never turn an unissued
// allowance or an existing single unit's surplus into extra cargo.
function jointCargo(s,source,target){
 if(!(source.provisions>0&&target.provisions>0)||
    s.regions.find(r=>r.id===target.region)?.owner!==target.owner)return 0;
 const cap=Math.ceil((source.men+target.men)/1000*MARCH_CONFIG.provisionCapacityPerThousand);
 const extra=Math.max(0,Math.min(source.provisions,target.provisions,source.provisions+target.provisions-cap));
 const cargo=target.landSupplyCargo;
 const committed=(cargo?.stockFood||0)+(cargo?.shipments||[]).reduce((n,item)=>n+item.food,0);
 return committed+extra<=100?extra:null;
}
// Use the same transfer as a manual consolidation. The commander may
// reject the resulting force before any provisions or troops are moved.
export function combineForAttack(s,actor,target,reserved,accept){
 if(target.owner!==actor||!s.armies.includes(target)||target.move||target.siege||target.reorg||!(target.men>0))return null;
 const limit=Math.min(15000,(s.regions.find(r=>r.id===target.region)?.supply||0)*1000);
 const candidates=s.armies.filter(b=>b!==target&&!reserved.has(b.id)&&b.region===target.region&&
  b.owner===actor&&b.men>0&&!b.move&&!b.siege&&!b.training&&!b.reorg&&
  !['active','paused'].includes(b.expedition?.status)&&b.order?.source!=='frontier_ai'&&
  !committedCargo(b)&&
  target.men+b.men<=limit).sort(leadFirst);
 for(const b of candidates){
  // In a tactical concentration the existing formations fight together.
  // Preserve the normal combat estimate instead of applying the staff
  // reorganization penalties for disbanding and rebuilding a line.
  const men=target.men+b.men,proposed={men};
  for(const k of ['morale','skill','experience'])proposed[k]=(target[k]*target.men+b[k]*b.men)/men;
  const stow=jointCargo(s,b,target);
  if(stow===null||!accept(proposed))continue;
  // A newly levied force can still be awaiting its initial pack.
  // Round the allocation once for the combined strength and credit
  // the incoming train before issuing anything to the new levy.
  if(target.provisions==null){
   const capacity=Math.ceil(men/1000*MARCH_CONFIG.provisionCapacityPerThousand);
   const incoming=b.provisions??Math.ceil(b.men/1000*MARCH_CONFIG.provisionCapacityPerThousand);
   target.provisions=Math.min(Math.ceil(target.men/1000*MARCH_CONFIG.provisionCapacityPerThousand),Math.max(0,capacity-incoming));
  }
  transferStores(b,target,b.men,stow);
  for(const k of ['morale','skill','experience'])target[k]=Math.round(proposed[k]*10)/10;
  target.men=men;
  s.armies=s.armies.filter(army=>army!==b);
  return b.id;
 }
 return null;
}
function transferStores(source,target,count,stow){
 const before=source.men,remaining=before-count;
 const capacity=a=>Math.ceil(a.men/1000*MARCH_CONFIG.provisionCapacityPerThousand);
 source.provisions??=capacity(source);
 target.provisions??=capacity(target);
 for(const key of ['provisions','fieldRations','mounted']){
  if(source[key]==null)continue;
  const part=Math.floor(source[key]*count/before);
  source[key]-=part;target[key]=(target[key]||0)+part;
 }
 if(stow){
  target.provisions-=stow;
  const cargo=target.landSupplyCargo??={stockFood:0,shipments:[]};
  cargo.stockFood+=stow;
 }
 if(!remaining&&source.equipmentMaterials){
  target.equipmentMaterials??={};
  for(const [key,value] of Object.entries(source.equipmentMaterials))
   target.equipmentMaterials[key]=(target.equipmentMaterials[key]||0)+value;
 }
 if(!remaining){
  (target.mergedFrom||=[]).push(source.id,...(source.mergedFrom||[]));
  if(source.provisionsUsed)target.provisionsUsed=(target.provisionsUsed||0)+source.provisionsUsed;
 }
 // Reorganizing a fed column does not create a second purchase window.
 if(source.campPurchaseMonth!=null)target.campPurchaseMonth=Math.max(target.campPurchaseMonth??-Infinity,source.campPurchaseMonth);
 if(source.lastReinforcedAt!=null)target.lastReinforcedAt=Math.max(target.lastReinforcedAt??-Infinity,source.lastReinforcedAt);
}
function combinedReadiness(target,source,count){
 const men=target.men+count,combined={men};
 for(const key of ['morale','experience','skill','fatigue']){
  const value=((target[key]||0)*target.men+(source[key]||0)*count)/men;
  combined[key]=Number.isInteger(value)?value:Math.round(value*100)/100;
 }
 combined.fatigue=Math.min(100,combined.fatigue+8);
 combined.morale=Math.max(0,combined.morale-3);
 return combined;
}
function restructureFor(s,actor,sourceId,count,targetId){
 const source=s.armies.find(a=>a.id===sourceId);
 if(!canRestructureFor(s,source,actor)||!Number.isSafeInteger(count)||count<=0||count>source.men)
  return {ok:false,reason:'unavailable'};
 const remaining=source.men-count,joining=targetId!==null;
 let target=joining?s.armies.find(a=>a.id===targetId):null;
 if(joining&&(!canRestructureFor(s,target,actor)||target===source||source.region!==target.region))
  return {ok:false,reason:'location'};
 if(joining&&target.men+count>15000)return {ok:false,reason:'capacity'};
 if(!joining&&(!remaining||count<100||remaining<100))return {ok:false,reason:'size'};
 if(remaining>0&&remaining<100)return {ok:false,reason:'size'};
 if(!remaining&&committedCargo(source))
  return {ok:false,reason:'cargo'};
 // Support companies and their equipment must not be cloned into a detachment.
 const staff=staffLimit(s,actor);
 if(!joining&&(staff.used>=staff.cap||staff.raised>=2))return {ok:false,reason:'staff'};
 if(!joining){
  let id;
  do{id='det'+s.nextArmy++}while(s.armies.some(a=>a.id===id));
  target={id,detachment:true,owner:source.owner,region:source.region,men:0,
   name:['Detachment '+id.slice(3),'第'+id.slice(3)+'分队'],
   commander:['Officer','军官'],move:null,siege:null,journeyHistory:[],provisions:0};
 }
 const stow=remaining?0:jointCargo(s,source,target);
 if(stow===null)return {ok:false,reason:'cargo'};
 const readiness=combinedReadiness(target,source,count);
 transferStores(source,target,count,stow);
 Object.assign(target,readiness);
 source.men=remaining;
 if(!joining){
  const usage={period:s.year*12+s.month,raised:staff.raised+1};
  if(actor===s.player)s.fieldStaff=usage;
  else (s.world.fieldStaffByCourt||={})[actor]=usage;
  assignFictionalFieldCommander(s,target);
  s.armies.push(target);
 }
 // Re-forming a line costs readiness even if the troops rejoin immediately.
 source.fatigue=Math.min(100,(source.fatigue||0)+8);
 source.morale=Math.max(0,source.morale-3);
 if(!remaining)s.armies.splice(s.armies.indexOf(source),1);
 return {ok:true,id:target.id,remaining,men:target.men};
}

// Largest force leads. Break ties by stable ID, never the order of the save file.
export function leadFirst(a,b){return b.men-a.men||(a.id<b.id?-1:a.id>b.id?1:0)}
export function distributeLosses(units,loss){
 const total=units.reduce((n,a)=>n+a.men,0);
 let allocated=0;
 // Round the cumulative share once so the sum is always the exact reported loss.
 let strength=0;
 return units.map(a=>{
  strength+=a.men;
  const share=Math.round(strength*loss/total)-allocated;
  allocated+=share;
  return {unit:a,loss:share};
 });
}
