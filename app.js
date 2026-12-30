import {levyPreview} from './levy-preview.js';
import {sellReserveGrain} from './reserve-grain.js?v=20261226h';
import {musterForecast} from './recruitment-ui.js?v=20261224a';
import {bindEmergencyRelease} from './budget-ui.js?v=20261226j';
import {fundCivicRelief} from './civic-relief.js?v=20261226j';
import {campaignDate} from './campaign-calendar.js';
import {stageHandoff,receiveHandoff} from './view-handoff.js?v=20261213';
import {browserStorage,tryStore} from './browser-storage.js?v=20261213';
import {readCurrentCampaign,writeCurrentCampaign} from './current-campaign.js?v=20261224p';
import {visibleLogText,visibleArmyForPlayer} from './visibility.js?v=20261213';
import {identity,factionMark} from './identity.js?v=20261213';
import {CHARACTER_CATALOG} from './characters.js?v=20261213';
import {REGIONS,ROUTES,FACTIONS,SOURCES} from './data.js?v=20261213';
import {newGame,newGrandGame,convertToGrandMap,upgradeSave,tick,moveArmy,previewMarch,recruit,recruitmentQuote,trainArmy,levyReleaseQuote,releaseLevies,setTax,warContributionPlan,collectWarContributions,emergencyProvisionsPlan,collectEmergencyProvisions,aerariumPlan,seizeAerarium,diplomacy,respondCivilSettlement,region,army,adjacent,isWar,isAllied,relation,PLAYABLE,researchInnovation,adoptIdea,removeIdea,cancelIdeaAdoption,expandIdeaSlot,startConstruction,knowledgeTrade,sellKnowledge,acceptKnowledgePurchase,declineKnowledgePurchase,acceptKnowledgeOffer,declineKnowledgeOffer,exchangeKnowledge,acceptKnowledgeExchange,declineKnowledgeExchange,negotiateKnowledgeAgreement,acceptKnowledgeAgreement,declineKnowledgeAgreement,cancelKnowledgeAgreement,inviteForeignScholars,acceptScholarVisit,declineScholarVisit,setReligiousPolicy,purchaseMaterials,recruitFigure} from './engine.js?v=20261228r';
import {importCampaign,downloadCampaign} from './save-files.js?v=20261224p';
import {loadProfile,saveProfile,recordCampaign,campaignReceipt} from './legacy/legacy-core.js?v=20261228k';
import {endCampaign} from './achievement-system.js?v=20261227h';
import {campaignEndingHtml,campaignVictoryHtml,campaignSettlementHtml} from './achievement-ui.js?v=20261224o';
import {budgetHtml} from './budget-ui.js?v=20261226j';
import {holdPosition,strategicRetreat,armySupply,encircled} from './grand-operations.js?v=20261223b';
import {developmentPanel,ideasPanel,constructionPanel,bindDevelopmentTreeNavigation,bindIdeaSelection,openInscriptionEditor,bindFigureRelease} from './development-ui.js?v=20261228h';
// Atlas and Legacy starts do not need the classic SVG geography.
let drawMap,mapPoint,GRAND_MAP_WIDTH,GRAND_MAP_HEIGHT,classicLoading;
function loadClassicMap(){
 if(classicLoading)return;
 const root=document.getElementById('app');
 root.innerHTML='<div class="entry-screen"><div class="entry-art"></div><section class="entry-content"><p role="status"></p></section></div>';
 const message=root.querySelector('[role="status"]');
 message.textContent=lang==='zh'?'正在加载经典地图…':'Loading the classic map…';
 classicLoading=import('./map.js?v=20261231a').then(module=>{
  ({drawMap,mapPoint,GRAND_MAP_WIDTH,GRAND_MAP_HEIGHT}=module);
  render();
 },()=>{
  classicLoading=null;
  message.textContent=lang==='zh'?'经典地图加载失败。请检查网络后重新打开。':'The classic map could not load. Check your connection and reopen the map.';
  const back=document.createElement('button');
  back.textContent=lang==='zh'?'返回主菜单':'Return to main menu';
  back.onclick=()=>{entryOpen=true;render()};
  message.after(back);
 });
}
import {historicalSiteName,historicalSiteNote,LUGDUNUM_SOURCE,mundaNote} from './historical-site-chronology.js?v=20261222';
import {avoidGrandLabelCollisions,avoidGrandPlaceObstructions} from './map-label-layout.js?v=20261215';
import {chronicleHtml,notificationsHtml,briefingHtml,battleReportHtml,reportLabel,eventDate} from './reports-ui.js?v=20261228k';
import {unreadCount,markRead,markAllRead,latestCritical,eventText} from './campaign-reports.js?v=20261215a';
import {assessment,firstHostileOnRoute,marchAssessment,sendScouts,probePositions,delayAttack,markReconRegion,requestReinforcements} from './reconnaissance.js?v=20261228k';
import {intelligenceHtml,fortificationText,reconFailureText,pendingReconText} from './recon-ui.js?v=20261229a';
import {cultureLabel} from './culture-labels.js?v=20261213';
import {settlementAdvice} from './settlement-ui.js?v=20261226l';
import {courtMediationHtml} from './court-mediation-ui.js?v=20261213';
import {mediateCourtDispute} from './character-system.js?v=20261213';

const ui={
  en:{subtitle:'A republic at war with itself',campaign:'49 BCE · Caesar’s Civil War',historical:'Historical campaign',schematic:'Schematic operational map · theaters and routes are gameplay abstractions',new:'New campaign',save:'Save',load:'Load',pause:'Pause',play:'Play',speed:'Speed',month:'MONTH',treasury:'TREASURY',food:'FOOD',manpower:'MANPOWER',stability:'STABILITY',legitimacy:'LEGITIMACY',strength:'FIELD STRENGTH',map:'Campaign',military:'Military',government:'Government',chronicle:'Chronicle',sources:'Sources',select:'Select a theater or army',selected:'SELECTED THEATER',owner:'Command',terrain:'Terrain',city:'Principal city',supply:'Supply limit',loyalty:'Local loyalty',fort:'Fortification',recruit:'Raise legion · 24¤ / 3,000 men / 6 grain',recruitFail:'Insufficient resources or this theater is not yours.',army:'SELECTED ARMY',men:'Soldiers',morale:'Morale',commander:'Commander',order:'Order march',cancel:'Cancel order',target:'Select an adjacent theater on the map.',invalid:'No legal march route. War is required to enter another command’s theater.',marching:'Marching',siege:'Besieging',available:'Ready',armies:'Field armies',tax:'Tax policy',low:'Low',normal:'Normal',high:'High',taxText:'Higher taxes raise revenue but erode local loyalty. Low taxes recover loyalty.',revolt:'Rebellion',revoltText:'Below 25 loyalty and 60 national stability, a theater may rise if stationed troops cannot keep order. A local garrison fights the uprising; without one, the rebels take control immediately.',war:'Civil war',warText:'Caesar and Pompey command opposing Roman factions. Their colors show military control during the conflict, not separate sovereign states.',log:'Campaign dispatches',sourceNote:'Historical framework: Caesar crossed the Rubicon in January 49 BCE. Theater ownership, troop totals, income, travel times, and battle ratings are simplified gameplay estimates. The coastline follows public-domain Natural Earth physical geography; operational borders are gameplay approximations, not ancient administrative boundaries.',instructions:'Choose an army, select Order march, then click a connected theater. Advance time to resolve travel and combat.',savePrompt:'Choose save slot 1–3',saved:'Campaign saved in slot',loaded:'Campaign loaded from slot',empty:'That slot is empty.',victory:'Pompeian command defeated · the campaign continues',noArmy:'No field army selected',atWar:'At war',neutral:'Independent',terrainNames:{plain:'Plain',hills:'Hills',forest:'Forest',urban:'Urban',desert:'Desert'},sourceTitle:'Research and accuracy notes',open:'Open source ↗',legend:'CAMPAIGN CONTROL',sea:'Sea crossing · 8¤',land:'Land route',clear:'Clear selection'},
  zh:{subtitle:'一个与自身交战的共和国',campaign:'公元前49年 · 凯撒内战',historical:'历史战役',schematic:'示意性作战地图 · 战区与路线为游戏抽象',new:'新战役',save:'保存',load:'读取',pause:'暂停',play:'开始',speed:'速度',month:'月份',treasury:'国库',food:'粮食',manpower:'兵源',stability:'稳定度',legitimacy:'合法性',strength:'野战兵力',map:'战役地图',military:'军事',government:'政府',chronicle:'战报',sources:'史料',select:'选择战区或军队',selected:'所选战区',owner:'指挥方',terrain:'地形',city:'主要城市',supply:'补给上限',loyalty:'地方忠诚度',fort:'防御工事',recruit:'征召军团 · 24¤ / 3,000人 / 6粮',recruitFail:'资源不足，或此战区不属于你。',army:'所选军队',men:'士兵',morale:'士气',commander:'指挥官',order:'下达行军令',cancel:'取消命令',target:'点击地图上相邻的战区。',invalid:'无合法行军路线。进入敌方战区需要处于战争状态。',marching:'行军中',siege:'围攻中',available:'待命',armies:'野战军队',tax:'税收政策',low:'低',normal:'标准',high:'高',taxText:'高税率增加收入，却会损害地方忠诚度；低税率可恢复忠诚度。',revolt:'叛乱',revoltText:'地方忠诚低于25且国家稳定度低于60时，驻军若无力维持秩序，战区可能起义。有驻军则实际交战；无驻军则叛军立即接管。',war:'内战',warText:'凯撒与庞培分别指挥罗马敌对派系。颜色表示内战期间的军事控制，而不是两个主权国家。',log:'战役记录',sourceNote:'史实框架：凯撒于公元前49年1月越过卢比孔河。战区控制、兵力、收入、行军时间和战斗数值均为简化的游戏估计。海岸线依据公共领域 Natural Earth 地理数据；作战边界为游戏近似，非古代行政区界。',instructions:'选择军队，点击“下达行军令”，再点击相连战区。推进时间即可结算行军与战斗。',savePrompt:'选择存档栏位 1–3',saved:'战役已保存至栏位',loaded:'已从栏位读取战役',empty:'该栏位为空。',victory:'庞培派势力瓦解 · 战役仍可继续',noArmy:'尚未选择野战军',atWar:'交战中',neutral:'独立',terrainNames:{plain:'平原',hills:'丘陵',forest:'森林',urban:'城市',desert:'沙漠'},sourceTitle:'研究与准确性说明',open:'打开史料 ↗',legend:'战役控制',sea:'海上航线 · 8¤',land:'陆上路线',clear:'清除选择'}
};
Object.assign(ui.en,{diplomacy:'Diplomacy',declare:'Declare war · −5 legitimacy',peace:'Offer peace · retain control',diplomacyText:'Egypt is an independent kingdom. War permits movement into its territory; peace ends active hostilities and cancels hostile marches and sieges.'});
ui.en.victorySenate='Caesarian command defeated · the campaign continues';ui.zh.victorySenate='凯撒派势力瓦解 · 战役仍可继续';
Object.assign(ui.zh,{diplomacy:'外交',declare:'宣战 · 合法性 −5',peace:'议和 · 保持现有控制',diplomacyText:'埃及是独立王国。战争允许军队进入其领土；议和结束敌对行动，并取消敌方行军和围攻。'});
Object.assign(ui.en,{neighbors:'Neighboring kingdoms',improve:'Improve relations · 10¤',ally:'Form alliance · relations ≥ 30',breakAlliance:'Break alliance',allied:'Allied',relations:'Relations',diplomacyText:'Allies join wars you declare. Peace preserves current control. Relations and alliances are a simplified game model.'});
Object.assign(ui.zh,{neighbors:'周边王国',improve:'改善关系 · 10¤',ally:'结盟 · 关系至少 30',breakAlliance:'解除同盟',allied:'同盟',relations:'关系',diplomacyText:'盟友加入你宣告的战争。议和保留当前控制。关系与同盟是简化的游戏模型。'});
Object.assign(ui.en,{chooseFaction:'Play as',rejected:'The proposal was declined or the conditions are not met.',diplomacyText:'Allies join wars when possible. A stronger opponent may refuse peace. A separate peace preserves current control; allies remain at war.'});
Object.assign(ui.zh,{chooseFaction:'选择国家',rejected:'提议被拒绝或条件不足。',diplomacyText:'盟友会在条件允许时参战。较强的对手可能拒绝议和；单独议和保留现有控制，盟友的战争继续。'});
ui.en.recruit='Raise forces · 24¤ / 3,000 men / 6 grain';ui.zh.recruit='征召军队 · 24¤ / 3,000人 / 6粮';
Object.assign(ui.en,{political:'Political',terrainMap:'Terrain',close:'Close',startCampaign:'Begin campaign',setup:'Campaign menu',menu:'Menu',mapNote:'Cliopatria/AWMC overlays · GSHHG coast · Mapzen/AWS modern elevation and seabed · Natural Earth inland waters · operational borders approximate',mapNoteCompact:'Cliopatria/AWMC · GSHHG · Mapzen/AWS · Natural Earth · borders approximate',legacyMapNote:'Cliopatria/AWMC historical overlays · GSHHG coast · Natural Earth rivers · stripes show mixed control',oldFaction:'This save controls a non-Roman faction.'});
Object.assign(ui.zh,{political:'政治',terrainMap:'地形',close:'关闭',startCampaign:'开始战役',setup:'战役菜单',menu:'菜单',mapNote:'Cliopatria/AWMC 历史覆盖层 · GSHHG 海岸 · Mapzen/AWS 现代高程与海底地形 · Natural Earth 内陆水系 · 作战区界线为近似',mapNoteCompact:'Cliopatria/AWMC · GSHHG · Mapzen/AWS · Natural Earth · 边界近似',legacyMapNote:'Cliopatria/AWMC 历史覆盖层 · GSHHG 海岸 · Natural Earth 河流 · 条纹表示混合控制',oldFaction:'此存档控制的是非罗马势力。'});
ui.en.sourceNote='Polity shapes: Seshat Cliopatria v0.2.1, CC BY 4.0, for 49 BCE. Roman regional outlines: Ancient World Mapping Center, c. 60 BCE, ODbL 1.0, intersected with Cliopatria. Dates and ancient boundaries are uncertain. Several playable theaters share one historical polygon; stripes show mixed control rather than an invented boundary. Coast and rivers: Natural Earth, public domain.';ui.zh.sourceNote='政体范围：Seshat Cliopatria v0.2.1（CC BY 4.0），取覆盖公元前49年的数据。罗马区域轮廓：古代世界地图中心约前60年数据（ODbL 1.0），与 Cliopatria 范围相交。古代边界和日期存在不确定性；多个游戏战区共用一个史料多边形时，条纹表示混合控制，并不代表内部边界。海岸和河流来自公共领域 Natural Earth。';
Object.assign(ui.en,{selectTheater:'Choose theater',chooseDestination:'Destination',groupNote:'Several theaters share historical outlines; stripes indicate mixed control. The dotted Salona marker selects Illyricum: its historical command had no securely defined boundary. Diamonds mark approximate Rubicon and Castulo areas, not border lines.'});
Object.assign(ui.zh,{selectTheater:'选择战区',chooseDestination:'目的地',groupNote:'部分战区共用历史轮廓；条纹表示混合控制。伊利里库姆的萨洛纳虚线标记可点击选择；其历史管辖边界无法确定。菱形标示卢比孔河和卡斯图洛附近的参考地点，并非边界线。'});
Object.assign(ui.en,{development:'Development',ideas:'National Ideas'});
Object.assign(ui.zh,{development:'文明发展',ideas:'国家理念'});

