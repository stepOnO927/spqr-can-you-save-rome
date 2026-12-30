import {harborLossText} from '../campaign-reports.js?v=20261213';
import {campaignDate} from '../campaign-calendar.js';
import {canUseBattleTactics,fleetSupplyBurn,freightSupplyPlan,pursuitStops,pursuitWindow,reportedSeaRisk,validFleetBand,routeZones,rendezvousZone,troopConvoys,hullRepairPlan,maritimeReportAge,SEA_ZONES,SHIPS,shipConstructionPlan,SHIPYARD_MIN_WORKERS,shipyardWorkers,NAVAL_JOBS,NAVAL_TACTICS,navalCommanderAptitude,reportedHostileFleets,reportedNonHostileFleets,portZone,seaRoute,fleetSpeed,fleetCargoCapacity,fleetUpkeepDue,wagonSupplyPlan,harborTradeCapacity,merchantShipmentCapacity} from '../naval.js?v=20261228p';
import {grandSeaDestinations} from '../grand-map-data.js?v=20261215j';
import {adjacent,previewMarch} from '../engine.js?v=20261228p';
import {CHARACTER_CATALOG} from '../characters.js';
import {officeOf} from '../office-system.js';
import {FACTIONS} from '../data.js?v=20261213';

const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const quantity=value=>value==null||value===''||!Number.isFinite(Number(value))?'—':Math.round(Number(value)).toLocaleString();
const estimatedShips=(report,zh)=>validFleetBand(report?.range)?zh?`估计${report.range[0]}–${report.range[1]}艘`:`${report.range[0]}–${report.range[1]} estimated ships`:zh?'船数未知':'ship count unknown';
const n=(value,zh)=>Array.isArray(value)?value[zh?1:0]:String(value??'');
const zone=id=>SEA_ZONES.find(z=>z.id===id);
const labels={fleets:['Fleets','舰队'],yards:['Shipyards','造船厂'],trade:['Trade','贸易'],jobs:['Officers','官员'],reports:['Reports','战报'],intelligence:['Intelligence','情报']};
const orders={patrol:['Patrol','巡逻'],escort:['Escort trade','商路护航'],screen:['Escort troop convoy','运兵护航'],intercept:['Intercept','截击'],pursue:['Pursue reported fleet','追击已目击舰队'],blockade:['Blockade','封锁'],raid:['Raid trade','袭扰商路'],freight:['Stage merchants for trade','调商船赴商路'],supply:['Deliver army supplies','运送陆军补给'],return:['Return to port','返回港口'],recon:['Reconnaissance','海上侦察']};
function availableFleetOrders(f,s){
 const hasWarships=['light','trireme','quadrireme','quinquereme'].some(type=>(f.ships[type]||0)>0),hasMerchants=(f.ships.merchant||0)>0;
 const entries=Object.entries(orders).filter(([id])=>id==='screen'?hasWarships&&!f.order?.armyId&&troopConvoys(s,f.owner).length>0:id==='freight'?hasMerchants:!['patrol','escort','blockade','raid'].includes(id)||hasWarships);
 if(hasMerchants&&!hasWarships)entries.sort(([a],[b])=>a==='freight'?-1:b==='freight'?1:0);
 return entries;
}
const goods={grain:['Grain','谷物'],timber:['Timber','木材'],wine:['Wine','葡萄酒'],oil:['Olive oil','橄榄油'],metal:['Metals','金属'],stone:['Stone','石材'],textiles:['Textiles','纺织品'],papyrus:['Papyrus','纸草'],luxury:['Luxury goods','奢侈品'],horses:['Horses','马匹']};
const siteName=(s,id,zh)=>n(s.regions.find(r=>r.id===id)?.name||[id,id],zh);
function repairEstimate(plan,zh){
 const {months,rate,cost,timber}=plan;
 return zh?`预计每月恢复${rate}点船况，连续维修${months}个月可修满，共需${months*cost}¤和${months*timber}份木材（不含维护费）。`:`Estimated +${rate} hull/month. Full repair in ${months} uninterrupted month${months===1?'':'s'} for ${months*cost}¤ and ${months*timber} timber, excluding upkeep.`;
}
function returnRepairNote(s,f,value,zh){
 if(!f||f.hull>=100||!value)return '';
 const plan=hullRepairPlan(s,f,value);
 if(plan.reason==='yard')return zh?'目的港没有造船厂，抵港后无法修复船体。':'No shipyard at destination. Hull repairs are unavailable there.';
 if(!plan.rate)return '';
 const travel=seaRoute(f.zone,portZone(value));
 if(!travel)return '';
 const months=Math.max(1,Math.ceil(travel.length/fleetSpeed(f)));
 return (zh?`预计航程${months}个月。抵港后按当前条件估算：`:`Estimated passage: ${months} month${months===1?'':'s'}. At destination under current conditions: `)+repairEstimate(plan,zh)+(plan.ready?'':zh?' 现有资源扣除本舰队维护费后不足首月维修。':' Current stocks after this fleet’s upkeep cannot cover the first repair.');
}
function hullRepairNote(s,f,zh){
 if(!f.port||f.hull>=100)return '';
 const plan=hullRepairPlan(s,f);
 if(plan.reason==='port')return zh?'此港不受己方控制，无法维修。':'This port is not under friendly control. Repairs are unavailable.';
 if(plan.reason==='yard'){
  const friendlyYard=s.regions.some(r=>r.owner===f.owner&&r.port&&r.buildings?.includes('shipyard'));
  if(!friendlyYard)return zh?'此港没有造船厂，船体不会在这里修复。己方已无造船厂；请在友方沿海领土先建港口设施（若尚未建成），再建造船厂。':'This port has no shipyard, so the hull will not repair here. No friendly shipyard remains; build port facilities first if needed, then a shipyard in a friendly coastal territory.';
  return zh?'此港没有造船厂，船体不会在这里修复。请命舰队返回己方有造船厂的港口。':'This port has no shipyard, so the hull will not repair here. Order the fleet to a friendly port with a shipyard.';
 }
 if(f.reserve)return zh?'封存中的舰队不会修复船体；请先重新整备。':'A fleet in reserve cannot repair its hull. Mobilize it first.';
 const budget=s.factions[f.owner],timber=s.development?.[f.owner]?.materials?.timber||0;
 if(!plan.rate)return '';
 const balance=budget.treasury-fleetUpkeepDue(f);
 const status=!plan.ready?(zh?`船体修复暂停：每月需要3¤与1份木材，扣除本舰队维护费后余${quantity(balance)}¤，木材${quantity(timber)}。`:`Hull repairs are paused. Each month needs 3¤ and 1 timber. After this fleet’s upkeep, ${quantity(balance)}¤ and ${quantity(timber)} timber remain.`):(zh?'若资源足够，船体将在此港修复。':'If supplies hold, the fleet will be repairing here.');
 return status+' '+repairEstimate(plan,zh);
}
function reserveHarborNote(s,f,zh){
 if(!f.port||!Object.values(f.ships||{}).some(Boolean))return '';
 const exposed=adjacent(f.port,s).some(edge=>{
  if(edge.sea)return false;
  const other=s.regions.find(site=>site.id===edge.to)?.owner;
  return other&&other!==f.owner&&s.wars?.some(war=>war.includes(f.owner)&&war.includes(other));
 });
 const full=fleetUpkeepDue({...f,reserve:false}),current=fleetUpkeepDue(f);
 const cost=zh?`当前每月维护 ${quantity(current)}¤；若失去港口，将变为 ${quantity(full)}¤。`:`Current upkeep: ${quantity(current)}¤/month; losing this harbor raises it to ${quantity(full)}¤/month.`;
 const future=zh?`若封存，此舰队每月维护约 ${quantity(fleetUpkeepDue({...f,reserve:true}))}¤；失去港口后将恢复为 ${quantity(full)}¤。`:`Laying up would cost about ${quantity(fleetUpkeepDue({...f,reserve:true}))}¤/month; losing the harbor restores ${quantity(full)}¤/month.`;
 const warning=exposed?(zh?' 此港与交战敌方接壤；请留意陆上战线。':' This harbor borders a wartime enemy; watch the land front.'):'';
 if(full===fleetUpkeepDue({...f,reserve:true}))return (zh?`封存不会节省维护费（每月 ${quantity(full)}¤）。失港时，封存的舰船会受损。 `:`Laying up does not reduce upkeep (${quantity(full)}¤/month). Ships in reserve take damage if the harbor falls.`)+warning;
 return (f.reserve?cost:future)+(zh?' 封存舰队失港后会仓促出海，不能继续享受封存维护费。':' A reserved fleet forced out by harbor loss no longer receives the reserve discount.')+warning;
}
function freshness(age,zh,hostile=true){
 if(age===0)return zh?'本月':'this month';
 const elapsed=zh?`${age}个月前`:`${age} month${age===1?'':'s'} ago`;
 if(hostile&&age===2)return elapsed+(zh?'，下次移动前失效':', expires before next movement');
 return !hostile||age<2?elapsed:elapsed+(zh?'，已过追击时限':', pursuit expired');
}
export function seaRiskText(s,owner,from,to,zh,cargo=false,onward=[]){
 const path=seaRoute(from,to);if(!path)return '';
 const zones=new Set([from,...path,...onward]);
 const groups=reportedSeaRisk(s,owner).groups.filter(r=>zones.has(r.zone)).sort((a,b)=>a.age-b.age);
 if(!groups.length)return cargo?(zh?'这条航线没有近期敌舰目击报告，但敌舰位置仍不确定；运兵船或粮船可能遭截击。':'No recent hostile sighting on this route. Enemy positions remain uncertain; transports or food cargo can be intercepted.'):'';
 const observations=groups.map(r=>{
  const where=n(zone(r.zone)?.name||[r.zone,r.zone],zh),date=campaignDate(r.year,r.month,zh);
  const confidence=zh?({high:'高',medium:'中',low:'低'}[r.confidence]):r.confidence;
  const fleetCount=r.count>1?(zh?` · ${r.count}支舰队合计`:` · ${r.count} fleets combined`):'';
  const warships=r.warshipRange?(zh?'估计战船 ':'estimated warships ')+r.warshipRange.join('–'):(zh?'战船数未知':'warship count unknown');
  const trust=zh?'可信度'+confidence:confidence+' confidence';
  return `${where} · ${date} (${freshness(r.age,zh)})${fleetCount} · ${estimatedShips(r,zh)} · ${warships} · ${trust}`;
 }).join('\n\n');
 const heading=groups.length>1?(zh?'沿途敌舰目击记录':'Hostile sightings along the route'):(zh?'敌舰上次目击':'Last hostile sighting');
 const lines=groups.length>1?'\n'+observations+'\n':observations+(zh?'。':'. ');
 return zh?`${heading}：${lines}舰队可能已转移；${cargo?'粮船或运兵船可能遭截击，货物也可能损失。':'此次出航仍可能遭遇敌舰。'}`:`${heading}: ${lines}Sighted fleets may have moved. ${cargo?'Transports or food cargo may be intercepted and lost.':'This order may still encounter hostile ships.'}`;
}
export function blockadeOrderAssessment(s,portId,zh){
 const port=s.regions.find(r=>r.id===portId);
 if(!port?.port)return '';
 const corridor=s.naval.routes.some(route=>route.from===portId||route.to===portId);
 const trade=corridor
  ?zh?'该港有游戏中建模的商路；是否真的有商船在途仍取决于需求、控制权和航行。':'A modeled trade corridor uses this harbor; actual shipments still depend on demand, control and sailing.'
  :zh?'目前没有游戏商路以此港为起点或终点；不要把其他商路的货量变化算作这次封锁的直接收益。':'No modeled merchant corridor currently starts or ends here; do not count changes on other routes as a direct blockade benefit.';
 return zh?`有效封锁可阻断本港商船交付和海运补给，使本港建筑的粮食贡献每月减少1，并使驻港陆军补给约降30%。敌舰可能出港交战；你的舰队在海上仍要支付维护费、消耗补给。${trade}`
  :`An effective blockade can stop merchant delivery and sea supply here, remove 1 food/month from this harbor's port building, and cut local army supply by about 30%. Enemy fleets may sortie; your fleet still pays upkeep and consumes supplies offshore. ${trade}`;
}
function bindSeaRisk(s,owner,zh,root,own){
 for(const kind of root.querySelectorAll('[data-order-kind]')){
  const id=kind.dataset.orderKind,target=root.querySelector(`[data-order-target="${id}"]`),row=root.querySelector(`[data-order="${id}"]`)?.closest('.naval-action');
  if(!target||!row)continue;
  const note=document.createElement('p');note.className='naval-note';note.dataset.seaRisk=id;note.hidden=true;row.after(note);
  const refresh=()=>{
   const fleet=own.find(f=>f.id===id),value=target.value,order=kind.value,route=s.naval.routes.find(r=>r.id===value),sighting=reportedHostileFleets(s,owner).find(r=>r.id===value);
   const convoy=order==='screen'&&troopConvoys(s,owner).find(c=>c.id===value);
   const destination=convoy?rendezvousZone(convoy):['return','blockade','supply'].includes(order)?portZone(value):order==='raid'&&route&&fleet&&routeZones(route).includes(fleet.zone)?fleet.zone:['escort','raid','freight'].includes(order)?portZone(route?.from):order==='pursue'?sighting?.zone:value;
   const risk=fleet&&destination?seaRiskText(s,owner,fleet.zone,destination,zh,order==='supply'||!!convoy,convoy?convoy.order.path:[]):'';
   const chase=order==='pursue'&&fleet&&sighting?seaRoute(fleet.zone,sighting.zone):null;
   const stops=chase?pursuitStops(fleet,chase):[],windowLeft=chase?pursuitWindow(s,sighting):0;
   const shortfall=stops.length>windowLeft;
   const legs=stops.slice(0,windowLeft).map((id,i)=>zh?'第'+(i+1)+'月末 '+n(zone(id)?.name,true):'Month '+(i+1)+' end · '+n(zone(id)?.name,false));
   const timing=chase?(zh?'航程 '+stops.length+' 个月，追击时限还剩 '+windowLeft+' 个月。':'Travel '+stops.length+(stops.length===1?' month':' months')+' · '+windowLeft+(windowLeft===1?' month':' months')+' left to pursue. ')+legs.join(' → '):'';
   const pursuit=shortfall?(zh?'按当前航速，目击报告会在抵达前失效。若没有新情报，舰队将在途中结束追击。':'At current speed this sighting will expire before arrival. Without a new sighting, pursuit will end en route.'):'';
   const blockade=order==='blockade'?blockadeOrderAssessment(s,value,zh):'';
   const meeting=convoy?(zh?'预计会合海区：':'Planned rendezvous: ')+n(zone(destination)?.name,zh)+(fleet.supply-fleetSupplyBurn(s,fleet)<20?(zh?' · 补给偏低，下月可能低于护航所需的20点。':' · Low stores. Next month may fall below the 20 required for protection.'):''):'';
   let stores='';
   if(order==='freight'&&fleet&&destination){
    const path=seaRoute(fleet.zone,destination);
    if(fleet.zone===destination&&(!fleet.port||fleet.port===route?.from)){
     stores=zh?'已在商路起点，无需调遣。':'Already at the departure point. No staging needed.';
    }else if(path){
     const {monthly,required,shortfall}=freightSupplyPlan(s,fleet,path);
     stores=zh?'调遣补给 '+fleet.supply+' / 最低 '+required+'，每月消耗 '+monthly+'。'+(shortfall?'还缺 '+shortfall+' 点。':'')
      :'Staging stores '+fleet.supply+' / minimum '+required+', monthly use '+monthly+'.'+(shortfall?' Short by '+shortfall+'.':'');
    }
   }
   note.textContent=[stores,meeting,timing,pursuit,order==='screen'?(zh?'跟随运兵舰队。同海区可作战的护航舰能共同迎战。登陆时若有战舰掩护，登陆系数提高 5 个百分点，与运输队自带战舰的掩护不叠加。':'Follow troop transports. Operational escorts in the same zone join the fight. Warship cover adds five percentage points to landing strength, once per formation including any warships in the convoy.'):'',blockade,order==='return'?returnRepairNote(s,fleet,value,zh):'',risk].filter(Boolean).join(' ');
   note.hidden=!note.textContent;
  };
  const previous=kind.onchange;kind.onchange=event=>{previous?.call(kind,event);refresh()};target.addEventListener('change',refresh);
  if(kind.value==='freight')refresh();
 }
 for(const target of root.querySelectorAll('[data-transport-target]')){
  const unit=s.armies.find(a=>a.id===target.dataset.transportTarget),row=target.closest('.naval-action');if(!unit||!row)continue;
  const note=document.createElement('p');note.className='naval-note';note.dataset.transportRisk=unit.id;row.after(note);
  const refresh=()=>{note.textContent=seaRiskText(s,owner,portZone(unit.region),portZone(target.value),zh,true);note.hidden=!note.textContent};
  target.addEventListener('change',refresh);refresh();
 }
}
function mergeControl(s,f,own,zh){
 if(!f.port||s.regions.find(region=>region.id===f.port)?.owner!==s.player||f.order||f.reserve||f.mobilizing||f.hull<=0)return '';
 const donors=own.filter(other=>other!==f&&other.port===f.port&&!other.order&&!other.reserve&&!other.mobilizing&&!other.commanderId&&!other.pendingCommanderId&&!s.naval.voyages?.some(v=>v.fleetId===other.id)&&other.hull>0&&Object.values(other.ships).some(count=>count>0));
 if(!donors.length)return '';
 return `<div class="naval-action"><label for="merge-donor-${esc(f.id)}">${zh?'同港合并舰队':'Merge docked fleet'}</label><select id="merge-donor-${esc(f.id)}" data-merge-donor="${esc(f.id)}">${donors.map(other=>`<option value="${esc(other.id)}">${esc(n(other.name,zh))}</option>`).join('')}</select><button data-merge="${esc(f.id)}">${zh?'合并':'MERGE'}</button></div><p class="naval-note">${zh?'两支闲置舰队须停在同一己方港口；保留本舰队名称与舰长，船况按船数平均。':'Both idle fleets must share a friendly port. This fleet keeps its name and commander; hull condition is averaged by ship count.'}</p>`;
}
function enemyLossHtml(report,owner,zh){
 const observed=report.observedLosses?.[owner],valid=range=>Array.isArray(range)&&range.length===2&&range.every(value=>Number.isFinite(value)&&value>=0)&&range[1]>range[0];
 if(!valid(observed?.ships)||!valid(observed?.sailors))return `<p>${zh?'敌方损失未经证实；旧战报没有可用的目击估计。':'Enemy losses are unconfirmed; this older report has no usable observation.'}</p>`;
 return `<p>${zh?'敌舰损失目击估计':'Observed enemy ship losses'}: ${quantity(observed.ships[0])}–${quantity(observed.ships[1])} · ${zh?'敌方水手伤亡估计':'Estimated enemy sailor casualties'}: ${quantity(observed.sailors[0])}–${quantity(observed.sailors[1])}</p><p>${zh?'这些是战后目击的概略范围；确切敌情仍未知。':'These are approximate post-battle observations; exact enemy losses remain unknown.'}</p>`;
}
function ownBattleIds(report,owner,activeFleets){
 // Reports outlive merged and retired fleets. Prefer the battle-time owner;
 // old reports without snapshots can still use an active fleet as fallback.
 return (report.participants||[]).filter(id=>report.snapshots?.[id]
  ? report.snapshots[id].owner===owner
  : activeFleets.some(f=>f.id===id));
}
function battleFactorsHtml(report,ownIds,zh){
 const parts=[];
 for(const id of ownIds){
  const maneuver=Number(report.maneuver?.[id]),loss=report.losses?.[id],fleet=report.snapshots?.[id],label=ownIds.length>1?`${esc(n(fleet?.name,zh))}: `:'';
  if(Number.isFinite(fleet?.policyPower)&&fleet.policyPower>0)parts.push(label+(zh?'己方政策战力加成 +':'Friendly policy power bonus +')+Math.round(fleet.policyPower*100)+'%');
  if(Number.isFinite(maneuver)&&maneuver>0){const position=maneuver>102?(zh?'有利':'favorable'):maneuver<98?(zh?'不利':'strained'):(zh?'相持':'even');parts.push(`${label}${ownIds.length>1?(zh?'战船机动形势':'Warship maneuver'):(zh?'己方战船机动形势':'Friendly warship maneuver')}: ${position} (${maneuver}%)`)}
  const classes=loss?.byType&&typeof loss.byType==='object'?Object.entries(loss.byType).filter(([type,count])=>SHIPS[type]&&Number.isInteger(count)&&count>0):[];
  if(classes.length)parts.push(`${label}${zh?'沉没船型':'Ships sunk by class'}: ${classes.map(([type,count])=>`${esc(n(SHIPS[type].name,zh))} ×${count}`).join(' · ')}`);
  else if(loss?.sunk===1&&loss.type&&SHIPS[loss.type])parts.push(`${label}${zh?'沉没船型':'Ship lost'}: ${esc(n(SHIPS[loss.type].name,zh))}`);
 }
 return parts.length?`<p>${parts.join(' · ')}. ${zh?'船型与阵型影响机动；天气和战斗偶然性仍可能改变结局。':'Ship classes and formation affect maneuver; weather and combat chance can still change the outcome.'}</p>`:'';
}
function battleWithdrawalHtml(report,ownIds,zh){
 const own=ownIds.map(id=>report.withdrawals?.[id]).filter(Boolean);
 if(own.length)return `<p>${own.includes('offshore')?(zh?'幸存舰队已脱离战斗；目前没有可抵达的友方港口，正在近海等待。':'Surviving fleets broke off combat; no friendly harbor is reachable, so they are waiting offshore.'):(zh?'幸存舰队已脱离战斗，正沿真实航线返往友方港口。':'Surviving fleets broke off combat and are sailing back to a friendly harbor.')}</p>`;
 if(report.winner===report.snapshots?.[ownIds[0]]?.owner&&Object.keys(report.withdrawals||{}).length)return `<p>${zh?'敌方幸存舰队已脱离战斗；目的港未获证实。':'Surviving enemy fleets broke off combat; their destination is unconfirmed.'}</p>`;
 return '';
}
// Percent damage is relative to each fleet's own hull rating. Only
// casualties and counts of ships can be added across the whole command.
function fleetActionHtml(report,id,zh){
 const fleet=report.snapshots?.[id],loss=report.losses?.[id];
 const tactic=(typeof report.tactics==='object'?report.tactics?.[id]:report.tactics)||fleet?.tactic;
 const condition=[];
 if(fleet?.screenFor&&report.snapshots?.[fleet.screenFor]?.owner===fleet.owner)condition.push((zh?'运兵护航 · ':'Troop escort · ')+esc(n(report.snapshots[fleet.screenFor].name,zh)));
 if(report.coordinated&&fleet?.ships){
  const classes=Object.entries(fleet.ships).filter(([type,count])=>SHIPS[type]&&count>0);
  if(classes.length)condition.push(classes.map(([type,count])=>esc(n(SHIPS[type].name,zh))+' ×'+quantity(count)).join(' · '));
 }
 if(Number.isFinite(fleet?.experience))condition.push((zh?'船员经验 ':'Crew experience ')+quantity(fleet.experience));
 if(Number.isFinite(fleet?.commanderSkill))condition.push((zh?'舰长指挥能力 ':'Command skill ')+quantity(fleet.commanderSkill));
 if(fleet?.coastalFort)condition.push(zh?'岸防支援 +4 基础战力':'Coastal fort +4 base power');
 if(fleet?.reserve)condition.push(zh?'封存或整备中，战力为正常的40%':'In reserve or mobilizing, 40% of normal combat readiness');
 const damage=report.damage?.[id];
 const hull=Number.isFinite(damage)?quantity(damage)+'%'+(Number.isFinite(fleet?.hull)?' ('+quantity(fleet.hull)+'% → '+quantity(Math.max(0,fleet.hull-damage))+'%)':''):'—';
 const factor=Number.isFinite(fleet?.tacticPercent)?' ('+(zh?'战力系数 ':'power factor ')+quantity(fleet.tacticPercent)+'%)':'';
 const command=fleet?.commanderId?esc(n(CHARACTER_CATALOG[fleet.commanderId]?.name,zh)):fleet?(zh?'未任命':'Unassigned'):'—';
 return `<section class="fleet-action"><strong>${esc(n(fleet?.name,zh))||'—'}</strong><p>${zh?'舰长':'Commander'}: ${command} · ${zh?'战术':'Tactic'}: ${esc(n(NAVAL_TACTICS[tactic]?.name,zh))||'—'}${factor}</p>${condition.length?'<p>'+condition.join(' · ')+'</p>':''}<p>${zh?'船体损伤':'Hull damage'}: ${hull} · ${zh?'己方水手伤亡':'Friendly sailor casualties'}: ${quantity(loss?.sailors)} · ${zh?'沉船':'Ships sunk'}: ${quantity(loss?.sunk)}</p></section>`;
}
function battleFleetHtml(report,ownIds,zh){
 const fleets=ownIds.map(id=>report.snapshots?.[id]).filter(Boolean);
 const names=fleets.map(f=>esc(n(f.name,zh))).join(' · ')||'—';
 const classes={};for(const f of fleets)for(const [type,count] of Object.entries(f.ships||{}))classes[type]=(classes[type]||0)+count;
 const ships=Object.entries(classes).filter(([,count])=>count>0).map(([type,count])=>`${esc(n(SHIPS[type]?.name,zh))} ×${count}`).join(' · ')||'—';
 const commanders=fleets.map(f=>f.commanderId?esc(n(CHARACTER_CATALOG[f.commanderId]?.name,zh)):(zh?'未任命':'Unassigned')).join(' · ');
 const readiness=fleets.map(f=>{
  const required=Object.entries(f.ships||{}).reduce((count,[type,ships])=>count+(SHIPS[type]?.crew||0)*ships,0);
  const label=fleets.length>1?`${esc(n(f.name,zh))}: `:'';
  return `${label}${zh?'补给':'Supply'} ${quantity(f.supply)}% · ${zh?'士气':'Morale'} ${quantity(f.morale)} · ${zh?'水手':'Crew'} ${quantity(f.sailors)}/${quantity(required)} · ${zh?'船况':'Hull'} ${quantity(f.hull)}%`;
 }).join('<br>');
 return `<p>${names} · ${ships}</p>${readiness?`<p>${zh?'战前己方状态':'Friendly condition before battle'}: ${readiness}. ${zh?'补给、士气、水手配备及船况都会影响战力；这些数值不能单独保证胜负。':'Supply, morale, crew and hull condition affect fighting strength; no single factor guarantees the result.'}</p>`:''}`;
}
function transportDisruptionHtml(s,report,ownIds,zh){
 return ownIds.map(id=>report.transportDisruptions?.[id]).filter(Boolean).map(outcome=>{
  const reason=outcome.reason==='lost'?(zh?'运兵船队全损，陆军在海上覆没。':'The troop transports were lost; the army perished at sea.'):report.kind==='storm'?(zh?'风暴中断运兵行动。':'A storm disrupted the troop voyage.'):report.kind==='mutiny'?(zh?'哗变中断运兵行动。':'A mutiny disrupted the troop voyage.'):outcome.reason==='capacity'?(zh?'运输船载力受损，登陆取消。':'Transport capacity was lost; the landing was canceled.'):(zh?'舰队海战失利，运兵行动中止。':'The fleet lost the battle and the troop voyage was aborted.');
  const location=outcome.returning?(outcome.returnPort?(zh?`幸存陆军正乘船返回${esc(siteName(s,outcome.returnPort,true))}。`:`The surviving army is returning by ship to ${esc(siteName(s,outcome.returnPort,false))}.`):(zh?'幸存陆军在海上等待友方港口。':'The surviving army is waiting offshore for a friendly port.')):outcome.reason!=='lost'&&outcome.origin?(zh?`陆军留在${esc(siteName(s,outcome.origin,true))}。`:`The army remains at ${esc(siteName(s,outcome.origin,false))}.`):'';
  return `<p>${reason} ${location}${zh?'陆军伤亡':'Army casualties'}: ${quantity(outcome.casualties)}.</p>`;
 }).join('');
}
function pirateClashHtml(report,zh){
 if(report.kind!=='pirate-clash')return '';
 const outcome=report.outcome==='victory'?(zh?'巡逻舰击退海盗':'Patrol victory'):report.outcome==='repelled'?(zh?'巡逻舰被击退':'Patrol repelled'):(zh?'交战结果未详':'Outcome unrecorded');
 const names=(report.participants||[]).map(id=>esc(n(report.snapshots?.[id]?.name,zh))).filter(Boolean).join(' · ');
 return `<p>${outcome}${names?` · ${names}`:''} · ${zh?'己方水手伤亡':'Friendly sailor casualties'} ${quantity(report.sailors)} · ${zh?'海盗船损失':'Pirate ships lost'} ${quantity(report.pirateShipsLost)}</p>`;
}
function shipOrderText(plan,zh){
 const labels=zh?{treasury:'国库',manpower:'人力',timber:'木材',metal:'金属'}:{treasury:'Treasury',manpower:'Manpower',timber:'Timber',metal:'Metal'};
 const list=items=>Object.entries(items).map(([k,v])=>labels[k]+' '+quantity(v)).join(' · ');
 const timing=plan.months+(zh?' 个月':' mo')+' · '+(zh?'基础工期 ':'Base ')+plan.baseMonths+
  (plan.improved?(zh?' · 改良造船 −1':' · Improved shipbuilding −1'):'')+
  (plan.supervisor?(zh?' · 监工 −':' · Supervisor −')+plan.supervisor:'')+
  (plan.months===1?(zh?' · 最短 1 个月':' · Minimum 1 month'):'');
 const lines=[timing,list({treasury:plan.cost,manpower:plan.crew,...plan.materials})];
 const blocked={technology:zh?'需要重型海军装备':'Requires Heavy Naval Equipment',shipyard:zh?'需要造船厂和造船技术':'Requires a shipyard and shipyard craft',capacity:plan.occupied?(zh?'船台占用中':'Berth occupied'):(zh?'全国已有三艘在建':'Three ships already under construction'),workers:zh?'当地劳动力不足':'Too few local workers'};
 if(blocked[plan.reason])lines.push(blocked[plan.reason]);
 if(Object.keys(plan.missing).length)lines.push((zh?'尚缺 · ':'Shortfall · ')+list(plan.missing));
 return lines.join('\n');
}
const options=(items,zh)=>items.map(([id,label])=>`<option value="${esc(id)}">${esc(n(label,zh))}</option>`).join('');
function targetOptions(s,owner,kind,zh,origin=null){
 if(kind==='screen')return troopConvoys(s,owner).map(c=>{
  const army=s.armies.find(a=>a.id===c.order.armyId);
  return [c.id,[false,true].map(z=>n(army.name,z)+' · '+n(c.name,z)+' · '+n(zone(c.zone).name,z))];
 });
 const controller=id=>s.regions.find(r=>r.id===id)?.owner;
 const hostile=id=>s.wars.some(w=>w.includes(owner)&&w.includes(controller(id)));
 if(kind==='pursue')return reportedHostileFleets(s,owner).filter(r=>pursuitWindow(s,r)>0).map(r=>[r.id,[`${n(FACTIONS[r.owner]?.short||[r.owner,r.owner],false)} · ${n(zone(r.zone)?.name,false)} · ${campaignDate(r.year,r.month,false)} · ${estimatedShips(r,false)}`,`${n(FACTIONS[r.owner]?.short||[r.owner,r.owner],true)} · ${n(zone(r.zone)?.name,true)} · ${campaignDate(r.year,r.month,true)} · ${estimatedShips(r,true)}`]]);
 if(kind==='supply')return s.regions.filter(r=>r.port&&r.owner===owner&&r.id!==origin).map(r=>[r.id,r.name]);
 if(['return','blockade'].includes(kind))return s.regions.filter(r=>r.port&&(kind==='return'?r.owner===owner:hostile(r.id))).map(r=>[r.id,r.name]);
 if(['escort','raid','freight'].includes(kind))return s.naval.routes.filter(r=>kind==='freight'?[r.from,r.to].some(id=>controller(id)===owner):kind==='escort'?[r.from,r.to].some(id=>controller(id)===owner):[r.from,r.to].every(id=>controller(id)!==owner)&&(hostile(r.from)||hostile(r.to))).map(r=>{
  const neutralOrigin=kind==='raid'&&!hostile(r.from),suffix=neutralOrigin?[' · neutral cargo risk',' · 中立货物风险']:['',''];
  return [r.id,[`${siteName(s,r.from,false)} → ${siteName(s,r.to,false)}${suffix[0]}`,`${siteName(s,r.from,true)} → ${siteName(s,r.to,true)}${suffix[1]}`]];
 });
 return SEA_ZONES.map(z=>[z.id,z.name]);
}
export function tradeCard(s,r,zh,reasons={}){
 const from=s.regions.find(x=>x.id===r.from),to=s.regions.find(x=>x.id===r.to),name=`${esc(siteName(s,r.from,zh))} → ${esc(siteName(s,r.to,zh))}`,good=esc(n(goods[r.good]||[r.good,r.good],zh));
 if(from?.owner!==s.player&&to?.owner!==s.player)return `<article class="naval-card"><h3>${name}</h3><p>${good} · ${zh?'外国商路；交付量与安全状况未知。':'Foreign route; delivery and security details unknown.'}</p></article>`;
 const last=r.last&&[r.last.buyer,r.last.seller].includes(s.player)?r.last:null,deliveredNow=last?.year===s.year&&last?.month===s.month?last.amount:0,paused=r.pausedBy?.includes(s.player),otherPaused=r.pausedBy?.includes(from.owner)||r.pausedBy?.includes(to.owner);
 const voyage=s.naval.voyages?.find(v=>v.routeId===r.id&&[v.buyer,v.seller,v.vesselOwner].includes(s.player));
 const staging=s.naval.fleets?.find(f=>f.owner===s.player&&f.order?.kind==='freight'&&f.order.target===r.id);
 const status=last?.reason==='navigation'?['Navigation trouble at sea; arrival and payment delayed','海上航行受阻；抵港与付款延后']:last?.reason==='congestion'?['Waiting for a free harbor berth; delivery and payment delayed','等待空闲港口泊位；交付与付款延后']:last?.reason==='stocked'&&r.good==='grain'&&from.owner!==to.owner?['Grain reserve sufficient; no purchase','储粮充足，本月未购买']:reasons[last?.reason];
 const throughput=to.owner===s.player?` · ${zh?'每月卸货船数':'Arrivals per month'} ${harborTradeCapacity(s,to)}`:'';
 const summary=(paused?(zh?'已按你的命令暂停':'Paused by your order'):otherPaused?(zh?'港口控制者已暂停商路':'Paused by port owner'):last?esc(n(status||[last.reason,last.reason],zh)):(zh?'等待己方首次航行':'Awaiting first voyage under your control'))+throughput;
 const toggle=typeof r.id==='string'?`<button data-toggle-trade="${esc(r.id)}">${paused?(zh?'恢复商路':'RESUME ROUTE'):to.owner===s.player?(zh?'暂停进口':'PAUSE IMPORTS'):(zh?'暂停出口':'PAUSE EXPORTS')}</button>`:'';
 const voyageProgress=voyage?.phase==='return'&&!voyage.path.length&&voyage.cargo?(zh?'等待卸货':'Awaiting unloading'):voyage?.phase==='outbound'&&!voyage.path.length&&last?.reason==='blockade'?(zh?'封锁港外等待':'Waiting outside blockaded port'):voyage?.phase==='outbound'&&voyage.congestedMonths?(zh?`等待泊位 ${quantity(voyage.congestedMonths)} 个月`:`Waiting for a berth ${quantity(voyage.congestedMonths)} month(s)`):`${zh?'预计还需':'Estimated sailing time'} ${quantity(Math.max(1,voyage?.path.length||0))} ${zh?'个月':'month(s)'}`;
 const month=(s.year>0?s.year-1:s.year)*12+s.month;
 const support=(s.naval.marketSupport?.[r.to]||[]).filter(entry=>entry.good===r.good&&entry.until>month);
 const supportAmount=support.reduce((sum,entry)=>sum+entry.amount,0),nextExpiry=support.length?Math.min(...support.map(entry=>entry.until-month)):0;
 const supportNote=supportAmount&&to.owner===s.player?`<p>${zh?'这类进口商品记录的临时满意度收益':'Recorded temporary civic lift from this imported good'} +${quantity(supportAmount)} · ${zh?'最早一批将在':'Earliest lot expires in'} ${quantity(nextExpiry)} ${zh?'个月后到期':'month(s)'}</p>`:'';
 const stagingNote=staging?`<p>${zh?'己方商船正驶向出发港':'Your merchant vessels are sailing to the departure harbor'} ${esc(siteName(s,r.from,zh))} · ${zh?'预计航程':'Estimated sailing time'} ${quantity(Math.max(1,staging.order.path.length))} ${zh?'个月；途中仍有风暴和敌舰风险。':'month(s); storms and hostile fleets remain possible.'}</p>`:'';
 const ownLoad=to.owner===s.player?` · ${zh?'当前装载上限':'Current loading limit'} ${quantity(merchantShipmentCapacity(s,r))}`:'';
 return `<article class="naval-card"><h3>${name}</h3><p>${good} · ${zh?'基础合约量':'Base contract volume'} ${quantity(r.volume)}${ownLoad} · ${zh?'本月交付':'Delivered this month'} ${quantity(deliveredNow)}</p><p>${zh?'航路安全':'Route security'} ${quantity(last?.security)}% · ${zh?'状态':'Status'}: ${summary}</p>${voyage?`<p>${voyage.phase==='return'?(zh?'商船返航':'Merchant returning'):(zh?'在途货物':'Cargo at sea')} ${quantity(voyage.cargo)} · ${esc(n(zone(voyage.zone)?.name,zh))} · ${voyageProgress}</p>`:''}${last?`<p>${zh?'单价':'Unit price'} ${quantity(last.unitPrice)}¤ · ${zh?'实际付款':'Paid'} ${quantity(last.paid)}¤${last.marketBenefit?` · ${zh?'目的港满意度':'Destination civic satisfaction'} +${quantity(last.marketBenefit)}`:''}${['raid','piracy'].includes(last.reason)?` · ${zh?'被夺货物':'Cargo seized'} ${quantity(last.captured)}`:''}</p>`:''}${stagingNote}${supportNote}${toggle}</article>`;
}
export function renderNavalPanel({state:s,lang,root,section='fleets',onAction,onZone,onPort}){const zh=lang==='zh',own=s.naval.fleets.filter(f=>f.owner===s.player),activeOwn=own.filter(f=>f.hull>0&&Object.values(f.ships||{}).some(count=>count>0)),ports=s.regions.filter(r=>r.owner===s.player&&r.port),yards=ports.filter(r=>r.buildings?.includes('shipyard'));
 const selected=labels[section]?section:'fleets';root.innerHTML=`<div class="naval-tabs">${Object.entries(labels).map(([id,label])=>`<button data-naval-tab="${id}" ${selected===id?'aria-current="page"':''}>${n(label,zh)}</button>`).join('')}</div><p id="naval-feedback" role="status"></p><div class="naval-content"></div>`;
 const content=root.querySelector('.naval-content'),act=(fn)=>{const result=fn();if(result?.ok){onAction(selected);return}const reason=result?.reason==='contract'?(zh?'商路已关闭或双方不再允许停靠':'The route is closed or harbor access is no longer agreed'):result?.reason==='merchant'?(zh?'需要有足够水手的空闲商船':'An idle merchant vessel with enough crew is required'):result?.reason==='war'?(zh?'商路不涉及交战敌方':'Route does not serve a wartime enemy'):result?.reason==='warships'?(zh?'封锁需要有足够水手、补给和船况的战船':'A blockade needs crewed, supplied and seaworthy warships'):result?.reason==='operational-warships'?(zh?'巡逻、护航和袭扰需要有足够水手、补给和船况的战船':'Patrol, escort and raid need crewed, supplied and seaworthy warships'):result?.reason==='port'?(zh?'两支舰队须在同一己方港口待命，且不能有航行任务或待任舰长':'Both fleets must be idle in the same friendly port, with no pending donor commander or voyage'):result?.reason==='ships'?(zh?'两支舰队都需要可用船只':'Both fleets need usable ships'):(result?.reason|| (zh?'条件不满足':'requirements not met'));root.querySelector('#naval-feedback').textContent=zh?`无法执行：${reason}`:`Unavailable: ${reason}`};
 if(selected==='fleets')content.innerHTML=activeOwn.map(f=>{const composition=Object.entries(f.ships).filter(([,v])=>v>0).map(([id,v])=>`${esc(n(SHIPS[id]?.name,zh))} ×${v}`).join(' · ');const commander=f.commanderId?s.world.characters[f.commanderId]:null;const people=Object.entries(s.world.characters).filter(([id,p])=>p.alive&&p.faction===s.player&&!p.missing&&!p.travel&&p.loyalty>=35&&!officeOf(s,s.player,id)&&!s.armies.some(a=>a.characterId===id)&&!s.naval.fleets.some(x=>x.commanderId===id||x.pendingCommanderId===id)&&!s.naval.jobs.some(j=>j.characterId===id)).slice(0,60);const availableOrderKinds=availableFleetOrders(f,s),startingOrder=availableOrderKinds[0][0];return `<article class="naval-card"><h3>⚓ ${esc(n(f.name,zh))}</h3><p>${esc(n(zone(f.zone)?.name,zh))}${f.port?' · '+esc(siteName(s,f.port,zh)):''} · ${composition||'—'}</p>${f.port&&f.hull<100?`<p class="naval-note" data-hull-repair="${esc(f.id)}">${esc(hullRepairNote(s,f,zh))}</p>`:""}<div class="naval-stats"><span>${zh?'水手':'Sailors'} ${f.sailors}</span><span>${zh?'士气':'Morale'} ${f.morale}</span><span>${zh?'船况':'Hull'} ${f.hull}%</span><span>${zh?'补给':'Supply'} ${f.supply}%</span></div><p>${zh?'舰长':'Commander'}: ${commander?esc(n(CHARACTER_CATALOG[f.commanderId]?.name,zh)):(zh?'未任命':'Unassigned')}${commander?` · ${zh?'海军能力':'Naval skill'} ${navalCommanderAptitude(commander)}/100`:''} · ${zh?'命令':'Order'}: ${f.order?esc(n(f.order.reportId?orders.pursue:(orders[f.order.kind]||[f.order.kind,f.order.kind]),zh)):(f.reserve?(f.mobilizing?(zh?'整备中':'Mobilizing'):(zh?'封存中':'In reserve')):(zh?'待命':'Idle'))}</p><div class="naval-action"><select data-commander="${f.id}"><option value="">${zh?'任命舰长':'Appoint commander'}</option>${people.map(([id,p])=>`<option value="${esc(id)}">${esc(n(CHARACTER_CATALOG[id]?.name,zh))} · ${zh?'海军能力':'Naval skill'} ${navalCommanderAptitude(p)}/100</option>`).join('')}</select><button data-appoint="${f.id}" ${f.commanderId||f.pendingCommanderId?'disabled':''}>${zh?'任命':'APPOINT'}</button></div><p class="naval-note">${zh?'海军能力是游戏数值，并非史料测量；任职与海战可提高它。':'Naval skill is a game rating, not a historical measurement; service and battles can improve it.'}</p>${canUseBattleTactics(f)?`<div class="naval-action"><label for="fleet-tactic-${f.id}">${zh?'海战战术':'Battle tactic'}</label><select id="fleet-tactic-${f.id}" data-fleet-tactic="${f.id}">${Object.entries(NAVAL_TACTICS).map(([id,t])=>`<option value="${id}" ${(f.tactic||'formation')===id?'selected':''}>${esc(n(t.name,zh))}</option>`).join('')}</select><button data-set-tactic="${f.id}" ${f.reserve||f.mobilizing||f.order?.armyId||f.lastTacticChange===s.year*12+s.month?'disabled':''}>${zh?'设定':'SET'}</button></div><p class="naval-note">${esc(n(NAVAL_TACTICS[f.tactic||'formation']?.description,zh))}</p>`:`<p class="naval-note">${zh?'海战战术需要有水手的战船或军用运输船。':'Battle tactics require a crewed warship or military transport.'}</p>`}<div class="naval-action"><select data-order-kind="${f.id}">${options(availableOrderKinds,zh)}</select><select data-order-target="${f.id}">${options(targetOptions(s,s.player,startingOrder,zh),zh)}</select><button data-order="${f.id}" ${f.reserve||f.mobilizing?'disabled':''}>${zh?'下令':'ORDER'}</button></div><p class="naval-note" data-recon-risk="${f.id}" hidden>${zh?'海上侦察可能失手或被敌方发现；舰队可能交战，任务后仍留在海上。':'Naval scouts may miss contacts or be spotted; combat is possible, and the fleet remains at sea.'}</p><div class="naval-action">${f.reserve?`<button data-mobilize="${f.id}" ${f.mobilizing?'disabled':''}>${f.mobilizing?(zh?'整备中':'MOBILIZING'):(zh?'重新整备 · 6¤ + 2粮 · 2个月':'MOBILIZE · 6¤ + 2 food · 2 months')}</button>`:`<button data-reserve="${f.id}" ${!f.port||f.order?'disabled':''}>${zh?'封存舰队':'LAY UP FLEET'}</button>`}</div><p class="naval-note">${zh?'封存后战舰基础维护费降至15%（至少1¤），停用运兵；混编商船会分成独立船队，仍可贸易。遭突袭时战舰战力仅40%，重新整备需两个月。':'Reserve cuts warship base upkeep to 15% (minimum 1¤) and suspends transport. Merchants in a mixed fleet form a separate flotilla and may keep trading. Reserved warships have 40% combat readiness if attacked; mobilization takes two months.'}</p><p class="naval-note" data-reserve-harbor="${esc(f.id)}">${esc(reserveHarborNote(s,f,zh))}</p>${mergeControl(s,f,own,zh)}</article>`}).join('')+`<article class="naval-card"><h3>${zh?'海上运兵':'ARMY TRANSPORT'}</h3><p>${zh?'军队须位于己方港口，且有足够空闲运输船。':'An army needs a friendly port and enough idle transports.'}</p>${s.armies.filter(a=>a.owner===s.player&&s.regions.find(r=>r.id===a.region)?.port).map(a=>{const destinations=adjacent(a.region,s).filter(e=>e.sea&&previewMarch(s,a.id,e.to).ok);return `<div class="naval-action"><span>${esc(n(a.name,zh))}</span><select data-transport-target="${a.id}">${options(destinations.map(e=>[e.to,s.regions.find(r=>r.id===e.to).name]),zh)}</select><button data-transport="${a.id}" ${destinations.length?'':'disabled'}>${zh?'启航':'EMBARK'}</button></div>`}).join('')||`<p>${zh?'当前没有在港口待命的军队。':'No army is waiting in a port.'}</p>`}</article>`;
 if(selected==='fleets')for(const [index,f] of activeOwn.entries()){
  if(f.order?.kind!=='screen')continue;
  const convoy=troopConvoys(s,s.player).find(c=>c.id===f.order.target);
  if(!convoy)continue;
  const note=document.createElement('p');note.className='naval-note';note.dataset.screen=f.id;
  const together=f.zone===convoy.zone;
  note.textContent=n(convoy.name,zh)+' · '+(together?(zh?'已会合，同海区共同迎战。':'Joined. Both fleets fight together in this zone.'):(zh?'正在追赶，尚未提供保护。':'Catching up. No protection until rendezvous.'));
  content.querySelectorAll('.naval-card')[index]?.append(note);
 }
 if(selected==='fleets')for(const [index,f] of activeOwn.entries()){
  if(f.port||f.order||f.reserve||f.mobilizing)continue;
  const card=content.querySelectorAll('.naval-card')[index];
  if(!card)continue;
  const nearest=ports.map(port=>({port,path:seaRoute(f.zone,portZone(port.id))})).filter(option=>option.path).sort((a,b)=>a.path.length-b.path.length||a.port.id.localeCompare(b.port.id))[0];
  const note=document.createElement('p');note.className='naval-note';note.dataset.idleSeaWarning=f.id;
  if(!nearest){note.textContent=zh?`舰队在海上待命，每月维护 ${fleetUpkeepDue(f)}¤；目前没有可达的己方港口，无法封存。`:`This fleet is idle at sea and costs ${fleetUpkeepDue(f)}¤/month. No reachable friendly port is available for laying it up.`;card.append(note);continue}
  const laidUp=fleetUpkeepDue({...f,port:nearest.port.id,reserve:true}),risk=seaRiskText(s,s.player,f.zone,portZone(nearest.port.id),zh,false);
  note.textContent=zh?`舰队在海上待命，每月维护 ${fleetUpkeepDue(f)}¤。可命其驶向${siteName(s,nearest.port.id,true)}；若该港仍属己方且舰队抵达，封存后预计每月 ${laidUp}¤。途中仍有航行与敌舰风险。${risk?' '+risk:''}`:`This fleet is idle at sea and costs ${fleetUpkeepDue(f)}¤/month. Order it to ${siteName(s,nearest.port.id,false)}; if the harbor stays friendly and the fleet arrives, laying it up would cost about ${laidUp}¤/month. Sailing and hostile fleets remain risks.${risk?' '+risk:''}`;
  const row=document.createElement('div');row.className='naval-action';const button=document.createElement('button');button.dataset.returnNearest=f.id;button.textContent=zh?`驶向${siteName(s,nearest.port.id,true)}`:`RETURN TO ${siteName(s,nearest.port.id,false).toUpperCase()}`;
  button.onclick=()=>act(()=>onAction('order',f.id,'return',nearest.port.id));row.append(button);card.append(note,row);
 }
 if(selected==='fleets')for(const [index,f] of activeOwn.entries())if(f.order?.kind==='freight'){
  const route=s.naval.routes.find(r=>r.id===f.order.target),note=document.createElement('p');note.className='naval-note';
  note.textContent=route?(zh?`调往${siteName(s,route.from,true)}，沿海路还需约${Math.max(1,f.order.path.length)}个月；途中可能遭风暴或敌舰。`:`Staging for ${siteName(s,route.from,false)} by sea, about ${Math.max(1,f.order.path.length)} month(s) remaining; storms or hostile fleets are possible.`):(zh?'原商路已不存在；请命船队返回友方港口。':'The former route no longer exists; order a return to a friendly harbor.');
  content.querySelectorAll('.naval-card')[index]?.append(note);
 }
 if(selected==='fleets')for(const army of s.armies.filter(a=>a.owner===s.player&&!a.move&&!a.reconPending&&s.regions.find(r=>r.id===a.region)?.port)){
  const crossing=adjacent(army.region,s).filter(edge=>edge.sea).map(edge=>previewMarch(s,army.id,edge.to));
  const blocked=crossing.find(plan=>plan.reason==='transport-capacity'||plan.reason==='transport-fleet'||plan.reason==='transport');
  const row=[...content.querySelectorAll('[data-transport-target]')].find(select=>select.dataset.transportTarget===army.id)?.closest('.naval-action');
  if(!blocked||!row)continue;
  const note=document.createElement('p');note.className='naval-note';
  note.textContent=blocked.reason==='transport-capacity'?(zh?`军队 ${quantity(blocked.required)} 人；本港最大可用运输舰队仅能搭载 ${quantity(blocked.available)} 人。需要在同一舰队增加运输船；若本港没有船厂，先建设港口和船厂。`:`Army ${quantity(blocked.required)}; the largest ready fleet here carries ${quantity(blocked.available)}. Add transports to that fleet; build a port and shipyard here first if needed.`):blocked.reason==='transport-fleet'?(zh?'本港舰队缺少水手、补给或船况不足，或正被封存、整备、占用。':'Docked transports need crews, supplies and sound hulls, and cannot be reserved, mobilizing or already committed.'):(zh?'渡海还需要8国库。':'A crossing needs 8 treasury.');
  row.after(note);
 }
 if(selected==='fleets')content.insertAdjacentHTML('afterbegin',`<p class="naval-note">${zh?'只能根据本月或上月的敌舰目击发起追击。新报告可改变航线，情报超过两个月便停止追击。':'Start pursuit using sightings from this month or last month. New sightings can redirect the fleet. Pursuit ends once the sighting is over two months old.'}</p>`);
 if(selected==='fleets')own.forEach((f,index)=>{if(!f.order?.reportId)return;const sighting=s.naval.intel?.[s.player]?.[f.order.reportId],note=document.createElement('p');note.className='naval-note';note.textContent=sighting?zh?`上次目击：${n(zone(sighting.zone)?.name,true)} · ${campaignDate(sighting.year,sighting.month,true)} · ${estimatedShips(sighting,true)}；舰队可能已经转移。`:`Last sighting: ${n(zone(sighting.zone)?.name,false)} · ${campaignDate(sighting.year,sighting.month,false)} · ${estimatedShips(sighting,false)}; the fleet may have moved.`:zh?'上次目击报告已不可用。':'The last sighting is no longer available.';content.querySelectorAll('.naval-card')[index]?.append(note)});
 if(selected==='fleets'&&(s.naval.captives||[]).some(c=>c.owner===s.player&&['held','returning'].includes(c.status)))content.insertAdjacentHTML('beforeend',(s.naval.captives||[]).filter(c=>c.owner===s.player&&['held','returning'].includes(c.status)).map(c=>`<article class="naval-card"><h3>${zh?'被俘舰长':'CAPTURED COMMANDER'}</h3><p>${esc(n(CHARACTER_CATALOG[c.characterId]?.name,zh))} · ${c.status==='held'?(zh?'被敌方扣押':'Held by enemy'):(zh?`获释途中 · ${c.remaining}个月`:`Returning · ${c.remaining} month(s)`)}</p>${c.status==='held'?`<button data-ransom="${esc(c.characterId)}" ${s.factions[s.player].treasury<18?'disabled':''}>${zh?'支付赎金 · 18¤ / 2个月':'PAY RANSOM · 18¤ / 2 months'}</button>`:''}</article>`).join(''));
 if(selected==='fleets'){
  const idleOffshore=activeOwn.filter(f=>!f.port&&!f.order);
  if(idleOffshore.length)content.insertAdjacentHTML('afterbegin',`<p class="naval-note" role="status">${zh?'舰队在海上待命，补给会逐月消耗，仍可能遇到风暴或敌舰。可命令返航或执行其他任务：':'Idle offshore fleets consume supplies each month and remain exposed to storms and enemy ships. Order a return or another mission: '}${idleOffshore.map(f=>esc(n(f.name,zh))).join(' · ')}</p>`);
  const shortSupplied=activeOwn.filter(f=>!f.port&&f.supply<25&&!f.order?.armyId&&f.order?.kind!=='return');
  if(shortSupplied.length)content.insertAdjacentHTML('afterbegin',`<p class="naval-note" role="status">${zh?'海上舰队补给低于25%，持续驻留会削弱士气及战力；即使补给耗尽，仍可命令返航：':'Offshore fleet supplies are below 25%. Remaining at sea weakens morale and fighting power; a return order remains possible even with no supplies: '}${shortSupplied.map(f=>esc(n(f.name,zh))).join(' · ')}</p>`);
  const riverFleetPorts=ports.filter(r=>activeOwn.some(f=>f.port===r.id)&&!grandSeaDestinations(r.id).length);
  if(s.grandMap&&riverFleetPorts.length)content.insertAdjacentHTML('afterbegin',`<p class="naval-note">${zh?'这些港口可派舰队和商船，但不能让军队渡海：':'Fleets and merchants can sail from these harbors, but armies cannot embark there: '}${riverFleetPorts.map(r=>esc(n(r.name,zh))).join(' · ')}</p>`);
  const stock=ports.filter(r=>s.naval.provisions?.[r.id]?.owner===s.player&&s.naval.provisions[r.id].food>0);
  const transit=own.filter(f=>f.order?.kind==='supply');
  content.insertAdjacentHTML('afterbegin',`<article class="naval-card"><h3>${zh?'海运陆军补给':'MARITIME ARMY SUPPLY'}</h3><p>${zh?'从己方港口派出有商船或运兵船的舰队；装船时扣除粮食，抵港后可供给三段己方陆路内的战区；库存按附近军队人数逐月消耗。敌方封锁会阻止卸货。':'Dispatch merchant or transport hulls from a friendly port. Food is spent when loaded, then stored at the destination for theaters within three friendly land links. Nearby armies consume the stock each month. A blockade prevents unloading.'}</p>${stock.map(r=>`<p>${esc(n(r.name,zh))}: ${quantity(s.naval.provisions[r.id].food)} ${zh?'份粮':'food in store'}</p>`).join('')||`<p>${zh?'目前没有海运库存。':'No maritime stores are stocked.'}</p>`}${transit.map(f=>`<p>${esc(n(f.name,zh))} → ${esc(siteName(s,f.order.targetPort,zh))}: ${quantity(f.order.cargo)} ${zh?'份粮在途':'food in transit'}${f.order.blocked?(zh?' · 港口受封锁':' · port blockaded'):''}</p>`).join('')}</article>`);
 }
 if(selected==='fleets'){
  const stocks=ports.filter(r=>s.naval.provisions?.[r.id]?.owner===s.player&&s.naval.provisions[r.id].food>=4);
  const dispatches=stocks.map(port=>{
   const choices=s.armies.filter(a=>a.owner===s.player&&a.men>=1200).map(a=>({army:a,plan:wagonSupplyPlan(s,s.player,port.id,a.region)})).filter(x=>x.plan.ok);
   if(!choices.length)return '';
   return `<div class="naval-action"><span>${esc(n(port.name,zh))} · ${quantity(s.naval.provisions[port.id].food)} ${zh?'粮':'food'}</span><select data-wagon-target="${esc(port.id)}">${options(choices.map(({army,plan})=>[army.region,[`${n(army.name,false)} · ${plan.cost}¤ / ${plan.months}m / ${plan.expectedDelivery} food`,`${n(army.name,true)} · ${plan.cost}¤ / ${plan.months}月 / 到达${plan.expectedDelivery}粮`]]),zh)}</select><button data-wagon-port="${esc(port.id)}">${zh?'派出粮车':'SEND WAGONS'}</button></div>`;
  }).join('');
  const wagons=(s.naval.wagons||[]).filter(w=>w.owner===s.player).map(w=>`<p>${esc(siteName(s,w.from,zh))} → ${esc(siteName(s,w.to,zh))} · ${quantity(w.food)} ${zh?'粮在途':'food in transit'} · ${Math.ceil((w.path.length-w.index)/2)}${zh?'个月':'m'}</p>`).join('');
  const inland=Object.entries(s.naval.inlandProvisions||{}).filter(([,store])=>store.owner===s.player&&store.food>0).map(([id,store])=>`<p>${esc(siteName(s,id,zh))} · ${quantity(store.food)} ${zh?'粮在内陆库存':'food in inland store'}</p>`).join('');
  content.insertAdjacentHTML('beforeend',`<article class="naval-card"><h3>${zh?'内陆粮车':'INLAND SUPPLY WAGONS'}</h3><p>${zh?'从有海运存粮的己方港口，向相隔4—8段友方陆路的军队运粮。每月行进至多两段并消耗1粮；路线失守会损失余粮。到达后的有限库存支援当地和相邻战区。':'Cart food from a stocked friendly port to an army four to eight friendly land links away. Wagons cover up to two links and consume one food each month; a captured route loses the remaining cargo. The finite inland store supports the destination and adjacent theaters.'}</p>${dispatches||`<p>${zh?'没有可行的远程转运。':'No distant wagon route is currently available.'}</p>`}${wagons}${inland}</article>`);
 }
 if(selected==='yards')content.innerHTML=`<p class="naval-note">${zh?'下单时即扣除国库、材料和船员人力；船厂至少需要600名当地居民维持施工。每个港口只有一个船台。':'Construction costs and crew are committed when you place the order. A yard needs at least 600 local residents to keep working; each port has one berth.'}</p>`+yards.map(r=>{
  const q=s.naval.queues.find(q=>q.owner===s.player&&q.port===r.id),workers=shipyardWorkers(r),paused=!!q&&workers<SHIPYARD_MIN_WORKERS;
  const progress=q?`${paused?(zh?'劳动力不足，建造暂停':'Paused: too few workers'):(zh?'建造中':'Building')}: ${esc(n(SHIPS[q.type]?.name||[q.type,q.type],zh))} · ${q.remaining}${zh?'个月':' month(s)'}`:(zh?'船台空闲':'Berth available');
  return `<article class="naval-card"><h3>${esc(n(r.name,zh))}</h3><p>${zh?'当地居民':'Local residents'} ${quantity(workers)} / ${SHIPYARD_MIN_WORKERS} ${zh?'最低要求':'required'}</p><p>${progress}</p><div class="naval-action"><select data-ship-type="${r.id}">${options(Object.entries(SHIPS).map(([id,v])=>{
   const {months}=shipConstructionPlan(s,s.player,r.id,id);
   return [id,[v.name[0]+' · '+v.cost+'¤ / '+months+'m',v.name[1]+' · '+v.cost+'¤ / '+months+'月']];
  }),zh)}</select><button data-build-ship="${r.id}" ${q||workers<SHIPYARD_MIN_WORKERS?'disabled':''}>${zh?'建造':'BUILD'}</button><button data-port="${r.id}">${zh?'港口建设':'PORT WORKS'}</button>${q?`<button data-cancel-build="${r.id}">${zh?'取消造船':'CANCEL BUILD'}</button>`:''}</div><p class="naval-note" style="white-space:pre-line" aria-live="polite" data-ship-quote="${r.id}"></p>${q?`<p class="naval-note">${zh?'取消将归还已预留的水手兵源；已支付的国库与材料不返还。':'Canceling returns reserved crew manpower; spent treasury and materials are not refunded.'}</p>`:''}</article>`;
  }).join('');
  if(selected==='yards'&&s.grandMap){
   const inlandYards=yards.filter(r=>!grandSeaDestinations(r.id).length);
   if(inlandYards.length)content.insertAdjacentHTML('afterbegin',`<p class="naval-note">${zh?'这些船厂可以建造舰船和商船，但本港不能让军队渡海：':'These yards can build ships, but armies cannot embark from their harbors: '}${inlandYards.map(r=>esc(n(r.name,zh))).join(' · ')}</p>`);
  }
  if(selected==='yards')root.querySelectorAll('[data-cancel-build]').forEach(button=>button.onclick=()=>act(()=>onAction('cancel-build',button.dataset.cancelBuild)));
 if(selected==='jobs'){const candidates=Object.entries(s.world.characters).filter(([id,p])=>p.alive&&p.faction===s.player&&!p.missing&&!p.travel&&p.loyalty>=35&&!s.armies.some(a=>a.characterId===id)&&!s.naval.fleets.some(f=>f.commanderId===id||f.pendingCommanderId===id)&&!s.naval.jobs.some(j=>j.characterId===id));const effects={harbor:['Faster resupply and safer arrivals','加快补给并提高抵港安全'],engineer:['Faster hull repairs','加快船体维修'],trade:['Higher planned cargo into owned ports (up to 4 per ship); fewer navigation delays','驶往己方港口的计划货量提高（每艘最多 4）；降低航行延误风险'],supervisor:['Shorter shipbuilding time','缩短造船时间'],intelligence:['Narrower estimates on reconnaissance','侦察估计更精确']};content.innerHTML=`<p class="naval-note">${zh?'任命费 5¤，赴任需时；在职薪俸每月 1¤。经验与影响力会提高工作成效。':'Appointment costs 5¤ and takes travel time; salary is 1¤ monthly. Experience and influence improve effectiveness.'}</p>`+Object.entries(NAVAL_JOBS).map(([kind,role])=>{const eligible=role.port?ports.filter(r=>r.buildings?.includes(role.building)):[],current=s.naval.jobs.filter(j=>j.owner===s.player&&j.kind===kind);return `<article class="naval-card"><h3>${esc(n(role.name,zh))}</h3><p>${esc(n(effects[kind],zh))}</p>${current.map(j=>`<p>${esc(j.port?siteName(s,j.port,zh):(zh?'全国':'Realm'))} · ${esc(n(CHARACTER_CATALOG[j.characterId]?.name,zh))} · ${j.remaining?`${zh?'赴任中':'Traveling'} ${j.remaining}${zh?'月':'m'}`:`${zh?'任职经验':'Experience'} ${j.experience||0}`} <button data-dismiss-job="${kind}" data-job-port="${esc(j.port||'')}">${zh?'解除':'DISMISS'}</button></p>`).join('')}<div class="naval-action">${role.port?`<select data-job-port-select="${kind}">${options(eligible.map(r=>[r.id,r.name]),zh)}</select>`:''}<select data-job-person="${kind}"><option value="">${zh?'选择人物':'Select person'}</option>${options(candidates.map(([id])=>[id,CHARACTER_CATALOG[id]?.name||[id,id]]),zh)}</select><button data-appoint-job="${kind}" ${role.port&&!eligible.length?'disabled':''}>${zh?'任命':'APPOINT'}</button></div></article>`}).join('')}
 if(selected==='trade'){const reasons={paused:['Route paused','商路已暂停'],blockade:['Blocked by fleet','被舰队封锁'],war:['War closes route','战争中断航线'],diplomacy:['Hostile relations','敌对关系阻断贸易'],merchant:['No crewed merchant vessel at departure port','出发港缺少有水手的商船'],enroute:['Cargo at sea','货物在途'],closed:['Destination or contract changed; cargo returning','目的港或交易条件改变，货物返航'],raid:['Hostile trade raid','敌军袭扰商路'],piracy:['Unsafe waters','海盗风险'],payment:['Buyer cannot pay','买方无力支付'],'war-reserve':['Treasury reserved for wartime levy','国库留作战时征募'],capacity:['No stock or capacity','无库存或仓容'],'origin-stock':['No export stock at departure port','出发港没有可出口库存'],'destination-full':['Destination storage is full','目的港仓容已满'],stocked:['No current local demand','当地目前没有需求'],delivered:['Cargo delivered','货物已交付']};content.innerHTML=`<p class="naval-note">${zh?'商船逐月航行，抵港后才付款。城市商品在目的港消费，每份最多增加1点当地满意度，最高80；收益维持24个月，之后原有变化仍会保留。这是市场活力的游戏抽象。同国粮食和建材航线暂不自动启航；军粮可使用海运陆军补给。':'Merchant cargo sails month by month and is paid for on arrival. City goods are consumed at the destination; each unit adds up to 1 local civic satisfaction, capped at 80. The benefit lasts 24 months; other civic changes remain. This is a game abstraction of market access. Domestic grain and material routes do not sail automatically; use maritime army supply for grain needed at a front.'}</p>`+s.naval.routes.map(r=>tradeCard(s,r,zh,reasons)).join('')}
 if(selected==='trade'){
  const relevant=(s.naval.disputes||[]).filter(d=>[d.buyer,d.seller].includes(s.player));
  const disputes=[...relevant.filter(d=>d.status==='open').reverse(),...relevant.filter(d=>d.status!=='open').slice(-5).reverse()];
  if(disputes.length)content.insertAdjacentHTML('beforeend',`<h3>${zh?'商船交易争议':'MERCHANT CLAIMS'}</h3>`+disputes.map(d=>{
   const buyer=d.buyer===s.player,other=buyer?d.seller:d.buyer,open=d.status==='open';
   const atWar=s.wars.some(w=>w.includes(d.buyer)&&w.includes(d.seller));
   const counterparty=esc(n(FACTIONS[other]?.short||[other,other],zh));
   const status=open?(zh?'未结清':'Open'):(zh?'已结清':'Settled');
   const canPay=s.factions[s.player].treasury>=d.compensation&&!atWar;
   const button=buyer&&open?`<button data-settle-dispute="${esc(d.id)}" ${canPay?'':'disabled'}>${zh?'赔付运费':'PAY FREIGHT CLAIM'} · ${quantity(d.compensation)}¤</button>${canPay?'':`<small>${atWar?(zh?'交战期间无法结算。':'Settlement is unavailable during war.'):(zh?'国库不足以赔付运费。':'Treasury is too low to pay freight.')}</small>`}`:'';
   return `<article class="naval-card"><h4>${esc(siteName(s,d.from,zh))} → ${esc(siteName(s,d.to,zh))} · ${campaignDate(d.year,d.month,zh)}</h4><p>${counterparty} · ${quantity(d.cargo)} ${esc(n(goods[d.good]||[d.good,d.good],zh))} · ${status}. ${zh?'抵港时未付款，货物已返航；索赔仅补偿航程费用。':'No payment on arrival; cargo returned. The claim covers freight only.'}</p>${button}</article>`;
  }).join(''));
 }
 if(selected==='reports'){
  const visible=s.naval.reports.filter(r=>r.kind==='battle'&&ownBattleIds(r,s.player,own).length||r.owner===s.player||r.raider===s.player||r.kind==='scandal'&&r.victims?.includes(s.player)||['harbor-congestion','merchant-dispute','merchant-dispute-settled'].includes(r.kind)&&r.seller===s.player||r.kind==='navigation-delay'&&[r.seller,r.vesselOwner].includes(s.player)).slice(0,20);
  content.innerHTML=visible.map(r=>{
   if(r.kind==='station-ended'){
    const fleet=esc(n(r.fleetName||[r.fleetId,r.fleetId],zh)),mission=esc(n(orders[r.mission]||[r.mission,r.mission],zh));
    const next=r.to?(zh?`舰队正返航至${esc(siteName(s,r.to,zh))}。`:`The fleet is returning to ${esc(siteName(s,r.to,zh))}.`):(zh?'暂时没有可达的友方港口；航路恢复后请下达返航命令。':'No friendly harbor is reachable; order a return when a route opens.');
    return `<article class="naval-card"><h3>${zh?'海上任务结束':'SEA MISSION ENDED'} · ${campaignDate(r.year,r.month,zh)}</h3><p>${fleet} · ${mission} · ${esc(n(zone(r.zone)?.name,zh))}. ${zh?'补给不足，任务已停止。':'Stores ran low and the mission stopped.'} ${next}</p></article>`;
   }
   if(r.kind==='blockade-ended'){
    const target=esc(siteName(s,r.targetPort,zh)),fleet=esc(n(r.fleetName||[r.fleetId,r.fleetId],zh));
    const cause=r.reason==='stores'?(zh?'补给不足，舰队无法继续封锁。':'Stores ran low; the fleet can no longer maintain the blockade.'):(zh?'可用战船或水手不足，舰队无法继续封锁。':'The fleet lacks fit warships or crew to maintain the blockade.');
    const next=r.to?(zh?`正在返航至${esc(siteName(s,r.to,zh))}。`:`Returning to ${esc(siteName(s,r.to,zh))}.`):r.reason==='stores'?(zh?'目前没有可达的友方港口；航路恢复后请下达返航命令。':'No friendly harbor is reachable; order a return when a route opens.'):(zh?'如需继续封锁，请先整备战船。':'Refit the warships before ordering another blockade.');
    return `<article class="naval-card"><h3>${zh?'封锁结束':'BLOCKADE ENDED'} · ${campaignDate(r.year,r.month,zh)}</h3><p>${fleet} · ${target}. ${cause} ${next}</p></article>`;
   }
   if(r.kind==='interrupted-grain-shortage'){
    const ports=(Array.isArray(r.ports)&&r.ports.length?r.ports:[r.port]).filter(Boolean);
    const mixed=r.cause==='mixed'&&r.causes?.includes('navigation')?r.causes.map(id=>n(({blockade:['Fleet blockade','舰队封锁'],congestion:['Harbor congestion','港口拥堵'],navigation:['Navigation trouble','航行问题']})[id],zh)).filter(Boolean):null;
    const cause=r.cause==='blockade'?(zh?'舰队封锁阻止了交付。':'A fleet blockade prevented delivery.'):r.cause==='navigation'?(zh?'航行问题使商船未能按时抵港。':'Navigation trouble kept the ship from arriving on time.'):mixed?(zh?`${mixed.join('、')}共同推迟了交付。`:`${mixed.length===2?mixed.join(' and '):`${mixed.slice(0,-1).join(', ')}, and ${mixed.at(-1)}`} jointly delayed delivery.`):r.cause==='mixed'?(zh?'舰队封锁和港口拥堵共同推迟了交付。':'Fleet blockade and harbor congestion jointly delayed delivery.'):(zh?'港口拥堵推迟了交付。':'Harbor congestion delayed delivery.');
    const consequence=(r.shipments||1)>1?(zh?'这些粮船合计原本足以填补缺口；本月常规粮荒惩罚已生效。':'Together these shipments could have covered the deficit; normal shortage penalties have already applied this month.'):(zh?'这船粮食原本足以填补缺口；本月常规粮荒惩罚已生效。':'This shipment could have covered the deficit; normal shortage penalties have already applied this month.');
    return `<article class="naval-card"><h3>${zh?'受阻粮运与粮荒':(r.shipments||1)>1?'INTERRUPTED GRAIN SHIPMENTS':'INTERRUPTED GRAIN SHIPMENT'} · ${campaignDate(r.year,r.month,zh)}</h3><p>${ports.map(id=>esc(siteName(s,id,zh))).join(' / ')} · ${zh?'本月粮食缺口':'Food deficit this month'} ${quantity(r.deficit)} · ${zh?'滞留粮食':'Delayed grain'} ${quantity(r.cargo)}. ${cause} ${consequence}</p></article>`;
   }
   if(r.kind==='harbor-congestion')return `<article class="naval-card"><h3>${zh?'港口拥堵':'HARBOR CONGESTION'} · ${campaignDate(r.year,r.month,zh)}</h3><p>${esc(siteName(s,r.port,zh))} · ${zh?'等待卸货':'Awaiting unloading'} ${quantity(r.amount)} ${esc(n(goods[r.good]||[r.good,r.good],zh))}. ${zh?'交付与付款延期；仓库、船坞或港口行政官可增加每月卸货船数。':'Delivery and payment are delayed. A warehouse, dockyard or harbor administrator increases monthly arrivals.'}</p></article>`;
   if(r.kind==='navigation-delay')return `<article class="naval-card"><h3>${zh?'商船航行受阻':'MERCHANT NAVIGATION DELAY'} · ${campaignDate(r.year,r.month,zh)}</h3><p>${esc(n(zone(r.zone)?.name,zh))} · ${esc(siteName(s,r.from,zh))} → ${esc(siteName(s,r.to,zh))} · ${zh?'船上货物':'Cargo aboard'} ${quantity(r.amount)} ${esc(n(goods[r.good]||[r.good,r.good],zh))}. ${zh?'航程增加一个月；货物仍在船上，抵港前不会交付或付款。':'The voyage takes one extra month; cargo remains aboard and no delivery or payment occurs before arrival.'}</p></article>`;
   if(['merchant-dispute','merchant-dispute-settled'].includes(r.kind))return `<article class="naval-card"><h3>${r.kind==='merchant-dispute'?(zh?'商船交易争议':'MERCHANT PAYMENT DISPUTE'):(zh?'运费索赔结清':'FREIGHT CLAIM SETTLED')} · ${campaignDate(r.year,r.month,zh)}</h3><p>${esc(siteName(s,r.from,zh))} → ${esc(siteName(s,r.to,zh))} · ${r.kind==='merchant-dispute'?(zh?'未付款货物':'Unpaid cargo')+' '+quantity(r.cargo)+' '+esc(n(goods[r.good]||[r.good,r.good],zh)):(zh?'运费赔付':'Freight paid')+' '+quantity(r.compensation)+'¤'}. ${r.kind==='merchant-dispute'?(zh?'货物返航，双方关系下降；买方可赔付运费。':'Cargo returns and relations fall; the buyer may compensate freight.'):(zh?'赔付已入卖方国库，双方关系恢复。':'The seller received compensation and relations recovered.')}</p></article>`;
   if(r.kind==='merchant-expedition')return `<article class="naval-card"><h3>${zh?'商船远航成果':'SUCCESSFUL MERCHANT EXPEDITION'} · ${campaignDate(r.year,r.month,zh)}</h3><p>${esc(siteName(s,r.from,zh))} → ${esc(siteName(s,r.to,zh))} · ${zh?'已交付':'Delivered'} ${quantity(r.amount)} ${esc(n(goods[r.good]||[r.good,r.good],zh))} · ${zh?'已付款':'Paid'} ${quantity(r.paid)}¤. ${zh?(r.leadBranch==='idea'?'商贸接触带来了国家理念':'商贸接触带来了物质技术'):(r.leadBranch==='idea'?'Commercial contact produced a national-idea research lead on':'Commercial contact produced a material research lead on')} ${esc(n(r.leadName,zh))}${zh?'的研究线索；六个月内可用，仍须投入研究。':'; it lasts six months and still requires paid research.'}</p></article>`;
   if(r.kind==='scandal'){
    if(!Array.isArray(r.victims))return `<article class="naval-card"><h3>${zh?'海盗资助丑闻':'PIRATE SPONSORSHIP EXPOSED'} · ${campaignDate(r.year,r.month,zh)}</h3><p>${esc(n(zone(r.zone)?.name,zh))} · ${zh?'旧存档未保存受影响国家与关系变化的明细。':'This older report did not preserve affected states or their relation changes.'}</p></article>`;
    const sponsor=esc(n(FACTIONS[r.owner]?.short||[r.owner,r.owner],zh)),victims=(r.victims||[]).map(id=>esc(n(FACTIONS[id]?.short||[id,id],zh))).join(' / '),loss=quantity(r.relationLoss??4);
    return `<article class="naval-card"><h3>${zh?'海盗资助丑闻':'PIRATE SPONSORSHIP EXPOSED'} · ${campaignDate(r.year,r.month,zh)}</h3><p>${esc(n(zone(r.zone)?.name,zh))} · ${zh?`证据指向${sponsor}资助当地海盗。`:`Evidence linked ${sponsor} to local pirates.`} ${r.owner===s.player?(zh?`合法性下降3；与${victims||'有关国家'}的关系各下降${loss}。`:`Legitimacy fell by 3; relations with ${victims||'affected states'} fell by ${loss} each.`):(zh?`与资助方的关系下降${loss}。`:`Relations with the sponsor fell by ${loss}.`)}</p></article>`;
   }
   if(r.kind==='mutiny'&&r.cargo)return `<article class="naval-card"><h3>${zh?'海军哗变':'NAVAL MUTINY'} · ${campaignDate(r.year,r.month,zh)}</h3><p>${esc(n(zone(r.zone)?.name,zh))} · ${zh?'船上粮食':'Food aboard'} ${quantity(r.cargo)}. ${r.returnPort?(zh?`补给任务取消；粮食随舰队返往${esc(siteName(s,r.returnPort,zh))}，抵港后入库。`:`Supply order canceled; the food is returning aboard the fleet to ${esc(siteName(s,r.returnPort,zh))} and will be restored on arrival.`):(zh?'没有可抵达的友方港口，粮食损失。':'No friendly harbor was reachable; the food was lost.')}</p></article>`;
   if(r.kind==='harbor-lost'){
    const copy=harborLossText(r,zh);
    return `<article class="naval-card"><h3>${zh?copy.title:'FLEET LOST HARBOR'} · ${campaignDate(r.year,r.month,zh)}</h3><p>${esc(n(r.fleetName,zh))} · ${esc(siteName(s,r.port,zh))} · ${esc(copy.description)}</p></article>`;
   }
   if(r.kind!=='battle')return `<article class="naval-card"><h3>${esc(n(({ 'pirate-raid':['Pirate raid','海盗袭击'],'trade-raid':['Trade raid','商路袭扰'],'trade-incident':['Neutral cargo incident','中立货物外交事件'],'pirate-clash':['Pirate clash','海盗交战'],scandal:['Diplomatic scandal','外交丑闻'],storm:['Storm damage','风暴损伤'],mutiny:['Naval mutiny','海军哗变'],'supply-delivery':['Army supplies delivered','陆军补给抵港'],'supply-blocked':['Supply convoy blocked','补给船受阻'],'supply-loss':['Supply cargo lost','补给货物损失'],'supply-return':['Supply cargo returned','补给货物返航'],'wagon-delivery':['Wagon supplies delivered','粮车补给送达'],'wagon-loss':['Wagon supplies lost','粮车补给损失']})[r.kind]||[r.kind,r.kind],zh))} · ${campaignDate(r.year,r.month,zh)}</h3><p>${esc(n(zone(r.zone)?.name,zh))}${r.port?` · ${esc(siteName(s,r.port,zh))}`:''}${r.to?` → ${esc(siteName(s,r.to,zh))}`:''}${r.cargo!=null?` · ${zh?'粮食':'Food'} ${quantity(r.cargo)}`:''}${['trade-raid','pirate-raid','trade-incident'].includes(r.kind)?` · ${zh?'夺得货物':'Cargo seized'} ${quantity(r.captured)} ${esc(n(goods[r.good]||[r.good,r.good],zh))}`:''}${r.recovered?` · ${zh?'收回货物':'Cargo recovered'} ${quantity(r.recovered.amount)} ${esc(n(goods[r.recovered.good]||[r.recovered.good,r.recovered.good],zh))}`:''}</p>${pirateClashHtml(r,zh)}${r.transportDisruptions?transportDisruptionHtml(s,r,Object.keys(r.transportDisruptions).filter(id=>own.some(f=>f.id===id)),zh):''}</article>`;
   const factors=r.factors?.[s.player];
   const ownIds=ownBattleIds(r,s.player,own),total=field=>ownIds.every(id=>Number.isFinite(r.losses?.[id]?.[field]))?ownIds.reduce((v,id)=>v+r.losses[id][field],0):'—';
   const ownLoss=total('sailors'),ownShips=total('sunk');
   return `<article class="naval-card"><h3>${r.coordinated?(zh?'协同海战':'COORDINATED NAVAL BATTLE'):(zh?'海战':'NAVAL BATTLE')} · ${campaignDate(r.year,r.month,zh)}</h3><p>${esc(n(zone(r.zone)?.name,zh))} · ${r.winner===s.player?(zh?'己方获胜':'Friendly victory'):(zh?'己方失利':'Friendly defeat')}</p>${battleFleetHtml(r,ownIds,zh)}${ownIds.map(id=>fleetActionHtml(r,id,zh)).join('')}${ownIds.length>1?`<p>${zh?'己方合计':'Friendly total'} · ${zh?'己方水手伤亡':'Friendly sailor casualties'}: ${ownLoss} · ${zh?'沉船':'Ships sunk'}: ${ownShips}</p>`:''}<p>${factors?(zh?'己方天气系数':'Friendly weather factor')+': '+factors.weather+'% · '+(zh?'己方随机系数':'Friendly chance factor')+': '+factors.chance+'%':(zh?'原始天气记录':'Recorded weather')+': '+r.weather+'%'} · ${r.captured>0?(r.winner===s.player?(zh?'俘获敌舰':'Enemy ships captured'):(zh?'己舰被俘':'Friendly ships captured')):(zh?'俘获舰船':'Ships captured')}: ${r.captured||0}</p>${battleFactorsHtml(r,ownIds,zh)}${battleWithdrawalHtml(r,ownIds,zh)}${transportDisruptionHtml(s,r,ownIds,zh)}${r.capturedCommander?.owner===s.player?`<p>${zh?'己方舰长被俘，可在舰队页赎回。':'Our fleet commander was captured. Ransom is available on the Fleets tab.'}</p>`:r.capturedCommander?.holder===s.player?`<p>${zh?'敌方舰长被俘。':'An enemy fleet commander was captured.'}</p>`:''}${enemyLossHtml(r,s.player,zh)}</article>`;
  }).join('')||`<p>${zh?'尚无海上报告。':'No naval reports yet.'}</p>`;
 }
 if(selected==='intelligence'){
  const confidence={high:['High','高'],medium:['Medium','中'],low:['Low','低']};
  const source={harbor:['Harbor watch','港口瞭望'],recon:['Naval scouts','海军斥候'],sighting:['Sea sighting','海上目击'],battle:['Battle contact','海战接触']};
  const sightingCard=r=>`<article class="naval-card"><p>${esc(n(FACTIONS[r.owner]?.short||[r.owner,r.owner],zh))} · ${esc(n(zone(r.zone)?.name,zh))} · ${campaignDate(r.year,r.month,zh)} · ${freshness(maritimeReportAge(s,r),zh,hostile.includes(r))}</p><p>${zh?'来源':'Source'} ${esc(n(source[r.source]||['Unspecified','未注明'],zh))} · ${zh?'估计船数':'Estimated ships'} ${validFleetBand(r.range)?r.range.join('–'):(zh?'未知':'unknown')}${validFleetBand(r.warshipRange)?` · ${zh?'估计战船':'Estimated warships'} ${r.warshipRange[0]}–${r.warshipRange[1]}`:''} · ${zh?'可信度':'Confidence'} ${esc(n(confidence[r.confidence]||[r.confidence,r.confidence],zh))}</p></article>`;
  const hostile=reportedHostileFleets(s,s.player),other=reportedNonHostileFleets(s,s.player);
  content.innerHTML=`<h3>${zh?'敌方舰队目击':'HOSTILE FLEET SIGHTINGS'}</h3>${hostile.map(sightingCard).join('')||`<p>${zh?'暂无可靠的敌舰目击。':'No current hostile fleet sightings.'}</p>`}<h3>${zh?'非交战舰队目击':'NON-HOSTILE FLEET SIGHTINGS'}</h3>${other.map(sightingCard).join('')||`<p>${zh?'暂无近期非交战舰队目击。':'No recent non-hostile fleet sightings.'}</p>`}<h3>${zh?'海盗风险':'PIRATE RISK'}</h3><p>${zh?'商路安全度反映近期海盗与护航影响。巡逻舰可能遇到更强的海盗，交战前无法得知其确切船数。':'Route security reflects recent piracy and escort coverage. Patrols can meet stronger pirate groups; their exact ship count is unknown before combat.'}</p><p>${zh?'秘密资助海盗可能伤及自己的商路。外国巡逻、商船或海岸情报官可能发现资助关系；一旦曝光，合法性与对外关系会下降。':'Secretly funded pirates may still raid your own trade. Foreign patrols, merchants or coastal intelligence officers may expose the link; exposure harms legitimacy and foreign relations.'}</p>`+s.naval.pirates.map(p=>`<div class="naval-action"><span>${esc(p.id.replaceAll('-',' '))}</span><button data-support-pirates="${p.id}" ${p.backer===s.player||s.factions[s.player].treasury<12?'disabled':''}>${p.backer===s.player?(zh?'已经资助':'ALREADY FUNDED'):(zh?'秘密资助 · 12¤':'SECRET SUPPORT · 12¤')}</button></div>`).join('');
 }
 if(selected==='fleets')root.querySelectorAll('[data-appoint]').forEach(b=>{const f=own.find(x=>x.id===b.dataset.appoint);if(!f)return;const stats=b.closest('.naval-card').querySelector('.naval-stats');for(const value of [zh?`速度 ${fleetSpeed(f)} 海区/月`:`Speed ${fleetSpeed(f)} zones/month`,zh?`商货舱 ${fleetCargoCapacity(f)}`:`Trade cargo ${fleetCargoCapacity(f)}`,zh?`军需载量 ${(f.ships.transport||0)*3+(f.ships.merchant||0)*4}粮`:`Army supply capacity ${(f.ships.transport||0)*3+(f.ships.merchant||0)*4} food`,zh?`维护 ${fleetUpkeepDue(f)}¤/月`:`Upkeep ${fleetUpkeepDue(f)}¤/month`]){const item=document.createElement('span');item.textContent=value;stats.append(item)}if(f.pendingCommanderId){const note=document.createElement('small');note.textContent=zh?`舰长赴任中 · 约余${f.pendingMonths}个月`:`Commander traveling · ${f.pendingMonths} month(s) remaining`;b.parentElement.before(note)}if(f.commanderId||f.pendingCommanderId){const dismiss=document.createElement('button');dismiss.textContent=zh?'解除舰长':'DISMISS';dismiss.onclick=()=>act(()=>onAction('dismiss',f.id));b.parentElement.append(dismiss)}});
 root.querySelectorAll('[data-merge]').forEach(button=>button.onclick=()=>act(()=>onAction('merge',button.dataset.merge,root.querySelector(`[data-merge-donor="${button.dataset.merge}"]`).value)));
 root.querySelectorAll('[data-ship-type]').forEach(select=>{
  const id=select.dataset.shipType,card=select.closest('article');
  const refresh=()=>{
   const plan=shipConstructionPlan(s,s.player,id,select.value);
   card.querySelector('[data-ship-quote]').textContent=shipOrderText(plan,zh);
   card.querySelector('[data-build-ship]').disabled=!plan.ok;
  };
  select.onchange=refresh;
  refresh();
 });
 root.querySelectorAll('[data-set-tactic]').forEach(b=>b.onclick=()=>act(()=>onAction('tactic',b.dataset.setTactic,root.querySelector(`[data-fleet-tactic="${b.dataset.setTactic}"]`).value)));root.querySelectorAll('[data-ransom]').forEach(b=>b.onclick=()=>act(()=>onAction('ransom',b.dataset.ransom)));root.querySelectorAll('[data-reserve]').forEach(b=>b.onclick=()=>act(()=>onAction('reserve',b.dataset.reserve)));root.querySelectorAll('[data-mobilize]').forEach(b=>b.onclick=()=>act(()=>onAction('mobilize',b.dataset.mobilize)));root.querySelectorAll('[data-toggle-trade]').forEach(b=>b.onclick=()=>act(()=>onAction('toggle-trade',b.dataset.toggleTrade)));root.querySelectorAll('[data-naval-tab]').forEach(b=>b.onclick=()=>onAction(b.dataset.navalTab));root.querySelectorAll('[data-order-kind]').forEach(sel=>sel.onchange=()=>{const target=root.querySelector(`[data-order-target="${sel.dataset.orderKind}"]`);target.innerHTML=options(targetOptions(s,s.player,sel.value,zh,own.find(f=>f.id===sel.dataset.orderKind)?.port),zh);const note=root.querySelector('[data-recon-risk="'+sel.dataset.orderKind+'"]');if(note)note.hidden=sel.value!=='recon';const vessel=own.find(f=>f.id===sel.dataset.orderKind),button=root.querySelector(`[data-order="${sel.dataset.orderKind}"]`);button.disabled=!target.options.length||vessel?.reserve||vessel?.mobilizing;root.querySelector('#naval-feedback').textContent=target.options.length?'':sel.value==='raid'?(zh?'没有涉及交战敌方的商路。':'No wartime enemy trade route is available.'):(zh?'这项命令目前没有合法目标。':'No legal target is available for this order.');});root.querySelectorAll('[data-order]').forEach(b=>b.onclick=()=>act(()=>onAction('order',b.dataset.order,root.querySelector(`[data-order-kind="${b.dataset.order}"]`).value,root.querySelector(`[data-order-target="${b.dataset.order}"]`).value)));root.querySelectorAll('[data-appoint]').forEach(b=>b.onclick=()=>act(()=>onAction('appoint',b.dataset.appoint,root.querySelector(`[data-commander="${b.dataset.appoint}"]`).value)));root.querySelectorAll('[data-build-ship]').forEach(b=>b.onclick=()=>act(()=>onAction('build',b.dataset.buildShip,root.querySelector(`[data-ship-type="${b.dataset.buildShip}"]`).value)));root.querySelectorAll('[data-transport]').forEach(b=>b.onclick=()=>act(()=>onAction('transport',b.dataset.transport,root.querySelector(`[data-transport-target="${b.dataset.transport}"]`).value)));root.querySelectorAll('[data-support-pirates]').forEach(b=>b.onclick=()=>act(()=>onAction('support',b.dataset.supportPirates)));root.querySelectorAll('[data-port]').forEach(b=>b.onclick=()=>onPort(b.dataset.port));
 root.querySelectorAll('[data-wagon-port]').forEach(b=>b.onclick=()=>act(()=>onAction('wagon',b.dataset.wagonPort,root.querySelector(`[data-wagon-target="${b.dataset.wagonPort}"]`).value)));
 root.querySelectorAll('[data-settle-dispute]').forEach(b=>b.onclick=()=>act(()=>onAction('settle-dispute',b.dataset.settleDispute)));
 root.querySelectorAll('[data-appoint-job]').forEach(b=>b.onclick=()=>act(()=>onAction('appoint-job',b.dataset.appointJob,root.querySelector(`[data-job-port-select="${b.dataset.appointJob}"]`)?.value||'',root.querySelector(`[data-job-person="${b.dataset.appointJob}"]`).value)));root.querySelectorAll('[data-dismiss-job]').forEach(b=>b.onclick=()=>act(()=>onAction('dismiss-job',b.dataset.dismissJob,b.dataset.jobPort)));
 if(selected==='fleets')for(const select of root.querySelectorAll('[data-order-kind]'))select.addEventListener('change',()=>{
  const note=root.querySelector(`[data-recon-risk="${select.dataset.orderKind}"]`);
  if(!note)return;
  if(select.value==='freight'){note.hidden=false;note.textContent=zh?'商船按海路逐月转场，途中消耗补给，可能遭遇风暴或敌舰；合同若改变便返航。调船不保证货物能成交。':'Merchant vessels stage by sea month by month, consume supplies, and may face storms or hostile fleets. A changed contract sends them home. Staging does not guarantee a sale.'}
  else if(select.value==='recon')note.textContent=zh?'海上侦察可能失手或被敌方发现；舰队可能交战，任务后仍留在海上。':'Naval scouts may miss contacts or be spotted; combat is possible, and the fleet remains at sea.';
 });
 if(selected==='fleets')bindSeaRisk(s,s.player,zh,root,own);
}
