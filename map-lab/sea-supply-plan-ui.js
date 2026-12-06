import {setSeaSupplyPlan} from '../expedition-supply.js';

export function renderSeaSupplyPlan({state,army,quote,language,container,refresh}) {
  if (army.owner !== state.player || quote.status !== 'maritime_supply' && !army.seaSupplyPlan && !army.seaSupplyCargo) return;
  const zh = language === 'zh', plan = army.seaSupplyPlan || {reserveMonths: 1, paused: false};
  const box = document.createElement('div');
  box.className = 'mission-box sea-supply-plan';
  const heading = document.createElement('strong');
  heading.textContent = zh ? '海运军粮计划' : 'SEA SUPPLY PLAN';
  box.append(heading);
  const note = document.createElement('p');
  note.textContent = zh
    ? '选择预备军粮月数，最多每月发出同样数量的实物批次；每批逐段运输并实际扣除粮食与国库。调整计划下月生效。暂停只停止新发运，在途货物仍会继续航行。'
    : 'Choose reserve months to authorize up to that many real cargo dispatches per month. Each batch travels leg by leg and spends actual food and treasury. Changes take effect next month. Pausing stops new dispatches while cargo already at sea continues.';
  box.append(note);
  if (quote.status === 'maritime_supply') {
    const cost = document.createElement('p');
    cost.textContent = zh
      ? `当前航线每批 ${quote.food} 粮食、${quote.treasury} 国库；所选计划每月最多 ${plan.reserveMonths * quote.food} 粮食、${plan.reserveMonths * quote.treasury} 国库，储备达到目标后不再发运。`
      : `Current route: ${quote.food} food and ${quote.treasury} treasury per batch. This plan allows at most ${plan.reserveMonths * quote.food} food and ${plan.reserveMonths * quote.treasury} treasury in a month; dispatch stops when its reserve target is met.`;
    box.append(cost);
  } else {
    const warning = document.createElement('p');
    warning.textContent = zh ? '当前航线没有足额发运条件；计划会保留，直到补给条件恢复。' : 'The current route cannot fund a new dispatch. The plan remains saved until supply conditions recover.';
    box.append(warning);
  }
  for (const months of [1,2,3]) {
    const button = document.createElement('button');
    button.type = 'button';button.className = 'action';
    button.textContent = zh ? `预备 ${months} 个月` : `${months} MONTH${months === 1 ? '' : 'S'} RESERVE`;
    button.setAttribute('aria-pressed',String(plan.reserveMonths === months));
    button.onclick = () => {if (setSeaSupplyPlan(state,army.id,months,plan.paused).ok) refresh()};
    box.append(button);
  }
  const pause = document.createElement('button');
  pause.type = 'button';pause.className = 'action';
  pause.textContent = plan.paused ? zh ? '恢复新发运' : 'RESUME DISPATCH' : zh ? '暂停新发运' : 'PAUSE DISPATCH';
  pause.onclick = () => {if (setSeaSupplyPlan(state,army.id,plan.reserveMonths,!plan.paused).ok) refresh()};
  box.append(pause);
  container.append(box);
}
