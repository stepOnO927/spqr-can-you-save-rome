import {contextById} from './context-areas.js';
import {referenceLabel,referenceNote,appendChoices} from './eastern-atlas.js';
import {mountFront} from './front-ui.js';
import {roman,mountCouncil,history as fieldHistory,epitaph,risk} from './mandates.js';
import {reportedArmies} from './character-system.js?v=world-main-merge-1';
import {join as joinLiving,principal,eligible as livingCampaign} from './living.js';
import {startClock} from './campaign-clock.js';
import {mountClock,clockBadge} from './campaign-race-ui.js';
let chosenClock='open';
import {titles as pathTitles,openPaths,atlasLayer,modes as pathModes} from './paths-ui.js';
import {mountLiving} from './living-ui.js';
import {join} from './living.js';
import {mountEstates} from './estates-ui.js';
import {recentSetback,convention as romanAssembly} from './front.js';
import {hanCamera,hanSeat} from './han-front.js';
import {titleScreen,mountCourts,serviceRecord,honours} from './forum.js?v=dusk2';
import {fieldControls,organize,battleReview,lastBattleButton} from './field-ui.js';
import {setLegendMode} from './legend.js?v=world-main-merge-1';
import './version-ui.js';
import {uiIcon,statIcon,hasUiIcon} from './ui-icons.js?v=world-main-merge-1';
import {playEntrances} from './ui-motion.js?v=world-main-merge-1';
import {analytics} from './analytics.js';
import {signatureChoice} from './agreement-endorsement-ui.js';
import {sendAgreementProposal,answerAgreementProposal} from './agreement-negotiations.js?v=world-main-merge-1';
import {SUBJECT_TYPES,requestSubjectAid} from './suzerainty.js?v=world-main-merge-1';
import {localStore as localStorage,sessionStore as sessionStorage} from './safe-storage.js';
import {startupDiagnostics} from './inspector-diagnostics.js';
import {campaignYear,campaignDate} from './campaign-date.js?v=world-main-merge-1';
import {stageHandoff,receiveHandoff} from './view-handoff.js?v=world-main-merge-1';
import {knownTreatyDocuments,knownAgreement} from './treaty-observation.js?v=treaty-observation-1';
import {visibleLogText,visibleArmyForPlayer} from './visibility.js?v=world-main-merge-1';
import {identity,factionMark as renderFactionMark} from './identity.js?v=world-main-merge-1';
import {reportedControl,reportedFortification} from './control-intelligence.js?v=world-main-merge-1';
import {CHARACTER_CATALOG,snapshotFictionalCatalog,restoreFictionalCatalog} from './characters.js?v=world-main-merge-1';
import {prepareRomanSave} from './roman-save-load.js';
import {REGIONS,ROUTES,FACTIONS,SOURCES} from './data.js?v=world-main-merge-1';
import {forecastEconomy,projectTaxPath,newGame,upgradeSave,tick,pressSiege,supportsCourtInquiry,readFormation,previewMarch,moveArmy,recruit,recruitEquipmentStock,setTax,diplomacy,sendInquiry, inquiryCost, answerPeaceOffer,answerRestitution,answerOfficialInquiry,answerStrategicOffer,answerBorderIncident,replyToLetter,region,army,adjacent,isWar,isAllied,relation,PLAYABLE,estimatedStrength,administrationQuote,startAdministration} from './engine.js?v=world-main-merge-1';
import {rationPanel,bindRations} from './field-rations-ui.js';
import {COMMODITIES} from './market-goods.js?v=world-main-merge-1';
import {startVillageProject} from './local-villages.js';
import {appointLocalAdministrator} from './office-system.js?v=world-main-merge-1';
import {receivedMail,unreadCount,markRead,archiveLetter,markAllRead} from './epistulae.js?v=world-main-merge-1';
import {mailboxHtml} from './mail-ui.js?v=world-main-merge-1';
import {setWartimePolicy} from './epistulae-personnel.js?v=world-main-merge-1';
import {decideDisputedHeir,personAge} from './dynasties.js?v=world-main-merge-1';
import {renderGenealogy,bindGenealogy} from './genealogy-ui.js?v=world-main-merge-1';
import {earnedPaths,canFinalizeCampaign,finalizeCampaign} from './legacy.js?v=world-main-merge-1';
import {marchReason} from './movement-help.js?v=world-main-merge-1';
import {syncChronicleDispatches} from './chronicle.js?v=world-main-merge-1';
import {renderChronicle} from './map-lab/chronicle-ui.js?v=world-main-merge-1';
import {formatChronicleEntry,chronicleDate} from './chronicle.js?v=world-main-merge-1';
import {recentPlayerTerritoryLosses} from './territory-alert.js?v=world-main-merge-1';
import {drawMap,romanProject,MAP_H,worldWidthFor,mapPoint} from './map.js?v=world-main-merge-1';
import {AGREEMENT_TYPES,neutralityBlocksWar,proposeAgreement,terminateAgreement} from './agreements.js?v=world-main-merge-1';
import {leaveCoalition,answerCoalitionDefenseCall} from './coalitions.js?v=world-main-merge-1';
import {renderAidRequest} from './strategic-aid-ui.js?v=world-main-merge-1';
import {renderPeaceProposal} from './peace-proposal-ui.js?v=world-main-merge-1';
import {renderRestitutionConference,restitutionCorrespondents} from './three-court-settlement-ui.js';
import {peaceTermsText,peaceTitleTermsText,peaceWarIsCurrent} from './peace-terms.js?v=world-main-merge-1';
import {sendCoalitionInvitation,answerCoalitionInvitation,canAddressCoalitionPartner,coalitionDispatchProblem} from './coalition-negotiations.js?v=world-main-merge-1';
import {commercialContact,proposeCommercialLeague,answerCommercialLeagueOffer,leaveCommercialLeague,setCommercialImportFocus,settleCommercialLeagueArrears} from './commercial-leagues.js?v=city-league-2';
import {eligibleCulturalTraditions,proposeCulturalLeague,answerCulturalLeagueOffer,leaveCulturalLeague,settleCulturalLeagueArrears} from './cultural-leagues.js';
import {proposeCulturalLeagueMotion,voteCulturalLeagueMotion,answerCulturalLeagueAdmission} from './cultural-league-politics.js';
import {culturalLeagueCouncilHtml} from './cultural-league-council-ui.js';
import {TRADITIONS} from './religious-demographics.js';
import {proposeCommercialLeagueMotion} from './commercial-league-politics.js?v=city-league-1';
import {commercialLeagueCouncilHtml} from './commercial-league-council-ui.js?v=world-main-merge-1';
import {answerCoalitionAdmission,eligibleCoalitionAdmissionTargets,sendCoalitionAdmission} from './coalition-admissions.js?v=world-main-merge-1';
import {proposeCoalitionMotion} from './coalition-motions.js?v=world-main-merge-1';
import {coalitionCouncilHtml} from './coalition-council-ui.js?v=world-main-merge-1';
import {sendCoalitionAidRequest} from './coalition-assistance.js?v=world-main-merge-1';
import {offerPoliticalContact} from './political-contacts.js?v=world-main-merge-1';
import {knownDiplomaticTargets} from './civil-war.js?v=world-main-merge-1';
import {reportedHealthSubjects,claimantRepresentatives,visiblePersonName,answerAgentRelease} from './character-system.js?v=world-main-merge-1';
import {religiousPolicy} from './religion.js?v=world-main-merge-1';
import {respondToMovement,reportedMovements,movementReportLeaderName,offerMovementSupport,recognizeMovement} from './movements.js?v=world-main-merge-1';
import {newScenario} from './scenarios.js?v=world-main-merge-1';
import {reportedDiplomacy} from './diplomatic-knowledge.js?v=world-main-merge-1';
import {renderChessboard} from './chessboard-ui.js?v=world-main-merge-1';
import {configureStartingDifficulty} from './difficulty.js?v=world-main-merge-1';
import {generatedLocalPolities} from './local-generation.js?v=world-main-merge-1';
import {answerLocalRefusal,LOCAL_ENTITY_TEMPLATES} from './local-polities.js';
import {playableLocalCities,startLocalCampaign,localCampaignCity,localRecruit,localTradeOffer} from './local-campaign.js?v=world-main-merge-1';
import {localCouncilHtml,bindLocalCouncil} from './local-campaign-ui.js?v=world-main-merge-1';
import {validPlayableCampaign} from './local-campaign-save.js?v=world-main-merge-1';
import {financeDecision,commanderDecision,AMBITIONS} from './history-wheels.js?v=world-main-merge-1';
import {featherAdvice} from './feather.js?v=world-main-merge-1';
import {createInventionUI} from './map-lab/invention-ui.js?v=world-main-merge-1';
import {IDEAS,startResearch,equipIdea} from './inventions.js?v=world-main-merge-1';
import {attachHanWorld,hanWorld,sendEmbassyToSeres,buyEasternImport} from './han/world.js?v=world-main-merge-1';
import {eastPanel,eastLayerFor,EAST_MAX_LON} from './han/east-ui.js?v=world-main-merge-2';
import {IMPERIUM_TABS,IMPERIUM_LABELS,focusPanel,focusScreen,designerScreen,plannerPanel,planOverlay,bindImperium,openFocusProject} from './imperium-ui.js?v=world-main-merge-1';
import {initializeExperience,recordExperience,refreshExperience} from './experience.js?v=first-play-polish-4';
import {renderExperienceUi,closeExperience} from './experience-ui.js?v=first-play-polish-5';

const ui={
  en:{subtitle:'A republic at war with itself',campaign:'49 BCE · Caesar’s Civil War',historical:'Historical campaign',schematic:'Schematic operational map · theaters and routes are gameplay abstractions',new:'New campaign',save:'Save',load:'Load',pause:'Pause',play:'Play',speed:'Speed',month:'MONTH',treasury:'TREASURY',food:'FOOD',manpower:'MANPOWER',stability:'STABILITY',legitimacy:'LEGITIMACY',strength:'FIELD STRENGTH',map:'Campaign',military:'Military',government:'Government',chronicle:'Chronicle',sources:'Sources',select:'Select a theater or army',selected:'SELECTED THEATER',owner:'Command',terrain:'Terrain',city:'Principal city',supply:'Supply limit',loyalty:'Local loyalty',fort:'Fortification',recruit:'Raise legion · 24¤ / 3,000 men / 6 grain',recruitFail:'Insufficient resources or this theater is not yours.',army:'SELECTED ARMY',men:'Soldiers',morale:'Morale',commander:'Commander',order:'Order march',cancel:'Cancel order',target:'Select an adjacent theater on the map.',invalid:'No legal march route. War is required to enter another command’s theater.',marching:'Marching',siege:'Besieging',available:'Ready',armies:'Field armies',tax:'Tax policy',low:'Low',normal:'Normal',high:'High',taxText:'Higher taxes raise revenue but erode local loyalty. Low taxes recover loyalty.',revolt:'Rebellion',revoltText:'A disloyal, undefended theater can secede when stability is low. The rebels gain land and an army.',war:'Civil war',warText:'Caesar and Pompey command opposing Roman factions. Their colors show military control during the conflict, not separate sovereign states.',log:'Campaign dispatches',sourceNote:'Historical framework: Caesar crossed the Rubicon in January 49 BCE. Theater ownership, troop totals, income, travel times, and battle ratings are simplified gameplay estimates. The coast is hand-drawn and schematic; it does not encode ancient administrative borders.',instructions:'Choose an army, select Order march, then click a connected theater. Advance time to resolve travel and combat.',savePrompt:'Choose save slot 1–3',saved:'Campaign saved in slot',loaded:'Campaign loaded from slot',empty:'That slot is empty.',victory:'Opposing Roman command defeated · the campaign continues',noArmy:'No field army selected',atWar:'At war',neutral:'Independent',terrainNames:{plain:'Plain',hills:'Hills',forest:'Forest',urban:'Urban',desert:'Desert'},sourceTitle:'Research and accuracy notes',open:'Open source ↗',legend:'CAMPAIGN CONTROL',sea:'Sea crossing · 8¤',land:'Land route',clear:'Clear selection'},
  zh:{subtitle:'一个与自身交战的共和国',campaign:'公元前49年 · 凯撒内战',historical:'历史战役',schematic:'示意性作战地图 · 战区与路线为游戏抽象',new:'新战役',save:'保存',load:'读取',pause:'暂停',play:'开始',speed:'速度',month:'月份',treasury:'国库',food:'粮食',manpower:'兵源',stability:'稳定度',legitimacy:'合法性',strength:'野战兵力',map:'战役地图',military:'军事',government:'政府',chronicle:'战报',sources:'史料',select:'选择战区或军队',selected:'所选战区',owner:'指挥方',terrain:'地形',city:'主要城市',supply:'补给上限',loyalty:'地方忠诚度',fort:'防御工事',recruit:'征召军团 · 24¤ / 3,000人 / 6粮',recruitFail:'资源不足，或此战区不属于你。',army:'所选军队',men:'士兵',morale:'士气',commander:'指挥官',order:'下达行军令',cancel:'取消命令',target:'点击地图上相邻的战区。',invalid:'无合法行军路线。进入敌方战区需要处于战争状态。',marching:'行军中',siege:'围攻中',available:'待命',armies:'野战军队',tax:'税收政策',low:'低',normal:'标准',high:'高',taxText:'高税率增加收入，却会损害地方忠诚度；低税率可恢复忠诚度。',revolt:'叛乱',revoltText:'稳定度低时，缺乏驻军且忠诚度过低的战区可能独立。叛军将获得土地和军队。',war:'内战',warText:'凯撒与庞培分别指挥罗马敌对派系。颜色表示内战期间的军事控制，而不是两个主权国家。',log:'战役记录',sourceNote:'史实框架：凯撒于公元前49年1月越过卢比孔河。战区控制、兵力、收入、行军时间和战斗数值均为简化的游戏估计。海岸线为手绘示意，并非古代行政边界。',instructions:'选择军队，点击“下达行军令”，再点击相连战区。推进时间即可结算行军与战斗。',savePrompt:'选择存档栏位 1–3',saved:'战役已保存至栏位',loaded:'已从栏位读取战役',empty:'该栏位为空。',victory:'敌对罗马指挥方瓦解 · 战役仍可继续',noArmy:'尚未选择野战军',atWar:'交战中',neutral:'独立',terrainNames:{plain:'平原',hills:'丘陵',forest:'森林',urban:'城市',desert:'沙漠'},sourceTitle:'研究与准确性说明',open:'打开史料 ↗',legend:'战役控制',sea:'海上航线 · 8¤',land:'陆上路线',clear:'清除选择'}
};
Object.assign(ui.en,{diplomacy:'Diplomacy',declare:'Declare war · −5 legitimacy',peace:'Offer peace · retain control',diplomacyText:'Egypt is an independent kingdom. War permits movement into its territory; peace ends active hostilities and cancels hostile marches and sieges.'});
Object.assign(ui.zh,{diplomacy:'外交',declare:'宣战 · 合法性 −5',peace:'议和 · 保持现有控制',diplomacyText:'埃及是独立王国。战争允许军队进入其领土；议和结束敌对行动，并取消敌方行军和围攻。'});
Object.assign(ui.en,{neighbors:'Neighboring kingdoms',improve:'Improve relations · 10¤',ally:'Form alliance · relations ≥ 30',breakAlliance:'Break alliance · −20 credibility',allied:'Allied',relations:'Relations',diplomacyText:'Allies join wars you declare. Peace preserves current control. Relations and alliances are a simplified game model.'});
Object.assign(ui.zh,{neighbors:'周边王国',improve:'改善关系 · 10¤',ally:'结盟 · 关系至少 30',breakAlliance:'解除同盟 · 信誉 −20',allied:'同盟',relations:'关系',diplomacyText:'盟友加入你宣告的战争。议和保留当前控制。关系与同盟是简化的游戏模型。'});
Object.assign(ui.en,{chooseFaction:'Play as',rejected:'The proposal was declined or the conditions are not met.',diplomacyText:'Known opening factions remain listed even if reports are outdated; presence here does not establish current territorial control. Allies join wars when possible. A stronger opponent may refuse peace; a separate peace preserves current control.'});
Object.assign(ui.zh,{chooseFaction:'选择国家',rejected:'提议被拒绝或条件不足。',diplomacyText:'名单保留开局已知势力，即使报告过时也不会自动消失；列在这里不代表其目前仍控制土地。盟友会在条件允许时参战；较强的对手可能拒绝议和，单独议和保留现有控制。'});
ui.en.legacy='Legacy of Rome';ui.zh.legacy='罗马遗产';
ui.en.chessboard='Chessboard';ui.zh.chessboard='棋盘';
Object.assign(ui.en,IMPERIUM_LABELS.en);Object.assign(ui.zh,IMPERIUM_LABELS.zh);
ui.en.recruit='Raise forces · 24¤ / 3,000 men / 6 grain';ui.zh.recruit='征召军队 · 24¤ / 3,000人 / 6粮';
ui.en.revoltText='Sustained grievances can build political movements. Negotiation and reform can settle disputes; severe unresolved crises may turn into armed revolt.';ui.zh.revoltText='持续的不满可能形成政治运动。谈判与改革可以化解争议；严重且未解决的危机可能演变为武装起义。';
Object.assign(ui.en,{political:'Political',terrainMap:'Terrain',close:'Close',startCampaign:'Begin campaign',setup:'Campaign menu',menu:'Menu',mapNote:'Natural Earth geography · operational areas are approximations',oldFaction:'This save controls a non-Roman faction.'});
Object.assign(ui.zh,{political:'政治',terrainMap:'地形',close:'关闭',startCampaign:'开始战役',setup:'战役菜单',menu:'菜单',mapNote:'Natural Earth 地理数据 · 作战区界线为近似',oldFaction:'此存档控制的是非罗马势力。'});
ui.en.sourceNote='Polity shapes: Seshat Cliopatria v0.2.1, CC BY 4.0, for 49 BCE. Roman regional outlines: Ancient World Mapping Center, c. 60 BCE, ODbL 1.0, intersected with Cliopatria. Dates and ancient boundaries are uncertain. Several playable theaters share one historical polygon; stripes show mixed control rather than an invented boundary. Coast and rivers: Natural Earth, public domain.';ui.zh.sourceNote='政体范围：Seshat Cliopatria v0.2.1（CC BY 4.0），取覆盖公元前49年的数据。罗马区域轮廓：古代世界地图中心约前60年数据（ODbL 1.0），与 Cliopatria 范围相交。古代边界和日期存在不确定性；多个游戏战区共用一个史料多边形时，条纹表示混合控制，并不代表内部边界。海岸和河流来自公共领域 Natural Earth。';
ui.en.mapNote='Cliopatria 49 BCE · AWMC c. 60 BCE · stripes: mixed control';ui.zh.mapNote='Cliopatria 前49年 · AWMC 约前60年 · 条纹：混合控制';
Object.assign(ui.en,{selectTheater:'Choose theater',chooseDestination:'Destination',groupNote:'Several theaters share historical outlines; stripes indicate mixed control. The dotted Salona marker selects Illyricum: its historical command had no securely defined boundary. Diamonds mark approximate Rubicon and Castulo areas, not border lines.'});
Object.assign(ui.zh,{selectTheater:'选择战区',chooseDestination:'目的地',groupNote:'部分战区共用历史轮廓；条纹表示混合控制。伊利里库姆的萨洛纳虚线标记可点击选择；其历史管辖边界无法确定。菱形标示卢比孔河和卡斯图洛附近的参考地点，并非边界线。'});

ui.en.east='The East';ui.zh.east='东方';
const campaignParams=new URLSearchParams(location.search);
const embeddedCampaign=campaignParams.get('embedded')==='1'&&window.parent!==window;
const inheritedLanguage=embeddedCampaign?campaignParams.get('lang'):null;
let lang=inheritedLanguage==='en'||inheritedLanguage==='zh'?inheritedLanguage:localStorage.getItem('spqr-lang')==='zh'?'zh':'en';
const initialView=()=>state.player==='han'?hanCamera(window.innerWidth):window.innerWidth<=800?[310,0,580,650]:[0,0,1200,650];
let state=newGame(),selectedRegion='cisalpine',selectedArmy='xiii',tab='map',ordering=false,speed=1,playing=false,timer=null,toast='',chosenFaction='caesar',chosenScenario='historical',chosenDifficulty='standard',chosenHandicap=false,chosenGuide=true,chosenSlot='1',setupOpen=false,setupRequired=false,setupAdvancedOpen=false,panelOpen=false,mapMode='political',view=initialView(),boardSelected=null,boardView='all',chosenMandate=true,eastSelected=null,eastCamera='all',eastMode='political';
const factionMark=(id,variant='insignia')=>renderFactionMark(id,variant,state);
let chosenLocalSeed=globalThis.crypto?.getRandomValues?.(new Uint32Array(1))?.[0]??Math.floor(Math.random()*0x100000000);
let chosenLegendMode='historical';
const legendSetup=()=>`<fieldset class="civ-expansions" style="margin:12px 0;padding:8px 10px;border:1px solid currentColor"><legend class="eyebrow">${lang==='zh'?'传奇之名':'NAMES OF LEGEND'}</legend><label><input type="checkbox" id="campaign-legend-homage" ${chosenLegendMode==='homage'?'checked':''}> ${lang==='zh'?'虚构致敬模式（极少出现跨时代姓名彩蛋）':'Fictional homage mode (rare cross-era name references)'}</label><small style="display:block">${lang==='zh'?'默认历史模式。致敬角色仍是本局虚构人物。':'Historical mode is the default. Homage characters remain fictional people of this campaign.'}</small></fieldset>`;
const localChoices=()=>[LOCAL_ENTITY_TEMPLATES.find(entity=>entity.id==='massilia'),...generatedLocalPolities(chosenLocalSeed,chosenDifficulty,new Set(REGIONS.filter(r=>chosenScenario==='eurasia'||(!r.eurasia&&!['han','shanshan'].includes(r.owner))).map(r=>r.id))).filter(entity=>entity.type==='city_state')];
const validCampaignPlayer=validPlayableCampaign;
let mailOpen=false,mailFilter='inbox',mailQuery='',mailSort='newest',mailSender='',selectedMail=null,focusedMailEvent=null,focusedMailLocation=null;
const received=receiveHandoff(sessionStorage,'campaign',candidate=>prepareRomanSave(candidate,upgradeSave));
setupRequired=!received;setupOpen=setupRequired;
if(received){state=received;view=initialView();selectedRegion=localCampaignCity(state)?.theater||state.regions.find(r=>r.owner===state.player)?.id||state.regions[0]?.id;selectedArmy=state.armies.find(a=>a.owner===state.player)?.id||null;chosenFaction=state.player;chosenDifficulty=state.difficulty||'standard';chosenHandicap=!!state.economicHandicap;panelOpen=!!localCampaignCity(state)}
initializeExperience(state,{guided:!!state.tutorial?.running,presentation:state.tutorial?.running?'beginner':'veteran'});
if(received&&state.experience?.guide?.running&&innerWidth>1100)panelOpen=true;
let lastTutorialState=state.experience?.guide?.running?'running':state.experience?.guide?.skipped?'skipped':'completed';
if(received&&['#government','#focus','#legions','#plans'].includes(location.hash)){tab=location.hash.slice(1);panelOpen=true;history.replaceState(null,'',location.pathname+location.search)}
if(received&&location.hash==='#mail'){mailOpen=true;selectedMail=receivedMail(state).find(m=>!m.archived)?.id||null;if(selectedMail)markRead(state,selectedMail);history.replaceState(null,'',location.pathname+location.search)}
const t=k=>ui[lang][k]; const n=a=>a?.[lang==='zh'?1:0]||'';
const labelFaction=id=>n(FACTIONS[id]?.short)||id;
const fmt=x=>Math.round(x).toLocaleString(lang==='zh'?'zh-CN':'en-US');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const archives=()=>{try{const entries=JSON.parse(localStorage.getItem('spqr-legacy-archive')||'[]');return Array.isArray(entries)?entries:[]}catch{return []}};

let toastTimer;
function flash(message,sticky=false){clearTimeout(toastTimer);toast=message;render();if(!sticky)toastTimer=setTimeout(()=>{toast='';document.querySelector('.toast')?.remove()},3200)}
function date(){const era=state.year<0?(lang==='zh'?`${campaignYear(state.year,'zh')}`:`${campaignYear(state.year)}`):(lang==='zh'?`公元${state.year+1}年`:`${state.year+1} CE`);return lang==='zh'?`${era} ${state.month}月`:`${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][state.month-1]} ${era}`}
function recordDate(e){return lang==='zh'?`${e.year<0?'公元前'+Math.abs(e.year):'公元'+(e.year+1)}年${e.month}月`:`${e.month}/${e.year<0?campaignYear(e.year):(e.year+1)+' CE'}`}
function recruitProblem(r){if(!r||r.owner!==state.player)return lang==='zh'?'无法征召：该战区不属于你。':'Cannot recruit: this theater is not yours.';const f=state.factions[state.player],equipment=recruitEquipmentStock(state,r.id,state.player),missing=[];if(f.treasury<24)missing.push(lang==='zh'?'国库至少需要24':'24 treasury required');if(f.manpower<3000)missing.push(lang==='zh'?'人力至少需要3,000':'3,000 manpower required');if(f.food<6)missing.push(lang==='zh'?'粮食至少需要6':'6 food required');if(equipment!==null&&equipment<1)missing.push(lang==='zh'?'本地至少需要1批兵器':'1 local weapons batch required');return missing.length?(lang==='zh'?'无法征召：':'Cannot recruit: ')+missing.join(lang==='zh'?'；':'; '):''}
function recruitLabel(r){const equipment=recruitEquipmentStock(state,r.id,state.player);return t('recruit')+(equipment===null?'':lang==='zh'?` · 本地兵器1批（库存${equipment}）`:` · 1 local weapons batch (${equipment} stocked)`)}
function ownArmies(){return state.armies.filter(a=>a.owner===state.player)}
function status(a){return a.move?`${t('marching')} → ${n(region(state,a.move.to).name)} (${a.move.remaining})`:a.siege?`${t('siege')} (${a.siege.remaining})`:a.reorg?(lang==='zh'?'整编中':'Reorganizing'):t('available')}

let pathLayer=null;
function pathsDialog(other,win){
 pauseForDialog();
 openPaths(state,lang==='zh',{region:selectedRegion,esc,done:(action,key)=>{
  if(action==='archive'){endDraft();tab='legacy';panelOpen=true;render();return}
  if(action==='new'){render();document.querySelector('#new')?.click();return}
  if(action==='tree'){
   render();
   discoveryUI??=createInventionUI({getState:()=>state,getLanguage:()=>lang,onChange:()=>render()});
   discoveryUI.open('material');return;
  }
  if(action==='locate'||action==='map'){
   tab='map';panelOpen=false;endDraft();
   if(action==='locate'){pathLayer=2;selectedRegion=key;const [px,py]=mapPoint(key);view=[Math.max(0,Math.min(mapWorldW()-640,px-320)),Math.max(0,Math.min(230,py-210)),640,420]}
   else pathLayer=key==='off'?null:Number(key);
  }
  render();
 }},other,win);
}
function mapSvg(){
 const a=army(state,selectedArmy),east=state.player!=='han'&&hanWorld(state)?eastLayerFor(state,{project:romanProject,W:mapWorldW(),H:MAP_H,lang:lang==='zh'?1:0,mode:mapMode,selected:eastSelected}):'';
 const base= drawMap(state,{selectedRegion,selectedArmy,mode:mapMode,lang,view,reachable:ordering&&a?routesFor(a):[],eastLayer:east,worldW:mapWorldW(),ordering});const events=(state.mail?.events||[]).filter(e=>e.id?.startsWith('invitation:')&&state.mail.messages.some(m=>m.id===e.letterId&&m.recipient===state.player&&m.delivery==='received')&&(['invited','scheduled','awaiting_choice'].includes(e.status)||e.id===focusedMailEvent)&&(e.status!=='invited'||state.mail.messages.find(m=>m.id===e.letterId)?.delivery==='received')&&state.regions.some(r=>r.id===e.venue));const markers=events.map(e=>{const [x,y]=mapPoint(e.venue),offset=events.filter(v=>v.venue===e.venue).findIndex(v=>v.id===e.id),venue=state.mail.venues?.[e.venueId],name=venue?.name?.[lang==='zh'?1:0]||state.regions.find(r=>r.id===e.venue)?.name?.[lang==='zh'?1:0]||e.venue;return `<g data-event-marker="${esc(e.id)}" transform="translate(${x+offset*17} ${y-30})" role="button" tabindex="0" aria-label="${esc(name)}"><path d="M0 -14L9 -4L0 9L-9 -4Z" fill="#e8b866" stroke="#402d21" stroke-width="2"/><circle cy="-4" r="3" fill="#402d21"/><title>${esc(name)} · ${esc(e.id)}</title></g>`}).join('');const reportMarker=focusedMailLocation&&!focusedMailEvent?(()=>{const [x,y]=mapPoint(focusedMailLocation);return `<g data-letter-location-marker transform="translate(${x} ${y-30})" aria-label="${esc(n(state.regions.find(r=>r.id===focusedMailLocation)?.name))}"><path d="M0 -13L10 0L0 13L-10 0Z" fill="#e8b866" stroke="#402d21" stroke-width="2"/></g>`})():'';return atlasLayer(state,pathLayer,lang==='zh',base).replace(/<\/svg>\s*$/,()=>markers+reportMarker+'</svg>')
}
function mapWorldW(){return state.player==='han'||state.eurasia?worldWidthFor(128):hanWorld(state)?worldWidthFor(EAST_MAX_LON):worldWidthFor(67)}

