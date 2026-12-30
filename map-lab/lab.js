import {levyPreview} from '../levy-preview.js';
import {sellReserveGrain} from '../reserve-grain.js?v=20261226h';
import {standardTownBox,standardPoints,standardLeader,standardOffset} from './standard-town.js?v=20261228a';
import {adriaticNote,inAtlasView} from './historical-waters.js';
import {musterForecast} from '../recruitment-ui.js?v=20261224a';
import {placeSeaMarkers} from './sea-layout.js';
import {bindEmergencyRelease} from '../budget-ui.js?v=20261226j';
import {fundCivicRelief} from '../civic-relief.js?v=20261226j';
import {campaignDate as historicalCampaignDate} from '../campaign-calendar.js';
import {addPoliticalWash,updatePoliticalWash} from './political-wash.js?v=20261231a';
import {renderLocalGovernor} from './local-governor-ui.js?v=20261213';
import {renderSecurity} from './security-ui.js?v=20261213';
import {renderOffices} from './offices-ui.js?v=20261213';
import {officeEffects} from '../office-system.js?v=20261213';
import {waitForMapIdle} from './capture-wait.js?v=20261213';
import {stageHandoff,receiveHandoff} from '../view-handoff.js?v=20261213';
import {browserStorage,tryStore} from '../browser-storage.js?v=20261213';
import {battleSideForPlayer,visibleLogText} from '../visibility.js?v=20261213';
import historical from '../historical-territories.js';
import grandTerritories from '../grand-territory-polygons.js?v=20261231a';
import {GRAND_SITES,grandRouteCoordinates,grandRouteRiverApproachLegs} from '../grand-map-data.js?v=20261215j';
import {historicalSiteName,historicalSiteNote,LUGDUNUM_SOURCE,mundaNote} from '../historical-site-chronology.js?v=20261222';
import {meetingPoint} from './meeting-point.js';
import {holdPosition,strategicRetreat,armySupply,encircled,supplyBottlenecks,supplySources} from '../grand-operations.js?v=20261223b';
import {importCampaign,downloadCampaign} from '../save-files.js?v=20261224p';
import {loadProfile,saveProfile,recordCampaign,campaignReceipt} from '../legacy/legacy-core.js?v=20261228k';
import {eagleMark} from '../legacy/banner-art.js';
import {endCampaign} from '../achievement-system.js?v=20261227h';
import {campaignEndingHtml,campaignVictoryHtml,campaignSettlementHtml} from '../achievement-ui.js?v=20261224o';
import {settlementAdvice} from '../settlement-ui.js?v=20261226l';
import {courtMediationHtml} from '../court-mediation-ui.js?v=20261213';
import {mediateCourtDispute} from '../character-system.js?v=20261213';
import {nationalBudget} from '../national-budget.js?v=20261224i';
import {budgetHtml} from '../budget-ui.js?v=20261226j';
import republicanRoads from './land-roads.js?v=20261224q';
import {physicalStyle,earlyTerrainRegions,terrainSwatches} from './physical-style.js?v=20261227c';
import {addSeaPaper,addSeaEngraving} from './sea-paper.js?v=20261225m';
import {physicalLabels} from './physical-labels.js?v=20261225n';
import {ancientPlaceLabels} from './ancient-place-labels.js';
import {newGame,newGrandGame, moveArmy, cancelMarch, previewMarch, tick, adjacent, region, isWar, isAllied, relation, upgradeSave, recruit, recruitmentQuote, trainArmy, levyReleaseQuote, releaseLevies, diplomacy, respondCivilSettlement, sendInquiry, queueMission, setTax, warContributionPlan,collectWarContributions, emergencyProvisionsPlan, collectEmergencyProvisions, aerariumPlan, seizeAerarium, personalDiplomaticCredit,royalCourtCredit,provincialRitesCredit,researchInnovation,adoptIdea,removeIdea,cancelIdeaAdoption,expandIdeaSlot,startConstruction,knowledgeTrade,sellKnowledge,acceptKnowledgePurchase,declineKnowledgePurchase,acceptKnowledgeOffer,declineKnowledgeOffer,exchangeKnowledge,acceptKnowledgeExchange,declineKnowledgeExchange,negotiateKnowledgeAgreement,acceptKnowledgeAgreement,declineKnowledgeAgreement,cancelKnowledgeAgreement,inviteForeignScholars,acceptScholarVisit,declineScholarVisit,setReligiousPolicy,purchaseMaterials,recruitFigure} from '../engine.js?v=20261228r';
import {developmentPanel,ideasPanel,constructionPanel,bindDevelopmentTreeNavigation,bindIdeaSelection,openInscriptionEditor,bindFigureRelease} from '../development-ui.js?v=20261228h';
import {FACTIONS} from '../data.js?v=20261213';
import {cultureLabel} from '../culture-labels.js?v=20261213';
import {identity,factionMark} from '../identity.js?v=20261213';
import {CHARACTER_CATALOG,knownLeaders,leadershipTitle,HISTORICAL_BIO} from '../characters.js?v=20261213';
import {createCharacterUI} from './character-ui.js?v=20261213';
import {reportedArmies} from '../character-system.js?v=20261213';
import {createTutorial} from './tutorial.js?v=20261213';
import {friendlyPersonnelInTheater} from './personnel.js?v=20261213';
import {chronicleHtml,notificationsHtml,briefingHtml,battleReportHtml,reportLabel,eventDate} from '../reports-ui.js?v=20261228k';
import {objectiveDefinitions,eventText,unreadCount,markRead,markAllRead,latestCritical,campaignTurn} from '../campaign-reports.js?v=20261215a';
import {leadershipIntelligence} from './intelligence-summary.js?v=20261213';
import {availableCommanders,appointCommander,releaseCommander} from '../command-appointments.js?v=20261213';
import {assessment,firstHostileOnRoute,marchAssessment,sendScouts,probePositions,delayAttack,markReconRegion,requestReinforcements,latestRecon} from '../reconnaissance.js?v=20261228k';
import {readCurrentCampaign,writeCurrentCampaign} from '../current-campaign.js?v=20261224p';
import {adviserAssessment,intelligenceHtml,afterActionHtml,fortificationText,reconSummaryHtml,reconLabel,reconDate,reconResourceNotice,reconFailureText,pendingReconText} from '../recon-ui.js?v=20261229a';
import {renderNavalPanel} from './naval-ui.js?v=20261228p';
import {SEA_ZONES,reportedHostileFleets,toggleTradeRoute} from '../naval.js?v=20261228p';
import {maritimeMapIntel} from './maritime-map-intel.js?v=20261213';
import tradeCorridors from '../trade-corridors.js?v=20261223x';
import {queueShip,cancelShipConstruction,mergeFleets,appointFleet,dismissFleetCommander,appointNavalJob,dismissNavalJob,orderFleet,reserveFleet,mobilizeFleet,setFleetTactic,ransomFleetCommander,supportPirates,dispatchWagonSupply,settleMerchantDispute} from '../engine.js?v=20261228r';

const localStorage=browserStorage('localStorage'),sessionStorage=browserStorage('sessionStorage');
const received=receiveHandoff(sessionStorage,'atlas',upgradeSave);
const current=received?null:readCurrentCampaign(localStorage);
let state = received || current || newGrandGame();
let canAutoSave=!!(received||current||localStorage.getItem('spqr-onboarded'));
window.addEventListener('pagehide',()=>{if(canAutoSave)writeCurrentCampaign(localStorage,state)});
function defaultReliefForDevice(){
 // Keep software and unidentified WebGL renderers on the lighter base map.
 // Release the probe context before MapLibre allocates its own map context.
 try{
  if(matchMedia('(pointer:coarse)').matches)return false;
  const canvas=document.createElement('canvas');
  const gl=canvas.getContext('webgl2')||canvas.getContext('webgl');
  const extension=gl?.getExtension('WEBGL_debug_renderer_info');
  const renderer=extension?gl.getParameter(extension.UNMASKED_RENDERER_WEBGL):'';
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return Boolean(renderer)&&!/swiftshader|software|llvmpipe|lavapipe|softpipe/i.test(renderer);
 }catch{return false}
}
const savedRelief=localStorage.getItem('spqr-relief-v2');
const richTerrainSupported=defaultReliefForDevice();
let objectivesOpen=true;let currentMapMode='political';let focusPreviousMode=null;let reliefEnabled=savedRelief===null?richTerrainSupported:savedRelief==='on';
let italyContoursEnabled=localStorage.getItem('spqr-italy-contours-v1')==='on';
let lang=localStorage.getItem('spqr-lang')==='zh'?'zh':'en';
let devBranch='material';
let treeZoom=1;

function showRegion(r){
  showRegionBase(r);
  if(r){
    const grid=document.querySelector('#command-detail .detail-grid');
    if(grid)grid.insertAdjacentHTML('beforeend',`<span>${lang==='zh'?'基础粮产 / 月':'Base harvest / month'}</span><b>${r.owner===state.player?Number(r.food.toFixed(2)):lang==='zh'?'未知':'Unknown'}</b>`);
  }
  if(r&&state.grandMap)document.querySelector('#command-detail').insertAdjacentHTML('afterbegin',adriaticNote(r.id,lang));
  if(r?.id==='t068')document.querySelector('#command-detail').insertAdjacentHTML('afterbegin',`<p class="battle-note">${mundaNote(lang)}</p>`);
  if(r?.id==='t032'){
    document.querySelector('#selection-title').textContent=historicalSiteName(r.id,state.year,lang,r.name);
    document.querySelector('#command-detail').insertAdjacentHTML('afterbegin',`<p class="battle-note">${historicalSiteNote(r.id,state.year,lang)} <a href="${LUGDUNUM_SOURCE}" target="_blank" rel="noopener noreferrer">${lang==='zh'?'博物馆史料':'Museum source'} ↗</a></p>`);
  }
  if(r?.id==='t106')document.querySelector('#command-detail').insertAdjacentHTML('afterbegin',`<p class="battle-note">${lang==='zh'?'扎马的确切位置有争议。本地图采用今 Jama 附近的地点方案；此处的领土轮廓只是游戏划分。':'Zama’s exact location is debated. This map follows the Jama identification; the territory outline is a gameplay partition.'}</p>`);
  if(r?.id==='t049')document.querySelector('#command-detail').insertAdjacentHTML('afterbegin',`<p class="battle-note">${lang==='zh'?'Forum Iulii 的建城年代有争议，前49年开局设置此城属于战役简化。':'Forum Iulii’s founding date is debated; its presence at the 49 BCE opening is a campaign abstraction.'}</p>`);
  if(r?.id==='t099')document.querySelector('#command-detail').insertAdjacentHTML('afterbegin',`<p class="battle-note">${lang==='zh'?'提格拉诺刻尔塔的确切位置有争议；Arzan 与 Silvan 都是候选地。':'Tigranocerta’s exact location is debated; Arzan and Silvan are both proposed.'}</p>`);
  if(r&&state.grandMap){const grid=document.querySelector('#command-detail .detail-grid');if(grid)grid.insertAdjacentHTML('beforeend',`<span>${lang==='zh'?'人口估计':'Population estimate'}</span><b>${r.owner===state.player?(r.population?.toLocaleString()||'—'):(lang==='zh'?'未调查':'Unsurveyed')}</b><span>${lang==='zh'?'地方文化':'Local culture'}</span><b>${esc(cultureLabel(r.culture,lang))}</b><span>${lang==='zh'?'民众满意度':'Civic satisfaction'}</span><b>${r.owner===state.player?r.civicSatisfaction+'%':lang==='zh'?'未知':'Unknown'}</b>`)}
  if(!r||r.owner!==state.player)return;
  const panel=document.querySelector('#command-detail');
  panel.insertAdjacentHTML('beforeend',constructionPanel(state,lang,r));
  panel.querySelectorAll('[data-build]').forEach(button=>button.onclick=()=>{
    const build=inscription=>{
      const result=startConstruction(state,state.player,r.id,button.dataset.build,inscription);
      if(result.ok){renderHud();showRegion(r)}
      else{const output=panel.querySelector('#recruit-feedback');if(output)output.textContent=`${lang==='zh'?'无法建造':'Cannot build'}: ${result.reason}`}
    };
    if(button.dataset.build==='monument')openInscriptionEditor(button,lang,state.player,build);
    else build('');
  });
  panel.querySelectorAll('[data-buy-material]').forEach(button=>button.onclick=()=>{const result=purchaseMaterials(state,state.player,button.dataset.buyMaterial);if(result.ok){renderHud();showRegion(r)}});
}
function showDevelopment(page='research'){
  closeAttribution();
  const entering=activeInfo?.type!=='development';
  activeInfo={type:'development',page};activeFaction=null;activeBattle=null;activeArmy=null;clearReach();
  if(entering&&crowdedAtlas.matches&&!briefManuallyToggled)setBriefCollapsed(true);
  inspect(lang==='zh'?'文明发展':'Development',lang==='zh'?'研究、国家理念与国际知识交易':'Research, national ideas and knowledge trade');
  const panel=document.querySelector('#command-detail');
  panel.innerHTML=`<div class="dev-page-tabs"><button data-dev-page="research">${lang==='zh'?'发明树':'INVENTION TREE'}</button><button data-dev-page="ideas">${lang==='zh'?'国家理念':'NATIONAL IDEAS'}</button></div>`+(page==='ideas'?ideasPanel(state,lang):developmentPanel(state,lang,devBranch));
  if(panel.querySelector('.dev-cards'))panel.querySelector('.dev-cards').style.zoom=treeZoom;
  panel.querySelectorAll('[data-tree-zoom]').forEach(button=>button.onclick=()=>{treeZoom=Math.max(.75,Math.min(1.3,treeZoom+(button.dataset.treeZoom==='in'?.1:-.1)));const tree=panel.querySelector('.dev-cards');tree.style.zoom=treeZoom;tree.dispatchEvent(new Event('scroll'))});
  bindDevelopmentTreeNavigation(panel,lang);
  bindIdeaSelection(panel);
  panel.querySelectorAll('[data-dev-page]').forEach(button=>button.onclick=()=>showDevelopment(button.dataset.devPage));
  panel.querySelectorAll('[data-dev-branch]').forEach(button=>button.onclick=()=>{devBranch=button.dataset.devBranch;showDevelopment(page)});
  const act=(selector,fn)=>panel.querySelectorAll(selector).forEach(button=>button.onclick=()=>{const result=fn(button);if(result.ok){renderHud();showDevelopment(page)}else{const feedback=document.createElement('p');feedback.className='dev-status';feedback.textContent=result.reason==='access'?(lang==='zh'?'没有可通行的知识传递路线。':'No civilian route for knowledge transfer.'):`${lang==='zh'?'操作不可用':'Unavailable'}: ${result.reason}`;button.after(feedback)}});
  act('[data-research]',b=>researchInnovation(state,state.player,b.dataset.researchBranch,b.dataset.research));
  act('[data-recruit-figure]',b=>recruitFigure(state,state.player,b.dataset.recruitFigure));
  bindFigureRelease(state,lang,()=>{renderHud();showDevelopment(page)});
  act('[data-adopt-idea]',b=>adoptIdea(state,state.player,b.dataset.adoptIdea,Number(b.dataset.slot)));
  act('[data-remove-idea]',b=>removeIdea(state,state.player,b.dataset.removeIdea,Number(b.dataset.slot)));
  act('[data-cancel-idea-adoption]',()=>cancelIdeaAdoption(state,state.player));
  act('[data-expand-idea]',b=>expandIdeaSlot(state,state.player,b.dataset.expandIdea));
  act('[data-trade-id]',b=>knowledgeTrade(state,state.player,b.dataset.tradeSeller,b.dataset.tradeBranch,b.dataset.tradeId));
  act('[data-accept-offer-seller]',b=>acceptKnowledgeOffer(state,state.player,b.dataset.acceptOfferSeller,b.dataset.offerBranch,b.dataset.offerId));
  act('[data-decline-offer-seller]',b=>declineKnowledgeOffer(state,state.player,b.dataset.declineOfferSeller,b.dataset.offerBranch,b.dataset.offerId));
  act('[data-accept-purchase-buyer]',b=>acceptKnowledgePurchase(state,state.player,b.dataset.acceptPurchaseBuyer,b.dataset.purchaseBranch,b.dataset.purchaseId));
  act('[data-decline-purchase-buyer]',b=>declineKnowledgePurchase(state,state.player,b.dataset.declinePurchaseBuyer,b.dataset.purchaseBranch,b.dataset.purchaseId));
  act('[data-accept-exchange-request]',b=>{const d=b.dataset;return acceptKnowledgeExchange(state,state.player,d.exchangeRequestPartner,d.exchangeRequestOfferBranch,d.exchangeRequestOfferId,d.exchangeRequestWantBranch,d.exchangeRequestWantId)});
  act('[data-decline-exchange-request]',b=>{const d=b.dataset;return declineKnowledgeExchange(state,state.player,d.exchangeRequestPartner,d.exchangeRequestOfferBranch,d.exchangeRequestOfferId,d.exchangeRequestWantBranch,d.exchangeRequestWantId)});
  act('[data-negotiate-knowledge-agreement]',b=>negotiateKnowledgeAgreement(state,state.player,b.dataset.negotiateKnowledgeAgreement));
  act('[data-accept-knowledge-agreement-request]',b=>acceptKnowledgeAgreement(state,state.player,b.dataset.acceptKnowledgeAgreementRequest));
  act('[data-decline-knowledge-agreement-request]',b=>declineKnowledgeAgreement(state,state.player,b.dataset.declineKnowledgeAgreementRequest));
  act('[data-cancel-knowledge-agreement]',b=>cancelKnowledgeAgreement(state,state.player,b.dataset.cancelKnowledgeAgreement));
  act('[data-sell-id]',b=>sellKnowledge(state,state.player,b.dataset.sellBuyer,b.dataset.sellBranch,b.dataset.sellId));
  act('[data-exchange-id]',b=>{const offer=panel.querySelector(`[data-exchange-offer="${b.dataset.exchangePartner}"]`)?.value;if(!offer)return {ok:false,reason:'offer'};const [branch,id]=offer.split(':');return exchangeKnowledge(state,state.player,b.dataset.exchangePartner,branch,id,b.dataset.exchangeBranch,b.dataset.exchangeId)});
  act('[data-invite-scholar]',b=>{const [branch,id]=(b.parentElement.querySelector('[data-scholar-topic]')?.value||'').split(':'),result=inviteForeignScholars(state,state.player,b.dataset.inviteScholar,branch,id);return result.reason==='refused'?{ok:false,reason:lang==='zh'?'对方王廷拒绝派遣技术代表':'The other court refused to send specialists'}:result});
  act('[data-accept-scholar-host]',b=>acceptScholarVisit(state,state.player,b.dataset.acceptScholarHost,b.dataset.scholarBranch,b.dataset.scholarId));
  act('[data-decline-scholar-host]',b=>declineScholarVisit(state,state.player,b.dataset.declineScholarHost,b.dataset.scholarBranch,b.dataset.scholarId));
  act('[data-religion-policy]',b=>setReligiousPolicy(state,state.player,b.dataset.religionPolicy));
}
let playing=false,speed=1,timer=null;
const emit=(type,id,extra={})=>document.dispatchEvent(new CustomEvent('spqr:action',{detail:{type,id,...extra}}));
const campaignDate=(year,month,language)=>historicalCampaignDate(year,month,language==='zh');
const L={en:{army:'Army',morale:'Morale',experience:'Experience',location:'Location',supply:'Supply limit',food:'Faction food',status:'Status',ready:'Ready',marching:'Marching',siege:'Besieging',destination:'Choose destination',order:'ORDER MARCH',cancel:'CANCEL MARCH',months:'months',recruit:'Recruit',chronicle:'CHRONICLE',close:'Close',empty:'No dispatches yet.',marchFail:'This march is unavailable under current route or diplomacy rules.',month:'ADVANCE MONTH',treasury:'TREASURY',stability:'STABILITY',legitimacy:'LEGITIMACY',faction:'Command',loyalty:'Loyalty',terrain:'Terrain',tax:'Tax',fort:'Fortification',shared:'Shared historical outline; choose a theater:',soldiers:'soldiers',commander:'Commander',noBorder:'Historical boundary uncertain',inspect:'Inspect',foodLabel:'FOOD'},zh:{army:'军队',morale:'士气',experience:'经验',location:'位置',supply:'补给上限',food:'派系粮食',status:'状态',ready:'待命',marching:'行军中',siege:'围攻中',destination:'选择目的地',order:'下达行军令',cancel:'取消行军',months:'个月',recruit:'征召',chronicle:'战报',close:'关闭',empty:'暂无战报。',marchFail:'受路线或外交条件限制，无法行军。',month:'推进月份',treasury:'国库',stability:'稳定度',legitimacy:'合法性',faction:'指挥方',loyalty:'忠诚度',terrain:'地形',tax:'税收',fort:'防御工事',shared:'多个战区共用轮廓，请选择：',soldiers:'人',commander:'指挥官',noBorder:'历史边界不确定',inspect:'查看',foodLabel:'粮食'}};
Object.assign(L.en,{hostile:'hostile',atlas:'CAMPAIGN ATLAS',title:'The Rubicon',subtitle:'and the Republic.',intro:'Italy stands between Caesar’s legions and the Senate. Explore the terrain, cities and commands of the opening campaign.',allegiance:'MILITARY ALLEGIANCE',caesar:'CAESARIAN',senate:'SENATORIAL',mixed:'SHARED / UNCERTAIN',caveat:'Paired lines mark adjoining factions. Each color faces its own territory. City colors show control. Ancient borders are approximate.',intel:'FIELD INTELLIGENCE',back:'RETURN TO CAMPAIGN',credits:'IDEALIZED LAND COVER · MODERN ELEVATION · HISTORICAL OVERLAYS APPROXIMATE',sources:'DATA & LICENSES',city:'CITY',fortKey:'FORTIFICATION',road:'RECONSTRUCTED ROAD · SELECT' ,crisis:'THE REPUBLIC IN CRISIS',civil:'THE CIVIL WAR',inspectPlace:'Historical place; local campaign control is represented at theater level.'});
Object.assign(L.zh,{hostile:'敌方',atlas:'战役地图',title:'卢比孔河',subtitle:'与罗马共和国',intro:'凯撒的军团与元老院之间是意大利。探索地形、城市和开战时的军事指挥。',allegiance:'军事阵营',caesar:'凯撒派',senate:'元老院派',mixed:'共用轮廓 / 不确定',caveat:'双色线标示不同阵营的交界，各色朝向己方。城市旗色表示控制者。古代疆界为近似。',intel:'战场情报',back:'返回战役',credits:'理想化地表与现代高程 · 历史范围为近似',sources:'数据及许可',city:'城市',fortKey:'要塞',road:'复原古道 · 可选' ,crisis:'共和国的危机',civil:'罗马内战',inspectPlace:'历史地点；游戏控制权按战区表示。'});
L.en.tax='Base tax';L.zh.tax='基础税基';
const t=k=>L[lang][k];const n=a=>a?.[lang==='zh'?1:0]||'';
const monthCount=(count,zhUnit='个月')=>lang==='zh'?`${count}${zhUnit}`:`${count} ${count===1?'month':'months'}`;
L.en.credits='GSHHG MODERN COAST · MAPZEN RELIEF · HISTORICAL BORDERS APPROXIMATE';
L.zh.credits='GSHHG 现代海岸线 · MAPZEN 地形 · 历史边界为近似';
const status = document.querySelector('#status');
// Changing a hillshade layer's layout or paint reloads its shared DEM source.
// Keep the layers stable and select their strength through style global state.
export let activeReliefLayer=reliefEnabled?'relief':'';
const initialStyle={...physicalStyle,state:{...physicalStyle.state,activeRelief:activeReliefLayer},layers:physicalStyle.layers.map(layer=>{
 if(layer.id==='italy-contours-minor'||layer.id==='italy-contours-major')return {...layer,layout:{...layer.layout,visibility:italyContoursEnabled?'visible':'none'}};
 // The earlier zoom-7 color layer costs measurable callback time in a narrow
 // SwiftShader path. Keep the previous regional transition on touch/software.
 if(!richTerrainSupported&&layer.id==='land-elevation-detail')return {...layer,paint:{...layer.paint,'color-relief-opacity':['interpolate',['linear'],['zoom'],5.3,0,6.2,0,6.6,.3,7.1,.35,7.5,0]}};
 if(!richTerrainSupported&&layer.id==='land-elevation-fine')return {...layer,minzoom:7,paint:{...layer.paint,'color-relief-opacity':['interpolate',['linear'],['zoom'],7,.22,7.3,.72,7.5,.82]}};
 if(layer.type!=='hillshade')return layer;
 const detailed=layer.id!=='relief'&&layer.id!=='relief-detail';
 const italianDetail=layer.id==='relief-ultra'||layer.id==='relief-higher';
 // Matched coastal and Apennine views keep the ridges legible at .14 without
 // the crumpled-metal texture created by the former .23 Italian close shade.
 const strength=italianDetail ? .14 : detailed ? .1 : layer.paint['hillshade-exaggeration'];
 return {...layer,paint:{...layer.paint,
  'hillshade-exaggeration':['case',['==',['global-state','activeRelief'],layer.id],strength,0],
  ...(italianDetail?{'hillshade-shadow-color':'#85715e','hillshade-highlight-color':'#f5e9d0','hillshade-accent-color':'#ab9a7c'}:detailed?{'hillshade-shadow-color':'#a49b82','hillshade-highlight-color':'#efe5cf','hillshade-accent-color':'#c3b99c'}:{})
 }};
})};
export const map = new maplibregl.Map({container:'map',canvasContextAttributes:{preserveDrawingBuffer:true},center:[12.4,43.2],zoom:5.45,minZoom:3.6,maxZoom:9.2,maxBounds:[[-20,18],[70,58]],attributionControl:{compact:true},style:initialStyle});
// MapLibre waits for every visible raster before firing load. A stalled
// relief tile must not hold up orders once the vector coast is usable.
const campaignLayers=[];
let campaignReady=false,waitingForDetail=false;
function onCampaignReady(callback){
 if(campaignReady)callback();else campaignLayers.push(callback);
}
function openCampaignMap(){
 if(campaignReady)return;
 clearInterval(coastCheck);
 campaignReady=true;
 for(const install of campaignLayers.splice(0))install();
 document.querySelector('#map-initializing')?.remove();
}
function showDetailNotice(){
 status.textContent=lang==='zh'?'地形细节仍在载入，可继续下令。':'Terrain detail is still loading. You can issue orders.';
 status.style.display='block';
 status.dataset.detailWait=status.textContent;
}
const firstPaintDeadline=performance.now()+10000;
const coastCheck=setInterval(()=>{
 if(performance.now()<firstPaintDeadline||!map.getLayer('control')||
    !['land','ocean'].every(id=>map.getSource(id)&&map.isSourceLoaded(id)))return;
 openCampaignMap();
 waitingForDetail=true;
 if(!tileErrors&&getComputedStyle(status).display==='none')showDetailNotice();
},500);
map.once('load',()=>{
 openCampaignMap();
 waitingForDetail=false;
 if(status.dataset.detailWait===status.textContent)status.style.display='none';
 delete status.dataset.detailWait;
});
document.querySelector('#language').addEventListener('click',()=>queueMicrotask(()=>{
 if(waitingForDetail&&status.dataset.detailWait===status.textContent&&status.style.display!=='none')showDetailNotice();
}));
const earlyTerrainVisible=new Set();let earlyTerrainReady=false;
function updateEarlyRegionalTerrain(){
 if(!earlyTerrainReady||typeof map.getBounds!=='function')return;
 const bounds=map.getBounds(),zoom=map.getZoom();
 for(const {id,bounds:source} of earlyTerrainRegions){
  const covered=zoom>=6.7&&zoom<8.6&&bounds.getWest()>source[0]+.25&&bounds.getSouth()>source[1]+.25&&bounds.getEast()<source[2]-.25&&bounds.getNorth()<source[3]-.25;
  if(covered===earlyTerrainVisible.has(id))continue;
  if(covered)earlyTerrainVisible.add(id);else earlyTerrainVisible.delete(id);
  map.setLayoutProperty(`land-elevation-${id}-early`,'visibility',covered?'visible':'none');
 }
}
map.on('load',()=>{earlyTerrainReady=true;updateEarlyRegionalTerrain()});
map.on('move',updateEarlyRegionalTerrain);
// The packed Greek and Anatolian lines are needed only in close-map views.
// Keep the initial Mediterranean load small; a single dynamic import serves
// subsequent pans and language changes once the camera reaches this region.
let aegeanContoursLoading=null;
function loadAegeanContours(){
 if(aegeanContoursLoading||map.getZoom()<8.3||!map.getSource('aegean-contours'))return;
 const bounds=map.getBounds();
 if(bounds.getEast()<21.796875||bounds.getWest()>31.640625||bounds.getNorth()<33.72434||bounds.getSouth()>43.06889)return;
 aegeanContoursLoading=import('./aegean-contours.js?v=20261213').then(({default:contours})=>{
  map.getSource('aegean-contours')?.setData(contours);
 }).catch(error=>{aegeanContoursLoading=null;console.error('Aegean contours could not load',error)});
}
map.on('load',loadAegeanContours);
map.on('moveend',loadAegeanContours);
map.on('load',()=>{addSeaPaper(map);addSeaEngraving(map)});
function updateAttributionLabel(){
 const summary=document.querySelector('#map .maplibregl-ctrl-attrib-button');
 if(!summary)return;
 const label=lang==='zh'?'查看地图数据来源与许可':'View map data sources and licenses';
 summary.title=label;summary.setAttribute('aria-label',label);
}
function closeAttribution(){
 const details=document.querySelector('#map .maplibregl-ctrl-attrib');
 if(details){details.classList.remove('maplibregl-compact-show');details.open=false}
 updateAttributionLabel();
}
map.on('load',closeAttribution);
map.on('movestart',closeAttribution);
document.querySelector('#language').addEventListener('click',()=>setTimeout(updateAttributionLabel,0));
// A long camera jump can show DEM colors before the GeoJSON coastline worker
// finishes its new tiles. Dim the intermediate frame until the masks are ready.
const mapElement=document.querySelector('#map');
const chartingLabel=()=>lang==='zh'?'正在绘制海岸与地形…':'CHARTING COAST AND TERRAIN…';
const mapCurtain=document.createElement('div');mapCurtain.id='map-charting';mapCurtain.hidden=true;mapCurtain.setAttribute('role','status');mapCurtain.setAttribute('aria-live','polite');document.body.append(mapCurtain);
let mapSettled={lng:12.4,lat:43.2,zoom:5.45},mapMoveStart=null,mapChartedAt=0,mapSourceAt=0,mapChartToken=0,mapChartTimer=null,mapChartSettleMs=2000;
function revealChart(){
 clearTimeout(mapChartTimer);
 // A loaded sea-depth tile can leave a one-frame diagonal raster artifact on
 // software renderers after a long jump. Repaint the settled map before the
 // charting curtain is removed; no source or geographic geometry changes.
 map.triggerRepaint();
 mapCurtain.hidden=true;mapElement.classList.remove('charting');
 selectElevationDetail();
}
async function waitForChartedMap(timeoutMs=11000){
 const deadline=performance.now()+timeoutMs;
 while(!mapCurtain.hidden||Number(getComputedStyle(mapElement).opacity)<.99){
  if(performance.now()>deadline)return false;
  await new Promise(resolve=>setTimeout(resolve,100));
 }
 return true;
}
map.on('movestart',event=>{mapMoveStart={...mapSettled,interactive:!!event?.originalEvent}});
map.on('dragstart',()=>{if(mapMoveStart)mapMoveStart.interactive=true});
map.on('zoomstart',event=>{if(mapMoveStart&&event?.originalEvent)mapMoveStart.interactive=true});
map.on('move',event=>{
 if(!mapMoveStart||mapMoveStart.interactive||event?.originalEvent)return;
 const center=map.getCenter?.();if(!center)return;
 const distance=Math.abs(center.lng-mapMoveStart.lng)+Math.abs(center.lat-mapMoveStart.lat);
 const zoomChange=Math.abs((map.getZoom?.()||0)-mapMoveStart.zoom);
 if(distance<1&&zoomChange<.7)return;
 if(!mapCurtain.hidden)return;
 // A close-sea jump can expose one old overzoomed bathymetry tile for a frame.
 // Give nearby scripted jumps a short settle; distant jumps still need the
 // longer coast, relief, river and lake source check.
 mapChartSettleMs=distance>=2||zoomChange>=1.5?2000:650;
 mapChartedAt=performance.now();mapCurtain.textContent=chartingLabel();mapCurtain.hidden=false;mapElement.classList.add('charting');
});
map.on('sourcedata',event=>{if(event?.sourceId==='land'||event?.sourceId==='ocean'||event?.sourceId==='sea-depth-close'||event?.sourceId?.startsWith('overview-'))mapSourceAt=performance.now()});
map.on('moveend',()=>{
 const center=map.getCenter?.();if(center)mapSettled={lng:center.lng,lat:center.lat,zoom:map.getZoom?.()||0};
 mapMoveStart=null;
 if(mapCurtain.hidden)return;
 const token=++mapChartToken;clearTimeout(mapChartTimer);
 const check=()=>{
  if(token!==mapChartToken)return;
  const now=performance.now(),masksReady=['land','ocean'].every(id=>map.isSourceLoaded?.(id)??true);
  const regionalRelief=localReliefLayer(),terrainSource=regionalRelief?.replace(/^relief/,'elevation');
  // The exact shoreline may settle before its native close-up DEM. Revealing
  // that intermediate frame briefly makes the atlas look low resolution.
  const terrainReady=(!terrainSource||(map.isSourceLoaded?.(terrainSource)??true))&&[...earlyTerrainVisible].every(id=>map.isSourceLoaded?.(`elevation-${id}-early`)??true);
  // A distant jump can otherwise reveal a sharp coast before its rivers or
  // local lake polygon have arrived, leaving a briefly empty water body.
  const zoom=map.getZoom?.()||0;
  const view=map.getBounds?.();
  // At overview scale, the image tiles provide the finished coast and land
  // shading. A loaded GeoJSON mask alone can expose a flat intermediate map.
  const overviewReady=zoom>=6.5||Object.entries(map.getStyle().sources).filter(([id,source])=>{
   if(!id.startsWith('overview-')||!Array.isArray(source.coordinates)||!view)return false;
   const lon=source.coordinates.map(point=>point[0]),lat=source.coordinates.map(point=>point[1]);
   return Math.max(...lon)>=view.getWest()&&Math.min(...lon)<=view.getEast()&&Math.max(...lat)>=view.getSouth()&&Math.min(...lat)<=view.getNorth();
  }).every(([id])=>map.isSourceLoaded(id));
  const hydroSources=['rivers','lakes','fucino-lake',...(zoom>=8?['garda-lake-detail']:[]),...(zoom>=7.35?['ariminum-rivers']:[]),...(zoom>=8.1?['po-river-detail','central-italy-rivers']:[])];
  const hydroReady=hydroSources.every(id=>map.isSourceLoaded?.(id)??true);
  const seaReady=zoom<7.5||(map.isSourceLoaded?.('sea-depth-close')??true);
  const ready=now-mapChartedAt>=mapChartSettleMs&&now-mapSourceAt>=450&&masksReady&&terrainReady&&seaReady&&overviewReady&&hydroReady&&!(map.isMoving?.()??false);
  if(ready||now-mapChartedAt>10000){revealChart();return}
  mapChartTimer=setTimeout(check,150);
 };
 mapChartTimer=setTimeout(check,500);
});
const physicalLabelMarkers=physicalLabels.map(label=>{
 const element=document.createElement('span');element.className=`physical-label physical-label-${label.kind}`;
 element.dataset.physicalLabel=label.id;element.textContent=label[lang];element.setAttribute('aria-hidden','true');
 const marker=new maplibregl.Marker({element,anchor:'center'}).setLngLat(label.point).addTo(map);
 return {label,element,marker};
});
const ancientPlaceMarkers=ancientPlaceLabels.map(label=>{
 const element=document.createElement('span');element.className='ancient-place-label';
 element.dataset.ancientPlace=label.id;element.setAttribute('aria-hidden','true');
 new maplibregl.Marker({element,anchor:label.anchor||'left',offset:[label.anchor==='right'?-7:7,0]}).setLngLat(label.point).addTo(map);
 return {label,element};
});
function refreshPhysicalLabels(){
 const zoom=map.getZoom?.()||0;
  document.querySelector('#map').setAttribute('aria-label',lang==='zh'?'地中海战役交互地图':'Interactive Mediterranean campaign map');
 for(const {label,element} of physicalLabelMarkers){
  const overview=lang==='en'&&zoom<7.4&&label.overviewEn&&(!label.overviewSubtitle||zoom<5.25);
  if(label.compactBelow)element.classList.toggle('compact-geography',lang==='en'&&zoom<label.compactBelow);
  element.textContent=overview?label.overviewEn:label[lang];
  if(overview&&label.overviewSubtitle){const subtitle=document.createElement('small');subtitle.textContent=label.en;element.append(subtitle)}
  element.hidden=currentMapMode==='maritime'&&label.kind==='sea'||zoom<(label.minZoom??7.4)||zoom>=(label.maxZoom??Infinity);
 }
 const rubicon=document.querySelector('.rubicon-label');
 if(rubicon){
  // Keep the approximate marker between the modern Savio and Marecchia.
  // A long westward label would read as the name of the Savio.
  const compact=zoom>=7.35&&zoom<8.45;
  rubicon.classList.toggle('between-rivers',compact);
  const qualifier=document.createElement('span');
  qualifier.textContent=lang==='zh'?' · 约':' · ~';
  rubicon.replaceChildren(lang==='zh'?'卢比孔河':'RVBICO',qualifier);
  rubicon.title=lang==='zh'?'古河道位置有争议；此处为约略区域。':'Approximate area; ancient course disputed';
 }
 for(const {label,element} of ancientPlaceMarkers){element.textContent=label[lang];element.hidden=zoom<label.minZoom}
 clipPhysicalLabels();
}
function placeSeaName(entry,view,occluders,overlaps){
 const {label,marker,element}=entry;
 if(!label.inset)return;
 const z=map.getZoom();
 const fits=(point,w,h)=>{
  const p=map.project(point),x=p.x+view.left,y=p.y+view.top;
  const box={left:x-w/2,right:x+w/2,top:y-h/2,bottom:y+h/2};
  return box.left>=view.left+4&&box.right<=view.right-4&&box.top>=view.top+76&&box.bottom<=view.bottom-20&&!occluders.some(o=>overlaps(box,o));
 };
 const inset=z>=5.35&&z<7.4&&!fits(label.point,lang==='zh'?100:190,24)&&fits(label.inset,70,20);
 if(entry.inset!==inset){
  entry.inset=inset;
  marker.setLngLat(inset?label.inset:label.point);
  element.classList.toggle('sea-inset',inset);
 }
 element.textContent=inset?(lang==='zh'?label.zh:label.shortEn):(lang==='en'&&z<7.4?label.overviewEn:label[lang]);
}
function clipPhysicalLabels(){
 const view=map.getContainer().getBoundingClientRect();
 const occluders=[document.querySelector('.map-controls'),document.querySelector('#atlas-caption'),document.querySelector('#locator')].filter(el=>el&&!el.hidden&&getComputedStyle(el).display!=='none').map(el=>el.getBoundingClientRect());
 const overlaps=(a,b)=>a.left<b.right+3&&a.right+3>b.left&&a.top<b.bottom+3&&a.bottom+3>b.top;
 for(const entry of physicalLabelMarkers){
  const {element}=entry;
  if(!element.hidden)placeSeaName(entry,view,occluders,overlaps);
  if(element.hidden)continue;
  const box=element.getBoundingClientRect();
  const inView=box.left>=view.left+4&&box.right<=view.right-4&&box.top>=view.top+76&&box.bottom<=view.bottom-20;
  element.style.visibility=inView&&!occluders.some(overlay=>overlaps(box,overlay))?'visible':'hidden';
 }
}
map.on('zoom',refreshPhysicalLabels);
map.on('load',refreshPhysicalLabels);
map.on('moveend',clipPhysicalLabels);
map.on('resize',clipPhysicalLabels);
map.on('load',clipPhysicalLabels);
refreshPhysicalLabels();
const locator=document.createElement('aside');locator.id='locator';locator.hidden=true;locator.innerHTML='<strong class="locator-title"></strong><div class="locator-map"><img src="./italy-locator.svg?v=3" alt=""><span id="locator-position"></span></div>';document.body.append(locator);
const locatorBounds={italy:{west:4,east:23,south:35,north:48},mediterranean:{west:-20,east:70,south:18,north:58}};
function updateLocator(){
 const center=map.getCenter?.(),zoom=map.getZoom?.()||0,broad=locatorBounds.mediterranean;
 if(!center||zoom<7||center.lng<broad.west||center.lng>broad.east||center.lat<broad.south||center.lat>broad.north){locator.hidden=true;return}
 const italy=locatorBounds.italy,isItaly=center.lng>=italy.west&&center.lng<=italy.east&&center.lat>=italy.south&&center.lat<=italy.north;
 const bounds=isItaly?italy:broad,source=isItaly?'./italy-locator.svg?v=3':'./mediterranean-locator.svg?v=4';
 locator.hidden=false;
 const image=locator.querySelector('img');if(image.getAttribute('src')!==source)image.setAttribute('src',source);
 locator.querySelector('.locator-title').textContent=isItaly?(lang==='zh'?'当前位置 · 意大利':'YOUR POSITION · ITALY'):(lang==='zh'?'地中海 · 当前位置':'MEDITERRANEAN · POSITION');
 locator.setAttribute('aria-label',isItaly?(lang==='zh'?'意大利现代海岸及当前地图中心':'Modern Italy coast and current map center'):(lang==='zh'?'地中海地区现代海岸及当前地图中心':'Modern Mediterranean coast and current map center'));
 const dot=locator.querySelector('#locator-position');
 dot.style.left=`${(center.lng-bounds.west)/(bounds.east-bounds.west)*100}%`;
 dot.style.top=`${(bounds.north-center.lat)/(bounds.north-bounds.south)*100}%`;
}
map.on('move',updateLocator);map.on('load',updateLocator);document.querySelector('#language').addEventListener('click',()=>setTimeout(()=>{updateLocator();clipPhysicalLabels()},0));
if(maplibregl.ScaleControl&&map.addControl)map.addControl(new maplibregl.ScaleControl({maxWidth:110,unit:'metric'}),'bottom-left');
const atlasFocus=document.createElement('button');atlasFocus.id='atlas-focus';atlasFocus.type='button';atlasFocus.setAttribute('aria-pressed','false');document.querySelector('.map-controls').append(atlasFocus);
const atlasCaption=document.createElement('aside');atlasCaption.id='atlas-caption';document.body.append(atlasCaption);
function toggleAtlasFocus(){const focused=document.body.classList.toggle('atlas-focus');if(focused){focusPreviousMode=currentMapMode;currentMapMode='terrain'}else if(focusPreviousMode){currentMapMode=focusPreviousMode;focusPreviousMode=null}for(const marker of document.querySelectorAll('.grand-site'))marker.tabIndex=focused?-1:0;atlasFocus.setAttribute('aria-pressed',String(focused));renderArmies();renderHud();map.resize?.();clipPhysicalLabels();clipLeaderLabels()}
atlasFocus.onclick=toggleAtlasFocus;
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&document.body.classList.contains('atlas-focus'))toggleAtlasFocus()});
const settingsButton=document.createElement('button');settingsButton.id='settings';settingsButton.className='hud-button';document.querySelector('#mobile-actions').insertBefore(settingsButton,document.querySelector('#guide-restart'));
const navalButton=document.createElement('button');navalButton.id='naval';navalButton.className='hud-button';document.querySelector('#mobile-actions').insertBefore(navalButton,document.querySelector('#development'));
const endButton=document.createElement('button');endButton.id='end-campaign';endButton.className='hud-button';document.querySelector('#mobile-actions').insertBefore(endButton,document.querySelector('#save-slot'));
function refreshEnding(){let overlay=document.querySelector('#ending-overlay');const html=state.achievementState?.finalized?campaignEndingHtml(state,lang,campaignReceipt(loadProfile(),state)):state.pendingCivilSettlement?campaignSettlementHtml(state,lang):campaignVictoryHtml(state,lang);if(!html){overlay?.remove();return}if(!overlay){overlay=document.createElement('div');overlay.id='ending-overlay';document.body.append(overlay)}overlay.innerHTML=html;overlay.querySelector('#settlement-language')?.addEventListener('click',()=>document.querySelector('#language').click());overlay.querySelector('#settlement-decline')?.addEventListener('click',()=>{respondCivilSettlement(state,false);renderHud()});overlay.querySelector('#settlement-accept')?.addEventListener('click',()=>{const result=respondCivilSettlement(state,true);if(result.ok)syncFinalizedProfile();renderHud()});overlay.querySelector('#ending-load')?.addEventListener('click',()=>{document.querySelector('#save-slot').value=overlay.querySelector('#ending-slot').value;saveSlot('load');const feedback=document.querySelector('#ending-load-feedback');if(feedback)feedback.textContent=status.textContent});overlay.querySelector('#ending-download')?.addEventListener('click',()=>downloadCampaign(state));overlay.querySelector('#ending-language')?.addEventListener('click',()=>document.querySelector('#language').click());overlay.querySelector('#victory-language')?.addEventListener('click',()=>document.querySelector('#language').click());overlay.querySelector('#victory-continue')?.addEventListener('click',()=>{state.victoryAcknowledged=true;renderHud()});overlay.querySelector('#victory-end')?.addEventListener('click',()=>finalizeCampaign('victory'));overlay.querySelector('#victory-chronicle')?.addEventListener('click',()=>{state.victoryAcknowledged=true;renderHud();document.querySelector('#chronicle')?.click()})}
function syncFinalizedProfile(){if(!state.achievementState?.finalized)return;const profile=loadProfile();recordCampaign(profile,state);if(!saveProfile(profile)){status.textContent=lang==='zh'?'浏览器未能保存罗马遗产；请下载战役存档。':'Could not save the Legacy profile in this browser. Download the campaign save.';status.style.display='block'}}
function finalizeCampaign(result){setPlaying(false);const ended=endCampaign(state,result);if(ended.ok)syncFinalizedProfile();renderHud()}
endButton.onclick=()=>finalizeCampaign('retired');

