import {ROUTES} from './data.js?v=world-main-merge-1';

// This record can recall an AI objective, never authorize a crossing.
// Older saves have no record. The last issued leg stays in the ordinary
// expedition order so cancellation, battle interruption and reload agree.
export function validDistantCampaign(state,unit){
 const order=unit?.expedition,plan=order?.advance;
 if(plan===undefined)return true;
 if(!state.eurasia||!plan||typeof plan!=='object'||Array.isArray(plan)||
    typeof plan.actor!=='string'||plan.actor!==unit.owner||typeof plan.enemy!=='string'||
    plan.actor===plan.enemy||!Object.hasOwn(state.factions||{},plan.actor)||
    !Object.hasOwn(state.factions||{},plan.enemy)||!Array.isArray(plan.visited)||
    !plan.visited.length||!Array.isArray(order.nodes)||order.nodes.length!==2||
    order.nodes[0]!==plan.visited.at(-1)||order.nodes[1]!==order.destination||
    order.returning||order.southernPost||order.localObjectiveId||order.forwardPost||order.surveyPost)return false;
 const now=state.year*12+state.month,at=order.started?.year*12+order.started?.month;
 if(!Number.isSafeInteger(plan.started)||!Number.isSafeInteger(at)||at>now||plan.started>at||
    plan.outreach!==undefined&&(!Number.isSafeInteger(plan.outreach)||plan.outreach<plan.started||plan.outreach>now))return false;
 if(order.status==='completed'){
  const end=order.finished?.year*12+order.finished?.month;
  if(!Number.isSafeInteger(end)||end<at||end>now)return false;
 }
 const ids=new Set((state.regions||[]).map(r=>r?.id));
 if(plan.visited.length+2>ids.size)return false;
 const trail=[...plan.visited,order.destination];
 if(new Set(trail).size!==trail.length||trail.includes(plan.target)||!ids.has(plan.target))return false;
 return trail.every((id,i)=>ids.has(id)&&(!i||ROUTES.some(([a,b])=>
  a===id&&b===trail[i-1]||b===id&&a===trail[i-1])));
}
