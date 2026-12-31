import {grainSalePlan} from './reserve-grain.js?v=20261226h';
import {civicReliefPlan,emergencyReleasePlan,emergencyRelease} from './civic-relief.js?v=20261226j';
import {arrearsNotice} from './morale.js';
import {nationalBudget} from './national-budget.js?v=20261224i';
import {expensesThisMonth} from './expense-ledger.js?v=20261213';
import {fleetUpkeepDue,maritimeExchangePending} from './naval.js?v=20261224i';
const number=x=>(Object.is(x,-0)?0:Number(x)).toLocaleString(undefined,{maximumFractionDigits:1});
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function grainSalePanel(s,zh){
 const plan=grainSalePlan(s);
 if(!plan)return '';
 const {receipt,food,income,reserve,remaining}=plan;
 if(receipt)return `<p data-grain-receipt>${zh?`本月已售出 ${receipt.food} 粮食，国库收入 ${receipt.income}。十二个月内不可再次出售。`:`Sold ${receipt.food} grain for ${receipt.income} treasury this month. Another sale is possible in twelve months.`}</p>`;
 const recovery=s.wars.some(w=>w.includes(s.player))?'':zh?'战后第一年，内战双方仅在存粮至少 90 且每月粮食收支不为负时可清偿欠款。':'In the first year after the civil war, either side can settle debts with at least 90 grain and no projected food deficit. ';
 const notice=remaining?(zh?`还需等待 ${remaining} 个月。`:`Sale cooldown in months · ${remaining}.`):
  zh?`${recovery}负债时，每十二个月可按 2 粮换 1 金出售库存，上限 64 粮。须留下 ${reserve} 粮，含基本储备 45 和六个月的预计缺口。`:
  `${recovery}While in debt, sell up to 64 grain once per year at 2 grain per coin. Retain ${reserve} grain for a base stock of 45 plus six months of projected losses.`;
 return `<div class="war-contribution-panel" data-grain-sale><h3>${zh?'应急出售余粮':'Emergency grain sale'}</h3><p>${notice}</p>${plan.ok?`<button class="action" id="sell-reserve-grain">${zh?`出售 ${food} 粮食 · 国库 +${income}`:`Sell ${food} grain · Treasury +${income}`}</button>`:''}</div>`;
}
function releasePanel(s,zh){
 const plan=emergencyReleasePlan(s);
 if(!plan)return '';
 const receipt=plan.receipt;
 if(receipt)return `<p data-discharge-receipt>${zh?`本月已紧急遣散 ${number(receipt.released)} 人，其中 ${number(receipt.returned)} 人返回兵源池。`:`Emergency discharge this month: ${number(receipt.released)} soldiers. ${number(receipt.returned)} returned to the levy pool.`}</p>`;
 const smaller=emergencyReleasePlan(s,s.player,true).options;
 const rows=plan.options.flatMap(full=>[full,...smaller.filter(o=>o.id===full.id)]).map(o=>{
  const limited=smaller.includes(o);
  const army=esc(o.name?.[zh?1:0]||o.id),site=esc(o.site?.[zh?1:0]||'');
  const effects=zh?`遣散 ${number(o.released)} 人，剩余 ${number(o.remaining)} 人。兵源 +${number(o.returned)}，每月节省 ${number(o.saving)}¤，预计每月净收支 ${number(o.net)}¤。`:`Release ${number(o.released)}, leaving ${number(o.remaining)} soldiers. Levy pool +${number(o.returned)}. Monthly saving ${number(o.saving)}¤. Projected monthly balance ${number(o.net)}¤.`;
  return `<p>${army} · ${site} · ${effects}</p><button class="action" ${limited?'data-limited-discharge':'data-discharge'}="${esc(o.id)}">${limited?(zh?'部分遣散':'Limited discharge'):(zh?'紧急遣散':'Emergency discharge')} · ${army}</button>`;
 }).join('');
 return `<details class="war-contribution-panel" data-emergency-release><summary>${zh?'战时紧急遣散':'Emergency wartime discharge'} (${plan.options.length})</summary>
 <p>${zh?'负债且稳定度低于 45 时，每月可遣散一次。仅限己方领土上没有接敌、没有任务的军队。75% 返回兵源池，不立即退还军费。':'Once per month while in debt with stability below 45. Only idle armies on friendly ground without enemy contact qualify. 75% return to the levy pool. No immediate refund.'}</p>${rows}</details>`;
}