const cities=[{name:'ROMA',p:[12.4964,41.9028],kind:'major',desc:'The political center of the Roman Republic and Pompeian command.'},{name:'RAVENNA',p:[12.2035,44.4184],kind:'major fort',desc:'Caesar’s gathering point before the civil war.'},{name:'ARIMINUM',p:[12.5683,44.0678],kind:'major',desc:'A Roman colony south of the Rubicon.'},{name:'NARBO',p:[3.003,43.184],kind:'major',desc:'Roman colony in southern Gaul.'},{name:'MASSILIA',p:[5.3698,43.2965],kind:'minor port',desc:'Greek city and Mediterranean port; its position in the war changed through 49 BCE.'},{name:'MEDIOLANUM',p:[9.19,45.464],kind:'minor',desc:'A major settlement in Cisalpine Gaul.'},{name:'AQUILEIA',p:[13.368,45.768],kind:'minor fort',desc:'Roman colony at the head of the Adriatic.'},{name:'BRUNDISIUM',p:[17.946,40.632],kind:'major port',desc:'Strategic port for crossings to the eastern Adriatic.'},{name:'SALONA',p:[16.49,43.54],kind:'major port',desc:'Eastern Adriatic settlement in the area of Caesar’s Illyrian command. Its precise territorial extent is uncertain.'},{name:'DYRRHACHIUM',p:[19.45,41.31],kind:'minor port',desc:'Eastern Adriatic port and later focal point of the civil war.'},{name:'CAPUA',p:[14.25,41.08],kind:'minor',desc:'An important city in Campania.'}];
const cityZh={ROMA:'罗马',RAVENNA:'拉文纳',ARIMINUM:'阿里米努姆',NARBO:'纳博',MASSILIA:'马西利亚',MEDIOLANUM:'梅迪奥拉努姆',AQUILEIA:'阿奎莱亚',BRUNDISIUM:'布伦迪西姆',SALONA:'萨洛纳',DYRRHACHIUM:'狄拉希乌姆',CAPUA:'卡普亚'};
const cityTheater={ROMA:'roma',RAVENNA:'cisalpine',ARIMINUM:'italiaN',NARBO:'narbo',MASSILIA:'narbo',MEDIOLANUM:'cisalpine',AQUILEIA:'cisalpine',BRUNDISIUM:'italiaS',SALONA:'illyricum',DYRRHACHIUM:'epirus',CAPUA:'italiaS'};
const originalCityTheater={...cityTheater};
const namedPoints={cisalpine:[11.6,44.75],narbo:[3.3,43.4],italiaN:[13.05,44.0],roma:[12.45,42.1],italiaS:[17.5,40.8],illyricum:[16.49,43.54],gaul:[4.5,47.54],hispaniaN:[1.25,41.12],sicilia:[15.29,37.08],epirus:[19.45,41.31],hispaniaS:[-4.78,37.88],africa:[10.05,37.05],achaia:[23.73,37.98],anatolia:[27.34,37.94],syria:[36.16,36.20],egypt:[29.92,31.20],numidia:[6.61,36.37],mauretania:[2.19,36.60],armenia:[44.55,39.95],parthia:[44.5,33.1],galatia:[32,39.7],bosporus:[36.5,45.3],...Object.fromEntries(GRAND_SITES.map(site=>[site.id,[site.lon,site.lat]]))};
const campaignCenter=faction=>['caesar','senate'].includes(faction)?[12.4,43.2]:namedPoints[faction]||[12.4,43.2];
if((received||current)&&!['caesar','senate'].includes(state.player))map.flyTo({center:campaignCenter(state.player),zoom:5.45});
let reliefRestoreTimer=null,reliefVisible=reliefEnabled;
const reliefWanted=()=>reliefEnabled;
function localReliefLayer(){
 const bounds=map.getBounds?.(),zoom=map.getZoom?.()||0;
 if(!bounds||zoom<8)return null;
 const viewport=[bounds.getWest(),bounds.getSouth(),bounds.getEast(),bounds.getNorth()];
 for(const level of zoom>=8.9?['higher','ultra']:['ultra']){
  const source=Object.entries(physicalStyle.sources).filter(([id,item])=>id.startsWith('elevation-')&&id.endsWith(`-${level}`)&&item.bounds&&item.bounds[0]<=viewport[0]&&item.bounds[1]<=viewport[1]&&item.bounds[2]>=viewport[2]&&item.bounds[3]>=viewport[3])
   .sort((a,b)=>(a[1].bounds[2]-a[1].bounds[0])*(a[1].bounds[3]-a[1].bounds[1])-(b[1].bounds[2]-b[1].bounds[0])*(b[1].bounds[3]-b[1].bounds[1]))[0];
  if(source)return source[0].replace('elevation','relief');
 }
 return null;
}
let elevationView=0,elevationReadyView=-1,elevationReadySource=null,elevationTimer=null;
map.on('movestart',()=>{elevationView++;clearTimeout(elevationTimer)});
function selectElevationDetail(acceptReady=false){
 const local=localReliefLayer(),source=local?.replace(/^relief/,'elevation');
  // Keep the broad color relief and its DEM source stable while local detail
  // arrives. Visibility changes here can strand a shared DEM tile in reload.
 const becameReady=acceptReady&&source&&(map.isSourceLoaded?.(source)??false)&&(elevationReadyView!==elevationView||elevationReadySource!==source);
 if(becameReady){elevationReadyView=elevationView;elevationReadySource=source}
 if(becameReady&&reliefWanted())showRelief(true);
}
function watchElevationDetail(){
 clearTimeout(elevationTimer);
 const started=performance.now(),view=elevationView;
 const check=()=>{
  if(view!==elevationView)return;
  selectElevationDetail(true);
  if(elevationReadyView===view||!localReliefLayer()||performance.now()-started>10000)return;
  elevationTimer=setTimeout(check,250);
 };
 check();
}
map.on('move',()=>selectElevationDetail());
map.on('moveend',watchElevationDetail);
map.on('load',watchElevationDetail);
function showRelief(visible){
 reliefVisible=visible;
 const candidate=visible?localReliefLayer():null;
 const local=candidate&&elevationReadyView===elevationView&&elevationReadySource===candidate.replace(/^relief/,'elevation')?candidate:null;
 const fallback=candidate&&!local?'relief-fine':null;
 const zoom=map.getZoom();
 const selected=visible?(local||fallback||(zoom>=7?'relief-fine':zoom>=6?'relief-detail':'relief')):'';
 if(selected!==activeReliefLayer){activeReliefLayer=selected;map.setGlobalStateProperty('activeRelief',selected)}
 const button=document.querySelector('#relief-toggle');
 if(button){button.setAttribute('aria-pressed',String(reliefWanted()));button.setAttribute('aria-label',lang==='zh'?(reliefWanted()?'关闭地形光影以降低负载':'开启地形光影'):(reliefWanted()?'Turn off terrain relief to reduce load':'Turn on terrain relief'));button.title=button.getAttribute('aria-label')}
}
function pauseReliefWhileMoving(){
 clearTimeout(reliefRestoreTimer);
 if(reliefWanted())showRelief(false);
}
function restoreReliefAfterMoving(){
 clearTimeout(reliefRestoreTimer);
 reliefRestoreTimer=setTimeout(()=>{
  if(!reliefWanted()){showRelief(false);return}
  if(map.isMoving()){restoreReliefAfterMoving();return}
  showRelief(true);
 },350);
}
const terrainName=id=>lang==='zh'?({plain:'平原',hills:'丘陵',forest:'森林',urban:'城市',desert:'沙漠'}[id]||id):id;
const marchReason=plan=>plan.reason==='transport-capacity'?(lang==='zh'?`运力不足：需${plan.required}人，现有${plan.available}人`:`Transport capacity: need ${plan.required}, ready ${plan.available}`):({adjacent:lang==='zh'?'目的地不相邻':'Destination is not adjacent',peace:lang==='zh'?'尚未与该势力交战':'Not at war with this faction',transport:lang==='zh'?'海运需要8国库':'Sea transport requires 8 treasury','transport-fleet':lang==='zh'?'运输舰队尚未就绪':'Transport fleet not ready',unavailable:lang==='zh'?'军队正行军或围攻':'Army is marching or besieging'})[plan.reason]|| (lang==='zh'?'没有合法路线':'No legal route');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// A new inspection acknowledges the transient monthly headline; its event stays in the Chronicle.
function inspect(title,description){status.style.display='none';document.querySelector('.selection').classList.toggle('idle',title==='Select a command'||title==='选择军队');document.querySelector('#selection-title').textContent=title;document.querySelector('#selection-detail').textContent=description;document.querySelector('#lab-orders').replaceChildren();document.querySelector('#command-detail').replaceChildren()}
document.querySelector('.selection').classList.add('idle');
function showSettings(){
 activeInfo={type:'settings'};activeArmy=null;activeBattle=null;activeFaction=null;clearReach();
 const zh=lang==='zh';
 inspect(zh?'设置与制作信息':'SETTINGS & CREDITS',zh?'调整地图外观并查看创作者。':'Adjust the map and meet its creator.');
 document.querySelector('#command-detail').innerHTML=`<div class="settings-card"><h3>${zh?'地图外观':'MAP APPEARANCE'}</h3><p>${zh?'桌面显卡支持时，山体阴影默认开启；触屏设备和软件渲染环境默认关闭。你的选择会保留；拖动地图时动态阴影会暂时停用。':'Hill shading starts on with supported desktop graphics hardware, and off on touch devices or software rendering. Your choice is saved; dynamic shading pauses while the map moves.'}</p><button id="settings-relief" type="button" aria-pressed="${reliefWanted()}">${zh?'山体阴影':'HILL SHADING'} · ${reliefWanted()?(zh?'开':'ON'):(zh?'关':'OFF')}</button><p>${zh?'意大利等高线显示现代高程，可按需开启；关闭时山脊更清晰。':'Italian contour lines show modern elevation. Turn them on when needed; the ridges are clearer without them.'}</p><button id="settings-contours" type="button" aria-pressed="${italyContoursEnabled}">${zh?'意大利等高线':'ITALY CONTOURS'} · ${italyContoursEnabled?(zh?'开':'ON'):(zh?'关':'OFF')}</button></div><div class="settings-card"><h3>${zh?'创作者':'CREATOR'}</h3><strong>stephen chu</strong><a href="https://github.com/stepOnO927" target="_blank" rel="noopener noreferrer">github.com/stepOnO927 ↗</a></div>`;
 document.querySelector('#settings-relief').onclick=()=>{document.querySelector('#relief-toggle').click();showSettings()};
 document.querySelector('#settings-contours').onclick=()=>{
  italyContoursEnabled=!italyContoursEnabled;
  tryStore(localStorage,'spqr-italy-contours-v1',italyContoursEnabled?'on':'off');
  for(const id of ['italy-contours-minor','italy-contours-major'])map.setLayoutProperty(id,'visibility',italyContoursEnabled?'visible':'none');
  renderTerrainLegend();showSettings();
 };
}
settingsButton.onclick=showSettings;
function showNaval(section='fleets'){
 activeInfo={type:'naval',section};activeArmy=null;activeBattle=null;activeFaction=null;previewDestination='';clearReach();currentMapMode='maritime';renderArmies();renderHud();
 inspect(lang==='zh'?'海军与海上贸易':'NAVY & MARITIME TRADE',lang==='zh'?'舰队、港口、商路与海上情报按回合结算。':'Fleets, ports, trade and intelligence resolve each turn.');
 const handle=(action,id,value,target)=>{if(['fleets','yards','trade','reports','intelligence','jobs'].includes(action)){showNaval(action);return {ok:true}}let result;if(action==='order')result=orderFleet(state,state.player,id,value,target);else if(action==='merge')result=mergeFleets(state,state.player,id,value);else if(action==='reserve')result=reserveFleet(state,state.player,id);else if(action==='mobilize')result=mobilizeFleet(state,state.player,id);else if(action==='tactic')result=setFleetTactic(state,state.player,id,value);else if(action==='ransom')result=ransomFleetCommander(state,state.player,id);else if(action==='appoint')result=appointFleet(state,state.player,id,value);else if(action==='dismiss')result=dismissFleetCommander(state,state.player,id);else if(action==='appoint-job')result=appointNavalJob(state,state.player,id,value||null,target);else if(action==='dismiss-job')result=dismissNavalJob(state,state.player,id,value||null);else if(action==='build')result=queueShip(state,state.player,id,value);else if(action==='cancel-build')result=cancelShipConstruction(state,state.player,id);else if(action==='transport')result=moveArmy(state,id,value);else if(action==='support')result=supportPirates(state,state.player,id);else if(action==='wagon')result=dispatchWagonSupply(state,state.player,id,value);else if(action==='toggle-trade')result=toggleTradeRoute(state,state.player,id);else if(action==='settle-dispute')result=settleMerchantDispute(state,state.player,id);if(result?.ok){renderArmies();renderHud()}return result};
 renderNavalPanel({state,lang,root:document.querySelector('#command-detail'),section,onAction:handle,onPort:id=>{const r=region(state,id);if(r){map.flyTo({center:namedPoints[id],zoom:6});showRegion(r)}}});
}
navalButton.onclick=()=>{
 const enter=currentMapMode!=='maritime';
 showNaval();
 // A phone's bottom sheet obscures the default Italian map center. Pan only
 // on entry, and leave player navigation alone on later panel changes.
 if(!enter||innerWidth>600)return;
 const ship=state.naval?.fleets.find(f=>f.owner===state.player&&Object.values(f.ships).some(Boolean));
 const zone=ship&&SEA_ZONES.find(z=>z.id===ship.zone);
 if(!zone)return;
 const viewport=map.getContainer().getBoundingClientRect();
 const panel=document.querySelector('#command-detail').getBoundingClientRect();
 const y=Math.max(140,Math.min(viewport.height*.4,(panel.top-viewport.top)*.58));
 map.easeTo({center:zone.point,offset:[0,y-viewport.height/2],duration:300});
};
const characterUI=createCharacterUI({getState:()=>state,getLanguage:()=>lang,inspect,onShowCharacter:id=>{activeInfo={type:"character",id};activeArmy=null;activeBattle=null;activeFaction=null;clearReach()},onGovernmentChanged:()=>{renderHud();showFaction(state.player)},onStateChanged:()=>renderHud()});
function marker(element,coordinates,anchor='center',offset=[0,0]){return new maplibregl.Marker({element,anchor,offset}).setLngLat(coordinates).addTo(map)}
function renderMapKey(){
 const key=document.querySelector('.map-key'),zh=lang==='zh';
 const sites=state.grandMap?(zh?'城市 / 地点 · 颜色表示控制阵营':'City / site · color shows controller'):t('city');
 const border=state.grandMap?(zh?'双线 · 阵营边界':'Paired lines · faction border'):t('fortKey');
 key.innerHTML=`<span><b aria-hidden="true">${state.grandMap?'◆ •':'◆'}</b> ${sites}</span><span><b aria-hidden="true" class="${state.grandMap?'front-key':''}">${state.grandMap?'':'◇'}</b> ${border}</span><span><b aria-hidden="true" class="road-key"></b> ${zh?'复原古道 · 点选查看':'Reconstructed road · select'}</span>`;
}
const narrowKey=matchMedia('(max-width: 1000px)');
function placeMapKey(){
 const key=document.querySelector('.map-key');
 if(narrowKey.matches)document.querySelector('.brief .legend').after(key);
 else document.querySelector('.selection').after(key);
}
narrowKey.addEventListener('change',placeMapKey);
placeMapKey();
function refreshGrandSiteElement(element,site){const owner=region(state,site.id)?.owner,name=historicalSiteName(site.id,state.year,lang,site.site);if(element.matches('.major,.landmark')){
 const label=element.querySelector('.standard-town')||document.createElement('span');
 label.classList.add('standard-town');if(label.textContent!==name)label.textContent=name;
 if(!label.parentNode)element.append(label);
 }else element.textContent=name;element.style.setProperty('--site-accent',identity(owner).map);element.title=document.body.classList.contains('atlas-focus')?name:name+' · '+n(FACTIONS[owner]?.short||['Unknown','未知']);element.setAttribute('aria-label',element.title)}