function stat(k,value){return `<div class="stat" data-stat="${k}">${statIcon(k)}<small>${t(k)}</small><strong>${value}</strong></div>`}
function incomingPeacePanel(){
 const incoming=(state.inquiries||[]).filter(x=>x.target===state.player&&x.subject==='peace'&&(x.status==='awaiting_decision'||x.phase==='return')&&peaceWarIsCurrent(state,x));
 if(!incoming.length)return '';
 return `<div class="rule-block"><h3>${lang==='zh'?'收到的议和书信':'Incoming peace offers'}</h3><p>${lang==='zh'?'回信需要时间，可能遗失；有效接受送达前战争继续。':'Replies take time and may be lost; war continues until a valid acceptance is delivered.'}</p>${incoming.map(x=>`<p>${esc(labelFaction(x.actor))} · ${x.status==='awaiting_decision'?(lang==='zh'?`等待决定，剩余${x.remaining}个月`:`Awaiting decision, ${x.remaining} months left`):(lang==='zh'?'答复已寄出；是否送达未知':'Reply sent; delivery unknown')}<br>${esc(x.titleAsset?peaceTitleTermsText(state,x,lang):peaceTermsText(x,lang))} ${x.status==='awaiting_decision'?`<button class="action" data-answer-peace="${esc(x.actor)}" data-decision="accept">${lang==='zh'?'接受议和':'Accept peace'}</button> <button class="action" data-answer-peace="${esc(x.actor)}" data-decision="refuse">${lang==='zh'?'拒绝':'Refuse'}</button>`:''}</p>`).join('')}</div>`;
}
const agreementNames={neutrality:['Named-war neutrality','特定战争中立承诺'],full_alliance:['Full alliance','全面同盟'],non_aggression:['Non-aggression pact','互不侵犯条约'],military_access:['Mutual military access','相互军事通行权'],trade:['Trade agreement','贸易协定'],intelligence:['Intelligence sharing','情报共享'],defensive:['Defensive alliance','防御同盟'],offensive:['Offensive alliance','进攻同盟'],military_support:['Wartime aid to partner','向对方提供战时援助'],political:['Political cooperation','政治合作'],guarantee:['Guarantee partner independence','保障对方独立'],protectorate:['Protectorate · broad autonomy','保护关系 · 广泛自治'],client_kingdom:['Client kingdom · defined tribute','附属王国 · 明确贡赋'],puppet_government:['Puppet government · supervised court','傀儡政权 · 受监督的宫廷']};
let discoveryUI;
function nationalIdeasPanel(){
 const zh=lang==='zh',x=state.inventions?.[state.player],ideas=IDEAS.filter(i=>i.id.startsWith('gc_'));
 return `<div class="rule-block"><h3>${zh?'国家理念':'National ideas'}</h3>${state.paths?.nations[state.player]?`<button class="action" id="imm-government">${zh?'四条胜路':'Victory'}</button>`:''}<button class="action" data-discover="material">${zh?'科技树 · 建设':'Technology & construction'}</button> <button class="action" data-discover="idea">${zh?'思想树 · 国策':'Civics & policies'}</button>${ideas.map(i=>{const known=x?.knownIdeas.includes(i.id),active=x?.active[i.category]?.includes(i.id),researching=x?.research?.id===i.id,reforming=x?.reform?.id===i.id;return `<p><b>${esc(n(i.name))}</b> · ${esc(n(i.benefit))} · ${esc(n(i.drawback))} <button class="action" data-national-idea="${i.id}" ${active||researching||reforming?'disabled':''}>${active?(zh?'已制定':'Active'):researching?(zh?'研究中':'Researching'):reforming?(zh?'制定中':'Enacting'):known?(zh?'制定 · 8国库':'Enact · 8 treasury'):(zh?`研究 · ${i.cost}国库`:`Research · ${i.cost} treasury`)}</button></p>`}).join('')}</div>`;
}
function agreementGuide(type){const d=AGREEMENT_TYPES[type];if(!d)return '';if(type==='neutrality')return lang==='zh'?'指定战争中立承诺：选择本方正在交战的对手，请求谈判对象对指定双方不直接参战、军援或授予新的军事通行，持续12个月。寄信2国库，成立6国库；违约损失信誉和关系。':'Named-war neutrality: no direct war, aid or new military passage to either named side for 12 months. Courier 2 treasury, conclusion 6; breach harms credibility and relations.';if(type==='puppet_government')return lang==='zh'?'傀儡政权需要本方在对方领土驻扎至少500人的军队，且对方有实际在任统治者。签约后对方保有领土、军队与国库，但外交受宗主监督，每季在保留15国库后缴纳1国库。统治者更替或地方支持崩溃会终止关系。寄信花2国库，接纳后再支付'+d.cost+'国库，期限'+d.duration+'个月。':'A puppet charter needs your stationary garrison of at least 500 in the subject territory and a real reigning local ruler. The court keeps its territory, army and treasury, while foreign diplomacy is supervised. It pays 1 treasury quarterly above a reserve of 15. Ruler change or collapsing local support ends the charter. Sending costs 2 treasury; concluding costs '+d.cost+' and lasts '+d.duration+' months.';if(SUBJECT_TYPES.includes(type))return lang==='zh'?(type==='client_kingdom'?'附属王国：对象保有领土、军队与内政；每季度在保留12国库后缴纳2国库，可按条件请求有限兵源和粮食，宗主国获得单向通行与商业权。':'保护关系：对象保有独立外交与内政，不缴贡赋；宗主国承担防御义务，不自动获得通行权。')+' 寄信花2国库，接纳后再支付'+d.cost+'国库，期限'+d.duration+'个月。':(type==='client_kingdom'?'Client kingdom: the subject keeps its territory, armies and domestic rule; quarterly tribute is 2 treasury above a reserve of 12, limited aid may be requested, and the suzerain gains one-way passage and commerce.':'Protectorate: the subject keeps independent diplomacy and domestic rule, owes no tribute, and the protector defends it without automatic passage.')+' Sending costs 2 treasury; concluding costs '+d.cost+' and lasts '+d.duration+' months.';const impact={non_aggression:['稳住边境，不会立即增加前线兵力。','Secures the border without adding frontline troops.'],military_access:['开放合法行军路线，签约后仍须自行下达行军命令。','Opens legal movement routes; armies still need orders.'],trade:['每月派出商货，抵达后增加1国库；冬季与险地会延迟，冬季海路和山路可能损失商货。','Dispatches monthly goods worth 1 treasury on arrival; winter and difficult terrain delay delivery, and winter sea or hill travel can lose goods.'],intelligence:['后续获得情报报告，不保证敌军确切兵力。','Adds later intelligence reports, not exact enemy strength.'],defensive:['盟友受攻击时可能触发防御义务。','May trigger defense when the partner is attacked.'],offensive:['可取得进攻支持，但不立即生成军队。','Can provide offensive support but creates no army now.'],military_support:['对象交战时每季提供2国库与2粮食。','Transfers 2 treasury and 2 food quarterly while the partner is at war.'],political:['每半年花1国库换取1稳定度，降低后方风险。','Spends 1 treasury for 1 stability every six months, helping the rear.'],guarantee:['保护对象，可能使你卷入战争。','Protects the partner and may draw you into war.']}[type]||['影响取决于条款。','Effect depends on the terms.'];return lang==='zh'?'前线关系：'+impact[0]+' 回信送达且条约成立后生效；成立时支付'+d.cost+'国库，持续'+d.duration+'个月，关系门槛'+d.threshold+'。寄信花2国库；拒绝时不收成立费用。通常约4个月收到结果，信件可能遗失。':'Frontline effect: '+impact[1]+' Takes effect after an accepted courier reply; concluding costs '+d.cost+' treasury, lasts '+d.duration+' months, requires relations '+d.threshold+'. The 2-treasury courier fee is paid when sent. A reply normally takes about four months; letters may be lost.'}
function neutralityDetail(t){if(t.type!=='neutrality')return '';const terms=t.terms;if(!terms?.neutral||!Array.isArray(terms.warParties))return lang==='zh'?'中立范围未记录，请复核文书。':'Neutrality scope is missing; review the document.';const who=labelFaction(terms.neutral),names=terms.warParties.map(labelFaction).join(lang==='zh'?'与':' and ');return lang==='zh'?`${who}承诺不向${names}直接宣战、提供直接军援或新授予军事通行。双方互不宣战；贸易、独立自卫及其他战线不受限制。原战争结束不会自动解除固定期限的承诺。`:`${who} promises no direct declaration, military aid or new military access to ${names}. The signatories promise not to attack each other; trade, independent self-defense and other fronts remain allowed. The fixed term continues if the original war ends.`}
function tradeCargoPanel(){
 const own=(state.tradeCargo||[]).filter(cargo=>cargo.from===state.player);
 if(!own.length)return '';
 const active=own.filter(cargo=>cargo.status==='transit'),recent=own.filter(cargo=>cargo.status!=='transit').slice(-3).reverse();
 const zh=lang==='zh';
 return `<p>${zh?'本方在途商货':'Own goods in transit'}: ${active.length} ${zh?'批；收入在抵达后入账，边境受阻或冬季险路可能导致损失。':`${active.length===1?'shipment':'shipments'}; revenue arrives with the goods, and blocked borders and winter hazards may cause a loss.`}</p>${recent.map(cargo=>{const when=cargo.delivered||cargo.ended||cargo.dispatched;return `<p>${esc(labelFaction(cargo.to))} · ${cargo.status==='delivered'?(zh?'商货已抵达':'goods arrived'):(zh?'商货损失':'goods lost')} · ${esc(campaignDate(when?.month,when?.year,lang))}</p>`}).join('')}`;
}
function treatyStatusButton(document){
 const zh=lang==='zh',target=document.kind==='coalition'&&document.leader!==state.player?document.leader:document.parties.find(p=>p!==state.player),reference=document.reference||document.id,cost=inquiryCost(state,state.player);
 if(!target||!reference)return '';
 const pending=(state.inquiries||[]).some(x=>x.actor===state.player&&x.target===target&&['pending','awaiting_decision'].includes(x.status));
 const disabled=pending||state.factions[state.player].treasury<cost,stamp={year:document.receivedYear??document.year,month:document.receivedMonth??document.month};
 return `<small>${esc(zh?' · 本方记录：':' · Our record: ')}${esc(recordDate(stamp))}${zh?'，可能过时':' · may be outdated'}</small> <button class="action" data-treaty-status="${esc(reference)}" data-treaty-partner="${esc(target)}" ${disabled?'disabled':''}>${pending?(zh?'等待核对回信':'Awaiting court reply'):(zh?'寄信核对 · '+cost+'国库':'Request status · '+cost+' treasury')}</button>`;
}
function allianceRecordsPanel(){
 const own=knownTreatyDocuments(state,state.player,'alliance');if(!own.length)return '';
 return `<div class="rule-block"><h3>${lang==='zh'?'全面同盟记录':'Full-alliance records'}</h3>${own.map(d=>`<p>${esc(d.parties.filter(p=>p!==state.player).map(labelFaction).join(', '))}${treatyStatusButton(d)}</p>`).join('')}</div>`;
}
function agreementsPanel(){
 const zh=lang==='zh',own=knownTreatyDocuments(state,state.player,'agreement');
 const letterStatus={pending:zh?'等待回信':'Awaiting reply',accepted:zh?'已达成':'Concluded',refused:zh?'遭拒':'Declined',no_reply:zh?'未收到回信':'No reply',lapsed:zh?'未能达成':'Not concluded'};
 const sentLetters=(state.world?.agreementLetters||[]).filter(x=>x.actor===state.player).slice(-8).reverse();
 const letterHistory=sentLetters.map(x=>`<p data-agreement-letter="${esc(x.id)}">${esc(n(agreementNames[x.type]||x.type))} · ${esc(labelFaction(x.target))}${x.type==='neutrality'&&x.enemy?' · '+esc(labelFaction(x.enemy)):''} · ${esc(letterStatus[x.status]||x.status)}${Array.isArray(x.endorsement?.name)?' · '+(zh?'联署人 ':'Co-signed by ')+esc(n(x.endorsement.name)):''}</p>`).join('');
 return `<div class="rule-block"><h3>${zh?'外交条约':'Diplomatic agreements'}</h3><p>${zh?'条约提议由信使送达并带回答复，约需4个月；寄信先花2国库，条约成立时才支付条款费用。对方会考虑关系与信誉。违约会降低关系和信誉。军事通行不转移控制权；贸易每月双方各派一批货物，抵达后各增1国库；边境关闭会阻断商路。保障仅保护对象；援助在对象交战时每季从本方转出2国库和2粮食（保留至少10）。政治合作每半年各花1国库、增1稳定度。':'Proposals travel by courier for about four months. Sending costs 2 treasury; treaty costs are paid only if concluded. Relations and credibility affect the reply. A breach harms both. Military access does not transfer control; each trade partner dispatches monthly goods worth 1 treasury on arrival; closed borders block the route. A guarantee protects the partner only; aid transfers 2 treasury and 2 food quarterly while the partner is at war, retaining a reserve of 10. Political cooperation costs each party 1 treasury for 1 stability every six months.'}</p><label>${zh?'对象':'Partner'} <select id="agreement-target">${knownDiplomaticTargets(state,state.player,PLAYABLE).filter(id=>!isWar(state,state.player,id)).map(id=>`<option value="${esc(id)}">${esc(labelFaction(id))}</option>`).join('')}</select></label> <label>${zh?'条款':'Terms'} <select id="agreement-type">${Object.entries(AGREEMENT_TYPES).map(([id,d])=>`<option value="${id}">${esc(n(agreementNames[id]))} · ${d.cost}¤ · ${d.duration} ${zh?'个月':'months'} · ${zh?'关系':'relations'} ≥ ${d.threshold}</option>`).join('')}</select></label> <label id="agreement-enemy-wrap" hidden>${zh?'指定战争':'Named war'} <select id="agreement-enemy"></select></label> <label><input type="checkbox" id="agreement-secret"> ${zh?'秘密协议':'Secret agreement'}</label> <button class="action" id="agreement-propose">${zh?'寄出条约书信 · 2国库':'Send proposal · 2 treasury'}</button><p id="agreement-guide" class="war-decision-note">${agreementGuide('non_aggression')}</p><p>${zh?'己方信誉':'Our credibility'}: ${state.diplomaticCredibility?.[state.player]??100}</p>${tradeCargoPanel()}${letterHistory}${own.length?own.map(x=>`<p>${esc(n(agreementNames[x.type]))} · ${esc(x.parties.filter(p=>p!==state.player).map(labelFaction).join(', '))} · ${zh?'剩余':'Remaining'} ${Math.max(0,x.expiresAt-(state.year*12+state.month))} ${zh?'个月':'months'}${x.secret?(zh?' · 秘密':' · secret'):''}${x.type==='neutrality'?'<br><small>'+esc(neutralityDetail(x))+'</small>':''} <button class="action" data-breach="${esc(x.id)}">${zh?'违约终止':'Breach agreement'}</button>${treatyStatusButton(x)}</p>`).join(''):`<p>${zh?'暂无有效条约。':'No active agreements.'}</p>`}</div>`;
}
// Do not expose a subject court's current resources through a disabled button.
function subjectPanel(){
 const zh=lang==='zh';
 const own=knownTreatyDocuments(state,state.player,'agreement').filter(t=>SUBJECT_TYPES.includes(t.type));
 if(!own.length)return '';
 return `<div class="rule-block"><h3>${zh?'宗主与附属关系':'Suzerainty and subjects'}</h3><p>${zh?'领土、军队、官员与国库仍分别属于各自政府；只有列出的条款会生效。':'Territory, armies, officials and treasuries remain under their own governments; only the listed treaty rights apply.'}</p>${own.map(t=>{const terms=t.terms.subject,suzerain=terms.suzerain===state.player,other=suzerain?terms.subject:terms.suzerain,canAffordAid=suzerain&&terms.militaryObligation?.aidOnRequest&&state.factions[state.player]?.treasury>=3,ruler=state.world.dynasties?.catalog?.[terms.rulerId]||CHARACTER_CATALOG[terms.rulerId],rulerName=ruler?.name?n(ruler.name):terms.rulerId;return `<p><b>${esc(n(agreementNames[t.type]))}</b> · ${esc(labelFaction(other))} · ${suzerain?(zh?'本方为宗主':'You are the suzerain'):(zh?'本方为附属方':'You are the subject')}<br>${t.type==='puppet_government'?(zh?'在任统治者':'Reigning ruler')+' '+esc(rulerName)+' · ':''}${zh?'贡赋':'Tribute'} ${terms.tribute.treasury} ${zh?'国库／季':'treasury / quarter'} · ${zh?'外交自主':'Diplomatic autonomy'} ${esc(terms.diplomaticAutonomy)} · ${zh?'内部自治':'Internal autonomy'} ${esc(terms.internalAutonomy)} · ${zh?'军事通行':'Military access'} ${terms.militaryAccess==='none'?(zh?'无':'none'):(zh?'宗主单向':'suzerain only')} · ${zh?'商业权':'Commercial privilege'} ${terms.commercialPrivileges==='none'?(zh?'无':'none'):(zh?'宗主单向':'suzerain only')}<br>${t.type==='puppet_government'&&terms.subject===state.player?(zh?'地方支持':'Local support')+' '+terms.localSupport+'/100 · ':''}${zh?'政治忠诚':'Political loyalty'} ${terms.politicalLoyalty}/100 · ${zh?'独立诉求':'Independence aspiration'} ${terms.independenceAspiration}/100 · ${zh?'剩余':'Remaining'} ${Math.max(0,t.expiresAt-(state.year*12+state.month))} ${zh?'个月':'months'}${suzerain&&terms.militaryObligation?.aidOnRequest?` <button class="action" data-subject-aid="${esc(terms.subject)}" ${canAffordAid?'':'disabled'}>${zh?'请求有限军事援助 · 3国库':'Request limited military aid · 3 treasury'}</button>`:''}</p>`}).join('')}</div>`;
}
function subjectAidCargoPanel(){
 const own=(state.subjectAidShipments||[]).filter(x=>x.suzerain===state.player||x.subject===state.player).slice(-5).reverse();
 if(!own.length)return '';
 const zh=lang==='zh';
 return `<div class="rule-block"><h3>${zh?'附属援军运输':'Subject aid in transit'}</h3>${own.map(x=>`<p>${esc(labelFaction(x.subject))} → ${esc(labelFaction(x.suzerain))} · ${x.manpower} ${zh?'兵源':'manpower'} / ${x.food} ${zh?'粮食':'food'} · ${x.status==='transit'?(zh?`途中，约余${x.remaining}个月`:`in transit, about ${x.remaining} months left`):x.status==='delivered'?(zh?'已抵达':'delivered'):(zh?'运输中断':'lost')}</p>`).join('')}</div>`;
}
function coalitionsPanel(){
 const zh=lang==='zh';
 const visible=knownTreatyDocuments(state,state.player,'coalition');
 const foreign=reportedDiplomacy(state,state.player).filter(c=>c.kind==='coalition'&&!c.parties.includes(state.player)&&c.status==='active');
 return `<div class="rule-block"><h3>${zh?'联盟章程':'Coalition charters'}</h3><p>${zh?'寄信邀请两个已接触的国家，依据章程防范或针对目标：派信花费3国库，往返约4个月，可能遗失或被拒；成立后每位成员支付5国库。成员各自提供军力、资金、粮食或外交支持。防御章程在成员遭目标攻击后发出协防请求；进攻章程在盟主对目标开战后发出参战请求。政治联盟通过表决协调外交；邦联保留各国自治，每季缴款并由议会表决公库拨款。联邦另可通过三分之二表决形成对全体成员有效的外交立场。三者都没有自动参战义务。':'Invite two known courts under a chosen charter: sending costs 3 treasury, takes about 4 months, and may be lost or declined. Each member pays 5 treasury if the coalition forms; members independently contribute forces, funds, supplies or diplomacy. A dated call to arms follows an attack on a defensive member or the offensive leader opens war against the target. A political league coordinates diplomacy by vote. A sovereign confederation also collects quarterly dues into a shared reserve and votes on grants. A federal charter delegates a binding external stance to a two-thirds council vote. None of these charters creates automatic war duty.'}</p><label>${zh?'成员一':'First member'} <select id="coalition-first"></select></label> <label>${zh?'成员二':'Second member'} <select id="coalition-second"></select></label> <label>${zh?'共同目标':'Shared focus'} <select id="coalition-threat"></select></label> <label>${zh?'联盟名称（可选）':'Coalition name (optional)'} <input id="coalition-name" maxlength="48" placeholder="${zh?'自定义名称':'Custom name'}"></label> <button class="action" id="coalition-propose">${zh?'提议联盟':'Propose coalition'}</button><p id="coalition-guide" class="war-decision-note"></p>${(state.world.coalitionInvitations||[]).filter(x=>x.leader===state.player).slice(-4).map(x=>`<p>${esc(x.name||'Coalition')} · ${esc(x.members.map(labelFaction).join(' · '))} · ${zh?'目标':'Focus'} ${esc(labelFaction(x.target))} · ${esc(({pending:zh?'等待回信':'Awaiting replies',accepted:zh?'已成立':'Agreed',refused:zh?'遭拒':'Declined',no_reply:zh?'未收到回信':'No reply',lapsed:zh?'未能成立':'Could not conclude'})[x.status]||x.status)}</p>`).join('')}${visible.length?visible.map(c=>`<p><b>${esc(c.name||c.id)}</b> · ${esc(c.type==='federal'?(zh?'外交联邦':'Diplomatic federation'):c.type==='confederal'?(zh?'自治邦联':'Sovereign confederation'):c.type==='political'?(zh?'政治联盟':'Political league'):c.type==='offensive'?(zh?'进攻联军':'Offensive'):(zh?'防御联盟':'Defensive'))} · ${esc(c.parties.map(labelFaction).join(' · '))} · ${zh?'领袖':'Leader'} ${esc(labelFaction(c.leader))} · ${zh?'防范':'Against'} ${esc(labelFaction(c.target))} · ${zh?'凝聚力':'Cohesion'} ${c.cohesion} · ${zh?'剩余':'Remaining'} ${Math.max(0,c.expiresAt-(state.year*12+state.month))} ${zh?'个月':'months'}<br>${c.parties.map(id=>`${esc(labelFaction(id))}: ${esc(({military:zh?'军事':'military',funding:zh?'资金':'funding',supplies:zh?'粮食':'supplies',diplomacy:zh?'外交':'diplomacy'})[c.contributions[id]?.policy]||'')}${c.contributions[id]?.paid?` (${c.contributions[id].paid}¤)`:''}${c.contributions[id]?.supplies?` (${c.contributions[id].supplies} ${zh?'粮食':'food'})`:''}`).join(' · ')}${c.disagreements.length?(zh?' · 成员存在分歧':' · members disagree'):''}<br>${zh?'成员互信（依据公开关系）':'Member trust (from public relations)'}: ${c.parties.flatMap((a,i)=>c.parties.slice(i+1).map(b=>`${esc(labelFaction(a))} ↔ ${esc(labelFaction(b))} ${c.trust?.[[a,b].sort().join(':')]??'—'}`)).join(' · ')} ${c.parties.includes(state.player)?`<button class="action" data-leave-coalition="${esc(c.id)}">${zh?'退出并承担信誉损失':'Leave; lose credibility'}</button>`:''}${treatyStatusButton(c)}</p>`).join(''):`<p>${zh?'本方未加入联盟。':'No coalition membership.'}</p>`}${foreign.map(c=>`<p>${zh?'联盟报告':'Coalition report'} · ${esc(recordDate(c))} · ${esc(c.parties.map(labelFaction).join(' · '))} · ${zh?'防范':'Against'} ${esc(labelFaction(c.target))} · ${zh?'可能过时':'may be outdated'}</p>`).join('')}</div>`;
}
function commercialLeaguesPanel(){
 const zh=lang==='zh',others=PLAYABLE.filter(id=>id!==state.player&&commercialContact(state,state.player,id)&&!isWar(state,state.player,id)),options=others.map(id=>`<option value="${esc(id)}">${esc(labelFaction(id))}</option>`).join('');
 const own=(state.world.commercialLeagues||[]).filter(c=>c.status==='active'&&c.parties.includes(state.player));
 const sent=(state.world.commercialLeagueOffers||[]).filter(o=>o.leader===state.player).slice(-4).reverse();
 const cargoText=t=>t.commodity?`${t.quantity} ${n(COMMODITIES[t.commodity]?.name)||t.commodity} / ${t.price}¤`:`3 ${zh?'粮食':'food'} / 2¤`;
 return `<div class="rule-block"><h3>${zh?'商业同盟':'Commercial leagues'}</h3><p>${zh?'向两个已接触且未交战的国家寄出邀请，派信花费3国库。各国独立决定；全员同意且确认到达后，每国支付3国库。每季度优先沿开放商路调运3粮食，买方预付2国库；成员可自行选定采购货类；指定的民用市场货物优先于自动粮运，从实际库存发运并按产地市价结算。同盟储备支付按路程计算的运费；货物抵达后才入库，断路达到三个月会损失货物，买方货款退回。成员也可在市场购买彼此的实际库存，但不获得军事通行权；各自保留领土、军队和外交权。':'Invite two contacted courts at peace for 3 treasury. Each decides independently. Only after unanimous agreement and confirmation does each pay 3 treasury. Quarterly, a surplus member first ships 3 food over open trade routes for 2 treasury. Each member may select an import focus. Focused civilian goods take priority over automatic food shipments and use real market stock and the origin market price. The league reserve covers route-based transport; cargo arrives after travel and a route blocked for three months loses the cargo while refunding the buyer. Members may also buy measured goods from other member markets without gaining military access. Each keeps its territory, armies and diplomacy.'}</p><label>${zh?'成员一':'First member'} <select id="commercial-first">${options}</select></label> <label>${zh?'成员二':'Second member'} <select id="commercial-second">${options}</select></label> <label>${zh?'名称（可选）':'Name (optional)'} <input id="commercial-name" maxlength="48"></label> <button class="action" id="commercial-propose" ${others.length>=2?'':'disabled'}>${zh?'寄出商业同盟邀请':'SEND LEAGUE INVITATIONS'}</button>${sent.map(o=>`<p>${esc(o.name)} · ${esc(({pending:zh?'等待回信':'Awaiting replies',accepted:zh?'已成立':'Formed',refused:zh?'被拒':'Refused',no_reply:zh?'无回信':'No reply',lapsed:zh?'未能成立':'Not formed'})[o.status]||o.status)}</p>`).join('')}${own.map(c=>`<p><b>${esc(c.name)}</b> · ${c.parties.map(id=>esc(labelFaction(id))).join(' · ')} · ${zh?'凝聚度':'Cohesion'} ${c.cohesion}/100 · ${zh?'公库':'Reserve'} ${c.reserve}¤ <button class="action" data-leave-commercial="${esc(c.id)}">${zh?'退出':'Leave'}</button></p>${c.transfers.slice(-3).reverse().map(t=>`<p>${esc(labelFaction(t.from))} → ${esc(labelFaction(t.to))}: ${cargoText(t)}${t.status==='transit'?(zh?` · 运输中，约余${t.remaining}个月`:` · in transit, about ${t.remaining} months left`):t.status==='lost'?(zh?' · 断路后货物损失，买方货款退回':' · cargo lost after blockage; buyer refunded'):(zh?' · 已抵达':' · delivered')}</p>`).join('')}`).join('')}</div>`;
}
function culturalLeaguesPanel(){
 const zh=lang==='zh',contacts=PLAYABLE.filter(id=>id!==state.player&&commercialContact(state,state.player,id)&&!isWar(state,state.player,id));
 const options=contacts.map(id=>`<option value="${esc(id)}">${esc(labelFaction(id))}</option>`).join('');
 const traditions=Object.entries(TRADITIONS).filter(([id])=>id!=='local').map(([id,t])=>`<option value="${esc(id)}">${esc(t.name[zh?1:0])}</option>`).join('');
 const own=(state.world.culturalLeagues||[]).filter(c=>c.status==='active'&&c.parties.includes(state.player));
 const offers=(state.world.culturalLeagueOffers||[]),incoming=offers.filter(o=>o.status==='pending'&&o.phase==='awaiting_player'&&o.humanRecipient===state.player),sent=offers.filter(o=>o.leader===state.player).slice(-4).reverse();
 return `<div class="rule-block"><h3>${zh?'文化共同体':'Cultural leagues'}</h3><p>${zh?'三个已接触且和平的国家如共享足够的文化传统，可派遣邀请。发信花费2国库；每国同意后再缴3国库。成员每季缴纳1国库，公共支出可提升缴费成员的稳定度；任何国家仍独立统治和外交。文化人口比例仅为游戏估算。':'Three contacted courts at peace may exchange invitations when each has a substantial shared tradition. Dispatch costs 2 treasury; each consenting member then pays 3. Quarterly dues of 1 fund shared patronage and may improve paying members’ stability. Every court retains independent rule and diplomacy. Tradition shares are gameplay estimates.'}</p><label>${zh?'成员一':'First member'} <select id="cultural-first">${options}</select></label> <label>${zh?'成员二':'Second member'} <select id="cultural-second">${options}</select></label> <label>${zh?'共同传统':'Shared tradition'} <select id="cultural-tradition">${traditions}</select></label> <label>${zh?'名称（可选）':'Name (optional)'} <input id="cultural-name" maxlength="48"></label> <button class="action" id="cultural-propose" ${contacts.length>=2?'':'disabled'}>${zh?'寄出文化共同体邀请 · 2国库':'SEND CULTURAL INVITATIONS · 2 TREASURY'}</button><p id="cultural-guide" class="war-decision-note"></p>${incoming.map(o=>`<p><b>${esc(o.name)}</b> · ${esc(TRADITIONS[o.tradition]?.name[zh?1:0]||o.tradition)} · ${esc(labelFaction(o.leader))} <button class="action" data-cultural-answer="${o.id}" data-decision="accept">${zh?'接受 · 3国库':'ACCEPT · 3 TREASURY'}</button> <button class="action" data-cultural-answer="${o.id}" data-decision="refuse">${zh?'拒绝':'REFUSE'}</button></p>`).join('')}${sent.map(o=>`<p>${esc(o.name)} · ${esc(({pending:zh?'等待回信':'Awaiting replies',accepted:zh?'已成立':'Formed',refused:zh?'遭拒':'Declined',no_reply:zh?'无回信':'No reply',lapsed:zh?'未能成立':'Not formed'})[o.status]||o.status)}</p>`).join('')}${own.map(c=>`<p><b>${esc(c.name)}</b> · ${esc(TRADITIONS[c.tradition]?.name[zh?1:0]||c.tradition)} · ${c.parties.map(id=>esc(labelFaction(id))).join(' · ')} · ${zh?'凝聚度':'Cohesion'} ${c.cohesion}/100 · ${zh?'公库':'Reserve'} ${c.reserve}¤ <button class="action" data-leave-cultural="${esc(c.id)}">${zh?'退出':'Leave'}</button></p>`).join('')}</div>`;
}
function culturalLeagueAdmissionsPanel(){
 const zh=lang==='zh',incoming=(state.world.culturalLeagueAdmissions||[]).filter(x=>x.status==='pending'&&x.phase==='awaiting_player'&&x.target===state.player);
 return incoming.map(x=>`<div class="rule-block"><h4>${zh?'文化共同体增员邀请':'Cultural league membership invitation'}</h4><p>${esc(state.world.culturalLeagues.find(c=>c.id===x.leagueId)?.name||x.leagueId)} · ${zh?'召集者':'Coordinator'} ${esc(labelFaction(x.leader))} · ${zh?'发信':'Sent'} ${esc(campaignDate(x.sent.month,x.sent.year,lang))}</p><button class="action" data-cultural-admission-answer="${x.id}" data-decision="accept">${zh?'接受 · 成立后缴3国库':'ACCEPT · PAY 3 ON JOINING'}</button> <button class="action" data-cultural-admission-answer="${x.id}" data-decision="refuse">${zh?'拒绝':'REFUSE'}</button></div>`).join('');
}
function coalitionAdmissionsPanel(){
 const zh=lang==='zh',led=(state.coalitions||[]).filter(c=>c.status==='active'&&c.leader===state.player&&c.parties.length<5),sent=(state.world.coalitionAdmissions||[]).filter(x=>x.leader===state.player).slice(-5);
 if(!led.length&&!sent.length)return '';
 return `<div class="rule-block"><h3>${zh?'联盟增员':'Coalition membership'}</h3><p>${zh?'盟主可寄信邀请已接触的国家；派信花费3国库，受邀方独立决定，最终加入才收取5国库会费。':'A leader may invite a known court by letter for 3 treasury. The court decides independently; the 5-treasury membership fee is charged only when joining is confirmed.'}</p>${led.map(c=>{const targets=eligibleCoalitionAdmissionTargets(state,c,state.player);return `<p><b>${esc(c.name||c.id)}</b> · ${zh?'当前成员':'Members'}: ${c.parties.map(labelFaction).map(esc).join(' · ')}</p><label>${zh?'邀请对象':'Invite court'} <select id="coalition-admission-${esc(c.id)}">${targets.map(id=>`<option value="${esc(id)}">${esc(labelFaction(id))}</option>`).join('')}</select></label> <button class="action" data-coalition-admission="${esc(c.id)}" ${targets.length?'':'disabled'}>${zh?'寄出邀请 · 3国库':'SEND INVITATION · 3 TREASURY'}</button>`}).join('')}${sent.map(x=>`<p>${esc(labelFaction(x.target))} · ${esc(({pending:zh?'等待回信':'Awaiting reply',accepted:zh?'已加入':'Joined',refused:zh?'已拒绝':'Refused',no_reply:zh?'未收到回信':'No reply',lapsed:zh?'未能达成':'Not concluded'})[x.status]||x.status)}</p>`).join('')}</div>`;
}
function coalitionMotionsPanel(){return coalitionCouncilHtml(state,lang,labelFaction,esc,campaignDate)}
function politicalContactsPanel(){
 const zh=lang==='zh',options=[];
 for(const target of knownDiplomaticTargets(state,state.player,PLAYABLE))for(const id of reportedHealthSubjects(state,state.player,target))for(const rep of claimantRepresentatives(state,state.player,id))options.push({target,id,rep});
 const contacts=(state.world.politicalContacts||[]).filter(x=>x.actor===state.player).slice(-8).reverse(),status={pending:zh?'等待回信':'Awaiting reply',channel_open:zh?'渠道开放；忠诚未知':'Channel open; loyalty unknown',no_reply:zh?'没有回信':'No reply',lost_contact:zh?'失去联系':'Contact lost'};
 return `<div class="rule-block"><h3>${zh?'秘密政治接触':'Secret political contacts'}</h3><p>${zh?'花费12国库，通过有已记录会面的己方代表接触已知人物；记录可能过时，回信约需4个月，也可能不到达。建立渠道不代表联系人真实忠诚，情报可能错误。':'Spend 12 treasury to approach a known person through a representative with a recorded meeting; the record may be outdated. A reply takes about four months and may not arrive. An open channel does not establish loyalty; reports may be misleading.'}</p><label>${zh?'已知联系':'Known contact'} <select id="political-contact">${options.length?options.map(x=>`<option value="${esc([x.target,x.id,x.rep].join('|'))}">${esc(n(visiblePersonName(state,state.player,x.id)))} · ${esc(labelFaction(x.target))} · ${zh?'经由':'via'} ${esc(n(CHARACTER_CATALOG[x.rep]?.name))}</option>`).join(''):`<option value="">${zh?'没有符合条件的联系人':'No eligible contacts'}</option>`}</select></label> <button class="action" id="political-contact-send" ${options.length?'':'disabled'}>${zh?'派出秘密提议':'Send secret offer'}</button>${contacts.map(x=>`<p>${esc(n(visiblePersonName(state,state.player,x.person))||(zh?'姓名未记录':'Unrecorded name'))} · ${esc(status[x.status]||x.status)}${x.status==='pending'?' · '+x.remaining+(zh?'个月':' months'):''}</p>`).join('')}</div>`;
}
function institutionsPanel(){
 const zh=lang==='zh',own=(state.world.religiousInstitutions||[]).filter(o=>state.regions.some(r=>r.id===o.region&&r.owner===state.player)),reports=state.world.religionReports?.[state.player]||[];
 const actions={recognize:['Recognize · 5¤','承认 · 5国库'],sponsor:['Sponsor · 10¤','赞助 · 10国库'],negotiate:['Negotiate · 6¤','协商 · 6国库'],privilege:['Grant privilege · 8¤','授予特权 · 8国库'],revoke:['Revoke privilege','撤销特权'],restrict:['Restrict activities · 5¤','限制活动 · 5国库'],tolerance:['Promote tolerance · 6¤','促进宽容 · 6国库'],investigate:['Investigate · 8¤','调查 · 8国库']};
 return `<div class="rule-block"><h3>${zh?'宗教与公民机构':'Religious and civic institutions'}</h3><p>${zh?'人数是游戏估算，不是历史普查。机构由模拟人物领导，并可独立筹款和救济；不同传统并不意味着敌意。机构特权使每月税收减少1。':'Population figures are gameplay estimates, not a historical census. Institutions have simulated leaders, raise funds and provide relief; no tradition is inherently hostile. A privilege reduces monthly tax by 1.'}</p>${tradeCargoPanel()}${own.length?own.map(o=>{const r=state.regions.find(x=>x.id===o.region),report=reports.find(x=>x.id===o.id),leader=CHARACTER_CATALOG[o.leader];return `<article><h4>${esc(n(o.name))} · ${esc(n(r.name))}</h4><p>${esc(n(o.description))}</p><p>${zh?'人口':'Population'} ${r.population.total.toLocaleString()} · ${zh?'满意度':'Satisfaction'} ${r.population.satisfaction}/100 · ${zh?'支持者':'Supporters'} ${o.followers.toLocaleString()} · ${zh?'机构资金':'Institution funds'} ${o.wealth} · ${zh?'与政府关系':'Relations with government'} ${o.relations[state.player]??0}</p><p>${zh?'模拟负责人':'Simulated leader'}: ${esc(n(leader?.name)||(zh?'空缺':'Vacant'))} · ${zh?'公众合法性':'Public legitimacy'} ${o.legitimacy} · ${zh?'内部争议':'Internal dispute'} ${o.dispute}/100 · ${zh?'机构倾向':'Institutional priorities'} ${(o.priorities||[]).map(p=>esc(({relief:zh?'救济':'relief',education:zh?'教育':'education',infrastructure:zh?'基础设施':'infrastructure'})[p]||p)).join(' / ')}${o.recognizedBy.includes(state.player)?(zh?' · 已承认':' · recognized'):''}${o.privilegedBy.includes(state.player)?(zh?' · 获特权':' · privileged'):''}</p>${report?`<p>${zh?'调查报告':'Inquiry'} ${esc(recordDate(report))} ${zh?'· 未经核实 · ':'· unverified · '}${report.value==='suspected'?(zh?'存在腐败嫌疑':'possible corruption'):(zh?'没有可靠证据':'no reliable evidence')}</p>`:''}<div>${Object.entries(actions).map(([action,labels])=>`<button class="action" data-institution="${esc(o.id)}" data-religion-action="${action}" ${(action==='recognize'&&o.recognizedBy.includes(state.player))||(action==='privilege'&&o.privilegedBy.includes(state.player))||(action==='revoke'&&!o.privilegedBy.includes(state.player))?'disabled':''}>${esc(n(labels))}</button>`).join(' ')}</div></article>`}).join(''):`<p>${zh?'本方控制的战区暂无机构。':'No institution is based in a controlled theater.'}</p>`}</div>`;
}
function movementsPanel(){
 const zh=lang==='zh',list=(state.world.movements||[]).filter(m=>m.parent===state.player&&!['settled','collapsed','defeated','victorious'].includes(m.stage));
 const stages={dissatisfaction:['Public dissatisfaction','公众不满'],organized:['Organized opposition','有组织的反对派'],network:['Leadership network','领导网络'],negotiation:['Political confrontation','政治对峙'],crisis:['Mass political crisis','大规模政治危机'],armed:['Armed revolt','武装起义']};
 const objectives={replace_leadership:['Replace the leadership','更换领导层'],reduce_tax:['Reduce taxation','降低税收'],religious_freedom:['Protect religious freedoms','保障宗教自由'],provincial_autonomy:['Expand provincial autonomy','扩大行省自治']};
 const reforms={replace_leadership:['Establish council oversight: +5 stability and lower future plot risk.','建立议事监督：稳定度+5，降低未来密谋风险。'],reduce_tax:['Set high taxation to normal.','将高税率调为标准税率。'],religious_freedom:['Improve relations with local institutions by 15.','与当地机构的关系提高15。'],provincial_autonomy:['Grant local autonomy, reducing this theater’s tax yield.','扩大地方自治，降低该战区的税收。']};
 const issues={taxation:['Taxation','税收'],hardship:['Economic hardship','经济困难'],provincial:['Provincial resentment','地方不满'],exclusion:['Public dissatisfaction','公众不满'],legitimacy:['Legitimacy','合法性'],instability:['Political instability','政治不稳'],religious:['Religious dispute','宗教争议']};
 return `<div class="rule-block"><h3>${zh?'政治运动与危机':'Political movements and crises'}</h3><p>${zh?'诉求来自当地情况。谈判可能缓和危机；改革会落实诉求，武装起义可通过正常军事命令应对。人数是公开支持规模的近似值。':'Demands arise from local conditions. Negotiation may ease a crisis; reform implements demands. Use normal military orders against an armed revolt. Support figures are approximate.'}</p>${list.length?list.map(m=>{const r=region(state,m.region),leader=CHARACTER_CATALOG[m.leader],approx=Math.round(m.supporters/1000)*1000;return `<article><h4>${esc(n(r?.name)||m.region)} · ${esc(n(stages[m.stage]))}</h4><p>${zh?'诉求':'Demand'}: ${esc(n(objectives[m.objective]))} · ${zh?'约有支持者':'Approximate supporters'} ${approx.toLocaleString()} · ${zh?'已知领导人':'Known leader'}: ${esc(n(leader?.name)||(zh?'尚未形成':'Not yet identified'))}</p><p>${zh?'公开不满':'Public grievances'}: ${m.grievances.map(x=>esc(n(issues[x]))).join(zh?'、':', ')||(zh?'已缓和':'Eased')}</p><p>${zh?'改革方案':'Reform'}: ${esc(n(reforms[m.objective]))}</p>${(m.history||[]).some(h=>h.event==='fragmented')?`<p>${zh?'公开记录显示运动曾因路线分歧分裂。':'Public records show that the movement fractured over strategy.'}</p>`:''}<button class="action" data-movement-id="${esc(m.id)}" data-movement-response="negotiate">${zh?'谈判 · 8国库':'Negotiate · 8 treasury'}</button> <button class="action" data-movement-id="${esc(m.id)}" data-movement-response="reform" ${m.stage==='armed'?'disabled':''}>${zh?'落实改革 · 18国库':'Enact reform · 18 treasury'}</button> <button class="action" data-movement-id="${esc(m.id)}" data-movement-response="refuse">${zh?'拒绝诉求':'Refuse demands'}</button> ${m.objective==='replace_leadership'&&['crisis','armed'].includes(m.stage)?`<button class="action" data-movement-id="${esc(m.id)}" data-movement-response="transfer">${zh?'接受权力转移':'Accept transfer of power'}</button>`:''}</article>`}).join(''):`<p>${zh?'本方暂无公开政治运动。':'No public movements in your territories.'}</p>`}</div>`;
}
function foreignMovementsPanel(){
 const zh=lang==='zh',reports=reportedMovements(state,state.player).filter(x=>x.parent!==state.player),options=[];
 const stages={dissatisfaction:['Dissatisfaction','不满'],organized:['Opposition','反对派'],network:['Leadership network','领导网络'],negotiation:['Confrontation','政治对峙'],crisis:['Crisis','政治危机'],armed:['Armed conflict','武装冲突'],settled:['Settled','已解决'],collapsed:['Collapsed','已瓦解'],defeated:['Defeated','已被击败'],victorious:['Victorious','已获胜']};
 for(const report of reports.filter(x=>x.leader&&!['settled','collapsed','defeated','victorious'].includes(x.stage)))for(const rep of claimantRepresentatives(state,state.player,report.leader))options.push({report,rep});
 const statuses={pending:zh?'等待回信':'Awaiting reply',accepted:zh?'对方接受；仍独立行动':'Accepted; movement remains independent',declined:zh?'对方拒绝':'Declined',no_reply:zh?'没有回信':'No reply'};
 const recognitionButton=r=>{const recognized=!!state.world.movementRecognitions?.[state.player]?.[r.id],closed=['settled','collapsed','defeated','victorious'].includes(r.stage);return `<button class="action" data-recognize-movement="${esc(r.id)}" data-recognition="${recognized?'no':'yes'}" ${closed&&!recognized?'disabled':''}>${recognized?(zh?'撤回承认':'Withdraw recognition'):(zh?'承认运动 · 5国库':'Recognize · 5 treasury')}</button>`};
 return `<div class="rule-block"><h3>${zh?'外国运动报告':'Foreign movement reports'}</h3><p>${zh?'以下是当地或边境取得的旧报告，可能过时。通过有已记录会面的代表提议资助花费10国库；联系可能过时，接受时8进入运动资金，拒绝时退回8，书信未回可能损失全部款项。资助不授予控制权。':'These local or frontier reports may be outdated. A representative with a recorded meeting may offer support for 10 treasury; the contact may be outdated: 8 reaches the movement if accepted or is returned if declined; an unanswered offer may be lost. Funding grants no control.'}</p>${reports.length?reports.map(r=>`<p>${esc(n(region(state,r.region)?.name)||r.region)} · ${esc(labelFaction(r.parent))} · ${esc(recordDate(r))} · ${esc(n(stages[r.stage]))} · ${zh?'约':'about '}${r.supportApprox.toLocaleString()} · ${esc(n(movementReportLeaderName(r))||(zh?'领导人未知':'leader unknown'))} ${recognitionButton(r)}</p>`).join(''):`<p>${zh?'尚无报告。':'No reports yet.'}</p>`}<label>${zh?'已知联系人':'Reported contact'} <select id="movement-contact">${options.length?options.map(x=>`<option value="${esc(x.report.id+'|'+x.rep)}">${esc(n(region(state,x.report.region)?.name)||x.report.region)} · ${esc(n(movementReportLeaderName(x.report))||(zh?'姓名未记录':'Unrecorded name'))} · ${zh?'经由':'via'} ${esc(n(CHARACTER_CATALOG[x.rep]?.name))}</option>`).join(''):`<option value="">${zh?'没有符合条件的联系':'No eligible contacts'}</option>`}</select></label> <button class="action" id="movement-contact-send" ${options.length?'':'disabled'}>${zh?'提议资助':'Offer support'}</button>${(state.world.movementContacts||[]).filter(x=>x.actor===state.player).slice(-5).reverse().map(x=>`<p>${esc(statuses[x.status]||x.status)}${x.status==='pending'?' · '+x.remaining+(zh?'个月':' months'):''}</p>`).join('')}</div>`;
}
function siegeControls(a){
 const q=pressSiege(state,a.id);
 if(!q.ok)return '';
 const z=lang==='zh';
 return `<section class="breach"><b>${z?'围城还需':'Siege'} ${q.months}${z?' 个月':' mo'}</b>
 <small>${z?'推进月份继续围困，或提前一月破城':'Wait for surrender or cut one month'}</small>
 <button data-siege-action="storm" ${q.storm?'':'disabled'}>${z?'登城':'Storm'} −${q.loss} ${z?'人 · 士气 −4':'men · morale −4'}</button>
 <button data-siege-action="engineers" ${q.engineers?'':'disabled'}>${z?'修攻城塔':'Build tower'} −${q.cost} ¤</button></section>`;
}
function panel(){
  const r=region(state,selectedRegion),a=visibleArmyForPlayer(state,state.player,selectedArmy),control=r&&reportedControl(state,state.player,r.id),owner=control?.owner||'shared',fort=r&&reportedFortification(state,state.player,r.id),unknown=lang==='zh'?'未知':'Unknown',fortText=fort?(fort.band[0]===fort.band[1]?String(fort.band[0]):fort.band.join('–'))+(fort.source==='own'?'':` · ${lang==='zh'?'报告于':'reported'} ${campaignDate(fort.month,fort.year,lang)}${fort.stale?(lang==='zh'?' · 已过期':' · outdated'):''}`):unknown;
  if(localCampaignCity(state)&&['map','government'].includes(tab))return localCouncilHtml(state,lang)+(tab==='government'?commercialLeaguesPanel()+culturalLeaguesPanel()+culturalLeagueAdmissionsPanel()+culturalLeagueCouncilHtml(state,lang,labelFaction,esc)+commercialLeagueCouncilHtml(state,lang,labelFaction,esc):'');
  if(tab==='east'&&hanWorld(state))return eastPanel(state,{lang:lang==='zh'?1:0,selected:eastSelected});
  if(tab==='focus')return focusPanel(state,lang);
  if(tab==='plans')return plannerPanel(state,lang,selectedArmy);
  if(tab==='legions')return `<div class="panel-heading"><span class="eyebrow">LEGIONES</span><h2>${lang==='zh'?'军团编制器':'Legion Designer'}</h2></div><p class="hint">${lang==='zh'?'在左侧编制器中设计、比较和应用模板。修改模板不会改变现有军队；改编需要时间、兵员与资金。':'Design, compare and apply templates in the designer. Editing a template never changes existing armies; reorganization takes time, men and money.'}</p>`;
  if(tab==='military')return `<div class="panel-heading"><span class="eyebrow">LEGIONES</span><h2>${t('armies')}</h2></div><div class="army-list">${Object.entries(ownArmies().filter(b=>b.men>0).reduce((groups,b)=>{(groups[b.region]??=[]).push(b);return groups},Object.create(null))).map(([id,units])=>`<h3 class="station">${esc(n(region(state,id).name))} · ${fmt(units.reduce((v,b)=>v+(b.move?0:b.men),0))}</h3>${units.map(x=>`<div class="station-line"><button data-select-army="${x.id}" class="army-row ${selectedArmy===x.id?'on':''}"><span><b>${esc(n(x.name))}</b><small>${esc(status(x))}</small><meter min="0" max="100" value="${x.morale}" title="${t('morale')} ${x.morale}"></meter></span><strong>${fmt(x.men)}</strong></button>${ready(x)?`<button data-dispatch="${x.id}" aria-label="${t('order')} ${esc(n(x.name))}">➜</button>`:''}</div>`).join('')}`).join('')}</div><div class="rule-block"><button class="action" id="open-expedition-planner" ${selectedArmy&&ownArmies().some(x=>x.id===selectedArmy)?'':'disabled'}>${lang==='zh'?'为所选军队制定远征计划':'PLAN EXPEDITION FOR SELECTED ARMY'}</button></div>`;
  if(tab==='government')return `<div class="panel-heading"><span class="eyebrow">${esc((state.world.leadership[state.player]||[]).map(id=>n(CHARACTER_CATALOG[id]?.name)).filter(Boolean).join(lang==='zh'?'、':', ')||(lang==='zh'?'暂缺':'Vacant'))}</span><h2>${labelFaction(state.player)} · ${t('government')}</h2></div><div class="rule-block feature-links"><p>${lang==='zh'?'人物、书信、间谍与外交会面：进入地形地图后点击“势力”，选择目标，再打开“书信与情报”。':'For characters, letters, espionage and audiences: open the terrain map, choose Factions, select a target, then Letters & Intelligence.'}</p><button class="action" id="open-intelligence">${lang==='zh'?'打开官员树与情报':'OPEN GOVERNMENT TREE & INTELLIGENCE'}</button></div>${incomingPeacePanel()}${nationalIdeasPanel()}${agreementsPanel()}${allianceRecordsPanel()}${subjectPanel()}${subjectAidCargoPanel()}${coalitionsPanel()}${commercialLeaguesPanel()}${culturalLeaguesPanel()}${culturalLeagueAdmissionsPanel()}${culturalLeagueCouncilHtml(state,lang,labelFaction,esc)}${commercialLeagueCouncilHtml(state,lang,labelFaction,esc)}${coalitionAdmissionsPanel()}${coalitionMotionsPanel()}${politicalContactsPanel()}${institutionsPanel()}${movementsPanel()}${foreignMovementsPanel()}<div class="rule-block"><h3>${t('war')}</h3><p>${t('warText')}</p></div><div class="rule-block"><h3>${t('diplomacy')}</h3><p>${t('diplomacyText')}</p><p>${lang==='zh'?'议和需寄信并支付'+inquiryCost(state,state.player)+'国库，往返约2至5个月；信件可能遗失或被拒，收到有效答复前战争继续。':'Peace offers cost '+inquiryCost(state,state.player)+' treasury and take about 2–5 months; letters may be lost or rejected, and war continues until a valid reply arrives.'}</p>${knownDiplomaticTargets(state,state.player,PLAYABLE).map(id=>{const war=isWar(state,state.player,id),allied=isAllied(state,state.player,id),rel=relation(state,state.player,id),nonAggression=!!knownAgreement(state,state.player,id,'non_aggression'),neutrality=neutralityBlocksWar(state,state.player,id);return `<div class="diplomatic-country"><span class="identity-inline">${factionMark(id)}<b>${labelFaction(id)}</b></span> · ${t('relations')} ${rel} ${allied?' · '+t('allied'):''}${war?' · '+t('atWar'):''}<button class="action" data-dip="${id}" data-act="${war?'peace':'war'}" ${allied||!war&&(nonAggression||neutrality)?'disabled':''} title="${!war&&neutrality?(lang==='zh'?'中立承诺仍有效；须先在政府界面终止承诺。':'A neutrality commitment is active; end it in Government first.'):!war&&nonAggression?(lang==='zh'?'互不侵犯条约仍有效；须先终止条约。':'A non-aggression pact is active; end it before declaring war.'):''}">${war?(lang==='zh'?'寄出议和书信 · '+inquiryCost(state,state.player)+'国库':'Send peace offer · '+inquiryCost(state,state.player)+' treasury'):t('declare')}</button><button class="action" data-dip="${id}" data-act="improve" ${war?'disabled':''}>${t('improve')}</button><button class="action" data-dip="${id}" data-act="${allied?'break':'alliance'}" ${!allied&&war?'disabled':''}>${allied?t('breakAlliance'):(lang==='zh'?'寄出结盟书信 · 2国库':'Send alliance proposal · 2 treasury')}</button></div>`}).join('')}</div><div class="rule-block"><h3>${t('tax')}</h3><div class="segmented">${['low','normal','high'].map(level=>`<button data-tax="${level}" class="${state.factions[state.player].tax===level?'active':''}">${t(level)}</button>`).join('')}</div><p>${t('taxText')}</p><div class="tax-projection"><p>${lang==='zh'?'未来三个月税收与平均忠诚度预测':'THREE-MONTH TAX AND LOYALTY OUTLOOK'}</p>${['low','normal','high'].map(level=>{const rows=projectTaxPath(state,state.player,level,3);return `<div class="tax-row"><strong>${t(level)}</strong><span>${rows.map(x=>`${lang==='zh'?'第':'M'}${x.month}${lang==='zh'?'月':''}: ${x.treasury>=0?'+':''}${x.treasury}¤ / ${x.loyalty}%`).join(' · ')}</span></div>`}).join('')}<small>${lang==='zh'?'假定战区、军队和政策不变；战争与事件会改变结果。':'Assumes unchanged theaters, armies and policies; war and events may alter the result.'}</small></div></div><div class="rule-block"><h3>${t('revolt')}</h3><p>${t('revoltText')}</p></div>`;
  if(tab==='chronicle')return `<div class="panel-heading"><span class="eyebrow">ANNALES</span><h2>${t('log')}</h2></div><div id="chronicle-root"></div>`;
  if(tab==='legacy'){const saved=archives();return `<div class="panel-heading"><span class="eyebrow">MEMORIA ROMAE</span><h2>${t('legacy')}</h2></div>${pathHonours(earnedPaths(state))}${(state.defeat||state.victory||state.peacefulVictory)&&!state.world.dynasties?.finalized?epitaph(state,fieldHistory(state),lang==='zh',esc):''}<p class="hint">${lang==='zh'?'战役结束前不展示隐藏功绩。胜利或失败结算后、解决继承危机，或连续12个月无战争并保持至少55稳定度、40合法性、非负国库和粮食后，可以封存本次历程。':'Hidden achievements remain concealed until campaign finalization. You may archive after victory or defeat, resolution of the succession crisis, or 12 consecutive months without war while maintaining 55 stability, 40 legitimacy, and nonnegative treasury and food.'}</p>${!canFinalizeCampaign(state)?`<p>${lang==='zh'?'持续和平与稳定':'Consecutive stable peace'}: ${state.world.peacefulSettlementMonths||0}/12 ${lang==='zh'?'个月':'months'}</p>`:''}${canFinalizeCampaign(state)&&!state.world.dynasties?.finalized?`<button id="finalize-campaign" class="action primary">${lang==='zh'?'封存本次战役':'FINALIZE THIS CAMPAIGN'}</button>`:''}${state.world.dynasties?.finalized?`<p>${lang==='zh'?'本次战役已封存。':'This campaign has been archived.'}</p>`:''}<div class="legacy-entries">${saved.map(a=>`<article class="legacy-entry"><h3>${esc(a.faction)} · ${campaignYear(a.year)}</h3><p>${a.defeat?(lang==='zh'?'战败':'Defeat'):(a.victory?(lang==='zh'?'胜利':'Victory'):(lang==='zh'?'和解／继承':'Settlement / succession'))} · ${lang==='zh'?'家族':'Families'} ${a.families.length} · ${lang==='zh'?'婚姻':'Marriages'} ${a.marriages.length} · ${lang==='zh'?'继承事件':'Successions'} ${a.crises.length}</p>${pathHonours(a.pathWins)}${epitaph(state,a.fieldHistory,lang==='zh',esc)}<details><summary>${lang==='zh'?'查看世代记录':'View generational record'}</summary>${a.rulers.map(r=>`<p>${r.month}/${campaignYear(r.year)} · ${esc(r.names.map(n=>n?.[lang==='zh'?1:0]).join('、')|| (lang==='zh'?'职位空缺':'Vacant'))}</p>`).join('')}${a.families.map(f=>`<p>${esc(f.name?.[lang==='zh'?1:0])}: ${esc(f.members.map(m=>m.name?.[lang==='zh'?1:0]).join('、'))}</p>`).join('')}</details></article>`).join('')}</div>`}
  if(tab==='sources')return `<div class="panel-heading"><span class="eyebrow">FONTES</span><h2>${t('sourceTitle')}</h2></div><p class="source-note">${t('sourceNote')}</p><div class="source-list">${SOURCES.map(s=>`<a href="${s.url}" target="_blank" rel="noopener noreferrer"><span>${esc(s.title)}</span><small>${t('open')}</small></a>`).join('')}</div>`;
  return `<div class="panel-heading"><span class="eyebrow">PROVINCIA</span><h2>${r?t('selected'):t('select')}</h2></div>${r?`<div class="region-title"><div class="campaign-identity">${factionMark(owner,'banner',state)}</div><div><h3>${esc(n(r.name))}</h3><small>${esc(r.city)}</small></div></div><dl class="detail-list"><div><dt>${t('owner')}</dt><dd>${esc(FACTIONS[owner]?labelFaction(owner):(lang==='zh'?'未知':'Unknown'))}${control&&!control.own?' · '+(lang==='zh'?'报告于 ':'reported ')+control.month+'/'+campaignYear(control.year):''}</dd></div><div><dt>${t('terrain')}</dt><dd>${t('terrainNames')[r.terrain]}</dd></div><div><dt>${t('supply')}</dt><dd>${r.owner===state.player?r.supply+',000':unknown}</dd></div><div><dt>${t('loyalty')}</dt><dd>${r.owner===state.player?r.loyalty+'%':(lang==='zh'?'未知':'Unknown')}</dd></div><div><dt>${t('fort')}</dt><dd>${esc(fortText)}</dd></div></dl><button class="action" id="recruit" ${recruitProblem(r)?'disabled':''} title="${esc(recruitProblem(r)||t('recruit'))}">${esc(recruitLabel(r))}</button>${recruitProblem(r)?`<p class="hint recruit-reason">${esc(recruitProblem(r))}</p>`:''}`:''}<div id="command-zone"><div class="separator"></div><span class="eyebrow">EXERCITVS</span><h3 class="section-title">${t('army')}</h3>${a?`<div class="selected-army"><span class="identity-inline">${factionMark(a.owner,'insignia',state)}<b>${esc(n(a.name))}</b></span>${a.owner===state.player?`<small>${esc(n(a.commander))}</small><small>${fmt(a.men)} ${t('men')} · ${a.morale} ${t('morale')}</small><small>${esc(status(a))}${a.victories?' · ★ '+a.victories:''}</small>`:`<small>${lang==='zh'?`上次报告：${campaignYear(a.year,'zh')}${a.month}月；当前位置、兵力和状态未知。`:`Last reported ${a.month}/${campaignYear(a.year)}; current location, strength and status unknown.`}</small>${CHARACTER_CATALOG[a.commanderId]?`<small>${lang==='zh'?'上次报告的指挥官':'Reported commander'}: ${esc(n(visiblePersonName(state,state.player,a.commanderId)))} · ${lang==='zh'?'可能过时':'may be outdated'}</small>`:''}`}</div><button class="action primary" id="order" ${!ready(a)?'disabled':''}>${ordering?t('cancel'):t('order')}</button>${a.owner===state.player&&a.siege?siegeControls(a):''}${fieldControls(state,a,lang)}${rationPanel(state,a,lang)}${ordering?`<p class="order-note">${t('target')}</p>`:''}`:`<p class="hint">${t('noArmy')}</p>`}</div>`;
}