const localStorage=browserStorage('localStorage'),sessionStorage=browserStorage('sessionStorage');
let lang=localStorage.getItem('spqr-lang')==='zh'?'zh':'en';
const initialView=(centerId='cisalpine',grand=true)=>{
 const widthBound=grand?GRAND_MAP_WIDTH:1200;
 if(window.innerWidth>800){
  const stageWidth=Math.max(1,window.innerWidth-(window.innerWidth<=1050?54:58));
  const stageHeight=Math.max(1,window.innerHeight-54);
  const heightBound=grand?GRAND_MAP_HEIGHT:650;
  const height=Math.min(heightBound,widthBound*stageHeight/stageWidth);
  const width=height*stageWidth/stageHeight;
  const [center]=mapPoint(centerId);
  return [Math.max(0,Math.min(widthBound-width,center-width/2)),(heightBound-height)/2,width,height];
 }
 const stageWidth=Math.max(200,window.innerWidth-(window.innerWidth<=700?42:58)),stageHeight=Math.max(360,window.innerHeight-54);
 const width=Math.max(200,Math.min(580,Math.round(650*stageWidth/stageHeight))),[center]=mapPoint(centerId);
 return [Math.max(0,Math.min(widthBound-width,center-width/2)),0,width,650];
};
let state=newGrandGame(),selectedRegion='cisalpine',selectedArmy='xiii',selectedBattle=null,reportFilters={},dismissedAlert=null,tab='map',devBranch='material',treeZoom=1,ordering=false,speed=1,playing=false,timer=null,toast='',chosenFaction='caesar',setupOpen=false,panelOpen=false,mapMode='political',view=null;
const mapSpan=()=>state.grandMap?GRAND_MAP_WIDTH:1200;
const mapHeight=()=>state.grandMap?GRAND_MAP_HEIGHT:650;
const received=receiveHandoff(sessionStorage,'campaign',upgradeSave);
const current=received?null:readCurrentCampaign(localStorage);
let entryOpen=!received;
if(received||current){state=received||current;selectedRegion=state.regions.find(r=>r.owner===state.player)?.id||state.regions[0]?.id;selectedArmy=state.armies.find(a=>a.owner===state.player)?.id||null;chosenFaction=state.player;view=null}
const t=k=>ui[lang][k]; const n=a=>a?.[lang==='zh'?1:0]||'';
const labelFaction=id=>n(FACTIONS[id]?.short)||id;
const fmt=x=>Math.round(x).toLocaleString(lang==='zh'?'zh-CN':'en-US');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function flash(message){toast=message;render();setTimeout(()=>{if(toast===message){toast='';render()}},3200)}
function date(){return lang==='zh'?`公元${state.year<0?'前':'后'}${Math.abs(state.year)}年 ${state.month}月`:`${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][state.month-1]} ${Math.abs(state.year)} ${state.year<0?'BCE':'CE'}`}
function ownArmies(){return state.armies.filter(a=>a.owner===state.player)}
function status(a){if(a.reconPending)return pendingReconText(a.reconPending,lang);return a.trainingRemaining?(lang==='zh'?'训练中':'Training'):a.move?.returning?(lang==='zh'?'运兵舰队返航中':'Returning by sea'):a.move?`${t('marching')} → ${n(region(state,a.move.to).name)} (${a.move.remaining})`:a.siege?`${t('siege')} (${a.siege.remaining})`:t('available')}

function mapSvg(){const a=army(state,selectedArmy);return drawMap(state,{selectedRegion,selectedArmy,mode:mapMode,lang,view,reachable:ordering&&a?adjacent(a.region,state).map(x=>x.to):[],recentChanges:(state.campaignEvents||[]).filter(e=>e.type==='control'&&e.year===state.year&&e.month===state.month).map(e=>e.regionId),banner:loadProfile().banner})}

function mapCartouche(){
 if(!state.grandMap)return '';
 const box=document.querySelector('.map-wrap')?.getBoundingClientRect(),scale=Math.min((box?.width||1)/view[2],(box?.height||1)/view[3]);
 const latitude=55-(view[1]+view[3]/2)*31/650;
 const pxPerKm=scale*1200/(62*111.2*Math.cos(latitude*Math.PI/180));
 const narrow=window.innerWidth<=700,target=narrow?60:82,limit=narrow?70:115,steps=[25,50,100,200,250,500,1000,2000];
 const fitting=steps.filter(km=>Math.round(km*pxPerKm)<=limit);
 const distance=(fitting.length?fitting:steps).reduce((best,next)=>Math.abs(next*pxPerKm-target)<Math.abs(best*pxPerKm-target)?next:best);
 const width=Math.round(distance*pxPerKm),zh=lang==='zh';
 const controllers=[...new Set(state.regions.map(region=>region.owner))];
 const ownerOrder=['caesar','senate',...Object.keys(FACTIONS).filter(id=>!['caesar','senate'].includes(id))];
 const powerKey=`<div class="map-power-key">${ownerOrder.filter(id=>controllers.includes(id)).map(id=>`<span data-owner="${id}"><i style="background:${identity(id).map}"></i>${esc(FACTIONS[id].short[zh?1:0])}</span>`).join('')}</div>`;
 const militaryKey=mapMode==='military'?(zh?'军旗与边线表示阵营\n白牌为己方人数\n? 上次报告位置，兵力未确认\n虚线箭头表示行军':'Flags and borders show factions\nIvory counts show friendly troops\n? Last report, strength unknown\nDashed arrows show marches'):'';
 const siteKey=`<div class="map-site-key">● ${zh?'城点：当前控制方':'City dots: current control'}</div>`;
 const controlDescription=(zh?'城点颜色表示当前控制方。':'City dots show the current controller.')+(mapMode==='political'?(zh?'彩色区域仅表示近似控制范围。':'Colored areas show approximate control only.'):'');
 return `<div class="map-cartouche" aria-label="${zh?`地图方向：北在上。比例尺约${distance}公里。蓝色为海，浅色为陆地。${controlDescription} ${militaryKey}`:`Map orientation: north is up. Approximate scale ${distance} kilometres. Blue is sea; pale color is land. ${controlDescription} ${militaryKey}`}"><span class="map-compass" aria-hidden="true"><b>${zh?'北':'N'}</b><i></i></span><div class="map-cartouche-body"><div class="map-key"><span><i class="map-key-sea"></i>${zh?'海':'SEA'}</span><span><i class="map-key-land"></i>${zh?'陆':'LAND'}</span></div>${powerKey}${siteKey}${militaryKey?`<div class="military-map-key">${militaryKey}</div>`:''}<div class="map-distance"><i style="width:${width}px"></i><b>${zh?'约 ': '≈ '}${distance} km</b></div></div></div>`;
}