for(const city of cities){const el=document.createElement('button');el.className=`city-marker ${city.kind}`;el.dataset.city=city.name;el.setAttribute('aria-label',`${t('inspect')} ${city.name}`);const icon=city.kind.includes('fort')?'<path d="M3 11V5h2v2h2V5h2v2h2V5h2v6H3zm3 0V9h4v2"/>':city.kind.includes('port')?'<circle cx="8" cy="4" r="1.4"/><path d="M8 5.5v7M4 9c0 4 8 4 8 0M3 9h2m6 0h2"/>':'<path d="M2 12h12M4 11V7l4-3 4 3v4M7 11V8h2v3"/>';el.innerHTML=`<span class="city-icon"><svg viewBox="0 0 16 16" aria-hidden="true">${icon}</svg></span><span class="name">${esc(city.name)}</span>`;el.addEventListener('click',e=>{e.stopPropagation();activeFaction=null;activeArmy=null;activeBattle=null;previewDestination='';clearReach();renderArmies();showCity(city);emit('city',city.name)});marker(el,city.p,'left')}
let leaderMarkers=[];let factionSection='diplomacy';
// These accessible theater markers do not assert geographic borders or exact capitals.
for(const id of ['galatia','bosporus']){const el=document.createElement('button');el.className='outlying-theater';el.dataset.theater=id;el.textContent=n(region(state,id).name);el.title=lang==='zh'?'模拟战区，历史边界未绘制':'Simulated theater; historical borders not drawn';el.addEventListener('click',e=>{e.stopPropagation();renderArmies();showRegion(region(state,id))});marker(el,namedPoints[id],'top',[-24,18])}
let activeArmy=null, activeBattle=null, activeFaction=null, activeInfo=null, previewDestination='', armyMarkers=[],battleMarkers=[],reachMarkers=[],densityMarkers=[],maritimeMarkers=[];
let syncSiteCrowding=()=>{},reviewSettledSites=()=>{};
function layoutMaritime(){
 if(currentMapMode!=='maritime'||typeof map.project!=='function')return;
 const compact=map.getZoom()<4.9;
 map.getContainer().classList.toggle('sea-overview',compact);
 const items=[];
 for(const mark of [...maritimeMarkers,...armyMarkers]){
  if(!mark.unitRegion&&!mark.seaLayout)continue;
  const el=mark.getElement?.();
  if(!el?.offsetWidth||!mark.setOffset)continue;
  const spec=mark.seaLayout||{kind:'army',point:mark.unitPoint,anchor:'bottom',offset:[0,0]};
  const {x,y}=map.project(spec.point);
  items.push({...spec,mark,el,x,y,width:el.offsetWidth,height:el.offsetHeight});
 }
 for(const [item,offset] of placeSeaMarkers(items)){
  item.mark.setOffset(offset);
  if(item.kind!=='army')continue;
  const [x]=offset;
  item.mark.currentOffset=x;item.mark.displayPoint={x:item.x+x,y:item.y};
  item.el.classList.toggle('spaced-right',x>item.width/2);
  item.el.classList.toggle('spaced-left',x< -item.width/2);
  item.el.style.setProperty('--standard-displacement',Math.max(0,Math.abs(x)-item.width/2)+'px');
 }
}
function layoutArmyStandards(){
 if(currentMapMode==='maritime')return layoutMaritime();
 map.getContainer?.()?.classList.remove('sea-overview');
 if(typeof map.project!=='function')return;
 const placed=[],standards=armyMarkers.filter(mark=>mark.unitRegion);
 const anchors=standards.map(standard=>map.project(standard.unitPoint||namedPoints[standard.unitRegion]));
 for(const [i,standard] of standards.entries()){
  const point=anchors[i],offset=standardOffset(point,standard.baseOffset||0,anchors,placed);
  standard.currentOffset=offset;standard.displayPoint={x:point.x+offset,y:point.y};
  if(typeof standard.setOffset==='function')standard.setOffset([offset,0]);
  const element=standard.getElement?.();
  if(element){
   const half=element.offsetWidth/2;
   element.classList.toggle('spaced-right',offset>half);
   element.classList.toggle('spaced-left',offset< -half);
   element.style.setProperty('--standard-displacement',Math.max(0,Math.abs(offset)-half)+'px');
  }
  placed.push(standard.displayPoint);
 }
 layoutMarchLabels();
}
function updateControl(){
 if(state.grandMap&&map.getLayer('grand-control')){
  const aura=map.getSource('grand-political-aura');
  if(aura)aura.setData({type:'FeatureCollection',features:GRAND_SITES.map(site=>({type:'Feature',properties:{color:identity(region(state,site.id)?.owner).map},geometry:{type:'Point',coordinates:[site.lon,site.lat]}}))});
  const pairs=[],borders=[];for(const feature of grandTerritories.features){const r=region(state,feature.properties.id);if(!r)continue;const own=r.owner===state.player;let color=identity(r.owner).map;
   if(currentMapMode==='terrain')color='#cfbf9e';
   else if(currentMapMode==='supply')color=own?(armySupply(state,{owner:state.player,region:r.id})>=.75?'#8ca87d':'#c49b69'):'#ad9c7e';
   else if(currentMapMode==='economy')color=own?(r.tax>=1?'#bb9b5b':'#9b9676'):'#ad9c7e';
   else if(currentMapMode==='stability')color=own?(r.loyalty>=65?'#8ca87d':r.loyalty>=35?'#c49b69':'#b87865'):'#ad9c7e';
   pairs.push(r.id,color);borders.push(r.id,identity(r.owner).map);
  }
  map.setPaintProperty('grand-control','fill-color',['match',['get','id'],...pairs,'#b9a982']);
  // Catchment polygons are useful at theater scale, but their straight edges
  // look like misplaced coastlines when the player zooms in to read terrain.
  const political=['political','military','maritime'].includes(currentMapMode);
  // The reference era polygons have fixed colors. Grand-campaign control is
  // dynamic, so retaining that wash would show obsolete faction ownership.
  map.setPaintProperty('control','fill-opacity',0);
  const clippedWash=updatePoliticalWash(map,state,currentMapMode);
  // The clipped operational cells provide an immediate, land-only fallback
  // during mask decoding or offline play. Point halos can tint open water.
  map.setPaintProperty('grand-political-aura','circle-opacity',0);
  map.setPaintProperty('grand-control','fill-opacity',currentMapMode==='terrain'?0:political?(clippedWash?0:['interpolate',['linear'],['zoom'],4,.34,5.45,.32,6.4,.16,7.15,0]):['interpolate',['linear'],['zoom'],5.5,.22,6.6,.16,7.4,0]);
  map.setPaintProperty('grand-border','line-color',['match',['get','id'],...borders,'#72604f']);
  // Settlement catchment lines are synthetic gameplay partitions. Selection
  // highlights a cell when needed; the base atlas uses the broader outlines.
  map.setPaintProperty('grand-border','line-opacity',0);
  const macroBorders=[];for(const feature of historical.features){const macros=feature.properties.regions||[],owners=[...new Set(state.regions.filter(r=>macros.includes(r.macro)).map(r=>r.owner))];if(macros.length)macroBorders.push(feature.properties.id,identity(owners.length===1?owners[0]:'shared').map)}
  map.setPaintProperty('province-outline','line-color',['match',['get','id'],...macroBorders,'#aa9c75']);
  // The broad macro polygons are only suitable for the campaign overview.
  // Their straight edges cut through the Po plain and coast at regional zoom;
  // the site banners remain the unambiguous control markers there.
  map.setPaintProperty('province-outline','line-opacity',currentMapMode==='terrain'?['interpolate',['linear'],['zoom'],5.2,.14,5.75,0]:['interpolate',['linear'],['zoom'],5.2,.5,5.75,0]);
  map.setPaintProperty('control','fill-color',['match',['get','id'],...macroBorders,'#aa9c75']);
  map.setPaintProperty('control','fill-opacity',0);return;
 }
 if(!map.getLayer('control'))return;
 const pairs=[],borderPairs=[];for(const f of historical.features){const ids=f.properties.regions||[];if(!ids.length)continue;const regions=ids.map(id=>state.regions.find(r=>r.id===id)).filter(Boolean),owners=[...new Set(regions.map(r=>r.owner))],own=regions.filter(r=>r.owner===state.player);let color=identity(owners.length>1?'shared':owners[0]).map;borderPairs.push(f.properties.id,identity(owners.length>1?'shared':owners[0]).map);
 if(currentMapMode==='terrain')color='#9f987a';
 else if(currentMapMode==='military'){color=identity(owners.length>1?'shared':owners[0]).map}
 else if(currentMapMode==='supply'){const value=own.length?own.reduce((v,r)=>v+r.supply,0)/own.length:0;color=!own.length?'#65756d':value>=15?'#86aa83':value>=10?'#c4ab6b':'#ba6b52'}
 else if(currentMapMode==='economy'){const value=own.length?own.reduce((v,r)=>v+r.tax,0)/own.length:0;color=!own.length?'#65756d':value>=7?'#d1af60':value>=4?'#9da877':'#8c7460'}
 else if(currentMapMode==='stability'){const value=own.length?own.reduce((v,r)=>v+r.loyalty,0)/own.length:0;color=!own.length?'#65756d':value>=65?'#83a487':value>=35?'#c2aa6b':'#b36250'}
 pairs.push(f.properties.id,color)}
 map.setPaintProperty('control','fill-color',['match',['get','id'],...pairs,'#aa9c75']);map.setPaintProperty('control','fill-opacity',currentMapMode==='terrain'?.08:currentMapMode==='political'?.30:.38);
 if(map.getLayer('province-outline'))map.setPaintProperty('province-outline','line-color',['match',['get','id'],...borderPairs,'#aa9c75']);
}
function renderLeaders(){
 leaderMarkers.forEach(m=>m.remove());leaderMarkers=[];
 const homes={caesar:'cisalpine',senate:'roma',egypt:'egypt',parthia:'parthia',armenia:'armenia',numidia:'numidia',mauretania:'mauretania',galatia:'galatia',bosporus:'bosporus'};
 for(const id of Object.keys(homes)){
  const home=homes[id],origin=namedPoints[home],controlled=state.regions.filter(r=>r.owner===id&&namedPoints[r.id]);
  if(!controlled.length)continue;
  // Memphis keeps Egypt's overview banner on the Nile plain, clear of the
  // Alexandria city name; fall back to an owned seat if it is lost.
  const anchor=(id==='egypt'?controlled.find(r=>r.id==='t111'):null)||controlled.find(r=>r.id===home)||controlled.sort((a,b)=>{
   const distance=r=>Math.hypot(namedPoints[r.id][0]-origin[0],namedPoints[r.id][1]-origin[1]);
   return distance(a)-distance(b)||a.id.localeCompare(b.id);
  })[0];
  const ids=id===state.player?state.world.leadership[id]:knownLeaders(state,state.player,id),el=document.createElement('button');
  const ruler=ids.map(cid=>n(CHARACTER_CATALOG[cid]?.name)).filter(Boolean).join(' · ')||(lang==='zh'?'领袖未知':'Leader unknown');
  const caption=n(leadershipTitle(id,ids))+' · '+ruler;
  el.className='leader-map-label';el.dataset.faction=id;el.dataset.anchor=anchor.id;
  el.innerHTML=`${factionMark(id,'insignia')}<span><strong>${esc(n(FACTIONS[id].short))}</strong><small>${esc(caption)}</small></span>`;
  el.setAttribute('aria-label',n(FACTIONS[id].short)+' · '+caption);
  el.title=n(FACTIONS[id].short)+' · '+(lang==='zh'?'标在当前控制区；领袖传闻可能过时。点击查看。':'Placed in currently controlled territory; ruler reports may be outdated. Click to inspect.');
  el.onclick=e=>{e.stopPropagation();showFaction(id)};
  // Use the inland side of these seats; Alexandria falls back to its old
  // water-facing placement if Memphis is no longer held.
  const inlandSide=['numidia','mauretania'].includes(id)||(id==='egypt'&&anchor.id==='t111');
  leaderMarkers.push(marker(el,namedPoints[anchor.id],inlandSide?'top':'bottom'));
 }
 requestAnimationFrame(clipLeaderLabels);
}
function clipLeaderLabels(){
 const view=map.getContainer().getBoundingClientRect();
 const placed=[];
 const overlap=(a,b)=>a.left<b.right+3&&a.right+3>b.left&&a.top<b.bottom+3&&a.bottom+3>b.top;
 const occluders=[document.querySelector('.map-controls'),document.querySelector('#atlas-caption')].filter(el=>el&&getComputedStyle(el).display!=='none').map(el=>el.getBoundingClientRect());
 for(const element of document.querySelectorAll('.leader-map-label')){
  element.classList.remove('near-leader');
  element.style.visibility='visible';
  if(getComputedStyle(element).display==='none')continue;
  let box=element.getBoundingClientRect();
  if(placed.some(other=>overlap(box,other))&&document.body.classList.contains('leader-overview')){
   element.classList.add('near-leader');
   box=element.getBoundingClientRect();
  }
  const onMap=box.left>=view.left+4&&box.right<=view.right-4&&box.top>=view.top+4&&box.bottom<=view.bottom-4;
  element.style.visibility=onMap&&!placed.some(other=>overlap(box,other))&&!occluders.some(overlay=>overlap(box,overlay))?'visible':'hidden';
  if(element.style.visibility==='visible')placed.push(box);
 }
}
map.on('moveend',clipLeaderLabels);
map.on('resize',clipLeaderLabels);
let maritimeRetryPending=false,maritimeRouteKey=null;
function seaMarker(el,point,kind,anchor='center',offset=[0,0]){
 const mark=marker(el,point,anchor,offset);
 mark.seaLayout={point,kind,anchor,offset};
 maritimeMarkers.push(mark);
}
function renderMaritime(){
 maritimeMarkers.forEach(m=>m.remove());maritimeMarkers=[];
 const laneOpacity=currentMapMode==='maritime'?.7:0;
 if(map.getLayer('naval-lanes')&&map.getPaintProperty('naval-lanes','line-opacity')!==laneOpacity)map.setPaintProperty('naval-lanes','line-opacity',laneOpacity);
 if(currentMapMode!=='maritime'||!state.naval){
  if(map.getSource('naval-lanes')&&maritimeRouteKey!==''){map.getSource('naval-lanes').setData({type:'FeatureCollection',features:[]});maritimeRouteKey=''}
  return;
 }
 if(!map.getLayer('control')){
  if(!campaignReady&&!maritimeRetryPending){maritimeRetryPending=true;onCampaignReady(()=>{maritimeRetryPending=false;renderMaritime()})}
  return;
 }
 if(!map.getSource('naval-lanes')){
  map.addSource('naval-lanes',{type:'geojson',tolerance:0,data:{type:'FeatureCollection',features:[]}});
  map.addLayer({id:'naval-lanes',type:'line',source:'naval-lanes',paint:{'line-color':['match',['get','status'],'blockade','#bd6553','raid','#bd6553','piracy','#bd9c63','#afd5d5'],'line-width':2,'line-opacity':0,'line-dasharray':[3,2]}},'po-historic-band');
  maritimeRouteKey=null;
 }
 const intel=maritimeMapIntel(state,state.player);
 const routeKey=JSON.stringify(intel.routes);
 if(routeKey!==maritimeRouteKey){
  const features=intel.routes.map(route=>{const points=tradeCorridors[route.id];return points?{type:'Feature',properties:{routeId:route.id,status:route.status},geometry:Array.isArray(points[0][0])?{type:'MultiLineString',coordinates:points}:{type:'LineString',coordinates:points}}:null}).filter(Boolean);
  map.getSource('naval-lanes').setData({type:'FeatureCollection',features});
  maritimeRouteKey=routeKey;
 }
 if(map.getPaintProperty('naval-lanes','line-opacity')!==laneOpacity)map.setPaintProperty('naval-lanes','line-opacity',laneOpacity);
 const zonePoint=id=>SEA_ZONES.find(zone=>zone.id===id)?.point;
 const addBadge=(className,label,title,point,section,anchor='center',offset=[0,0])=>{
  if(!point)return;
  const el=document.createElement('button');el.className=className;el.textContent=label;el.title=title;el.onclick=event=>{event.stopPropagation();showNaval(section)};
  seaMarker(el,point,'port',anchor,offset);
 };
 for(const zone of SEA_ZONES){const el=document.createElement('button');el.className='sea-zone';el.textContent=n(zone.name);el.title=lang==='zh'?'海上作战区；航行按相邻海域逐月推进。':'Sea zone; fleets cross connected waters each month.';el.onclick=event=>{event.stopPropagation();map.flyTo({center:zone.point,zoom:6});showNaval('intelligence')};seaMarker(el,zone.point,'zone')}
 // Lay out operational badges together so reports never cover a friendly count.
 const groups=new Map();
 const zoneBadge=(zone,className,label,title,section)=>{
  if(!zonePoint(zone))return;
  let group=groups.get(zone);
  if(!group){
   group=document.createElement('div');group.className='sea-contacts';group.dataset.zone=zone;
   groups.set(zone,group);
  }
  const button=document.createElement('button');
  button.className=className;button.textContent=label;button.title=title;
  button.setAttribute('aria-label',title);
  button.onclick=event=>{event.stopPropagation();showNaval(section)};
  group.append(button);
 };
 for(const fleet of state.naval.fleets.filter(item=>item.owner===state.player&&Object.values(item.ships).some(Boolean))){
  const count=Object.values(fleet.ships).reduce((sum,value)=>sum+value,0);
  zoneBadge(fleet.zone,'fleet-map-marker','⚓ '+count,n(fleet.name)+' · '+count+(lang==='zh'?' 艘':' ships'),'fleets');
 }
 for(const sighting of reportedHostileFleets(state,state.player)){
  zoneBadge(sighting.zone,'fleet-map-marker reported','? ⚓',campaignDate(sighting.year,sighting.month,lang)+' · '+(lang==='zh'?'敌舰目击记录':'Enemy fleet sighting'),'intelligence');
 }
 const facilityNames={'shipyard':['Shipyard','造船厂'],'dockyard':['Dockyard','修船坞'],'naval-depot':['Naval depot','海军补给站'],'coastal-fort':['Coastal fort','海岸工事'],warehouse:['Warehouse','仓库'],'naval-training':['Naval training','海军训练场']};
 for(const port of intel.ports){
  const place=state.regions.find(region=>region.id===port.id),point=namedPoints[port.id];
  if(port.facilities.length)addBadge('naval-port',port.facilities.includes('shipyard')?'⚒':'⚓',`${n(place.name)} · ${port.facilities.map(id=>n(facilityNames[id])).join(', ')}`,point,'yards','top',[0,19]);
  if(port.blockaded)addBadge('maritime-alert blockade','⊘',`${n(place.name)} · ${lang==='zh'?'港口正受封锁':'Port is blockaded'}`,point,'reports','top',[23,23]);
 }
 for(const blockade of intel.blockades){
  const place=state.regions.find(region=>region.id===blockade.port);
  if(place)addBadge('maritime-alert blockade','⊘',`${n(place.name)} · ${blockade.active?(lang==='zh'?'己方封锁生效':'Friendly blockade in force'):(lang==='zh'?'己方封锁命令尚未生效':'Friendly blockade not yet effective')}`,namedPoints[blockade.port],'fleets','top',[-23,23]);
 }
 for(const convoy of intel.convoys)zoneBadge(convoy.zone,'maritime-alert convoy','▰',(lang==='zh'?'己方海上补给':'Friendly maritime supply')+' · '+convoy.cargo+(lang==='zh'?' 粮':' food'),'reports');
 for(const hazard of intel.hazards)zoneBadge(hazard.zone,'maritime-alert hazard','⚠',campaignDate(hazard.year,hazard.month,lang)+' · '+(hazard.kind==='raid'?(lang==='zh'?'商路遇袭报告':'Trade raid report'):(lang==='zh'?'海盗活动报告':'Piracy report')),'reports');
 for(const [zone,group] of groups)seaMarker(group,zonePoint(zone),'contact','bottom',[0,-16]);
 layoutMaritime();
}
function armyDisplayPoint(unit){
 if(unit.owner!==state.player||!unit.move?.sea)return namedPoints[unit.region];
 const convoy=state.naval?.fleets.find(f=>f.id===unit.move.transportFleetId&&f.owner===unit.owner);
 return (convoy?.port&&namedPoints[convoy.port])||SEA_ZONES.find(zone=>zone.id===convoy?.zone)?.point||namedPoints[unit.region];
}
function renderArmies(){
 document.body.classList.toggle('grand-campaign',!!state.grandMap);
 Object.assign(cityTheater,originalCityTheater);if(state.grandMap)for(const site of GRAND_SITES){const key=site.site[0].toUpperCase();if(key in cityTheater)cityTheater[key]=site.id}
 updateControl();renderLeaders();
 densityMarkers.forEach(m=>m.remove());densityMarkers=[];
 for(const mark of (state.warCouncilMarks||[]).filter(x=>x.owner===state.player&&namedPoints[x.regionId])){const badge=document.createElement('button');badge.className='recon-map-mark';badge.textContent='⌕';badge.title=(lang==='zh'?'军议待侦察：':'War Council recon target: ')+n(region(state,mark.regionId).name);badge.onclick=e=>{e.stopPropagation();showRegion(region(state,mark.regionId))};densityMarkers.push(marker(badge,namedPoints[mark.regionId],'top',[18,-16]))}
 if(state.grandMap&&currentMapMode==='supply')for(const r of supplySources(state,state.player)){if(!namedPoints[r.id])continue;const badge=document.createElement('div');badge.className='supply-source';badge.textContent=r.port?'⚓':'✚';badge.title=(lang==='zh'?'己方补给源：':'Friendly supply source: ')+n(r.name);densityMarkers.push(marker(badge,namedPoints[r.id],'top',[0,20]))}
 if(state.grandMap&&currentMapMode==='supply')for(const id of supplyBottlenecks(state,state.player)){if(!namedPoints[id])continue;const site=region(state,id),badge=document.createElement('div');badge.className='supply-bottleneck';badge.textContent='◆';badge.title=(lang==='zh'?'关键补给节点：失去此地将切断至少一支当前已连通己军的陆上补给线。地方储粮或运输仍可能提供部分补给。':'Critical supply node: losing it would cut the mapped land route of at least one currently connected friendly army. Local stores or transport may still provide some supply.')+' '+n(site.name);densityMarkers.push(marker(badge,namedPoints[id],'top',[19,15]))}
 if(state.grandMap&&currentMapMode==='supply')for(const a of state.armies.filter(x=>x.owner===state.player&&x.men>0&&encircled(state,x))){const badge=document.createElement('div');badge.className='supply-isolated';badge.textContent='!';badge.title=lang==='zh'?'军队被切断补给':'Army supply cut off';densityMarkers.push(marker(badge,namedPoints[a.region],'top',[15,28]))}
 if(currentMapMode==='military')for(const r of state.regions){const stationed=state.armies.filter(a=>a.owner===state.player&&a.region===r.id&&!a.move?.sea&&a.men>0).reduce((v,a)=>v+a.men,0);if(!stationed||!namedPoints[r.id])continue;const badge=document.createElement('div');badge.className='density-counter';badge.textContent=`◎ ${(stationed/1000).toFixed(1)}k`;badge.title=(lang==='zh'?'己方驻军：':'Friendly troops: ')+stationed.toLocaleString();densityMarkers.push(marker(badge,namedPoints[r.id],'top',[0,36]))}
 armyMarkers.forEach(m=>m.remove());armyMarkers=[];
 const stacks={};const legacyEagle=loadProfile().banner==='eagle'&&['caesar','senate'].includes(state.player);const visible=[...state.armies.filter(a=>a.owner===state.player&&a.men>0),...reportedArmies(state,state.player)];for(const unit of visible.filter(a=>armyDisplayPoint(a))){const point=armyDisplayPoint(unit),convoy=unit.owner===state.player&&unit.move?.sea&&state.naval?.fleets.find(f=>f.id===unit.move.transportFleetId),stackKey=convoy?.zone?`sea:${convoy.zone}`:unit.region,stack=stacks[stackKey]||0;stacks[stackKey]=stack+1;
  const el=document.createElement('button');const eagle=legacyEagle&&unit.owner===state.player;el.className=`army ${unit.owner} ${activeArmy===unit.id?'selected':''} ${eagle?'legacy-eagle':''}`;el.dataset.army=unit.id;el.setAttribute('aria-label',`${t('inspect')} ${n(unit.name)}`);el.title=`${n(unit.name)} · ${n(FACTIONS[unit.owner].short)} · ${unit.owner===state.player?unit.men.toLocaleString():(lang==='zh'?'兵力未知':'strength unknown')} · ${unit.reported?(lang==='zh'?'报告于':'Reported ')+campaignDate(unit.year,unit.month,lang):unit.move?t('marching'):unit.siege?t('siege'):t('ready')}`;
  const kit=identity(unit.owner),designation=unit.id==='xiii'?'XIII':unit.id==='pompey'?'POMP':unit.id==='italy'?'ITAL':unit.id==='viii'?'GAL':unit.id==='spain'?'HISP':kit.abbr;
  el.style.setProperty('--unit-primary',kit.primary);el.style.setProperty('--unit-accent',kit.accent);
  el.innerHTML=`<span class="standard-pole"></span><span class="standard-field">${factionMark(unit.owner,'standard')}${eagle?eagleMark({size:14}):''}</span><span class="counter-text"><strong>${designation}</strong><small>${unit.owner===state.player?(unit.men/1000).toFixed(1)+'K':'?'} ${unit.reported?'':unit.move?'›':unit.siege?'•':''}</small></span>`;
  el.addEventListener('click',e=>{e.stopPropagation();activeArmy=unit.id;previewDestination='';renderArmies();showArmy(unit);renderReach(unit);emit('army',unit.id)});const standard=marker(el,point,'bottom',[stack*58,0]);standard.unitRegion=unit.region;standard.unitPoint=point;standard.baseOffset=stack*58;armyMarkers.push(standard);
 }
 for(const a of state.armies.filter(a=>a.owner===state.player&&a.move&&namedPoints[a.region]&&namedPoints[a.move.to])){const from=namedPoints[a.region],to=namedPoints[a.move.to],el=document.createElement('div');el.className='arrow-wrap';el.title=n(region(state,a.move.to).name);el.innerHTML=`<span class="destination-arrow" style="transform:rotate(${Math.atan2(to[0]-from[0],to[1]-from[1])*180/Math.PI}deg)"></span>`;armyMarkers.push(marker(el,to))}
 if(map.getSource('marches')){
  const features=state.armies.filter(a=>a.owner===state.player&&a.move&&namedPoints[a.region]&&namedPoints[a.move.to]).flatMap(a=>{
   const leg={id:a.move.to};
   return previewRouteFeatures(a,{ok:true,path:[leg]},namedPoints[a.region],namedPoints[leg.id])
    .map(feature=>({...feature,properties:{...feature.properties,owner:a.owner,army:a.id}}));
  });
  map.getSource('marches').setData({type:'FeatureCollection',features});
 }
 renderMaritime();
 if(currentMapMode!=='maritime')layoutArmyStandards();
 syncSiteCrowding();reviewSettledSites();
}
function clearReach(){reachMarkers.forEach(m=>m.remove());reachMarkers=[];if(map.getSource('preview'))map.getSource('preview').setData({type:'FeatureCollection',features:[]})}
const previewRouteFeature=(coordinates,mode='ordinary')=>({type:'Feature',properties:{mode},geometry:{type:'LineString',coordinates}});
function previewRouteFeatures(unit,plan,from,to){
 if(!state.grandMap||!plan.ok)return [previewRouteFeature([from,to])];
 let previous=unit.region;
 return plan.path.flatMap(step=>{
  const coordinates=grandRouteCoordinates(previous,step.id),riverLegs=grandRouteRiverApproachLegs(previous,step.id);
  const riverAtStart=previous==='t062'||previous==='t046'||previous==='narbo';previous=step.id;
  if(!riverLegs||coordinates.length<=riverLegs+1)return [previewRouteFeature(coordinates)];
  return riverAtStart?
   [previewRouteFeature(coordinates.slice(0,riverLegs+1),'river'),previewRouteFeature(coordinates.slice(riverLegs))]:
   [previewRouteFeature(coordinates.slice(0,-riverLegs)),previewRouteFeature(coordinates.slice(-riverLegs-1),'river')];
 });
}
function riverBreakdown(path){
 return path.filter(step=>step.river).map(step=>{
  const zh=lang==='zh',name=step.riverName?.[zh?1:0];
  const heading=zh?'河道渡口'+(name?'（'+name+'）':''):'River crossing'+(name?' ('+name+')':'');
  if(step.existingBridges>=step.riverCount)return zh?` · ${heading}：古道已有两座桥梁，不额外延误。`:` · ${heading}: two existing road bridges, no crossing delay.`;
  if(step.riverCount>2){
   const count=step.riverCount,delay=step.riverDelay;
   return zh?` · ${heading}：渡河延误 ${delay} 个月。共 ${count} 处渡口，两端各建一座桥后仍需 ${count-2} 个月渡河。`:
    ` · ${heading}: crossing delay ${delay} ${delay===1?'month':'months'}. Of ${count} crossings, bridges at both ends can offset two. At least ${count-2} ${count===3?'month remains':'months remain'}.`;
  }
  if(step.riverCount===2){
   const delay=step.riverDelay;
   return zh?` · ${heading}：渡河延误 ${delay} 个月。路线两端的桥梁工程各抵消一处渡河延误。`:
    ` · ${heading}: crossing delay ${delay} ${delay===1?'month':'months'}. A bridge project at each end offsets one crossing apiece.`;
  }
  if(step.riverDelay===0)return zh?` · ${heading}：已有桥梁，渡河不再延误。`:` · ${heading}: bridged, no crossing delay.`;
  return zh?` · ${heading}：两端建桥可减少最多1个月延误`:` · ${heading}: a bridge at either end can remove up to 1 month of delay`;
 }).join('');
}
// Fit buttons beside occupied rectangles. Offset only the label,
 // never the city, route or standard. Recompute from projected anchors on zoom.