function resourceForecast(){const p=forecastEconomy(state),signed=n=>(n>=0?'+':'')+fmt(n);return `<details class="resource-forecast"><summary>${lang==='zh'?'预计下月收支':'NEXT MONTH BASELINE'} · ${lang==='zh'?'国库':'Treasury'} ${signed(p.treasury)} · ${lang==='zh'?'粮食':'Food'} ${signed(p.food)} · ${lang==='zh'?'兵源':'Manpower'} ${signed(p.manpower)}</summary><p>${lang==='zh'?'按当前战区、驻军、税率及政策计算；战斗、叛乱、建设和外交可能改变结果。':'Based on current theaters, troops, tax and policies. Battles, unrest, construction and diplomacy can change the result.'}</p></details>`}
function territoryLossAlert(){
 const losses=recentPlayerTerritoryLosses(state);
 if(!losses.length)return '';
 return `<div class="territory-loss-alert" role="status"><strong>${lang==='zh'?'失地警报':'TERRITORY LOST'}</strong>${losses.map(e=>`<button type="button" data-loss-region="${esc(e.region)}">${esc(e.place?.[lang==='zh'?1:0]||e.region)} · ${esc(FACTIONS[e.current]?.short?.[lang==='zh'?1:0]||(lang==='zh'?'控制方未知':'controller unknown'))}</button>`).join('')}<small>${lang==='zh'?'点击战区查看；外国控制报告可能过时。':'Select a theater to respond; foreign control reports may be outdated.'}</small></div>`;
}
function pathHonours(wins){
 if(!Array.isArray(wins))return '';
 return wins.filter(a=>a&&Number.isInteger(a.path)&&pathTitles[a.path]).map(a=>
  `<p class="path-honour">✦ ${pathTitles[a.path].split('|')[lang==='zh'?0:1]} · ${esc(a.month)}/${esc(campaignYear(a.year))}</p>`).join('');
}
function victoryProgress(){if(localCampaignCity(state)){const c=state.localCampaign;return `<div class="victory-progress"><b>${lang==='zh'?'城邦自治':'CITY AUTONOMY'}</b><span>${c.survived}/24 ${lang==='zh'?'个月':'months'} · ${c.tradeCompleted} ${lang==='zh'?'次交易':'trades'}</span><small>${state.defeat?(lang==='zh'?'城邦失去自治。':'The city lost its autonomy.'):state.victory?(lang==='zh'?'自治目标达成；仍可继续。':'Autonomy secured; play may continue.'):(lang==='zh'?'守住城邦，达成真实贸易。':'Hold the city and complete a real trade.')}</small></div>`}if(!['caesar','senate'].includes(state.player))return '';if(state.defeat||state.victory||state.peacefulVictory){const review=lang==='zh'?'查看战役结局':'REVIEW CAMPAIGN';const heading=state.defeat?(lang==='zh'?'战役失败':'CAMPAIGN DEFEAT'):state.victory?(lang==='zh'?'胜利已确认':'VICTORY CONFIRMED'):(lang==='zh'?'和平和解达成':'PEACEFUL SETTLEMENT');const note=state.defeat?(lang==='zh'?'本局结束；可查看并封存战役。':'This run has ended. Review and archive the campaign.'):(lang==='zh'?'时间已在结局达成时暂停。可以封存本局，也可继续游玩。':'Time pauses when the outcome is confirmed. Archive this run or continue playing.');return `<div class="victory-progress outcome ${state.defeat?'defeat':''}" role="status"><b>${heading}</b><span>${state.front?.fieldPeace?(lang==='zh'?'前线议降获接受，双方停战。':'Field terms accepted. Both armies stand down.'):state.front?.chamber?.ratified?(lang==='zh'?'统帅权由大会表决确定，双方各自保留属地。':'The assembly settled command. Both factions retain their provinces.'):note}</span><button id="review-outcome" type="button">${review}</button></div>`}const notice=state.world?.romanDefeatNotice?.remaining;if(notice)return `<div class="victory-progress defeat-warning"><b>${lang==='zh'?'军队覆灭警告':'NO FIELD ARMY'}</b><span>${lang==='zh'?`需在 ${notice} 个月内重建军队。`:`Raise a new army within ${notice} month(s).`}</span></div>`;const enemy=state.player==='caesar'?'senate':'caesar',territories=state.regions.filter(r=>r.owner===enemy).length,armies=state.armies.filter(a=>a.owner===enemy&&a.men>0).length,courier=state.world?.romanVictoryNotice?.remaining;return `<div class="victory-progress" aria-live="polite"><b>${lang==='zh'?'内战目标':'CIVIL WAR'}</b><span>${lang==='zh'?`敌方战区 ${territories} · 野战军 ${armies}`:`Enemy theaters ${territories} · field armies ${armies}`}</span><small>${state.victory?(lang==='zh'?'信使已确认胜利；可以继续战役。':'Victory confirmed; campaign may continue.'):state.front&&courier?(lang==='zh'?`敌军已失去野战能力，尚有 ${courier} 个月可重建。可在军务办理换俘、救治和复员。`:`Enemy field forces broken. ${courier} months to rebuild. Open Field for recovery and prisoner exchange.`):state.front?.chamber?.candidate?(lang==='zh'?'统帅权表决在即，争夺罗马或中断意大利驻防！':'Command vote pending. Contest Rome or break the Italian garrison!'):state.front?(lang==='zh'?'击溃敌军或在军务中争取统帅权。':'Break the opposing armies or pursue command in Field.'):territories||armies?(lang==='zh'?'需消灭敌方全部战区和野战军。阶段目标不等于内战目标。':'Eliminate all enemy theaters and field armies. Milestones are not final victory.'):courier?(lang==='zh'?`信使确认尚需 ${courier} 个月。`:`Courier confirmation in ${courier} month(s).`):(lang==='zh'?'等待信使确认，约三个月。':'Await courier confirmation, about three months.')}</small></div>`}
function revealSeat(id){
 if(state.player!=='han'||!id)return;
 const [x,y]=mapPoint(id);
 // The inspector covers the eastern part of the map. A place can lie
 // inside the SVG viewport but still be entirely behind the open panel.
 if(panelOpen&&contextById.has(id)&&innerWidth>1100&&x>view[0]+view[2]*.69){
  view=[Math.max(0,Math.min(mapWorldW()-view[2],x-view[2]*.44)),
        Math.max(0,Math.min(MAP_H-view[3],y-view[3]/2)),view[2],view[3]];
  return;
 }
 if(x<view[0]+view[2]*.12||x>view[0]+view[2]*.9||y<view[1]+view[3]*.16||y>view[1]+view[3]*.85){
  view=hanSeat(id)?initialView():[Math.max(0,x-420),Math.max(0,Math.min(230,y-210)),640,420];
 }
}
function navigateExperience(kind,id){
 if(kind==='army'||kind==='supply'){const a=state.armies.find(x=>x.id===id&&x.owner===state.player)||state.armies.find(x=>x.owner===state.player&&x.men>0);if(a){selectedArmy=a.id;selectedRegion=a.region;tab='map';panelOpen=true}}
 else if(kind==='region'){if(state.regions.some(r=>r.id===id&&r.owner===state.player)){selectedRegion=id;tab='map';panelOpen=true}}
 else if(kind==='mail'||kind==='reply'){pauseForDialog();mailOpen=true;selectedMail=receivedMail(state).find(m=>m.id===id)?.id||receivedMail(state).find(m=>!m.archived)?.id||null;if(selectedMail)markRead(state,selectedMail)}
 else if(['focus','government','military','chronicle'].includes(kind)){tab=kind;panelOpen=true;if(kind==='focus'&&id)openFocusProject(state,id);}
 else if(kind==='map'){tab='map';panelOpen=true}
 else if(kind==='direction'){render();document.querySelector('#campaign-progress')?.click();return}
 else if(kind==='time'||kind==='advance'){render();document.querySelector('#step')?.focus();return}
 if(tab==='map')revealSeat(selectedRegion);
 render();
}
// Draft orders are UI state only. Revalidate the whole column before charging anyone.
let column=[],doctrine='line',destination='',draftState,fieldPace='normal';
function ready(a){return !state.defeat&&a&&a.owner===state.player&&a.men>0&&!a.move&&!a.siege&&!a.reorg}
let openingTarget=null;
function endDraft(){fieldPace='normal';openingTarget=null;doctrine='line';ordering=false;column=[];destination='';draftState=null}
function beginDraft(id,to=''){
 const a=army(state,id);
 if(!ready(a))return;
 if(state.experience?.guide?.step===0&&region(state,a.region)?.owner===state.player)recordExperience(state,'territory',a.region);
 if(state.experience?.guide?.step===1)recordExperience(state,'army',a.id);
 stop();clearTimeout(toastTimer);toast='';selectedArmy=id;selectedRegion=a.region;tab='map';panelOpen=false;
 draftState=state;column=[id];destination='';ordering=true;
 openingTarget=null;
 if(to&&columnQuote(to).ok){destination=to;openingTarget=to}
 const [x,y]=mapPoint(a.region);
 view=state.player==='han'&&hanSeat(a.region)?initialView():[Math.max(0,Math.min(mapWorldW()-view[2],x-view[2]/2)),Math.max(0,Math.min(MAP_H-view[3],y-view[3]*.43)),view[2],view[3]];
 render();
}
function columnQuote(to){
 const lead=army(state,selectedArmy);
 if(!ordering||draftState!==state||!ready(lead)||!column.includes(selectedArmy))return {reason:'unavailable'};
 let gold=0,food=0,months=0,first=Infinity,men=0,rations=0;
 for(const id of column){
  const a=army(state,id);
  if(!ready(a)||a.region!==lead.region)return {reason:'unavailable'};
  const q=previewMarch(state,id,to,{pace:fieldPace});
  if(!q.ok)return q;
  gold+=(q.sea?q.seaCost:0)+q.frontierCost.treasury;
  food+=q.frontierCost.food;
  months=Math.max(months,q.months);first=Math.min(first,q.months);men+=a.men;rations+=q.provisionCost;
 }
 const f=state.factions[state.player];
 if(gold>f.treasury&&gold)return {reason:'transport'};
 if(food>f.food&&food)return {reason:'supply'};
 return {ok:true,gold,food,months,first,men,rations};
}
function routesFor(a){
 return adjacent(a.region).filter(e=>columnQuote(e.to).ok).map(e=>e.to);
}
function marchRisk(units,q,read,flank){
 if(reportedControl(state,state.player,destination)?.owner===state.player)return '';
 return risk(state,units,q,region(state,destination),doctrine,read,flank,
  reportedFortification(state,state.player,destination),reportedArmies(state,state.player),lang==='zh');
}
function marchDock(a,destinations,read=null,forecast=null){
 const z=lang==='zh',here=ownArmies().filter(b=>b.region===a.region&&b.men>0&&!b.move);
 const men=here.reduce((v,b)=>v+(column.includes(b.id)?b.men:0),0),total=here.reduce((v,b)=>v+b.men,0);
 const q=destination&&columnQuote(destination);
 const allied=q?.ok&&ownArmies().find(b=>b.region!==a.region&&b.move?.to===destination&&!b.move.paused);
 const flank=allied&&column.some(id=>previewMarch(state,id,destination,{pace:fieldPace}).months===allied.move.remaining);
 const assembly=state.front&&['caesar','senate'].includes(state.player)&&romanAssembly(state,state.player);
 const defeats=destination&&state.battles?.length&&recentSetback(state,state.player,destination);
 const leaving=assembly?.active&&assembly.held&&!romanAssembly(state,state.player,column).army;
 return `<section class="field-orders">
 <div><b>${esc(n(region(state,a.region).name))}</b> → <strong>${fmt(men)}</strong> · ${z?'留守':'Stay'} ${fmt(total-men)}
 <select id="march-pace" aria-label="${z?'行军速度':'March pace'}">${['normal','forced','cautious'].map((p,i)=>`<option value="${p}" ${fieldPace===p?'selected':''}>${z?['常速','强行军','谨慎'][i]:p}</option>`).join('')}</select>
 <button id="cancel-march">${t('cancel')}</button></div>
 <div class="force-meter"><i style="width:${100*men/total}%"></i></div>
 <div class="field-row forces">${here.map(b=>`<button data-column="${esc(b.id)}" aria-pressed="${column.includes(b.id)}" ${!ready(b)||b.id===selectedArmy?'disabled':''}>${column.includes(b.id)?'✓':ready(b)?'＋':'×'} ${esc(n(b.name))} · ${fmt(b.men)}</button>`).join('')}</div>
 <div class="battle-options">${[['line',z?'稳步推进':'Hold line','—'],['charge',z?'强攻':'Charge',z?'战力 +12% · 伤亡 +25%':'+12% power · +25% losses'],['cover',z?'盾阵':'Shields',z?'战力 −8% · 伤亡 −20%':'−8% power · −20% losses'],['reserve',z?'预备队':'Reserve',z?'战力 −6% · 败退伤亡 −35%':'−6% power · retreat losses −35%'],...(here.some(b=>column.includes(b.id)&&b.mounted>0)?[['ride',z?'骑兵突袭':'Ride',z?'平原 +18% · 他处 −9% · 伤亡 +18%':'Plain +18% · else −9% · losses +18%']]:[])].map(([key,name,price])=>`<button data-doctrine="${key}" aria-pressed="${key===doctrine}">${name}<small>${price}</small></button>`).join('')}</div>
 <div class="field-row"><select aria-label="${t('chooseDestination')}" id="march-destination"><option value="">${t('chooseDestination')}</option>${destinations.map(r=>{const p=columnQuote(r.id);return `<option value="${r.id}" ${destination===r.id?'selected':''} ${p.ok?'':'disabled'}>${esc(n(r.name))} · ${p.ok?p.months+(z?'月':' mo'):esc(marchReason(p.reason,lang))}</option>`}).join('')}</select>
 <button class="seal" id="confirm-column" ${q?.ok?'':'disabled'}>${z?'确认出发':'March'} →</button></div>
 ${q?.ok?`<div>${q.first===q.months?'':q.first+'–'}${q.months} ${z?'个月':'mo'} · ${z?'路粮':'Rations'} ${q.rations} · ${z?'国库':'Treasury'} ${q.gold?'−'+q.gold:'0'} · ${z?'粮仓':'Food'} ${q.food?'−'+q.food:'0'}</div>`:''}
 ${q?.ok&&forecast?forecast(here.filter(b=>column.includes(b.id)),q,read,flank):''}
 ${read?`<div class="station">${z?'敌方已熟悉你的':'Enemy expects '}${read==='charge'?(z?'强攻':'a charge'):(z?'盾阵':'shields')} · ${z?'换阵或夹击可破':'Switch or flank'}</div>`:''}
 ${allied?`<div class="station">${esc(n(allied.name))} · ${allied.move.remaining}${z?'月':' mo'} · ${flank?(z?'预计夹击 +12% · 混合战术按稳步推进':'Flank +12% · mixed tactics hold line'):(z?'错峰抵达，无法夹击':'Staggered arrival · no flank')}</div>`:''}
 ${defeats?`<strong data-setback>${z?'近半年在此进攻失利 '+defeats+' 次。可先整编，或从另一条路夹击。':defeats+' recent failed attacks here. Regroup or approach from two roads.'}</strong>`:''}
 ${leaving?`<strong data-vote-risk>${z?'⚠ 会中断议会资格。意大利须留一支至少 1,800 人、士气 40 的驻军。':'⚠ Assembly at risk. Keep one Italian garrison of 1,800 at 40 morale.'} (${assembly.votes})</strong>`:''}
 ${! (total-men)?`<strong>${z?'⚠ 无留守部队':'⚠ No troops left behind'}</strong>`:''}
 ${here.some(b=>column.includes(b.id)&&['active','paused'].includes(b.expedition?.status))?`<strong>${z?'⚠ 将取消原远征令':'⚠ Replaces expedition orders'}</strong>`:''}</section>`;
}
function routeArt(a){
 const [x,y]=mapPoint(a.region);
 return '<g pointer-events="none" class="march-preview">'+routesFor(a).map(id=>{
 const [u,v]=mapPoint(id),active=id===destination,color=active?'#ffda79':'#b8f1dc';
 return `<path d="M${x} ${y} L${u} ${v}" stroke="#172624" stroke-width="5" opacity=".8"/><path d="M${x} ${y} L${u} ${v}" stroke="${color}" stroke-width="${active?3:2}" stroke-dasharray="${active?'none':'6 4'}"/><g class="route-target" data-route-stop="${esc(id)}" role="button" tabindex="0" pointer-events="all" aria-label="${esc(n(region(state,id).name))}" transform="translate(${u} ${v})"><title>${esc(n(region(state,id).name))}</title><circle r="13" fill="transparent"/><circle r="${active?10:8}" fill="#15282a" stroke="${color}" stroke-width="2.5"/><path d="M-4 0h8M0 -4v8" stroke="${color}" stroke-width="2"/></g>`;
 }).join('')+'</g>';
}
function issueColumn(){
 const to=destination,q=columnQuote(to);
 if(!q.ok)return flash(marchReason(q.reason,lang));
 for(const id of column){
  const result=moveArmy(state,id,to,{pace:fieldPace});
  if(result.ok&&army(state,id)?.move)army(state,id).move.tactic=doctrine;
  if(!result.ok){endDraft();return flash(marchReason(result.reason,lang))}
 }
 // A confirmed route already shows the column's ration cost. Keep the
 // inspection lesson available without ever demanding a second march.
 const guide=state.experience?.guide;
 if(guide?.running&&!guide.paused&&guide.step===2)guide.pendingMarch={id:selectedArmy,to};
 if(openingTarget===to&&!state.living?.opening){const w=joinLiving(state);if(w)w.opening='march'}
 endDraft();selectedRegion=to;panelOpen=false;tab='map';
 recordExperience(state,'order',to);analytics.track('army_order_issued');
 flash(fmt(q.men)+' → '+n(region(state,to).name));
}

