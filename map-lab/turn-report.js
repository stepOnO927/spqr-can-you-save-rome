import {campaignYear,campaignDate} from '../campaign-date.js?v=world-main-merge-1';
import {reportedControl} from '../control-intelligence.js?v=world-main-merge-1';

// Preserve the observation date and provenance, not just the controller: a
// traveler arriving now may describe an earlier and possibly mistaken sighting.
export function controlReportChanges(state,before,labels){
 return state.regions.flatMap(r=>{
  const report=reportedControl(state,state.player,r.id);
  if(!report?.owner||before[r.id]===report.owner)return [];
  return [{region:r.id,name:r.name,owner:labels[report.owner]?.short||['Unknown','未知'],year:report.year,month:report.month,source:report.own?'own':report.source||'observation'}];
 });
}
export function formatControlReport(change,language){
 const zh=language==='zh',i=zh?1:0,name=change.name?.[i]||'',owner=change.owner?.[i]||'';
 const sources={own:zh?'己方':'own control',travelers:zh?'商旅':'travelers',arrival:zh?'抵达观察':'arrival observation',observation:zh?'观察':'observation'};
 const source=sources[change.source]||(zh?'来源未知':'source unknown');
 if(!Number.isFinite(change.year)||!Number.isFinite(change.month))return zh?`${name}：控制报告 ${owner}（观察时间和来源未保存）`:`${name}: control reported as ${owner} (observation date and source were not saved)`;
 return zh?`${name}：报告由${owner}控制（${source}，观察于 ${change.month}/${campaignYear(change.year)}；可能过时或有误）`:`${name}: reported controlled by ${owner} (${source}, observed ${change.month}/${campaignYear(change.year)}; may be outdated or mistaken)`;
}

// Chronicle projections contain only the player's own orders, never live enemy data.
export function captureOwnOrders(state){
 return state.armies.filter(a=>a.owner===state.player).map(a=>({id:a.id,name:[...a.name],region:a.region,move:a.move?{...a.move}:null,siege:a.siege?{...a.siege}:null}));
}
export function ownOrderUpdates(before,state){
 const places=new Map(state.regions.map(r=>[r.id,r.name]));
 const label=id=>places.get(id)||['Unknown theater','未知战区'];
 const siegeLabel=siege=>siege?.localEntityId?state.regions.flatMap(region=>region.localEntities||[]).find(entity=>entity.id===siege.localEntityId)?.name||label(siege.region):label(siege?.region);
 return before.flatMap(old=>{
  if(!old.move&&!old.siege)return [];
  const current=state.armies.find(a=>a.id===old.id&&a.owner===state.player);
  if(!current)return [{name:old.name,kind:'unavailable'}];
  if(current.move)return [{name:old.name,kind:'marching',place:label(current.move.to),remaining:current.move.remaining}];
  if(current.siege)return [{name:old.name,kind:'siege',place:siegeLabel(current.siege),remaining:current.siege.remaining}];
  if(old.move&&current.region===old.move.to)return [{name:old.name,kind:'arrived',place:label(current.region)}];
  if(old.siege&&(old.siege.localEntityId?state.regions.some(region=>region.localEntities?.some(entity=>entity.id===old.siege.localEntityId&&entity.controller===state.player)):state.regions.some(r=>r.id===old.siege.region&&r.owner===state.player)))return [{name:old.name,kind:'siege_complete',place:siegeLabel(old.siege)}];
  return [{name:old.name,kind:'ended',place:label(current.region)}];
 });
}
export function formatOwnOrder(update,language){
 const zh=language==='zh',i=zh?1:0,name=update.name?.[i]||'',place=update.place?.[i]||'';
 switch(update.kind){
  case 'marching':return zh?`${name}正向${place}行军，剩余${update.remaining}个月。`:`${name} is marching to ${place}; ${update.remaining} month(s) remain.`;
  case 'siege':return zh?`${name}围攻${place}，剩余${update.remaining}个月。`:`${name} is besieging ${place}; ${update.remaining} month(s) remain.`;
  case 'arrived':return zh?`${name}抵达${place}。`:`${name} arrived in ${place}.`;
  case 'siege_complete':return zh?`${name}完成对${place}的围攻。`:`${name} completed the siege of ${place}.`;
  case 'ended':return zh?`${name}的命令已结束；目前位于${place}。`:`${name}'s order ended; it is now in ${place}.`;
  default:return zh?`${name}已不可用；请查看战报。`:`${name} is unavailable; check the chronicle.`;
 }
}