function layoutMarchLabels(){
 if(!reachMarkers.length||typeof map.project!=='function')return;
 const occupied=[];
 for(const mark of armyMarkers){
  const el=mark.getElement?.(),p=mark.displayPoint;
  if(!p||!el)continue;
  const w=el.offsetWidth/2;
  // Leave room for the settlement caption below the standard.
  occupied.push([p.x-w-36,p.y-el.offsetHeight,p.x+w+12,p.y+24]);
 }
 for(const mark of reachMarkers){
  const el=mark.getElement?.();
  if(!el?.classList.contains('reachable-destination'))continue;
  const p=map.project(mark.getLngLat()),w=el.offsetWidth/2,h=el.offsetHeight;
  const gap=parseFloat(getComputedStyle(el).marginTop)||0;
  const x=p.x,y=p.y+gap;
  const candidates=[[0,0]];
  for(const [left,top,right,bottom] of occupied){
   candidates.push([left-5-w-x,0],[right+5+w-x,0],[0,top-5-h-y],[0,bottom+5-y]);
  }
  candidates.sort(([a,b],[c,d])=>a*a+b*b-c*c-d*d);
  for(const [dx,dy] of candidates){
   const box=[x+dx-w,y+dy,x+dx+w,y+dy+h];
   if(occupied.some(([l,t,r,b])=>box[0]<r+4&&box[2]>l-4&&box[1]<b+4&&box[3]>t-4))continue;
   occupied.push(box);
   if(mark.labelX!==dx||mark.labelY!==dy){mark.setOffset([dx,dy]);mark.labelX=dx;mark.labelY=dy}
   break;
  }
 }
}
function renderReach(unit){
 clearReach();if(!unit||unit.owner!==state.player||unit.move||unit.siege)return;
 for(const link of adjacent(unit.region,state)){const plan=previewMarch(state,unit.id,link.to),point=namedPoints[link.to];if(!plan.ok||!point)continue;const dest=region(state,link.to),el=document.createElement('button');el.className=`reachable-destination ${plan.hostile?'hostile':''} ${previewDestination===link.to?'chosen':''}`;el.setAttribute('aria-label',`${t('destination')}: ${n(dest.name)}`);el.innerHTML=`<span class="reach-name">${esc(n(dest.name))} · </span><span class="reach-time">${plan.months}${lang==='zh'?'月':'m'}</span>`;el.onclick=e=>{e.stopPropagation();previewDestination=link.to;showArmy(unit);emit('preview',link.to)};reachMarkers.push(marker(el,point,'top'))}
 layoutMarchLabels();
 if(previewDestination&&namedPoints[unit.region]&&namedPoints[previewDestination]&&map.getSource('preview')){const from=namedPoints[unit.region],to=namedPoints[previewDestination],plan=previewMarch(state,unit.id,previewDestination),features=previewRouteFeatures(unit,plan,from,to),coordinates=features.flatMap((feature,index)=>feature.geometry.coordinates.slice(index?1:0));map.getSource('preview').setData({type:'FeatureCollection',features});const previous=coordinates.at(-2)||from,arrow=document.createElement('div');arrow.className='arrow-wrap';arrow.innerHTML=`<span class="destination-arrow" style="transform:rotate(${Math.atan2(to[0]-previous[0],to[1]-previous[1])*180/Math.PI}deg)"></span>`;reachMarkers.push(marker(arrow,to))}
 const detail=document.querySelector('.preview-detail');if(state.grandMap&&detail){detail.querySelector('.route-breakdown')?.remove();if(previewDestination){const plan=previewMarch(state,unit.id,previewDestination);if(plan.ok){const small=document.createElement('small');small.className='route-breakdown';const pass=plan.path.some(step=>step.pass==='via-flaminia')?(lang==='zh'?' · 弗拉米尼亚大道：亚平宁山口，行军及补给较慢（路线近似）':' · Via Flaminia: Apennine crossing slows march and supply (approximate route)'):'';const river=riverBreakdown(plan.path);small.textContent=(lang==='zh'?'途经：':'Route: ')+plan.path.map(step=>n(region(state,step.id).name)).join(' → ')+` · ${monthCount(plan.months,'月')}`+pass+river;if(plan.path.some(step=>step.ancientRiverApproach==='Neretva'))small.textContent+=lang==='zh'?' · 纳罗纳：内雷特瓦河入口为示意，前49年的河道和大军登陆规模未被测定。':' · Narona: schematic Neretva approach; the 49 BCE channel and large-force landing capacity are not surveyed.';if(plan.path.some(step=>step.ancientRiverApproach==='Pelusiac'))small.textContent+=lang==='zh'?' · 佩卢西乌姆：古代佩卢西亚克河口通海；此航线按现代海岸示意，前49年的岸线和登陆规模未被测定。':' · Pelusium: the ancient Pelusiac mouth reached the sea; this route follows modern coast data, not a surveyed 49 BCE shoreline or landing capacity.';if(plan.path.some(step=>step.ancientRiverApproach==='Baetis'))small.textContent+=lang==='zh'?' · 希斯帕利斯：斯特拉波记述贝提斯河可通较大型商船；此河口航线为示意，不能据此断定前49年的河道或整支军队的通航能力。青色虚线表示河道与河口示意，金色虚线表示开海航段。':' · Hispalis: Strabo describes sizable merchant vessels on the Baetis; this schematic estuary route does not establish the 49 BCE channel or capacity for an embarked army. Teal dashes mark the schematic river and estuary; gold dashes mark the open-sea leg.';if(plan.path.some(step=>step.ancientRiverApproach==='Fossa Mariana'))small.textContent+=lang==='zh'?' · 阿雷拉特：凯撒记述前49年在此造舰并驶往马西利亚。续航恩波里埃是游戏中的航道，并无前49年整军航行的记载。青色虚线是罗讷河与马里乌斯运河的示意入口；当年的确切河道及整支陆军通航能力均未证实。金色虚线表示开海航段。':' · Arelate: Caesar reports warships built here and brought to Massilia in 49 BCE. The onward Emporiae voyage is a game corridor, not a documented 49 BCE expedition. The teal Rhône/Marius canal approach is schematic; neither its exact course nor army-scale capacity is verified. Gold dashes mark open sea.';if(plan.path.some(step=>step.ancientRiverApproach==='Atax lagoon'))small.textContent+=lang==='zh'?' · 纳博：前49年前后的港口由古阿塔克斯河与潟湖接海；青色虚线仅示意入口，金色虚线表示开海。史料没有证实此确切河道或整军至马西利亚的航行。':' · Narbo: its late-Republican harbor used the Atax and lagoon to reach the sea. The teal approach is schematic; gold marks open water. Neither this exact channel nor an army voyage to Massilia is documented.';detail.append(small)}}}
}
function showArmy(unit){
 activeInfo=null;activeFaction=null;activeBattle=null;activeArmy=unit.id;const kit=identity(unit.owner);document.querySelector('.selection').style.setProperty('--selection-accent',kit.accent);
 const loc=region(state,unit.region), f=state.factions[unit.owner];
 const convoy=unit.owner===state.player&&unit.move?.sea?state.naval?.fleets.find(fleet=>fleet.id===unit.move.transportFleetId&&fleet.owner===unit.owner):null;
 const seaZone=convoy&&SEA_ZONES.find(zone=>zone.id===convoy.zone);
 const locationLabel=convoy?(convoy.port?n(region(state,convoy.port)?.name):`${n(seaZone?.name)|| (lang==='zh'?'海上':'At sea')} · ${lang==='zh'?'出发地':'from'} ${n(loc.name)}`):n(loc.name);
 const pendingOrder=unit.reconPending?.kind==='reinforce'?(lang==='zh'?'增援集结中':'Reinforcements assembling'):unit.reconPending?.kind==='probe'?(lang==='zh'?'接敌试探后休整中':'Recovering after probe'):unit.reconPending?(lang==='zh'?'斥候侦察中':'Scouts in the field'):null;
 const order=unit.trainingRemaining?(lang==='zh'?'训练中':'Training'):unit.move?.returning?(lang==='zh'?'运兵舰队返航中':'Returning by sea'):unit.move?`${t('marching')} → ${n(region(state,unit.move.to).name)} (${monthCount(unit.move.remaining)})`:unit.siege?`${t('siege')} (${monthCount(unit.siege.remaining)})`:pendingOrder?`${pendingOrder} (${monthCount(unit.reconPending.remaining)})`:t('ready');
 inspect(n(unit.name),unit.owner===state.player?`${t('commander')}: ${n(unit.commander)} · ${unit.men.toLocaleString()} ${t('soldiers')}`:(lang==='zh'?`外国军队；上次报告于${campaignDate(unit.year,unit.month,lang)}，当前位置和兵力未知。`:`Foreign army; last reported ${campaignDate(unit.year,unit.month,lang)}. Current position and strength are unknown.`));
 if(unit.owner!==state.player){document.querySelector('#lab-orders').textContent=lang==='zh'?'上次报告称这支军队属于另一势力；现状未知。':'The last report attributed this army to another faction; its current status is unknown.';if(CHARACTER_CATALOG[unit.commanderId]){const button=document.createElement('button');button.className='identity-focus-map';button.textContent=(lang==='zh'?'上次报告的指挥官：':'Reported commander: ')+n(CHARACTER_CATALOG[unit.commanderId].name)+(lang==='zh'?'（可能过时）':' (may be outdated)');button.onclick=()=>characterUI.show(unit.commanderId);document.querySelector('#command-detail').append(button)}return}
 const actualSupply=armySupply(state,unit),cutOff=encircled(state,unit);
 const projectedLoss=!unit.move?.sea&&actualSupply<.5&&unit.men>0?Math.max(1,Math.round(unit.men*(cutOff?.06:.02))):0;
 const supplyStatus=unit.move?.sea?(lang==='zh'?'随舰航行 · 不计陆路断补伤亡':'Embarked · no land-route attrition'):cutOff?(lang==='zh'?'补给线被切断':'Route cut off'):actualSupply<.5?(lang==='zh'?'补给线薄弱':'Weak route'):(lang==='zh'?'补给线可用':'Route open');
 if(projectedLoss)document.querySelector('#selection-detail').insertAdjacentHTML('beforeend',`<span class="supply-risk">${lang==='zh'?`若条件不变，下月实际补给可能额外损失约${projectedLoss.toLocaleString()}名士兵、至多${cutOff?5:2}点士气。`:`If unchanged, operational supply may cost about ${projectedLoss.toLocaleString()} soldiers and up to ${cutOff?5:2} morale next month.`}</span>`);
 if(f.food<0)document.querySelector('#selection-detail').insertAdjacentHTML('beforeend',`<span class="supply-risk">${lang==='zh'?'国库粮食已不足；即使当地补给充足，全国缺粮仍会造成额外损失。':'National food is below zero; shortages can cause additional losses even when local supply is sound.'}</span>`);
 if(f.treasury<0)document.querySelector('#selection-detail').insertAdjacentHTML('beforeend',`<span class="supply-risk">${lang==='zh'?'国库已负债；若月末仍低于零，所有军队士气−4、国家稳定度另受3点惩罚（士气最低20），即使当地补给充足也一样。':'Treasury is in debt. If it remains negative at monthly settlement, every army loses 4 morale and national stability takes a 3-point penalty (morale floor 20), even with full local supply.'}</span>`);
 const nearby=adjacent(unit.region,state).filter(x=>!x.sea&&region(state,x.to).owner!==unit.owner&&(previewMarch(state,unit.id,x.to).ok||unit.reconPending?.regionId===x.to));
 if(nearby.length){const target=nearby.find(x=>x.to===unit.reconPending?.regionId)||nearby.find(x=>x.to===previewDestination)||nearby[0],report=latestRecon(state,unit.owner,target.to),box=document.createElement('div');box.className='recon-actions';box.innerHTML=`<strong>${lang==='zh'?'军事侦察 · 邻近陆路目标：'+esc(n(region(state,target.to).name)):'MILITARY RECON · NEARBY LAND TARGET: '+esc(n(region(state,target.to).name))}</strong>${reconSummaryHtml(report,lang)}${['scouts','probe'].map(action=>reconResourceNotice(f,action,lang)).filter(Boolean).map(note=>`<p class="route-warning">${esc(note)}</p>`).join('')}<button id="send-scouts" ${unit.reconPending?'disabled':''}>${lang==='zh'?'派斥候 · 4国库／2粮／1月':'SEND SCOUTS · 4¤ / 2 food / 1 month'}</button><button id="probe-positions" ${unit.reconPending?'disabled':''}>${lang==='zh'?'试探敌阵 · 3粮／休整1月／可能伤亡':'PROBE POSITIONS · 3 food / 1 month recovery / possible losses'}</button><button id="delay-attack">${lang==='zh'?'延迟进攻 · 推进一月':'DELAY ATTACK · 1 month'}</button><p class="recon-feedback" role="status"></p>`;document.querySelector('#command-detail').append(box);box.querySelector('#send-scouts').onclick=()=>{const out=sendScouts(state,unit.id,target.to);box.querySelector('.recon-feedback').textContent=out.ok?(lang==='zh'?'斥候已出发；推进一月后回报。':'Scouts dispatched; advance one month for a report.'):reconFailureText(out.reason,'scouts',f,lang);if(out.ok){renderArmies();showArmy(unit);renderHud();emit('scouts',target.to)}};box.querySelector('#probe-positions').onclick=()=>{const out=probePositions(state,unit.id,target.to);box.querySelector('.recon-feedback').textContent=out.ok?(lang==='zh'?`接敌试探，己方伤亡 ${out.loss}；敌方可能察觉。`:`Probe completed, ${out.loss} friendly casualties; enemy may detect it.`):reconFailureText(out.reason,'probe',f,lang);if(out.ok){renderArmies();showArmy(unit);renderHud();emit('probe',target.to)}};box.querySelector('#delay-attack').onclick=()=>{const out=unit.reconPending?{ok:true}:delayAttack(state,unit.id,target.to);if(out.ok){emit('delay',target.to);advanceTurn()}}}
 const reconBox=document.querySelector('#command-detail .recon-actions');
 document.querySelector('#command-detail').innerHTML=`<div class="identity-header">${factionMark(unit.owner,'banner')}<span><small>${lang==='zh'?'军队所属':'MILITARY COMMAND'}</small><strong>${esc(n(FACTIONS[unit.owner].name))}</strong></span></div><div class="detail-grid"><span>${t('faction')}</span><b>${esc(n(FACTIONS[unit.owner].short))}</b><span>${t('location')}</span><b>${esc(locationLabel)}</b><span title="${lang==='zh'?'士气影响战力；战败或负债会降低士气。':'Morale affects combat strength; defeat and debt can reduce it.'}">${t('morale')} ⓘ</span><b>${unit.morale}</b><span title="${lang==='zh'?'经验增加战斗力；战斗后增加。':'Experience increases combat power and grows after battle.'}">${t('experience')} ⓘ</span><b>${unit.experience} / 5</b><span title="${lang==='zh'?'目前仅供参考，不施加额外限制。':'Informational only; no additional cap is currently enforced.'}">${t('supply')} ⓘ</span><b>${unit.move?.sea?'—':`${loc.supply},000`}</b><span>${unit.move?.sea?(lang==='zh'?'舰队存粮':'Convoy stores'):(lang==='zh'?'实际补给':'Operational supply')}</span><b>${Math.round(actualSupply*100)}% · ${supplyStatus}</b><span>${t('food')}</span><b>${f.food}</b><span>${t('status')}</span><b>${esc(order)}</b></div>`;
 if(reconBox){
  document.querySelector('#command-detail').append(reconBox);
  const councilTarget=nearby.find(x=>x.to===unit.reconPending?.regionId)||nearby.find(x=>x.to===previewDestination)||nearby[0],intel=assessment(state,unit.id,councilTarget.to,previewMarch(state,unit.id,councilTarget.to)),marked=(state.warCouncilMarks||[]).some(x=>x.owner===state.player&&x.regionId===councilTarget.to);
  const council=document.createElement('section');council.className='war-council';
  council.innerHTML=`<h3>${lang==='zh'?'军议':'WAR COUNCIL'} · ${esc(n(region(state,councilTarget.to).name))}</h3><p>${lang==='zh'?'顾问判断':'Adviser assessment'}: ${esc(adviserAssessment(intel,lang))}</p><button data-council-mark>${marked?(lang==='zh'?'取消侦察标记':'REMOVE RECON MARK'):(lang==='zh'?'标记此地待侦察':'MARK FOR RECON')}</button><button data-council-scout ${unit.reconPending?'disabled':''}>${lang==='zh'?'请求斥候情报':'REQUEST SCOUTS'}</button><button data-council-revise>${lang==='zh'?'修改进攻目标':'REVISE ATTACK PLAN'}</button>${intel.reports.length>1?`<details><summary>${lang==='zh'?'比较各期报告':'COMPARE DATED REPORTS'}</summary>${intel.reports.map(x=>`<p>${esc(reconLabel(x.source,lang))} · ${esc(reconDate(x.observationYear,x.observationMonth,lang))} · ${x.min==null?(lang==='zh'?'兵力不明':'strength unknown'):`${Number(x.min).toLocaleString()}–${Number(x.max).toLocaleString()}`} · ${esc(reconLabel(x.confidence,lang))}</p>`).join('')}</details>`:''}`;
  document.querySelector('#command-detail').append(council);
  council.querySelector('details summary')?.insertAdjacentHTML('afterend',`<p>${lang==='zh'?'只有同月观察、来源不同的报告才能相互印证或构成冲突；不同时期的差异可能来自敌军移动。':'Only separate sources observing the same month can corroborate or conflict; differences across months may reflect enemy movement.'}</p>`);
  council.querySelector('[data-council-mark]').onclick=()=>{markReconRegion(state,unit.id,councilTarget.to);renderArmies();showArmy(unit)};
  council.querySelector('[data-council-scout]').onclick=()=>{const out=sendScouts(state,unit.id,councilTarget.to);if(out.ok){renderHud();showArmy(unit)}else council.querySelector('p').textContent=reconFailureText(out.reason,'scouts',f,lang)};
  council.querySelector('[data-council-revise]').disabled=!!unit.reconPending;
  council.querySelector('[data-council-revise]').onclick=()=>{previewDestination='';showArmy(unit);document.querySelector('#lab-orders select')?.focus()};
 }
 if(unit.characterId){const btn=document.createElement('button');btn.className='identity-focus-map';btn.textContent=lang==='zh'?'查看指挥官':'VIEW COMMANDER';btn.onclick=()=>characterUI.show(unit.characterId);document.querySelector('#command-detail').prepend(btn)}
 if(!unit.move&&!unit.siege){const options=availableCommanders(state,unit.id),box=document.createElement('div');box.className='mission-box';box.innerHTML=`<strong>${lang==='zh'?'任命指挥官':'APPOINT COMMANDER'}</strong><p>${lang==='zh'?'仅可任命同战区、未指挥其他军队、没有行政任命且能够履职的己方人物。原指挥官卸任后留在战区；军队基础指挥评级不变；人物每指挥一场战斗可使自身指挥战力提高2%，最多10%，健康也影响战斗。':'Choose an available friendly person in the same theater who holds no administrative assignment. The former commander remains in the theater. The army’s base rating stays unchanged. A person gains 2% command power per battle, up to 10%, and health also affects combat.'}</p>`+(options.length?`<select id="commander-choice" aria-label="${lang==='zh'?'指挥官人选':'Commander candidate'}">${options.map(id=>`<option value="${esc(id)}">${esc(n(CHARACTER_CATALOG[id]?.name))}</option>`).join('')}</select><button id="commander-appoint">${lang==='zh'?'任命':'APPOINT'}</button><div id="commander-feedback" role="status"></div>`:`<p>${lang==='zh'?'此战区没有可用人选。':'No eligible person is available in this theater.'}</p>`);document.querySelector('#command-detail').append(box);const action=box.querySelector('#commander-appoint');if(action)action.onclick=()=>{const id=box.querySelector('#commander-choice').value,out=box.querySelector('#commander-feedback');out.textContent=(lang==='zh'?'确认任命：':'Confirm appointment: ')+n(CHARACTER_CATALOG[id]?.name)+' ';const confirm=document.createElement('button');confirm.textContent=lang==='zh'?'确认':'CONFIRM';out.append(confirm);confirm.onclick=()=>{if(appointCommander(state,unit.id,id).ok){renderArmies();showArmy(unit)}else out.textContent=lang==='zh'?'无法任命，请检查人物和军队状态。':'Unavailable; check the person and army.'}}}
 if(unit.characterId&&!unit.move&&!unit.siege){const box=document.createElement('div');box.className='mission-box';box.innerHTML=`<button id="commander-release">${lang==='zh'?'解除当前指挥':'RELIEVE COMMANDER'}</button><div id="commander-release-feedback" role="status"></div>`;document.querySelector('#command-detail').append(box);box.querySelector('#commander-release').onclick=()=>{const out=box.querySelector('#commander-release-feedback');out.textContent=lang==='zh'?'确认解除指挥；人物仍在此战区。':'Confirm relief; the person remains in this theater. ';const confirm=document.createElement('button');confirm.textContent=lang==='zh'?'确认':'CONFIRM';out.append(confirm);confirm.onclick=()=>{if(releaseCommander(state,unit.id).ok){renderArmies();showArmy(unit)}else out.textContent=lang==='zh'?'无法解除，请检查军队状态。':'Unavailable; check the army.'}}}
 const controls=document.querySelector('#lab-orders');controls.hidden=false;controls.replaceChildren();
 if(unit.owner!==state.player){controls.textContent=lang==='zh'?'这支军队由另一势力控制，无法下令。':'This army belongs to another faction and cannot receive your orders.';return}
 if(!unit.move&&!unit.siege&&!unit.reconPending&&!unit.trainingRemaining&&loc.owner===unit.owner&&(unit.experience<5||unit.morale<100)){const drill=document.createElement('button');drill.className='coordinate-order';drill.textContent=lang==='zh'?(unit.experience>=5?'老兵休整 · 至多恢复6士气 · 8国库/2粮/1月':'野战训练 · 8国库/2粮/1月'):(unit.experience>=5?'VETERAN REST · UP TO +6 MORALE · 8¤ / 2 food / 1 month':'FIELD TRAINING · 8¤ / 2 food / 1 month');drill.disabled=unit.experience>=5&&actualSupply<.5;drill.title=drill.disabled?(lang==='zh'?'需要至少50%实际补给。':'Requires at least 50% actual supply.'):'';drill.onclick=()=>{const result=trainArmy(state,unit.id);if(result.ok){renderHud();showArmy(unit)}else{status.textContent=lang==='zh'?'训练不可用：检查资源与军队状态。':'Training unavailable: check resources and army status.';status.style.display='block'}};document.querySelector('#command-detail').append(drill)}
 const retirement=levyReleaseQuote(state,unit.id);
 if(retirement.ok){const box=document.createElement('div');box.className='mission-box';box.innerHTML=`<button id="release-levies">${lang==='zh'?'退役部分兵员 · 查看收支':'RELEASE LEVIES · PREVIEW BUDGET'}</button><div id="release-feedback" role="status"></div>`;document.querySelector('#command-detail').append(box);box.querySelector('#release-levies').onclick=()=>{const feedback=box.querySelector('#release-feedback');
 feedback.textContent=levyPreview(state,unit.id,retirement,lang==='zh');const confirm=document.createElement('button');confirm.textContent=lang==='zh'?'确认退役':'CONFIRM RELEASE';feedback.append(confirm);confirm.onclick=()=>{const result=releaseLevies(state,unit.id);if(result.ok){renderArmies();renderHud();showArmy(unit)}else feedback.textContent=lang==='zh'?'当前无法退役士兵。':'Levies cannot be released now.'}}}
 if(state.grandMap&&!unit.move&&!unit.siege&&!unit.trainingRemaining&&!unit.reconPending){const position=document.createElement('div');position.className='operational-orders';const hold=document.createElement('button');hold.textContent=unit.stance==='hold'?(lang==='zh'?`坚守中 · 准备${unit.prepared||0}/3`:`HOLDING · PREP ${unit.prepared||0}/3`):(lang==='zh'?'坚守阵地':'HOLD POSITION');hold.disabled=unit.stance==='hold';hold.onclick=()=>{holdPosition(state,unit.id);renderHud();showArmy(unit)};position.append(hold);const retreat=document.createElement('select');retreat.setAttribute('aria-label',lang==='zh'?'撤退至己方邻地':'Retreat to adjacent friendly territory');retreat.innerHTML=`<option value="">${lang==='zh'?'选择撤退地点':'CHOOSE RETREAT'}</option>`;for(const link of adjacent(unit.region,state)){const dest=region(state,link.to);if(dest?.owner===unit.owner&&!link.sea){const option=document.createElement('option');option.value=dest.id;option.textContent=n(dest.name);retreat.append(option)}}position.append(retreat);const go=document.createElement('button');go.textContent=lang==='zh'?'战略撤退':'RETREAT';go.onclick=()=>{if(strategicRetreat(state,unit.id,retreat.value).ok){renderArmies();renderHud();showArmy(unit)}};const used=unit.lastStrategicRetreat?.year===state.year&&unit.lastStrategicRetreat.month===state.month;
  go.disabled=used||retreat.options.length===1;
  const rule=document.createElement('p');rule.className='retreat-rule';rule.textContent=(used?(lang==='zh'?'本月已经撤退。':'Already retreated this month. '):'')+(lang==='zh'?'每支军队每月只能撤至一块相邻己方领土；消耗4点士气，若目的地仍被切断补给则消耗8点。':'Each army may retreat to one adjacent friendly territory per month. It costs 4 morale, or 8 if the destination remains cut off.');
  go.title=rule.textContent;
  position.append(go,rule);document.querySelector('#command-detail').append(position)}
 if(state.grandMap&&!unit.move&&!unit.siege&&!unit.trainingRemaining&&!unit.reconPending){const coordinate=document.createElement('button');coordinate.className='coordinate-order';coordinate.textContent=unit.coordinated?(lang==='zh'?'取消协同进攻':'CANCEL COORDINATION'):(lang==='zh'?'筹划协同进攻':'PLAN COORDINATED ATTACK');coordinate.title=lang==='zh'?'需其他己方军队从不同方向邻接目标；实际增益最多12%。':'Requires other friendly armies adjacent to the target from distinct directions; bonus capped at 12%.';coordinate.onclick=()=>{unit.coordinated=!unit.coordinated;showArmy(unit)};document.querySelector('#command-detail').append(coordinate)}
 if(unit.move){
  const cancel=document.createElement('button'),feedback=document.createElement('p');
  cancel.textContent=t('cancel');feedback.className='recon-feedback';feedback.setAttribute('role','status');
  cancel.onclick=()=>{const result=cancelMarch(state,unit.id);if(!result.ok){feedback.textContent=lang==='zh'?'舰队已经启航；请等待航程结束。':'The transport has sailed; wait for the crossing to finish.';return}renderArmies();renderHud();showArmy(unit)};
  controls.append(cancel,feedback);return
 }
 if(unit.reconPending){controls.textContent=pendingReconText(unit.reconPending,lang);return}
 if(unit.trainingRemaining){controls.textContent=lang==='zh'?(unit.experience>=5?'老兵休整中；推进一月。':'野战训练进行中；推进一月。'):(unit.experience>=5?'Veteran rest underway; advance one month.':'Field training underway; advance one month.');return}
 if(unit.siege){controls.textContent=lang==='zh'?'军队正在围攻，暂时无法行军。':'This army cannot march while conducting a siege.';return}
 const select=document.createElement('select');select.setAttribute('aria-label',t('destination'));const prompt=document.createElement('option');prompt.value='';prompt.textContent=t('destination');select.append(prompt);for(const link of adjacent(unit.region,state)){const dest=region(state,link.to),plan=previewMarch(state,unit.id,link.to);const option=document.createElement('option');option.value=dest.id;option.disabled=!plan.ok;option.textContent=n(dest.name)+(plan.ok?(plan.hostile?' · '+t('hostile'):(lang==='zh'?' · 己方':' · friendly')):' · '+marchReason(plan));select.append(option)}select.value=previewDestination;controls.append(select);
 if(state.grandMap){const listed=new Set([...select.options].map(o=>o.value));for(const dest of state.regions){if(listed.has(dest.id)||dest.id===unit.region)continue;const plan=previewMarch(state,unit.id,dest.id);if(!plan.ok)continue;const option=document.createElement('option');option.value=dest.id;option.textContent=`${n(dest.name)} · ${plan.months}${lang==='zh'?'月':'m'}`;select.append(option)}select.value=previewDestination}
 const button=document.createElement('button');button.textContent=lang==='zh'?'确认命令':'CONFIRM ORDER';button.disabled=!previewDestination;controls.append(button);
 const preview=document.createElement('p');preview.className='preview-detail';document.querySelector('#command-detail').prepend(preview);
 const update=()=>{previewDestination=select.value;button.disabled=!previewDestination;const plan=previewMarch(state,unit.id,previewDestination);preview.textContent=plan.ok?(lang==='zh'?`${n(region(state,previewDestination).name)} · 控制方：${n(FACTIONS[region(state,previewDestination).owner].short)} · ${plan.months}个月 · ${terrainName(plan.terrain)} · ${plan.hostile?(region(state,previewDestination).owner===unit.owner?'途经敌方控制区':'敌军驻守时自动战斗'):'己方'} · ${plan.food<20?'粮食不足削弱战力':'粮食充足'} · 补给上限${plan.supply},000（仅供参考）${plan.sea?` · 海运${plan.seaLegs||1}段，预计${plan.transportCost??8}国库（每段登船支付8）`:''}`:`${n(region(state,previewDestination).name)} · Controller: ${n(FACTIONS[region(state,previewDestination).owner].short)} · ${monthCount(plan.months)} · ${terrainName(plan.terrain)} · ${plan.hostile?(region(state,previewDestination).owner===unit.owner?'route crosses hostile territory':'battle if enemy present'):'friendly'} · ${plan.food<20?'low food reduces combat power':'food sufficient'} · supply ${plan.supply},000 (informational)${plan.sea?` · ${plan.seaLegs||1} sea crossing${plan.seaLegs===1?'':'s'}: ${plan.transportCost??8} treasury total (8 at each embarkation)`:''}`):(lang==='zh'?'先选择一个高亮的目的地。':'Choose a highlighted destination first.');renderReach(unit)};
 select.onchange=()=>{previewDestination=select.value;showArmy(unit);document.querySelector('#lab-orders select')?.focus();if(previewDestination)emit('preview',previewDestination)};button.onclick=()=>{if(!previewDestination)return;const destination=previewDestination,plan=previewMarch(state,unit.id,destination);if(!plan.ok){preview.textContent=t('marchFail');return}if(plan.hostile){const threat=firstHostileOnRoute(state,unit.id,destination,plan),target=region(state,threat.regionId),intel=marchAssessment(state,unit.id,destination,plan,threat),screen=document.createElement('div');screen.className='prebattle-screen';screen.innerHTML=(threat.regionId!==destination?`<p class="route-warning">${lang==='zh'?`前往${esc(n(region(state,destination).name))}的路线先穿过敌方控制的${esc(n(target.name))}。以下情报针对途中首个敌区。`:`The route to ${esc(n(region(state,destination).name))} first crosses enemy-held ${esc(n(target.name))}. This assessment covers that first hostile theater.`}</p>`:'')+intelligenceHtml(intel,target,lang)+['scouts','probe','reinforce'].map(action=>reconResourceNotice(f,action,lang)).filter(Boolean).map(note=>`<p class="route-warning">${esc(note)}</p>`).join('')+(threat.adjacent?'':`<p class="route-warning">${lang==='zh'?'陆军斥候与接敌试探需要相邻的陆路。':'Army scouts and probes require an adjoining land route.'}</p>`)+`<div class="prebattle-actions"><button id="attack-anyway">${threat.regionId!==destination?(lang==='zh'?'仍要行军':'MARCH ANYWAY'):(lang==='zh'?'仍要进攻':'ATTACK ANYWAY')}</button><button id="screen-scouts" ${threat.adjacent?'':'disabled'}>${lang==='zh'?'派斥候 · 4国库/2粮/1月':'SEND SCOUTS · 4¤ / 2 food / 1 month'}</button><button id="screen-probe" ${threat.adjacent?'':'disabled'}>${lang==='zh'?'试探敌阵 · 3粮/休整1月/可能伤亡':'PROBE POSITIONS · 3 food / 1 month recovery / possible losses'}</button><button id="screen-reinforce">${lang==='zh'?'请求增援 · 24国库/6粮/3000兵源/1月':'REQUEST REINFORCEMENTS · 24¤ / 6 food / 3,000 manpower / 1 month'}</button><button id="screen-delay">${threat.regionId!==destination?(lang==='zh'?'延迟行军 · 推进1月':'WAIT · 1 month'):(lang==='zh'?'延迟进攻 · 推进1月':'DELAY ATTACK · 1 month')}</button><button id="screen-cancel">${lang==='zh'?'取消命令':'CANCEL ORDER'}</button></div><p class="recon-feedback" role="status"></p>`;document.querySelector('#command-detail').prepend(screen);controls.hidden=true;emit('assessment',destination);const feedback=screen.querySelector('.recon-feedback'),close=()=>{screen.remove();controls.hidden=false};screen.querySelector('#screen-cancel').onclick=()=>{close();emit('cancel',destination)};screen.querySelector('#attack-anyway').onclick=()=>{const result=moveArmy(state,unit.id,destination);if(!result.ok){feedback.textContent=t('marchFail');return}previewDestination='';clearReach();renderArmies();renderHud();showArmy(unit);emit('order',destination)};screen.querySelector('#screen-scouts').onclick=()=>{const result=sendScouts(state,unit.id,threat.regionId);if(!result.ok){feedback.textContent=reconFailureText(result.reason,'scouts',f,lang);return}showArmy(unit);renderHud();emit('scouts',destination)};screen.querySelector('#screen-probe').onclick=()=>{const result=probePositions(state,unit.id,threat.regionId);if(!result.ok){feedback.textContent=reconFailureText(result.reason,'probe',f,lang);return}showArmy(unit);renderHud();emit('probe',destination)};screen.querySelector('#screen-reinforce').onclick=()=>{const result=requestReinforcements(state,unit.id);if(!result.ok){feedback.textContent=reconFailureText(result.reason,'reinforce',f,lang);return}renderArmies();renderHud();showArmy(unit);emit('reinforce',destination)};screen.querySelector('#screen-delay').onclick=()=>{const out=threat.adjacent?delayAttack(state,unit.id,threat.regionId):{ok:true};if(out.ok){emit('delay',threat.regionId);advanceTurn()}};return}const result=moveArmy(state,unit.id,destination);if(!result.ok){preview.textContent=t('marchFail');emit('invalid');return}previewDestination='';clearReach();renderArmies();renderHud();showArmy(unit);emit('order',destination)};update();
}
function showBattleBase(b){if(!b)return;activeInfo=null;activeFaction=null;activeBattle=b;activeArmy=null;previewDestination='';clearReach();const zh=lang==='zh',side=(id)=>{const v=battleSideForPlayer(b,state.player,id),title=id==='attacker'?(zh?'进攻方':'ATTACKER'):(zh?'防守方':'DEFENDER');return `<div>${factionMark(v.owner,'insignia')}<small>${title}</small>${v.unknown?`<strong>${zh?'对方部队':'Opposing force'}</strong><span>${zh?'指挥官与确切兵力未知':'Commander and exact strength unknown'}</span><span>${zh?'粮食、战力与伤亡未知':'Food, power and casualties unknown'}</span>`:`<strong>${esc(n(v.commander))}</strong><span>${v.men.toLocaleString()} · ${t('morale')} ${v.morale}</span><span>${t('food')} ${v.food} · ${zh?'战力':'power'} ${v.power}</span><b>−${v.casualties.toLocaleString()}</b>`}</div>`};inspect(zh?'战斗报告':'BATTLE REPORT',`${n(region(state,b.region).name)} · ${zh?(b.attackerWins?'进攻方获胜':'防守方获胜'):(b.attackerWins?'Attacker victory':'Defender victory')}`);document.querySelector('#command-detail').innerHTML=`<div class="battle-columns">${side('attacker')}${side('defender')}</div><p class="battle-note">${zh?'战场地形':'Battlefield terrain'}: ${terrainName(b.terrain)} · ${zh?'工事':'Fortifications'}: ${b.fort}</p>${afterActionHtml(b,state.player,lang)}`;emit('battle')}
function showFaction(id,section='diplomacy'){
 factionSection=section;const faction=FACTIONS[id];if(!faction)return;activeInfo=null;activeFaction=id;activeArmy=null;activeBattle=null;previewDestination='';clearReach();const own=state.regions.filter(r=>r.owner===id),zh=lang==='zh',me=state.player,war=isWar(state,me,id),allied=isAllied(state,me,id),rel=relation(state,me,id),f=state.factions[me];
 document.querySelector('.selection').style.setProperty('--selection-accent',identity(id).accent);inspect(n(faction.name),zh?`当前指挥：${n(FACTIONS[me].short)}；查看势力不会切换指挥。`:`Current command: ${n(FACTIONS[me].short)}. Viewing a faction does not switch commands.`);
 if(id==='rebels'){
  const panel=document.querySelector('#command-detail'),war=isWar(state,me,'rebels');
  panel.innerHTML=`<div class="identity-header faction-focus">${factionMark('rebels','banner')}<span><small>${zh?'叛乱战线':'REBELLION FRONT'}</small><strong>${esc(n(faction.short))}</strong></span></div><p class="battle-note">${zh?'叛军控制的战区可能截断陆路。宣战后，你可以派军队进攻；战斗和围攻照常结算。清剿不扣合法性，也不会使盟友自动参战。':'Rebel-held theaters can cut land routes. Declaring war lets your armies attack; battles and sieges resolve normally. Suppression costs no legitimacy and does not call allies.'}</p><p class="battle-note">${war?(zh?'当前正在交战。':'Currently at war.'):(zh?'当前尚未交战。':'Currently at peace.')}</p>${!war&&own.length?`<button id="suppress-rebels">${zh?'清剿叛军':'Suppress rebellion'}</button>`:''}`;
  panel.querySelector('#suppress-rebels')?.addEventListener('click',()=>{if(diplomacy(state,me,'rebels','war')){renderHud();showFaction('rebels')}});
  return;
 }
 const relationText=id===me?(zh?'玩家指挥':'Player command'):war?(zh?'交战中':'At war'):allied?(zh?'同盟':'Allied'):(zh?'和平':'At peace');
 const panel=document.querySelector('#command-detail');panel.innerHTML=`<div class="identity-header faction-focus">${factionMark(id,'banner')}<span><small>${zh?'势力与外交':'FACTION & DIPLOMACY'}</small><strong>${esc(n(faction.short))}</strong></span></div><div class="detail-grid"><span>${zh?'公开报告的领导者（可能过时）':'Reported leader (may be outdated)'}</span><b>${esc((id===me?state.world.leadership[id]:knownLeaders(state,me,id)).map(cid=>n(CHARACTER_CATALOG[cid]?.name)).filter(Boolean).join(lang==='zh'?'、':', ')||(lang==='zh'?'未知':'Unknown'))}</b><span>${zh?'报告的身份':'Reported position'}</span><b>${esc(n(leadershipTitle(id,id===me?state.world.leadership[id]:knownLeaders(state,me,id))))}</b><span>${zh?'外交状态':'Diplomatic status'}</span><b>${relationText}</b>${id!==me?`<span>${zh?'关系':'Relations'}</span><b>${rel}</b>`:''}</div><button class="identity-focus-map" id="focus-faction">${zh?'定位战区':'FOCUS ON THEATER'}</button>`;
 if(id!==me){const info=leadershipIntelligence(state,me,id),labels={confirmed:['Corroborated','多方证实'],credible:['Highly credible','高可信度'],unverified:['Unverified','未经核实'],rumor:['Rumor','传闻'],disputed:['Disputed','存在争议'],outdated:['Outdated','情报过期'],unknown:['Unknown','未知']},date=d=>d?campaignDate(d.year,d.month,lang):(zh?'未知':'Unknown'),summary=document.createElement('p');summary.id='leader-intelligence-summary';summary.className='battle-note';summary.textContent=(zh?'当前领袖报告：':'Current leadership report: ')+n(labels[info.confidence]||labels.unknown)+' · '+(zh?'观察日期：':'Observed: ')+date(info.observed)+' · '+(zh?'上次领袖报告获独立佐证（可能不是当前说法）：':'Last independently corroborated leadership report (may differ from the current claim): ')+date(info.lastVerified);panel.append(summary)}
 panel.querySelector('#focus-faction').onclick=()=>{const r=own.find(x=>namedPoints[x.id]);if(r)map.flyTo({center:namedPoints[r.id],zoom:5.3})};characterUI.addLeaders(panel,id);if(id===me){if(['caesar','senate'].includes(me))renderOffices({panel,state,language:lang,refresh:()=>{renderHud();showFaction(id)}});renderSecurity({panel,state,language:lang,refresh:()=>{renderHud();showFaction(id)}});panel.insertAdjacentHTML('beforeend',courtMediationHtml(state,lang));panel.querySelector('[data-mediate-court]')?.addEventListener('click',()=>{const result=mediateCourtDispute(state,me);if(result.ok){renderHud();showFaction(id)}else panel.querySelector('[data-mediate-court]').title=zh?'目前无法调解。':'Mediation is unavailable.'});return;}
 const nav=document.createElement('div');nav.className='diplomacy-tabs';nav.innerHTML=`<button data-page="diplomacy">${zh?'外交':'DIPLOMACY'}</button><button data-page="intelligence">${zh?'书信与情报':'LETTERS & INTELLIGENCE'}</button>`;panel.append(nav);nav.querySelectorAll('button').forEach(b=>b.onclick=()=>showFaction(id,b.dataset.page));
 const content=document.createElement('div');content.className='diplomacy-content';panel.append(content);
 if(section==='intelligence'){
  const letters=(state.inquiries||[]).filter(x=>x.actor===me&&x.target===id);content.innerHTML=`<p class="battle-note">${zh?'直接询问：寄信询问执政者、继承人、会面或代表资格。费用3国库；预计2至5个月，取决于目的地。去信或回信都可能丢失，交战会增加返程风险；对方可能拒答或含糊答复；答复在途中写成，到达时可能已经过时，也未经独立核实。宫廷有时会指名行使政务的人，但这不保证其拥有谈判权限。':'Ask about leadership, succession, an audience or representation: send a letter for 3 treasury. A reply takes an estimated 2–5 months depending on destination; the outgoing letter or reply may be lost; war increases the risk on the return journey. Courts may refuse or answer evasively. A reply is composed before delivery and may be outdated; official claims are not independently verified. A court may name an acting authority, but this does not guarantee negotiating powers.'}</p><select id="inquiry-subject" aria-label="${zh?'询问内容':'Inquiry subject'}"><option value="leaders">${zh?'谁在执政':'Who governs?'}</option><option value="successor">${zh?'谁是继承人':'Who is the successor?'}</option><option value="availability">${zh?'是否可以会面':'Is an audience possible?'}</option><option value="representative">${zh?'谁能代表政府':'Who may represent the court?'}</option></select><button id="send-inquiry">${zh?'寄信询问':'SEND INQUIRY'}</button><div id="letter-feedback" role="status"></div><div class="help-list">${letters.length?letters.map(x=>`<article><small>${campaignDate(x.sentYear,x.sentMonth,lang)} · ${zh?'来源：官方书信':'SOURCE: OFFICIAL LETTER'} · ${zh?({leaders:'执政者',successor:'继承人',availability:'会面',representative:'代表资格'}[x.subject||'leaders']):({leaders:'Leadership',successor:'Succession',availability:'Audience',representative:'Representation'}[x.subject||'leaders'])}</small><strong>${x.status==='pending'?(zh?`等待回信 · 约余${x.remaining}个月`:`Awaiting reply · about ${monthCount(x.remaining)}`):x.status==='no_reply'?(zh?'未收到回信：可能遗失或无人回复':'No reply: correspondence may be lost or unanswered'):x.status==='refused'?(zh?'对方回信拒绝回答':'The court declined to answer'):(zh?'官方答复 · 未经核实':'OFFICIAL RESPONSE · UNVERIFIED')}</strong>${x.claim?`<p>${esc(n(x.claim))}</p><small>${x.responseYear!=null?(zh?'作答':'Composed')+' '+campaignDate(x.responseYear,x.responseMonth,lang)+' · ':''}${zh?'收到':'Received'} ${campaignDate(x.reportYear,x.reportMonth,lang)} · ${zh?'游戏内官方说法，可能已过时，未独立核实':'in-game official claim; may be outdated and is not independently verified'}</small>`:''}</article>`).join(''):`<p>${zh?'尚无书信记录。':'No correspondence yet.'}</p>`}</div>`;
  const history=(state.knowledge?.[me]?.[id]?.sightingHistory||[]).slice(0,8);if(history.length){const box=document.createElement('div');box.className='help-list';box.id='sighting-history';box.innerHTML=`<strong>${zh?'旧军队目击记录':'PAST ARMY SIGHTINGS'}</strong><p>${zh?'再次观察原战区时未发现该军队；去向和命运未知。':'The army was not found when its former theater was rechecked; its destination and fate are unknown.'}</p>`+history.map(x=>`<p>${esc(n(x.name))} · ${esc(n(region(state,x.region)?.name)||(zh?'未知战区':'Unknown theater'))} · ${zh?'目击':'Seen'} ${campaignDate(x.year,x.month,lang)} · ${zh?'复查':'Rechecked'} ${campaignDate(x.checkedYear,x.checkedMonth,lang)}</p>`).join('');content.append(box)}
  characterUI.addMissions(content,id);
  const btn=content.querySelector('#send-inquiry');btn.disabled=letters.some(x=>x.status==='pending')||f.treasury<3;btn.title=btn.disabled?(zh?'已有待回复信件或国库不足3。':'A letter is pending or treasury is below 3.'):'';btn.onclick=()=>{const result=sendInquiry(state,me,id,content.querySelector('#inquiry-subject').value);if(result.ok){renderHud();showFaction(id,'intelligence')}else content.querySelector('#letter-feedback').textContent=zh?'无法寄信，请检查国库及待回复信件。':'Cannot send; check treasury and pending letters.'};return;
 }
 const contactCredit=personalDiplomaticCredit(state,me,id),courtCredit=royalCourtCredit(state,me,id),ritesCredit=provincialRitesCredit(state,me,id);
 const civil=['caesar','senate'].includes(me)&&id===(me==='caesar'?'senate':'caesar');
 const civilResolved=civil&&Boolean(state.civilWarOutcome||state.campaignOutcome);
 const buttons=war?(civil&&!civilResolved?[['settlement',zh?'提出内战和议 · 4国库':'Propose civil settlement · 4¤']]:[['peace',zh?'提出普通议和':'Offer ordinary peace']]):[['improve',zh?'改善关系 · 10国库':'Improve relations · 10 treasury'],[allied?'break':'alliance',allied?(zh?'解除同盟':'Break alliance'):(zh?'结盟':'Form alliance')],...(!civilResolved?[['war',zh?'宣战':'Declare war']]:[])];
 content.innerHTML=`<p class="battle-note">${zh?'以下外交行动立即结算；提出议和可能遭拒。结盟需关系、近期个人联系、王廷联络和边境祭仪加成合计至少30，也可能因冲突的同盟关系而不可用。个人联系加成：':'These diplomatic actions resolve immediately; peace may be rejected. Alliance needs a combined score of at least 30 from relations, recent personal contact, royal-court liaison and border rites, and conflicting alliances can still prevent it. Contact bonus: '}${contactCredit}${zh?'（最多10；会面后36个月内有效，联系可能过时，不代表此人当前有权代表政府）。直接询问请使用书信与情报。':' (maximum 10; meetings count for 36 months and may be outdated; this does not establish the contact’s current authority). Use Letters & Intelligence for delayed inquiries.'}</p><p class="battle-note">${zh?'王廷联络加成：':'Royal-court liaison bonus: '}${courtCredit}${zh?'（仅独立王国；需启用理念并支付维护费）。':' (independent kingdoms only; requires an active, paid idea).'}</p><div class="diplomacy-actions">${buttons.map(([act,label])=>`<button data-diplomacy="${act}">${label}</button>`).join('')}</div><p id="diplomacy-feedback" role="status"></p>`;
 content.querySelector('.diplomacy-actions').insertAdjacentHTML('beforebegin',`<p class="battle-note">${zh?'边境祭仪外交加成：':'Border rites diplomatic credit: '}${ritesCredit}${zh?'（仅当相邻战区有影响力足够、与对方传统相同的地方祭司团；这是游戏中的结盟反应，不代表前49年的具体王廷立场）。':' (requires an influential local priesthood of the target court’s tradition on a shared land border; this alliance response is a game abstraction, not a recorded court stance in 49 BCE).'}</p>`);
 if(civilResolved)content.insertAdjacentHTML('beforeend',`<p class="battle-note">${zh?'内战已经正式结束；原交战双方可继续治理和外交。':'The civil war formally ended; both sides may continue governing and conducting diplomacy.'}</p>`);
 else if(war&&civil)content.insertAdjacentHTML('beforeend',`<p class="battle-note">${zh?'内战和议需占据战略要地、获得明显战果并维持政治稳定。每次使团消耗4国库，至少间隔3个月；对方军情仍不确定。':'A civil settlement needs a strategic position, substantial gains and political stability. Each mission costs 4 treasury, with at least three months between proposals; enemy strength remains uncertain.'}</p>`);
 if(war&&civil&&!civilResolved)content.insertAdjacentHTML('beforeend',`<p class="battle-note" id="settlement-advice">${esc(settlementAdvice(state,me,id,lang))}</p>`);
 content.querySelectorAll('[data-diplomacy]').forEach(b=>{const action=b.dataset.diplomacy;let reason='';if(!own.length)reason=zh?'该势力没有控制战区。':'This faction controls no theater.';else if(action==='improve'&&f.treasury<10)reason=zh?'需要10国库。':'Requires 10 treasury.';else if(action==='alliance'&&rel+contactCredit+courtCredit+ritesCredit<30)reason=zh?'关系、近期个人联系、王廷联络和边境祭仪加成合计至少需要30。':'Relations, contact, court liaison and border rites must total at least 30.';else if(action==='war'&&allied)reason=zh?'先解除同盟。':'Break the alliance first.';b.disabled=!!reason;b.title=reason;b.onclick=()=>{if(diplomacy(state,me,id,action)){renderHud();showFaction(id)}else{renderHud();content.querySelector('#diplomacy-feedback').textContent=action==='settlement'?(zh?'和议遭拒、尚在使团间隔期，或资源不足。已送出的使团消耗4国库。':'Settlement rejected, within the proposal interval, or lacking resources. A sent mission costs 4 treasury.'):(zh?'对方拒绝或当前关系不允许此行动。':'Rejected or current conditions do not permit this action.')};}});
}
function factionDirectory(){activeInfo=null;activeArmy=null;activeBattle=null;activeFaction=null;previewDestination='';clearReach();inspect(lang==='zh'?'势力与外交':'FACTIONS & DIPLOMACY',lang==='zh'?`这里只能查看势力，不能切换玩家。当前指挥：${n(FACTIONS[state.player].short)}。`:`View factions here; player control cannot be switched. Current command: ${n(FACTIONS[state.player].short)}.`);const panel=document.querySelector('#command-detail');panel.innerHTML=`<div class="faction-directory">${['caesar','senate','egypt','parthia','armenia','numidia','mauretania','galatia','bosporus',...(state.regions.some(r=>r.owner==='rebels')?['rebels']:[])].map(id=>`<button data-faction="${id}" style="--identity-accent:${identity(id).accent}">${factionMark(id,'insignia')}<span>${esc(n(FACTIONS[id].short))}</span><small>${identity(id).abbr}</small></button>`).join('')}</div>`;panel.querySelectorAll('[data-faction]').forEach(el=>el.onclick=()=>showFaction(el.dataset.faction))}
function showRoad(name){const facts={'Via Flaminia':{zh:'弗拉米尼亚道',en:'Via Flaminia',dateZh:'公元前220—219年开辟，连接罗马与阿里米努姆。',dateEn:'Established in 220–219 BCE, linking Rome and Ariminum.',source:'https://sabapumbria.cultura.gov.it/archeologia-e-territorio/archeologia-via-flaminia/'},'Via Aemilia':{zh:'埃米利亚道',en:'Via Aemilia',dateZh:'公元前187年修筑，连接阿里米努姆与普拉森提亚。',dateEn:'Built in 187 BCE, linking Ariminum and Placentia.',source:'https://emiliaromagnaturismo.it/en/riviera/via-emilia'},'Via Appia':{zh:'阿庇亚道（罗马至卡普亚）',en:'Via Appia (Rome–Capua)',dateZh:'公元前312年开始修筑，最初连接罗马与卡普亚。',dateEn:'Begun in 312 BCE, originally linking Rome and Capua.',source:'https://whc.unesco.org/en/list/1708'}};const road=facts[name];if(!road)return;activeInfo={type:'road',name};activeFaction=null;activeArmy=null;activeBattle=null;previewDestination='';clearReach();const zh=lang==='zh';inspect(zh?road.zh:road.en,zh?road.dateZh:road.dateEn);document.querySelector('#command-detail').innerHTML=`<p class="battle-note">${zh?'道路轮廓来自古代世界地图中心的复原；走向可能包含后期变更，不能视为公元前49年逐段实测。仅供参考，不改变行军规则。':'The alignment is reconstructed from Ancient World Mapping Center data and may include later changes; it is not a surveyed route for every segment in 49 BCE. It is informational and does not change march rules.'}</p>${name==='Via Appia'?`<p class="battle-note">${zh?'图上缺口是复原路线与现代海岸线不吻合的地段，古代海岸位置仍有不确定性。':'A gap marks where the reconstruction crosses the modern shoreline. The ancient shoreline remains uncertain.'}</p>`:''}<p><a href="${road.source}" target="_blank" rel="noreferrer">${zh?'道路历史来源':'Historical source'}</a> · <a href="./SOURCES.md">${zh?'数据与许可':'Data and license'}</a></p>`;}
function showCity(city){activeInfo={type:'city',name:city.name};const r=region(state,cityTheater[city.name]);inspect(lang==='zh'?cityZh[city.name]:city.name,lang==='zh'?t('inspectPlace'):city.desc);if(r)document.querySelector('#command-detail').innerHTML=`<div class="identity-header">${factionMark(r.owner,'insignia')}<span><small>${lang==='zh'?'游戏战区控制方':'GAME THEATER CONTROL'}</small><strong>${esc(n(FACTIONS[r.owner].short))}</strong></span></div><div class="detail-grid"><span>${lang==='zh'?'所属游戏战区':'Game theater'}</span><b>${esc(n(r.name))}</b><span title="${lang==='zh'?'影响税收；忠诚低于25且国家稳定度低于60时，无力维持秩序的驻军也可能遭遇起义。':'Affects taxes; below 25 loyalty and 60 national stability, even a weak garrison may face an uprising.'}">${t('loyalty')} ⓘ</span><b>${r.owner===state.player?r.loyalty+'%':(lang==='zh'?'未知':'Unknown')}</b><span>${t('supply')}</span><b>${r.supply},000</b><span>${t('fort')}</span><b>${fortificationText(state,state.player,r.id,lang)}</b></div><p class="battle-note">${lang==='zh'?'政治领导（公开报告）：':'Political leadership (public report): '}${esc((r.owner===state.player?state.world.leadership[r.owner]:knownLeaders(state,state.player,r.owner)).map(id=>n(CHARACTER_CATALOG[id]?.name)).filter(Boolean).join('、')||(lang==='zh'?'未知':'Unknown'))}. ${lang==='zh'?'这不表示领导人身在此城；控制为战区级设定。':'This does not imply physical presence; control is theater-level.'}</p><button id="city-region">${lang==='zh'?'管理此战区':'MANAGE THEATER'}</button>`;if(r){const people=friendlyPersonnelInTheater(state,r.id),box=document.createElement('div');box.id='city-personnel';box.className='help-list';box.innerHTML=`<strong>${lang==='zh'?'己方人物（同一战区）':'OWN PERSONNEL IN THIS THEATER'}</strong><p>${lang==='zh'?'战区位置为游戏设定，不代表人物就在此城；途中人物不列出。':'Theater positions are simulated, not city residences; people in transit are omitted.'}</p>`+(people.length?people.map(id=>`<button class="identity-focus-map" data-local-person="${esc(id)}">${esc(n(CHARACTER_CATALOG[id]?.name))}</button>`).join(' '):`<p>${lang==='zh'?'没有已知在此战区的己方人物。':'No known friendly personnel in this theater.'}</p>`);document.querySelector('#command-detail').append(box);box.querySelectorAll('[data-local-person]').forEach(b=>b.onclick=()=>characterUI.show(b.dataset.localPerson));renderLocalGovernor({panel:document.querySelector('#command-detail'),state,theater:r.id,language:lang,refresh:()=>{renderHud();showCity(city)}})}document.querySelector('#city-region')?.addEventListener('click',()=>showRegion(r))}
function showRegionBase(r){if(!r)return;activeInfo={type:'region',id:r.id};activeFaction=null;document.querySelector('.selection').style.setProperty('--selection-accent',identity(r.owner).accent);activeBattle=null;activeArmy=null;previewDestination='';clearReach();inspect(n(r.name),`${t('faction')}: ${n(FACTIONS[r.owner].short)} · ${t('noBorder')}`);const quote=recruitmentQuote(state,r.id),zh=lang==='zh';const reason=quote.reason==='territory'?(zh?'仅可在己方控制的战区征召。':'Recruit only in a theater you control.'):quote.reason==='treasury'?(zh?`国库不足${quote.cost}。`:`Requires ${quote.cost} treasury.`):quote.reason==='manpower'?(zh?'兵源不足3000。':'Requires 3,000 manpower.'):quote.reason==='food'?(zh?'粮食不足6。':'Requires 6 food.'):quote.reason?(zh?'当前无法征召。':'Recruitment unavailable.'):'';document.querySelector('#command-detail').innerHTML=`<div class="identity-header">${factionMark(r.owner,'banner')}<span><small>${t('faction')}</small><strong>${esc(n(FACTIONS[r.owner].name))}</strong></span></div><div class="detail-grid"><span>${t('terrain')}</span><b>${esc(terrainName(r.terrain))}</b><span>${t('loyalty')}</span><b>${r.owner===state.player?r.loyalty+'%':(zh?'未知':'Unknown')}</b><span>${t('tax')}</span><b>${r.owner===state.player?Number(r.tax.toFixed(2)):(zh?'未知':'Unknown')}</b><span>${t('supply')}</span><b>${r.supply},000</b><span>${t('fort')}</span><b>${fortificationText(state,state.player,r.id,lang)}</b></div><p class="battle-note">${quote.training?musterForecast(quote,zh)+" "+(zh?`征召3,000人：消耗${quote.cost}国库、3,000兵源、6粮食，地方忠诚减少${quote.loyalty}。新军团每月约增加${Math.round(quote.monthlyTreasury)}国库军费与${quote.monthlyFood.toFixed(1)}粮食消耗。`:`Raise 3,000 troops: costs ${quote.cost} treasury, 3,000 manpower, 6 food and ${quote.loyalty} theater loyalty. The new legion adds about ${Math.round(quote.monthlyTreasury)} treasury upkeep and ${quote.monthlyFood.toFixed(1)} food consumption each month.`):""}</p><button id="recruit-region" ${reason?'disabled':''}>${zh?'征召军队':'RECRUIT FORCES'}</button><p id="recruit-feedback" role="status">${esc(reason)}</p>`;document.querySelector('#recruit-region').onclick=()=>{if(recruit(state,r.id)){renderArmies();renderHud();showRegion(r);document.querySelector('#recruit-feedback').textContent=zh?'征召完成，新军队已出现在地图上。':'Recruited. The new army is now on the map.'}}}
function renderHudBase(){document.querySelector('#development').textContent=lang==='zh'?'发展':'DEVELOPMENT';const f=state.factions[state.player];const obj=document.querySelector('#objectives');obj.hidden=!objectivesOpen;document.querySelector('#objective-toggle').textContent=lang==='zh'?(objectivesOpen?'目标 ▴':'目标 ▾'):(objectivesOpen?'OBJECTIVES ▴':'OBJECTIVES ▾');const goals=objectiveDefinitions(state),firstGoal=goals[0]?.regionId||'roma',friendlyArmy=state.armies.find(a=>a.owner===state.player&&a.men>0);const checks=goals.map(goal=>({id:goal.kind==='army'?friendlyArmy?.region||firstGoal:goal.regionId,kind:goal.kind,ok:goal.kind==='army'?!!friendlyArmy:region(state,goal.regionId)?.owner===state.player,en:goal.en,zh:goal.zh}));obj.innerHTML=checks.map(o=>`<button data-objective="${o.id}" data-kind="${o.kind||'territory'}" class="objective ${o.ok?'complete':''}"><span>${o.ok?'✓':'○'}</span>${lang==='zh'?o.zh:o.en}</button>`).join('');document.querySelectorAll('[data-objective]').forEach(el=>el.onclick=()=>{const id=el.dataset.objective,r=region(state,id),armyGoal=el.dataset.kind==='army',candidate=state.armies.find(a=>a.owner===state.player&&!a.move&&!a.siege&&adjacent(a.region,state).some(x=>x.to===id))||state.armies.find(a=>a.owner===state.player&&a.men>0);map.flyTo({center:namedPoints[id],zoom:6});inspect(lang==='zh'?'目标指引':'OBJECTIVE GUIDANCE',n(r.name));document.querySelector('#command-detail').innerHTML=`<p class="battle-note">${armyGoal?(lang==='zh'?'完成条件：至少保有一支己方军队。注意士气、粮食和伤亡。':'Completion: keep at least one friendly army in the field. Watch morale, food and casualties.'):r.owner===state.player?(lang==='zh'?'已控制。守住此战区并留意忠诚度。':'Controlled. Hold this theater and watch its loyalty.'):(lang==='zh'?'完成条件：控制该战区。选择己方军队，从相邻战区逐步前进；驻敌会触发战斗，工事可能需要围攻。':'Completion: control this theater. Select a friendly army and approach via connected theaters; defenders trigger battle and forts may require a siege.')}</p><p class="battle-note">${candidate?(lang==='zh'?'可考虑的军队：':'Suggested army: ')+esc(n(candidate.name)):(lang==='zh'?'目前没有可用军队。':'No army currently available.')}</p>`;if(candidate){const mark=document.querySelector(`[data-army="${candidate.id}"]`);mark?.classList.add('objective-highlight');setTimeout(()=>mark?.classList.remove('objective-highlight'),7000)}});const ca=state.armies.filter(a=>a.owner==='caesar').reduce((v,a)=>v+a.men,0),se=state.armies.filter(a=>a.owner==='senate').reduce((v,a)=>v+a.men,0);document.querySelector('#situation').innerHTML=`<div class="situation-title">${lang==='zh'?'内战态势':'CIVIL WAR'}</div><div class="strength-line"><span>${factionMark('caesar')} ${lang==='zh'?'凯撒':'CAESAR'} <b>${state.player==='caesar'?ca.toLocaleString():(lang==='zh'?'未知':'Unknown')}</b></span><span>${factionMark('senate')} ${lang==='zh'?'元老院':'SENATE'} <b>${state.player==='senate'?se.toLocaleString():(lang==='zh'?'未知':'Unknown')}</b></span></div><p>${lang==='zh'?'北意大利忠诚度':'Northern Italy loyalty'}: ${region(state,'italiaN').owner===state.player?region(state,'italiaN').loyalty+'%':(lang==='zh'?'未知':'Unknown')}</p>${state.battles?.some(b=>b.attacker.owner===state.player||b.defender.owner===state.player)?`<button id="recent-battle">${lang==='zh'?'查看最近战斗':'LATEST BATTLE'}</button>`:''}`;document.querySelector('#recent-battle')?.addEventListener('click',()=>showBattle(state.battles.find(b=>b.attacker.owner===state.player||b.defender.owner===state.player)));document.querySelector('#hud-resources').innerHTML=`<button class="hud-stat" data-help="treasury">${t('treasury')} <b>${f.treasury}</b></button><button class="hud-stat" data-help="food">${t('foodLabel')} <b>${f.food}</b></button><button class="hud-stat" data-help="manpower">${lang==='zh'?'兵源':'MANPOWER'} <b>${f.manpower.toLocaleString()}</b></button><button class="hud-stat" data-help="stability">${t('stability')} <b>${f.stability}%</b></button><button class="hud-stat" data-help="legitimacy">${t('legitimacy')} <b>${f.legitimacy}%</b></button>`;document.querySelectorAll('.hud-stat').forEach(el=>{el.title=resourceHelp(el.dataset.help);el.onclick=()=>showResource(el.dataset.help)});document.querySelector('#resources-help').title=lang==='zh'?'查看资源说明':'Explain resources';document.querySelector('#help').textContent=lang==='zh'?'帮助':'HELP';document.querySelector('#guide-restart').textContent=lang==='zh'?'教学':'TUTORIAL';document.querySelector('#play-time').textContent=playing?(lang==='zh'?'暂停':'PAUSE'):(lang==='zh'?'开始':'PLAY');document.querySelector('#time-speed').textContent='×'+speed;document.querySelector('#language').textContent=lang==='en'?'中文':'EN';document.querySelector('#chronicle').textContent=t('chronicle');document.querySelector('#factions').textContent=lang==='zh'?'势力':'FACTIONS';document.querySelector('#capture').textContent=lang==='zh'?'截图':'SCREENSHOT';document.querySelector('#save-slot').setAttribute('aria-label',lang==='zh'?'存档栏位':'Save slot');document.querySelector('#save').textContent=lang==='zh'?'保存':'SAVE';document.querySelector('#load').textContent=lang==='zh'?'读取':'LOAD';const title=document.querySelector('#selection-title');if(['Select a command','选择军队'].includes(title.textContent)){title.textContent=lang==='zh'?'选择军队':'Select a command';document.querySelector('#selection-detail').textContent=lang==='zh'?'点击地图上的军团或城市查看详情。':'Choose an army standard or city on the map to inspect it.'}document.querySelector('#advance').firstChild.textContent=t('month')+' ';const nextMonth=state.month===12?1:state.month+1,nextYear=state.month===12?state.year+1:state.year;document.querySelector('#turn-date').textContent=campaignDate(state.year,state.month,lang)+' → '+campaignDate(nextYear,nextMonth,lang);document.querySelector('#advance').title=lang==='zh'?'推进一个月：结算行军、围攻、经济、叛乱与AI行动。':'Advance one month: resolve marches, sieges, economy, unrest and AI actions.';document.documentElement.lang=lang==='zh'?'zh-CN':'en';document.querySelector('.brief .kicker').innerHTML=`${t('atlas')} <span>01 / 49 BC</span>`;document.querySelector('.brief h1').innerHTML=`${t('title')}<br><em>${t('subtitle')}</em>`;document.querySelector('.brief > p').textContent=state.player==='senate'?(lang==='zh'?'你指挥元老院与庞培派。防守罗马和意大利，留意凯撒军团的动向。':'You command the Senate and Pompey. Defend Rome and Italy while watching Caesar’s legions.'):t('intro');document.querySelector('#map-mode-label').textContent=lang==='zh'?'地图模式':'MAP MODE';const modeNames=lang==='zh'?['政治','地形','军事','补给','经济','忠诚','海事']:['Political','Terrain','Military','Supply','Economy','Loyalty','Maritime'];[...document.querySelector('#map-mode').options].forEach((o,i)=>o.textContent=modeNames[i]);document.querySelector('#map-mode').value=currentMapMode;const notes={political:lang==='zh'?'底色表示控制区，双色线标示阵营交界。古代疆界为近似。':'Territory colors show control. Paired lines separate factions. Ancient borders are approximate.',terrain:lang==='zh'?'理想化地表与现代高程阴影。':'Idealized land cover and modern elevation relief.',military:lang==='zh'?'底色和双色边线表示派系控制，米白色数字表示己方兵力。':'Faction tints and paired borders show control. Ivory counters show friendly strength.',supply:lang==='zh'?'仅显示己方补给上限；目前只供参考，不施加额外惩罚。':'Only your own supply limits; currently informational, with no additional penalty.',economy:lang==='zh'?'仅显示己方战区的基础税收潜力。':'Shows only your theaters’ base tax potential.',stability:lang==='zh'?'仅显示己方战区忠诚度；绿色较高，红色较低。':'Shows only your theater loyalty; green is higher, red lower.'};document.querySelector('#map-mode-note').textContent=notes[currentMapMode];document.querySelector('.brief .legend-title').textContent=currentMapMode==='political'?t('allegiance'):(lang==='zh'?'图例':'LEGEND');const legends={terrain:[[terrainSwatches.regional,lang==='zh'?'高程 · 浅色低地 → 深色山地 → 浅色高峰':'Elevation · pale lowland → dark mountain → pale summit'],['#5c9293',lang==='zh'?'现代河道与天然湖泊':'Modern rivers & natural lakes'],['#f0e4c4',lang==='zh'?'现代海岸线':'Modern shoreline'],['#2b626d',lang==='zh'?'海水':'Sea']],supply:[['#86aa83',lang==='zh'?'补给上限≥15,000':'Supply ≥15,000'],['#c4ab6b',lang==='zh'?'补给上限10,000–<15,000':'Supply 10,000–<15,000'],['#ba6b52',lang==='zh'?'补给上限<10,000':'Supply <10,000'],['#65756d',lang==='zh'?'非己方':'Not yours']],economy:[['#d1af60',lang==='zh'?'基础税收≥7':'Base tax ≥7'],['#9da877',lang==='zh'?'基础税收4–<7':'Base tax 4–<7'],['#8c7460',lang==='zh'?'基础税收<4':'Base tax <4'],['#65756d',lang==='zh'?'非己方':'Not yours']],stability:[['#83a487',lang==='zh'?'忠诚≥65':'Loyalty ≥65'],['#c2aa6b',lang==='zh'?'忠诚35–<65':'Loyalty 35–<65'],['#b36250',lang==='zh'?'忠诚<35':'Loyalty <35'],['#65756d',lang==='zh'?'非己方':'Not yours']]};document.querySelector('.legend').innerHTML=currentMapMode==='political'?['caesar','senate','shared'].map((id,i)=>`<span class="identity-legend">${factionMark(id)} ${t(['caesar','senate','mixed'][i])}</span>`).join(''):(legends[currentMapMode]||[]).map(([color,label])=>`<span><b class="swatch" style="background:${color}"></b>${label}</span>`).join('');document.querySelector('.caveat').textContent=t('caveat');document.querySelector('.selection .kicker').textContent=t('intel');document.querySelector('.era').textContent=t('crisis');document.querySelector('.identity small').textContent=t('civil');document.querySelectorAll('.outlying-theater').forEach(el=>{el.textContent=n(region(state,el.dataset.theater).name);el.title=lang==='zh'?'模拟战区，历史边界未绘制':'Simulated theater; historical borders not drawn'});document.querySelectorAll('.city-marker').forEach(el=>{const name=el.dataset.city;el.querySelector('.name').textContent=lang==='zh'?cityZh[name]:name;el.setAttribute('aria-label',t('inspect')+' '+(lang==='zh'?cityZh[name]:name))});document.querySelectorAll('.army').forEach(el=>{const u=state.armies.find(a=>a.id===el.dataset.army&&a.owner===state.player)||reportedArmies(state,state.player).find(a=>a.id===el.dataset.army);if(u){el.setAttribute('aria-label',t('inspect')+' '+n(u.name));el.title=`${n(u.name)} · ${n(FACTIONS[u.owner].short)} · ${u.owner===state.player?u.men.toLocaleString():(lang==='zh'?'兵力未知':'strength unknown')} · ${u.reported?(lang==='zh'?'报告于':'Reported ')+campaignDate(u.year,u.month,lang):u.move?t('marching'):u.siege?t('siege'):t('ready')}`}});document.querySelector('#zoom-in').setAttribute('aria-label',lang==='zh'?'放大':'Zoom in');document.querySelector('#zoom-out').setAttribute('aria-label',lang==='zh'?'缩小':'Zoom out');document.querySelector('#reset').setAttribute('aria-label',lang==='zh'?'重置地图':'Reset map');const reliefButton=document.querySelector('#relief-toggle');reliefButton.textContent=lang==='zh'?'光影':'REL';reliefButton.setAttribute('aria-pressed',String(reliefWanted()));reliefButton.setAttribute('aria-label',lang==='zh'?(reliefWanted()?'关闭地形光影以降低负载':'开启地形光影'):(reliefWanted()?'Turn off terrain relief to reduce load':'Turn on terrain relief'));reliefButton.title=reliefButton.getAttribute('aria-label');document.querySelector('.mast a').innerHTML=`${t('back')} <span>↗</span>`;document.querySelector('.credits').innerHTML=`${t('credits')}<br><a href="./SOURCES.md">${t('sources')}</a>`;renderMapKey()}