function stat(k,value){return `<div class="stat"><small>${t(k)}</small><strong>${value}</strong></div>`}
function socialDetails(r){
 if(!state.grandMap)return '';
 const own=r.owner===state.player,unknown=lang==='zh'?'未知':'Unknown';
 const faith=({['roman-cults']:['Roman civic cults','罗马城邦祭仪'],['hellenic-cults']:['Hellenic cults','希腊祭仪'],['egyptian-cults']:['Egyptian cults','埃及祭仪'],['local-cults']:['Local traditions','地方信仰']})[r.faiths?.[0]?.id]||['Local traditions','地方信仰'];
 return `<div><dt>${lang==='zh'?'人口':'Population'}</dt><dd>${own?fmt(r.population):lang==='zh'?'未调查':'Unsurveyed'}</dd></div><div><dt>${lang==='zh'?'主要信仰':'Main tradition'}</dt><dd>${faith[lang==='zh'?1:0]} · ${r.faiths?.[0]?.share||70}%</dd></div><div><dt>${lang==='zh'?'民众满意度':'Civic satisfaction'}</dt><dd>${own?`${r.civicSatisfaction}%`:unknown}</dd></div><div><dt>${lang==='zh'?'融合度':'Integration'}</dt><dd>${own?`${r.integration}%`:unknown}</dd></div><div><dt>${lang==='zh'?'基础税基':'Base tax'}</dt><dd>${own?Number(r.tax.toFixed(2)):unknown}</dd></div><div><dt>${lang==='zh'?'基础粮产 / 月':'Base harvest / month'}</dt><dd>${own?Number(r.food.toFixed(2)):unknown}</dd></div>`;
}
function warOverview(){
 const opponents=(state.wars||[]).filter(pair=>pair.includes(state.player)).map(pair=>pair.find(id=>id!==state.player));
 const civil=['caesar','senate'].includes(state.player)&&opponents.includes(state.player==='caesar'?'senate':'caesar');
 const current=opponents.length?opponents.map(id=>labelFaction(id)).join(lang==='zh'?'、':', '):lang==='zh'?'无':'None';
 return `<div class="rule-block"><h3>${lang==='zh'?'当前战争':'ACTIVE WARS'}</h3><p>${lang==='zh'?'交战对象：':'Opponents: '}${esc(current)}${lang==='zh'?'。':'.'}</p>${civil?`<p>${t('warText')}</p>`:''}</div>`;
}
function mapLegendFactions(){return [...new Set([state.player,'caesar','senate'])].map(id=>[id,FACTIONS[id]])}
function recruitmentControl(quote){
 const zh=lang==='zh';
 if(!quote.training)return '<p class="hint">'+(zh?'仅可在己方控制的战区征召。':'Recruit only in a theater you control.')+'</p>';
 const monthlyTreasury=Math.round(quote.monthlyTreasury),monthlyFood=quote.monthlyFood.toFixed(1);
 const label=zh?`征召军队 · ${quote.cost}¤ / 3,000人 / 6粮`:`Raise forces · ${quote.cost}¤ / 3,000 men / 6 food`;
 const reason={territory:zh?'只能在己方战区征兵。':'Recruit only in a theater you control.',faction:zh?'此势力无法征兵。':'This command cannot recruit.',treasury:zh?`需要${quote.cost}国库。`:`Requires ${quote.cost} treasury.`,manpower:zh?'需要3,000兵源。':'Requires 3,000 manpower.',food:zh?'需要6粮食。':'Requires 6 food.'}[quote.reason]||'';
 const upkeep=zh?`新军团每月约增加${monthlyTreasury}国库军费和${monthlyFood}粮食消耗；地方忠诚减少${quote.loyalty}。`:`The new legion adds about ${monthlyTreasury} treasury upkeep and ${monthlyFood} food consumption each month; local loyalty falls by ${quote.loyalty}.`;
 return `<button class="action" id="recruit" ${quote.ok?'':'disabled'}>${label}</button><p class="hint">${musterForecast(quote,zh)} ${upkeep}</p>${reason?`<p class="hint">${reason}</p>`:''}`;
}
function panel(){
  const r=region(state,selectedRegion),a=visibleArmyForPlayer(state,state.player,selectedArmy),recruitQuote=r?recruitmentQuote(state,r.id):null;
  if(tab==='notifications')return `<div class="panel-heading"><h2>${reportLabel('notifications',lang)}</h2></div>${notificationsHtml(state,lang)}`;
  if(tab==='battle')return battleReportHtml(state,state.battles?.find(b=>b.id===selectedBattle),lang);
  if(tab==='development')return developmentPanel(state,lang,devBranch);
  if(tab==='ideas')return ideasPanel(state,lang);
  if(tab==='military')return `<div class="panel-heading"><span class="eyebrow">${['caesar','senate'].includes(state.player)?'LEGIONES':lang==='zh'?'野战部队':'FIELD FORCES'}</span><h2>${t('armies')}</h2></div><div class="army-list">${ownArmies().map(x=>`<button data-select-army="${x.id}" class="army-row ${selectedArmy===x.id?'on':''}"><span><b>${esc(n(x.name))}</b><small>${esc(n(region(state,x.region).name))} · ${esc(status(x))}</small></span><strong>${fmt(x.men)}</strong></button>`).join('')}</div><p class="hint">${t('instructions')}</p>`;
  if(tab==='government')return `<div class="panel-heading"><span class="eyebrow">${esc((state.world.leadership[state.player]||[]).map(id=>n(CHARACTER_CATALOG[id]?.name)).filter(Boolean).join(lang==='zh'?'、':', ')||(lang==='zh'?'暂缺':'Vacant'))}</span><h2>${labelFaction(state.player)} · ${t('government')}</h2></div>${warOverview()}${courtMediationHtml(state,lang)}<div class="rule-block"><h3>${t('diplomacy')}</h3><p>${t('diplomacyText')}</p>${PLAYABLE.filter(id=>id!==state.player&&state.regions.some(r=>r.owner===id)).map(id=>{const war=isWar(state,state.player,id),allied=isAllied(state,state.player,id),rel=relation(state,state.player,id),civil=['caesar','senate'].includes(state.player)&&id===(state.player==='caesar'?'senate':'caesar'),civilResolved=civil&&Boolean(state.civilWarOutcome||state.campaignOutcome);return `<div class="diplomatic-country"><span class="identity-inline">${factionMark(id)}<b>${labelFaction(id)}</b></span> · ${t('relations')} ${rel} ${allied?' · '+t('allied'):''}${war?' · '+t('atWar'):''}<button class="action" data-dip="${id}" data-act="${war?(civil?'settlement':'peace'):'war'}" ${allied||civilResolved?'disabled':''}>${civilResolved?(lang==='zh'?'内战已结束':'Civil war concluded'):war?(civil?(lang==='zh'?'提出内战和议 · 4国库':'Propose civil settlement · 4¤'):t('peace')):t('declare')}</button><button class="action" data-dip="${id}" data-act="improve" ${war?'disabled':''}>${t('improve')}</button><button class="action" data-dip="${id}" data-act="${allied?'break':'alliance'}" ${!allied&&(rel<30||war)?'disabled':''}>${allied?t('breakAlliance'):t('ally')}</button>${civil&&war&&!civilResolved?`<p class="settlement-advice">${esc(settlementAdvice(state,state.player,id,lang))}</p>`:''}</div>`}).join('')}</div>${state.world.governments?.[state.player]?.civilWarRecognition?`<div class="rule-block"><p>${state.world.governments[state.player].civilWarRecognition==='recognized'?(lang==='zh'?'内战和议已确认本方政府的政治地位。':'The civil settlement recognizes this government.'):(lang==='zh'?'本方已在内战和议中承认对方政府。':'This government conceded recognition in the civil settlement.')}</p></div>`:''}${budgetHtml(state,lang,warContributionPlan(state,state.player),emergencyProvisionsPlan(state,state.player),state.player==='caesar'?aerariumPlan(state,state.player):null)}<div class="rule-block"><h3>${t('tax')}</h3><div class="segmented">${['low','normal','high'].map(level=>`<button data-tax="${level}" class="${state.factions[state.player].tax===level?'active':''}">${t(level)}</button>`).join('')}</div><p>${t('taxText')}</p></div><div class="rule-block"><h3>${t('revolt')}</h3><p>${t('revoltText')}</p></div>`;
  if(tab==='chronicle')return `<div class="panel-heading"><span class="eyebrow">ANNALES</span><h2>${reportLabel('chronicle',lang)}</h2></div>${briefingHtml(state,lang)}${chronicleHtml(state,lang,reportFilters)}`;
  if(tab==='sources')return `<div class="panel-heading"><span class="eyebrow">FONTES</span><h2>${t('sourceTitle')}</h2></div><p class="source-note">${t('sourceNote')}</p><div class="source-list">${SOURCES.map(s=>`<a href="${s.url}" target="_blank" rel="noopener noreferrer"><span>${esc(s.title)}</span><small>${t('open')}</small></a>`).join('')}</div>`;
  return `<div class="panel-heading"><span class="eyebrow">PROVINCIA</span><h2>${r?t('selected'):t('select')}</h2></div>${r?`<div class="region-title"><div class="campaign-identity">${factionMark(r.owner,'banner')}</div><div><h3>${esc(n(r.name))}</h3><small>${esc(r.city)}</small></div></div><dl class="detail-list"><div><dt>${t('owner')}</dt><dd>${esc(labelFaction(r.owner))}</dd></div><div><dt>${t('terrain')}</dt><dd>${t('terrainNames')[r.terrain]}</dd></div><div><dt>${t('supply')}</dt><dd>${r.supply},000</dd></div><div><dt>${t('loyalty')}</dt><dd>${r.owner===state.player?r.loyalty+'%':(lang==='zh'?'未知':'Unknown')}</dd></div><div><dt>${t('fort')}</dt><dd>${fortificationText(state,state.player,r.id,lang)}</dd></div>${socialDetails(r)}</dl>${recruitmentControl(recruitQuote)}`:''}<div class="separator"></div><span class="eyebrow">EXERCITVS</span><h3 class="section-title">${t('army')}</h3>${a?`<div class="selected-army"><span class="identity-inline">${factionMark(a.owner,'insignia')}<b>${esc(n(a.name))}</b></span>${a.owner===state.player?`<small>${esc(n(a.commander))}</small><small>${fmt(a.men)} ${t('men')} · ${a.morale} ${t('morale')}</small><small>${esc(status(a))}</small>`:`<small>${lang==='zh'?`上次报告：${campaignDate(a.year,a.month,true)}；当前位置、兵力和状态未知。`:`Last reported ${campaignDate(a.year,a.month,false)}; current location, strength and status unknown.`}</small>${CHARACTER_CATALOG[a.commanderId]?`<small>${lang==='zh'?'上次报告的指挥官':'Reported commander'}: ${esc(n(CHARACTER_CATALOG[a.commanderId].name))} · ${lang==='zh'?'可能过时':'may be outdated'}</small>`:''}`}</div><button class="action primary" id="order" ${a.owner!==state.player||!!a.move||!!a.siege||!!a.reconPending||!!a.trainingRemaining?'disabled':''}>${ordering?t('cancel'):t('order')}</button>${a.owner===state.player&&!a.move&&!a.siege&&!a.reconPending&&!a.trainingRemaining&&region(state,a.region).owner===state.player&&(a.experience<5||a.morale<100)?`<button class="action" id="train-army" ${a.experience>=5&&armySupply(state,a)<.5?'disabled title="Requires at least 50% actual supply / 需要至少50%实际补给"':''}>${lang==='zh'?(a.experience>=5?'老兵休整 · 至多恢复6士气 · 8国库/2粮/1月':'野战训练 · 8国库/2粮/1月'):(a.experience>=5?'Veteran rest · up to +6 morale · 8¤ / 2 food / 1 month':'Field training · 8¤ / 2 food / 1 month')}</button>`:''}${state.grandMap&&a.owner===state.player&&a.men>1500&&!a.move&&!a.siege&&!a.reconPending&&!a.trainingRemaining&&region(state,a.region).owner===state.player&&!state.wars.some(w=>w.includes(state.player))?`<button class="action" id="release-levies">${lang==='zh'?'退役部分兵员 · 查看收支':'Release levies · Preview budget'}</button>`:''}${ordering?`<p class="order-note">${t('target')}</p>`:''}`:`<p class="hint">${t('noArmy')}</p>`}`;
}

