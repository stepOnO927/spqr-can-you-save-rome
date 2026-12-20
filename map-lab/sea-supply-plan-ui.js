import {setSeaSupplyPlan, setLandSupplyPlan} from '../expedition-supply.js';
import {campaignDate} from '../campaign-date.js?v=world-main-merge-1';

export function renderSupplyPlans(options) {
  if (options.army.owner !== options.state.player) return;
  for (const mode of ['land','sea']) renderPlan(mode, options);
}

function renderPlan(mode, {state,army,quote,language,container,refresh}) {
  const sea = mode === 'sea', setPlan = sea ? setSeaSupplyPlan : setLandSupplyPlan;
  const cargo = army[mode + 'SupplyCargo'], saved = army[mode + 'SupplyPlan'];
  const funded = quote.status === (sea ? 'maritime_supply' : 'land_supply') && quote.treasury > 0;
  if (!funded && !saved && !cargo) return;
  const zh = language === 'zh', plan = saved || {reserveMonths: 1, paused: false};
  const box = document.createElement('div');
  box.className = 'mission-box ' + mode + '-supply-plan';
  const heading = document.createElement('strong');
  heading.textContent = sea ? (zh ? '海运军粮计划' : 'SEA SUPPLY PLAN') : (zh ? '陆运军粮计划' : 'LAND SUPPLY PLAN');
  box.append(heading);
  const note = document.createElement('p');
  note.textContent = zh
    ? '每批供应一个月。选择预备月数，同时设定每月发货批次上限。暂停发货后，在途粮食仍将继续运送。'
    : 'Each shipment feeds the army for one month. Reserve months also set the monthly shipment limit. Pausing leaves paid cargo in transit.';
  box.append(note);
  if (army.move || plan.paused) {
    const hold = document.createElement('p');
    hold.textContent = plan.paused ? (zh ? '已暂停新发运。' : 'New dispatches paused.') :
      (zh ? '行军期间暂停向原驻地发货。' : 'Dispatches to the old station stop during a march.');
    box.append(hold);
  } else if (funded) {
    const cost = document.createElement('p');
    cost.textContent = zh
      ? `每批需 ${quote.food} 粮食和 ${quote.treasury} 国库。每月最多支出 ${plan.reserveMonths * quote.food} 粮食和 ${plan.reserveMonths * quote.treasury} 国库，储备达到目标后停止发货。`
      : `Current route: ${quote.food} food and ${quote.treasury} treasury per batch. This plan allows at most ${plan.reserveMonths * quote.food} food and ${plan.reserveMonths * quote.treasury} treasury in a month; dispatch stops when its reserve target is met.`;
    box.append(cost);
  } else {
    const warning = document.createElement('p');
    warning.textContent = zh ? '本月无需或无法发货。计划已保留。' : 'No dispatch needed or available this month. Your plan stays in effect.';
    box.append(warning);
  }
  if (cargo?.lastLoss) {
    const loss = cargo.lastLoss, notice = document.createElement('p');
    const reason = loss.reason === 'army_moved' ? (zh ? '部队转移' : 'army moved') : (zh ? '通道中断' : 'route cut');
    notice.textContent = campaignDate(loss.month,loss.year,language) + ' · ' +
      (zh ? `损失 ${loss.food} 粮食（${reason}）` : `Lost ${loss.food} food (${reason})`);
    box.append(notice);
  }
  for (const months of [1,2,3]) {
    const button = document.createElement('button');
    button.type = 'button';button.className = 'action';
    button.textContent = zh ? `预备 ${months} 个月` : `${months} MONTH${months === 1 ? '' : 'S'} RESERVE`;
    button.setAttribute('aria-pressed',String(plan.reserveMonths === months));
    button.onclick = () => {if (setPlan(state,army.id,months,plan.paused).ok) refresh()};
    box.append(button);
  }
  const pause = document.createElement('button');
  pause.type = 'button';pause.className = 'action';
  pause.textContent = plan.paused ? zh ? '恢复新发运' : 'RESUME DISPATCH' : zh ? '暂停新发运' : 'PAUSE DISPATCH';
  pause.onclick = () => {if (setPlan(state,army.id,plan.reserveMonths,!plan.paused).ok) refresh()};
  box.append(pause);
  container.append(box);
}
