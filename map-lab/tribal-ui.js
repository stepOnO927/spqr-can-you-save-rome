import {localEntity, localContactQuote, offerLocalContact, localSiegeQuote, besiegeLocalEntity, localAdministrationQuote, startLocalAdministration, strongmanNetwork} from '../local-polities.js';
import {localSecurity} from '../local-resistance.js';
import {renderFootholdPanel} from './foothold-ui.js';
import {FACTIONS} from '../data.js?v=world-main-merge-1';
import {localDiscoveryLevel} from '../local-discovery.js?v=world-main-merge-1';
import {localRulerPortraitUrl} from '../local-ruler-portrait.js';

const historySourceLabel=(url,zh)=>url.includes('iranicaonline.org')
  ?(zh?'史料：伊朗百科全书':'Source: Encyclopaedia Iranica')
  :url.includes('Gallic_War')
    ?(zh?'史料：凯撒《高卢战记》':'Source: Caesar, Gallic War')
    :url.includes('Civil_Wars')
      ?(zh?'史料：凯撒《内战记》':'Source: Caesar, Civil War')
      :(zh?'史料':'Historical source');
const siteSourceLabel=(url,zh)=>url.includes('imperium.ahlfeldt.se')
  ?(zh?' · 地点依据：罗马帝国数字地图':' · Site: Digital Atlas of the Roman Empire')
  :url.includes('pleiades.stoa.org')
    ?(zh?' · 地点依据：Pleiades':' · Site: Pleiades')
    :(zh?' · 地点依据':' · Site source');