function marchFailure(plan){
 if(plan.reason==='transport-capacity')return lang==='zh'?`这支军队有${fmt(plan.required)}人；本港最大可用运输舰队只能搭载${fmt(plan.available)}人。需在同一舰队增加运输船后才能启航。`:`This army has ${fmt(plan.required)} soldiers; the largest ready fleet here carries ${fmt(plan.available)}. Add transports to that fleet before embarking.`;
 if(plan.reason==='transport-fleet')return lang==='zh'?'本港运输舰队尚未就绪；检查水手、补给、船况、封存状态和当前命令。':'No transport fleet is ready here; check crew, supplies, hull, reserve status and current orders.';
 if(plan.reason==='transport')return lang==='zh'?'渡海还需要8国库。':'A crossing needs 8 treasury.';
 return t('invalid');
}
function requestMarch(destination){
 const plan=previewMarch(state,selectedArmy,destination);if(!plan.ok){flash(marchFailure(plan));return}
 const commit=()=>{const result=moveArmy(state,selectedArmy,destination);if(!result.ok){flash(marchFailure(result));return}ordering=false;selectedRegion=destination;tab='map';panelOpen=true;render()};
 const threat=firstHostileOnRoute(state,selectedArmy,destination,plan);
 if(!threat){commit();return}
 const unit=army(state,selectedArmy),target=region(state,threat.regionId),enRoute=threat.regionId!==destination,overlay=document.createElement('div');overlay.className='march-review-overlay';overlay.innerHTML=`<div class="march-review" role="dialog" aria-modal="true" aria-label="${lang==='zh'?'战前情报':'Pre-battle intelligence'}">${enRoute?`<p class="hint">${lang==='zh'?`前往${esc(n(region(state,destination).name))}的路线先穿过敌方控制的${esc(n(target.name))}。以下情报针对途中首个敌区。`:`The route to ${esc(n(region(state,destination).name))} first crosses enemy-held ${esc(n(target.name))}. This assessment covers that first hostile theater.`}</p>`:''}${intelligenceHtml(marchAssessment(state,unit.id,destination,plan,threat),target,lang)}${!threat.adjacent?`<p class="hint">${lang==='zh'?'陆军斥候与接敌试探需要相邻的陆路。须先接近该敌区，才能派斥候。':'Army scouts and probes require an adjoining land route. Move to a neighboring land region before sending scouts.'}</p>`:''}<div class="march-review-actions"><button data-review="attack">${enRoute?(lang==='zh'?'仍要行军':'MARCH ANYWAY'):(lang==='zh'?'仍要进攻':'ATTACK ANYWAY')}</button>${threat.adjacent?`<button data-review="mark" aria-pressed="false"></button><button data-review="scouts">${lang==='zh'?'派斥候 · 4国库/2粮/1月':'SEND SCOUTS · 4¤ / 2 food / 1 month'}</button><button data-review="probe">${lang==='zh'?'试探敌阵 · 3粮/休整1月/可能伤亡':'PROBE POSITIONS · 3 food / 1 month recovery / possible losses'}</button>`:''}<button data-review="reinforce">${lang==='zh'?'请求增援 · 24国库/6粮/3000兵源/1月':'REQUEST REINFORCEMENTS · 24¤ / 6 food / 3,000 manpower / 1 month'}</button><button data-review="delay">${lang==='zh'?'延迟行军 · 推进1月':'WAIT · 1 month'}</button><button data-review="cancel">${lang==='zh'?'取消命令':'CANCEL ORDER'}</button></div><p class="review-feedback" role="status"></p></div>`;document.body.append(overlay);
 const close=()=>overlay.remove();overlay.querySelector('[data-review="attack"]').onclick=()=>{close();commit()};
 let marksChanged=false;
 const mark=overlay.querySelector('[data-review="mark"]');
 if(mark){
  const updateMark=()=>{
   const marked=(state.warCouncilMarks||[]).some(m=>m.owner===unit.owner&&m.regionId===threat.regionId);
   mark.setAttribute('aria-pressed',String(marked));
   mark.textContent=marked?(lang==='zh'?'取消侦察标记':'REMOVE RECON MARK'):(lang==='zh'?'标记此地待侦察':'MARK FOR RECON');
  };
  updateMark();
  mark.onclick=()=>{markReconRegion(state,unit.id,threat.regionId);marksChanged=true;updateMark()};
 }
 overlay.querySelector('[data-review="cancel"]').onclick=()=>{
  close();
  // A canceled preview changes no orders. Only a council mark needs
  // the underlying command list and map to be repainted.
  if(marksChanged)render();
  const picker=document.querySelector('#march-destination')||document.querySelector('#region-choice');
  if(picker?.id==='march-destination')picker.value='';
  const choice=document.querySelector('#region-choice');
  if(choice)choice.value=selectedRegion;
  picker?.focus();
 };
 if(threat.adjacent)overlay.querySelector('[data-review="scouts"]').onclick=()=>{const out=sendScouts(state,unit.id,threat.regionId);if(!out.ok){overlay.querySelector('.review-feedback').textContent=reconFailureText(out.reason,'scouts',state.factions[unit.owner],lang);return}close();ordering=false;render()};
 if(threat.adjacent)overlay.querySelector('[data-review="probe"]').onclick=()=>{const out=probePositions(state,unit.id,threat.regionId);if(!out.ok){overlay.querySelector('.review-feedback').textContent=reconFailureText(out.reason,'probe',state.factions[unit.owner],lang);return}close();ordering=false;render()};
 overlay.querySelector('[data-review="reinforce"]').onclick=()=>{const out=requestReinforcements(state,unit.id);if(!out.ok){overlay.querySelector('.review-feedback').textContent=reconFailureText(out.reason,'reinforce',state.factions[unit.owner],lang);return}close();ordering=false;render()};
 overlay.querySelector('[data-review="delay"]').onclick=()=>{if(threat.adjacent&&!delayAttack(state,unit.id,threat.regionId).ok)return;close();ordering=false;advanceMonth()};
}
function entryScreenHtml(){return `<div class="entry-screen"><div class="entry-art"></div><div class="entry-vignette"></div><section class="entry-content"><div class="entry-crest">❧　S P Q R　❧</div><p class="entry-era">${lang==='zh'?'公元前四十九年 · 共和国的黄昏':'XLIX BCE · THE REPUBLIC AT DUSK'}</p><h1>${lang==='zh'?'罗马能否得救？':'CAN YOU<br>SAVE ROME?'}</h1><p class="entry-lede">${lang==='zh'?'卢比孔河之后，命运属于你的军团、元老院与人民。':'Beyond the Rubicon, the fate of the Republic belongs to your legions, the Senate, and the people.'}</p><div class="entry-actions"><button id="entry-caesar">${lang==='zh'?'以凯撒开局':'BEGIN AS CAESAR'}</button><button id="entry-senate">${lang==='zh'?'以元老院开局':'BEGIN AS THE SENATE'}</button><label class="entry-foreign-label" for="entry-foreign-choice">${lang==='zh'?'独立势力':'INDEPENDENT COMMAND'}</label><select id="entry-foreign-choice">${PLAYABLE.slice(2).map(id=>`<option value="${id}">${esc(n(FACTIONS[id].name))}</option>`).join('')}</select><button id="entry-foreign">${lang==='zh'?'以所选势力开局':'BEGIN AS SELECTED COMMAND'}</button><button id="entry-continue">${current?(lang==='zh'?'继续当前战役':'CONTINUE CAMPAIGN'):(lang==='zh'?'打开经典地图 · 凯撒':'OPEN CLASSIC MAP · CAESAR')}</button><button id="entry-load">${lang==='zh'?'读取存档栏':'LOAD SAVE SLOT'}</button><button id="entry-import">${lang==='zh'?'上传存档文件':'IMPORT SAVE FILE'}</button><button id="entry-export">${lang==='zh'?'下载当前存档':'DOWNLOAD CURRENT SAVE'}</button><a href="./legacy/">${lang==='zh'?'罗马遗产 · 城市中心':'LEGACY OF ROME · CITY HUB'}</a><button id="entry-lang">${lang==='zh'?'ENGLISH':'中文'}</button></div><input id="entry-file" type="file" accept=".json,application/json" hidden><p id="entry-message" role="status"></p><small>${lang==='zh'?'作战领土为基于古代地点的游戏近似，非精确的古代行政区界。':'Operational territories approximate ancient places; their borders are gameplay reconstructions.'}</small></section></div>`}
function render(){
  document.documentElement.lang=lang==='zh'?'zh-CN':'en';
  if(entryOpen){document.getElementById('app').innerHTML=entryScreenHtml();bindEntry();return}
  writeCurrentCampaign(localStorage,state);
  if(!drawMap){loadClassicMap();return}
  view??=initialView(army(state,selectedArmy)?.region||selectedRegion,state.grandMap);
  const f=state.factions[state.player],strength=ownArmies().reduce((n,a)=>n+a.men,0);
  const yearLabel=lang==='zh'?`公元${state.year<0?'前':''}${Math.abs(state.year)}年`:`${Math.abs(state.year)} ${state.year<0?'BCE':'CE'}`;
  const romanCampaign=['caesar','senate'].includes(state.player);
  const campaignTitle=romanCampaign?`${yearLabel} · ${lang==='zh'?'凯撒内战':'Caesar’s Civil War'}`:esc(n(FACTIONS[state.player].name));
  const campaignSubtitle=romanCampaign?t('subtitle'):`${lang==='zh'?'独立势力战役':'Independent campaign'} · ${yearLabel}`;
  document.getElementById('app').innerHTML=`<header class="top"><div class="brand"><span class="laurel">✦</span><div><h1>SPQR</h1><small>CAN YOU SAVE ROME?</small></div></div><div class="campaign-name"><b>${campaignTitle}</b><small>${campaignSubtitle}</small></div><div class="top-stats">${stat('treasury',fmt(f.treasury)+' ¤')}${stat('food',fmt(f.food))}${stat('manpower',fmt(f.manpower))}${stat('stability',f.stability+'%')}${stat('legitimacy',f.legitimacy+'%')}${stat('strength',fmt(strength))}</div><button id="lang" class="language">${lang==='en'?'中文':'EN'}</button></header><div class="shell"><aside class="rail"><div class="rail-label">SENATVS POPVLVSQVE ROMANVS</div>${[['map','▣'],['military','⚔'],['government','§'],['development','◇'],['ideas','✦'],['chronicle','≡'],['sources','¶']].map(([id,icon])=>`<button data-tab="${id}" class="rail-item ${tab===id?'active':''}"><span>${icon}</span>${t(id)}</button>`).join('')}<div class="rail-foot">M·I<br>XLIX A.C.N.</div></aside><main><div class="map-toolbar"><div><span class="eyebrow">${t('historical')}</span><h2>${date()}</h2></div><div class="controls"><button id="open-atlas">${lang==='zh'?'精细战役地图':'DETAILED ATLAS'}</button><button id="new">${t('new')}</button><button id="save">${t('save')}</button><button id="load">${t('load')}</button><span class="control-sep"></span><button id="speed" title="${t('speed')}">×${speed}</button><button id="play" class="play">${playing?t('pause'):t('play')}</button><button id="step" class="step">+1 ${t('month')}</button></div></div><div class="map-wrap">${mapSvg()}<div class="map-hint">${t('instructions')}</div></div><div class="map-footer"><div class="legend"><span>${t('legend')}</span>${mapLegendFactions().map(([id,v])=>`<i style="background:${v.color}"></i>${esc(labelFaction(id))}`).join('')}</div><div>${t('schematic')}</div></div></main><aside class="inspector">${panel()}</aside></div>${state.victory?`<div class="victory">${t(state.player==='senate'?'victorySenate':'victory')}</div>`:''}${toast?`<div class="toast">${esc(toast)}</div>`:''}`;
  if(state.scenarioLabel){
    document.querySelector('.campaign-name b').textContent=n(state.scenarioLabel);
    document.querySelector('.campaign-name small').textContent=lang==='zh'?'特殊战役情景':'Special campaign scenario';
  }
  if(tab==='government'&&state.regions.some(r=>r.owner==='rebels')){
    const atWar=isWar(state,state.player,'rebels');
    document.querySelector('.inspector .rule-block')?.insertAdjacentHTML('beforeend',`<div class="diplomatic-country"><span class="identity-inline">${factionMark('rebels')}<b>${labelFaction('rebels')}</b></span> · ${atWar?lang==='zh'?'交战中':'At war':lang==='zh'?'叛乱阻断陆路时可清剿':'Rebels may cut land routes'}${atWar?'':`<button class="action" data-dip="rebels" data-act="war">${lang==='zh'?'清剿叛军':'Suppress rebellion'}</button>`}</div>`);
  }
  document.querySelector('.controls').insertAdjacentHTML('afterbegin',`<button id="open-notifications" class="notification-toggle">${reportLabel('notifications',lang)} <b>${unreadCount(state)}</b></button>`);
  document.querySelector('.controls').insertAdjacentHTML('beforeend',`<button id="end-campaign" ${state.achievementState?.finalized?'disabled':''}>${lang==='zh'?'结束战役':'END CAMPAIGN'}</button>`);
  if(state.achievementState?.finalized){document.querySelector('#play').disabled=true;document.querySelector('#step').disabled=true;document.querySelector('#app').insertAdjacentHTML('beforeend',campaignEndingHtml(state,lang,campaignReceipt(loadProfile(),state)))}
  else if(state.pendingCivilSettlement)document.querySelector('#app').insertAdjacentHTML('beforeend',campaignSettlementHtml(state,lang));
  else if(state.victory&&!state.victoryAcknowledged)document.querySelector('#app').insertAdjacentHTML('beforeend',campaignVictoryHtml(state,lang));
  const latest=state.campaignEvents?.find(e=>e.type==='control'&&e.previousOwner===state.player&&e.year===state.year&&e.month===state.month);
  if(latest&&tab==='map'&&latest.id!==dismissedAlert){const copy=eventText(state,latest,lang);document.querySelector('.map-wrap').insertAdjacentHTML('beforeend',`<div class="territory-alert">${factionMark(latest.newOwner,'insignia')}<small>${lang==='zh'?'紧急军报':'URGENT DISPATCH'} · ${eventDate(latest,lang)}</small><strong>${esc(copy.title)}</strong><span>${esc(copy.description)}</span><button data-report-region="${latest.regionId}">${reportLabel('location',lang)}</button>${latest.battleId?`<button data-report-battle="${latest.battleId}">${reportLabel('battle',lang)}</button>`:''}<button data-report-army-list="1">${reportLabel('armies',lang)}</button><button data-dismiss-alert="${latest.id}">${reportLabel('close',lang)}</button></div>`)}
  if(tab==='map')document.querySelector('.inspector').insertAdjacentHTML('beforeend',constructionPanel(state,lang,region(state,selectedRegion)));
  if(tab==='map'&&state.legacyScoutNote)document.querySelector('.inspector').insertAdjacentHTML('beforeend',`<p class="map-group-note">${lang==='zh'?'顾问提示：旧目击可能已经过时；进攻前派遣斥候，再比较兵力范围、报告日期与地形。':'Advisor: old sightings may be stale. Send scouts before an attack, then compare strength ranges, report dates and terrain.'}</p>`);
  const operationalArmy=army(state,selectedArmy);
  if(tab==='map'&&state.grandMap&&operationalArmy?.owner===state.player){
    const exits=adjacent(operationalArmy.region,state).filter(link=>!link.sea&&region(state,link.to)?.owner===state.player);
    const supply=armySupply(state,operationalArmy),cutOff=encircled(state,operationalArmy);
    const attrition=supply<.5&&operationalArmy.men>0?Math.max(1,Math.round(operationalArmy.men*(cutOff?.06:.02))):0;
    const status=cutOff?(lang==='zh'?'补给线被切断':'Supply route cut off'):supply<.5?(lang==='zh'?'补给线薄弱':'Weak supply route'):(lang==='zh'?'补给线可用':'Supply route open');
    const localWarning=attrition?`<p class="supply-risk">${lang==='zh'?`若条件不变，下月实际补给可能额外损失约${attrition.toLocaleString()}名士兵、至多${cutOff?5:2}点士气。`:`If unchanged, operational supply may cost about ${attrition.toLocaleString()} soldiers and up to ${cutOff?5:2} morale next month.`}</p>`:'';
    const nationalWarning=state.factions[state.player].food<0?`<p class="supply-risk">${lang==='zh'?'国库粮食已不足；即使当地补给充足，全国缺粮仍会造成额外损失。':'National food is below zero; shortages can cause additional losses even when local supply is sound.'}</p>`:'';
    const treasuryWarning=state.factions[state.player].treasury<0?`<p class="supply-risk">${lang==='zh'?'国库已负债；若月末仍低于零，所有军队士气−4、国家稳定度另受3点惩罚（士气最低20），即使当地补给充足也一样。':'Treasury is in debt. If it remains negative at monthly settlement, every army loses 4 morale and national stability takes a 3-point penalty (morale floor 20), even with full local supply.'}</p>`:'';
    const orders=operationalArmy.move||operationalArmy.siege||operationalArmy.trainingRemaining||operationalArmy.reconPending?'':`<button id="hold-position" ${operationalArmy.stance==='hold'?'disabled':''}>${operationalArmy.stance==='hold'?(lang==='zh'?`坚守中 · 准备${operationalArmy.prepared||0}/3`:`HOLDING · PREP ${operationalArmy.prepared||0}/3`):(lang==='zh'?'坚守阵地':'HOLD POSITION')}</button><button id="coordinate-attack">${operationalArmy.coordinated?(lang==='zh'?'取消协同':'CANCEL COORDINATION'):(lang==='zh'?'筹划侧击':'PLAN FLANKING')}</button><select id="retreat-destination"><option value="">${lang==='zh'?'撤退目的地':'Retreat destination'}</option>${exits.map(link=>`<option value="${link.to}">${esc(n(region(state,link.to).name))}</option>`).join('')}</select><button id="retreat-army">${lang==='zh'?'战略撤退':'RETREAT'}</button>`;
    document.querySelector('.inspector .panel-heading').insertAdjacentHTML('afterend',`<div class="operational-actions"><h3>${lang==='zh'?'作战态势':'OPERATIONS'}</h3><p>${lang==='zh'?'实际补给':'Actual supply'}: ${Math.round(supply*100)}% · ${status}</p>${localWarning}${nationalWarning}${treasuryWarning}${orders}</div>`);
    const retreatControl=document.querySelector('#retreat-army');
    if(retreatControl){
      const used=operationalArmy.lastStrategicRetreat?.year===state.year&&operationalArmy.lastStrategicRetreat.month===state.month;
      const note=lang==='zh'?'每支军队每月只能撤至一块相邻己方领土；消耗4点士气，若目的地仍被切断补给则消耗8点。':'Each army may retreat to one adjacent friendly territory per month. It costs 4 morale, or 8 if the destination remains cut off.';
      const message=used?(lang==='zh'?'本月已经撤退。':'Already retreated this month. ')+note:note;
      retreatControl.disabled=used||!exits.length;retreatControl.title=message;
      retreatControl.insertAdjacentHTML('afterend',`<p class="retreat-rule">${message}</p>`);
    }
  }
  const a=army(state,selectedArmy),destinations=ordering&&a?adjacent(a.region,state).map(x=>region(state,x.to)):[];
  document.querySelector('.map-wrap').insertAdjacentHTML('beforeend',`<div class="map-tools"><button id="political" class="${mapMode==='political'?'active':''}">${t('political')}</button>${state.grandMap?`<button id="military-map" aria-pressed="${mapMode==='military'}" class="${mapMode==='military'?'active':''}">${lang==='zh'?'军事':'Military'}</button>`:''}<button id="terrain-map" class="${mapMode==='terrain'?'active':''}">${t('terrainMap')}</button><button id="zoom-in">+</button><button id="zoom-out">−</button></div>${mapCartouche()}${ordering?`<div class="march-prompt">${t('target')} <label>${t('chooseDestination')} <select id="march-destination"><option value="">—</option>${destinations.map(r=>`<option value="${r.id}">${(state.warCouncilMarks||[]).some(m=>m.owner===state.player&&m.regionId===r.id)?(lang==='zh'?'⌕ 待侦察 · ':'⌕ Recon · '):''}${esc(n(r.name))}</option>`).join('')}</select></label> <button id="cancel-march">${t('cancel')}</button>${state.grandMap?`<small class="march-key"><span class="march-key-land">${lang==='zh'?'陆路':'Land'}</span><span class="march-key-sea">${lang==='zh'?'海路（需运输船）':'Sea (requires transports)'}</span></small>`:''}</div>`:''}<div class="map-attribution">${t(state.grandMap?(window.innerWidth<=700?'mapNoteCompact':'mapNote'):'legacyMapNote')}</div>`);
  if(state.grandMap&&view[2]<GRAND_MAP_WIDTH-20){
    const east=document.createElement('button');east.id='map-east';
    east.textContent=view[0]>(GRAND_MAP_WIDTH-view[2])/2?(lang==='zh'?'← 西部':'← WEST'):(lang==='zh'?'东部 →':'EAST →');
    document.querySelector('.map-tools').append(east);
  }
  document.querySelector('.map-wrap').classList.toggle('terrain-mode',mapMode==='terrain');
  document.querySelector('.inspector').classList.toggle('closed',!panelOpen);
  document.querySelector('.inspector').classList.toggle('wide',tab==='development'||tab==='ideas');
  document.querySelector('.inspector').classList.toggle('research',tab==='development');
  if(document.querySelector('.dev-cards'))document.querySelector('.dev-cards').style.zoom=treeZoom;
  document.querySelector('.inspector').insertAdjacentHTML('afterbegin',`<button id="close-panel" class="panel-close" aria-label="${t('close')}">×</button>`);
  if(tab==='map' && selectedRegion==='illyricum')document.querySelector('.inspector .region-title')?.insertAdjacentHTML('afterend',`<p class="map-group-note">${lang==='zh'?'史料说明：凯撒时代的伊利里库姆是东亚得里亚海的指挥范围，确切边界不明；游戏控制方仅为战役简化。':'Historical note: Caesar’s Illyricum was an eastern Adriatic command with no securely defined boundary; the game owner is a campaign abstraction.'}</p>`);
  if(tab==='map' && selectedRegion==='t106')document.querySelector('.inspector .region-title')?.insertAdjacentHTML('afterend',`<p class="map-group-note">${lang==='zh'?'史料说明：扎马的确切位置有争议。地图地点采用今 Jama 附近的一种考证方案；领土轮廓仅是游戏划分，不表示已证实的古代边界。':'Historical note: Zama’s exact location is debated. The map point follows the Jama identification; its territory outline is a gameplay partition, not a proven ancient border.'}</p>`);
  if(tab==='map' && selectedRegion==='t049')document.querySelector('.inspector .region-title')?.insertAdjacentHTML('afterend',`<p class="map-group-note">${lang==='zh'?'史料说明：Forum Iulii 的建城年代有争议，可能在前49年马赛投降之后，亦可能更晚。游戏在前49年开局设置此城，属于战役简化。':'Historical note: the founding of Forum Iulii is debated. It may postdate Massalia’s surrender in 49 BCE or be later. Its presence at the campaign opening is an abstraction.'}</p>`);
  if(tab==='map' && selectedRegion==='t068' && state.grandMap)document.querySelector('.inspector .region-title')?.insertAdjacentHTML('afterend',`<p class="map-group-note">${mundaNote(lang)}</p>`);
  if(tab==='map' && selectedRegion==='t032' && state.grandMap){
    const title=document.querySelector('.inspector .region-title');
    title.querySelector('h3').textContent=historicalSiteName('t032',state.year,lang,region(state,'t032').name);
    if(state.year< -43)title.querySelector('small').textContent=lang==='zh'?'后来的罗马殖民城址':'Later Roman colony site';
    title.insertAdjacentHTML('afterend',`<p class="map-group-note">${historicalSiteNote('t032',state.year,lang)} <a href="${LUGDUNUM_SOURCE}" target="_blank" rel="noopener noreferrer">${lang==='zh'?'博物馆史料':'Museum source'} ↗</a></p>`);
  }
  if(tab==='map' && selectedRegion==='t099')document.querySelector('.inspector .region-title')?.insertAdjacentHTML('afterend',`<p class="map-group-note">${lang==='zh'?'史料说明：提格拉诺刻尔塔的准确位置有争议，Arzan 与 Silvan 均为候选地；地图标记和领土轮廓只是近似表示。':'Historical note: Tigranocerta’s precise site is debated, with Arzan and Silvan among the proposed locations. Its marker and territory are approximate.'}</p>`);
  if(tab==='map')document.querySelector('.inspector .panel-heading').insertAdjacentHTML('afterend',`<label class="theater-picker">${state.grandMap?(lang==='zh'?'领土':'Territory'):t('selectTheater')} <select id="region-choice">${state.regions.map(r=>`<option value="${r.id}" ${r.id===selectedRegion?'selected':''}>${esc(n(r.name))}</option>`).join('')}</select></label><p class="map-group-note">${state.grandMap?(lang==='zh'?'121个可控领土；点选后显示的轮廓是依据古代地点划分的游戏战区，并非确证的行政边界。':'121 controllable territories; the outline shown on selection is a gameplay boundary based on ancient places, not an attested administrative border.'):t('groupNote')}</p>`);
  if(tab==='map'&&state.grandMap){
    const label=historicalSiteName('t032',state.year,lang,region(state,'t032').name);
    for(const option of document.querySelectorAll('#region-choice option[value="t032"],#march-destination option[value="t032"]'))option.textContent=label;
  }
  if(tab==='map'&&state.grandMap)document.querySelector('.inspector .panel-heading h2').textContent=lang==='zh'?'所选领土':'SELECTED TERRITORY';
  if(tab==='map'&&state.grandMap){const r=region(state,selectedRegion),list=document.querySelector('.inspector .detail-list');if(r&&list)list.insertAdjacentHTML('beforeend',`<div><dt>${lang==='zh'?'地方文化':'Local culture'}</dt><dd>${esc(cultureLabel(r.culture,lang))}</dd></div>`)}
  document.querySelector('#new').textContent=t('menu');
  if(setupOpen)document.querySelector('#app').insertAdjacentHTML('beforeend',`<div class="setup-backdrop"><section class="setup-panel"><button id="close-setup" class="panel-close" aria-label="${t('close')}">×</button><span class="eyebrow">SPQR · XLIX A.C.N.</span><h2>${t('setup')}</h2><div class="setup-saves"><button data-slot="save">${t('save')}</button><button data-slot="load">${t('load')}</button></div><div class="setup-saves"><button id="export-file">${lang==='zh'?'下载存档':'DOWNLOAD SAVE'}</button><button id="import-file">${lang==='zh'?'上传存档':'IMPORT SAVE'}</button><input id="import-input" type="file" accept=".json,application/json" hidden></div><a href="./legacy/">${lang==='zh'?'前往罗马遗产之城':'VISIT LEGACY OF ROME'}</a><p id="setup-faction-note">${chosenFaction==='caesar'||chosenFaction==='senate'?t('warText'):(lang==='zh'?'独立势力以自由模式开始；罗马内战仍由电脑继续演算。目前没有专属胜利条件。':'Independent commands begin in free play while the Roman civil war continues under AI control. A dedicated victory condition is not yet available.')}</p><label>${t('chooseFaction')} <select id="faction-choice">${PLAYABLE.map(id=>`<option value="${id}" ${id===chosenFaction?'selected':''}>${esc(n(FACTIONS[id].name))}</option>`).join('')}</select></label><button id="start-campaign" class="action primary">${t('startCampaign')}</button></section></div>`);
  if(setupOpen)document.querySelector('.setup-panel').insertAdjacentHTML('beforeend',`<div class="creator-credit"><span>${lang==='zh'?'创作者':'CREATOR'}</span><strong>stephen chu</strong><a href="https://github.com/stepOnO927" target="_blank" rel="noopener noreferrer">GitHub ↗</a></div>`);
  document.querySelector('.map-toolbar .eyebrow').textContent=`${t('historical')} · ${labelFaction(state.player)}`;
  bind();
}