function renderTerrainLegend(){
 const historicalVisibility=currentMapMode==='terrain'?'visible':'none';
 for(const id of ['po-historic-band','po-historic-shore','ravenna-ridge-fill','ravenna-ridge-edge','po-roman-drainage-line'])if(map.getLayer(id)&&(map.getLayoutProperty(id,'visibility')||'visible')!==historicalVisibility)map.setLayoutProperty(id,'visibility',historicalVisibility);
 if(currentMapMode!=='terrain'){document.querySelector('.brief').classList.remove('po-history');return}
 const close=map.getZoom()>=8.5;
 const center=map.getCenter(),bounds=map.getBounds?.();
 const view=bounds?[bounds.getWest(),bounds.getSouth(),bounds.getEast(),bounds.getNorth()]:[center.lng,center.lat,center.lng,center.lat];
 const nearby=(source,kind)=>map.getZoom()>=8.2&&inAtlasView(physicalStyle.sources[source],view,kind);
 const poNearby=nearby('po-historic-coast');
 const beach=nearby('ravenna-paleolandforms','beach-ridge'),river=nearby('ravenna-paleolandforms','fluvial-ridge');
 const ravennaNearby=beach||river;
 const poRomanNearby=nearby('po-roman-drainage');
 const fucinoNearby=map.getZoom()>=6.2&&inAtlasView(physicalStyle.sources['fucino-lake'],view);
 const egyptNearby=map.getZoom()>=8.25&&center.lng>=28&&center.lng<=34&&center.lat>=29&&center.lat<=33;
 document.querySelector('.brief').classList.toggle('po-history',poNearby);
 document.querySelector('#map-mode-note').textContent=(lang==='zh'?'地图采用现代高程、河湖与海岸。区域与近景海色均由现代海底高程绘制。里海的明暗只表示离岸远近。海色不表示精确测深或古代航海情报；细波纹只是装饰，岸边柔光仅标示海岸。可单独开启山体光影。':'The atlas uses modern elevation, rivers, lakes and shoreline. Regional and close sea colors use modern seabed elevations. Caspian shading indicates distance from shore only. Neither color represents exact soundings or ancient naval intelligence. Fine wave marks are decorative, and the shore glow only marks the coast. Hill shading can be toggled separately.')+(lang==='zh'?' 淡虚线：全景现代5°、近景现代1°海上经纬网，非古航线。':' Faint dashes: modern 5° sea grid at overview and 1° grid close up, not ancient routes.')+(poNearby?(lang==='zh'?' 波河口虚线与柔光仅标示年代未定的海岸参考位置；局部圆顺的现代海岸仍决定海陆，并非前49年海岸复原。':' Po: the dashed line and soft band mark an undated shore reference; the locally rounded modern coast still determines land and sea, not a reconstructed 49 BCE shoreline.'):'' );
 if(egyptNearby)document.querySelector('#map-mode-note').textContent+=lang==='zh'?' 尼罗河三角洲浅绿色区域根据现代河道示意，不代表前49年的冲积土或耕地边界。':' The pale green Nile Delta follows modern mapped branches schematically, not a surveyed 49 BCE alluvial or farmland boundary.';
 if(map.getZoom()>=8.1&&center.lng>=9.5&&center.lng<=13.1&&center.lat>=41&&center.lat<=43.85)document.querySelector('#map-mode-note').textContent+=lang==='zh'?' 台伯河与阿诺河近景线条取自2006—2012年现代河网，不是前49年的精确河道。':' The close Tiber and Arno lines come from a 2006–2012 modern river network, not surveyed 49 BCE courses.';
 if(map.getZoom()>=7.35&&center.lng>=11.8&&center.lng<=12.9&&center.lat>=43.6&&center.lat<=44.5)document.querySelector('#map-mode-note').textContent+=lang==='zh'?' 阿里米努姆附近的马雷基亚河与萨维奥河线条取自现代开放地图，不是前49年的精确河道或河口。':' The Marecchia and Savio lines near Ariminum follow modern open-map courses, not surveyed 49 BCE rivers or mouths.';
 if(ravennaNearby)document.querySelector('#map-mode-note').textContent+=lang==='zh'?' 拉文纳附近细长色带是约公元100年的古海滩脊与河岸地貌研究复原；它们不是前49年的精确海岸，也不改变海陆。':' The narrow bands near Ravenna are reconstructed beach and river ridges for roughly 100 CE; they are not an exact 49 BCE coast and do not change land or sea.';
 if(poRomanNearby)document.querySelector('#map-mode-note').textContent+=lang==='zh'?' 穆蒂纳以北的细虚线是考古记录中的罗马时期排水与土地划分痕迹，年代涵盖前2世纪至公元5世纪；不能断定每条线在前49年已存在。':' The fine dashed lines north of Mutina are archaeological traces of Roman drainage and land division, broadly dated from the 2nd century BCE to the 5th century CE; individual lines are not verified for 49 BCE.';
 if(fucinoNearby)document.querySelector('#map-mode-note').textContent+=lang==='zh'?' 富奇诺湖按现代高程与文献所述水位作约略重建；前49年的湖岸位置未被精确测定，虚线表示此不确定性。':' Fucino Lake is an approximate reconstruction from modern elevation and a published water-level estimate. Its 49 BCE shore was not surveyed; the dashed line marks that uncertainty.';
 const items=[[terrainSwatches.regional,lang==='zh'?'高程 · 浅色低地 → 深色山地 → 浅色高峰':'Elevation · pale lowland → dark mountain → pale summit'],['#5c9293',lang==='zh'?'现代河道与天然湖泊':'Modern rivers & natural lakes'],['#f0e4c4',lang==='zh'?'现代海岸线':'Modern shoreline'],['#2b626d',lang==='zh'?'海水':'Sea']];
 if(map.getZoom()>=7.5)items[3]=['linear-gradient(90deg,#1b4657,#2d6271,#659b9b)',lang==='zh'?'现代海深色带（示意）':'Modern sea-depth colors (schematic)'];
 const bandedLocal=close&&Object.entries(physicalStyle.sources).some(([id,source])=>id.startsWith('elevation-')&&id.endsWith('-higher')&&id!=='elevation-egypt-higher'&&source.bounds&&center.lng>=source.bounds[0]&&center.lng<=source.bounds[2]&&center.lat>=source.bounds[1]&&center.lat<=source.bounds[3]);
 if(bandedLocal)items[0]=[terrainSwatches.local,lang==='zh'?'现代高程色带 · 低地、山地、浅色高峰':'Modern elevation bands · lowland, ridge, pale summit'];
 if(egyptNearby)items[0]=[terrainSwatches.egypt,lang==='zh'?'现代高程色带 · 尼罗河低地至高地':'Modern elevation bands · Nile lowlands to uplands'];
 if(poNearby)items.splice(1,0,['#a5b599',lang==='zh'?'古海岸参考带（示意）':'Historic shore band (schematic)'],['#84694d',lang==='zh'?'古海岸参考线（年代未定）':'Historic shore (undated)',true]);
 if(beach)items.splice(1,0,['#b38d65',lang==='zh'?'拉文纳古海滩脊（约公元100年）':'Ravenna ancient beach ridge (~100 CE)']);
 if(river)items.splice(1,0,['#758975',lang==='zh'?'拉文纳古河岸脊（约公元100年）':'Ravenna ancient river ridge (~100 CE)']);
 if(poRomanNearby)items.splice(1,0,['#587d78',lang==='zh'?'罗马时期排水痕迹（年代范围较宽）':'Roman drainage traces (broad date)',true]);
 if(fucinoNearby)items.splice(1,0,['#5b9093',lang==='zh'?'富奇诺湖（排干前示意）':'Fucino Lake (pre-drainage model)'],['#e3e2c8',lang==='zh'?'古湖岸参考线（不确定）':'Approximate ancient lakeshore',true]);
 if(egyptNearby)items.splice(1,0,['#829a72',lang==='zh'?'尼罗河三角洲低地（示意）':'Nile Delta lowland (schematic)'],['#785f49',lang==='zh'?'现代高程等高线（10–200米）':'Modern elevation contours (10–200 m)']);
 const italyLines=italyContoursEnabled&&map.getZoom()>=7&&inAtlasView(physicalStyle.sources['italy-contours'],view);
 const aegeanLines=map.getZoom()>=8.3&&center.lng>=21.796875&&center.lng<=31.640625&&center.lat>=33.72434&&center.lat<=43.06889;
 if(italyLines||aegeanLines)items.splice(1,0,['#60604b',lang==='zh'?'现代高程等高线（250–1500米）':'Modern elevation contours (250–1500 m)']);
 document.querySelector('.legend').innerHTML=items.map(([color,label,dashed])=>`<span><b class="swatch" style="background:${dashed?`repeating-linear-gradient(90deg,${color} 0 4px,transparent 4px 7px)`:color}"></b>${label}</span>`).join('');
 refreshMapNote();
}
function refreshMapNote(){
 const note=document.querySelector('#map-mode-note'),button=document.querySelector('#map-note-toggle');
 const expanded=note.classList.contains('expanded');
 button.hidden=!expanded&&note.scrollHeight<=note.clientHeight+2;
 button.setAttribute('aria-expanded',String(expanded));
 button.textContent=lang==='zh'?(expanded?'收起地图说明 ▴':'展开地图说明 ▾'):(expanded?'LESS MAP NOTES ▴':'MORE MAP NOTES ▾');
}
function renderHud(){
 renderHudBase();
 setBriefCollapsed(document.querySelector('.brief').classList.contains('collapsed'));
 if(state.scenarioLabel){
  document.querySelector('.brief h1').textContent=n(state.scenarioLabel);
  document.querySelector('.brief > p').textContent=state.legacyScenario==='scenario-rubicon'
   ?lang==='zh'?'架空开局：凯撒已控制北意大利，意大利征召军退守阿雷提乌姆。罗马与庞培仍在元老院手中；侦察、固守或反攻由你决定。':'Alternate opening: Caesar holds northern Italy and the Italian levies have withdrawn to Arretium. Rome and Pompey remain with the Senate; scout, hold or counterattack.'
   :lang==='zh'?'历史背景启发的希腊战区架空部署；结果不预设。':'A Greek theater deployment inspired by history; the outcome is unscripted.';
 }
 if(!state.scenarioLabel&&['caesar','senate'].includes(state.player)&&isWar(state,'caesar','senate')&&(state.year!==(state.startYear??-49)||state.month!==(state.startMonth??1))){
  const romeOwner=region(state,'roma')?.owner;
  const holder=romeOwner===state.player?(lang==='zh'?'你方':'your command'):romeOwner==='senate'&&lang==='en'?'the Senate':romeOwner&&FACTIONS[romeOwner]?n(FACTIONS[romeOwner].short):(lang==='zh'?'其他势力':'another force');
  document.querySelector('.brief > p').textContent=lang==='zh'?`内战仍在继续。罗马目前由${holder}控制。下令前请查看当前战线、注明日期的情报与补给。`:`The civil war continues. Rome is held by ${holder}. Review the current front, dated intelligence and supply before issuing orders.`;
 }
 if(['caesar','senate'].includes(state.player)&&(state.civilWarOutcome||state.campaignOutcome)&&!isWar(state,'caesar','senate')){
  document.querySelector('.identity small').textContent=lang==='zh'?'战后战役':'POSTWAR CAMPAIGN';
  document.querySelector('.era').textContent=lang==='zh'?'内战之后':'AFTER THE CIVIL WAR';
  document.querySelector('#situation .situation-title').textContent=lang==='zh'?'战后态势':'POSTWAR SITUATION';
  document.querySelector('.brief > p').textContent=lang==='zh'?'内战已经结束。你可以继续治理现有领土，或正式结束这场战役。':'The civil war has ended. Continue governing your holdings, or formally end this campaign.';
 }
 document.querySelector('.brief .kicker span').textContent=campaignDate(state.year,state.month,lang);
 refreshPhysicalLabels();
 if(['caesar','senate'].includes(state.player))document.querySelector('.identity strong').innerHTML=`ITALIA <i>·</i> ${lang==='zh'?`${state.year<0?'公元前':'公元'}${Math.abs(state.year)}年`:`${state.year===-49?'XLIX':state.year===-48?'XLVIII':Math.abs(state.year)} ${state.year<0?'BCE':'CE'}`}`;
 endButton.textContent=lang==='zh'?'结束战役':'END CAMPAIGN';endButton.disabled=!!state.achievementState?.finalized;document.querySelector('#advance').disabled=!!state.achievementState?.finalized;document.querySelector('#play-time').disabled=!!state.achievementState?.finalized;refreshEnding();
 atlasFocus.textContent=lang==='zh'?(document.body.classList.contains('atlas-focus')?'返回':'观图'):(document.body.classList.contains('atlas-focus')?'BACK':'MAP');atlasFocus.title=lang==='zh'?'切换地图专注视图':'Toggle map focus view';
 atlasCaption.innerHTML=`<span>SPQR · ${lang==='zh'?'地中海地理图':'MEDITERRANEAN ATLAS'}</span><strong>${lang==='zh'?'陆地 · 海域 · 山脉':'LAND · SEA · RELIEF'}</strong><small>${lang==='zh'?'现代地形与海岸参考；古代边界为近似':'Modern terrain and shoreline; ancient borders are approximate'}</small>`;
 settingsButton.textContent=lang==='zh'?'设置':'SETTINGS';
 navalButton.textContent=lang==='zh'?'海军':'NAVY';
 const legacyLink=document.querySelector('.file-transfer a');if(legacyLink)legacyLink.textContent=lang==='zh'?'罗马遗产':'LEGACY HUB';
 renderTerrainLegend();
 document.querySelectorAll('.grand-site').forEach(el=>{const site=GRAND_SITES.find(x=>x.id===el.dataset.site);if(site)refreshGrandSiteElement(el,site)});
 if(state.grandMap&&currentMapMode==='supply')document.querySelector('#map-mode-note').textContent=lang==='zh'?'绿色表示与己方补给源连通；黄褐色表示较弱补给。◆ 表示失去此地会切断至少一支当前已连通己军的陆上线路；地方储粮和运输可能仍有作用。补给影响战斗、士气与损耗。':'Green marks stronger links to friendly supply sources; ochre marks weaker supply. ◆ marks a friendly node whose loss would cut a currently connected army’s mapped land route; local stores and transport may still help. Supply affects combat, morale and attrition.';
 if(state.grandMap&&currentMapMode==='supply')document.querySelector('.legend').innerHTML=`<span><b class="swatch" style="background:#8ca87d"></b>${lang==='zh'?'补给较强':'Stronger supply'}</span><span><b class="swatch" style="background:#c49b69"></b>${lang==='zh'?'补给较弱':'Weaker supply'}</span><span>✚ / ⚓ ${lang==='zh'?'内陆／港口补给源':'Inland / port supply source'}</span><span>◆ ${lang==='zh'?'关键补给节点':'Critical supply node'}</span><span>! ${lang==='zh'?'被围困军队':'Isolated army'}</span>`;
 if(currentMapMode==='military'){document.querySelector('#map-mode-note').textContent=lang==='zh'?'地点周围的柔和派系色和旗帜表示控制权，并非精确边界；米白色◎数字表示己方兵力，敌军旗帜只来自可能过时的目击。':'Soft faction color around sites and banners show control, not exact borders; ivory ◎ counters show friendly strength. Enemy banners come only from possibly stale sightings.';document.querySelector('.legend').innerHTML=['caesar','senate','shared'].map((id,i)=>`<span class="identity-legend">${factionMark(id)} ${t(['caesar','senate','mixed'][i])}</span>`).join('')+`<span><b class="density-key">◎</b> ${lang==='zh'?'己方兵力（千人）':'Friendly troops (thousands)'}</span><span> ? ${lang==='zh'?'敌军旧目击，数量未知':'Enemy sighting, strength unknown'}</span>`}
 if(currentMapMode==='military')document.querySelector('.legend').insertAdjacentHTML('beforeend',`<span>⌕ ${lang==='zh'?'军议待侦察地点':'War Council recon target'}</span>`);
 if(currentMapMode==='maritime'){document.querySelector('#map-mode-note').textContent=lang==='zh'?'海区与商路为游戏近似；敌舰与海盗危险仅显示有日期的己方报告。封锁仅标己方命令或己港实况。':'Sea zones and lanes are game approximations. Enemy fleets and piracy hazards use dated reports; blockades show our orders or the condition of our own ports.';document.querySelector('.legend').innerHTML=`<span>⚓ ${lang==='zh'?'己方舰队':'Friendly fleet'}</span><span>? ⚓ ${lang==='zh'?'敌舰目击':'Enemy sighting'}</span><span>⚒ ${lang==='zh'?'己方港口设施':'Friendly port facilities'}</span><span>⊘ ${lang==='zh'?'封锁':'Blockade'}</span><span>▰ ${lang==='zh'?'己方补给船':'Friendly supply convoy'}</span><span>⚠ ${lang==='zh'?'有日期的危险报告':'Dated hazard report'}</span><span>─ ${lang==='zh'?'己方商路':'Friendly trade lane'}</span>`}
 if(currentMapMode!=='terrain')document.querySelector('#map-mode-note').textContent+=lang==='zh'?' 区域与近景海色都参考现代海深，里海仅按离岸远近着色。海色不表示古代航海情报。细波纹只是装饰。淡虚线：全景现代5°、近景现代1°海上经纬网，非古航线。':' Regional and close sea colors suggest modern bathymetry. Caspian shading shows distance from shore only. Neither represents ancient naval intelligence. Fine wave marks are decorative. Faint dashes: modern 5° sea grid at overview and 1° grid close up, not ancient routes.';
 refreshMapNote();
 const goals=objectiveDefinitions(state);
 document.querySelectorAll('#objectives [data-objective]').forEach((button,index)=>{
  const progress=state.objectiveProgress?.[goals[index]?.id];if(!progress)return;
  const status=progress.status;
  button.classList.toggle('lost',status==='lost');
  const label=lang==='zh'?{completed:'已完成',lost:'已失去',blocked:'受阻',in_progress:'进行中',not_started:'未开始'}[status]:{completed:'Completed',lost:'Lost',blocked:'Blocked',in_progress:'In progress',not_started:'Not started'}[status];
  button.insertAdjacentHTML('beforeend',`<small class="objective-state">${label}</small>`);
  if(progress.changedTurn!=null&&campaignTurn(state.year,state.month)-progress.changedTurn<=2&&progress.eventId){
   const event=state.campaignEvents.find(e=>e.id===progress.eventId);if(event){const copy=eventText(state,event,lang);button.insertAdjacentHTML('afterend',`<p class="objective-cause">${esc(copy.title)} · ${esc(copy.description)}</p>`)}
  }
 });
 const b=document.querySelector('#notifications');if(b)b.textContent=`${reportLabel('notifications',lang)} (${unreadCount(state)})`;
 if(!['caesar','senate'].includes(state.player)){
  const home=region(state,state.player)||state.regions.find(r=>r.owner===state.player);
  const own=state.armies.filter(a=>a.owner===state.player&&a.men>0).reduce((total,a)=>total+a.men,0);
  const holdings=state.regions.filter(r=>r.owner===state.player).length;
  const wars=state.wars.filter(pair=>pair.includes(state.player)).map(pair=>pair.find(id=>id!==state.player));
  document.querySelector('.identity small').textContent=lang==='zh'?'独立势力战役':'INDEPENDENT CAMPAIGN';
  document.querySelector('.identity strong').textContent=n(FACTIONS[state.player].short)+' · '+(lang==='zh'?(state.year<0?'公元前':'公元')+Math.abs(state.year)+'年':Math.abs(state.year)+' '+(state.year<0?'BCE':'CE'));
  document.querySelector('.brief h1').textContent=n(FACTIONS[state.player].name);
  document.querySelector('.brief > p').textContent=lang==='zh'?'守住本土，管理军队与国库。你可以选择是否介入罗马内战；胜负仍由战役模拟决定。':'Defend your homeland and manage your armies and treasury. You may choose whether to intervene in Rome’s civil war; battles resolve through the campaign simulation.';
  document.querySelector('#situation').innerHTML=`<div class="situation-title">${esc(n(FACTIONS[state.player].short))} · ${lang==='zh'?'战役态势':'CAMPAIGN'}</div><div class="strength-line"><span>${factionMark(state.player)} ${lang==='zh'?'己方野战军':'OWN FIELD FORCE'} <b>${own.toLocaleString()}</b></span></div><p>${lang==='zh'?'控制战区':'Controlled theaters'}: ${holdings}</p><p>${lang==='zh'?'本土忠诚度':'Home loyalty'}: ${home?.owner===state.player?home.loyalty+'%':lang==='zh'?'已失去':'Lost'}</p><p>${lang==='zh'?'交战势力':'At war with'}: ${wars.length?wars.map(id=>esc(n(FACTIONS[id]?.short||[id,id]))).join('、'):(lang==='zh'?'无':'None')}</p>${state.battles?.some(b=>b.attacker.owner===state.player||b.defender.owner===state.player)?`<button id="recent-battle">${lang==='zh'?'查看最近战斗':'LATEST BATTLE'}</button>`:''}`;
  document.querySelector('#recent-battle')?.addEventListener('click',()=>showBattle(state.battles.find(b=>b.attacker.owner===state.player||b.defender.owner===state.player)));
  if(['political','military'].includes(currentMapMode)){
   const flags=[state.player,'caesar','senate'].map(id=>`<span class="identity-legend">${factionMark(id)} ${esc(n(FACTIONS[id].short))}</span>`).join('')+`<span>${lang==='zh'?'其他独立势力：各自旗色':'Other powers: their own banner colors'}</span>`;
   document.querySelector('.legend').innerHTML=flags+(currentMapMode==='military'?`<span><b class="density-key">◎</b> ${lang==='zh'?'己方兵力（千人）':'Friendly troops (thousands)'}</span><span>? ${lang==='zh'?'可能过时的敌军目击':'Possibly stale enemy sighting'}</span><span>⌕ ${lang==='zh'?'军议待侦察地点':'War Council recon target'}</span>`:'');
  }
 }
 if(canAutoSave)writeCurrentCampaign(localStorage,state);
}
function showBattle(b){showBattleBase(b);if(b)document.querySelector('#command-detail').innerHTML=battleReportHtml(state,b,lang)}

