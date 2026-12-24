import {cargoTiming, timingLabel} from './expedition-support-map.js';
import {setSeaSupplyPlan, setLandSupplyPlan, landDetourQuote, rerouteLandCargo} from '../expedition-supply.js';
import {campaignDate} from '../campaign-date.js?v=world-main-merge-1';

export function renderSupplyPlans(options) {
  if (options.army.owner !== options.state.player) return;
  const {quote, language, container} = options;
  if (quote.reason === 'expiring') {
    const note = document.createElement('p');
    note.textContent = language === 'zh' ? '通行权不足以覆盖全程，已暂停发运。请先续约。' :
      'Transit rights expire before the convoy can pass. Renew before dispatch.';
    container.append(note);
  }
  if (quote.status === 'village_support') {
    const note = document.createElement('p');
    note.className = 'battle-note field-rations';
    note.textContent = language === 'zh'
      ? `村庄可供 ${quote.food}/${quote.required} 份军粮，合计 ${quote.treasury} 金。` +
        (quote.shortfall ? `仍缺 ${quote.shortfall} 份，持续缺粮将减员。` : '本月可满足需求。')
      : `Villages can supply ${quote.food}/${quote.required} rations for ${quote.treasury} treasury. ` +
        (quote.shortfall ? `Short by ${quote.shortfall}. Prolonged shortages cause losses.` : 'Enough for this month.');
    container.append(note);
  }
  for (const mode of ['land','sea']) renderPlan(mode, options);
}

function renderDetour(box, shipment, {state, army, language, refresh}) {
  const zh = language === 'zh', offer = landDetourQuote(state, army.id, shipment.id);
  const name = id => state.regions.find(region => region.id === id)?.name?.[zh ? 1 : 0] || id;
  const point = name(shipment.route[shipment.leg]);
  const row = document.createElement('div'), note = document.createElement('p');
  row.className = 'land-detour';
  note.textContent = zh
    ? `${shipment.food} 粮滞留于${point}，已受阻 ${shipment.blockedMonths} 个月。连续受阻 3 个月将损失。`
    : `${shipment.food} food stranded at ${point} for ${shipment.blockedMonths} month(s). Lost after three consecutive blocked months.`;
  row.append(note);
  if (offer.remaining) {
    const route = document.createElement('p'), button = document.createElement('button');
    route.textContent = (zh ? '按已知通行权绕行 · ' : 'Reported detour · ') + offer.remaining.map(name).join(' → ');
    row.append(route);
    button.type = 'button';
    button.className = 'action';
    button.textContent = zh ? `改道 · ${offer.treasury} 金 · ${offer.months} 个月` : `DIVERT · ${offer.treasury} treasury · ${offer.months} months`;
    button.disabled = !offer.ok;
    if (!offer.ok) note.textContent += zh ? ' 国库不足。' : ' Insufficient funds.';
    button.onclick = () => {
      const result = rerouteLandCargo(state, army.id, shipment.id);
      if (result.ok) return refresh();
      note.textContent = zh ? '改道未获准，未扣款。' : 'Detour declined. No funds spent.';
    };
    row.append(button);
  } else {
    note.textContent += zh ? ' 暂无已知可用绕行路线。' : ' No known detour available.';
  }
  box.append(row);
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
  if (!sea) for (const shipment of cargo?.shipments || []) {
    if (shipment.destination !== army.region || army.move) continue;
    if (shipment.blockedMonths) {
      renderDetour(box, shipment, {state, army, language, refresh});
    } else {
      const line = document.createElement('p');
      const path = shipment.route.slice(shipment.leg).map(id =>
        state.regions.find(region => region.id === id)?.name?.[zh ? 1 : 0] || id);
      line.className = 'land-cargo-route';
      line.textContent = (zh ? `在途 ${shipment.food} 粮 · ` : `${shipment.food} food in transit · `) + path.join(' → ') + ' · ' + timingLabel(cargoTiming(state, shipment), zh);
      box.append(line);
    }
  }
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
