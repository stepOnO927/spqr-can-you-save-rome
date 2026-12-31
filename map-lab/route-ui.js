import {planRoutes} from '../route-planner.js';
import {appendRouteDiplomacy} from './route-diplomacy-ui.js';
import {footholdShipmentQuote,stockFoothold} from '../foothold.js';
import {campaignYear,campaignDate} from '../campaign-date.js?v=world-main-merge-1';

export function renderRoutePlanner({state, army, language, panel, onFirstStep, onStartExpedition, onSupplyDispatch, initialDestination=null, getState=()=>state, onDispatch}) {
  const zh = language === 'zh';
  const name = id => state.regions.find(region => region.id === id)?.name?.[zh ? 1 : 0] || id;
  const section = document.createElement('section'); section.className = 'help-list route-planner';
  const title = document.createElement('strong'); title.textContent = zh ? '远程路线预览' : 'LONG-DISTANCE ROUTES'; section.append(title);
  const help = document.createElement('p'); help.textContent = zh ? '使用现有战区连接和本方控制报告估算路线。可为已知合法路线下达逐段远征令；战斗、围城或线路变化会使远征暂停。' : 'Routes use the existing theater graph and your control reports. A confirmed route can be ordered leg by leg; combat, sieges or changed access pause the expedition.'; section.append(help);
  const select = document.createElement('select'); select.setAttribute('aria-label', zh ? '路线目的地' : 'Route destination');
  const prompt = document.createElement('option'); prompt.value = ''; prompt.textContent = zh ? '选择远方战区' : 'Choose destination'; select.append(prompt);
  for (const theater of state.regions.filter(region => region.id !== army.region)) { const option = document.createElement('option'); option.value = theater.id; option.textContent = name(theater.id); select.append(option); }
  const button = document.createElement('button'); button.textContent = zh ? '比较路线' : 'COMPARE ROUTES';
  const results = document.createElement('div'); results.setAttribute('role', 'status'); section.append(select, button, results); panel.append(section);
  const statusText = {
    legal: zh ? '按已报告控制权可合法行军' : 'Legally passable on current reports',
    treaty: zh ? '依现有条约通行' : 'Passage uses an existing treaty',
    supply_risk: zh ? '补给吃紧；行军或战斗有风险' : 'Supply risk on this route',
    unconfirmed: zh ? '部分控制权未知；不能保证合法通行' : 'Some control is unknown; legal access is unconfirmed',
    requires_transport: zh ? '现有国库不足以支付全程运费' : 'Insufficient treasury for the full journey',
    requires_stores: zh ? '国库储粮不足以穿越边疆' : 'Insufficient food for the frontier crossing',
    expiring: zh ? '预计抵达时通行许可已失效' : 'Passage expires by the expected arrival',
    blocked: zh ? '预计山口封闭，请改道或推迟出发' : 'Pass closure expected. Reroute or delay departure.',
    requires_permission: zh ? '至少一段需要军事通行权或明确的非法越境命令' : 'At least one leg needs military access or an explicit unauthorized order'
  };
  button.onclick = () => {
    results.replaceChildren();
    if (!select.value) return;
    const plan = planRoutes(state, army.id, select.value);
    if (!plan.ok) {
      results.textContent = plan.reason==='no_route'
        ? (zh ? '当前路网没有通往该战区的军用路线。商队路线和外交通信不能用于调兵。' : 'No military route connects these theaters. Caravan routes and diplomatic links cannot carry armies.')
        : (zh ? '该军队或目的地当前不可用。' : 'Army or destination unavailable.');
      return;
    }
    for (const [index, route] of plan.routes.entries()) {
      const row = document.createElement('div'); row.className = 'route-choice';
      const recommended = index === 0 && ['legal', 'treaty', 'supply_risk'].includes(route.status);
      const label = document.createElement('strong'); label.textContent = `${recommended ? (zh ? '推荐 · ' : 'RECOMMENDED · ') : ''}${route.nodes.map(name).join(' → ')}`; row.append(label);
      const detail = document.createElement('p'); detail.textContent = `${statusText[route.status]} · ${zh ? '约' : 'about '}${route.brief?.marchSupply?.projectedMonths??route.months}${zh ? '个月' : ' months'}${route.seaCost ? ` · ${zh ? '预计海运' : 'estimated sea transport'} ${route.seaCost}` : ''}`; row.append(detail);
      const brief=route.brief;
      if(route.frontierCost.food){
        const cost=route.frontierCost;
        detail.textContent+=zh?` · 边疆运输另需 ${cost.food} 粮、${cost.treasury} 金`:` · Frontier crossing adds ${cost.food} food and ${cost.treasury} treasury`;
      }
      for(const item of brief.risk.filter(r=>r.kind==='expiring')){
        const notice=document.createElement('p'),arrival=campaignDate(item.arrivalMonth,item.arrivalYear,language);
        notice.className='route-expiry';
        notice.textContent=zh?`预计${arrival}抵达${name(item.theater)}。请先续约或改道。`:`Expected at ${name(item.theater)} in ${arrival}. Renew passage or choose another route.`;
        row.append(notice);
      }
      const stagingInputs=[],autoLoadInputs=[];
      if(brief){
        const dossier=document.createElement('details');dossier.className='route-brief';
        const summary=document.createElement('summary');summary.textContent=zh?'远征简报：目标、补给与风险':'EXPEDITION BRIEF: OBJECTIVE, SUPPLY & RISKS';dossier.append(summary);
        const line=(label,value)=>{const p=document.createElement('p');p.textContent=`${label}: ${value}`;dossier.append(p)};
        line(zh?'战区目标':'Territorial objective',name(brief.objective));
        line(zh?'本土基地':'Home base',brief.homeBase?name(brief.homeBase):(zh?'出发地后方没有陆路连通的己方已整合基地':'No land-connected own integrated base behind the starting point'));
        const supplyLabel={full:zh?'当前足额':'currently sufficient',depot:zh?'当前由仓库供粮':'currently fed by depot',depot_stock:zh?'己方仓库有粮':'own depot has food',village_support:zh?'当前由村落供粮':'currently fed by village',land_supply:zh?'当前可支付陆运':'currently funded by land',maritime_supply:zh?'当前有海运预算':'currently funded by sea',local_purchase:zh?'当前可就地采购':'currently locally funded',partial:zh?'当前不足':'currently strained',cut_off:zh?'当前中断':'currently cut off'};
        line(zh?'已知集结候选点':'Known staging candidates',brief.staging.length?brief.staging.map(point=>`${name(point.theater)} (${zh?'己方当前补给':'current own supply'}: ${supplyLabel[point.currentSupply]||point.currentSupply}; ${zh?'预计驻军人数':'projected troops'} ${point.projectedLoad.toLocaleString()} / ${zh?'当前容量':'current capacity'} ${point.currentCapacity===null?(zh?'未报告':'unreported'):point.currentCapacity.toLocaleString()}${point.kind==='depot'?`; ${zh?'仓库存粮':'depot food'} ${point.storedFood}`:''}; ${zh?'抵达时重新核实':'rechecked on arrival'})`).join(' · '):(zh?'未发现已整合战区或有粮仓库':'No integrated theater or stocked depot found'));
        const staging=brief.staging.filter(point=>route.nodes.slice(1,-1).includes(point.theater));
        if(staging.length){
          const choices=document.createElement('fieldset');choices.className='route-staging';
          const legend=document.createElement('legend');legend.textContent=zh?'选择途中停靠据点（抵达后等待继续命令）':'Pause at staging points (resume by order after arrival)';choices.append(legend);
          for(const point of staging){
            const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.value=point.theater;
            label.append(input,document.createTextNode(` ${name(point.theater)}${point.kind==='depot'?` · ${zh?'存粮':'food'} ${point.storedFood}`:''}`));choices.append(label);stagingInputs.push(input);
            if(point.depotId){
              const refillLabel=document.createElement('label'),refill=document.createElement('input');refill.type='checkbox';refill.value=point.theater;refill.className='route-auto-load';
              refillLabel.append(refill,document.createTextNode(zh?' 抵达时从己方仓库自动补满随军口粮（按当时库存）':' Auto-load march provisions from own depot on arrival (subject to stock)'));
              refill.addEventListener('change',()=>{if(refill.checked)input.checked=true});
              input.addEventListener('change',()=>{if(!input.checked)refill.checked=false});
              choices.append(refillLabel);autoLoadInputs.push(refill);
            }
          }
          dossier.append(choices);
        }
        line(zh?'计划停靠战区':'Planned theater stops',brief.stops.map((stop,index)=>`${name(stop.theater)} (${brief.marchSupply?.legs?.[index]?.months??stop.months}${zh?'个月':' months'}${stop.sea?zh?'，海路':', sea':''}；${zh?'公布的基础补给上限':'published baseline capacity'} ${stop.baselineSupply.toLocaleString()})`).join(' → '));
        line(zh?'己方前沿据点':'Own forward outposts',brief.outposts.length?brief.outposts.map(post=>`${name(post.theater)} · ${post.entityId} (${zh?'等级':'level'} ${post.level}；${zh?'存粮':'stored food'} ${post.storedFood})`).join(' · '):(zh?'本路线没有己方据点':'No own outpost on this route'));
        const alongRoute=brief.outposts.filter(post=>route.nodes.slice(1).includes(post.theater));
        if(alongRoute.length){
          const supplies=document.createElement('div');supplies.className='route-depot-preparation';
          const heading=document.createElement('strong');heading.textContent=zh?'出发前准备沿线仓库':'PREPARE ROUTE DEPOTS';supplies.append(heading);
          for(const post of alongRoute){
            const quote=[4,3,2,1].map(food=>footholdShipmentQuote(state,post.entityId,army.owner,food)).find(item=>item.ok)||footholdShipmentQuote(state,post.entityId,army.owner,4);
            const row=document.createElement('div'),action=document.createElement('button'),feedback=document.createElement('p');feedback.setAttribute('role','status');
            action.type='button';action.disabled=!quote.ok;
            action.textContent=quote.ok?(zh?`向${name(post.theater)}发运${quote.food}粮食 · ${quote.route.treasury}国库 / ${quote.route.months}个月`:`DISPATCH ${quote.food} FOOD TO ${name(post.theater)} · ${quote.route.treasury} TREASURY / ${quote.route.months} ${quote.route.months===1?'MONTH':'MONTHS'}`):(zh?`${name(post.theater)}当前无法发运粮食`:`Food dispatch unavailable to ${name(post.theater)}`);
            if(!quote.ok)feedback.textContent=({route_cut:zh?'补给线路中断':'Supply route cut',capacity:zh?'仓库及在途货物已占满容量':'Depot and in-transit cargo fill capacity',resources:zh?'粮食或国库不足':'Insufficient food or treasury'}[quote.reason]||'');
            action.onclick=()=>{const outcome=stockFoothold(state,post.entityId,army.owner,quote.food);if(!outcome.ok){feedback.textContent=zh?'发运条件已变化，请重新比较路线。':'Dispatch conditions changed; compare routes again.';action.disabled=true;return}feedback.textContent=zh?`已付费发运 ${outcome.shipment.food} 粮食；将沿 ${outcome.shipment.route.map(name).join(' → ')} 运输，预计 ${outcome.shipment.remaining} 个月。重新比较路线可查看最新库存。`:`Paid dispatch of ${outcome.shipment.food} food via ${outcome.shipment.route.map(name).join(' → ')}; estimated ${outcome.shipment.remaining} ${outcome.shipment.remaining===1?'month':'months'}. Compare routes again for updated stock.`;action.disabled=true;onSupplyDispatch?.(outcome.shipment)};
            row.append(action,feedback);supplies.append(row);
          }
          dossier.append(supplies);
        }
        const administrativeStatus={occupied:zh?'军事占领':'Military occupation',administered:zh?'已设行政机构，仍待整合':'Administered, not integrated',disputed:zh?'主权争议':'Disputed'};
        line(zh?'己控地区行政责任':'Administration of own controlled theaters',brief.administration.length?brief.administration.map(item=>`${name(item.theater)} · ${administrativeStatus[item.status]||item.status}`).join(' · '):(zh?'路线上的己控战区已整合，或无己控战区':'Own controlled theaters on this route are integrated, or none are present'));
        line(zh?'补给需求':'Supply requirement',zh?`${brief.armyMen.toLocaleString()} 人；前沿仓库每月最低 ${brief.monthlyDepotFood} 粮；本方现有粮食 ${brief.factionFood}；预计海运国库 ${brief.seaCost}`:`${brief.armyMen.toLocaleString()} soldiers; forward depot minimum ${brief.monthlyDepotFood} food per month; faction food ${brief.factionFood}; estimated sea transport ${brief.seaCost} treasury`);
        const march=brief.marchSupply;
        if(march){
          line(zh?'随军口粮':'Carried march provisions',zh?`${march.carriedProvisions} / ${march.carryingCapacity}；按当前军力、路线及预计季节，全程约需 ${march.projectedFood}${march.uncertainFood?' 以上':''} 粮、${march.projectedMonths} 个月。每段出发时仍可补给，天气与战况可能改变需求。`:`${march.carriedProvisions} / ${march.carryingCapacity}; current troop strength, route and projected seasons suggest ${march.projectedFood}${march.uncertainFood?' or more':''} food over ${march.projectedMonths} months. Resupply may be available before each leg; weather and combat can change demand.`);
          for(const leg of march.legs||[])if(leg.winterWait){
            line(zh?'葱岭雪季':'Pamir winter',zh?`前往${name(leg.theater)}的时间已计入雪季停留 ${leg.winterWait} 个月。山道在十二月至二月封闭，原地仍耗粮。`:`The journey to ${name(leg.theater)} includes ${leg.winterWait} months waiting for snow to clear. From December through February the pass closes and the column still consumes provisions.`);
          }
          const known=march.knownRations;
          if(known?.field?.carried){
            const {carried,remaining}=known.field;
            const draws=march.legs.filter(l=>l.fieldUsed).map(l=>`${name(l.theater)} −${l.fieldUsed}`).join(' → ');
            line(zh?'随军干粮估算':'Field ration estimate',zh?
              `现有 ${carried} 人月份，预计行军消耗 ${carried-remaining}，余 ${remaining}。${draws} 只计算已知路段，驻军消耗和饥荒可能减少余量。`:
              `${carried} soldier-months carried, ${carried-remaining} used on known legs, ${remaining} left. ${draws} Camp upkeep and famine can reduce this reserve.`);
          }
          if(known?.status==='strained')line(zh?'逐段口粮缺口':'Leg-by-leg ration gap',zh?`按当前本方粮食、路线及已存仓库估算，即使每个仓库都在抵达时自动装粮，仍约缺 ${known.shortfall} 粮；首次缺口在前往${name(known.firstShortage)}时。仓库库存、天气和战况可能变化。`:`With current own food and known depot stores, even auto-loading at every stocked stop leaves about ${known.shortfall} food short; the first gap is before ${name(known.firstShortage)}. Stores, weather and combat may change.`);
          else if(known?.status==='covered'&&known.depotLoaded>0)line(zh?'沿线仓库估算':'Route depot estimate',zh?`若所有已存仓库均设为抵达自动装粮，预计可装 ${known.depotLoaded} 粮并覆盖这些路段；实际库存及需求可能变化。`:`Auto-loading at every stocked own depot could add ${known.depotLoaded} food and cover these estimated legs; actual stock and demand may change.`);
          line(zh?'逐段口粮估算':'Food by march leg',march.legs.map(leg=>`${name(leg.theater)} · ${leg.food??(zh?'季节阻断':'seasonally blocked')} ${leg.food===null?'':zh?'粮':'food'} / ${leg.months}${zh?'个月':' months'}${leg.weather?` · ${leg.weather}`:''}`).join(' → '));
          const features=march.legs.flatMap(leg=>{
            const detail=[];
            if(leg.road)detail.push(`${zh?'道路':'road'} ${leg.road}`);
            if(leg.river)detail.push(leg.bridge?`${zh?'桥渡':'bridged crossing'} ${leg.river}`:leg.riverCorridor?`${zh?'沿河通道':'river corridor'} ${leg.river}`:`${zh?'河流':'river'} ${leg.river}`);
            if(leg.pass)detail.push(`${zh?'山口':'pass'} ${leg.pass}`);
            if(leg.sea)detail.push(zh?'海路':'sea link');
            return detail.length?[`${name(leg.theater)} · ${detail.join(' / ')}`]:[];
          });
          line(zh?'路线设施与地形节点':'Modeled route features',features.length?features.join(' → '):(zh?'此路线没有已建模的具名道路、河渡或山口':'No named road, river crossing or pass modeled on this route'));
        }
        const destinationSupply=brief.destinationSupply;
        if(destinationSupply?.status==='maritime_supply'){
          const route=(destinationSupply.seaRoute||[destinationSupply.staging,brief.objective].filter(Boolean)).map(name).join(' → ');
          const seaLegs=Math.max(1,(destinationSupply.seaRoute?.length||2)-1);
          line(zh?'当前己控目的地补给':'Current own destination supply',zh?`${route}；每批 ${destinationSupply.food} 粮、${seaLegs} 段海运各 ${destinationSupply.seaLegTreasury} 国库，粮食装卸 ${destinationSupply.foodHandlingTreasury} 国库，共 ${destinationSupply.treasury} 国库；逐段运输，抵达后才能供军`:`${route}; each dispatch carries ${destinationSupply.food} food and pays ${seaLegs} sea ${seaLegs===1?'leg':'legs'} at ${destinationSupply.seaLegTreasury} treasury plus ${destinationSupply.foodHandlingTreasury} handling, ${destinationSupply.treasury} total; cargo advances by leg and feeds the army after arrival`);
        }
        else if(['partial','cut_off'].includes(destinationSupply?.status))line(zh?'当前己控目的地补给':'Current own destination supply',destinationSupply.status==='cut_off'?(zh?'补给线当前中断':'Supply line currently cut'):(zh?'当前补给不足':'Supply currently strained'));
        const accessLabel={legal:zh?'按报告可通行':'reported legal',treaty:zh?'依条约通行':'treaty',unconfirmed:zh?'控制未知':'unconfirmed',requires_permission:zh?'需取得通行权':'permission needed',expiring:statusText.expiring};
        line(zh?'逐段政治通行':'Political access by leg',brief.politicalAccess.map(leg=>`${name(leg.theater)} · ${accessLabel[leg.status]||leg.status}`).join(' → '));
        line(zh?'沿途已送达的军队目击报告':'Delivered force sightings along route',brief.knownForces.length?brief.knownForces.map(force=>`${name(force.theater)} · ${force.name[zh?1:0]} · ${force.month}/${campaignYear(force.year)}${force.strengthBand?` · ${zh?'约':'about '}${force.strengthBand[0].toLocaleString()}–${force.strengthBand[1].toLocaleString()} ${zh?'人':'troops'}`:''}${force.hostile?zh?' · 交战方':' · at war':''}${force.age>6?zh?' · 旧报告':' · older report':''}`).join('；'):(zh?'没有该路线的已送达军队目击报告；不能据此认定沿途安全。':'No delivered force sighting for this route; absence of a report does not mean it is safe.'));
        const riskLabel={requires_permission:zh?'通行权不足':'access required',unconfirmed:zh?'控制报告不足':'control unconfirmed',supply:zh?'基准补给容量可能不足':'baseline supply may be strained',destination_supply:zh?'己控目的地当前补给不足或中断':'own destination supply currently strained or cut off',support_unconfirmed:zh?'外国地方补给未经核实':'foreign local support unconfirmed',sea:zh?'海运耗时并收费':'sea travel takes time and funds',transport:zh?'现有国库不足海运':'treasury below estimated sea cost',carried_provisions:zh?'现有随军口粮不足第一段，出发时须补粮':'carried provisions below first-leg estimate; resupply before departure',season_blocked:zh?'预计季节可能封闭山口':'projected season may close the pass',reported_hostile_force:zh?'最近有交战方军队目击报告；位置可能已变化':'recent sighting of a force at war; its position may have changed'};
        Object.assign(riskLabel,{expiring:statusText.expiring,transport:statusText.requires_transport,requires_stores:statusText.requires_stores});
        line(zh?'已知风险':'Known risks',brief.risk.length?brief.risk.map(item=>`${item.theater?name(item.theater)+' · ':''}${riskLabel[item.kind]||item.kind}`).join('；'):(zh?'当前报告未显示特殊风险；途中仍须重新核实':'No special risk in current reports; each leg is checked again en route'));
        row.append(dossier);
      }
      const first = document.createElement('button'); first.textContent = zh ? `查看第一步：${name(route.firstStep)}` : `Inspect first step: ${name(route.firstStep)}`; first.onclick = () => onFirstStep(route.firstStep); row.append(first);
      const start = document.createElement('button'); start.textContent = zh ? '按此路线远征' : 'START EXPEDITION'; start.disabled = !['legal', 'treaty', 'supply_risk'].includes(route.status) || route.legs.some(leg => !['legal', 'treaty'].includes(leg.status)); start.onclick = () => { const outcome = onStartExpedition(route.nodes,{stagingStops:stagingInputs.filter(input=>input.checked).map(input=>input.value),stagingAutoLoad:autoLoadInputs.filter(input=>input.checked).map(input=>input.value)}); if (!outcome.ok) { const error = document.createElement('p'); error.textContent = zh ? '路线或军队状态已经变化，请重新比较路线。' : 'Route or army state changed; compare routes again.'; row.append(error); } }; row.append(start);
      appendRouteDiplomacy(row,{state,army,route,name,language,getState,onDispatch});
      results.append(row);
    }
  };
  if(initialDestination&&[...select.options].some(option=>option.value===initialDestination)){
    select.value=initialDestination;
    button.click();
  }
  return section;
}
