import {adjacent,previewMarch} from '../engine.js?v=world-main-merge-1';
import {arrivalAccess,marchBudget} from '../route-planner.js';
import {reportedFortification} from '../control-intelligence.js?v=world-main-merge-1';
import {marchReason} from '../movement-help.js?v=world-main-merge-1';

// A marker previews a single order, never an alternate route to the same theater.
// Do not read foreign garrisons, current control or unpublished defense levels.
export function marchDestinations(state,unit,language){
 if(!unit||unit.owner!==state.player||unit.men<=0||unit.move||unit.siege)return [];
 const zh=language==='zh',tariff=marchBudget(state,unit.owner);
 const text=(en,cn)=>zh?cn:en;
 return adjacent(unit.region).map(link=>{
  const id=link.to,region=state.regions.find(r=>r.id===id);
  if(!region)return null;
  const name=region.name[zh?1:0],plan=previewMarch(state,unit.id,id);
  const {food,treasury}=tariff.frontierCost;
  const cost=link.sea?text(`Sea transport · ${tariff.seaCost} treasury`,`海运 · 国库 ${tariff.seaCost}`):
   link.frontier?text(`Frontier · ${food} food + ${treasury} treasury`,`边疆 · 粮 ${food} + 国库 ${treasury}`):'';
  let kind,label,reason='',fort='',warning='';
  if(!plan.ok){
   kind=plan.reason;
   label=({peace:text('Access required','需通行权'),transport:text('Need funds','国库不足'),supply:text('Need food','缺粮'),snow:text('Snowbound','积雪封山'),reorganizing:text('Reorganizing','整编中')})[kind]||text('Blocked','不可通行');
   reason=kind==='transport'||kind==='supply'?label:marchReason(kind,language);
  }else{
   kind=plan.hostile?'hostile':!plan.reportedOwner?'unknown':plan.reportedOwner===unit.owner?'own':'permitted';
   label=({hostile:text('Hostile','敌方'),unknown:text('Unconfirmed','待核实'),own:text('Own','己方'),permitted:text('Passage','获准通行')})[kind];
   if(kind==='hostile'){
    const report=reportedFortification(state,unit.owner,id);
    if(report&&!report.stale)fort=text('Reported fort ','工事报告 ')+report.band.join('–');
   }
   if(kind==='permitted'&&!arrivalAccess(state,unit.owner,id,plan.reportedOwner,plan.months,true).allowed){
    warning=text('Passage expires before entry. Renew it or choose another route.','预计入境时许可已到期，请续约或另选路线。');
    label=text('Passage expiring','通行将过期');
   }
  }
  const time=plan.ok?plan.months+text('m','月'):'';
  const marker=[name,label,time,link.sea?text('Sea','海运'):link.frontier?text('Frontier','边疆'):'',fort].filter(Boolean).join(' · ');
  const detail=[name,reason||label,time,cost,fort,warning].filter(Boolean).join(' · ');
  return {id,kind,plan,marker,detail,cost,warning};
 }).filter(Boolean);
}