export function renderTribalEntity({state, id, actor, language, panel, refresh}) {
  const entity = localEntity(state, id), zh = language === 'zh';
  if (!entity || !['tribe', 'microstate', 'city_state','strongman','nomadic'].includes(entity.type)) return;
  const host = state.regions.find(region => region.id === entity.theater);
  const visible = host?.owner === actor || entity.controller === actor || entity.overlord === actor || entity.access?.[actor] > state.year * 12 + state.month || state.armies.some(army => army.owner === actor && army.region === entity.theater && army.men > 0) || entity.type==='nomadic'&&localDiscoveryLevel(state,actor,id)>=3&&state.localDiscovery?.[actor]?.[id]?.seenTheater===entity.theater;
  const section = document.createElement('section');
  section.className = 'theater-facts';
  const title = document.createElement('h3'); title.textContent = `${entity.type === 'microstate' ? (zh ? '独立小国' : 'MICROSTATE') : entity.type === 'city_state' ? (zh ? '自治城邦' : 'CITY-STATE') : entity.type==='strongman'?(zh?'地方豪强':'LOCAL STRONGMAN'):entity.type==='nomadic'?(zh?'游牧营地':'NOMADIC CAMP'):(zh ? '地方部族' : 'LOCAL POLITY')} · ${entity.name[zh ? 1 : 0]}`; section.append(title);
  const history = document.createElement('p');
  history.textContent = `${entity.description[zh ? 1 : 0]} ${zh ? '地点为近似点；守军、资源和谈判概率为游戏模拟。' : 'The point is approximate; militia, resources and negotiation chances are gameplay estimates.'}`;
  section.append(history);
  if(entity.source){const source = document.createElement('a'); source.href = entity.source; source.target = '_blank'; source.rel = 'noopener noreferrer'; source.textContent = historySourceLabel(entity.source,zh); section.append(source)}
  if(entity.coordinateSource){const point=document.createElement('a');point.href=entity.coordinateSource;point.target='_blank';point.rel='noopener noreferrer';point.textContent=siteSourceLabel(entity.coordinateSource,zh);section.append(point)}
  if (!visible) { const unknown = document.createElement('p'); unknown.textContent = zh ? '目前没有可靠的地方控制报告。' : 'No reliable local control report yet.'; section.append(unknown); panel.append(section); return; }
  const status = document.createElement('p');
  const factionName = id => FACTIONS[id]?.short?.[zh ? 1 : 0] || id;
  const rulerKnown=localDiscoveryLevel(state,actor,id)>=LOCAL_DISCOVERY_LEVELS.identified;
  const localAuthority=(rulerKnown&&entity.ruler?.name?.[zh?1:0])||(entity.procedural?(zh?'本地议事机构':'Local council'):(zh?'埃杜伊人议事机构':'Aeduan council'));
  status.textContent = zh ? `地方控制：${entity.controller === entity.id ? localAuthority : factionName(entity.controller)} · 法理归属：${entity.legalSovereign === entity.id ? '地方自治' : factionName(entity.legalSovereign)} · 守军约 ${entity.militia.toLocaleString()} 人` : `Local control: ${entity.controller === entity.id ? localAuthority : factionName(entity.controller)} · legal title: ${entity.legalSovereign === entity.id ? 'local self-rule' : factionName(entity.legalSovereign)} · militia about ${entity.militia.toLocaleString()}`;
  section.append(status);
  if(entity.ruler?.fictional&&entity.ruler.id&&rulerKnown){const portrait=document.createElement('figure'),image=document.createElement('img'),caption=document.createElement('figcaption');portrait.className='local-ruler-portrait';image.src=localRulerPortraitUrl(entity.ruler.id);image.alt=zh?'本局虚构首领的游戏画像':'Game portrait of a fictional campaign ruler';image.width=72;image.height=84;caption.textContent=`${localAuthority} · ${zh?'本局虚构画像':'fictional campaign artwork'}`;portrait.append(image,caption);section.append(portrait)}
  if(Number.isInteger(entity.population)){const resources=document.createElement('p');resources.textContent=zh?`本局模拟人口约 ${entity.population.toLocaleString()} 人 · 地方国库 ${entity.treasury} · 存粮 ${entity.food} · 防务 ${entity.fort} · 地方决策能力 ${entity.strategy}/5`:`Campaign population about ${entity.population.toLocaleString()} · local treasury ${entity.treasury} · food ${entity.food} · fort ${entity.fort} · ${entity.type==='strongman'?'chief strategy':'council skill'} ${entity.strategy}/5`;section.append(resources)}
  if(entity.type==='strongman'&&entity.procedural){const network=strongmanNetwork(state,entity),line=document.createElement('p'),labels={landholding:['land','土地'],wealth:['wealth','财富'],security:['security','治安'],trade:['trade','贸易'],military:['retinue','部曲'],patronage:['patronage','政治庇护']},active=Object.entries(network.factors).filter(([,value])=>value).map(([key])=>labels[key][zh?1:0]).join(zh?'、':', ');line.textContent=zh?`个人势力 ${network.influence}/100 · 实际支柱 ${network.strength}/6：${active||'暂无'}。每年随村落经营及控制权变化；势力越强，越难被招揽。`:`Personal influence ${network.influence}/100 · ${network.strength}/6 active supports: ${active||'none'}. It changes yearly with village conditions and control; a stronger chief is harder to recruit.`;section.append(line)}
  if(entity.civicOfficers){const offices=document.createElement('p'),steward=entity.civicOfficers.steward,captain=entity.civicOfficers.captain,index=zh?1:0;offices.textContent=zh?`本局虚构官员：财务官 ${steward.name[index]}（能力 ${steward.skill}/5）· 守备官 ${captain.name[index]}（能力 ${captain.skill}/5）。他们的能力影响地方税入和守军开支。`:`Fictional campaign officials: steward ${steward.name[index]} (skill ${steward.skill}/5) · guard captain ${captain.name[index]} (skill ${captain.skill}/5). Their skills affect local tax and guard upkeep.`;section.append(offices)}
  if(entity.type==='nomadic'){const route=document.createElement('p'),places=entity.seasonalRange.map(camp=>state.regions.find(region=>region.id===camp.theater)?.name?.[zh?1:0]||camp.theater).join(' ↔ ');route.textContent=zh?`牲畜 ${entity.herds} · 水源安全 ${entity.waterSecurity}/100 · 季节范围 ${places}。营地只沿相邻陆路移动；战争和缺水可能阻止迁徙。`:`Herds ${entity.herds} · water security ${entity.waterSecurity}/100 · seasonal range ${places}. The camp moves only along adjacent land routes; war or scarce water can block migration.`;section.append(route);if(entity.pastureRights?.[actor]>state.year*12+state.month){const right=document.createElement('p');right.textContent=zh?'本方牧地协定有效；不授予军队通行或主权。':'Pasture compact active; it grants neither army transit nor sovereignty.';section.append(right)}}
  const remaining=entity.access?.[actor]==null?0:Math.max(0,entity.access[actor]-(state.year*12+state.month));
  if(remaining){const right=document.createElement('p');right.textContent=zh?`地方通行已获准 · 剩余 ${remaining} 个月。`:`Local access granted · ${remaining} months remaining.`;section.append(right)}
  const tradeRemaining=Math.max(0,(entity.tradeRights?.[actor]||0)-(state.year*12+state.month));
  if(tradeRemaining){const compact=document.createElement('p');compact.textContent=zh?`地方贸易协定有效 · 剩余 ${tradeRemaining} 个月；每季度可在粮食有余且商路开放时用3国库购买2粮食，不授予军队通行。`:`Local trade compact active · ${tradeRemaining} months. Each quarter, 3 treasury buys 2 food only if local reserves and the commercial route allow it; no army passage is granted.`;section.append(compact)}
  if(entity.tradePetitionReply?.host===actor){const reply=document.createElement('p');reply.textContent=zh?`本方${entity.tradePetitionReply.accepted?'同意':'拒绝'}书仍在途中 · 约需 ${entity.tradePetitionReply.remaining} 个月；地方贸易权利尚未生效。`:`Our ${entity.tradePetitionReply.accepted?'acceptance':'refusal'} is traveling for about ${entity.tradePetitionReply.remaining} more months; local trade rights have not begun.`;section.append(reply)}
  if(entity.lastTrade?.actor===actor){const trade=document.createElement('p');trade.textContent=zh?`最近一次地方贸易：${entity.lastTrade.month}/${entity.lastTrade.year} · 2粮食 / 3国库。`:`Latest local trade: ${entity.lastTrade.month}/${entity.lastTrade.year} · 2 food for 3 treasury.`;section.append(trade)}
  if(entity.lastCivicBudget&&['city_state','microstate','tribe'].includes(entity.type)){const budget=entity.lastCivicBudget,note=document.createElement('p');note.textContent=zh?`模拟地方账簿 ${budget.month}/${budget.year}：产粮 ${budget.production+budget.harvest}，居民与守军耗粮 ${budget.civilianNeed+budget.guardNeed}；税入 ${budget.tax}，守军开支 ${budget.upkeep}。${budget.spoilage?`仓储上限 ${budget.storageCap}，损耗 ${budget.spoilage}。`:''}账目只属于该地方政权。`:`Simulated local accounts ${budget.month}/${budget.year}: ${budget.production+budget.harvest} food produced, ${budget.civilianNeed+budget.guardNeed} consumed by residents and guards; ${budget.tax} tax, ${budget.upkeep} guard upkeep. ${budget.spoilage?`Storage limit ${budget.storageCap}; ${budget.spoilage} food spoiled. `:''}These accounts belong to the local polity alone.`;section.append(note)}
  if(entity.overlord){const relation=document.createElement('p');relation.textContent=entity.overlord===actor?(zh?'本方为自治宗主；地方仍保有自己的法理归属。':'We are the autonomous overlord; local legal title remains separate.'):(zh?`自治附属：${factionName(entity.overlord)}；地方控制与法理归属仍独立。`:`Autonomous subject of ${factionName(entity.overlord)}; local control and legal title remain separate.`);section.append(relation)}
  if(entity.allegiance===actor){const relation=document.createElement('p');relation.textContent=zh?'首领已向本方个人效忠；其部曲和村落仍由地方掌管，法理归属未变。':'The chief has entered our personal service; the retinue and village remain locally controlled, and legal title is unchanged.';section.append(relation)}
  if(entity.type==='strongman'&&entity.recognizedBy===actor){const recognition=document.createElement('p');recognition.textContent=zh?'本方已承认地方称号；此举没有授予军队通行，也没有转移村落或战区控制。':'We recognized the local title. This grants no army passage and transfers neither the village nor the theater.';section.append(recognition)}
  if(entity.type==='strongman'&&entity.localCharter?.host===actor){const charter=document.createElement('p');charter.textContent=entity.localCharter.active?(zh?`地方家族特许有效 · 每半年缴纳2国库 · 欠缴 ${entity.localCharter.arrears}/2；当地控制和法理归属未转移。`:`Household charter active · 2 treasury due each half-year · arrears ${entity.localCharter.arrears}/2; local control and legal title remain separate.`):(zh?'地方家族特许已终止。':'Household charter ended.');section.append(charter)}
  if(entity.lastOutcome?.actor===actor){const outcome=document.createElement('p');outcome.textContent=entity.lastOutcome.proposal==='siege'?(zh?'围城已结束，地方被占领。':'Siege ended in occupation.'):entity.lastOutcome.proposal==='supplies'?entity.lastOutcome.accepted?(zh?'地方已交付6粮食，收取10国库货款；2国库信使费已支出。':'Local stores supplied 6 food for 10 treasury; the 2-treasury courier fee was spent.'):(zh?'地方未交付粮食；10国库货款退回，2国库信使费已支出。':'No food was supplied; 10 treasury was refunded and the 2-treasury courier fee was spent.'):entity.lastOutcome.accepted?(zh?'地方提议已获接受。':'Local offer accepted.'):(zh?'地方提议已遭拒绝。':'Local offer refused.');section.append(outcome)}
  if (entity.controller === actor) {
    const security = localSecurity(state, entity), note = document.createElement('p');
    note.textContent = zh ? `地方阻力 ${entity.resistance ?? 0}/100 · 驻军${security.garrison ? '已到位' : '不足'} · 联络线${security.connected ? '畅通' : '中断'}` : `Local resistance ${entity.resistance ?? 0}/100 · garrison ${security.garrison ? 'present' : 'insufficient'} · supply link ${security.connected ? 'open' : 'cut'}`;
    section.append(note);
  }
  if (entity.pending?.actor === actor) { const pending = document.createElement('p'); pending.textContent = zh ? `提议尚需 ${entity.pending.remaining} 个月；地方统治者可以拒绝。` : `Offer takes ${entity.pending.remaining} more months; the local ruler may refuse.`; section.append(pending); }
  if (entity.siege?.actor === actor) { const pending = document.createElement('p'); pending.textContent = zh ? `围城尚需 ${entity.siege.remaining} 个月。` : `Siege takes ${entity.siege.remaining} more months.`; section.append(pending); }
  const army = state.armies.find(unit => unit.owner === actor && unit.region === entity.theater && !unit.move && unit.men > 0);
  const actions = entity.type==='nomadic'?[{id:'nomad-pasture',label:zh?'商谈牧地协定 · 6国库':'NEGOTIATE PASTURE COMPACT · 6 TREASURY',quote:localContactQuote(state,id,actor,'pasture'),run:()=>offerLocalContact(state,id,actor,'pasture')}]:[
    {id: 'tribal-access', label: zh ? '商谈地方通行 · 8国库' : 'NEGOTIATE LOCAL ACCESS · 8 TREASURY', quote: localContactQuote(state, id, actor, 'access'), run: () => offerLocalContact(state, id, actor, 'access')},
    ...(['city_state','microstate','tribe'].includes(entity.type)?[{id:'tribal-trade',label:zh?'商谈地方贸易 · 10国库':'NEGOTIATE LOCAL TRADE · 10 TREASURY',quote:localContactQuote(state,id,actor,'trade'),run:()=>offerLocalContact(state,id,actor,'trade')}]:[]),
    ...(['city_state','microstate','tribe'].includes(entity.type)?[{id:'tribal-supplies',label:zh?'请求紧急粮食 · 12国库（拒绝退10）':'REQUEST 6 EMERGENCY FOOD · 12 TREASURY (10 REFUNDED IF REFUSED)',quote:localContactQuote(state,id,actor,'supplies'),run:()=>offerLocalContact(state,id,actor,'supplies')}]:[]),
    ...(entity.type==='strongman'?[{id:'tribal-recognition',label:zh?'承认地方称号 · 8国库':'RECOGNIZE LOCAL TITLE · 8 TREASURY',quote:localContactQuote(state,id,actor,'recognition'),run:()=>offerLocalContact(state,id,actor,'recognition')}]:[]),
    entity.type==='strongman'?{id:'tribal-service',label:zh?'邀请首领效忠 · 12国库':'INVITE CHIEF INTO SERVICE · 12 TREASURY',quote:localContactQuote(state,id,actor,'service'),run:()=>offerLocalContact(state,id,actor,'service')}:{id: 'tribal-protectorate', label: zh ? '提议自治附属 · 16国库' : 'OFFER AUTONOMOUS PROTECTORATE · 16 TREASURY', quote: localContactQuote(state, id, actor, 'protectorate'), run: () => offerLocalContact(state, id, actor, 'protectorate')},
    {id: 'tribal-siege', label: entity.type==='strongman'?(zh?'讨伐地方豪强 · 8粮食':'ASSAULT CHIEF’S HOLD · 8 FOOD'):(zh ? '围攻地方城镇 · 8粮食' : 'BESIEGE LOCAL TOWN · 8 FOOD'), quote: localSiegeQuote(state, id, army?.id, actor), run: () => besiegeLocalEntity(state, id, army?.id, actor)}
  ];
  for (const action of actions) { const button = document.createElement('button'); button.id = action.id; button.disabled = !action.quote.ok; button.textContent = action.label; button.onclick = () => { if (action.run().ok) refresh(); }; section.append(button); }
  if (entity.controller === actor && entity.administrativeStatus === 'occupied') { const quote = localAdministrationQuote(state, id, actor), button = document.createElement('button'); button.id = 'tribal-administer'; button.disabled = !quote.ok; button.textContent = zh ? '整顿地方行政 · 12国库 / 3粮食' : 'ADMINISTER TOWN · 12 TREASURY / 3 FOOD'; button.onclick = () => { if (startLocalAdministration(state, id, actor).ok) refresh(); }; section.append(button); }
  panel.append(section);
  if(entity.type!=='nomadic')renderFootholdPanel({state, entity, actor, language, panel: section, refresh});
}
