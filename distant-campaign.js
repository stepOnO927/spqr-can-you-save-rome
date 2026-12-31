import {ROUTES} from './data.js?v=world-main-merge-1';

// Size the column at the last inland stop before the frontier. Count
// friendly garrisons and incoming formations, never a foreign market or
// hidden improvements. A route estimate is not a permit or an order.
export function stagingRearGuard(state,unit,route,opposition){
 const [stage,foreign]=route.brief.stops,owner=unit.owner;
 if(unit.detachment||unit.morale<45||!foreign||stage.reportedOwner!==owner||
    !foreign.reportedOwner||foreign.reportedOwner===owner||foreign.theater===route.nodes.at(-1))return 0;
 const station=state.regions.find(r=>r.id===stage.theater&&r.owner===owner);
 if(!station)return 0;
 const room=(id,capacity)=>capacity-state.armies.reduce((total,b)=>
  b!==unit&&b.owner===owner&&b.men>0&&(b.region===id||b.move?.to===id)?total+b.men:total,0);
 const limit=Math.min(room(station.id,station.supply*1000),room(foreign.theater,foreign.baselineSupply));
 const field=Math.floor(limit/100)*100;
 return field>=3000&&unit.men-field>=100&&opposition<=field*1.25?unit.men-field:0;
}

// A long campaign may finance a separate diplomatic and logistics effort.
// A 20-coin scoped offer (including compensation and postage), two
// 10-coin visits per court, and a 20-coin buffer are a planning estimate.
// No rights or stores are created here. Every action still pays its own bill.
export function canStaffCorridor(road,owner,cash){
 const hosts=new Set(road.legs.slice(0,-1).map(l=>l.reportedOwner).filter(id=>id&&id!==owner));
 return hosts.size>=2&&cash>=20+40*hosts.size;
}

// The dispatch budget prices the whole road. At a friendly transit camp,
// re-evaluate up to four courts at a time. After two distinct foreign hosts, a
// column can support a two-court plan when the next talks are already
// under way. A pending petition is not a permit.
export function fieldStaffBudget(road,owner,host,priorHosts,letters,relation,threshold,started=-Infinity){
 const legs=road.legs.slice(0,-1);
 const next=legs[0],other=next?.reportedOwner;
 if(!other||other===owner||!host||host===owner)return Infinity;
 const onward=new Set(legs.map(l=>l.reportedOwner).filter(id=>id&&id!==owner));
 if(onward.size<2)return Infinity;
 const staged=other!==host&&priorHosts.some(id=>id&&id!==owner&&id!==host&&id!==other)&&
  relation(other)>=threshold&&(next.status==='treaty'||letters.some(l=>l.actor===owner&&l.target===other&&
   l.status==='pending'&&l.type==='military_access'&&l.access?.permittedTerritories?.includes(next.to)));
 if(staged)return 20+2*40;
 if(relation(host)<threshold)return Infinity;
 // A refusal during this campaign makes renewal fragile. Keep the price
 // of one more round of visits and a petition available for the way back.
 const retry=letters.some(l=>l.actor===owner&&l.target===host&&l.type==='military_access'&&
  l.status==='refused'&&l.sent.year*12+l.sent.month>=started);
 return 20+(Math.min(4,onward.size)+(retry?1:0))*40;
}

// Only a well-supplied column can wait through one extra scouting trip.
// Morale, command, diplomacy and the total campaign deadline still apply.
export function campaignCampLimit(unit){
 if(!unit.expedition?.advance?.staffed)return 24;
 return unit.morale>=60&&(unit.fieldRations||0)>=4*unit.men?42:32;
}

// This record can recall an AI objective, never authorize a crossing.
// Older saves have no record. The last issued leg stays in the ordinary
// expedition order so cancellation, battle interruption and reload agree.
export function validDistantCampaign(state,unit){
 const order=unit?.expedition,plan=order?.advance;
 if(plan===undefined)return true;
 if(!state.eurasia||!plan||plan.staffed!==undefined&&typeof plan.staffed!=='boolean'||typeof plan!=='object'||Array.isArray(plan)||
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