function render(){if(ordering&&(draftState!==state||tab!=='map'||setupOpen||playing||!ready(army(state,selectedArmy))||!column.includes(selectedArmy)))endDraft();const oldSetup=document.querySelector('.setup-panel'),setupFocusId=setupOpen&&oldSetup?.contains(document.activeElement)?document.activeElement.id:'';if(setupOpen){const advanced=document.querySelector('.setup-advanced');if(advanced)setupAdvancedOpen=advanced.open}syncChronicleDispatches(state);
  analytics.setGameRunning(!setupOpen&&!state.defeat);
  analytics.setContext({campaign:state.scenario||'roman',civilization:state.player,difficulty:state.difficulty||chosenDifficulty,tutorial_state:state.experience?.guide?.running?'running':state.experience?.guide?.skipped?'skipped':'completed'});
  const guideStatus=state.experience?.guide?.running?'running':state.experience?.guide?.skipped?'skipped':'completed';
  if(lastTutorialState==='running'&&guideStatus!=='running')analytics.track(guideStatus==='skipped'?'tutorial_skipped':'tutorial_completed',{}, {humanAction:false});
  lastTutorialState=guideStatus;
  const f=state.factions[state.player],strength=ownArmies().reduce((n,a)=>n+a.men,0);
  document.documentElement.lang=lang==='zh'?'zh-CN':'en';
  document.getElementById('app').innerHTML=`<header class="top"><div class="brand"><span class="laurel">${uiIcon('laurel')||'✦'}</span><div><h1>SPQR</h1><small>CAN YOU SAVE ROME?</small></div></div><div class="campaign-name"><b>${state.player==='han'?(lang==='zh'?'公元前49年 · 西汉':'49 BCE · Western Han'):t('campaign')}</b><small>${state.player==='han'?(lang==='zh'?'关中与河西':'Guanzhong and Hexi'):t('subtitle')}</small></div><div class="top-stats">${stat('treasury',fmt(f.treasury)+' ¤')}${stat('food',fmt(f.food))}${stat('manpower',fmt(f.manpower))}${stat('stability',f.stability+'%')}${stat('legitimacy',f.legitimacy+'%')}${stat('strength',fmt(strength))}</div><button id="lang" class="language">${lang==='en'?'中文':'EN'}</button></header><div class="shell"><aside class="rail"><div class="rail-label">SENATVS POPVLVSQVE ROMANVS</div>${(localCampaignCity(state)?[['map','▣'],['military','⚔'],['government','§'],...(hanWorld(state)?[['east','東']]:[]),['chronicle','≡'],['sources','¶']]:[['map','▣'],['military','⚔'],...IMPERIUM_TABS,['government','§'],['chessboard','◇'],...(hanWorld(state)?[['east','東']]:[]),['chronicle','≡'],['legacy','◈'],['sources','¶']]).map(([id,icon])=>`<button data-tab="${id}" class="rail-item ${tab===id?'active':''}" ${tab===id?'aria-current="page"':''}><span>${hasUiIcon(id)?uiIcon(id):icon}</span><b class="rail-text">${t(id)}</b></button>`).join('')}<div class="rail-foot">M·I<br>XLIX A.C.N.</div></aside><main><div class="map-toolbar"><div><span class="eyebrow">${t('historical')}</span><h2>${date()}</h2></div><div class="controls">${state.paths?.nations[state.player]?`<button id="imm-open">♜ ${lang==='zh'?'四条胜路':'Victory'}${clockBadge(state,lang==='zh')}</button>`:''}<button id="open-atlas">${lang==='zh'?'地形地图（推荐）':'TERRAIN ATLAS (RECOMMENDED)'}</button><button id="new">${t('new')}</button><button id="save">${t('save')}</button><button id="load">${t('load')}</button><span class="control-sep"></span><button id="speed" title="${t('speed')}">×${speed}</button><button id="play" class="play" ${state.defeat?'disabled':''}>${playing?t('pause'):t('play')}</button><button id="step" class="step" ${state.defeat?'disabled':''}>+1 ${t('month')}</button></div></div>${territoryLossAlert()}${victoryProgress()}${resourceForecast()}${state.difficulty==='travel'?`<section class="feather-panel" aria-label="${lang==='zh'?'羽毛的建议':'Feather advice'}"><strong>${lang==='zh'?'羽毛 · 本月建议':'FEATHER · THIS MONTH'}</strong><ol>${featherAdvice(state,lang,forecastEconomy(state)).map(tip=>`<li>${esc(tip)}</li>`).join('')}</ol></section>`:''}<div class="map-wrap">${mapSvg()}${pathLayer!==null?`<button id="imm-legend">${pathModes[pathLayer].split('|')[lang==='zh'?0:1]}　${pathLayer===5&&!state.paths.units.some(u=>u.owner===state.player)?(lang==='zh'?'尚无己方教士':'No clergy yet'):''} ×</button>`:''}<div class="map-hint">${lang==='zh'?'选军旗 → 点箭头 → 选目的地 → 确认':'Select banner → Arrow → Destination → March'}</div></div><div class="map-footer"><div class="legend"><span>${t('legend')}</span>${Object.entries(FACTIONS).slice(0,3).map(([id,v])=>`<i style="background:${v.color}"></i>${esc(labelFaction(id))}`).join('')}</div><div>${t('schematic')}</div></div></main><aside class="inspector">${panel()}</aside></div>${state.victory?`<div class="victory">${localCampaignCity(state)?(lang==='zh'?'城邦自治达成 · 战役仍可继续':'City autonomy secured · the campaign continues'):['caesar','senate'].includes(state.player)?t('victory'):(lang==='zh'?'战役胜利 · 仍可继续':'Campaign victory · play may continue')}</div>`:state.peacefulVictory?`<div class="victory">${lang==='zh'?'和平和解达成 · 战役仍可继续':'Peaceful settlement achieved · the campaign continues'}</div>`:''}${toast?`<div class="toast">${esc(toast)}</div>`:''}`;
  bindLocalCouncil(document.querySelector('.inspector'),state,render);
  if(localCampaignCity(state)){const place=mapPoint(localCampaignCity(state).theater);document.querySelector('#map-svg')?.insertAdjacentHTML('beforeend',`<g class="local-capital" transform="translate(${place[0]} ${place[1]})"><circle r="12" fill="#d3ad67" stroke="#201a16" stroke-width="3"/><text y="-17" text-anchor="middle" fill="#f9e3ac" font-size="12">${esc(n(localCampaignCity(state).name))}</text></g>`)}
  if(focusedMailEvent){const e=state.mail?.events?.find(x=>x.id===focusedMailEvent);if(e){const v=state.mail.venues?.[e.venueId],name=v?.name?.[lang==='zh'?1:0]||n(state.regions.find(r=>r.id===e.venue)?.name)||e.venue,host=n(CHARACTER_CATALOG[e.hostId]?.name),eventYear=Math.floor((e.date-1)/12),eventMonth=e.date-eventYear*12,person=state.world.characters[e.participantId],journey=person?.travel,remaining=journey?journey.remaining+journey.legs.slice(1).reduce((n,leg)=>n+leg.months,0):0,feasible=person?.location===e.venue&&!journey||journey?.destination===e.venue&&remaining<e.date-(state.year*12+state.month);document.querySelector('.map-wrap')?.insertAdjacentHTML('beforeend',`<section class="map-event-card"><b>${esc(name)}</b><span>${esc(host)} · ${esc(e.status)} · ${esc(campaignDate(eventMonth,eventYear,lang))} · ${esc(e.day||15)}</span><span>${feasible?(lang==='zh'?'可按当前行程赴宴。':'Current itinerary can reach the gathering.'):(lang==='zh'?'当前行程无法保证赴宴，请检查人物旅行与健康。':'Current itinerary cannot assure attendance; inspect travel and health.')}</span><button id="return-mail">${lang==='zh'?'返回来信':'Return to letter'}</button></section>`)}}
  if(focusedMailLocation&&!focusedMailEvent){const m=state.mail?.messages?.find(x=>x.id===selectedMail),r=state.regions.find(x=>x.id===focusedMailLocation);if(m&&r)document.querySelector('.map-wrap')?.insertAdjacentHTML('beforeend',`<section class="map-event-card"><b>${esc(n(m.subject))}</b><span>${esc(n(r.name))} · ${esc(m.created.month)}/${esc(Math.abs(m.created.year))} ${m.created.year<0?'BCE':'CE'}</span><button id="return-mail">${lang==='zh'?'返回来信':'Return to letter'}</button></section>`)}
  document.querySelector('header.top').insertAdjacentHTML('beforeend',`<button id="mail-open" class="mail-icon" type="button" aria-label="${lang==='zh'?'打开帝国来信':'Open Imperial Mailbox'}" title="${lang==='zh'?'帝国来信':'Imperial Mailbox'}">${uiIcon('mail')||'✉'}${unreadCount(state)?`<span class="mail-dot" aria-label="${unreadCount(state)} ${lang==='zh'?'封未读':'unread'}">${unreadCount(state)}</span>`:''}</button>`);
  const a=army(state,selectedArmy),destinations=ordering&&a?adjacent(a.region).map(x=>region(state,x.to)):[];
  if(tab==='map'&&a?.owner===state.player&&a.region===selectedRegion){
    const zone=document.querySelector('#command-zone'),title=document.querySelector('.inspector .region-title');
    if(zone&&a.owner===state.player)zone.querySelector('.selected-army')?.insertAdjacentHTML('afterend',honours(serviceRecord(state,a.id),lang==='zh',id=>esc(n(region(state,id)?.name)),campaignDate));
    if(zone&&title){zone.classList.add('command-first');title.after(zone)}
  }
  if(!ordering&&ready(a)&&a.region===selectedRegion&&tab==='map'){
    const flag=document.querySelector('#map-svg .unit.own.selected');
    if(flag)flag.insertAdjacentHTML('afterend',`<g role="button" tabindex="0" aria-label="${esc(t('order'))}" transform="${flag.getAttribute('transform')}" data-dispatch="${esc(a.id)}" style="cursor:pointer"><title>${t('order')}</title><circle cx="26" cy="-14" r="11" fill="#172b2b" stroke="#f8d489" stroke-width="2"/><path d="M20 -14h12m-5 -5 5 5-5 5" fill="none" stroke="#f8d489" stroke-width="2.5"/></g>`);
  }
  if(tab==='map'){
   const used=new Set();
   for(const b of state.battles||[]){
    if(b.month!==state.month||b.year!==state.year||![b.attacker.owner,b.defender.owner].includes(state.player)||used.has(b.region))continue;
    used.add(b.region);
    const [x,y]=mapPoint(b.region),color=(b.attackerWins?b.attacker:b.defender).owner===state.player?'#9fffbb':'#ff7557';
    document.querySelector('#map-svg')?.insertAdjacentHTML('beforeend',`<g pointer-events="none" transform="translate(${x} ${y})"><circle class="field-pulse" r="19" fill="none" stroke="${color}" stroke-width="2"/><path d="M-7 -12l14 14M7 -12L-7 2" stroke="#372319" stroke-width="6"/><path d="M-7 -12l14 14M7 -12L-7 2" stroke="${color}" stroke-width="3"/></g>`);
   }
  }
  if(ordering&&a){
    document.querySelector('#map-svg')?.insertAdjacentHTML('beforeend',routeArt(a));
  }
  document.querySelector('.map-wrap').insertAdjacentHTML('beforeend',`<div class="map-tools">${state.player==='han'?`<button id="han-home">${lang==='zh'?'全境':'Center'}</button>`:''}<button id="political" class="${mapMode==='political'?'active':''}">${t('political')}</button><button id="terrain-map" class="${mapMode==='terrain'?'active':''}">${t('terrainMap')}</button><button id="zoom-in">+</button><button id="zoom-out">−</button></div>${!ordering&&tab==='map'&&!focusedMailLocation?lastBattleButton(state,lang,{esc,n}):''}${ordering?marchDock(a,destinations,destination&&readFormation(state,state.player,reportedControl(state,state.player,destination)?.owner),marchRisk):''}<div class="map-attribution">${state.player==='han'?(lang==='zh'?'西汉 · 战区据点与行军路线，非精确疆界':'Western Han · theater seats and march routes, not exact borders'):t('mapNote')}</div>`);
  if(tab==='chessboard'){document.querySelector('.shell').classList.add('chessboard-active');const area=document.querySelector('.map-wrap');area.classList.add('chessboard-mode');area.insertAdjacentHTML('beforeend',renderChessboard(state,lang,boardSelected,boardView))}
  if(tab==='legions'){const area=document.querySelector('.map-wrap');area.classList.add('chessboard-mode');area.insertAdjacentHTML('beforeend',designerScreen(state,lang))}
  if(tab==='plans')document.querySelector('#map-svg')?.insertAdjacentHTML('beforeend',planOverlay(state,lang));
  document.getElementById('app').insertAdjacentHTML('beforeend',focusScreen(state,lang));
  document.querySelector('.inspector').classList.toggle('closed',!panelOpen);if(tab==='legions')document.querySelector('.inspector').classList.add('closed');
  document.querySelector('.inspector').insertAdjacentHTML('afterbegin',`<button id="close-panel" class="panel-close" aria-label="${t('close')}">×</button>`);
  const guideSource=tab==='map'&&contextById.get(selectedRegion);
  if(guideSource){
   const p=guideSource;
   document.querySelector('.inspector .region-title')?.insertAdjacentHTML('afterend',
    `<details class="map-group-note" data-guide-source="${p.id}"><summary>${lang==='zh'?'虚线为位置示意，非历史疆界':'Dashed location guide · boundaries uncertain'}</summary>
    ${esc(lang==='zh'?p.zh:p.en)} · ${esc(p.places)}<br><a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">${esc(p.source)}</a></details>`);
  }
  if(tab==='map' && selectedRegion==='illyricum')document.querySelector('.inspector .region-title')?.insertAdjacentHTML('afterend',`<p class="map-group-note">${lang==='zh'?'史料说明：凯撒时代的伊利里库姆是东亚得里亚海的指挥范围，确切边界不明；游戏控制方仅为战役简化。':'Historical note: Caesar’s Illyricum was an eastern Adriatic command with no securely defined boundary; the game owner is a campaign abstraction.'}</p>`);
  if(tab==='map'){
    const selected=region(state,selectedRegion),own=selected?.owner===state.player;
    const status=own?({integrated:lang==='zh'?'已整合':'Integrated',occupied:lang==='zh'?'军事占领':'Military occupation',administered:lang==='zh'?'已设行政机构（仍为占领）':'Administered occupation',disputed:lang==='zh'?'主权争议':'Disputed'}[selected.administrativeStatus]||selected.administrativeStatus):(lang==='zh'?'未知':'Unknown');
    const legal=own?(FACTIONS[selected.legalSovereign]?labelFaction(selected.legalSovereign):selected.legalSovereign):(lang==='zh'?'未知':'Unknown');
    const occupier=own?(selected.militaryOccupier?(FACTIONS[selected.militaryOccupier]?labelFaction(selected.militaryOccupier):selected.militaryOccupier):(lang==='zh'?'无':'None')):(lang==='zh'?'未知':'Unknown');
    document.querySelector('.inspector .detail-list')?.insertAdjacentHTML('beforeend',`<div><dt>${lang==='zh'?'法理归属':'Legal sovereign'}</dt><dd>${esc(legal)}</dd></div><div><dt>${lang==='zh'?'军事占领者':'Military occupier'}</dt><dd>${esc(occupier)}</dd></div><div><dt>${lang==='zh'?'行政状态':'Administration'}</dt><dd>${esc(status)}</dd></div>`);
    if(own&&selected.administrativeStatus==='occupied'){
      const quote=administrationQuote(state,selected.id),reasons={garrison:lang==='zh'?'需要至少1000名驻军':'Requires a 1,000-person garrison',resistance:lang==='zh'?'地方忠诚低于35':'Local loyalty is below 35',resources:lang==='zh'?'需要18国库和5粮食':'Requires 18 treasury and 5 food',in_progress:lang==='zh'?'行政工程正在进行':'Administration is underway'};
      document.querySelector('.inspector .detail-list')?.insertAdjacentHTML('afterend',`<p class="hint">${lang==='zh'?'占领期间税收为正常的65%；行政整顿不会自动改变法理归属。':'Occupied theaters yield 65% of normal tax. Administration does not change legal title.'}</p>${selected.administrationProject?`<p class="hint">${lang==='zh'?'行政整顿尚需':'Administration remaining'} ${selected.administrationProject.remaining} ${lang==='zh'?'个月':'months'}</p>`:`<button class="action" id="administer-territory" ${quote.ok?'':'disabled'} title="${esc(reasons[quote.reason]||'')}">${lang==='zh'?'开始行政整顿 · 18国库 / 5粮食 / 3个月':'START ADMINISTRATION · 18 TREASURY / 5 FOOD / 3 MONTHS'}</button>`}`);
    }
  }
  if(tab==='map')document.querySelector('.inspector .panel-heading').insertAdjacentHTML('afterend',`<label class="theater-picker">${t('selectTheater')} <select id="region-choice">${(state.player==='han'?[...state.regions].sort((a,b)=>Number(hanSeat(b.id))-Number(hanSeat(a.id))):state.regions).map(r=>`<option value="${r.id}" ${r.id===selectedRegion?'selected':''}>${esc(n(r.name))}</option>`).join('')}</select></label><p class="map-group-note">${t('groupNote')}${state.player==='han'||state.eurasia?(lang==='zh'?' 青色点线可查看历史范围内的战区，不代表当前控制权。':' Select a teal dotted outline to inspect seats within a historical extent. It gives no claim to control.'):''}</p>`);
  document.querySelector('#new').textContent=t('menu');
  if(setupOpen)document.querySelector('#app').insertAdjacentHTML('beforeend',`<div class="setup-backdrop"><section class="setup-panel" role="dialog" aria-modal="true" aria-labelledby="setup-title" tabindex="-1">${setupRequired?'':`<button id="close-setup" class="panel-close" aria-label="${t('close')}">×</button>`}<button id="setup-language" type="button">${lang==='en'?'中文':'English'}</button><span class="eyebrow">SPQR · XLIX A.C.N.</span><h2 id="setup-title">${lang==='zh'?'开始或读取战役':'Start or load a campaign'}</h2><div role="status" class="setup-feedback">${toast?esc(toast):''}</div>${!localStorage.persistent?`<p class="storage-note">${lang==='zh'?'当前浏览器禁止持久存档；战役仍可游玩，但关闭页面后进度会丢失。':'Persistent saves are unavailable here. You can play, but progress will be lost when this page closes.'}</p>`:''}<div class="setup-saves">${setupRequired?'':`<button data-slot="save">${t('save')}</button>`}<button data-slot="load">${t('load')}</button></div><p>${t('warText')}</p><label>${t('chooseFaction')} <select id="faction-choice">${['caesar','senate','han'].map(id=>`<option value="${id}" ${chosenFaction===id?'selected':''}>${esc(n(FACTIONS[id].name))}</option>`).join('')}${localChoices().map(city=>`<option value="${esc(city.id)}" ${chosenFaction===city.id?'selected':''}>${city.historical?(lang==='zh'?'历史城邦 · ':'Historical city-state · '):(lang==='zh'?'架空城邦 · ':'Fictional city-state · ')}${esc(n(city.name))}</option>`).join('')}</select></label><label>${lang==='zh'?'难度':'Difficulty'} <select id="campaign-difficulty">${[['travel','旅行：丰厚资源、完整官员与羽毛全程指导','Travel: abundant resources, full staff and Feather guidance'],['beginner','新手：资源补助与提示','Beginner: starting aid and guidance'],['standard','标准','Standard'],['hard','困难：更有计划的对手','Hard: more deliberate opponents'],['expert','棋手：战略规划','Grandmaster: strategic planning']].map(([id,zh,en])=>`<option value="${id}" ${chosenDifficulty===id?'selected':''}>${lang==='zh'?zh:en}</option>`).join('')}</select></label><button id="start-campaign" class="action primary">${t('startCampaign')}</button>${setupRequired?`<button id="quick-start" type="button" class="quick-start"><strong>${lang==='zh'?'第一次玩？快速开始':'FIRST TIME? QUICK START'}</strong><small>${lang==='zh'?'凯撒 · 新手难度 · 互动教学 · 仅罗马战役':'Caesar · Beginner · hands-on guide · Roman campaign only'}</small></button>`:''}<details class="setup-advanced" ${setupAdvancedOpen?'open':''}><summary>${lang==='zh'?'其他设置（剧本与扩展）':'More options (scenario and expansions)'}</summary><div class="creator-credit"><span>${lang==='zh'?'游戏制作':'Created by'}</span><strong>Stephen Chu</strong></div><label>${lang==='zh'?'剧本':'Scenario'} <select id="scenario-choice"><option value="historical" ${chosenScenario==='historical'?'selected':''}>${lang==='zh'?'公元前49年战役':'49 BCE campaign'}</option>${[['eurasia','欧亚南道 · 罗马至西汉','Eurasia · Southern Route'],['ambitious_general','虚构雄心将领','Fictional ambitious general'],['three_state_coalition','三国联盟','Three-state coalition'],['civic_movement','宗教与公民运动','Religious and civic movement']].map(([id,zh,en])=>`<option value="${id}" ${chosenScenario===id?'selected':''}>${lang==='zh'?zh:en}</option>`).join('')}<option value="revolution" ${chosenScenario==='revolution'?'selected':''}>${lang==='zh'?'虚构地方政治危机':'Fictional provincial crisis'}</option></select></label><label><input type="checkbox" id="campaign-handicap" ${chosenHandicap?'checked':''}> ${lang==='zh'?'可选经济惩罚：困难 −10%，棋手 −20%':'Optional economic handicap: Hard −10%, Grandmaster −20%'}</label><label><input type="checkbox" id="campaign-guide" ${chosenGuide?'checked':''}> ${lang==='zh'?'开启主战役互动教学':'Start the hands-on campaign guide'}</label><p>${lang==='zh'?'教学可暂停、跳过或重播；可随时切换到地形地图。':'Pause, skip or replay lessons at any time. The terrain atlas remains available.'}</p><fieldset class="civ-expansions" style="margin:12px 0;padding:8px 10px;border:1px solid currentColor"><legend class="eyebrow">CIVILIZATION EXPANSIONS — 文明扩展</legend><label><input type="checkbox" id="campaign-mandate" ${chosenMandate?'checked':''}> MANDATE OF HEAVEN — 天命：大汉帝国</label><small style="display:block">${lang==='zh'?'汉朝、匈奴两单于、西域诸国、乌孙与康居作为NPC在东方独立运转。你仍扮演罗马；东方消息只经丝路商人辗转传来，迟到数年。':'The Han, both Xiongnu chanyus, the oasis kingdoms, the Wusun and Kangju run as NPCs in the East. You still play Rome; news of the East comes only through Silk Road merchants, years late.'}</small></fieldset>${legendSetup()}</details></section></div>`);
  if(setupOpen){document.querySelector('.setup-saves').insertAdjacentHTML('beforebegin',`<label>${lang==='zh'?'存档栏位':'Save slot'} <select id="slot-choice">${['1','2','3'].map(id=>`<option value="${id}" ${chosenSlot===id?'selected':''}>${esc(saveSlotLabel(id))}</option>`).join('')}</select></label>`);}
  if(tab==='government'&&state.world.dynasties?.scenario){const c=state.world.dynasties.scenario,people=[c.parent,c.adopted,c.son,c.general],d=state.world.dynasties;document.querySelector('.inspector').insertAdjacentHTML('beforeend',`<div class="rule-block dynasty-council"><h3>${lang==='zh'?'王朝与命运 · 继承会议':'DYNASTY & DESTINY · SUCCESSION COUNCIL'}</h3><p>${lang==='zh'?'这是游戏中的虚构事件，不是托勒密王朝史实。领袖去世后，遗嘱将私人财产留给养子，但王权仍受宫廷、将领和地方势力挑战。':'This is simulated alternate history. A private will favored the adopted heir, but rule remains contested by the court, general and provinces.'}</p><p>${lang==='zh'?'当前阶段':'Current stage'}: ${esc(lang==="zh"?({disputed:"争议中",chosen:"待裁决",war:"内战中",resolved:"已结束"}[c.stage]||c.stage):({disputed:"disputed",chosen:"pending",war:"civil war",resolved:"resolved"}[c.stage]||c.stage))} · ${lang==='zh'?'国库':'Treasury'} ${state.factions.egypt.treasury} · ${lang==='zh'?'稳定度':'Stability'} ${state.factions.egypt.stability}</p><div class="dynasty-people">${people.map(id=>{const x=state.world.characters[id];return `<button data-dynasty-person="${esc(id)}"><b>${esc(n(CHARACTER_CATALOG[id]?.name))}</b><small>${lang==='zh'?'年龄':'Age'} ${personAge(state,id)} · ${lang==='zh'?'私人财富':'Private wealth'} ${x.wealth} · ${x.alive?(lang==='zh'?'在世':'Alive'):(lang==='zh'?'已故':'Deceased')}</small></button>`}).join('')}</div>${c.stage==='disputed'?`<p>${lang==='zh'?'选择一项立场。协议可能失败，争议可能升级为真正的内战。':'Choose a position. Settlement may fail and the dispute can become a real civil war.'}</p><div class="dynasty-choices">${[['appointed','维护养子','Back adopted heir'],['rival','支持亲子','Back biological son'],['compromise','花费18国库协商','Negotiate · 18 treasury'],['institution','交由宫廷裁决','Let the court decide'],['foreign','花费10国库求外国承认','Seek foreign recognition · 10 treasury']].map(([id,zh,en])=>`<button class="action" data-dynasty-choice="${id}">${lang==='zh'?zh:en}</button>`).join('')}</div>`:''}<p class="hint">${lang==='zh'?'家族私人财富与国库分开；指定继承人和遗嘱都不自动授予王权。':'Private wealth is separate from the treasury. Neither an heir designation nor a will automatically grants rule.'}</p></div>`)}
  if(tab==='government'){
   const inspector=document.querySelector('.inspector'),heading=inspector.querySelector('.panel-heading');inspector.insertAdjacentHTML('beforeend',renderGenealogy(state,lang==='zh'));
   if(state.world.dynasties?.scenario){heading.after(inspector.querySelector('.dynasty-council'),inspector.querySelector('.genealogy'));inspector.querySelector('.rule-block:not(.dynasty-council) p').textContent=lang==='zh'?'这是虚构继承危机；真实的王位争夺会影响军队、领土和财政。':'This fictional succession crisis can change armies, territory and the treasury.'}
   else heading.after(inspector.querySelector('.feature-links'),inspector.querySelector('.genealogy'));
  }
  if(state.world.dynasties?.scenario)document.querySelector('.campaign-name b').textContent=lang==='zh'?'王朝与命运 · 架空埃及继承危机':'DYNASTY & DESTINY · FICTIONAL EGYPT';
  const outcomeZh={civil_war:'内战',civil_war_victory:'内战胜利',civil_war_defeat:'内战失败',succession:'继承',reconciliation:'和解',takeover:'夺权',clashes:'冲突'};
  if(tab==='legacy')document.querySelectorAll('.legacy-entry details').forEach((detail,index)=>{const archive=archives()[index];if(!archive)return;detail.insertAdjacentHTML('beforeend',`<p>${lang==='zh'?'婚姻':'Marriages'}: ${(archive.marriages||[]).map(m=>esc(m.names.map(n=>n?.[lang==='zh'?1:0]).join(' — '))).join(' · ')||'—'}</p><p>${lang==='zh'?'将领':'Generals'}: ${(archive.generals||[]).map(g=>`${esc(g.name?.[lang==='zh'?1:0])} (${g.battles})`).join(' · ')||'—'}</p><p>${lang==='zh'?'倒戈':'Defections'}: ${(archive.betrayals||[]).map(b=>esc(b.name?.[lang==='zh'?1:0])).join(' · ')||'—'}</p><p>${lang==='zh'?'收养继承人':'Adopted heirs'}: ${(archive.heirs||[]).map(h=>esc(h.name?.[lang==='zh'?1:0])).join(' · ')||'—'}</p><p>${lang==='zh'?'继承争议':'Succession disputes'}: ${(archive.crises||[]).map(c=>`${c.month}/${campaignYear(c.year)} · ${esc(lang==="zh"?outcomeZh[c.outcome]||c.outcome:c.outcome)}`).join(' · ')||'—'}</p>`)});
  if(tab==='legacy')document.querySelectorAll('.legacy-entry details').forEach((detail,index)=>{const archive=archives()[index];if(archive?.achievements?.length)detail.insertAdjacentHTML('beforeend',`<p>${lang==='zh'?'已获功绩':'Earned distinctions'}: ${archive.achievements.map(a=>esc(a.name?.[lang==='zh'?1:0])).join(' · ')}</p>`)});
  if(tab==='legacy')document.querySelectorAll('.legacy-entry details').forEach((detail,index)=>{
   const a=archives()[index];if(!a)return;const language=lang==='zh'?1:0;
   const rulings=(a.inheritanceCases||[]).map(x=>`${esc(x.deceasedName?.[language])}: ${esc(x.choice||x.status)}`).join(' · ')||'—';
   const envoys=(a.marriageOffers||[]).map(x=>`${esc(x.ownName?.[language])} → ${esc(x.foreignName?.[language])}: ${esc(x.status)}`).join(' · ')||'—';
   const transfers=(a.estateTransfers||[]).map(x=>`${esc(x.recipientName?.[language])}: ${x.amount} · ${esc(lang==='zh'?({pending:'等待回信',no_reply:'没有回信',delivered:'已交付',reclaimed:'已收回'}[x.status]||x.status):x.status)}`).join(' · ')||'—';
   const loans=(a.familyLoans||[]).map(x=>`${esc(x.familyName?.[language])}: ${x.principal} (${lang==='zh'?'未还':'due'} ${x.remaining})`).join(' · ')||'—';
   const regency=a.regency?`${esc(a.regency.regentName?.[language])} → ${esc(a.regency.wardName?.[language])} · ${a.regency.months} ${lang==='zh'?'个月':'months'}`:'—';
   detail.insertAdjacentHTML('beforeend',`<p>${lang==='zh'?'私人遗产裁决':'Private inheritance rulings'}: ${rulings}</p><p>${lang==='zh'?'跨境遗产（封存时）':'Cross-border estates (at finalization)'}: ${transfers}</p><p>${lang==='zh'?'婚姻使团':'Marriage envoys'}: ${envoys}</p><p>${lang==='zh'?'家族借款':'Family loans'}: ${loans}</p><p>${lang==='zh'?'摄政':'Regency'}: ${regency}</p><p>${lang==='zh'?'家族记忆':'Family memories'}: ${(a.memories||[]).length}</p><p>${lang==='zh'?'家族保证':'Family accords'}: ${(a.familyAccords||[]).map(x=>`${esc(x.contactName?.[language])} · ${esc(lang==='zh'?({pledge:'互保',wardship:'监护'}[x.kind]||x.kind):x.kind)} · ${esc(lang==='zh'?({pending:'等待中',active:'生效中',declined:'拒绝',no_reply:'无协议',broken:'破裂',expired:'届满'}[x.status]||x.status):x.status)}`).join(' · ')||'—'}</p><p>${lang==='zh'?'庇护使团':'Asylum requests'}: ${(a.asylumRequests||[]).map(x=>`${esc(x.claimantName?.[language])} · ${esc(x.status)}`).join(' · ')||'—'}</p><p>${lang==='zh'?'宪制改革':'Constitutional reforms'}: ${(a.constitutionalReforms||[]).map(x=>`${esc(x.target)} · ${x.year}`).join(' · ')||'—'}</p>`);
  });
  if(tab==='legacy')document.querySelectorAll('.legacy-entry details').forEach((detail,index)=>{const archive=archives()[index];if(!archive)return;detail.insertAdjacentHTML('beforeend',`<details><summary>${lang==='zh'?'战役大事记':'Campaign Chronicle'} · ${(archive.chronicle||[]).length}</summary>${(archive.chronicle||[]).map(e=>`<p>${esc(chronicleDate(e,lang))} · ${esc(formatChronicleEntry(e,lang))}</p>`).join('')||`<p>${lang==='zh'?'此旧档案没有编年史记录。':'This older archive has no Chronicle records.'}</p>`}</details><p>${lang==='zh'?'年度史录':'Annual reviews'}: ${(archive.annualReviews||[]).map(y=>`${campaignYear(y.year)} · ${lang==='zh'?'取得':'gained'} ${y.gained.length} · ${lang==='zh'?'失去':'lost'} ${y.lost.length} · ${lang==='zh'?'战斗':'battles'} ${y.battles.length}`).join(' / ')||'—'}</p>`)});
   if(tab==='legacy')document.querySelectorAll('.legacy-entry').forEach((entry,index)=>{
    const archive=archives()[index],aim=archive?.nationalAmbition;if(!aim)return;
    const name=AMBITIONS[aim.id]?.name?.[lang==='zh'?1:0]||aim.id;
    const chainName=type=>({cost_of_expansion:['Campaign finances','战役财政'],commander_petition:['Commander petition','将领请愿'],coalition_history:['Defensive coalition','防御联盟']}[type]||[type,type])[lang==='zh'?1:0];
    const chainStatus=status=>({active:['Ongoing','进行中'],resolved:['Recovered','已恢复'],unresolved:['Unresolved','未解决'],command_ended:['Command ended','指挥终止'],closed:['Concluded','已结束'],accepted:['Concluded','已成立'],refused:['Refused','遭拒'],lapsed:['Not concluded','未能成立'],no_reply:['No reply','未收到回信'],answered:['Answered','已答复'],unconfirmed:['Unconfirmed','未获确认']}[status]||[status,status])[lang==='zh'?1:0];
    entry.querySelector('details')?.insertAdjacentHTML('beforeend',`<p>${lang==='zh'?'国家野心':'National ambition'}: ${esc(name)} · ${lang==='zh'?'调整次数':'Changes'} ${(aim.changes||[]).length}</p><details><summary>${lang==='zh'?'因果事件链':'Causal event chains'} · ${(archive.causalChains||[]).length}</summary>${(archive.causalChains||[]).map(chain=>`<p><b>${esc(chainName(chain.type))}</b> · ${esc(chainStatus(chain.status))}${chain.characterName?` · ${esc(chain.characterName[lang==='zh'?1:0])}`:''}${chain.territoryName?` · ${esc(chain.territoryName[lang==='zh'?1:0])}`:''}<br>${(chain.events||[]).map(event=>`${esc(campaignDate(event.month,event.year,lang))} ${esc(lang==='zh'?event.zh:event.en)}`).join(' → ')}</p>`).join('')||'—'}</details>`);
   });
   document.querySelector('.map-toolbar .eyebrow').textContent=`${t('historical')} · ${labelFaction(state.player)}`;
  if(mailOpen && !setupOpen)document.querySelector('#app').insertAdjacentHTML('beforeend',mailboxHtml(state,{lang,filter:mailFilter,query:mailQuery,sort:mailSort,sender:mailSender,selected:selectedMail}));
  if(setupRequired&&setupOpen){
   let last=null;
   try{const id=localStorage.getItem('spqr-last-slot');if(['1','2','3'].includes(id)&&localStorage.getItem('spqr-save-'+id))last=id}catch{}
   titleScreen(document.querySelector('.setup-panel'),lang==='zh',last);
  }
  if(!setupOpen&&!mailOpen)mountCourts(document.querySelector('header.top'),{pathsDialog,
    s:state,zh:lang==='zh',esc,targets:knownDiplomaticTargets(state,state.player,PLAYABLE),
    name:labelFaction,person:key=>key?n(visiblePersonName(state,state.player,key)):'',
    mark:factionMark,war:id=>isWar(state,state.player,id),ally:id=>isAllied(state,state.player,id),
    relation:id=>relation(state,state.player,id),orders:courtOrders,pause:pauseForDialog,act:deal,
    offset:sealOffset,onScroll:value=>{sealOffset=value}
  });
  if(setupOpen)mountClock(lang==='zh',chosenClock,k=>chosenClock=k,chosenFaction==='massilia'||chosenFaction.startsWith('generated:'),chosenScenario==='eurasia');
  bind();
  if(setupOpen){const panel=document.querySelector('.setup-panel'),restored=setupFocusId&&document.getElementById(setupFocusId);(restored&&panel?.contains(restored)?restored:panel)?.focus({preventScroll:true})}
  const leaderName=(state.world?.leadership?.[state.player]||[]).map(id=>n(CHARACTER_CATALOG[id]?.name)).filter(Boolean).join(lang==='zh'?'、':', ');
  renderExperienceUi(state,{lang,date:date(),factionName:labelFaction(state.player),leaderName,selectedArmy,selectedRegion,drafting:ordering,ready,
   routes:a=>adjacent(a.region).filter(e=>region(state,e.to)?.owner===state.player)
    .map(e=>({to:e.to,...previewMarch(state,a.id,e.to)})).filter(q=>q.ok).sort((a,b)=>a.months-b.months),
   draft:beginDraft,preview:(id,to)=>previewMarch(state,id,to),navigate:navigateExperience,render,flash,pause:pauseForDialog});
  if(!setupOpen&&!ordering&&!mailOpen&&tab==='map'&&!state.defeat&&!localCampaignCity(state)){
    mountEstates(state,lang,pauseForDialog,()=>{if(innerWidth<=1100)panelOpen=false;render()});
    mountLiving(state,lang,{pause:pauseForDialog,render,esc,selectedRegion,flash,
     march:(id,to)=>beginDraft(id,to),
     preview:(id,to)=>previewMarch(state,id,to),
     peace:id=>sendInquiry(state,state.player,id,'peace'),
     cost:inquiryCost(state,state.player),
     army:id=>navigateExperience('army',id),
     go:id=>{if(id==='east'||id==='government'||id==='chronicle'){document.querySelector('[data-tab="'+id+'"]')?.click();return}
      const r=region(state,id);if(!r)return;
      const [x,y]=mapPoint(id);view=[Math.max(0,Math.min(mapWorldW()-600,x-390)),Math.max(0,Math.min(250,y-200)),600,400];selectedRegion=id;panelOpen=innerWidth>1000;render()},
     next:()=>{if(innerWidth<=1100)panelOpen=false;advanceMonth()}});
  }
  if(!setupOpen&&!ordering&&!mailOpen&&tab==='map'&&roman(state))mountCouncil(state,lang==='zh',adjacent,pauseForDialog,render,esc,id=>{
    if(!region(state,id))return;
    selectedRegion=id;selectedArmy=ownArmies().find(a=>a.region===id)?.id||null;
    revealSeat(id);panelOpen=true;render();
  });
  if(!setupOpen&&!ordering&&!mailOpen&&['map','legacy'].includes(tab)&&roman(state))
    mountFront(state,lang==='zh',{point:mapPoint,adjacent,known:k=>reportedControl(state,state.player,k)?.owner,pause:pauseForDialog,render,esc,selected:selectedArmy,reports:reportedArmies(state,state.player),legacy:tab==='legacy'});
  playEntrances({panelKey:tab,toastKey:toast});
}