function acceptCampaign(loaded){state=loaded;stop();syncFinalizedProfile();chosenFaction=state.player;selectedRegion=state.regions.find(r=>r.owner===state.player)?.id||state.regions[0].id;selectedArmy=state.armies.find(a=>a.owner===state.player)?.id||null;ordering=false;entryOpen=false;setupOpen=false;view=null;render()}
function offerMigration(loaded){
 if(loaded.grandMap){acceptCampaign(loaded);return}
 const oldCount=loaded.regions.length;
 const description=lang==='zh'
  ?`转换将把当前战役的${oldCount}个旧版大战区的控制权、建筑、军队及地方状态映射到新的121个领土；人物、外交、情报与战史继续保留。旧文件不会被覆盖。你也可以在旧版地图继续游玩。`
  :`Conversion will map this campaign's ${oldCount} legacy theaters, including control, buildings, armies and local conditions, into 121 territories while retaining characters, diplomacy, intelligence and battle history. The original file stays intact. You can also continue on the older map.`;
 const modal=document.createElement('div');modal.className='migration-backdrop';
 modal.innerHTML=`<section class="migration-dialog"><span>SPQR · SAVE COMPATIBILITY</span><h2>${lang==='zh'?'旧版战役存档':'Older campaign save'}</h2><p>${description}</p><div><button id="migrate-now">${lang==='zh'?'转换为大战役地图':'CONVERT TO GRAND MAP'}</button><button id="keep-legacy">${lang==='zh'?'保留旧版地图':'KEEP LEGACY MAP'}</button></div></section>`;
 document.body.append(modal);
 modal.querySelector('#migrate-now').onclick=()=>{const converted=convertToGrandMap(structuredClone(loaded));converted.legacyRunId=loaded.legacyRunId||globalThis.crypto?.randomUUID?.();converted.startYear=loaded.startYear??loaded.year;converted.startMonth=loaded.startMonth??loaded.month;modal.remove();acceptCampaign(converted)};
 modal.querySelector('#keep-legacy').onclick=()=>{modal.remove();acceptCampaign(loaded)};
}
function bindEntry(){
 const start=faction=>{const campaign=newGrandGame(faction);campaign.legacyScoutNote=loadProfile().purchases.includes('advisor-note');writeCurrentCampaign(localStorage,campaign);try{stageHandoff(sessionStorage,campaign,'atlas');location.assign('./map-lab/')}catch{acceptCampaign(campaign)}};
 document.querySelector('#entry-caesar').onclick=()=>start('caesar');document.querySelector('#entry-senate').onclick=()=>start('senate');document.querySelector('#entry-foreign').onclick=()=>start(document.querySelector('#entry-foreign-choice').value);
 document.querySelector('#entry-continue').onclick=()=>{entryOpen=false;render()};
 document.querySelector('#entry-load').onclick=()=>{entryOpen=false;slot('load');render()};
 document.querySelector('#entry-export').onclick=()=>downloadCampaign(state);
 document.querySelector('#entry-import').onclick=()=>document.querySelector('#entry-file').click();
 document.querySelector('#entry-file').onchange=async e=>{const file=e.target.files?.[0];if(!file)return;try{if(file.size>5_000_000)throw Error('File is too large');offerMigration(importCampaign(await file.text()))}catch{document.querySelector('#entry-message').textContent=lang==='zh'?'存档格式有误，无法上传。':'The save file could not be imported.'}finally{e.target.value=''}};
 document.querySelector('#entry-lang').onclick=()=>{lang=lang==='zh'?'en':'zh';tryStore(localStorage,'spqr-lang',lang);render()};
}