renderArmies();
{const rub=document.createElement('div');rub.className='rubicon-label';rub.textContent=lang==='zh'?'卢比孔河 · 约':'RVBICO · ~';rub.title=lang==='zh'?'古河道位置有争议；此处为约略区域。':'Approximate area; ancient course disputed';marker(rub,[12.405,44.09],'right')}
onCampaignReady(()=>{
 map.addSource('grand-political-aura',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
 map.addLayer({id:'grand-political-aura',type:'circle',source:'grand-political-aura',paint:{'circle-color':['get','color'],'circle-radius':['interpolate',['linear'],['zoom'],4,30,5.8,74,6.8,90],'circle-opacity':0,'circle-blur':.9}},'control');
 setTimeout(()=>addPoliticalWash(map,state).then(updateControl).catch(error=>console.error('Coast-clipped political wash could not load',error)),250);
 map.addSource('grand-territories',{type:'geojson',data:grandTerritories});
 map.addLayer({id:'grand-control',type:'fill',source:'grand-territories',paint:{'fill-color':'#baaa8d','fill-opacity':.55,'fill-antialias':false}},'control');
 map.addLayer({id:'grand-border',type:'line',source:'grand-territories',paint:{'line-color':'#654c3f','line-width':['interpolate',['linear'],['zoom'],4,.35,8,1.3],'line-opacity':.78}},'control');
 map.addLayer({id:'grand-hover',type:'line',source:'grand-territories',filter:['==',['get','id'],''],paint:{'line-color':'#f3e6c3','line-width':2.2,'line-opacity':.9}},'control');
 map.on('click','grand-control',e=>{if(!state.grandMap)return;e.originalEvent?.stopPropagation?.();const r=region(state,e.features[0]?.properties?.id);if(!r)return;const unit=state.armies.find(a=>a.id===activeArmy&&a.owner===state.player);if(unit&&!unit.move&&r.id!==unit.region&&previewMarch(state,unit.id,r.id).ok){previewDestination=r.id;showArmy(unit);renderReach(unit)}else showRegion(r)});
 let hoveredTerritory='';
 map.on('mousemove','grand-control',e=>{const id=e.features?.[0]?.properties?.id||'';if(id===hoveredTerritory)return;hoveredTerritory=id;map.setFilter('grand-hover',['==',['get','id'],id])});
 map.on('mouseenter','grand-control',()=>map.getCanvas().style.cursor='pointer');map.on('mouseleave','grand-control',()=>{map.getCanvas().style.cursor='';if(hoveredTerritory){hoveredTerritory='';map.setFilter('grand-hover',['==',['get','id'],''])}});
 const siteMarkers=[],landmarkMacros=new Set();
 for(const site of GRAND_SITES){const major=site.id===site.macro,landmark=!major&&!landmarkMacros.has(site.macro);if(landmark)landmarkMacros.add(site.macro);const el=document.createElement('button');el.className=`grand-site ${major?'major':landmark?'landmark':''}`;el.dataset.site=site.id;refreshGrandSiteElement(el,site);el.onclick=e=>{e.stopPropagation();const r=region(state,site.id),unit=state.armies.find(a=>a.id===activeArmy&&a.owner===state.player);if(unit&&!unit.move&&r.id!==unit.region&&previewMarch(state,unit.id,r.id).ok){previewDestination=r.id;showArmy(unit);renderReach(unit)}else showRegion(r)};siteMarkers.push({site,element:el,marker:new maplibregl.Marker({element:el,anchor:'left'}).setLngLat([site.lon,site.lat]),attached:false})}
 const syncSiteMarkers=()=>{const bounds=map.getBounds?.(),west=bounds?.getWest(),east=bounds?.getEast(),south=bounds?.getSouth(),north=bounds?.getNorth(),lonMargin=bounds?Math.min(4,(east-west)*.15):0,latMargin=bounds?Math.min(3,(north-south)*.15):0;
  for(const entry of siteMarkers){const {site,marker,element}=entry,visible=!bounds||site.lon>=west-lonMargin&&site.lon<=east+lonMargin&&site.lat>=south-latMargin&&site.lat<=north+latMargin;if(visible&&!entry.attached){refreshGrandSiteElement(element,site);marker.addTo(map);entry.attached=true}else if(!visible&&entry.attached){marker.remove();entry.attached=false}}
  layoutArmyStandards();syncSiteCrowding();
 };
 syncSiteCrowding=()=>{
  const zoom=map.getZoom?.(),canProject=typeof map.project==='function';
  const candidates=state.grandMap&&canProject&&zoom>=4.8?standardPoints(armyMarkers,point=>map.project(point)):[];
  for(const {site,element,marker,attached} of siteMarkers){
   const point=attached&&candidates.length?map.project([site.lon,site.lat]):null;
   const nearArmy=!!point&&candidates.some(flag=>Math.abs(point.x-flag.x)<52&&Math.abs(point.y-flag.y)<38);
   // At close scale the main settlement stays named beside its army standard.
   // Lesser sites remain compact, so the flag and city are both selectable.
   const besideArmy=nearArmy&&zoom>=8&&(element.classList.contains('major')||element.classList.contains('landmark'));
   element.classList.toggle('near-army',nearArmy&&!besideArmy);
   element.classList.toggle('beside-army',besideArmy);
   element.querySelector('.standard-town')?.classList.remove('legible');
   element.classList.remove('near-site','name-west','name-south');
   // Overview banners and major city names share a geographical anchor.
   const besideOverviewBanner=site.id==='egypt'&&zoom<4.8&&document.body.classList.contains('atlas-focus');
   const besideRomanBanner=['roma','cisalpine'].includes(site.id)&&zoom<4.8&&document.body.classList.contains('atlas-focus');
   if(typeof marker.setOffset==='function')marker.setOffset(besideArmy?[-element.offsetWidth-14,30]:besideOverviewBanner?[12,18]:besideRomanBanner?[22,0]:[0,0]);
  }
  if(!state.grandMap||zoom<4.8)return;
  const viewport=map.getContainer().getBoundingClientRect(),placed=[];
  const detailed=zoom>=6.2;
  const labelBudget=Math.max(6,Math.floor(6+(zoom-6.2)*15));
  const priority=entry=>entry.element.classList.contains('major')?0:entry.element.classList.contains('landmark')?1:2;
  // Only rendered symbols obstruct names. Never query hidden units.
  const obstacles=[...document.querySelectorAll('.army .standard-pole,.army .standard-field,.army .counter-text,.density-counter,.rubicon-label,.selection,.map-controls,.map-key,.file-transfer,.brief:not(.collapsed),.mast,.credits')]
   .map(el=>el.getBoundingClientRect()).filter(b=>b.width>0&&b.height>0);
  for(const mark of armyMarkers){
   if(!mark.currentOffset)continue;
   const rect=mark.getElement?.()?.getBoundingClientRect();
   if(!rect?.width)continue;
   const line=standardLeader({x:rect.left+rect.width/2,y:rect.bottom},mark.currentOffset,rect.width);
   if(line)obstacles.push(line);
  }
  const overlap=(box,other)=>box.left<other.right+4&&box.right+4>other.left&&box.top<other.bottom+4&&box.bottom+4>other.top;
  const visible=siteMarkers.filter(e=>e.attached&&getComputedStyle(e.element).display!=='none')
   .map(e=>({element:e.element,box:e.element.getBoundingClientRect()}));
  for(const {element,box} of [...visible].sort((a,b)=>priority(a)-priority(b))){
   if(box.width<=18||box.right<=viewport.left||box.left>=viewport.right||box.bottom<=viewport.top||box.top>=viewport.bottom)continue;
   const major=element.classList.contains('major');
   if(detailed&&placed.length>=labelBudget&&!major){element.classList.add('near-site');continue}
   const clear=b=>b.left>=viewport.left+3&&b.right<=viewport.right-3&&b.top>=viewport.top&&b.bottom<=viewport.bottom&&
    !obstacles.some(o=>overlap(b,o))&&!placed.some(o=>overlap(b,o))&&
    !(major&&visible.some(a=>a.element!==element&&a.box.left>b.left-6&&a.box.left<b.right+6&&a.box.top+a.box.height/2>b.top-6&&a.box.top+a.box.height/2<b.bottom+6));
   const fixed=element.classList.contains('beside-army');
   const options=fixed?[[0,0]]:[[0,0],[-box.width,0],[0,24],[-box.width,24]];
   let found=false;
   for(const [dx,dy] of options){
    const candidate={left:box.left+dx,right:box.right+dx,top:box.top+dy,bottom:box.bottom+dy};
    if(!clear(candidate))continue;
    element.classList.toggle('name-west',dx!==0);
    element.classList.toggle('name-south',dy!==0);
    placed.push(candidate);found=true;break;
   }
   if(!found&&!fixed)element.classList.add('near-site');
  }
  // Keep the selectable dot at the surveyed point. Place the settlement
  // name in free space without changing the army marker or its hit area.
  for(const {element,box} of visible){
   const label=element.querySelector('.standard-town');
   if(!label||!element.classList.contains('near-army')||box.width>18||!box.width)continue;
   const dots=visible.filter(site=>site.element!==element&&site.box.width<=18).map(site=>site.box);
   const position=standardTownBox(box,label.offsetWidth,label.offsetHeight,viewport,[...obstacles,...placed,...dots]);
   if(!position)continue;
   label.style.setProperty('--town-x',position.dx+'px');
   label.style.setProperty('--town-y',position.dy+'px');
   label.classList.add('legible');
   placed.push(position);
  }
 };
 // Markers attach before their final screen transforms on a cold load.
 // Recheck once when the map settles, never on every idle event.
 let pending=false,frame=0;
 const reviewLabels=()=>{
  if(!frame)frame=requestAnimationFrame(()=>{frame=0;syncSiteCrowding()});
 };
 reviewSettledSites=()=>{
  reviewLabels();
  if(pending)return;
  pending=true;
  map.once('idle',()=>{pending=false;reviewLabels()});
 };
 document.fonts?.ready.then(reviewLabels);
 document.fonts?.addEventListener('loadingdone',reviewLabels);
 if(typeof ResizeObserver!=='undefined'){
  const panels=new ResizeObserver(reviewLabels);
  for(const node of document.querySelectorAll('.selection,.map-key,.brief,.mast'))panels.observe(node);
 }
 map.on('moveend',reviewSettledSites);
 reviewSettledSites();
 syncSiteMarkers();map.on('moveend',syncSiteMarkers);map.on('resize',syncSiteMarkers);map.on('zoomend',syncSiteCrowding);
});
function routeCasing(source){
 // Same six-pixel dashes as the three-pixel foreground, with a dark rim.
 map.addLayer({id:source+'-casing',type:'line',source,layout:{'line-join':'round'},paint:{'line-color':'#493623','line-width':5,'line-opacity':.82,'line-dasharray':[1.2,1.2]}});
}
onCampaignReady(()=>{map.addSource('preview',{type:'geojson',data:{type:'FeatureCollection',features:[]}});routeCasing('preview');map.addLayer({id:'preview-line',type:'line',source:'preview',paint:{'line-color':['match',['get','mode'],'river','#327b81','#ffdd8b'],'line-width':3,'line-dasharray':[2,2]}});map.addSource('marches',{type:'geojson',data:{type:'FeatureCollection',features:[]}});routeCasing('marches');map.addLayer({id:'march-lines',type:'line',source:'marches',paint:{'line-color':'#f6df9d','line-width':3,'line-opacity':.9,'line-dasharray':[2,2]}});renderArmies();
 // A player can select a destination while the terrain is still loading.
 if(activeArmy&&previewDestination)renderReach(state.armies.find(a=>a.id===activeArmy&&a.owner===state.player));
 map.addSource('route',{type:'geojson',data:republicanRoads,tolerance:0});map.addLayer({id:'ancient-route-ink',type:'line',source:'route',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#74452b','line-width':['interpolate',['linear'],['zoom'],3.6,1.2,5.5,2.6,9,4.1],'line-opacity':['interpolate',['linear'],['zoom'],3.6,.32,5.5,.64,8,.8]}},'control');map.addLayer({id:'ancient-route',type:'line',source:'route',paint:{'line-color':'#ffedbd','line-width':['interpolate',['linear'],['zoom'],3.6,.8,5.5,1.5,9,2.6],'line-opacity':.85,'line-dasharray':[3,2]}},'control');map.addLayer({id:'road-hit',type:'line',source:'route',paint:{'line-color':'#f2d8a0','line-width':12,'line-opacity':.01}});map.on('click','road-hit',e=>{e.originalEvent.stopPropagation();showRoad(e.features[0].properties.name)});map.on('mouseenter','road-hit',()=>map.getCanvas().style.cursor='pointer');map.on('mouseleave','road-hit',()=>map.getCanvas().style.cursor='');map.on('click','control',e=>{if(state.grandMap)return;if(map.queryRenderedFeatures(e.point,{layers:['road-hit']}).length)return;const p=e.features[0].properties;(()=>{const ids=Array.isArray(p.regions)?p.regions:JSON.parse(p.regions||'[]');if(ids.length===1){showRegion(region(state,ids[0]));return}activeArmy=null;clearReach();inspect(p.id.toUpperCase(),t('shared'));const controls=document.querySelector('#lab-orders');for(const id of ids){const r=region(state,id);if(!r)continue;const b=document.createElement('button');b.textContent=n(r.name);b.onclick=()=>showRegion(r);controls.append(b)}})()});map.on('mouseenter','control',()=>map.getCanvas().style.cursor='pointer');map.on('mouseleave','control',()=>map.getCanvas().style.cursor='')});
let tileErrors=0;map.on('error',e=>{if(++tileErrors===3){status.textContent=lang==='zh'?'部分地图数据无法载入；请检查网络连接。':'Some map data could not be loaded; check network access.';status.style.display='block'}console.warn('Map data error',e.error?.message||e.error)});
map.on('load',()=>showRelief(reliefWanted()));
map.on('idle',()=>{if(reliefWanted()&&reliefVisible)showRelief(true)});
map.on('load',()=>{map.on('movestart',pauseReliefWhileMoving);map.on('moveend',restoreReliefAfterMoving);map.on('dragend',restoreReliefAfterMoving);map.on('zoomend',restoreReliefAfterMoving)});
function zoomClass(){const zoom=map.getZoom();document.body.classList.toggle('low-zoom',zoom<5.2);document.body.classList.toggle('regional-zoom',zoom<6.2);document.body.classList.toggle('leader-overview',zoom<4.8)}map.on('zoom',zoomClass);map.on('zoomend',renderTerrainLegend);map.on('moveend',renderTerrainLegend);zoomClass();
document.querySelector('#relief-toggle').onclick=()=>{
 reliefEnabled=!reliefWanted();
 tryStore(localStorage,'spqr-relief-v2',reliefEnabled?'on':'off');
 clearTimeout(reliefRestoreTimer);
 showRelief(reliefEnabled);
 renderHud();
};
let lastButtonZoom=null,lastButtonZoomAt=0;
function stepZoom(delta){const now=performance.now(),base=lastButtonZoom!==null&&now-lastButtonZoomAt<1200?lastButtonZoom:map.getZoom();lastButtonZoom=Math.min(map.getMaxZoom(),Math.max(map.getMinZoom(),base+delta));lastButtonZoomAt=now;map.zoomTo(lastButtonZoom)}
document.querySelector('#zoom-in').onclick=()=>stepZoom(1);document.querySelector('#zoom-out').onclick=()=>stepZoom(-1);document.querySelector('#reset').onclick=()=>{lastButtonZoom=null;map.flyTo({center:campaignCenter(state.player),zoom:5.45})};

let turnStatusEvent=null,turnStatusBriefing=null;
function renderTurnStatus(){
 const headline=turnStatusEvent,briefing=turnStatusBriefing;
 if(headline){const copy=eventText(state,headline,lang);status.innerHTML=`<strong>${esc(copy.title)}</strong> · ${eventDate(headline,lang)} · ${esc(copy.description)} <button id="status-report">${reportLabel('location',lang)}</button>${headline.battleId?`<button id="status-battle">${reportLabel('battle',lang)}</button>`:''}<button id="status-armies">${reportLabel('armies',lang)}</button><button id="status-close">${reportLabel('close',lang)}</button>`;status.querySelector('#status-report').onclick=()=>{if(headline.regionId){map.flyTo({center:namedPoints[headline.regionId],zoom:6});showRegion(region(state,headline.regionId))}else openChronicle()};status.querySelector('#status-battle')?.addEventListener('click',()=>showBattle(state.battles.find(b=>b.id===headline.battleId)));status.querySelector('#status-armies').onclick=()=>openOwnArmies();status.querySelector('#status-close').onclick=()=>status.style.display='none'}
 else if(briefing){status.innerHTML=`<span>${reportLabel('briefing',lang)} · ${lang==='zh'?'国库':'Treasury'} ${briefing.delta.treasury>=0?'+':''}${briefing.delta.treasury} · ${lang==='zh'?'粮食':'Food'} ${briefing.delta.food>=0?'+':''}${briefing.delta.food} · <button id="status-report">${reportLabel('chronicle',lang)}</button></span>`;status.querySelector('#status-report').onclick=openChronicle}
}
function advanceTurn(){
 if(state.achievementState?.finalized||state.pendingCivilSettlement){setPlaying(false);return}
 const before=state.nextCampaignEvent;
 tick(state);
 if(state.achievementState?.finalized){syncFinalizedProfile();setPlaying(false)}
 if(state.pendingCivilSettlement)setPlaying(false);
 const currentEvents=state.campaignEvents.filter(e=>Number(e.id.slice(3))>=before);
 renderArmies();
 for(const event of currentEvents.filter(e=>e.type==='battle'&&e.regionId&&namedPoints[e.regionId])){
  const icon=document.createElement('button');icon.className='battle-indicator';icon.title=reportLabel('battle',lang);icon.setAttribute('aria-label',icon.title);icon.textContent='⚔';
  icon.onclick=e=>{e.stopPropagation();showBattle(state.battles.find(b=>b.id===event.battleId))};
  const battle=state.battles.find(b=>b.id===event.battleId);
  const contact=battle?.meeting&&battle.meetingFrom&&state.grandMap?meetingPoint(grandRouteCoordinates(battle.meetingFrom,battle.region),battle.meetingFraction):null;
  if(contact){icon.dataset.meeting='true';icon.title=lang==='zh'?'行军遭遇战':'Meeting engagement';icon.setAttribute('aria-label',icon.title)}
  const m=marker(icon,contact||namedPoints[event.regionId]);battleMarkers.push(m);setTimeout(()=>{m.remove();battleMarkers=battleMarkers.filter(x=>x!==m)},10000);
 }
 for(const event of currentEvents.filter(e=>e.type==='control'&&namedPoints[e.regionId])){
  const icon=document.createElement('button');icon.className='territory-change-marker';icon.innerHTML=factionMark(event.newOwner,'insignia');icon.title=eventText(state,event,lang).title;
  icon.onclick=e=>{e.stopPropagation();map.flyTo({center:namedPoints[event.regionId],zoom:6});showRegion(region(state,event.regionId))};
  const m=marker(icon,namedPoints[event.regionId],'top',[0,-35]);setTimeout(()=>m.remove(),12000);
 }
 const current=state.armies.find(a=>a.id===activeArmy&&a.owner===state.player)||reportedArmies(state,state.player).find(a=>a.id===activeArmy);
 if(current)showArmy(current);else clearReach();renderHud();renderLeaders();
 if(activeFaction)showFaction(activeFaction,factionSection);
 else if(activeInfo?.type==='character')characterUI.show(activeInfo.id);
 else if(activeInfo?.type==='road')showRoad(activeInfo.name);
 else if(activeInfo?.type==='city'){const selected=cities.find(c=>c.name===activeInfo.name);if(selected)showCity(selected)}
 else if(activeInfo?.type==='region')showRegion(region(state,activeInfo.id));
 else if(activeInfo?.type==='development')showDevelopment(activeInfo.page);
 else if(activeInfo?.type==='chronicle')openChronicle();
 else if(activeInfo?.type==='notifications')openNotifications();
 else if(activeInfo?.type==='naval')showNaval(activeInfo.section);
 const lost=currentEvents.find(e=>e.type==='control'&&e.previousOwner===state.player);
 const headline=lost||currentEvents.find(e=>e.severity==='critical'||e.severity==='major');
 const briefing=state.briefings[0];
 turnStatusEvent=headline;turnStatusBriefing=briefing;renderTurnStatus();
 status.style.display='flex';
 if(playing&&state.reportPreferences?.pauseCritical&&latestCritical(state,before))setPlaying(false);
 emit('advance','',{battle:currentEvents.some(e=>e.type==='battle')});
}
document.querySelector('#advance').onclick=advanceTurn;
document.querySelector('#development').onclick=()=>showDevelopment();
function setPlaying(on){if(timer)clearInterval(timer);timer=null;playing=on&&!state.achievementState?.finalized&&!state.pendingCivilSettlement;if(playing)timer=setInterval(advanceTurn,speed===1?2000:speed===2?1000:500);renderHud()}
document.querySelector('#play-time').onclick=()=>setPlaying(!playing);document.querySelector('#time-speed').onclick=()=>{speed=speed===1?2:speed===2?4:1;if(playing)setPlaying(true);else renderHud()};

document.querySelector('#return-campaign').onclick=e=>{e.preventDefault();try{stageHandoff(sessionStorage,state,'campaign');setPlaying(false);location.assign('../')}catch{status.textContent=lang==='zh'?'无法切换：浏览器未能暂存战役，请检查存储设置。':'Could not transfer the campaign. Check browser storage settings.';status.style.display='block'}};
document.querySelector('#language').onclick=()=>{const reopenAssessment=!!document.querySelector('.prebattle-screen'),reopenReference=activeInfo?.type==='development'&&!!document.querySelector('.dev-reference[open]');lang=lang==='en'?'zh':'en';if(!mapCurtain.hidden)mapCurtain.textContent=chartingLabel();tryStore(localStorage,'spqr-lang',lang);renderHud();renderArmies();const u=state.armies.find(a=>a.id===activeArmy&&a.owner===state.player)||reportedArmies(state,state.player).find(a=>a.id===activeArmy);if(u)showArmy(u);else if(activeBattle)showBattle(activeBattle);else if(activeFaction)showFaction(activeFaction,factionSection);else if(activeInfo?.type==='character')characterUI.show(activeInfo.id);else if(activeInfo?.type==='road')showRoad(activeInfo.name);else if(activeInfo?.type==='city')showCity(cities.find(c=>c.name===activeInfo.name));else if(activeInfo?.type==='region')showRegion(region(state,activeInfo.id));else if(activeInfo?.type==='development'){showDevelopment(activeInfo.page);if(reopenReference)document.querySelector('.dev-reference')?.setAttribute('open','')}else if(activeInfo?.type==='chronicle')openChronicle();else if(activeInfo?.type==='notifications')openNotifications();else if(activeInfo?.type==='resources')showResource(activeInfo.id);else if(activeInfo?.type==='help')openHelp();else if(activeInfo?.type==='settings')showSettings();else if(activeInfo?.type==='naval')showNaval(activeInfo.section);else if(document.querySelector('.faction-directory'))factionDirectory();if(reopenAssessment&&u&&previewDestination)document.querySelector('#lab-orders button')?.click();tutorial.refresh()};
document.querySelector('#language').addEventListener('click',()=>{if(status.style.display!=='none'&&status.querySelector('#status-report'))renderTurnStatus()});
let reportFilters={};
function openChronicle(){activeInfo={type:'chronicle'};activeBattle=null;activeArmy=null;previewDestination='';clearReach();inspect(reportLabel('chronicle',lang),lang==='zh'?'可按日期、类型、派系和战区筛选。':'Filter by date, type, faction and region.');document.querySelector('#command-detail').innerHTML=briefingHtml(state,lang)+chronicleHtml(state,lang,reportFilters);document.querySelectorAll('[data-report-filter]').forEach(el=>el.onchange=()=>{reportFilters[el.dataset.reportFilter]=el.value;openChronicle()})}
function openNotifications(){activeInfo={type:'notifications'};activeBattle=null;activeArmy=null;previewDestination='';clearReach();inspect(reportLabel('notifications',lang),lang==='zh'?'重要事件和未读消息':'Important events and unread dispatches');document.querySelector('#command-detail').innerHTML=notificationsHtml(state,lang);const pref=document.querySelector('#pause-critical');if(pref)pref.onchange=()=>{state.reportPreferences.pauseCritical=pref.checked};document.querySelector('#mark-all-reports-read')?.addEventListener('click',()=>{markAllRead(state);renderHud();openNotifications()})}
function openOwnArmies(){inspect(reportLabel('armies',lang),lang==='zh'?'己方野战军':'Friendly field armies');document.querySelector('#command-detail').innerHTML=state.armies.filter(a=>a.owner===state.player).map(a=>`<button data-own-army="${esc(a.id)}">${esc(n(a.name))} · ${esc(n(region(state,a.region).name))} · ${a.men.toLocaleString()}</button>`).join('');document.querySelectorAll('[data-own-army]').forEach(button=>button.onclick=()=>{const a=state.armies.find(a=>a.id===button.dataset.ownArmy);if(a){map.flyTo({center:namedPoints[a.region],zoom:6});showArmy(a)}})}
document.querySelector('#chronicle').onclick=openChronicle;
document.querySelector('#notifications').onclick=openNotifications;
document.addEventListener('click',e=>{
 const button=e.target.closest('[data-report-region],[data-report-battle],[data-report-army],[data-report-army-list],[data-report-read],[data-report-government],[data-report-character]');
 if(!button)return;
 if(button.dataset.reportRegion){const r=region(state,button.dataset.reportRegion);if(r){map.flyTo({center:namedPoints[r.id],zoom:6});showRegion(r)}}
 else if(button.dataset.reportBattle)showBattle(state.battles?.find(b=>b.id===button.dataset.reportBattle));
 else if(button.hasAttribute('data-report-army-list'))openOwnArmies();
 else if(button.dataset.reportArmy){const a=state.armies.find(a=>a.id===button.dataset.reportArmy&&a.owner===state.player);if(a)showArmy(a);else openOwnArmies()}
 else if(button.dataset.reportRead){markRead(state,button.dataset.reportRead);renderHud();openNotifications()}
 else if(button.dataset.reportGovernment)showFaction(button.dataset.reportGovernment);
 else if(button.dataset.reportCharacter)characterUI.show(button.dataset.reportCharacter);
});
document.addEventListener('click',e=>{if(e.target.closest('button'))return;const card=e.target.closest('.report-card[data-event-id]');if(!card)return;const entry=state.campaignEvents.find(x=>x.id===card.dataset.eventId);if(entry?.regionId&&namedPoints[entry.regionId]){map.flyTo({center:namedPoints[entry.regionId],zoom:6});showRegion(region(state,entry.regionId))}});

syncFinalizedProfile();renderHud();

document.querySelector('#capture').onclick=async()=>{const button=document.querySelector('#capture');button.disabled=true;status.style.display='none';try{if(!window.html2canvas){await new Promise((resolve,reject)=>{const script=document.createElement('script'),timer=setTimeout(()=>{script.remove();reject(Error('Screenshot library timed out'))},12000);script.src='./vendor/html2canvas.min.js?v=1.4.1';script.onload=()=>{clearTimeout(timer);resolve()};script.onerror=()=>{clearTimeout(timer);script.remove();reject(Error('Screenshot library unavailable'))};document.head.append(script)})}const ready=await waitForMapIdle(map);if(!(await waitForChartedMap()))throw Error('Map is still drawing');const canvas=await html2canvas(document.body,{backgroundColor:'#17262a',scale:1,useCORS:true,logging:false});const link=document.createElement('a');link.download=`spqr-map-${canvas.width}x${canvas.height}.png`;const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw Error('Screenshot encoding failed');const imageUrl=URL.createObjectURL(blob);link.href=imageUrl;let preview=document.querySelector('#capture-result');if(!preview){preview=document.createElement('img');preview.id='capture-result';preview.hidden=true;document.body.append(preview)}preview.src=imageUrl;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(imageUrl),60000);if(!ready||tileErrors){status.textContent=lang==='zh'?'地图资源可能未全部加载，截图可能不完整。':'Some map data may not have loaded; the screenshot may be incomplete.';status.style.display='block'}}catch(e){status.textContent=lang==='zh'?'截图失败，请重试。':'Screenshot failed; please retry.';status.style.display='block';console.warn(e)}finally{button.disabled=false}};

if(new URLSearchParams(location.search).has('perf')){let count=0,start=performance.now();function sample(now){count++;if(now-start<3000)requestAnimationFrame(sample);else{document.body.dataset.perfFps=String(Math.round(count*1000/(now-start)));document.body.dataset.perfSeconds=String(((now-start)/1000).toFixed(1))}}requestAnimationFrame(sample)}

function saveSlot(action){const choice=document.querySelector('#save-slot').value;if(!['1','2','3'].includes(choice))return;const key=`spqr-save-${choice}`;if(action==='save'){const saved=tryStore(localStorage,key,JSON.stringify(state));status.textContent=saved?(lang==='zh'?`已保存至栏位 ${choice}`:`Saved to slot ${choice}`):(lang==='zh'?'浏览器存储不可用，无法保存；请下载战役存档。':'Browser storage is unavailable. Download the campaign save instead.');status.style.display='block';return}const raw=localStorage.getItem(key);if(!raw){status.textContent=lang==='zh'?'此存档栏为空。':'This slot is empty.';status.style.display='block';return}try{const saved=importCampaign(raw);setPlaying(false);tutorial.stop();document.querySelector('#start-overlay').hidden=true;state=saved;canAutoSave=true;syncFinalizedProfile();activeInfo=null;activeFaction=null;activeBattle=null;activeArmy=null;previewDestination='';clearReach();battleMarkers.forEach(m=>m.remove());battleMarkers=[];renderArmies();renderHud();inspect(lang==='zh'?'存档已读取':'Campaign loaded',lang==='zh'?'已恢复战役状态。':'Campaign state restored.');status.style.display='none'}catch(e){status.textContent=lang==='zh'?'存档无法读取。':'Could not load this save.';status.style.display='block'}}
document.querySelector('#save').onclick=()=>saveSlot('save');document.querySelector('#load').onclick=()=>saveSlot('load');
const transfer=document.createElement('div');transfer.className='file-transfer';transfer.innerHTML='<button id="download-save" class="hud-button"></button><button id="upload-save" class="hud-button"></button><a id="transfer-legacy" class="hud-button" href="../legacy/"></a><input id="upload-save-file" type="file" accept=".json,application/json" hidden>';document.body.append(transfer);
function refreshTransferLabels(){const zh=lang==='zh',download=transfer.querySelector('#download-save'),upload=transfer.querySelector('#upload-save'),legacy=transfer.querySelector('#transfer-legacy');download.textContent=zh?'↓ 导出存档':'↓ EXPORT SAVE';download.title=zh?'下载当前战役存档文件':'Download the current campaign save file';download.setAttribute('aria-label',download.title);upload.textContent=zh?'↑ 导入存档':'↑ IMPORT SAVE';upload.title=zh?'上传战役存档文件':'Upload a campaign save file';upload.setAttribute('aria-label',upload.title);legacy.textContent=zh?'罗马遗产':'LEGACY HUB'}
refreshTransferLabels();document.querySelector('#language').addEventListener('click',refreshTransferLabels);
document.querySelector('#download-save').onclick=()=>downloadCampaign(state);document.querySelector('#upload-save').onclick=()=>document.querySelector('#upload-save-file').click();document.querySelector('#upload-save-file').onchange=async e=>{const file=e.target.files?.[0];if(!file)return;try{if(file.size>5_000_000)throw Error('size');const loaded=importCampaign(await file.text());setPlaying(false);tutorial.stop();document.querySelector('#start-overlay').hidden=true;state=loaded;canAutoSave=true;syncFinalizedProfile();activeArmy=null;activeBattle=null;activeFaction=null;activeInfo=null;previewDestination='';clearReach();battleMarkers.forEach(m=>m.remove());battleMarkers=[];renderArmies();renderHud();inspect(lang==='zh'?'上传成功':'Save imported',lang==='zh'?'战役已恢复。':'Campaign restored.');status.style.display='none'}catch{status.style.display='block';status.textContent=lang==='zh'?'存档文件无法读取。':'Could not import the save file.'}finally{e.target.value=''}};

document.querySelector('#map-mode').onchange=e=>{currentMapMode=e.target.value;renderArmies();renderHud()};
document.querySelector('#objective-toggle').onclick=()=>{objectivesOpen=!objectivesOpen;renderHud()};

let briefManuallyToggled=false;
function setBriefCollapsed(collapsed){const brief=document.querySelector('.brief'),toggle=document.querySelector('#brief-toggle');brief.classList.toggle('collapsed',collapsed);toggle.textContent=collapsed?'›':'‹';toggle.setAttribute('aria-expanded',String(!collapsed));toggle.setAttribute('aria-label',lang==='zh'?(collapsed?'展开战役简报':'收起战役简报'):(collapsed?'Expand campaign briefing':'Collapse campaign briefing'));if(!collapsed)requestAnimationFrame(refreshMapNote)}
document.querySelector('#brief-toggle').onclick=()=>{briefManuallyToggled=true;setBriefCollapsed(!document.querySelector('.brief').classList.contains('collapsed'))};
document.querySelector('#map-note-toggle').onclick=()=>{document.querySelector('#map-mode-note').classList.toggle('expanded');refreshMapNote()};
const compactAtlas=matchMedia('(max-width:600px)');
const crowdedAtlas=matchMedia('(max-width:1350px) and (max-height:720px)');
function foldBriefForCompact(){if(compactAtlas.matches&&!briefManuallyToggled)setBriefCollapsed(true)}
foldBriefForCompact();compactAtlas.addEventListener('change',foldBriefForCompact);

document.querySelector('#factions').onclick=factionDirectory;
function resourceHelp(id){
 const f=state.factions[state.player],b=nationalBudget(state,state.player),zh=lang==='zh';
 const signed=n=>(n>=0?'+':'')+Math.round(n);
 const info={
  treasury:zh?`国库 ${f.treasury}；预计每月 ${signed(b.projectedNet)}。包含税收、军费、舰队、任命、理念和建筑；额外行动另行结算。`:`Treasury ${f.treasury}; projected monthly ${signed(b.projectedNet)}. Includes tax, army, fleets, offices, ideas and buildings; ordered actions are separate.`,
  food:zh?`粮食 ${f.food}；预计每月 ${signed(b.foodNet)}，容量 ${f.foodCapacity??b.foodCapacity}。负粮会削弱稳定与军队。`:`Food ${f.food}; projected monthly ${signed(b.foodNet)}, capacity ${f.foodCapacity??b.foodCapacity}. Shortages harm stability and armies.`,
  manpower:zh?`兵源 ${f.manpower.toLocaleString()}；预计每月恢复 ${signed(b.manpowerNet)}。征召需要3000兵源。`:`Manpower ${f.manpower.toLocaleString()}; projected monthly gain ${signed(b.manpowerNet)}. Recruitment costs 3,000.`,
  stability:zh?`稳定度 ${f.stability}%。债务或粮食短缺会降低稳定度。`:`Stability ${f.stability}%. Debt and food shortages reduce stability.`,
  legitimacy:zh?`合法性 ${f.legitimacy}%。宣战会降低合法性，内战和议可以提高合法性。`:`Legitimacy ${f.legitimacy}%. War declarations reduce it; a civil settlement can improve it.`
 };return info[id]||'';
}function showResource(id){activeInfo={type:'resources',id};activeFaction=null;activeBattle=null;activeArmy=null;previewDestination='';clearReach();inspect(lang==='zh'?'资源与政治':'RESOURCES & POLITICS',lang==='zh'?'每月变化根据当前战区和军队估算。':'Monthly changes are estimates based on current theaters and armies.');const panel=document.querySelector('#command-detail'),zh=lang==='zh',tax=state.factions[state.player].tax;panel.innerHTML=`<div class="help-list">${['treasury','food','manpower','stability','legitimacy'].map(k=>`<p>${esc(resourceHelp(k))}</p>`).join('')}</div><p class="battle-note">${zh?'税率影响收入与地方忠诚：低税每月恢复忠诚，高税每月降低忠诚。':'Tax rates affect income and theater loyalty: low tax restores loyalty, high tax reduces it.'}</p><div class="diplomacy-actions">${['low','normal','high'].map(level=>`<button data-tax="${level}" ${tax===level?'disabled':''}>${zh?({low:'低税',normal:'标准税',high:'高税'})[level]:({low:'LOW TAX',normal:'NORMAL TAX',high:'HIGH TAX'})[level]}</button>`).join('')}</div>`;panel.insertAdjacentHTML('afterbegin',budgetHtml(state,lang,warContributionPlan(state,state.player),emergencyProvisionsPlan(state,state.player),state.player==='caesar'?aerariumPlan(state,state.player):null));bindEmergencyRelease(panel,state,lang,()=>{renderArmies();renderHud();showResource(id)});panel.querySelector('#sell-reserve-grain')?.addEventListener('click',()=>{if(sellReserveGrain(state)){renderHud();showResource(id)}});panel.querySelector('#civic-relief')?.addEventListener('click',()=>{if(fundCivicRelief(state).ok){renderHud();showResource(id)}});panel.querySelector('#emergency-provisions')?.addEventListener('click',()=>{const result=collectEmergencyProvisions(state,state.player);if(result.ok){renderHud();showResource(id)}});panel.querySelector('#war-contribution')?.addEventListener('click',()=>{const result=collectWarContributions(state,state.player);if(result.ok){renderHud();showResource(id)}});panel.querySelector('#seize-aerarium')?.addEventListener('click',()=>{const result=seizeAerarium(state,state.player);if(result.ok){renderHud();showResource(id)}});panel.querySelectorAll('[data-tax]').forEach(b=>b.onclick=()=>{if(setTax(state,state.player,b.dataset.tax)){renderHud();showResource(id)}});emit('resources')}
document.querySelector('#resources-help').onclick=()=>showResource('treasury');
const helpEntries=[
 {kind:'game',en:'Move an army',zh:'如何行军',enBody:'Select your army, choose an adjacent destination, review the route and confirm. Advance months to finish travel. Crossing by sea costs 8 treasury.',zhBody:'选择己方军队，在相邻战区中选择目的地，检查路线后确认。推进月份完成行军；海上运输需要8国库。'},
 {kind:'game',en:'Battles and morale',zh:'战斗与士气',enBody:'Battles resolve when armies meet. Strength, morale, command skill, experience, food, terrain and forts influence the result. The report shows your forces and losses; exact enemy details remain unknown.',zhBody:'敌军遭遇时即时结算。兵力、士气、指挥、经验、粮食、地形和工事影响结果。战报显示己方兵力和伤亡；敌军确切数据仍未知。'},
 {kind:'game',en:'Food and supply',zh:'粮食与补给',enBody:'Food below 20 reduces combat power. Operational supply depends on friendly ports, cities and depots; weak links reduce combat power and can cause attrition. The theater supply limit is a reference figure, not a separate cap.',zhBody:'粮食低于20时战斗力下降。实际补给取决于己方港口、城市和补给站的连通；补给薄弱会削弱战力并可能造成损耗。战区补给上限是参考数值，不是另一项独立限制。'},
 {kind:'game',en:'Recruitment and manpower',zh:'征召与兵源',enBody:'Select a city, open Manage theater, then recruit in a theater you control. Base cost: 24 treasury, 3,000 manpower and 6 food; a local armory lowers the treasury cost to 21. The new army adds about 3 treasury upkeep and 2.5 food use each month.',zhBody:'选择城市，打开管理战区，在己方战区征召。基础费用为24国库、3000兵源和6粮食；当地军械库将国库费用降至21。新军队每月约增加3国库军费与2.5粮食消耗。'},
 {kind:'game',en:'Diplomacy and control',zh:'外交与控制',enBody:'Different powers may be at war, allied or at peace. Open Factions, choose a power and use diplomacy. Official inquiries are sent by letter and take months; no reply or refusal is possible.',zhBody:'各势力可能交战、结盟或和平。点击势力并选择国家即可进行外交。直接询问需要寄信，数月后可能收到答复、拒答或没有回信。'},
 {kind:'game',en:'Provincial loyalty and unrest',zh:'地方忠诚与叛乱',enBody:'Theater loyalty affects tax income. High taxes lower it; low taxes restore it. Below 25 loyalty and 60 national stability, an unguarded theater can fall to rebels; a weak local garrison must fight the uprising.',zhBody:'战区忠诚度影响税收。高税会降低忠诚度，低税可恢复。忠诚低于25且国家稳定度低于60时，无守军战区可能直接失守；薄弱驻军则会与起义军交战。'},
 {kind:'game',en:'Turns, saving and objectives',zh:'回合、存档与目标',enBody:'Advance one month to resolve movement, economy, sieges and AI. The Chronicle records events. Select a save slot and press Save or Load. Click an objective for guidance; it will not issue orders.',zhBody:'推进一个月以结算行军、经济、围攻与AI行动。战报记录事件；选择存档栏后点击保存或读取。点击目标可查看指引，不会自动下令。'},
 {kind:'game',en:'Terrain relief and performance',zh:'地形光影与性能',enBody:'Use REL beside the zoom controls to toggle land relief. The physical coastline, land and sea colors, political control, and gameplay remain visible. Your browser remembers the setting.',zhBody:'使用缩放按钮旁的“光影”切换陆地地形阴影。关闭后海岸线、海陆配色、政治控制和游戏规则仍然保留。浏览器会记住此设置。'},
 {kind:'game',en:'Appointing a commander',zh:'任命军队指挥官',enBody:'Select a stationary friendly army to appoint an available person in the same theater or relieve its commander. The former commander remains in the theater; the army’s base command rating stays unchanged, health affects combat, and no person may command two armies. Commanded battles increase that person’s power by 2% each, up to 10%, and the experience remains when reassigned.',zhBody:'选择未行动的己方军队，可任命同战区的可用己方人物，也可解除当前指挥。原指挥官留在战区；军队基础指挥评级不变，人物健康影响战斗，一人不能同时指挥两支军队。人物每指挥一场战斗可提高2%指挥战力，最多10%，转任后仍保留。'},
 {kind:'game',en:'Theater administrators',zh:'战区行政官',enBody:'Select a city in your controlled theater to appoint an eligible person located there for 5 treasury. The appointment adds one theater loyalty each quarter; dismissal is free. Health, loyalty, availability and control determine whether the assignment continues. The role is a game abstraction, not a historical city office or proof of presence in that city. Foreign local authorities remain unknown.',zhBody:'选择己方控制战区中的城市，可以花费5国库任命位于该战区的合格人物；任职期间每季度增加该战区1点忠诚，解除免费。健康、忠诚、人员状态或控制权变化可能使其卸任。这是游戏中的战区职务，不是历史城市官职，也不代表此人就在城内；外国地方负责人未知。'},
 {kind:'game',en:'Administrative assignments',zh:'行政任命',control:'#factions',enBody:'Open your faction to appoint finance, supply and administration officers. Appointment costs 5 treasury; dismissal is free. Capable friendly people need at least 40 loyalty and cannot command an army, hold another assignment or travel independently while appointed. An unavailable official loses the assignment before the next monthly economy.',zhBody:'打开己方势力，可任命财务、粮秣和政务专员。任命消耗5国库，解除免费。人选必须有至少40忠诚、能够履职，不能指挥军队或兼任其他职位；任职期间不能独立旅行。无法履职的官员会在下次月度经济结算前卸任。'},
 {kind:'game',en:'Commander loyalty',zh:'将领忠诚',control:'#factions',enBody:'Friendly character profiles have simulated loyalty, separate from theater loyalty. Low faction stability reduces personal loyalty each year. During the Roman civil war, a non-leading officer without an army may defect when loyalty reaches 20 or below.',zhBody:'己方人物档案中的模拟忠诚度与战区忠诚度不同。势力稳定度低时，个人忠诚每年下降。罗马内战期间，忠诚不高于20、未领导派系且未指挥军队的官员可能倒戈。'},
 {kind:'game',en:'Reports and uncertainty',zh:'情报报告与不确定性',control:'#factions',enBody:'Open Factions, choose another power, then Letters & Intelligence. Reports show source, observation date, reliability and confidence. Political stability and possible succession plans can be investigated; no identifiable names do not prove absence or erase the last named leader report, and no information does not prove no plan exists. Conflicting reports remain visible; old reports may be wrong. Your save contains the true simulated world and is not a secrecy boundary.',zhBody:'打开“势力”，选择其他势力，再打开“书信与情报”。报告显示来源、观察日期、可靠性和可信度；可以调查政治稳定度和可能的继任安排；没有可核实的姓名不代表无人执政或没有竞争者，也不会覆盖旧领袖报告；没有消息不等于没有计划。冲突报告会保留，旧报告可能错误。本地存档包含真实模拟状态，并非保密边界。'},
 {kind:'game',en:'Letters and direct questions',zh:'书信与直接询问',control:'#factions',enBody:'A direct inquiry costs 3 treasury and normally takes 2–5 months. A letter or reply may be lost; war increases the risk on the return journey. The court may refuse, and its answer is unverified. Other diplomatic buttons currently resolve immediately.',zhBody:'直接询问消耗3国库，通常需要2至5个月。信件或回信可能遗失，交战会增加返程风险；对方可能拒答，官方答复未经独立核实。其他外交按钮目前即时结算。'},
 {kind:'game',en:'Spies, captured agents and release',zh:'间谍、被俘与释放',control:'#factions',enBody:'A spy costs 12 treasury and takes 4 months; discovery or capture harms relations. Each faction normally has three agents; Court Informant Patronage adds one while equipped. Missions and captivity occupy capacity. A release letter costs 8 treasury and takes about 4 months; it may be refused or unanswered.',zhBody:'派遣间谍消耗12国库、需要4个月；被发现或被捕会损害关系。每个势力通常有3名情报人员；装配宫廷情报人员扶持后增加1名。执行任务或被俘会占用人手。请求释放需8国库，约4个月后可能被拒或没有回信。'},
 {kind:'game',en:'Personal meetings and travel',zh:'人物旅行与个人会面',control:'#factions',enBody:'Open your faction and select an independent character to plan a journey. Army commanders and seriously ill characters cannot travel independently; wounds and frailty slow each leg. A personal audience with a reported leader, claimant or commander costs 3 treasury and takes 2 months; both people must actually be in the same theater and may not meet. Reports can be stale or wrong. Trust and relations affect acceptance; a successful meeting improves relations by 3. For 36 months, personal trust can add up to 10 toward alliance eligibility, subject to other constraints. A known contact can improve a later claimant support offer, but letters may still be lost or refused.',zhBody:'打开己方势力并选择独立人物以规划旅行。随军指挥官和重病人物不能单独出行，受伤或衰弱会拖慢每段行程。可向已报告的领袖、竞争者或指挥官请求个人会面，消耗3国库、需要2个月；双方须实际位于同一战区，也可能无法会面。报告可能过时或错误。已有信任及势力关系影响接受意愿；成功会面使双方关系提高3；36个月内，个人信任还能为结盟条件提供最多10点加成，但不能排除其他阻碍。可让有信任的人帮助联系竞争者，但书信仍可能丢失或被拒。'},
 {kind:'game',en:'Character health and succession',zh:'人物健康与继任',control:'#factions',enBody:'Game health, wounds and illness are simulated, not historical diagnoses. Health changes are checked monthly; illness and wounds can improve or worsen, including recovery from serious illness. Wounds, service and shortages affect risk. A seriously ill or dying commander is relieved before movement or battle; an unnamed officer takes over while the person remains in the last theater. Political authority is handled separately. In your faction panel designate a possible successor for 5 treasury; when a leader is incapacitated, changing the acting deputy costs 5. A living co-leader remains in office. A commander missing after defeat may regain contact after three months if the faction controls a theater; health events pause while missing.',zhBody:'健康、战伤和疾病是游戏模拟，并非历史诊断。健康每月结算，疾病与战伤可能好转或恶化，重病也有机会康复。战伤、军旅与粮食短缺会影响风险。重病或垂危的将领会在行军或战斗前卸下军职，由未具名军官接替；人物留在原战区，政治领导另行处理。在己方势力面板可用5国库指定可能的继任者；领导人无法履职时，更换代行官员需5国库。仍在任的共同领导者不会被替换。战败后失联的指挥官如仍有己方战区，三个月后可重新取得联系；失联期间暂停健康事件。'},
 {kind:'game',en:'Dynastic rivalries',zh:'王朝竞争',control:'#factions',enBody:'In this alternate-history simulation, a disaffected Pacorus can challenge the Parthian court when instability or the ruler’s incapacity creates an opening. A settlement can end the challenge without joint rule; a takeover or contested vacancy can also occur. Every three months an unresolved dispute reduces the affected court’s stability by 1 and treasury by 3. Foreign players do not see these hidden changes directly: investigate reports before offering support. Letters can be refused, lost or unanswered; reports can be wrong.',zhBody:'在架空模拟中，不满的帕科鲁斯可能在帕提亚政局不稳或君主无法履职时挑战宫廷。和解可以结束争议而不产生共同统治；也可能发生夺权或继承空缺。争议未解决时，每三个月使相关宫廷的稳定度降低1、国库减少3。外国玩家不会直接看到这些隐蔽变化，可先调查报告再提供支持；书信可能被拒、遗失或得不到答复，报告也可能有误。'},
 {kind:'game',en:'Internal plots and reassurance',zh:'内部阴谋与安抚',control:'#factions',enBody:'Political plots are simulated possibilities, not historical claims. When loyalty and stability are low, a disaffected officer may challenge leadership. Simulated ambition and trust with the current leader influence plot risk; supporting a successor raises ambition and leader trust by 5 each, but ambition alone does not prove a plot. Your faction panel offers a three-month internal investigation for 8 treasury and an agent; reports may be wrong. Reassure any eligible friendly person for 8 treasury to raise loyalty by 15 and trust with a current leader by 5 if available. A report or reassurance does not prove guilt.',zhBody:'内部阴谋是游戏可能发生的事件，并非历史事实。当忠诚和稳定度低时，心怀不满的官员可能挑战领导。模拟野心和与在任领袖的信任会影响阴谋风险；支持继任人选使其野心及双方信任各增加5，但野心高本身不证明参与阴谋。己方势力面板可花费8国库和一名情报人员，调查3个月；报告可能有误。也可花费8国库安抚任意合适的己方人物，忠诚提高15；若有在任领袖，双方信任也提高5。报告或安抚均不证明其有罪。'},
 {kind:'game',en:'Acting authority intelligence',zh:'代行政务情报',control:'#factions',enBody:'Investigate acting authority with spies, envoys or travelers, or request an ally’s existing report. Reports may name a regent, acting commander or co-ruler, but can be wrong, withheld or outdated. Open a reported portrait to inspect that person; their current health and location remain unknown. Comparing independent sources can reveal disagreement.',zhBody:'可派间谍、使者或商旅调查代行政务，也可请求盟友转交已有报告。报告可能提到摄政者、临时指挥者或共同统治者，也可能有误、被隐瞒或已经过期。点击报告中的肖像可查看人物档案；其当前健康和位置仍然未知。比较独立来源可发现分歧。'},
 {kind:'game',en:'Covert contacts',zh:'秘密政治接触',control:'#factions',enBody:'A Roman faction may send an offer to an Egyptian claimant it has heard about. A spy investigating Egypt can report a recent accepted offer by the other Roman faction. Reports are unverified and may be wrong; no reliable information does not prove that no contact exists. These are simulated contacts, not historical claims or formal alliances.',zhBody:'罗马派系可以向自己听闻的埃及竞争者寄出支持提议。派间谍调查埃及，可能查到另一罗马派系最近获得接受的提议。报告未经核实，可能有误；没有可靠消息不代表不存在接触。这些是游戏模拟的接触，并非历史断言或正式同盟。'},
 {kind:'game',en:'Checking intelligence reports',zh:'核查情报报告',control:'#factions',enBody:'In a foreign faction’s Intelligence tab, open Why this confidence to compare supporting and conflicting source families. Use Check this report to select its subject and, for health, the reported person. Then choose and confirm a mission. Selecting a report costs nothing. Repeating or forwarding the same source is not independent corroboration; another source can also be wrong. A list can be incomplete; a source may claim completeness without proving it. Different named rulers or claimants are compatible unless a claimed complete list excludes someone. Reports from different observation months may describe a change and do not confirm or contradict a claim at the same time. Coordinate missions to compare observations from the same month. Partially overlapping age estimates are compatible but do not verify an exact range. Confidence is recalculated as evidence expires each month.',zhBody:'在外国势力的情报页面展开“查看判断依据”，可比较支持与冲突的来源。点击“核查此报告”，可选中对应调查内容；健康报告也会选中已报告的人物。然后选择并确认行动。选择报告不收费。重复或转交同一来源不构成独立核实，其他来源也可能有误。人名名单可能不完整；来源声称完整也不等于事实。不同人名可能并存，除非声称完整的名单排除了对方。不同观察月份的报告可能反映局势变化，不算同时核实或冲突；可协调行动，使不同来源在同一月观察。部分重叠的年龄估计彼此相容，但不能证明完整区间完全一致。每月会依据尚未过期的证据重新计算可信度。'},
 {kind:'game',en:'Reported commanders',zh:'指挥官目击报告',control:'#factions',enBody:'Frontier observations may identify a foreign army’s commander. The dated report can be opened from that army and used to select a person for health inquiries or an audience. It can become outdated when the army moves or command changes; an unseen change is not automatically revealed.',zhBody:'前线目击可能识别外国军队的指挥官。可从军队查看带日期的报告，并以此人物作为健康调查或会面对象。军队移动或更换指挥官后，旧报告可能过时；未被目击的变化不会自动公开。'},
 {kind:'game',en:'What rival commanders know',zh:'对手掌握的情报',control:'#factions',enBody:'Computer factions estimate foreign strength from their own reports and recent sightings, using a rough assumption when evidence is missing. They may make mistaken decisions. A numerical report gradually loses influence after two years; old observations are not fresh confirmation.',zhBody:'电脑势力依据自己的报告和近期目击估计外国兵力；缺少证据时只能粗略推测，因此也可能判断错误。兵力报告在两年后逐渐失去影响，旧目击不等于新证实。'},
 {kind:'game',en:'Supporting a reported claimant',zh:'支持已报告的竞争者',control:'#factions',enBody:'In Egypt’s or Parthia’s Letters & Intelligence panel, investigate claimants before making an offer. It costs 10 treasury and takes 4 months; it may be accepted, refused or unanswered. Acceptance can increase the claimant’s chance of taking power and reduces court relations by 10. Reports can be outdated or false.',zhBody:'在埃及或帕提亚的“书信与情报”中先调查竞争者，再寄出支持提议。费用10国库、需要4个月，可能被接受、拒绝或没有回信。接受可能增加竞争者夺权机会，并使宫廷关系降低10；报告也可能过时或错误。'},
 {kind:'game',en:'Research and construction',zh:'研究与建设',control:'#development',enBody:'Open Development to research material inventions, adopt national ideas and inspect construction. Research and building projects cost resources and take campaign time; available options depend on prerequisites.',zhBody:'打开“发展”可研究物质发明、采纳国家理念并查看建设。研究与建筑项目消耗资源和战役时间；可选项目取决于前置条件。'},
 {kind:'game',en:'Fleets and naval tactics',zh:'舰队与海战战术',control:'#naval',enBody:'Open Navy to inspect fleets, build ships, issue orders and set a battle tactic. Formation protects hulls; ramming favors warships but risks damage; boarding can seize ships or commanders at a cost in sailors; missile skirmishing reduces sailor losses but strikes more weakly. A fleet may change tactics once per month.',zhBody:'打开“海军”可查看舰队、造船、下令和设定海战战术。保持阵型能保护船体；冲撞适合战船但自身易受损；接舷可能俘获敌船或舰长，但水手伤亡较多；远射牵制减少水手伤亡，但攻击较弱。每支舰队每月可改一次战术。'},
 {kind:'history',en:'Who was Julius Caesar?',zh:'尤利乌斯·凯撒是谁？',enBody:'Julius Caesar was a Roman general and politician. In 49 BCE his crossing of the Rubicon preceded the civil war against Pompey and the Senate.',zhBody:'尤利乌斯·凯撒是罗马将领和政治人物。公元前49年，他越过卢比孔河，随后与庞培和元老院爆发内战。'},
 {kind:'history',en:'Who was Pompey?',zh:'庞培是谁？',enBody:'Gnaeus Pompeius Magnus was a Roman commander and politician who opposed Caesar during the civil war.',zhBody:'格奈乌斯·庞培是罗马将领和政治人物，在内战中与凯撒对立。'}
];
for(const c of Object.values(CHARACTER_CATALOG))helpEntries.push({kind:'history',en:c.name[0],zh:c.name[1],enBody:(HISTORICAL_BIO[Object.keys(CHARACTER_CATALOG).find(id=>CHARACTER_CATALOG[id]===c)]?.[0]||c.role[0])+' Simulated health and later events are fictional.',zhBody:(HISTORICAL_BIO[Object.keys(CHARACTER_CATALOG).find(id=>CHARACTER_CATALOG[id]===c)]?.[1]||c.role[1])+' 游戏中的健康和之后的事件属于模拟。',source:c.source});
function openHelp(){activeInfo={type:'help'};activeFaction=null;activeBattle=null;activeArmy=null;previewDestination='';clearReach();const zh=lang==='zh';inspect(zh?'游戏帮助与历史':'GAME HELP & HISTORY',zh?'选择分类或搜索；游戏规则与历史知识分开。':'Choose a category or search; gameplay and history are separate.');const target=document.querySelector('#command-detail');target.innerHTML=`<div class="diplomacy-tabs"><button id="help-game">${zh?'游戏指南':'GAMEPLAY GUIDE'}</button><button id="help-history">${zh?'历史百科':'HISTORICAL ENCYCLOPEDIA'}</button></div><input id="help-search" type="search" aria-label="${zh?'搜索帮助':'Search help'}" placeholder="${zh?'搜索帮助':'Search help'}"><div id="help-results" class="help-list"></div>`;const input=target.querySelector('#help-search'),out=target.querySelector('#help-results');let category='game';const update=()=>{const q=input.value.trim().toLowerCase();out.innerHTML=helpEntries.filter(x=>x.kind===category&&[x.en,x.zh,x.enBody,x.zhBody].some(v=>v.toLowerCase().includes(q))).map(x=>{const index=helpEntries.indexOf(x);return `<article><strong>${esc(zh?x.zh:x.en)}</strong><p>${esc(zh?x.zhBody:x.enBody)}</p>${x.kind==='game'?`<button data-help-locate="${index}">${zh?'指出相关控件':'HIGHLIGHT CONTROL'}</button>`:''}${x.source?`<a href="${esc(x.source)}" target="_blank" rel="noreferrer">${zh?'查看历史资料':'Historical source'}</a>`:''}</article>`}).join('')||`<p>${zh?'没有匹配的条目。':'No matching entries.'}</p>`;out.querySelectorAll('[data-help-locate]').forEach(b=>b.onclick=()=>{const entry=helpEntries[Number(b.dataset.helpLocate)],selector=entry.control|| (entry.en.includes('Recruitment')?'#map [data-city="MEDIOLANUM"]':entry.en.includes('Diplomacy')?'#factions':entry.en.includes('Turns')?'#advance':entry.en.includes('Food')?'#resources-help':entry.en.includes('Battles')?'#recent-battle':entry.en.includes('Move')?'#map [data-army="xiii"]':'#help');const el=document.querySelector(selector);if(!el){b.textContent=zh?'当前控件尚未出现':'Control is not available yet';return}el.classList.add('guide-highlight');el.scrollIntoView({block:'nearest',inline:'nearest'});setTimeout(()=>el.classList.remove('guide-highlight'),5000)})};input.oninput=update;target.querySelector('#help-game').onclick=()=>{category='game';update()};target.querySelector('#help-history').onclick=()=>{category='history';update()};update()}
document.querySelector('#help').onclick=openHelp;
const tutorial=createTutorial({skipInitial:!!(received||current),language:()=>lang,currentFaction:()=>state.player,onMode:()=>{},onReset:(mode,faction='caesar')=>{setPlaying(false);canAutoSave=true;state=newGrandGame(faction);state.difficulty=mode;if(mode==='beginner'){state.factions[faction].treasury+=40;state.factions[faction].food+=30;state.factions[faction].manpower+=3000;state.factions[faction].stability=Math.min(100,state.factions[faction].stability+5)}else if(mode==='veteran'){const command=state.factions[faction];command.treasury=Math.max(0,command.treasury-25);command.food=Math.max(0,command.food-20);command.manpower=Math.max(0,command.manpower-1500);command.stability=Math.max(0,command.stability-5)}activeInfo=null;activeFaction=null;activeArmy=null;activeBattle=null;previewDestination='';clearReach();battleMarkers.forEach(m=>m.remove());battleMarkers=[];renderArmies();renderHud();inspect(lang==='zh'?'选择军队':'Select a command',lang==='zh'?'点击军团或城市查看详情。':'Select an army or city to inspect it.');map.flyTo({center:campaignCenter(state.player),zoom:5.45})}});
const mobileMenu=document.querySelector('#mobile-menu');
function setMobileMenu(open){document.querySelector('.mast').classList.toggle('menu-open',open);mobileMenu.setAttribute('aria-expanded',String(open));mobileMenu.setAttribute('aria-label',open?(lang==='zh'?'关闭菜单':'Close menu'):(lang==='zh'?'打开菜单':'Open menu'))}
mobileMenu.addEventListener('click',()=>setMobileMenu(mobileMenu.getAttribute('aria-expanded')!=='true'));
document.querySelector('#mobile-actions').addEventListener('click',event=>{if(event.target.closest('button,a'))setMobileMenu(false)});
document.addEventListener('keydown',event=>{if(event.key==='Escape')setMobileMenu(false)});
document.querySelector('#language').addEventListener('click',()=>setMobileMenu(false));
setMobileMenu(false);
// Start the atlas before requesting optional typography. The existing
// font loadingdone listener rechecks label collisions when it arrives.
const atlasFonts=document.createElement('link');
atlasFonts.rel='stylesheet';
atlasFonts.href='https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Manrope:wght@400;600;700&display=swap';
document.head.append(atlasFonts);
