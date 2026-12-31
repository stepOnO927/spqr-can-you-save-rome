import {cargoTiming, timingLabel} from './expedition-support-map.js';
import {pendingTownReturn, footholdConnected, footholdQuote, footholdShipmentQuote, footholdSnowbound, footholdStorageCapacity, footholdRationLoadQuote, loadArmyAtFoothold, startFoothold, stockFoothold, resupplyAtFoothold, abandonFoothold} from '../foothold.js';
import {renderLocalAdministratorPanel} from './local-administrator-ui.js';

export function renderFootholdPanel({state, entity, actor, language, panel, refresh}) {
  const zh = language === 'zh', own = entity.foothold?.owner === actor ? entity.foothold : null;
  const section = document.createElement('section'); section.className = 'help-list foothold-panel';
  const title = document.createElement('strong'); title.textContent = zh ? '前进据点' : 'FORWARD FOOTHOLD'; section.append(title);
  if (actor === state.player && pendingTownReturn(state, actor, entity.id)) {
    const warning = document.createElement('p');
    warning.dataset.pendingTownReturn = '';
    warning.textContent = zh ? '本城已列入我方寄出的和约。批准后军站将撤销，库存和在途粮食均不退还。' :
      'Our pending treaty offers this town. Ratification closes the depot without refunding stores or cargo in transit.';
    section.append(warning);
  }
  const snow = own && footholdSnowbound(state, entity.id, actor);
  const status = document.createElement('p'); status.textContent = own ?
    (zh ? `等级 ${own.level} · 储粮 ${own.stockFood}/${footholdStorageCapacity(entity)} · ${footholdConnected(state, entity.id, actor) ? '补给线路畅通' : snow ? '葱岭封路，三月恢复' : '补给线路中断'}` : `Level ${own.level} · stored food ${own.stockFood}/${footholdStorageCapacity(entity)} · ${footholdConnected(state, entity.id, actor) ? 'supply line connected' : snow ? 'Pamir pass closed until March' : 'supply line cut'}`) :
    (zh ? '尚未建立据点；地方通行或控制权不等于驻军基地。' : 'No foothold yet; local passage or control is not a military base.'); section.append(status);
  if (own?.project) { const progress = document.createElement('p'); progress.textContent = zh ? `建设中：等级 ${own.project.targetLevel}，还需 ${own.project.remaining} 个月。驻军或线路中断会暂停建设。` : `Building level ${own.project.targetLevel}: ${own.project.remaining} months remain. Missing garrison or connection pauses progress.`; section.append(progress); }
  for (const shipment of Array.isArray(own?.shipments) ? own.shipments : []) {
    const progress = document.createElement('p'), nodes = Array.isArray(shipment.route) ? shipment.route : [];
    const place = id => state.regions.find(region => region.id === id)?.name?.[zh ? 1 : 0] || id;
    const route = nodes.map(place).join(' → ');
    const timing = timingLabel(cargoTiming(state, shipment, entity.id), zh);
    const current = Number.isInteger(shipment.leg) && nodes.length > 1 ? `${place(nodes[shipment.leg])} → ${place(nodes[shipment.leg + 1])}` : '';
    progress.textContent = zh ? `运输中：${shipment.food}粮食，路线 ${route}${current ? `，当前路段 ${current}` : ''}，${timing}。` : `Shipment: ${shipment.food} food via ${route}${current ? `, current leg ${current}` : ''}, ${timing}.`;
    section.append(progress);
  }
  const quote = footholdQuote(state, entity.id, actor);
  if (!own?.project) {
    const materialNames = {timber: zh ? '木材' : 'timber', stone: zh ? '石材' : 'stone', iron: zh ? '铁' : 'iron', weapons: zh ? '武器' : 'weapons'};
    const materials = Object.entries(quote.materials || {}).map(([good, amount]) => `${amount} ${materialNames[good] || good}`).join(' / ');
    const build = document.createElement('button'); build.id = 'foothold-build'; build.disabled = !quote.ok;
    build.textContent = quote.ok ? (zh ? `建设等级 ${quote.level} · ${quote.treasury}国库 / ${quote.food}粮食${materials ? ` / ${materials}` : ''} / ${quote.months}个月` : `Build level ${quote.level} · ${quote.treasury} treasury / ${quote.food} food${materials ? ` / ${materials}` : ''} / ${quote.months} months`) :
      (zh ? '当前无法建设据点' : 'Foothold construction unavailable');
    build.onclick = () => { if (startFoothold(state, entity.id, actor).ok) refresh(); }; section.append(build);
    if (!quote.ok) { const reason = document.createElement('p'); reason.textContent = quote.reason === 'materials' ? (zh ? `当地市场建材不足：需要 ${materials}；可经商路运入后再开工。` : `Local construction stock is short: need ${materials}. Import batches through the market before building.`) : ({no_rights: zh ? '需要地方协议或控制权。' : 'Local rights or control required.', control: zh ? '更高等级需要控制当地聚落。' : 'Higher levels require settlement control.', host_control: zh ? '需要控制所在战区。' : 'Control of the host theater required.', route_cut: zh ? '没有安全的补给线路。' : 'No reliable supply connection.', garrison: zh ? '需要当地驻军。' : 'A local garrison is required.', resources: zh ? '国库或粮食不足。' : 'Insufficient treasury or food.', administration: zh ? '需要先整顿地方行政。' : 'Local administration must be established first.', maximum: zh ? '已达该地点最高等级。' : 'This location is at its maximum level.'})[quote.reason] || ''; section.append(reason); }
  }
  if (own?.level >= 1) {
    const shipment = [4,3,2,1].map(food => footholdShipmentQuote(state, entity.id, actor, food)).find(quote => quote.ok) || footholdShipmentQuote(state, entity.id, actor, 4), stock = document.createElement('button'); stock.id = 'foothold-stock'; stock.textContent = shipment.ok ? (zh ? `发运${shipment.food}粮食 · ${shipment.route.treasury}国库 / ${shipment.route.months}个月` : `Dispatch ${shipment.food} food · ${shipment.route.treasury} treasury / ${shipment.route.months} months`) : (zh ? '当前无法发运粮食' : 'Food shipment unavailable'); stock.disabled = !shipment.ok; stock.onclick = () => { if (stockFoothold(state, entity.id, actor, shipment.food).ok) refresh(); }; section.append(stock);
    if (shipment.route?.winterWait) stock.textContent += zh ? `（含等雪融 ${shipment.route.winterWait} 个月）` : ` (includes ${shipment.route.winterWait} months waiting for thaw)`;
    if (!shipment.ok) { const reason = document.createElement('p'); reason.textContent = ({snow: zh ? '葱岭冬季封路，三月可再发运。' : 'Pamir pass closed until March.', expiring: zh ? '通行权或驻地协议将在送达前失效，请先续约。' : 'Renew passage or local rights to cover delivery.', route_cut: zh ? '运输线路已中断。' : 'Transport route is cut.', capacity: zh ? '仓库容量已由现有和途中货物占满。' : 'Stored and in-transit food fill the depot.', resources: zh ? '粮食或运输国库不足。' : 'Not enough food or treasury for transport.'})[shipment.reason] || ''; section.append(reason); }
    const armies = state.armies.filter(army => army.owner === actor && army.region === entity.theater && army.men > 0 && !army.move);
    if (armies.length) {
      const select = document.createElement('select'); select.setAttribute('aria-label', zh ? '据点补给军队' : 'Army to supply at foothold');
      for (const army of armies) { const option = document.createElement('option'); option.value = army.id; option.textContent = army.name[zh ? 1 : 0]; select.append(option); }
      const rest = document.createElement('button'); rest.id = 'foothold-rest'; rest.textContent = zh ? '消耗2储粮休整军队' : 'Rest army using 2 stored food'; rest.disabled = own.stockFood < 2;
      rest.onclick = () => { if (resupplyAtFoothold(state, entity.id, select.value, actor).ok) refresh(); };
      const loadAmount = document.createElement('select'); loadAmount.id = 'foothold-load-amount'; loadAmount.setAttribute('aria-label', zh ? '装载粮食数量' : 'Food to load');
      const load = document.createElement('button'); load.id = 'foothold-load';
      const updateLoad = () => { const amount = footholdRationLoadQuote(state, entity.id, select.value, actor).max || 0; loadAmount.replaceChildren(); for (let food = 1; food <= amount; food++) { const option = document.createElement('option'); option.value = String(food); option.textContent = String(food); loadAmount.append(option); } if (amount) loadAmount.value = String(amount); loadAmount.disabled = !amount; load.disabled = !amount; load.textContent = zh ? '从据点装载粮食' : 'Load food for expedition'; };
      select.onchange = updateLoad;
      load.onclick = () => { if (loadArmyAtFoothold(state, entity.id, select.value, Number(loadAmount.value), actor).ok) refresh(); };
      updateLoad(); section.append(select, rest, loadAmount, load);
    }
  }
  if (own) {
    const abandon = document.createElement('button'); abandon.id = 'foothold-abandon'; abandon.textContent = zh ? '撤弃据点（不返还资源）' : 'ABANDON FOOTHOLD · NO REFUND';
    abandon.onclick = () => { if (abandon.dataset.confirm !== 'yes') { abandon.dataset.confirm = 'yes'; abandon.textContent = zh ? '确认撤弃据点和全部储粮' : 'CONFIRM: LOSE OUTPOST AND STORED FOOD'; return; } if (abandonFoothold(state, entity.id, actor).ok) refresh(); };
    section.append(abandon);
  }
  panel.append(section);
  renderLocalAdministratorPanel({state,entity,actor,language,panel,refresh});
  return section;
}