export function bindEmergencyRelease(root,s,lang,refresh){
 root.querySelectorAll('[data-discharge],[data-limited-discharge]').forEach(button=>button.onclick=()=>{
  const limited=button.hasAttribute('data-limited-discharge');
  const id=limited?button.dataset.limitedDischarge:button.dataset.discharge;
  const current=emergencyReleasePlan(s,s.player,limited)?.options.find(o=>o.id===id);
  if(!current)return refresh();
  const name=current.name?.[lang==='zh'?1:0]||id;
  if(!confirm(lang==='zh'?`确认从${name}遣散 ${current.released} 人？这支部队将剩下 ${current.remaining} 人。`:`Release ${current.released} from ${name}? Only ${current.remaining} soldiers will remain.`))return;
  emergencyRelease(s,id,s.player,limited);
  refresh();
 });
}
export function budgetHtml(s,lang,contribution=null,provisions=null,aerarium=null){
 const b=nationalBudget(s,s.player),spent=expensesThisMonth(s,s.player),zh=lang==='zh',row=(a,c,v)=>`<tr><td>${zh?c:a}</td><td>${typeof v==='string'?v:number(v)}</td></tr>`;
 const relief=civicReliefPlan(s),f=s.factions[s.player];
 const balance=f.treasury-relief.cost+b.projectedNet;
 const guidance=relief.paid
  ?(zh?'本月已拨款。':'Already funded this month.')
  :!relief.ok?(zh?'国库不足，无法拨款。':'Insufficient treasury for relief.')
  :zh?`拨款后国库 ${number(f.treasury-relief.cost)}，按当前收支估算，下月结算后为 ${number(balance)}。`
     :`Treasury after payment ${number(f.treasury-relief.cost)}. Projected after next settlement at current rates: ${number(balance)}.`;
 const risk=relief.ok&&balance<0?(zh?' 注意，预计下月会负债，稳定度将另减 3。':' Warning: projected debt would cost 3 stability next month.'):'';
 const reliefPanel=relief.reason==='campaign'||relief.reason==='stable'?'':`<div class="war-contribution-panel" data-relief-panel>
  <h3>${zh?'民生救济':'CIVIC RELIEF'} · ${zh?'稳定度':'Stability'} ${number(f.stability)}</h3>
  <p>${zh?'稳定度低于 45 时，每月可拨款一次。':'Once a month while stability is below 45.'} ${guidance}${risk}</p>
  <button class="action" id="civic-relief" ${relief.ok?'':'disabled'}>${zh?'拨款救济':'Fund relief'} · −${relief.cost}¤ · ${zh?'稳定度':'Stability'} +${relief.gain}</button></div>`;
 const rows=[
  row('Tax revenue','税收',b.tax),row('Army upkeep','陆军军费',-b.armyUpkeep),
  b.peace?row('Postwar rates · first 12,000 troops and regional provisions','战后减支 · 前12,000名士兵及地方粮耗',zh?`剩余 ${b.peace} 个月`:`${b.peace} months left`):'',
  b.homeIncome?row('Home domain dues · game estimate','本土领地收入 · 游戏估算',b.homeIncome):'',
  row('Office income','行政收入',b.officeIncome),row('Ideas: income / upkeep','理念收入／维持费',b.ideaIncome-b.ideaUpkeep),
  b.taxFarmingIncome?row('  of which tax farming','  其中包税制',b.taxFarmingIncome):'',
  b.taxFarmingRegionIds.length?row('  contracted provinces','  包税契约地区',b.taxFarmingRegionIds.map(id=>s.regions.find(r=>r.id===id)?.name?.[zh?1:0]||id).join(', ')):'',
  b.grainCommutation?row('Requisition grain commuted to cash','征粮折现收入',b.grainCommutation):'',
  row('Buildings: gross income / upkeep','建筑毛收入／维持费',b.buildingIncome+b.workshopMarketLoss-b.buildingUpkeep),
  b.workshopMarketLoss?row('Craft market saturation (after 30 workshops)','作坊市场饱和（超过30座）',-b.workshopMarketLoss):'',
  row('Fleet upkeep','舰队军费',-b.navyUpkeep),
  row('Naval officers','海军官员',-b.navalJobs),row('Administration','行政维持费',-b.administrationExpense),
  b.reviewExpense?row('Provincial tax review','行省税务复核',-b.reviewExpense):'',
  b.templeExpense?row('Egyptian temple revenue guarantees','埃及神庙收入保障',-b.templeExpense):'',
  row('Religious patronage','地方祭仪资助',-b.religiousExpense),row('Projected treasury change','预计国库变化',b.projectedNet),
  row('Construction paid this month','本月已付建造费',-spent.construction),row('Research paid this month','本月已付研究费',-spent.research),row('Idea and slot changes paid this month','本月已付理念与槽位变更费',-spent.policy),row('Construction materials bought this month','本月已付建筑材料采购费',-spent.materials),
  relief.paid?row('Civic relief paid this month','本月已付民生救济费',-f.lastCivicRelief.cost):'',
  b.tradeImportPaid?row('Maritime imports paid this month','本月已付海运进口费',-b.tradeImportPaid):'',
  s.aerariumSeizure?.year===s.year&&s.aerariumSeizure.month===s.month&&s.aerariumSeizure.owner===s.player?row('Roman public reserve taken this month','本月动用罗马公共金库',s.aerariumSeizure.income):'',
  row('Local food production','地方粮食产出',b.foodProduction),
  b.seasonalFood?row('  of which seasonal labor','  其中季节雇工',b.seasonalFood):'',
  b.granaryFood?row('Food held in provincial grain stores','行省储粮设施存粮',b.granaryFood):'',
  row('Army rations','军队口粮',-b.troopFood),
  row('Regional consumption','地方消耗',-b.regionalFood),
  b.requisitionLoss?row('Local stores recovery · production loss','地方储粮恢复 · 产量损失',-b.requisitionLoss):'',
  b.homeFood?row('Home domain stores · game estimate','本土领地储粮 · 游戏估算',b.homeFood):'',
  b.officeFood?row('Offices: food','官职粮食收益',b.officeFood):'',
  b.ideaFood?row('Ideas: food','理念粮食收益',b.ideaFood):'',
  b.buildingFood?row('Buildings: food','建筑粮食收益',b.buildingFood):'',
  b.tenantFood?row('Tenant crop shares','佃作分成粮食',-b.tenantFood):'',
  b.grainCommutation?row('Requisition grain withheld from stores','征粮折现减少入库粮',-b.grainCommutation):'',
  row('Projected food change','预计粮食变化',b.foodNet),row('Projected manpower gain','预计兵源恢复',b.manpowerNet)
 ].join('');
 const taxRates={low:.65,normal:1,high:1.4},currentRate=taxRates[s.factions[s.player].tax]||1;
 const taxForecast=Object.entries(taxRates).map(([level,rate])=>{
  const taxFarmingForecast=level==='low'?0:b.taxFarmingPotential;
  const projected=b.projectedNet+Math.round(b.tax*rate/currentRate-b.armyUpkeep)-Math.round(b.tax-b.armyUpkeep)+taxFarmingForecast-b.taxFarmingIncome;
  const basePressure={low:zh?'忠诚＋1、满意度＋2':'loyalty +1, satisfaction +2',normal:zh?'忠诚与满意度无基础变化':'no base loyalty or satisfaction change',high:zh?'忠诚−2、满意度−2':'loyalty −2, satisfaction −2'}[level];
  const farmingPressure=b.taxFarmingPotential?{low:zh?'包税制暂停':'tax farming paused',normal:zh?'包税地区每季额外−1忠诚及满意度':'tax farming provinces: −1 loyalty and satisfaction quarterly',high:zh?'包税地区每月额外−1忠诚及满意度':'tax farming provinces: −1 loyalty and satisfaction monthly'}[level]:'';
  const pressure=basePressure+(farmingPressure?`; ${farmingPressure}`:'');
  const name={low:zh?'低税':'Low tax',normal:zh?'标准税':'Normal tax',high:zh?'高税':'High tax'}[level];
  return `${name}${s.factions[s.player].tax===level?zh?'（当前）':' (current)':''}: ${zh?'预计国库':'projected treasury'} ${projected>=0?'+':''}${number(projected)}; ${pressure}`;
 }).join(' · ');
 const taxForecastHtml=`<p class="budget-tax-forecast">${zh?'税率选择（按目前领土与民心估算下一月；地方建筑、理念及其他事件会改变实际民心）：':'Tax choices (next month at current ownership and support; buildings, ideas and other events can change actual local support):'} ${taxForecast}${zh?'。':'.'}</p>`;
 const foodStores=s.factions[s.player].food,runway=b.foodNet<0&&foodStores>=0?Math.floor(foodStores/-b.foodNet)+1:null;
 const treasury=s.factions[s.player].treasury,cashRunway=b.projectedNet<0&&treasury>=0?Math.floor(treasury/-b.projectedNet)+1:null;
 const cashWarning=treasury<0
  ?`<p class="budget-runway">${arrearsNotice(zh,s.factions[s.player].unpaidMonths)}</p>`
  :cashRunway===null?'':`<p class="budget-runway">${zh?`若目前的每月收支不变，国库约${cashRunway}个月后会低于零；一次性支出、贸易、战事与领土变化可能使时间提前或推后。`:`At the current monthly rate, treasury may fall below zero in about ${cashRunway} month${cashRunway===1?'':'s'}; one-time spending, trade, war and territorial changes can move this date.`}</p>`;
 const fleetOptions=(s.naval?.fleets||[]).filter(f=>f.owner===s.player&&f.port&&s.regions.some(r=>r.id===f.port&&r.owner===s.player)&&!f.order&&!f.reserve&&!f.mobilizing&&f.hull>0&&(f.ships.light||f.ships.trireme||f.ships.quadrireme||f.ships.quinquereme)).map(f=>({name:esc(f.name?.[zh?1:0]||f.id),current:fleetUpkeepDue(f),reserved:fleetUpkeepDue({...f,reserve:true})})).filter(f=>f.current-f.reserved>=2).sort((a,b)=>(b.current-b.reserved)-(a.current-a.reserved));
 const candidate=fleetOptions[0],showFleetOption=!s.achievementState?.finalized&&b.projectedNet<0&&(treasury<0||cashRunway<=6)&&candidate;
 const fleetAdvice=showFleetOption?`<p class="budget-runway" data-fleet-budget-option>${zh?`${candidate.name}停泊待命，目前每月耗费${number(candidate.current)}¤。若在“精细战役地图 → 海军 → 舰队”中封存，预计降至${number(candidate.reserved)}¤；在其他条件不变时，每月国库预计由${number(b.projectedNet)}¤变为${number(b.projectedNet+candidate.current-candidate.reserved)}¤。封存会停用运兵，战备降至40%，重新整备需两个月；失港会终止维护费折扣。`:`${candidate.name} is idle in port and costs ${number(candidate.current)}¤/month. Laying it up in Detailed Atlas → Naval → Fleets would lower that to about ${number(candidate.reserved)}¤, changing projected treasury from ${number(b.projectedNet)}¤ to ${number(b.projectedNet+candidate.current-candidate.reserved)}¤/month if nothing else changes. Transport stops, battle readiness falls to 40%, and remobilization takes two months; losing the harbor ends the upkeep discount.`}</p>`:'';
 const budgetWarnings=taxForecastHtml+cashWarning+fleetAdvice+(runway===null?'':`<p class="budget-runway">${zh?`若每月收支不变，全国存粮约${runway}个月后会跌破零；行省储粮设施可能延后缺粮，贸易与战事也会改变结果。`:`At the current monthly rate, national food may fall below zero in about ${runway} month${runway===1?'':'s'}; provincial grain stores may delay the shortage, and trade or war can change this.`}</p>`);
 const reason=contribution?.reason,status=contribution?.ok?(zh?`从${contribution.regions}个稳定领土取得${contribution.income}国库；每处忠诚−5、满意度−4，国家稳定度−2。`:`Raise ${contribution.income} treasury from ${contribution.regions} stable territories; each loses 5 loyalty and 4 satisfaction, and national stability falls by 2.`):reason==='cooldown'?(zh?`还需等待${contribution.remaining}个月。`:`Available again in ${contribution.remaining} months.`):reason==='stability'?(zh?'国家稳定度须至少为40。':'National stability must reach 40.'):reason==='support'?(zh?'当前没有足够的稳定城镇愿意出资。':'Too few stable communities can contribute.'):reason==='campaign'?(zh?'战役已经正式结束。':'The campaign has ended.'):zh?'仅在与其他国家交战时可用。':'Available during a war with another state.';
 const contributionHtml=contribution?`<div class="war-contribution-panel"><h3>${zh?'战时城镇筹款':'WARTIME MUNICIPAL CONTRIBUTIONS'}</h3><p>${status}</p><button class="action" id="war-contribution" ${contribution.ok?'':'disabled'}>${zh?'征集战时款项':'COLLECT WAR CONTRIBUTIONS'}</button><p>${zh?'每12个月最多一次。凯撒在《内战记》1.6.8中指称对手向意大利城镇征款；此行动的数值与社会后果属于游戏设计。':'At most once every 12 months. Caesar alleges municipal contributions in Civil War 1.6.8; the amounts and social consequences here are game design.'} <a href="https://classics.andrewgadsden.com/library/caesar/de-bello-civili/1?line=76" target="_blank" rel="noopener noreferrer">${zh?'查看原文':'Primary text'}</a></p></div>`:'';
 const supplyReason=provisions?.reason,supplyStatus=provisions?.ok?(zh?`从${provisions.regions}处己方城镇取得${provisions.food}粮食；每处忠诚−4、满意度−5，国家稳定度−2，未来三个月产量降低。`:`Gather ${provisions.food} food from ${provisions.regions} friendly communities; each loses 4 loyalty and 5 satisfaction, national stability falls by 2, and production falls for three months.`):supplyReason==='cooldown'?(zh?`还需等待${provisions.remaining}个月。`:`Available again in ${provisions.remaining} months.`):supplyReason==='storage'?(zh?'粮仓没有足够空间。':'Not enough storage capacity.'):supplyReason==='support'?(zh?'没有足够愿意提供储粮的稳定城镇。':'Too few stable communities have stores to contribute.'):supplyReason==='stability'?(zh?'国家稳定度须至少为40。':'National stability must reach 40.'):supplyReason==='campaign'?(zh?'战役已经正式结束。':'The campaign has ended.'):zh?'仅在与其他国家交战时可用。':'Available during a war with another state.';
 const supplyHtml=provisions?`<div class="war-contribution-panel"><h3>${zh?'紧急征集粮食':'EMERGENCY PROVISIONS'}</h3><p>${supplyStatus}</p><button class="action" id="emergency-provisions" ${provisions.ok?'':'disabled'}>${zh?'征集地方储粮':'GATHER LOCAL STORES'}</button><p>${zh?'每12个月最多一次。凯撒在《内战记》1.52记述从友好城镇紧急取得补给；数值和三个月的地方损失属于游戏设计。':'At most once every 12 months. Caesar describes seeking emergency supplies from friendly communities in Civil Wars 1.52; amounts and three-month local costs are game design.'} <a href="https://adfonteslibrary.org/work-caesar-civil-war#par-e6-p2" target="_blank" rel="noopener noreferrer">${zh?'查看原文':'Primary text'}</a></p></div>`:'';
 const reserveStatus=aerarium?.ok?(zh?`一次取得${aerarium.income}国库；合法性−${aerarium.legitimacyLoss}，罗马忠诚与满意度各−${aerarium.loyaltyLoss}。`:`Take ${aerarium.income} treasury once; legitimacy −${aerarium.legitimacyLoss}, Rome loyalty and satisfaction −${aerarium.loyaltyLoss} each.`):aerarium?.reason==='claimed'?(zh?'公共储备已动用；读档或重新占领罗马不会再次取得。':'The reserve has been taken; reloading or retaking Rome cannot pay it again.'):aerarium?.reason==='rome'?(zh?'须先控制罗马。':'Control Rome first.'):aerarium?.reason==='war'?(zh?'仅在与元老院交战时可动用。':'Available only during the war with the Senate.'):zh?'战役已结束。':'The campaign has ended.';
 const reserveHtml=aerarium?`<div class="war-contribution-panel"><h3>${zh?'罗马公共金库':'ROME PUBLIC RESERVE'}</h3><p>${reserveStatus}</p><button class="action" id="seize-aerarium" ${aerarium.ok?'':'disabled'}>${zh?'动用公共储备':'TAKE PUBLIC RESERVE'}</button><p>${zh?'这是可放弃的一次性政治决定。阿庇安《内战史》2.41记述凯撒在保民官反对下取走罗马公共金库；85国库及政治代价是游戏估算，不是史料金额。':'This optional political decision is available once. Appian, Civil Wars 2.41, describes Caesar taking Rome’s public reserve despite a tribune’s opposition. The 85 treasury and political costs are game estimates, not historical sums.'} <a href="https://scriptura.si/works/appian-civil-wars/10/" target="_blank" rel="noopener noreferrer">${zh?'查看原文':'Primary text'}</a></p></div>`:'';
 const due=maritimeExchangePending(s,s.player)?`<p data-exchange-due>${zh?'海上文化交流已有额外货物启航。下次季度结算稳定度 −1，同季只扣一次。撤下理念或失去目的港仍需承担。':'Maritime Cultural Exchange increased departing cargo. Stability −1 at the next quarterly review, once per quarter, even after retiring the idea or losing the port.'}</p>`:'';
 return `<section class="national-budget"><h3>${zh?'每月国家预算':'MONTHLY NATIONAL BUDGET'}</h3><table><tbody>${rows}</tbody></table>${due}${budgetWarnings}${grainSalePanel(s,zh)}${releasePanel(s,zh)}${reliefPanel}<p>${zh?'建造、研究、理念／槽位变更与建筑材料采购在下令时一次付费；本月已付费用不包含在预计下月国库变化中，建成后的维持费列于上方。新征召3000人消耗12–24国库（取决于地方设施）、6粮食、3000兵源；增援消耗24国库、6粮食、3000兵源并等待一个月；训练消耗8国库、2粮食并等待一个月。贸易、战斗、修船与事件可能使实际结算偏离预计值。粮仓容量和债务下限也会截断变化。':'Construction, research, idea or slot changes, and construction-material purchases are paid once when ordered. This month’s paid costs are separate from the projected next-month treasury change; ongoing building upkeep appears above. Raising 3,000 troops costs 12–24 treasury (depending on local facilities), 6 food and 3,000 manpower. Reinforcing costs 24 treasury, 6 food and 3,000 manpower and one month; training costs 8 treasury, 2 food and one month. Trade, combat, repairs and events can change the actual result. Storage caps and debt limits can truncate it.'}</p><p>${zh?'粮食库存低于零会损害军队、稳定度与地方民心；缺口达到8或20时惩罚加重，严重缺粮也会加快人口流失。':'Food stores below zero harm armies, stability and local support. Losses worsen when the deficit reaches 8 or 20; severe shortages also accelerate population decline.'}</p>${contributionHtml}${supplyHtml}${reserveHtml}</section>`;
}