function stop(){playing=false;if(timer){clearInterval(timer);timer=null}}
function pauseForDialog(){if(!playing)return;stop();const play=document.querySelector('#play');if(play)play.textContent=t('play')}
function blockingDialogOpen(){return !!document.querySelector(".imm[open],.lv-dialog[open],.estate-dialog[open],.campaign-dialog[open],.audience[open]")||setupOpen||mailOpen||!!document.querySelector('.experience-backdrop,#save-transfer-dialog[open]')}
document.addEventListener('click',event=>{if(event.target.closest?.('#save-transfer-open'))pauseForDialog()},true);
function closeEmbeddedPanel(section=''){
 try{stop();stageHandoff(sessionStorage,state,'atlas');window.parent.postMessage({type:'spqr:panel-return',section,language:lang},location.origin)}
 catch{window.parent.postMessage({type:'spqr:panel-error'},location.origin)}
}
if(embeddedCampaign)window.addEventListener('message',event=>{
 if(event.origin===location.origin&&event.source===window.parent&&event.data?.type==='spqr:close-panel-request')closeEmbeddedPanel();
});
function advanceMonth(){
 if(blockingDialogOpen()){pauseForDialog();return}
 if(state.defeat){stop();render();return}
 const previous=state.chronicle?.nextId||1,mailBefore=new Set(receivedMail(state).map(m=>m.id));
 const battleCount=state.battles?.length||0,wasVictorious=!!(state.victory||state.peacefulVictory),wasDefeated=!!state.defeat;
 const before={treasury:state.factions[state.player].treasury,food:state.factions[state.player].food};
 if(ordering)endDraft();
 const lastPetition=state.courtsAI?.serial||0;
 const convoy=state.living?.convoy,leg=convoy?.stage;
 const pool=state.factions[state.player].manpower;
 const hadLand=state.race&&state.regions.some(r=>r.owner===state.player);
 const pendingBuild=state.race?.players[state.player]?.job?.left;
 const round=state.race?.round,finished=state.race?.result;
 const victories=state.paths?.wins.length||0;
 const prior=state.fieldCouncil?.serial||0;
 tick(state);
 if((state.fieldCouncil?.serial||0)!==prior)stop();
 recordExperience(state,'advance');refreshExperience(state);
 analytics.track('turn_advanced',{}, {humanAction:!playing});
 if((state.battles?.length||0)>battleCount)analytics.track('battle_completed',{}, {humanAction:false});
 if(!wasVictorious&&(state.victory||state.peacefulVictory)){stop();analytics.track('campaign_victory',{}, {humanAction:false})}
 if(!wasDefeated&&state.defeat){stop();analytics.track('campaign_defeat',{}, {humanAction:false});analytics.setGameRunning(false)}
 const fresh=receivedMail(state).filter(m=>!mailBefore.has(m.id)),criticalMail=fresh.find(m=>m.priority==='critical');
 const roadNotice=convoy&&(convoy.delay||leg===0&&convoy.stage===1||!state.living?.convoy);
 const petition=(state.courtsAI?.serial||0)>lastPetition;
 if(playing&&(roadNotice||petition))stop();
 if(criticalMail&&playing&&state.mail.preferences.pauseCritical)stop();
 const critical=state.chronicle?.entries.find(e=>e.id>=previous&&e.priority==='critical');
 if(critical){if(playing&&localStorage.getItem('spqr-auto-pause-critical')==='on')stop();flash((lang==='zh'?'紧急事件：':'CRITICAL: ')+formatChronicleEntry(critical,lang))}
 else if(criticalMail)flash(lang==='zh'?'紧急来信已送达。':'A critical letter has arrived.');
 else if(roadNotice)flash(state.living?.convoy?(lang==='zh'?'运输队来报 · 打开护送查看':'Convoy needs orders · open Convoys'):(lang==='zh'?'运输队已结算 · 查看护送结果':'Convoy finished · see result'));
 else if(petition)flash(lang==='zh'?'新的急报 · 点击头像处理':'New dispatch · tap the portrait');
 else if(fresh.some(m=>m.priority==='important'))flash(lang==='zh'?'重要来信已送达。':'An important letter has arrived.');
 else if(fresh.length&&!state.mail.preferences.muteRoutine)flash(lang==='zh'?'新来信已送达。':'New correspondence has arrived.');
 else if(!playing){const f=state.factions[state.player];flash(lang==='zh'?`本月结算：国库 ${before.treasury} → ${f.treasury}；粮食 ${before.food} → ${f.food}。`:`Month settled: treasury ${before.treasury} → ${f.treasury}; food ${before.food} → ${f.food}.`)}
 else render();
 if(state.paths?.wins.length>victories&&!state.defeat){
  const freshWins=state.paths.wins.slice(victories);
  stop();render();pathsDialog(null,freshWins.find(win=>win.id===state.player)||freshWins[0]);
 }else if(state.race&&!finished&&!state.defeat&&(
  (hadLand&&!state.regions.some(r=>r.owner===state.player))||state.race.result||
  (hadLand&&(state.race.round!==round||
  (state.race.key==='epic'&&(state.year*12+state.month-state.race.start)%24===12)||
  (pendingBuild===1&&state.race.players[state.player]?.job?.left===0)))
 )){
  stop();render();if(!blockingDialogOpen())pathsDialog();
 }
}
function setPlaying(on){stop();playing=on&&!state.defeat&&!blockingDialogOpen();if(playing)timer=setInterval(advanceMonth,speed===1?1500:speed===2?800:350);render()}
function saveSlotLabel(id){
 const zh=lang==='zh',prefix=id+' · ';
 try{
  const raw=localStorage.getItem('spqr-save-'+id);
  if(!raw)return prefix+(zh?'空栏位':'Empty slot');
  const saved=JSON.parse(raw);
  if(!saved||typeof saved.player!=='string'||!Array.isArray(saved.regions)||!saved.regions.length||!Array.isArray(saved.armies)||!saved.factions?.[saved.player])return prefix+(zh?'无法读取的存档':'Unreadable save');
  const local=saved.regions.flatMap(r=>Array.isArray(r?.localEntities)?r.localEntities:[]).find(e=>e?.id===saved.player);
  const names=FACTIONS[saved.player]?.name||local?.name;
  const faction=Array.isArray(names)&&typeof names[zh?1:0]==='string'?names[zh?1:0]:saved.player;
  return prefix+faction+' · '+campaignDate(saved.month,saved.year,lang);
 }catch{return prefix+(zh?'无法读取的存档':'Unreadable save')}
}
function slot(action){const choice=chosenSlot;if(!['1','2','3'].includes(choice))return;const key=`spqr-save-${choice}`;if(action==='save'){try{syncChronicleDispatches(state);localStorage.setItem(key,JSON.stringify(state));try{localStorage.setItem('spqr-last-slot',choice)}catch{}analytics.track('game_saved');flash(localStorage.persistent?`${t('saved')} ${choice}`:(lang==='zh'?'已暂存至本次会话；刷新或关闭页面后会丢失。':'Temporarily saved for this session; reloading or closing the page will lose it.'),!localStorage.persistent);return true}catch{flash(lang==='zh'?'浏览器无法保存存档。':'The browser could not save this campaign.',setupOpen);return false}}else{let raw;try{raw=localStorage.getItem(key)}catch{flash(lang==='zh'?'浏览器无法读取存档，请检查存储权限。':'Could not access saves; check browser storage permissions.',setupOpen);return false}if(!raw){flash(t('empty'),setupOpen);return false}const priorCatalog=snapshotFictionalCatalog(),prior=[state,mailOpen,mailFilter,mailQuery,mailSort,mailSender,selectedMail,boardSelected,boardView,tab,panelOpen,eastSelected,view,lastTutorialState,chosenDifficulty,chosenHandicap,chosenFaction,selectedRegion,selectedArmy,ordering];try{const candidate=JSON.parse(raw);if(!['caesar','senate'].includes(candidate?.player)&&!validCampaignPlayer(candidate)){flash(t('oldFaction'),setupOpen);return false}if(!Array.isArray(candidate.regions)||!candidate.regions.length||!Array.isArray(candidate.armies)||!candidate.factions?.[candidate.player])throw Error('Invalid campaign');const loaded=prepareRomanSave(candidate,upgradeSave),differentFaction=state.player!==loaded.player;initializeExperience(loaded);state=loaded;mailOpen=false;mailFilter='inbox';mailQuery='';mailSort='newest';mailSender='';selectedMail=null;boardSelected=null;boardView='all';if(differentFaction||state.player==='han'){tab='map';panelOpen=!!localCampaignCity(state)||!!state.experience?.guide?.running&&innerWidth>1100;eastSelected=null;view=initialView()}lastTutorialState=state.experience?.guide?.running?'running':state.experience?.guide?.skipped?'skipped':'completed';closeExperience();chosenDifficulty=state.difficulty||'standard';chosenHandicap=!!state.economicHandicap;stop();if(state.world.dynasties?.scenario){tab='government';panelOpen=true}chosenFaction=state.player;selectedRegion=localCampaignCity(state)?.theater||state.regions.find(r=>r.owner===state.player)?.id||state.regions[0].id;selectedArmy=state.armies.find(a=>a.owner===state.player)?.id||null;ordering=false;flash(`${t('loaded')} ${choice}`);return true}catch{[state,mailOpen,mailFilter,mailQuery,mailSort,mailSender,selectedMail,boardSelected,boardView,tab,panelOpen,eastSelected,view,lastTutorialState,chosenDifficulty,chosenHandicap,chosenFaction,selectedRegion,selectedArmy,ordering]=prior;restoreFictionalCatalog(priorCatalog);stop();flash(lang==='zh'?'存档无法读取；当前战役未改变。':'This save could not be read; the current campaign is unchanged.',setupOpen);return false}}}
const imperiumLog=(s,en,zh,meta={})=>{s.log.unshift({month:s.month,year:s.year,en,zh,...meta});s.log=s.log.slice(0,80)};
function deal(id,action){
  if(action==='leaders'){
   const result=sendInquiry(state,state.player,id,'leaders');
   return flash(result.ok?(lang==='zh'?'询问信已寄出':'Inquiry dispatched'):(lang==='zh'?'无法寄出，请检查待回复信件和国库':'Check pending letters and funds'));
  }
  if(action==='peace'){const result=sendInquiry(state,state.player,id,'peace');if(result.ok){recordExperience(state,'peace',id);analytics.track('diplomatic_action');render();flash(lang==='zh'?`议和书信已寄出，约需${result.duration}个月；可能遗失或被拒，战争继续。`:`Peace offer sent; about ${result.duration} months. It may be lost or rejected; the war continues.`)}else flash(lang==='zh'?'无法寄信：请检查国库及待回复信件。':'Cannot send; check treasury and pending letters.')}else if(action==='alliance'){const result=sendAgreementProposal(state,state.player,id,'full_alliance');if(result.ok){analytics.track('diplomatic_action');render();flash(lang==='zh'?'结盟书信已寄出，约4个月后可能收到回信。':'Alliance proposal sent; a reply may arrive in about 4 months.')}else flash(lang==='zh'?'无法寄信：检查国库、战争、同盟及待回复提议。':'Cannot send; check treasury, war, alliance and pending proposals.')}else if(!diplomacy(state,state.player,id,action))flash(t('rejected'));else{recordExperience(state,'agreement',action);analytics.track('diplomatic_action');render()}
}
let sealOffset=0;
function courtOrders(id){
 const z=lang==='zh',enemy=isWar(state,state.player,id),ally=isAllied(state,state.player,id);
 const truce=knownAgreement(state,state.player,id,'non_aggression')||neutralityBlocksWar(state,state.player,id);
 const money=state.factions[state.player].treasury,limit=amount=>money<amount?(z?'国库不足':'Insufficient funds'):'';
 const price=inquiryCost(state,state.player);
 if(state.defeat)return [];
 if(enemy)return [{key:'peace',label:(z?'寄出议和书信':'Send peace offer')+' · '+price+' ¤',block:limit(price)}];
 return [
  ...supportsCourtInquiry(id)?[{key:'leaders',label:(z?'询问在任领袖':'Request ruler list')+' · '+price+' ¤',block:limit(price)}]:[],
  {key:'improve',label:(z?'改善关系 +15':'Improve relations +15')+' · 10 ¤',block:limit(10)},
  ally?{key:'break',label:t('breakAlliance')}:{key:'alliance',label:(z?'提议结盟':'Propose alliance')+' · 2 ¤',block:limit(2)},
  ...ally?[]:[{key:'war',label:t('declare'),block:truce?(z?'条约限制':'Treaty in force'):''}]
 ];
}
function bind(){
  document.querySelector('#imm-open')?.addEventListener('click',()=>pathsDialog());
  document.querySelector('#imm-government')?.addEventListener('click',()=>pathsDialog());
  document.querySelectorAll('[data-doctrine]').forEach(el=>el.onclick=()=>{
   doctrine=el.dataset.doctrine;
   if(destination){render();document.querySelector('[data-doctrine="'+doctrine+'"]')?.focus();return}
   document.querySelectorAll('[data-doctrine]').forEach(b=>b.setAttribute('aria-pressed',String(b===el)));
  });
  document.querySelectorAll('[data-siege-action]').forEach(el=>el.onclick=()=>{
    pauseForDialog();const r=pressSiege(state,selectedArmy,el.dataset.siegeAction);
    if(r.ok)flash(lang==='zh'?'围城剩余 '+r.months+' 个月':'Siege remaining: '+r.months+' mo');else render();
  });
  document.querySelector('#field-manage')?.addEventListener('click',()=>{
    pauseForDialog();
    organize(state,army(state,selectedArmy),lang,{n,esc,fmt,onChange:result=>{
      endDraft();selectedArmy=result.id;selectedRegion=army(state,result.id).region;panelOpen=true;
      flash(n(army(state,result.id).name)+' · '+fmt(result.men));
    }});
  });
  document.querySelector('#review-battle')?.addEventListener('click',()=>{
    pauseForDialog();recordExperience(state,'chronicle');battleReview(state,lang,{n,esc,fmt,terrainName:key=>t('terrainNames')[key],date:campaignDate});
  });
  document.querySelectorAll('[data-mail-calendar]').forEach(el=>el.onclick=()=>{selectedMail=el.dataset.mailCalendar;mailFilter=state.mail.messages.find(m=>m.id===selectedMail)?.archived?'archive':'inbox';markRead(state,selectedMail);render()});
  document.querySelectorAll('[data-mail-map]').forEach(el=>el.onclick=()=>{const m=state.mail.messages.find(x=>x.id===el.dataset.mailMap),event=state.mail.events.find(e=>e.letterId===m?.id||e.id===m?.context?.eventId),regionId=state.mail.venues?.[m?.context?.venueId]?.territoryId||m?.context?.region;if(!regionId)return;selectedMail=m.id;focusedMailEvent=event?.id||null;focusedMailLocation=regionId;selectedRegion=regionId;const [x,y]=mapPoint(regionId);view=[Math.max(0,x-220),Math.max(0,y-150),440,300];tab='map';mailOpen=false;panelOpen=false;render()});
  document.querySelector('#return-mail')?.addEventListener('click',()=>{mailOpen=true;mailFilter=state.mail.messages.find(m=>m.id===selectedMail)?.archived?'archive':'inbox';if(selectedMail)markRead(state,selectedMail);render()});
  document.querySelectorAll('[data-event-marker]').forEach(el=>{const open=()=>{focusedMailEvent=el.dataset.eventMarker;const e=state.mail.events.find(x=>x.id===focusedMailEvent);if(e){focusedMailLocation=e.venue;selectedRegion=e.venue;panelOpen=false;render()}};el.onclick=open;el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}}});
  document.querySelector('#mail-open')?.addEventListener('click',()=>{pauseForDialog();mailOpen=true;mailFilter='inbox';selectedMail=receivedMail(state).find(m=>!m.archived)?.id||null;if(selectedMail){markRead(state,selectedMail);recordExperience(state,'mail',selectedMail)}render();document.querySelector('#mail-close')?.focus()});
  document.querySelector('#mail-close')?.addEventListener('click',()=>{mailOpen=false;render();document.querySelector('#mail-open')?.focus()});
  document.querySelector('.mailbox')?.addEventListener('keydown',e=>{if(e.key==='Escape'){mailOpen=false;render();document.querySelector('#mail-open')?.focus();return}if(e.key!=='Tab')return;const focusables=[...document.querySelectorAll('.mailbox button:not(:disabled),.mailbox input:not(:disabled),.mailbox select:not(:disabled)')];if(!focusables.length)return;const first=focusables[0],last=focusables.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}});
  document.querySelectorAll('[data-mail-filter]').forEach(el=>el.onclick=()=>{mailFilter=el.dataset.mailFilter;selectedMail=null;render()});
  document.querySelectorAll('[data-mail-select]').forEach(el=>el.onclick=()=>{selectedMail=el.dataset.mailSelect;markRead(state,selectedMail);recordExperience(state,'mail',selectedMail);render()});
  document.querySelector('#mail-search')?.addEventListener('change',e=>{mailQuery=e.target.value;selectedMail=null;render()});
  document.querySelector('#mail-sort')?.addEventListener('change',e=>{mailSort=e.target.value;render()});
  document.querySelector('#mail-sender')?.addEventListener('change',e=>{mailSender=e.target.value;selectedMail=null;render()});
  document.querySelector('#mail-read-all')?.addEventListener('click',()=>{markAllRead(state);render()});
  document.querySelectorAll('[data-mail-archive]').forEach(el=>el.onclick=()=>{archiveLetter(state,el.dataset.mailArchive);selectedMail=null;render()});
  document.querySelector('#mail-representative')?.addEventListener('change',e=>{
   const button=document.querySelector('[data-mail-reply=representative]');
   if(button)button.disabled=!e.target.value;
   const dispatch=document.querySelector('[data-depart-reply=representative]');
   if(dispatch){
    const selected=e.target.selectedOptions[0]?.dataset;
    document.querySelector('#mail-delegate-fare').textContent=selected?.journey||'';
    dispatch.dataset.ticket=selected?.ticket||'';
    dispatch.disabled=!dispatch.dataset.ticket;
   }
  });
  document.querySelectorAll('[data-mail-reply],[data-depart-reply]').forEach(el=>el.onclick=()=>{
   const choice=el.dataset.mailReply||el.dataset.departReply;
   if(['join_war','border_escalate','send_war_aid','send_coalition_aid','accept_coalition','accept_commercial_league','accept_commercial_admission','accept_cultural_league','accept_cultural_admission','accept_admission','accept_agreement','disclose_leaders'].includes(choice)&&!el.dataset.confirmed){
    el.dataset.confirmed='true';
    el.textContent=choice==='border_escalate'?(lang==='zh'?'确认因边境事件宣战':'Confirm declaring war over the incident'):choice==='disclose_leaders'?(lang==='zh'?'确认寄出名义领袖名单':'Confirm sending nominal leaders'):choice==='accept_agreement'?(lang==='zh'?'确认答复；收到确认后才生效':'Confirm reply; effective only after confirmation'):choice==='send_war_aid'?(lang==='zh'?'确认派出12国库与8粮食':'Confirm sending 12 treasury and 8 food'):choice==='send_coalition_aid'?(lang==='zh'?'确认派出8国库与6粮食':'Confirm sending 8 treasury and 6 food'):['accept_commercial_league','accept_commercial_admission','accept_cultural_league','accept_cultural_admission'].includes(choice)?(lang==='zh'?'确认接受；成立时支付3国库':'Confirm; 3 treasury on formation'):['accept_coalition','accept_admission'].includes(choice)?(lang==='zh'?'确认接受邀请；获确认时支付5国库':'Confirm invitation; 5 treasury if confirmed'):(lang==='zh'?'确认加入战争':'Confirm joining the war');return;
   }
   const result=replyToLetter(state,el.dataset.mailId,choice,{answerLocalRefusal,proposeAgreement,sendInquiry,answerPeaceOffer,answerRestitution,answerOfficialInquiry,answerStrategicOffer,answerBorderIncident,answerCoalitionInvitation,answerCommercialLeagueOffer,answerCoalitionAdmission,answerAgreementProposal,answerAgentRelease,recruit,startVillageProject,appointLocalAdministrator,setTax,financeDecision,commanderDecision},{representativeId:document.querySelector('#mail-representative')?.value,departureTicket:el.dataset.departReply?el.dataset.ticket??'':undefined});
   if(!result.ok&&el.dataset.departReply){render();flash(lang==='zh'?'无法按原计划出发，未回信或扣费。请重新核对人选、通行权和旅费。':'Could not start this journey. No reply sent or fare charged. Check the traveler, access and fare.');return}
   if(!result.ok){flash(result.reason==='coalition_conflict'?(lang==='zh'?'无法接受联盟：本方与拟议成员的战争，或对威胁国的同盟、互不侵犯或中立承诺冲突。请先处理本方义务。':'Cannot accept: our war with a proposed member or our alliance, non-aggression or neutrality obligation conflicts with this coalition.'):result.reason==='neutrality_offer'?(lang==='zh'?'无法作出中立承诺：本方已与其中一方交战，或已有冲突的军事义务。请先处理战争或原有条约。':'Cannot promise neutrality: we are already fighting a named party or have conflicting military obligations. Review our wars and treaties first.'):result.reason==='neutrality'?(lang==='zh'?'中立承诺阻止这项直接参战或军援。可在政府界面查看并明确终止承诺后重试。':'A neutrality commitment prevents this direct intervention or military aid. Review and explicitly end it in Government before retrying.'):result.reason==='representative'?(lang==='zh'?'代表已不符合条件，请重新选择。':'The representative is no longer available; choose again.'):result.reason==='location'?(lang==='zh'?'地点未知或人物正在途中，暂不能安排会面。':'A participant has no known stationary location; the meeting cannot be scheduled.'):(lang==='zh'?'当前条件不足，无法寄出该答复。':'The reply cannot be sent under current conditions.'),result.reason==='coalition_conflict');return}
   if(receivedMail(state).find(m=>m.id===el.dataset.mailId)?.responses.length)recordExperience(state,'reply',choice);
   if(result.open==='military'||result.open==='government'){mailOpen=false;tab=result.open;panelOpen=true}else if(result.open){mailOpen=false;selectedRegion=result.open;tab='map';panelOpen=true}render();
  });
  for(const [id,key] of [['mail-mute','muteRoutine'],['mail-pause','pauseCritical'],['mail-auto-archive','autoArchiveRoutine']])document.querySelector('#'+id)?.addEventListener('change',e=>{state.mail.preferences[key]=e.target.checked});
  for(const [id,kind] of [['mail-envoy-policy','envoys'],['mail-merchant-policy','merchants']])document.querySelector('#'+id)?.addEventListener('change',e=>{setWartimePolicy(state,state.player,kind,e.target.value);render()});
  document.querySelectorAll('[data-east-region]').forEach(el=>el.onclick=e=>{e.stopPropagation();eastSelected=el.dataset.eastRegion;tab='east';panelOpen=true;render()});
  document.querySelectorAll('[data-east-mode]').forEach(el=>el.onclick=()=>{eastMode=el.dataset.eastMode;render()});
  document.querySelectorAll('[data-east-camera]').forEach(el=>el.onclick=()=>{eastCamera=el.dataset.eastCamera;render()});
  const eastEmbassy=document.querySelector('#east-embassy');if(eastEmbassy)eastEmbassy.onclick=()=>{const r=sendEmbassyToSeres(state);flash(r.ok?(lang==='zh'?'使者已启程':'Envoys have set out'):(lang==='zh'?'条件不足':'Conditions not met'));render()};
  document.querySelectorAll('[data-east-buy]').forEach(button=>{const select=button.parentElement.querySelector('[data-east-import-port]');if(select)select.onchange=()=>{button.disabled=state.factions[state.player]?.treasury<Number(select.selectedOptions[0]?.dataset.total)};button.onclick=()=>{const r=buyEasternImport(state,button.dataset.eastBuy,select?.value);flash(r.ok?(r.receipt.status==='in_transit'?(lang==='zh'?'已购入；货物正在运往港口':'Purchased; cargo is travelling to port'):(lang==='zh'?'商货已购入港口':'Merchant cargo bought at port')):r.reason==='route'?(lang==='zh'?'商路不可通行；请检查通行权':'Trade route closed; check passage'):(lang==='zh'?'购买未成功，请检查港口与国库':'Purchase unavailable; check port and treasury'));render()}});

  document.querySelectorAll('[data-board-view]').forEach(el=>el.onclick=()=>{boardView=el.dataset.boardView;boardSelected=null;render()});
  document.querySelectorAll('[data-board-node]').forEach(el=>{const select=()=>{boardSelected=el.dataset.boardNode;render();[...document.querySelectorAll('g[data-board-node]')].find(node=>node.dataset.boardNode===boardSelected)?.focus()};el.onclick=select;el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select()}}});
  document.querySelectorAll('[data-recognize-movement]').forEach(el=>el.onclick=()=>{const yes=el.dataset.recognition==='yes',result=recognizeMovement(state,state.player,el.dataset.recognizeMovement,yes);if(result.ok){render();flash(yes?(lang==='zh'?'已公开承认该报告中的运动。':'Recognition of the reported movement declared.'):(lang==='zh'?'已撤回承认。':'Recognition withdrawn.'))}else flash(lang==='zh'?'行动不可用：请检查国库及已有立场。':'Unavailable: check treasury and your existing position.')});
  document.querySelector('#movement-contact-send')?.addEventListener('click',()=>{const [id,representative]=document.querySelector('#movement-contact').value.split('|'),result=offerMovementSupport(state,state.player,id,representative);if(result.ok){render();flash(lang==='zh'?'资助提议已寄出；回信约需4个月。':'Support offer sent; allow about four months for a reply.')}else flash(lang==='zh'?'无法派出：请检查联系、国库及已有提议。':'Unavailable: check the contact, treasury and pending offers.')});
  document.querySelectorAll('[data-movement-response]').forEach(el=>el.onclick=()=>{const result=respondToMovement(state,state.player,el.dataset.movementId,el.dataset.movementResponse);if(result.ok){render();flash(result.settled?(lang==='zh'?'政治争议已解决。':'Political dispute settled.'):(lang==='zh'?'已作出回应；争议仍在继续。':'Response made; the dispute continues.'))}else flash(lang==='zh'?'行动不可用：请检查局势与国库。':'Action unavailable; check conditions and treasury.')});
  document.querySelectorAll('[data-discover]').forEach(el=>el.onclick=()=>{
    pauseForDialog();
    discoveryUI??=createInventionUI({getState:()=>state,getLanguage:()=>lang,onChange:()=>render()});
    discoveryUI.open(el.dataset.discover);
  });
  document.querySelectorAll('[data-national-idea]').forEach(el=>el.onclick=()=>{const id=el.dataset.nationalIdea,known=state.inventions[state.player].knownIdeas.includes(id),result=known?equipIdea(state,state.player,id):startResearch(state,state.player,id);if(result.ok){render();flash(lang==='zh'?'理念工作已开始，需要数月完成。':'Idea work started; completion takes several months.')}else flash(lang==='zh'?'无法开始：请检查资源、研究或理念槽位。':'Unavailable: check resources, research and idea slots.')});
  document.querySelectorAll('[data-religion-action]').forEach(el=>el.onclick=()=>{const result=religiousPolicy(state,state.player,el.dataset.institution,el.dataset.religionAction);if(result.ok){render();flash(lang==='zh'?'政策已实施。':'Policy enacted.')}else flash(lang==='zh'?'政策不可用：请检查国库、控制权和已有调查。':'Policy unavailable; check treasury, control and pending inquiries.')});
  document.querySelector('#political-contact-send')?.addEventListener('click',()=>{const [target,person,representative]=document.querySelector('#political-contact').value.split('|');const result=offerPoliticalContact(state,state.player,target,person,representative);if(result.ok){render();flash(lang==='zh'?'秘密提议已派出；回信约需4个月。':'Secret offer sent; allow about four months for a reply.')}else flash(lang==='zh'?'无法派出：请检查联系人、国库及已有提议。':'Unavailable: check contacts, treasury and existing offers.')});
  function coalitionFields(changed){
   const first=document.querySelector('#coalition-first'),second=document.querySelector('#coalition-second'),threat=document.querySelector('#coalition-threat'),button=document.querySelector('#coalition-propose'),guide=document.querySelector('#coalition-guide');if(!first||!second||!threat||!button||!guide)return;
   const others=knownDiplomaticTargets(state,state.player,PLAYABLE).filter(id=>id!=='rebels'),partners=others.filter(id=>canAddressCoalitionPartner(state,state.player,id)&&!isWar(state,state.player,id)),before={first:first.value,second:second.value,threat:threat.value};
   const fill=(select,ids,preferred)=>{select.innerHTML=ids.map(id=>'<option value="'+esc(id)+'">'+esc(labelFaction(id))+'</option>').join('');if(ids.includes(preferred))select.value=preferred;select.disabled=!ids.length};
   if(changed==='second'){fill(second,partners,before.second);fill(first,partners.filter(id=>id!==second.value),before.first)}else{fill(first,partners,before.first);fill(second,partners.filter(id=>id!==first.value),before.second)}
   const threats=others.filter(id=>id!==first.value&&id!==second.value),enemy=threats.find(id=>isWar(state,state.player,id));fill(threat,threats,before.threat||enemy);
   const problem=coalitionDispatchProblem(state,state.player,[first.value,second.value],threat.value,document.querySelector('#coalition-kind')?.value||'defensive');button.disabled=!!problem;
   const explanations={members:['需要两个不同的已联络成员，以及另一个已知威胁国。','Choose two distinct contacted members and a separate known threat.'],contact:['须先与两个候选成员建立联络：接壤，或取得涉及本方的外交报告。','Establish contact with two candidates through a reported shared border or a diplomatic report involving our court.'],treasury:['本方至少需要8国库：寄信花费3，成立时再付5。','We need at least 8 treasury: 3 for dispatch and 5 upon formation.'],pending:['本方已有针对这一目标的联盟邀请，正在等待回信。','Our coalition invitation against this threat is already awaiting replies.'],cooldown:['针对同一目标的联盟邀请须相隔12个月。','Wait twelve months before inviting another coalition against this target.'],conflict:['本方战争、同盟、互不侵犯或中立承诺与此邀请冲突。','Our wars, alliance, non-aggression or neutrality commitment conflicts with this invitation.']};
   guide.textContent=problem?(partners.length<2?(lang==='zh'?'需要至少两个已联络且未与本方交战的候选成员。可先通过外交条约建立联络。':'At least two contacted candidates at peace with us are required. Establish contact through diplomatic correspondence first.'):(explanations[problem.reason]||explanations.members)[lang==='zh'?0:1]):(lang==='zh'?'可寄出邀请。成员会独立评估并可能拒绝；不会立即结盟或宣战。':'Ready to dispatch. Each member decides independently and may decline; sending creates no coalition or war.');
   if(!problem&&document.querySelector('#coalition-kind')?.value==='offensive')guide.textContent+=lang==='zh'?' 进攻章程只约定在盟主对共同目标开战后发出参战请求；各国仍可拒绝。':' An offensive charter sends a call to arms when its leader fights the target; every member may refuse.';
   if(!problem&&document.querySelector('#coalition-kind')?.value==='political')guide.textContent+=lang==='zh'?' 政治联盟没有军事义务；成员表决外交立场，只有赞成国家执行。':' A political league has no military duty. Members vote on diplomatic positions; only approving courts adopt them.';
   if(!problem&&document.querySelector('#coalition-kind')?.value==='confederal')guide.textContent+=lang==='zh'?' 邦联各国独立执政与统兵；每季符合条件的成员各缴1国库，议会可表决从公库拨款6国库。没有共同宣战义务。':' Confederated courts keep their own rule and armies. Eligible members pay 1 treasury quarterly; the council may vote a 6-treasury grant from the shared reserve. No automatic war duty.';
   if(!problem&&document.querySelector('#coalition-kind')?.value==='federal')guide.textContent+=lang==='zh'?' 联邦章程将针对共同议题的外交立场交给议会；三分之二赞成后，对所有成员生效，包括反对和弃权者。各国保留内政、国库和军队；不自动宣战。':' A federal charter delegates the shared external stance to its council. A two-thirds vote binds every member, including dissenters and abstainers. Courts keep their domestic rule, treasuries and armies; no war starts automatically.';
  }
  document.querySelector('#coalition-propose')?.insertAdjacentHTML('beforebegin',`<label>${lang==='zh'?'章程类型':'Charter'} <select id="coalition-kind"><option value="defensive">${lang==='zh'?'防御联盟':'Defensive coalition'}</option><option value="offensive">${lang==='zh'?'进攻联军':'Offensive coalition'}</option><option value="political">${lang==='zh'?'政治联盟':'Political league'}</option><option value="confederal">${lang==='zh'?'自治邦联':'Sovereign confederation'}</option><option value="federal">${lang==='zh'?'外交联邦':'Diplomatic federation'}</option></select></label> `);
  document.querySelector('#coalition-kind')?.addEventListener('change',()=>coalitionFields());
  for(const id of ['first','second','threat'])document.querySelector('#coalition-'+id)?.addEventListener('change',()=>coalitionFields(id));coalitionFields();
  document.querySelector('#coalition-propose')?.addEventListener('click',()=>{const first=document.querySelector('#coalition-first').value,second=document.querySelector('#coalition-second').value,target=document.querySelector('#coalition-threat').value;const result=sendCoalitionInvitation(state,state.player,[first,second],target,{name:document.querySelector('#coalition-name')?.value||null,kind:document.querySelector('#coalition-kind')?.value||'defensive'});if(result.ok){render();flash(lang==='zh'?'联盟邀请已寄出，预计四个月后收到答复。':'Coalition invitations sent; replies are expected in about four months.')}else flash(lang==='zh'?'无法寄信：请选择不同的已接触国家，并检查资金及待处理邀请。':'Cannot send: choose distinct known courts and check funds or pending invitations.')});
  document.querySelector('#commercial-propose')?.addEventListener('click',()=>{const first=document.querySelector('#commercial-first').value,second=document.querySelector('#commercial-second').value,result=proposeCommercialLeague(state,state.player,[first,second],{name:document.querySelector('#commercial-name')?.value||null});if(result.ok){render();flash(lang==='zh'?'商业同盟邀请已寄出。':'Commercial league invitations sent.')}else flash(lang==='zh'?'无法寄出：检查接触、战争、国库、成员和待处理邀请。':'Cannot send: check contact, wars, treasury, membership and pending offers.')});
  document.querySelectorAll('[data-leave-commercial]').forEach(el=>el.onclick=()=>{if(leaveCommercialLeague(state,el.dataset.leaveCommercial,state.player).ok){render();flash(lang==='zh'?'已退出商业同盟。':'Left the commercial league.')}});
  const culturalFirst=document.querySelector('#cultural-first'),culturalSecond=document.querySelector('#cultural-second'),culturalTradition=document.querySelector('#cultural-tradition');
  const refreshCultural=()=>{if(!culturalFirst||!culturalSecond||!culturalTradition)return;const eligible=eligibleCulturalTraditions(state,[state.player,culturalFirst.value,culturalSecond.value]);for(const option of culturalTradition.options)option.disabled=!eligible.includes(option.value);if(!eligible.includes(culturalTradition.value))culturalTradition.value=eligible[0]||'';const guide=document.querySelector('#cultural-guide');if(guide)guide.textContent=eligible.length?(lang==='zh'?'三方可就所选传统议事。':'The three courts can discuss this tradition.'):(lang==='zh'?'所选三方没有共同达到门槛的传统。':'These courts do not share a tradition above the threshold.');const button=document.querySelector('#cultural-propose');if(button)button.disabled=!eligible.length||culturalFirst.value===culturalSecond.value};
  culturalFirst?.addEventListener('change',refreshCultural);culturalSecond?.addEventListener('change',refreshCultural);refreshCultural();
  document.querySelector('#cultural-propose')?.addEventListener('click',()=>{const result=proposeCulturalLeague(state,state.player,[culturalFirst.value,culturalSecond.value],culturalTradition.value,{name:document.querySelector('#cultural-name')?.value||null});if(result.ok){render();flash(lang==='zh'?'文化共同体邀请已寄出。':'Cultural league invitations sent.')}else flash(lang==='zh'?'无法寄出：检查接触、共同传统、战争、国库和待处理邀请。':'Cannot send: check contact, shared tradition, wars, treasury and pending offers.')});
  document.querySelectorAll('[data-cultural-answer]').forEach(el=>el.onclick=()=>{const offer=state.world.culturalLeagueOffers.find(o=>o.id===Number(el.dataset.culturalAnswer)),result=offer?.mailId?replyToLetter(state,offer.mailId,el.dataset.decision==='accept'?'accept_cultural_league':el.dataset.decision,{}):answerCulturalLeagueOffer(state,Number(el.dataset.culturalAnswer),el.dataset.decision);if(result.ok){render();flash(lang==='zh'?'答复已送出。':'Reply sent.')}else flash(lang==='zh'?'无法答复；检查国库或邀请状态。':'Cannot reply; check treasury or offer status.')});
  document.querySelectorAll('[data-leave-cultural]').forEach(el=>el.onclick=()=>{if(leaveCulturalLeague(state,el.dataset.leaveCultural,state.player).ok){render();flash(lang==='zh'?'已退出文化共同体。':'Left the cultural league.')}});
  document.querySelectorAll('[data-cultural-arrears]').forEach(el=>el.onclick=()=>{const result=settleCulturalLeagueArrears(state,el.dataset.culturalArrears,state.player);if(result.ok){render();flash(lang==='zh'?'已补缴1国库会费。':'Paid 1 overdue treasury to the league.')}else flash(lang==='zh'?'目前无法补缴。':'Cannot pay overdue dues now.')});
  document.querySelectorAll('[data-cultural-motion]').forEach(el=>el.onclick=()=>{const kind=el.dataset.motionKind,id=el.dataset.culturalMotion;if(kind==='dissolution'&&!el.dataset.confirmed){el.dataset.confirmed='true';el.textContent=lang==='zh'?'确认提出解散表决':'CONFIRM DISSOLUTION PROPOSAL';return}const target=kind==='admission'?document.getElementById('cultural-nominee-'+id)?.value:kind==='expulsion'?document.getElementById('cultural-expel-'+id)?.value:state.player;const dues=kind==='dues'?Number(document.getElementById('cultural-dues-'+id)?.value):null,result=proposeCulturalLeagueMotion(state,id,state.player,kind,target,{dues});if(result.ok){render();flash(lang==='zh'?'议案已提出。':'Motion proposed.')}else flash(lang==='zh'?'无法提议：检查国库、成员资格和待表决事项。':'Cannot propose: check treasury, membership and pending ballot.')});
  document.querySelectorAll('[data-cultural-vote]').forEach(el=>el.onclick=()=>{const motion=state.world.culturalLeagueMotions.find(m=>m.id===Number(el.dataset.culturalVote)),result=motion?.mailId?replyToLetter(state,motion.mailId,el.dataset.choice,{}):voteCulturalLeagueMotion(state,el.dataset.culturalVote,state.player,el.dataset.choice);if(result.ok){render();flash(lang==='zh'?'投票已记录。':'Vote recorded.')}else flash(lang==='zh'?'该议案已无法表决。':'This motion cannot be voted on.')});
  document.querySelectorAll('[data-cultural-admission-answer]').forEach(el=>el.onclick=()=>{const admission=state.world.culturalLeagueAdmissions.find(x=>x.id===Number(el.dataset.culturalAdmissionAnswer)),result=admission?.mailId?replyToLetter(state,admission.mailId,el.dataset.decision==='accept'?'accept_cultural_admission':el.dataset.decision,{}):answerCulturalLeagueAdmission(state,el.dataset.culturalAdmissionAnswer,el.dataset.decision);if(result.ok){render();flash(lang==='zh'?'答复已寄出。':'Reply sent.')}else flash(lang==='zh'?'无法答复：检查国库或邀请状态。':'Cannot reply: check treasury or invitation status.')});
  document.querySelectorAll('[data-commercial-motion]').forEach(el=>el.onclick=()=>{const id=el.dataset.commercialMotion,kind=el.dataset.motionKind;if(kind==='dissolution'&&!el.dataset.confirmed){el.dataset.confirmed='true';el.textContent=lang==='zh'?'确认提出解散表决':'CONFIRM DISSOLUTION PROPOSAL';return}const target=kind==='admission'?document.getElementById('commercial-nominee-'+id)?.value:kind==='expulsion'?document.getElementById('commercial-expel-'+id)?.value:state.player,quarterlyDues=kind==='dues'?Number(document.getElementById('commercial-dues-'+id)?.value):null,result=proposeCommercialLeagueMotion(state,id,state.player,kind,target,{quarterlyDues});if(result.ok){render();flash(lang==='zh'?'议案已送交商业同盟成员。':'Motion submitted to league members.')}else flash(lang==='zh'?'无法提出议案：检查国库、成员资格和待表决事项。':'Cannot propose: check treasury, membership and pending ballot.')});
  document.querySelectorAll('[data-commercial-arrears]').forEach(el=>el.onclick=()=>{const result=settleCommercialLeagueArrears(state,el.dataset.commercialArrears,state.player);if(result.ok){render();flash(lang==='zh'?'已补缴 1 国库。':'Paid 1 overdue treasury.')}else flash(lang==='zh'?'目前无法补缴。':'Cannot pay overdue dues now.')});
  document.querySelectorAll('[data-commercial-import-focus]').forEach(el=>el.onchange=()=>{const result=setCommercialImportFocus(state,el.dataset.commercialImportFocus,state.player,el.value);if(result.ok){render();flash(lang==='zh'?'已更新本方商业同盟采购重点。':'League import focus updated.')}else flash(lang==='zh'?'无法更新采购重点。':'Cannot update import focus.')});
  document.querySelectorAll('[data-coalition-admission]').forEach(el=>el.onclick=()=>{const id=el.dataset.coalitionAdmission,target=document.getElementById('coalition-admission-'+id)?.value,result=sendCoalitionAdmission(state,id,state.player,target);if(result.ok){render();flash(lang==='zh'?'成员邀请已寄出。':'Membership invitation sent.')}else flash(lang==='zh'?'无法寄出邀请；请检查国库、接触与待处理信件。':'Cannot send: check treasury, contact and pending letters.')});
  document.querySelectorAll('[data-coalition-motion]').forEach(el=>el.onclick=()=>{const id=el.dataset.coalitionMotion,kind=el.dataset.motionKind;if(kind==='dissolution'&&!el.dataset.confirmed){el.dataset.confirmed='true';el.textContent=lang==='zh'?'确认提出解散表决':'Confirm dissolution proposal';return}const target=el.dataset.motionTarget||document.getElementById((kind==='admission'?'motion-nominee-':kind==='grant'?'motion-grant-':'motion-target-')+id)?.value,policy=document.getElementById((kind==='position'?'position-policy-':'motion-policy-')+id)?.value,quarterlyDues=kind==='dues'?Number(document.getElementById('confederal-dues-'+id)?.value):undefined,result=proposeCoalitionMotion(state,id,state.player,kind,target,{policy,quarterlyDues});if(result.ok){render();flash(lang==='zh'?'议案已送交联盟议事。':'Motion submitted to the coalition council.')}else flash(lang==='zh'?'无法发起：检查成员资格、国库和待表决议案。':'Cannot propose: check membership, treasury and pending ballots.')});
  document.querySelectorAll('[data-coalition-aid]').forEach(el=>el.onclick=()=>{const id=el.dataset.coalitionAid,recipient=document.getElementById('coalition-aid-'+id)?.value,result=sendCoalitionAidRequest(state,id,state.player,recipient);if(result.ok){render();flash(lang==='zh'?'求援信已寄出，盟友会自行决定。':'Aid request sent; the ally will decide independently.')}else flash(lang==='zh'?'无法求援：检查国库、成员资格和近期请求。':'Cannot request aid: check treasury, membership and recent requests.')});
  document.querySelectorAll('[data-coalition-defense]').forEach(el=>el.onclick=()=>{if(el.dataset.decision==='accept'&&!el.dataset.confirmed){el.dataset.confirmed='true';el.textContent=lang==='zh'?'确认加入战争':'CONFIRM JOINING WAR';return}const result=answerCoalitionDefenseCall(state,Number(el.dataset.coalitionDefense),el.dataset.decision);if(result.ok){render();flash(lang==='zh'?'协防决定已记录。':'Defense decision recorded.')}else flash(lang==='zh'?'无法答复：联盟、战局或现有条约已变化。':'Cannot answer: the coalition, war or treaty situation changed.')});
  document.querySelectorAll('[data-leave-coalition]').forEach(el=>el.onclick=()=>{if(leaveCoalition(state,el.dataset.leaveCoalition,state.player).ok){render();flash(lang==='zh'?'已退出联盟，信誉和关系下降。':'Left the coalition; credibility and relations fell.')}});
  const agreementType=document.querySelector('#agreement-type'),agreementTarget=document.querySelector('#agreement-target');
  let signature;
  const refreshSignature=()=>{
   signature?.label.remove();signature=null;
   if(!agreementTarget?.value||!agreementType?.value)return;
   signature=signatureChoice(state,agreementTarget.value,agreementType.value,lang);
   if(signature)document.querySelector('#agreement-guide')?.before(signature.label);
  };
  agreementTarget?.addEventListener('change',refreshSignature);
  agreementType?.addEventListener('change',refreshSignature);refreshSignature();
  const accessBox=document.createElement('label');accessBox.id='agreement-access-scope';accessBox.textContent=lang==='zh'?'军事通行范围 ':'Military access scope ';
  const accessScope=document.createElement('select'),accessTheater=document.createElement('select');accessScope.setAttribute('aria-label',lang==='zh'?'通行范围':'Access scope');accessTheater.setAttribute('aria-label',lang==='zh'?'已报告战区':'Reported theater');
  for(const [value,zh,en] of [['full','双方所有战区','All theaters, both parties'],['limited','单向指定战区','One reported theater, our armies only']]){const option=document.createElement('option');option.value=value;option.textContent=lang==='zh'?zh:en;accessScope.append(option)}
  accessBox.append(accessScope,accessTheater);document.querySelector('#agreement-guide')?.before(accessBox);
  const refreshAccessScope=()=>{accessBox.hidden=agreementType?.value!=='military_access';accessTheater.hidden=accessScope.value!=='limited';accessTheater.replaceChildren();if(accessBox.hidden)return;for(const place of state.regions.filter(r=>reportedControl(state,state.player,r.id)?.owner===agreementTarget.value)){const option=document.createElement('option');option.value=place.id;option.textContent=n(place.name);accessTheater.append(option)}};
  agreementTarget?.addEventListener('change',refreshAccessScope);accessScope.addEventListener('change',refreshAccessScope);
  const secretBox=document.querySelector('#agreement-secret');
  const refreshSubjectSecrecy=()=>{if(!secretBox)return;secretBox.disabled=SUBJECT_TYPES.includes(agreementType?.value);if(secretBox.disabled)secretBox.checked=false};
  const refreshEnemy=()=>{const wrap=document.querySelector('#agreement-enemy-wrap'),select=document.querySelector('#agreement-enemy'),button=document.querySelector('#agreement-propose');if(!wrap||!select||!button)return;const needed=agreementType?.value==='neutrality',previous=select.value,enemies=[...new Set(state.wars.filter(w=>w.includes(state.player)).map(w=>w.find(id=>id!==state.player)))].filter(id=>id!==agreementTarget?.value&&id!=='rebels'&&FACTIONS[id]);wrap.hidden=!needed;select.innerHTML=enemies.map(id=>`<option value="${esc(id)}">${esc(labelFaction(id))}</option>`).join('');if(enemies.includes(previous))select.value=previous;button.disabled=!agreementTarget?.value||needed&&!enemies.length};
  agreementTarget?.addEventListener('change',refreshEnemy);
  agreementType?.addEventListener('change',e=>{const note=document.querySelector('#agreement-guide');if(note)note.textContent=agreementGuide(e.target.value);refreshAccessScope();refreshSubjectSecrecy();refreshEnemy()});refreshAccessScope();refreshSubjectSecrecy();refreshEnemy();
  document.querySelector('#agreement-propose')?.addEventListener('click',()=>{const target=agreementTarget.value,type=agreementType.value,secret=document.querySelector('#agreement-secret').checked,enemy=type==='neutrality'?document.querySelector('#agreement-enemy').value:null;const access=type==='military_access'&&accessScope.value==='limited'?{permittedParty:state.player,permittedTerritories:accessTheater.value?[accessTheater.value]:[]}:null;const result=sendAgreementProposal(state,state.player,target,type,{secret,access,enemy,endorser:signature?.select.value||null});if(result.ok){render();flash(lang==='zh'?'条约书信已寄出，约4个月后可能收到回信。':'Agreement proposal sent; a reply may arrive in about 4 months.')}else flash(lang==='zh'?'无法寄信：请检查国库、战争、条款和待回复提议。':'Cannot send; check treasury, war, terms and pending proposals.')});
  document.querySelectorAll('[data-treaty-status]').forEach(el=>el.onclick=()=>{const result=sendInquiry(state,state.player,el.dataset.treatyPartner,'treaty_status',{treatyReference:el.dataset.treatyStatus});if(result.ok){render();flash(lang==='zh'?'核对信已寄出，约'+result.duration+'个月后可能收到答复；可能遗失、拒答或过时。':'Status inquiry posted; a reply may arrive in about '+result.duration+' months, but may be lost, refused or outdated.')}else flash(lang==='zh'?'无法寄信，请检查本方国库、档案及待回复信件。':'Cannot send; check our funds, records and pending correspondence.')});
  document.querySelectorAll('[data-breach]').forEach(el=>el.onclick=()=>{if(knownTreatyDocuments(state,state.player,'agreement').find(t=>t.id===el.dataset.breach)?.type==='neutrality'&&!el.dataset.confirmed){el.dataset.confirmed='true';el.textContent=lang==='zh'?'确认违约：信誉与双边关系各降低20':'Confirm breach: −20 credibility and bilateral relations';return}const result=terminateAgreement(state,el.dataset.breach,state.player);if(result.ok){render();flash(lang==='zh'?'已违约终止条约，信誉和关系下降。':'Agreement breached; credibility and relations fell.')}});
  document.querySelectorAll('[data-subject-aid]').forEach(el=>el.onclick=()=>{const result=requestSubjectAid(state,state.player,el.dataset.subjectAid);if(result.ok){render();flash(lang==='zh'?`附属方已派出有限援军，预计${result.months}个月抵达；本方支付3国库。`:`The subject dispatched limited aid; expected in ${result.months} months. You paid 3 treasury.`)}else flash(lang==='zh'?'当前无法请求援助。':'Aid is unavailable under current conditions.')});
  const finalize=document.querySelector('#finalize-campaign');if(finalize)finalize.onclick=()=>{const result=finalizeCampaign(state);if(!result.ok)return;try{const saved=archives().filter(a=>a.id!==result.archive.id);saved.unshift({...result.archive,fieldHistory:fieldHistory(state)});localStorage.setItem('spqr-legacy-archive',JSON.stringify(saved.slice(0,20)))}catch{delete state.world.dynasties.finalized;flash(lang==='zh'?'无法写入本地档案。':'Could not write the local archive.');return}render()};
  if(tab==='government'){const inspector=document.querySelector('.inspector');bindGenealogy(inspector,state,lang==='zh',id=>{const scroll=inspector?.scrollTop;render();if(id){[...document.querySelectorAll('[data-gene-person]')].find(button=>button.dataset.genePerson===id)?.click();const next=document.querySelector('.inspector');if(next&&Number.isFinite(scroll))next.scrollTop=scroll}});if(inspector&&panelOpen){renderAidRequest({panel:inspector,state,language:lang,refresh:render});renderPeaceProposal({panel:inspector,state,language:lang,refresh:render});for(const contact of restitutionCorrespondents(state))renderRestitutionConference({panel:inspector,state,language:lang,target:contact,refresh:render,fileBySender:true})}}
  if(tab==='chronicle')renderChronicle({root:document.querySelector('#chronicle-root'),state,language:lang,onRegion:id=>{selectedRegion=id;tab='map';panelOpen=true;render()},onBattle:id=>{const e=state.chronicle?.entries.find(x=>x.battleId===id&&x.kind==='battle');if(!e)return;const root=document.querySelector('#chronicle-root');root.innerHTML='<button id="history-back">'+(lang==='zh'?'返回编年史':'Back to Chronicle')+'</button><article class="dispatch"><strong>'+esc(chronicleDate(e,lang))+'</strong><p>'+esc(formatChronicleEntry(e,lang))+'</p></article>';root.querySelector('#history-back').onclick=render},onArmies:e=>{selectedArmy=state.armies.find(a=>a.owner===state.player&&e&&(a.region===e.region||adjacent(a.region).some(route=>route.to===e.region)))?.id||null;tab='military';panelOpen=true;render()},onCharacter:id=>{const person=state.world.characters[id];if(person?.faction===state.player&&CHARACTER_CATALOG[id]){const people=Object.values(state.world.characters).filter(c=>c.faction===state.player&&CHARACTER_CATALOG[c.id]),index=people.findIndex(c=>c.id===id);if(index<0)return;state.world.dynasties.treePage=Math.floor(index/100);tab='government';panelOpen=true;render();const button=[...document.querySelectorAll('[data-gene-person]')].find(el=>el.dataset.genePerson===id);if(button){button.click();button.scrollIntoView({block:'nearest',inline:'nearest'})}else flash(lang==='zh'?'无法打开此人物档案。':'Could not open this person’s record.')}else if(person&&CHARACTER_CATALOG[id])openAtlas('person='+encodeURIComponent(id));else flash(lang==='zh'?'该人物档案不可用。':'This person’s record is unavailable.')}});
  document.querySelector('#lang').onclick=()=>{lang=lang==='en'?'zh':'en';localStorage.setItem('spqr-lang',lang);render()};
  const openAtlas=(section='')=>{if(!validCampaignPlayer(state)){flash(lang==='zh'?'此剧本请使用当前战役地图。':'Use the campaign map for this scenario.');return}if(!sessionStorage.persistent){flash(lang==='zh'?'无法切换地图：浏览器禁止跨页面暂存；请继续使用当前地图。':'Could not transfer: browser session storage is unavailable; continue on this map.',true);return}if(embeddedCampaign){closeEmbeddedPanel(section);return}try{stageHandoff(sessionStorage,state,'atlas');stop();location.assign('./map-lab/'+(section?'#'+section:''))}catch{flash(lang==='zh'?'无法切换：浏览器未能暂存战役，请检查存储设置。':'Could not transfer the campaign. Check browser storage settings.',true)}};
  document.querySelector('#open-intelligence')?.addEventListener('click',()=>openAtlas('factions'));
  document.querySelector('#open-atlas').onclick=()=>openAtlas();
  document.querySelector('#open-expedition-planner')?.addEventListener('click',()=>{if(selectedArmy&&army(state,selectedArmy)?.owner===state.player)openAtlas('army='+encodeURIComponent(selectedArmy))});
  document.querySelector('#new').onclick=()=>{stop();closeExperience();toast='';setupRequired=false;setupAdvancedOpen=false;setupOpen=true;render()};
  const choice=document.querySelector('#faction-choice');if(choice)choice.onchange=e=>{chosenFaction=e.target.value};
  const scenarioChoice=document.querySelector('#scenario-choice');if(scenarioChoice)scenarioChoice.onchange=e=>{chosenScenario=e.target.value;chosenClock=chosenScenario==='eurasia'?'frontier':'open';if(chosenFaction.startsWith('generated:')&&!localChoices().some(city=>city.id===chosenFaction))chosenFaction='caesar';render()};
  const difficultyChoice=document.querySelector('#campaign-difficulty');if(difficultyChoice)difficultyChoice.onchange=e=>{chosenDifficulty=e.target.value;if(chosenFaction.startsWith('generated:')&&!localChoices().some(city=>city.id===chosenFaction))chosenFaction='caesar';render()};const handicapChoice=document.querySelector('#campaign-handicap');if(handicapChoice)handicapChoice.onchange=e=>{chosenHandicap=e.target.checked};
  const slotChoice=document.querySelector('#slot-choice');if(slotChoice)slotChoice.onchange=e=>{chosenSlot=e.target.value};
  const setupLanguage=document.querySelector('#setup-language');if(setupLanguage)setupLanguage.onclick=()=>{lang=lang==='en'?'zh':'en';localStorage.setItem('spqr-lang',lang);render()};const guideChoice=document.querySelector('#campaign-guide');if(guideChoice)guideChoice.onchange=e=>{chosenGuide=e.target.checked};
  const closeSetup=document.querySelector('#close-setup');if(closeSetup)closeSetup.onclick=()=>{toast='';setupOpen=false;render();document.querySelector('#new')?.focus()};
  document.querySelector('.setup-panel')?.addEventListener('keydown',event=>{
    if(event.key==='Escape'){if(!setupRequired){event.preventDefault();closeSetup?.click()}return}
    if(event.key!=='Tab')return;
    const panel=event.currentTarget,items=[...panel.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),summary,a[href]')].filter(el=>el.getClientRects().length>0);
    if(!items.length){event.preventDefault();return}
    const index=items.indexOf(document.activeElement);
    if(event.shiftKey&&index<=0){event.preventDefault();items.at(-1).focus()}
    else if(!event.shiftKey&&(index<0||index===items.length-1)){event.preventDefault();items[0].focus()}
  });
  document.querySelectorAll('[data-slot]').forEach(el=>el.onclick=()=>{const loaded=slot(el.dataset.slot);if(loaded){setupOpen=false;setupRequired=false}render()});
  const mandateChoice=document.querySelector('#campaign-mandate');
  if(mandateChoice&&chosenScenario==='eurasia'){
   mandateChoice.disabled=true;mandateChoice.checked=false;
   const note=mandateChoice.closest('fieldset').querySelector('small');
   note.textContent=lang==='zh'?'欧亚南道剧本中，西汉和南道诸国与罗马共用一张战役地图。通行须看各国许可和葱岭雪季，独立东方模拟已关闭。':'Rome, Han and the Southern Route courts share the campaign map. Check passage rights and winter closures. The separate eastern simulation is off.';
  }
  if(mandateChoice)mandateChoice.onchange=e=>{chosenMandate=e.target.checked};
  const legendChoice=document.querySelector('#campaign-legend-homage');if(legendChoice)legendChoice.onchange=e=>{chosenLegendMode=e.target.checked?'homage':'historical'};
  const start=document.querySelector('#start-campaign');if(start)start.onclick=()=>{pathLayer=null;stop();closeExperience();mailOpen=false;mailFilter='inbox';mailQuery='';mailSort='newest';mailSender='';selectedMail=null;boardSelected=null;boardView='all';const local=chosenFaction==='massilia'||chosenFaction.startsWith('generated:');state=configureStartingDifficulty(local?newGame('caesar',{eurasia:chosenScenario==='eurasia',seed:chosenLocalSeed}):newScenario(chosenScenario,chosenFaction,{seed:chosenLocalSeed,fourPaths:chosenClock!=='frontier'}),chosenDifficulty,chosenHandicap,{localSeed:chosenLocalSeed});if(local)startLocalCampaign(state,chosenFaction);setLegendMode(state,chosenLegendMode);initializeExperience(state,{guided:local?false:chosenGuide,presentation:local?'veteran':chosenGuide?'beginner':'veteran',openingLetter:!local});if(chosenMandate&&!state.eurasia&&chosenFaction!=='han')attachHanWorld(state);if(!local)startClock(state,chosenClock);lastTutorialState=state.experience?.guide?.running?'running':state.experience?.guide?.skipped?'skipped':'completed';analytics.setContext({campaign:state.scenario||'roman',civilization:chosenFaction,difficulty:chosenDifficulty,tutorial_state:local?'skipped':chosenGuide?'running':'skipped'});analytics.setGameRunning(true);analytics.track('campaign_selected');analytics.track('country_selected');analytics.track('difficulty_selected');analytics.track('game_start');if(chosenGuide&&!local)analytics.track('tutorial_started');eastSelected=null;selectedRegion=localCampaignCity(state)?.theater||(state.scenario==='revolution'?(chosenFaction==='senate'?'sicilia':'gaul'):state.regions.find(r=>r.owner===state.player).id);selectedArmy=state.armies.find(a=>a.owner===state.player)?.id||null;if(livingCampaign(state)){
 const lead=state.armies.find(a=>a.id===principal(state)&&a.owner===state.player);
 if(lead){selectedRegion=lead.region;selectedArmy=lead.id}
}
ordering=false;tab='map';panelOpen=local||chosenGuide&&innerWidth>1100;toast='';setupOpen=false;setupRequired=false;view=initialView();chosenLocalSeed=globalThis.crypto?.getRandomValues?.(new Uint32Array(1))?.[0]??Math.floor(Math.random()*0x100000000);render()};
  document.querySelector('#quick-start')?.addEventListener('click',()=>{chosenFaction='caesar';chosenScenario='historical';chosenDifficulty='beginner';chosenGuide=true;chosenHandicap=false;chosenMandate=false;chosenLegendMode='historical';start?.click()});
  document.querySelector('#review-outcome')?.addEventListener('click',()=>{tab='legacy';panelOpen=true;render()});
  document.querySelectorAll('[data-dynasty-choice]').forEach(el=>el.onclick=()=>{const result=decideDisputedHeir(state,el.dataset.dynastyChoice);if(result.ok)render();else flash(result.reason==='treasury'?(lang==='zh'?'国库不足。':'Insufficient treasury.'):(lang==='zh'?'此决定目前不可用。':'This decision is unavailable.'))});
  document.querySelectorAll('[data-dynasty-person]').forEach(el=>el.onclick=()=>{const c=state.world.characters[el.dataset.dynastyPerson],family=state.world.dynasties.families[c.familyId],parents=[...c.parents,...c.adoptiveParents].map(id=>n(CHARACTER_CATALOG[id]?.name)).join(lang==='zh'?'、':', ')|| (lang==='zh'?'未知':'Unknown');flash(`${n(CHARACTER_CATALOG[c.id]?.name)} · ${lang==='zh'?'家族':'Family'} ${n(family?.name)} · ${lang==='zh'?'父母':'Parents'} ${parents}`)});
  document.querySelector('#save').onclick=()=>slot('save');document.querySelector('#load').onclick=()=>slot('load');
  document.querySelector('#play').onclick=()=>setPlaying(!playing);
  document.querySelector('#step').onclick=advanceMonth;
  document.querySelector('#speed').onclick=()=>{speed=speed===1?2:speed===2?4:1;if(playing)setPlaying(true);else render()};
  document.querySelectorAll('[data-tab]').forEach(el=>el.onclick=()=>{endDraft();const leavingEast=tab==='east'&&el.dataset.tab!=='east';tab=el.dataset.tab;panelOpen=true;if(leavingEast)view=initialView();if(tab==='east'&&hanWorld(state))view=[romanProject([52,0])[0],40,1150,623];if(tab==='chronicle')recordExperience(state,'chronicle');if(tab==='government')recordExperience(state,'leadership');render()});
  document.querySelectorAll('[data-loss-region]').forEach(el=>el.onclick=()=>{selectedRegion=el.dataset.lossRegion;tab='map';panelOpen=true;render()});
  const chooseRegion=id=>{if(ordering&&selectedArmy){if(id===army(state,selectedArmy).region){endDraft();selectedRegion=id;panelOpen=true;render();return}const q=columnQuote(id);if(!q.ok)return flash(marchReason(q.reason,lang));destination=id;render();return}else{const known=reportedControl(state,state.player,id);if(known?.owner&&known.owner!==state.player)recordExperience(state,'threat',id);if(state.regions.some(r=>r.id===id&&r.owner===state.player))recordExperience(state,'territory',id);const local=ownArmies().filter(b=>b.region===id&&!b.move);if(local.length&&!local.some(b=>b.id===selectedArmy))selectedArmy=(local.find(ready)||local[0]).id}selectedRegion=id;tab='map';panelOpen=true;revealSeat(id);render()};
  const inspectReference=id=>{
   if(!id||ordering||blockingDialogOpen())return;
   pauseForDialog();
   const opening=state,zh=lang==='zh',dialog=document.createElement('dialog');
   dialog.className='campaign-dialog eastern-atlas';
   dialog.setAttribute('aria-labelledby','reference-title');
   dialog.innerHTML=`<header><h2 id="reference-title">${esc(referenceLabel(id,zh))}</h2><button type="button">${zh?'关闭':'Close'}</button></header><p>${esc(referenceNote(zh))}</p><div></div>`;
   dialog.querySelector('button').onclick=()=>dialog.close();
   dialog.onclose=()=>dialog.remove();
   appendChoices(dialog.querySelector('div'),id,state.regions,zh,place=>{
    dialog.close();
    if(state!==opening||ordering||!state.regions.some(r=>r.id===place))return;
    const [x,y]=mapPoint(place);
    view=[Math.max(0,Math.min(mapWorldW()-view[2],x-view[2]/2)),Math.max(0,Math.min(MAP_H-view[3],y-view[3]/2)),view[2],view[3]];
    chooseRegion(place);
   });
   document.body.append(dialog);dialog.showModal();
  };
  document.querySelectorAll('[data-east-reference]').forEach(el=>el.onkeydown=e=>{
   if(e.key==='Enter'||e.key===' '){e.preventDefault();inspectReference(el.dataset.eastReference)}
  });
  const nearestTheater=(el,e)=>{const svg=document.querySelector('#map-svg'),point=svg.createSVGPoint();point.x=e.clientX;point.y=e.clientY;const p=point.matrixTransform(svg.getScreenCTM().inverse());let ids=el.dataset.mapGroup.split(',');if(ordering&&selectedArmy){const a=army(state,selectedArmy),links=routesFor(a),valid=ids.filter(id=>links.includes(id));if(valid.length)ids=valid}const id=ids.sort((x,y)=>{const a=mapPoint(x),b=mapPoint(y);return Math.hypot(p.x-a[0],p.y-a[1])-Math.hypot(p.x-b[0],p.y-b[1])})[0];return id};
  document.querySelectorAll('[data-map-group]').forEach(el=>el.onclick=e=>chooseRegion(nearestTheater(el,e)));
  document.querySelector('#map-svg')?.addEventListener('contextmenu',e=>{
   const el=e.target.closest('[data-map-group],[data-army],[data-route-stop],[data-theater-guide]');
   if(!el||tab!=='map'||!ready(army(state,selectedArmy)))return;
   e.preventDefault();
   const id=el.dataset.theaterGuide||el.dataset.routeStop||el.dataset.region||nearestTheater(el,e);
   if(!ordering)beginDraft(selectedArmy);
   chooseRegion(id);
  });
  document.querySelectorAll('[data-map-category]').forEach(el=>el.onclick=()=>flash(el.dataset.mapCategory==='historical-reference'?(lang==='zh'?'罗马历史范围仅供参考，不代表独立可占领战区。':'The Roman historical extent is a reference, not a separate conquerable theater.'):(lang==='zh'?'此地不在当前战役建模范围；地图空白不代表无主。':'This land is outside the modeled campaign theaters; blank map space does not mean unowned land.')));
  document.querySelectorAll('.evidence-command[data-map-group],[data-theater-guide]').forEach(el=>el.onkeydown=e=>{
   if(e.key==='Enter'||e.key===' '){e.preventDefault();chooseRegion(el.dataset.theaterGuide||el.dataset.mapGroup)}
  });
  const regionChoice=document.querySelector('#region-choice');if(regionChoice)regionChoice.onchange=e=>chooseRegion(e.target.value);
  const administer=document.querySelector('#administer-territory');if(administer)administer.onclick=()=>{const result=startAdministration(state,selectedRegion);flash(result.ok?(lang==='zh'?'行政整顿已开始；需守军持续驻扎。':'Administration started; keep the garrison in place.'):(lang==='zh'?'暂时无法开始行政整顿。':'Administration cannot start yet.'))};
  document.querySelector('#march-pace')?.addEventListener('change',e=>{fieldPace=e.target.value;render()});
  const marchDestination=document.querySelector('#march-destination');if(marchDestination)marchDestination.onchange=e=>{if(e.target.value)chooseRegion(e.target.value)};
  document.querySelectorAll('[data-army]').forEach(el=>el.onclick=e=>{e.stopPropagation();const reportedRegion=el.dataset.region;if(ordering&&selectedArmy){
    if(reportedRegion===army(state,selectedArmy).region&&el.classList.contains('own')&&el.dataset.army!==selectedArmy){
      const button=[...document.querySelectorAll('[data-column]')].find(b=>b.dataset.column===el.dataset.army);
      if(button&&!button.disabled){button.click();return}
    }
    return chooseRegion(reportedRegion)
  }selectedArmy=el.dataset.army;selectedRegion=reportedRegion;if(el.classList.contains('own')){
    if(state.experience?.guide?.step===0&&region(state,reportedRegion)?.owner===state.player)recordExperience(state,'territory',reportedRegion);
    recordExperience(state,'army',selectedArmy);
  }tab='map';panelOpen=true;endDraft();render()});
  document.querySelectorAll('[data-select-army]').forEach(el=>el.onclick=()=>{endDraft();selectedArmy=el.dataset.selectArmy;selectedRegion=army(state,selectedArmy).region;recordExperience(state,'army',selectedArmy);tab='map';revealSeat(selectedRegion);render()});
  document.querySelectorAll('[data-tax]').forEach(el=>el.onclick=()=>{const before=state.factions[state.player].tax;setTax(state,state.player,el.dataset.tax);if(before!==state.factions[state.player].tax)recordExperience(state,'tax',el.dataset.tax);flash(lang==='zh'?`税率 ${before} → ${state.factions[state.player].tax}；下月影响见预测。`:`Tax policy ${before} → ${state.factions[state.player].tax}; see next-month forecast.`)});
  document.querySelectorAll('[data-dip]').forEach(el=>el.onclick=()=>deal(el.dataset.dip,el.dataset.act));
  document.querySelectorAll('[data-answer-peace]').forEach(el=>el.onclick=()=>{if(answerPeaceOffer(state,el.dataset.answerPeace,el.dataset.decision).ok){render();flash(lang==='zh'?'答复已寄出；是否送达未知。':'Reply sent; delivery is unknown.')}else flash(lang==='zh'?'此来信已不可答复。':'This offer can no longer be answered.')});
  const rec=document.querySelector('#recruit');if(rec)rec.onclick=()=>{const f=state.factions[state.player],before={treasury:f.treasury,food:f.food,manpower:f.manpower};if(!recruit(state,selectedRegion))flash(t('recruitFail'));else{recordExperience(state,'recruit',selectedRegion);flash(lang==='zh'?`征募已启动：国库 ${before.treasury} → ${f.treasury}，粮食 ${before.food} → ${f.food}，兵源 ${before.manpower} → ${f.manpower}。`:`Recruitment begun: treasury ${before.treasury} → ${f.treasury}, food ${before.food} → ${f.food}, manpower ${before.manpower} → ${f.manpower}.`)}};
  const order=document.querySelector('#order');if(order)order.onclick=()=>{if(ordering){endDraft();render()}else beginDraft(selectedArmy)};
  document.querySelectorAll('[data-column]').forEach(el=>el.onclick=()=>{
   const id=el.dataset.column;
   if(id===selectedArmy||!ready(army(state,id)))return;
   column=column.includes(id)?column.filter(x=>x!==id):[...column,id];
   if(destination&&!columnQuote(destination).ok)destination='';
   render();
  });
  document.querySelector('#confirm-column')?.addEventListener('click',issueColumn);
  document.querySelectorAll('[data-dispatch]').forEach(el=>el.onclick=()=>beginDraft(el.dataset.dispatch));
  document.querySelectorAll('[data-route-stop]').forEach(el=>el.onclick=()=>chooseRegion(el.dataset.routeStop));
  document.querySelectorAll('svg [data-dispatch],svg [data-route-stop]').forEach(el=>{
   el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();el.onclick()}};
  });
  bindRations(document,state,selectedArmy,lang,render);
  const cancelMarch=document.querySelector('#cancel-march');if(cancelMarch)cancelMarch.onclick=()=>{endDraft();panelOpen=true;render()};
  document.querySelector('#close-panel').onclick=()=>{panelOpen=false;render()};
  document.querySelector('#han-home')?.addEventListener('click',()=>{view=initialView();if(innerWidth<=1100&&tab==='map')panelOpen=false;render()});
  document.querySelector('#imm-legend')?.addEventListener('click',()=>{pathLayer=null;render()});
  document.querySelector('#political').onclick=()=>{pathLayer=null;mapMode='political';render()};document.querySelector('#terrain-map').onclick=()=>{pathLayer=null;mapMode='terrain';render()};
  const zoom=factor=>{const WW=mapWorldW(),w=Math.min(WW,Math.max(300,view[2]*factor)),h=Math.min(650,Math.max(162.5,view[3]*factor));view=[Math.max(0,Math.min(WW-w,view[0]+(view[2]-w)/2)),Math.max(0,Math.min(650-h,view[1]+(view[3]-h)/2)),w,h];render()};
  document.querySelector('#zoom-in').onclick=()=>zoom(.8);document.querySelector('#zoom-out').onclick=()=>zoom(1.25);
  const svg=document.querySelector('#map-svg');if(svg){svg.onwheel=e=>{e.preventDefault();zoom(e.deltaY<0?.8:1.25)};
  let drag=null;svg.onpointerdown=e=>{if(e.target.closest('[data-map-group],[data-army],[data-east-region],[data-dispatch],[data-route-stop]'))return;drag={x:e.clientX,y:e.clientY,v:[...view],pointer:e.pointerId,guide:e.button===0&&e.target.closest('[data-theater-guide]')?.dataset.theaterGuide,reference:e.button===0&&e.target.closest('[data-east-reference]')?.dataset.eastReference};svg.setPointerCapture(e.pointerId)};svg.onpointermove=e=>{
   if(!drag||drag.pointer!==e.pointerId)return;
   if((drag.reference||drag.guide)&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;
   drag.reference=null;drag.guide=null;
   const box=svg.getBoundingClientRect();view[0]=Math.max(0,Math.min(mapWorldW()-view[2],drag.v[0]-(e.clientX-drag.x)*view[2]/box.width));view[1]=Math.max(0,Math.min(650-view[3],drag.v[1]-(e.clientY-drag.y)*view[3]/box.height));svg.setAttribute('viewBox',view.join(' '))};svg.onpointerup=e=>{
   if(drag?.pointer!==e.pointerId)return;
   const start=drag;drag=null;
   if(start.guide&&Math.hypot(e.clientX-start.x,e.clientY-start.y)<6)chooseRegion(start.guide);
   else if(start.reference&&Math.hypot(e.clientX-start.x,e.clientY-start.y)<6)inspectReference(start.reference);
  };
  svg.onlostpointercapture=svg.onpointercancel=e=>{if(drag?.pointer===e.pointerId)drag=null};
  }
  bindImperium({state,lang,render,flash,log:imperiumLog});
}
const startupReport=startupDiagnostics(state);
if(startupReport.fatal.length){
 const message=lang==='zh'?'战役数据无法安全读取。请保留存档并联系开发者。':'Campaign data could not be read safely. Keep your save and contact the developer.';
 document.getElementById('app').innerHTML=`<main class="startup-error" role="alert"><h1>SPQR</h1><p>${message}</p><small>${startupReport.fatal.map(f=>esc(f.code+': '+f.path)).join('<br>')}</small></main>`;
}else{
 if(startupReport.warnings.length)toast=lang==='zh'?'发现可恢复的存档异常；可继续游玩。':'A recoverable save issue was found; you can keep playing.';
 render();if(!embeddedCampaign)analytics.track('game_loaded',{}, {humanAction:false});if(embeddedCampaign)window.parent.postMessage({type:'spqr:panel-ready'},location.origin);
}