function stop(){playing=false;if(timer){clearInterval(timer);timer=null}}
function syncFinalizedProfile(){if(!state.achievementState?.finalized)return;const profile=loadProfile();recordCampaign(profile,state);if(!saveProfile(profile))toast=lang==='zh'?'浏览器未能保存罗马遗产；请下载战役存档。':'Could not save the Legacy profile in this browser. Download the campaign save.'}
function finalizeCampaign(result){stop();const ended=endCampaign(state,result);if(ended.ok)syncFinalizedProfile();render()}
function advanceMonth(){if(state.achievementState?.finalized||state.pendingCivilSettlement){stop();render();return}const before=state.nextCampaignEvent;tick(state);if(state.achievementState?.finalized){syncFinalizedProfile();stop()}if(state.pendingCivilSettlement||playing&&state.reportPreferences?.pauseCritical&&latestCritical(state,before))stop();render()}
function setPlaying(on){stop();if(state.achievementState?.finalized||state.pendingCivilSettlement){render();return}playing=on;if(on)timer=setInterval(advanceMonth,speed===1?1500:speed===2?800:350);render()}
function slot(action,choice=prompt(t('savePrompt'),'1')){
 const failure=message=>{
  const feedback=document.querySelector('#ending-load-feedback');
  if(feedback)feedback.textContent=message;
  else flash(message);
 };
 if(!choice||!['1','2','3'].includes(choice))return;const key=`spqr-save-${choice}`;if(action==='save'){flash(tryStore(localStorage,key,JSON.stringify(state))?`${t('saved')} ${choice}`:lang==='zh'?'浏览器存储不可用，无法保存；请下载战役存档。':'Browser storage is unavailable. Download the campaign save instead.')}else{try{const raw=localStorage.getItem(key);if(!raw){failure(t('empty'));return}const loaded=importCampaign(raw);offerMigration(loaded)}catch{failure(lang==='zh'?'存档无法读取。':'This save could not be read.')}}}
