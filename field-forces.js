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
 if(!remaining&&(source.seaSupplyCargo?.stockFood||source.seaSupplyCargo?.shipments?.length))
  return {ok:false,reason:'cargo'};
 // Support companies and their equipment must not be cloned into a detachment.
 const staff=staffLimit(s,actor);
 if(!joining&&(staff.used>=staff.cap||staff.raised>=2))return {ok:false,reason:'staff'};
 const before=source.men;
 if(!joining){
  let id;
  do{id='det'+s.nextArmy++}while(s.armies.some(a=>a.id===id));
  target={id,detachment:true,owner:source.owner,region:source.region,men:0,
   name:['Detachment '+id.slice(3),'第'+id.slice(3)+'分队'],
   commander:['Officer','军官'],move:null,siege:null,journeyHistory:[],provisions:0};
 }
 const combined=target.men+count;
 for(const key of ['morale','experience','skill','fatigue']){
  const value=((target[key]||0)*target.men+(source[key]||0)*count)/combined;
  target[key]=Number.isInteger(value)?value:Math.round(value*100)/100;
 }
 const capacity=a=>Math.ceil(a.men/1000*MARCH_CONFIG.provisionCapacityPerThousand);
 source.provisions??=capacity(source);
 target.provisions??=capacity(target);
 for(const key of ['provisions','fieldRations','mounted']){
  if(source[key]==null)continue;
  const part=Math.floor(source[key]*count/before);
  source[key]-=part;target[key]=(target[key]||0)+part;
 }
 if(!remaining&&source.equipmentMaterials){
  target.equipmentMaterials??={};
  for(const [key,value] of Object.entries(source.equipmentMaterials))
   target.equipmentMaterials[key]=(target.equipmentMaterials[key]||0)+value;
 }
 target.men=combined;
 source.men=remaining;
 // Reorganizing a fed column does not create a second purchase window.
 if(source.campPurchaseMonth!=null)target.campPurchaseMonth=Math.max(target.campPurchaseMonth??-Infinity,source.campPurchaseMonth);
 if(source.lastReinforcedAt!=null)target.lastReinforcedAt=Math.max(target.lastReinforcedAt??-Infinity,source.lastReinforcedAt);
 if(!joining){
  const usage={period:s.year*12+s.month,raised:staff.raised+1};
  if(actor===s.player)s.fieldStaff=usage;
  else (s.world.fieldStaffByCourt||={})[actor]=usage;
  assignFictionalFieldCommander(s,target);
  s.armies.push(target);
 }
 // Re-forming a line costs readiness even if the troops rejoin immediately.
 for(const unit of [source,target]){
  unit.fatigue=Math.min(100,(unit.fatigue||0)+8);
  unit.morale=Math.max(0,unit.morale-3);
 }
 if(!remaining)s.armies.splice(s.armies.indexOf(source),1);
 return {ok:true,id:target.id,remaining,men:combined};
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