function bind(){
  document.querySelector('#open-notifications').onclick=()=>{tab='notifications';panelOpen=true;render()};
  document.querySelectorAll('[data-report-filter]').forEach(el=>el.onchange=()=>{reportFilters[el.dataset.reportFilter]=el.value;render()});
  document.querySelectorAll('[data-report-read]').forEach(el=>el.onclick=()=>{markRead(state,el.dataset.reportRead);render()});
  document.querySelector('#mark-all-reports-read')?.addEventListener('click',()=>{markAllRead(state);render()});
  const preference=document.querySelector('#pause-critical');if(preference)preference.onchange=()=>{state.reportPreferences.pauseCritical=preference.checked};
  const focusRegion=id=>{if(!region(state,id))return;selectedRegion=id;const [x,y]=mapPoint(id),scale=Math.min(1,500/view[2],330/view[3]),w=view[2]*scale,h=view[3]*scale;view=[Math.max(0,Math.min(mapSpan()-w,x-w/2)),Math.max(0,Math.min(mapHeight()-h,y-h/2)),w,h];tab='map';panelOpen=true;render()};
  document.querySelectorAll('[data-report-region]').forEach(el=>el.onclick=()=>focusRegion(el.dataset.reportRegion));
  document.querySelectorAll('[data-report-battle]').forEach(el=>el.onclick=()=>{selectedBattle=el.dataset.reportBattle;tab='battle';panelOpen=true;render()});
  document.querySelectorAll('[data-report-army]').forEach(el=>el.onclick=()=>{selectedArmy=state.armies.find(a=>a.id===el.dataset.reportArmy&&a.owner===state.player&&a.men>0)?.id||null;tab='military';panelOpen=true;render()});
  document.querySelectorAll('[data-report-army-list]').forEach(el=>el.onclick=()=>{tab='military';panelOpen=true;render()});
  document.querySelectorAll('[data-report-government]').forEach(el=>el.onclick=()=>{tab='government';panelOpen=true;render()});
  document.querySelectorAll('[data-report-character]').forEach(el=>el.onclick=()=>{tab='government';panelOpen=true;render()});
  document.querySelectorAll('[data-dismiss-alert]').forEach(el=>el.onclick=()=>{dismissedAlert=el.dataset.dismissAlert;render()});
  document.querySelectorAll('.report-card[data-event-id]').forEach(el=>el.onclick=e=>{if(e.target.closest('button'))return;const item=state.campaignEvents.find(x=>x.id===el.dataset.eventId);if(item?.regionId)focusRegion(item.regionId)});
  document.querySelectorAll('[data-tree-zoom]').forEach(el=>el.onclick=()=>{treeZoom=Math.max(.75,Math.min(1.3,treeZoom+(el.dataset.treeZoom==='in'?.1:-.1)));const tree=document.querySelector('.dev-cards');tree.style.zoom=treeZoom;tree.dispatchEvent(new Event('scroll'))});
  bindDevelopmentTreeNavigation(document,lang);
  bindIdeaSelection(document);
  document.querySelectorAll('[data-dev-branch]').forEach(el=>el.onclick=()=>{devBranch=el.dataset.devBranch;render()});
  document.querySelectorAll('[data-research]').forEach(el=>el.onclick=()=>{const r=researchInnovation(state,state.player,el.dataset.researchBranch,el.dataset.research);if(!r.ok)flash(`${lang==='zh'?'无法研究':'Research unavailable'}: ${r.reason}`);else render()});
  document.querySelectorAll('[data-recruit-figure]').forEach(el=>el.onclick=()=>{const r=recruitFigure(state,state.player,el.dataset.recruitFigure);if(!r.ok)flash(`${lang==='zh'?'无法邀请':'Invitation unavailable'}: ${r.reason}`);else render()});
  bindFigureRelease(state,lang,render);
  document.querySelectorAll('[data-adopt-idea]').forEach(el=>el.onclick=()=>{const r=adoptIdea(state,state.player,el.dataset.adoptIdea,Number(el.dataset.slot));if(!r.ok)flash(`${lang==='zh'?'无法装配':'Cannot equip'}: ${r.reason}`);else render()});
  document.querySelectorAll('[data-remove-idea]').forEach(el=>el.onclick=()=>{const r=removeIdea(state,state.player,el.dataset.removeIdea,Number(el.dataset.slot));if(!r.ok)flash(`${lang==='zh'?'无法移除':'Cannot remove'}: ${r.reason}`);else render()});
  document.querySelectorAll('[data-cancel-idea-adoption]').forEach(el=>el.onclick=()=>{const r=cancelIdeaAdoption(state,state.player);if(!r.ok)flash(`${lang==='zh'?'无法取消':'Cannot cancel'}: ${r.reason}`);else render()});
  document.querySelectorAll('[data-expand-idea]').forEach(el=>el.onclick=()=>{const r=expandIdeaSlot(state,state.player,el.dataset.expandIdea);if(!r.ok)flash(`${lang==='zh'?'无法扩展':'Cannot expand'}: ${r.reason}`);else render()});
  document.querySelectorAll('[data-build]').forEach(el=>el.onclick=()=>{const build=inscription=>{const r=startConstruction(state,state.player,selectedRegion,el.dataset.build,inscription);if(!r.ok)flash(`${lang==='zh'?'无法建造':'Cannot build'}: ${r.reason}`);else render()};if(el.dataset.build==='monument')openInscriptionEditor(el,lang,state.player,build);else build('')});
  document.querySelectorAll('[data-buy-material]').forEach(el=>el.onclick=()=>{const r=purchaseMaterials(state,state.player,el.dataset.buyMaterial);if(!r.ok)flash(`${lang==='zh'?'无法购买':'Cannot purchase'}: ${r.reason}`);else render()});
  document.querySelectorAll('[data-trade-id]').forEach(el=>el.onclick=()=>{const r=knowledgeTrade(state,state.player,el.dataset.tradeSeller,el.dataset.tradeBranch,el.dataset.tradeId);if(!r.ok)flash(r.reason==='access'?(lang==='zh'?'没有可通行的知识传递路线。':'No civilian route for knowledge transfer.'):`${lang==='zh'?'无法交易':'Trade unavailable'}: ${r.reason}`);else render()});
  document.querySelectorAll('[data-accept-offer-seller]').forEach(el=>el.onclick=()=>{const r=acceptKnowledgeOffer(state,state.player,el.dataset.acceptOfferSeller,el.dataset.offerBranch,el.dataset.offerId);if(!r.ok)flash(`${lang==='zh'?'无法接受报价':'Cannot accept offer'}: ${r.reason}`);else render()});
  document.querySelectorAll('[data-decline-offer-seller]').forEach(el=>el.onclick=()=>{declineKnowledgeOffer(state,state.player,el.dataset.declineOfferSeller,el.dataset.offerBranch,el.dataset.offerId);render()});
  document.querySelectorAll('[data-accept-purchase-buyer]').forEach(el=>el.onclick=()=>{const r=acceptKnowledgePurchase(state,state.player,el.dataset.acceptPurchaseBuyer,el.dataset.purchaseBranch,el.dataset.purchaseId);if(!r.ok)flash(`${lang==='zh'?'无法出售':'Cannot sell'}: ${r.reason}`);else render()});
  document.querySelectorAll('[data-decline-purchase-buyer]').forEach(el=>el.onclick=()=>{declineKnowledgePurchase(state,state.player,el.dataset.declinePurchaseBuyer,el.dataset.purchaseBranch,el.dataset.purchaseId);render()});
  document.querySelectorAll('[data-accept-exchange-request]').forEach(el=>el.onclick=()=>{const d=el.dataset,r=acceptKnowledgeExchange(state,state.player,d.exchangeRequestPartner,d.exchangeRequestOfferBranch,d.exchangeRequestOfferId,d.exchangeRequestWantBranch,d.exchangeRequestWantId);if(!r.ok)flash(`${lang==='zh'?'无法交换':'Cannot exchange'}: ${r.reason}`);else render()});
  document.querySelectorAll('[data-decline-exchange-request]').forEach(el=>el.onclick=()=>{const d=el.dataset;declineKnowledgeExchange(state,state.player,d.exchangeRequestPartner,d.exchangeRequestOfferBranch,d.exchangeRequestOfferId,d.exchangeRequestWantBranch,d.exchangeRequestWantId);render()});
  document.querySelectorAll('[data-negotiate-knowledge-agreement]').forEach(el=>el.onclick=()=>{const r=negotiateKnowledgeAgreement(state,state.player,el.dataset.negotiateKnowledgeAgreement);if(!r.ok)flash(`${lang==='zh'?'无法签订协定':'Cannot sign agreement'}: ${r.reason}`);else render()});
  document.querySelectorAll('[data-accept-knowledge-agreement-request]').forEach(el=>el.onclick=()=>{const r=acceptKnowledgeAgreement(state,state.player,el.dataset.acceptKnowledgeAgreementRequest);if(!r.ok)flash(`${lang==='zh'?'无法接受协定':'Cannot accept agreement'}: ${r.reason}`);else render()});
  document.querySelectorAll('[data-decline-knowledge-agreement-request]').forEach(el=>el.onclick=()=>{declineKnowledgeAgreement(state,state.player,el.dataset.declineKnowledgeAgreementRequest);render()});
  document.querySelectorAll('[data-cancel-knowledge-agreement]').forEach(el=>el.onclick=()=>{cancelKnowledgeAgreement(state,state.player,el.dataset.cancelKnowledgeAgreement);render()});
  document.querySelectorAll('[data-sell-id]').forEach(el=>el.onclick=()=>{const r=sellKnowledge(state,state.player,el.dataset.sellBuyer,el.dataset.sellBranch,el.dataset.sellId);if(!r.ok)flash(r.reason);else render()});
  document.querySelectorAll('[data-exchange-id]').forEach(el=>el.onclick=()=>{const offer=document.querySelector(`[data-exchange-offer="${el.dataset.exchangePartner}"]`)?.value;if(!offer)return;const [branch,id]=offer.split(':'),r=exchangeKnowledge(state,state.player,el.dataset.exchangePartner,branch,id,el.dataset.exchangeBranch,el.dataset.exchangeId);if(!r.ok)flash(r.reason);else render()});
  document.querySelectorAll('[data-invite-scholar]').forEach(el=>el.onclick=()=>{const [branch,id]=(el.parentElement.querySelector('[data-scholar-topic]')?.value||'').split(':'),r=inviteForeignScholars(state,state.player,el.dataset.inviteScholar,branch,id);if(!r.ok)flash(r.reason==='refused'?(lang==='zh'?'对方王廷拒绝派遣技术代表。':'The other court refused to send specialists.'):r.reason);else render()});
  document.querySelectorAll('[data-accept-scholar-host]').forEach(el=>el.onclick=()=>{const r=acceptScholarVisit(state,state.player,el.dataset.acceptScholarHost,el.dataset.scholarBranch,el.dataset.scholarId);if(!r.ok)flash(r.reason);else render()});
  document.querySelectorAll('[data-decline-scholar-host]').forEach(el=>el.onclick=()=>{declineScholarVisit(state,state.player,el.dataset.declineScholarHost,el.dataset.scholarBranch,el.dataset.scholarId);render()});
  document.querySelectorAll('[data-religion-policy]').forEach(el=>el.onclick=()=>{const r=setReligiousPolicy(state,state.player,el.dataset.religionPolicy);if(!r.ok)flash(r.reason);else render()});
  document.querySelector('#lang').onclick=()=>{lang=lang==='en'?'zh':'en';tryStore(localStorage,'spqr-lang',lang);render()};
  document.querySelector('#ending-load')?.addEventListener('click',()=>slot('load',document.querySelector('#ending-slot').value));
  document.querySelector('#ending-download')?.addEventListener('click',()=>downloadCampaign(state));
  document.querySelector('#ending-language')?.addEventListener('click',()=>document.querySelector('#lang').click());
  document.querySelector('#settlement-language')?.addEventListener('click',()=>document.querySelector('#lang').click());
  document.querySelector('#settlement-decline')?.addEventListener('click',()=>{respondCivilSettlement(state,false);render()});
  document.querySelector('#settlement-accept')?.addEventListener('click',()=>{const result=respondCivilSettlement(state,true);if(result.ok)syncFinalizedProfile();render()});
  document.querySelector('#victory-language')?.addEventListener('click',()=>document.querySelector('#lang').click());
  document.querySelector('#open-atlas').onclick=()=>{try{stageHandoff(sessionStorage,state,'atlas');stop();location.assign('./map-lab/')}catch{flash(lang==='zh'?'无法切换：浏览器未能暂存战役，请检查存储设置。':'Could not transfer the campaign. Check browser storage settings.')}};
  document.querySelector('#new').onclick=()=>{stop();setupOpen=true;render()};
  const choice=document.querySelector('#faction-choice');if(choice)choice.onchange=e=>{chosenFaction=e.target.value;document.querySelector('#setup-faction-note').textContent=['caesar','senate'].includes(chosenFaction)?t('warText'):(lang==='zh'?'独立势力以自由模式开始；罗马内战仍由电脑继续演算。目前没有专属胜利条件。':'Independent commands begin in free play while the Roman civil war continues under AI control. A dedicated victory condition is not yet available.')};
  const closeSetup=document.querySelector('#close-setup');if(closeSetup)closeSetup.onclick=()=>{setupOpen=false;render()};
  document.querySelectorAll('.setup-saves [data-slot]').forEach(el=>el.onclick=()=>{setupOpen=false;slot(el.dataset.slot);render()});
  const exportFile=document.querySelector('#export-file');if(exportFile)exportFile.onclick=()=>downloadCampaign(state);const importFile=document.querySelector('#import-file');if(importFile)importFile.onclick=()=>document.querySelector('#import-input').click();const importInput=document.querySelector('#import-input');if(importInput)importInput.onchange=async e=>{const file=e.target.files?.[0];if(!file)return;try{if(file.size>5_000_000)throw Error('size');setupOpen=false;offerMigration(importCampaign(await file.text()))}catch{flash(lang==='zh'?'存档文件无法读取。':'Could not import this save file.')}};
  const start=document.querySelector('#start-campaign');if(start)start.onclick=()=>{state=newGrandGame(chosenFaction);state.legacyScoutNote=loadProfile().purchases.includes('advisor-note');selectedRegion=state.regions.find(r=>r.owner===state.player).id;selectedArmy=state.armies.find(a=>a.owner===state.player)?.id||null;ordering=false;tab='map';panelOpen=false;setupOpen=false;view=null;render()};
  document.querySelector('#save').onclick=()=>slot('save');document.querySelector('#load').onclick=()=>slot('load');
  document.querySelector('#play').onclick=()=>setPlaying(!playing);
  document.querySelector('#end-campaign').onclick=()=>finalizeCampaign('retired');
  document.querySelector('#victory-continue')?.addEventListener('click',()=>{state.victoryAcknowledged=true;render()});
  document.querySelector('#victory-end')?.addEventListener('click',()=>finalizeCampaign('victory'));
  document.querySelector('#victory-chronicle')?.addEventListener('click',()=>{state.victoryAcknowledged=true;tab='chronicle';panelOpen=true;render()});
  document.querySelector('#step').onclick=advanceMonth;
  document.querySelector('#speed').onclick=()=>{speed=speed===1?2:speed===2?4:1;if(playing)setPlaying(true);else render()};
  document.querySelectorAll('[data-tab]').forEach(el=>el.onclick=()=>{tab=el.dataset.tab;panelOpen=true;render()});
  const chooseRegion=id=>{if(ordering&&selectedArmy){requestMarch(id);return}selectedRegion=id;tab='map';panelOpen=true;render()};
  document.querySelectorAll('[data-map-group]').forEach(el=>el.onclick=e=>{const svg=document.querySelector('#map-svg'),point=svg.createSVGPoint();point.x=e.clientX;point.y=e.clientY;const p=point.matrixTransform(svg.getScreenCTM().inverse());let ids=el.dataset.mapGroup.split(',');if(ordering&&selectedArmy){const a=army(state,selectedArmy),links=adjacent(a.region,state).map(x=>x.to),valid=ids.filter(id=>links.includes(id));if(valid.length)ids=valid}const id=ids.sort((x,y)=>{const a=mapPoint(x),b=mapPoint(y);return Math.hypot(p.x-a[0],p.y-a[1])-Math.hypot(p.x-b[0],p.y-b[1])})[0];chooseRegion(id)});
  document.querySelectorAll('.evidence-command').forEach(el=>el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();el.click()}});
  document.querySelectorAll('.grand-place[data-map-group]').forEach(el=>el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();const box=el.getBoundingClientRect();el.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:box.left+box.width/2,clientY:box.top+box.height/2}))}});
  const regionChoice=document.querySelector('#region-choice');if(regionChoice)regionChoice.onchange=e=>{if(ordering&&selectedArmy)requestMarch(e.target.value);else focusRegion(e.target.value)};
  const marchDestination=document.querySelector('#march-destination');if(marchDestination)marchDestination.onchange=e=>{if(e.target.value)chooseRegion(e.target.value)};
  document.querySelectorAll('[data-army]').forEach(el=>el.onclick=e=>{e.stopPropagation();const reportedRegion=el.dataset.region;if(ordering&&selectedArmy){requestMarch(reportedRegion);return}selectedArmy=el.dataset.army;selectedRegion=reportedRegion;tab='map';panelOpen=true;ordering=false;render()});
  document.querySelectorAll('[data-select-army]').forEach(el=>el.onclick=()=>{selectedArmy=el.dataset.selectArmy;selectedRegion=army(state,selectedArmy).region;tab='map';render()});
  document.querySelectorAll('[data-tax]').forEach(el=>el.onclick=()=>{setTax(state,state.player,el.dataset.tax);render()});
  bindEmergencyRelease(document,state,lang,render);
  document.querySelector('#sell-reserve-grain')?.addEventListener('click',()=>{if(sellReserveGrain(state))render()});document.querySelector('#civic-relief')?.addEventListener('click',()=>{if(fundCivicRelief(state).ok)render()});
  document.querySelector('#emergency-provisions')?.addEventListener('click',()=>{const result=collectEmergencyProvisions(state,state.player);if(result.ok)render();else flash(lang==='zh'?'当前无法征集地方储粮。':'Emergency provisions are unavailable.')});
  document.querySelector('#war-contribution')?.addEventListener('click',()=>{const result=collectWarContributions(state,state.player);if(result.ok)render();else flash(lang==='zh'?'当前无法筹集战时款项。':'War contributions are unavailable.')});
  document.querySelector('#seize-aerarium')?.addEventListener('click',()=>{const result=seizeAerarium(state,state.player);if(result.ok)render();else flash(lang==='zh'?'当前无法动用罗马公共金库。':'Rome’s public reserve is unavailable.')});
  document.querySelector('[data-mediate-court]')?.addEventListener('click',()=>{const result=mediateCourtDispute(state,state.player);if(result.ok)render();else flash(lang==='zh'?'目前无法召集宫廷调解。':'Court mediation is unavailable.')});
  document.querySelectorAll('[data-dip]').forEach(el=>el.onclick=()=>{if(!diplomacy(state,state.player,el.dataset.dip,el.dataset.act))flash(t('rejected'));else render()});
  const rec=document.querySelector('#recruit');if(rec)rec.onclick=()=>{if(!recruit(state,selectedRegion))flash(t('recruitFail'));else render()};
  document.querySelector('#train-army')?.addEventListener('click',()=>{const out=trainArmy(state,selectedArmy);if(out.ok)render();else flash(lang==='zh'?'训练不可用，请检查国库、粮食与军队状态。':'Training unavailable; check treasury, food and army status.')});
  document.querySelector('#release-levies')?.addEventListener('click',()=>{const quote=levyReleaseQuote(state,selectedArmy);if(!quote.ok||!confirm(levyPreview(state,selectedArmy,quote,lang==='zh')))return;const out=releaseLevies(state,selectedArmy);if(out.ok)render();else flash(lang==='zh'?'当前无法退役士兵。':'Levies cannot be released now.')});
  const order=document.querySelector('#order');if(order)order.onclick=()=>{ordering=!ordering;if(ordering)panelOpen=false;render()};
  const hold=document.querySelector('#hold-position');if(hold)hold.onclick=()=>{holdPosition(state,selectedArmy);render()};const coordinate=document.querySelector('#coordinate-attack');if(coordinate)coordinate.onclick=()=>{const unit=army(state,selectedArmy);unit.coordinated=!unit.coordinated;render()};const retreat=document.querySelector('#retreat-army');if(retreat)retreat.onclick=()=>{const to=document.querySelector('#retreat-destination').value;if(strategicRetreat(state,selectedArmy,to).ok)render();else flash(lang==='zh'?'无安全撤退路线。':'No safe retreat route.')};
  const cancelMarch=document.querySelector('#cancel-march');if(cancelMarch)cancelMarch.onclick=()=>{ordering=false;panelOpen=true;render()};
  document.querySelector('#close-panel').onclick=()=>{panelOpen=false;render()};
  const militaryMap=document.querySelector('#military-map');
  if(militaryMap)militaryMap.onclick=()=>{mapMode='military';render()};
  document.querySelector('#political').onclick=()=>{mapMode='political';render()};document.querySelector('#terrain-map').onclick=()=>{mapMode='terrain';render()};
  const zoom=factor=>{const compact=window.innerWidth<=800,maxWidth=compact?Math.max(view[2],initialView(selectedRegion,state.grandMap)[2]):mapSpan(),scale=factor<1?Math.max(factor,(compact?120:300)/view[2],162.5/view[3]):Math.min(factor,maxWidth/view[2],mapHeight()/view[3]),w=view[2]*scale,h=view[3]*scale;view=[Math.max(0,Math.min(mapSpan()-w,view[0]+(view[2]-w)/2)),Math.max(0,Math.min(mapHeight()-h,view[1]+(view[3]-h)/2)),w,h];render()};
  document.querySelector('#zoom-in').onclick=()=>zoom(.8);document.querySelector('#zoom-out').onclick=()=>zoom(1.25);
  document.querySelector('#map-east')?.addEventListener('click',()=>{const destination=Math.max(0,Math.min(GRAND_MAP_WIDTH-view[2],mapPoint('t120')[0]+50-view[2]/2));view=[view[0]>(GRAND_MAP_WIDTH-view[2])/2?0:destination,view[1],view[2],view[3]];render()});
  const svg=document.querySelector('#map-svg');if(state.grandMap){avoidGrandPlaceObstructions(svg);avoidGrandLabelCollisions(svg)}svg.onwheel=e=>{e.preventDefault();zoom(e.deltaY<0?.8:1.25)};
  let drag=null;svg.onpointerdown=e=>{if(e.target.closest('[data-map-group],[data-army]'))return;drag={x:e.clientX,y:e.clientY,v:[...view],moved:false};svg.setPointerCapture(e.pointerId)};svg.onpointermove=e=>{if(!drag)return;drag.moved ||= Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>3;const box=svg.getBoundingClientRect();view[0]=Math.max(0,Math.min(mapSpan()-view[2],drag.v[0]-(e.clientX-drag.x)*view[2]/box.width));view[1]=Math.max(0,Math.min(mapHeight()-view[3],drag.v[1]-(e.clientY-drag.y)*view[3]/box.height));svg.setAttribute('viewBox',view.join(' '))};svg.onpointerup=svg.onpointercancel=()=>{const moved=drag?.moved;drag=null;if(moved)render()};
}
render();
let mapResizeTimer;
window.addEventListener('resize',()=>{
 if(entryOpen)return;
 clearTimeout(mapResizeTimer);
 mapResizeTimer=setTimeout(()=>{
  const box=document.querySelector('.map-wrap')?.getBoundingClientRect();
  if(!box?.width||!box.height)return;
  const aspect=box.width/box.height,minWidth=window.innerWidth<=800?120:300;
  let height=Math.max(view[3],162.5,minWidth/aspect);
  height=Math.min(height,mapHeight(),mapSpan()/aspect);
  const width=height*aspect;
  const cx=view[0]+view[2]/2,cy=view[1]+view[3]/2;
  view=[Math.max(0,Math.min(mapSpan()-width,cx-width/2)),Math.max(0,Math.min(mapHeight()-height,cy-height/2)),width,height];
  render();
 },100);
});
window.addEventListener('pagehide',()=>{if(!entryOpen)writeCurrentCampaign(localStorage,state)});
