import {campaignDate} from './campaign-calendar.js';
import {adoptionSpecialist,ideasConflict,IDEAS,IDEA_CATEGORIES,MATERIALS,BUILDINGS,PUBLIC_WORKS_BUILDINGS,development,activeEffects,citizenRegistrationSite,merchantPatronageRoutes,constructionCheck,constructionSites,ideaAdoptionPlan,ideaSlotExpansionCheck,localBuildingEffects,materialProduction,mineMetalOutput,mineDepositAvailable,grainMillFoodOutput,knowledgeAgreementCheck,knowledgeTransitStatus,knowledgeBuyerReserve,canFundKnowledgeExchange,knowledgePurchaseTerms,KNOWLEDGE_BLOCKED_LIMIT,scholarVisitCheck,scholarVisitTopics,researchTerms,GRAIN_DEPOSIT_START,GRAIN_DEPOSIT_FLOOR,GRAIN_DEPOSIT_PER_STORE,GRAIN_RELEASE_PER_STORE,grainTransferAccess} from './development.js?v=20261228h';
import {FIGURE_EVIDENCE,VARRO_RESEARCH_EXPERTISE,FIGURE_ROLES,initializeFigures,releaseFigure,figureStatus,figureActive} from './great-figures.js?v=20261225i';
import {CHARACTER_CATALOG} from './characters.js';
import {FACTIONS} from './data.js';
import {religionPanel,urbanCapacity,productiveEstateRegion} from './local-society.js?v=20261217c';
import {techIllustration,buildingIllustration} from './tech-art.js?v=20261213c';
import {nationalBudget,WORKSHOP_FULL_RETURN_LIMIT} from './national-budget.js?v=20261215b';
import {grandSeaDestinations} from './grand-map-data.js?v=20261215j';
import {merchantShipmentCapacity,shipConstructionPlan,fleetCapacity,portLiftCapacity,SHIPS} from './naval.js?v=20261226a';
const materialFamilies=[
 {id:'water',name:['Water Management','水利管理'],items:['water-control','dam-engineering','reservoir-design','aqueduct-refinement','urban-drainage','sewer-improvement']},
 {id:'military',name:['Military Infrastructure','军事设施'],items:['barracks-design','stone-fortification','training-ground','supply-organization','armory-craft','siege-machinery']},
 {id:'industry',name:['Industry & Resources','工业与资源'],items:['quarrying','metal-extraction','metalworking','craft-workshops','grain-storage','grain-processing']},
 {id:'civic',name:['Civic Infrastructure','市政设施'],items:['stone-inscription','public-square-planning','library-organization','bath-construction','administrative-building']},
 {id:'trade',name:['Trade & Transportation','贸易与交通'],items:['roadmaking','road-milestones','bridge-engineering','port-facilities','warehouse-management','shipyard-craft','improved-shipbuilding','naval-equipment','repair-facilities','maritime-warehousing','military-transport-organization']}
];
const materialFamilyById=new Map(materialFamilies.flatMap(family=>family.items.map(id=>[id,family.id])));
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const factionLabel=(id,zh)=>esc(FACTIONS[id]?.short?.[zh?1:0]||id);
const knowledgeLabel=(branch,id,zh)=>esc((branch==='material'?MATERIALS:IDEAS).find(item=>item.id===id)?.name[zh?1:0]||id);
function inTransitHtml(s,d,zh){return d.trade.map(trade=>{
 const status=knowledgeTransitStatus(s,s.player,trade);
 const note=status==='war'?enzh(zh,' · Paused by war',' · 因战争暂停'):status==='route'?enzh(zh,' · Paused: civilian route closed',' · 民间路线中断，传递暂停'):enzh(zh,'m in transit','个月后送达');
 const expiry=Math.max(0,KNOWLEDGE_BLOCKED_LIMIT-(Number.isInteger(trade.blockedMonths)?trade.blockedMonths:0));
 return `<p class="dev-status">${knowledgeLabel(trade.branch,trade.id,zh)} · ${trade.remaining}${status==='open'?note:`${enzh(zh,'m remaining','个月剩余')}${note} · ${expiry}${enzh(zh,'m until expiry; payment not refunded','个月后失效；付款不退')}`}</p>`;
}).join('')}
const visitingScholarStatus=(d,zh,s)=>d.visitingScholars.map(x=>{const here=s.regions.find(r=>r.id===x.currentRegion),place=x.travelRemaining>0&&here?` · ${enzh(zh,'via','途经')} ${esc(here.name[zh?1:0])}`:'';return `<p class="dev-status">${factionLabel(x.partner,zh)}${x.id?` · ${knowledgeLabel(x.branch,x.id,zh)}`:''}${place} · ${x.travelRemaining>0?`${x.travelRemaining}${enzh(zh,'m until arrival','个月后抵达')}`:`${x.remaining}${enzh(zh,'m of guidance left','个月指导期剩余')}`}</p>`}).join('');
const guardedKnowledge=new Set(['stone-fortification','siege-machinery','legion-training']);
const effectNames={treasury:['Treasury / month','国库 / 月'],food:['Food / month','粮食 / 月'],foodCapacity:['National food capacity','全国粮食容量'],manpower:['Manpower / month','兵源 / 月'],loyalty:['Local loyalty / month','地方忠诚 / 月'],stability:['Stability / month','稳定度 / 月'],integration:['Local integration / month (up to +1 from buildings)','地方融合度 / 月（建筑最多 +1）'],legitimacy:['Legitimacy / month','合法性 / 月'],upkeep:['Upkeep / month','维护费 / 月'],recruitMorale:['Recruit morale','新兵士气'],civicExercise:['Recruit morale in urban territory with integration ≥65','融合度≥65的城市新兵士气'],galatianMuster:['Recruit morale in Galatian territory with integration and satisfaction ≥45','加拉太领土融合度与满意度均≥45的新兵士气'],parthianArrowTrains:['Defense on a supplied, owned Parthian plain','有补给的己方帕提亚平原防御'],armenianHighlandSupply:['Army supply on reachable, owned Armenian hills','陆路可达的己方亚美尼亚丘陵军队补给'],combinedDefense:['Joint defense in an owned theater with supply ≥65%','己方战区两军合防且补给≥65%的防御'],recruitCost:['Recruitment discount','征兵折扣'],combatAttack:['Attack','进攻'],combatDefense:['Defense','防御'],siegeReduction:['Siege time reduction','围攻时间缩减'],march:['Land march reduction','陆路行军缩减'],seaSpeed:['Sea crossing reduction','海路航行缩减'],healthRisk:['Illness risk','患病风险'],diplomacy:["Bonus to paid Improve Relations order","付费改善关系命令额外收益"],diplomacyPressure:['Pressure','施压'],royalCourtCredit:['Alliance credit with independent kingdoms','与独立王国结盟加成'],relations:['Relations with non-allies / war quarter','战时每季与非盟国关系'],researchDiscount:['Research discount','研究折扣'],constructionDiscount:['Construction discount','建造折扣'],decisionDelay:['National idea adoption time (months)','国家理念装配时间（月）'],sanctuaryProtection:['Provincial rites support / quarter','地方祭仪支持 / 季'],ancestralRites:['Own rites +1 / other rites −1 each quarter','本国祭仪 +1 / 异地祭仪 −1 每季'],agentCapacity:["Concurrent spy and counterintelligence missions","同时进行的间谍与反谍任务"],scoutReliability:['Scout detection chance','斥候发现概率'],stone:['Stone / month','石材 / 月'],timber:['Timber / month','木材 / 月'],metal:['Metal / month','金属 / 月'],fort:['Fortification','防御等级'],navalPower:['Fleet combat power','舰队战力'],navalSupply:['Fleet supply','舰队补给'],navalTrade:['Maritime cargo volume','海运货量'],navalSecurity:['Route security','航线安全'],navalIntel:['Maritime intelligence','海事情报'],navalRepair:['Hull repair','船体修理'],navalDefense:['Port blockade resistance','港口抵抗封锁能力'],navalExperience:['Crew experience','水手经验']};
const enzh=(zh,en,cn)=>zh?cn:en;
const buildingMaterialNames={stone:['stone','石材'],timber:['timber','木材'],metal:['metal','金属']};
const grainReserveNote=(zh,connected,feedsArmy)=>(zh
 ?`转存时全国粮食超过${GRAIN_DEPOSIT_START}，较空的储粮点每处最多转入${GRAIN_DEPOSIT_PER_STORE}粮；储量比例相同时军需仓优先，全国存粮可降至${GRAIN_DEPOSIT_FLOOR}。缺粮时此处每月最多出库${GRAIN_RELEASE_PER_STORE}粮。领土易手时存粮随之转移。`
 :`When national food exceeds ${GRAIN_DEPOSIT_START} at transfer time, less-full stores each receive up to ${GRAIN_DEPOSIT_PER_STORE}; military depots win ties and the national pool may fall to ${GRAIN_DEPOSIT_FLOOR}. During shortages this store can return up to ${GRAIN_RELEASE_PER_STORE} food per month. Capturing the province transfers its stock.`)+(connected?(zh?'目前可经己方陆路、城市或港口转运。':'A friendly land route, town or port currently permits transfers.'):(zh?'目前没有通往己方城市或港口的陆路，全国粮食转入和出库暂停；已有地方存粮仍留在此地。':'No friendly land route to a town or port currently exists. National deposits and withdrawals are paused; existing local grain stays here.'))+(feedsArmy?(connected?'':(zh?'孤立驻军每月另消耗地方存粮，每 3,000 名士兵至多消耗 1 粮，不足 3,000 人亦按 1 粮计算；全国军队维护费仍照常支付。':'An isolated garrison uses 1 local food per 3,000 soldiers or part thereof each month; national army upkeep still applies.')):(zh?'普通仓库储粮不能为孤立驻军提供野战补给。':'Warehouse stock cannot supply an isolated field army.'));
function effectsText(e,zh,national=false,buildingId=null){return Object.entries(e||{}).filter(([,value])=>value!==0).map(([key,value])=>{
 if(key==='citizenRegistration')return `<span class="dev-effect positive">${zh?'己方意大利地区且行政融合度≥45：当地忠诚 / 季 +':'Owned Italian territory with integration ≥45: local loyalty / quarter +'}${value}</span>`;
 if(key==='citizenRegistrationManpower')return `<span class="dev-effect positive">${zh?'至少有一处合格领土时：全国兵源 / 月 +':'With at least one eligible territory: national manpower / month +'}${value}</span><span class="dev-effect caveat">${zh?'失去所有合格领土后两项增益暂停，维护费仍照付。':'Both benefits pause if no eligible territory remains; upkeep continues.'}</span>`;
 if(key==='sanctuaryProtection')return `<span class="dev-effect positive">${zh?'异于本国习俗的领土，且当地祭司团主持主流祭仪、影响力≥35：满意度 / 季 +1':'Outside-tradition province with priesthood following its dominant rites and influence ≥35: satisfaction / quarter +1'}</span>`;
 if(key==='centralStrain')return `<span class="dev-effect negative">${zh?'非本国文化辖区：忠诚 / 年末 −1':'Territories outside the court’s home culture: loyalty / year end −1'}</span>`;
 if(key==='consultationStability')return `<span class="dev-effect positive">${zh?'国家稳定度低于 80 时：稳定度 / 季 +1':'When national stability is below 80: stability / quarter +1'}</span>`;
 if(key==='civicEducationStability')return `<span class="dev-effect positive">${zh?'国家稳定度低于 80 时：稳定度 / 季 +1':'When national stability is below 80: stability / quarter +1'}</span>`;
 if(key==='accommodationStability')return `<span class="dev-effect positive">${zh?'有融合度≥45的己方异文化领土，且国家稳定度低于80时：稳定度 / 季 +1':'With an owned different-culture territory at integration ≥45 and stability below 80: stability / quarter +1'}</span>`;
 if(key==='consultationSupport')return `<span class="dev-effect positive">${zh?'罗马文化辖区且满意度≥55、忠诚<80：忠诚 / 年末 +1':'Roman-culture territory with satisfaction ≥55 and loyalty <80: loyalty / year end +1'}</span>`;
 if(key==='treasury'&&!national)return `<span class="dev-effect positive">${zh?'每月国库毛收入':'Gross treasury income / month'} +${value}</span>${buildingId==='workshop'?`<span class="dev-effect caveat">${zh?`全国前 ${WORKSHOP_FULL_RETURN_LIMIT} 座作坊每座毛收入 +2¤；此后每座 +1¤，仍须支付 1¤ 维护费。现有作坊的毛收入显示在此，全国市场折减显示在预算中。`:`The first ${WORKSHOP_FULL_RETURN_LIMIT} workshops nationwide earn +2¤ gross each; later ones earn +1¤, still with 1¤ upkeep. This is gross local output; the national market adjustment appears in the budget.`}</span>`:''}`;
 if(key==='researchDiscount')return `<span class="dev-effect positive">${zh?'全国每项研究费用':'Cost of each research project nationwide'} −${value}¤ ${zh?'（最低 8¤）':'(minimum 8¤)'}</span>`;
 if(key==='constructionDiscount')return `<span class="dev-effect positive">${zh?'全国每项建筑费用':'Cost of each building project nationwide'} −${value}¤ ${zh?'（最低 5¤）':'(minimum 5¤)'}</span>`;
 if(key==='diplomacyPressure')return `<span class="dev-effect positive">${zh?`普通战争议和时：对方对我军兵力的估计按 +${value}% 计入判断`:`Ordinary war peace offer: the other court weighs its estimate of your army strength ${value}% higher`}</span><span class="dev-effect caveat">${zh?'不增加真实兵力；不影响罗马内战的专属和议':'Does not add real troops or affect the Roman civil-war settlement'}</span>`;
 if(key==='recruitMorale')return `<span class="dev-effect positive">${national?(zh?'全国新征军队的初始士气 +':'Starting morale for newly raised armies nationwide +'):(zh?'在此地新征军队的初始士气 +':'Starting morale for armies raised here +')}${value}</span>`;
 if(key==='recruitCost')return `<span class="dev-effect positive">${zh?'在此地征兵费用':'Recruitment cost here'} −${value}¤ ${zh?'（最低 12¤）':'(minimum 12¤)'}</span>`;
 if(key==='food'&&buildingId==='grain-mill')return `<span class="dev-effect positive">${zh?'每月粮食最多 +':'Food per month up to +'}${value}${zh?'（不超过当地收成）':' (limited by local harvest)'}</span>`;
 if(key==='dryProtection')return `<span class="dev-effect positive">${zh?`干旱月份最多保住 ${value} 粮（当地只取最强水利设施；实际依收成而定）`:`Dry month: prevent up to ${value} food loss (strongest local waterwork only; depends on harvest)`}</span>`;
 if(key==='march'&&buildingId==='bridge')return `<span class="dev-effect positive">${zh?'相连河道渡口：行军延误最多减少1个月':'Connected river crossing: up to 1 month less march delay'}</span>`;
 if(key==='march'&&national)return `<span class="dev-effect positive">${zh?'较长陆路行程：最多缩短1个月（至少1个月）':'Longer land leg: up to 1 month less travel (minimum 1 month)'}</span>`;
 if(key==='siegeReduction'&&buildingId==='siege-workshop')return `<span class="dev-effect positive">${zh?'从此作坊出发，进入设防领土时：围攻最多缩短1个月（至少1个月）':'Departing this workshop into a fortified territory: up to 1 month less siege time (minimum 1 month)'}</span>`;
 if(key==='navalSupply')return `<span class="dev-effect positive">${national?(zh?'海上舰队每月补给流失减少':'At sea: monthly fleet supply loss reduced by'):(zh?'停泊于此的舰队每月补给恢复增加':'Docked here: monthly fleet supply recovery +')}${national?` ${value}`:value}</span>`;
 if(key==='navalRepair')return `<span class="dev-effect positive">${national?(zh?'现役舰队在船厂修理，且有3国库与1木材时：船体修复额外 +':'Active fleet at a shipyard with 3 treasury and 1 timber: extra hull repair +'):(zh?'现役舰队在此港船厂付费修理时：船体修复额外 +':'Funded active-fleet repair at this port’s shipyard: extra hull repair +')}${value}${zh?' / 月':' / month'}</span>`;
 if(key==='navalExperience'&&buildingId==='naval-training')return `<span class="dev-effect positive">${zh?'停泊于此、至少半数额定水手且未封存的舰队：经验 +':'Active fleet docked here with at least half its crew: experience +'}${value}${zh?' / 月':' / month'}</span>`;
 if(key==='navalTrade')return `<span class="dev-effect positive">${zh?'驶往己方港口的商船计划货量每航次 +':'Planned merchant cargo into an owned port +'}${value}${zh?'（每艘商船最多 4）':' per shipment (maximum 4 per merchant ship)'}</span>`;
 if(key==='navalSecurity')return `<span class="dev-effect positive">${zh?'驶往己方港口的商船：航线安全值 +':'Merchant shipment into an owned port: route security +'}${value}${zh?' 点（最高 100）':' points (maximum 100)'}</span><span class="dev-effect caveat">${zh?'仅商船实际启航时才可能发挥作用；航线停用、无船或无需求时仍照常支付政策费用。货物仍可能损失或延误。':'Can matter only when a merchant vessel actually sails; policy costs continue while routes are closed, lack vessels or have no demand. Cargo can still be lost or delayed.'}</span>`;
 if(key==='navalIntel')return `<span class="dev-effect positive">${zh?'舰队海上侦察：发现目标概率 +15 个百分点（最高 90%）；目击舰数估计由每档 6 艘细化至每档 3 艘':'Fleet reconnaissance at sea: +15 percentage points to detection (maximum 90%); ship estimates narrow from groups of 6 to groups of 3'}</span><span class="dev-effect caveat">${zh?'与海军情报官效果不叠加；仍可能漏报':'Does not stack with a naval intelligence officer; contacts can still be missed'}</span>`;
 if(key==='plainProbeConcealment')return `<span class="dev-effect positive">${zh?'平原接敌试探：被敌军察觉的概率降低 ':'Probing a plain: chance of alerting a present enemy reduced by '}${Math.round(value*100)}${zh?' 个百分点。仍可能伤亡。':' percentage points. Casualties are still possible.'}</span>`;
 if(key==='scoutReliability')return `<span class="dev-effect positive">${zh?'斥候与试探侦察：发现概率 +':'Scouts and probes: detection chance +'}${Math.round(value*100)}${zh?' 个百分点（政策加成合计最多 20 个百分点）':' percentage points (combined policy bonus at most 20 percentage points)'}</span><span class="dev-effect caveat">${zh?'兵力估算误差与误报概率也会降低；仍可能漏报或判断错误':'Strength estimates and misinformation risk also improve; reports can still miss or misidentify forces'}</span>`;
 if(key==='seaSpeed'&&buildingId==='shipyard')return `<span class="dev-effect positive">${zh?'从此船厂出发的陆军渡海：行程最多减少1个月（至少1个月）':'Army sea crossing departing this shipyard: up to 1 month less travel (minimum 1 month)'}</span>`;
 if(key==='publicWorksLoyalty'){
  const eligible=BUILDINGS.filter(building=>PUBLIC_WORKS_BUILDINGS.has(building.id)).map(building=>esc(building.name[zh?1:0])).join(zh?'、':', ');
  return `<span class="dev-effect positive">${zh?'已建成公共设施的己方地区：忠诚 / 季':'Owned territories with completed public works: loyalty / quarter'} +${value}</span><details class="dev-effect caveat"><summary>${zh?'符合条件的已建建筑':'Eligible completed buildings'}</summary>${eligible}</details>`;
 }
 if(key==='healthRisk')return `<span class="dev-effect positive">${zh?'身处此地人物的月度患病概率':'Monthly illness chance for characters here'} −${(Math.abs(value)*100).toFixed(1)} ${zh?'个百分点':'percentage points'}</span>`;
 if(key==='localFoodCapacity')return `<span class="dev-effect positive">${zh?'地方储粮容量':'Provincial grain-store capacity'} +${value}</span>`;
 if(key==='urbanCapacity')return `<span class="dev-effect positive">${zh?'城市居民容量：在初始人口基础上 +20%':'Urban resident capacity: +20% of starting population'}</span>`;
 if(key==='ideaResearchDiscount')return `<span class="dev-effect positive">${zh?'全国每项国家理念研究费用 −':'Cost of each national idea research project −'}${value}¤${zh?'（最低 8¤）':' (minimum 8¤)'}</span>`;
 if(key==='grainCommutation')return `<span class="dev-effect positive">${zh?'存粮≥35且有稳定产粮地时：每月最多+3国库':'Stores ≥35 and supportive grain districts: up to +3 treasury / month'}</span><span class="dev-effect negative">${zh?'等量减少当月国家粮食收入；无粮食盈余时暂停':'Equal reduction in state food income; pauses without a food surplus'}</span>`;
 if(key==='taxFarming')return `<span class="dev-effect positive">${zh?'每6处可征税、行政融合领土提供1份契约（向上取整、最多3份）；每份契约 +1 国库／月':'One contract per six taxable, integrated territories (rounded up, max 3); each earns +1 treasury / month'}</span><span class="dev-effect negative">${zh?'仅基础税收最高的签约地区：忠诚与满意度每季 −1，高税率时每月 −1；低税率暂停全部效果':'Only highest-base-tax contracted provinces: loyalty and satisfaction −1 quarterly, or monthly at high tax; low tax pauses all effects'}</span>`;
 if(key==='egyptianDecrees')return `<span class="dev-effect positive">${zh?'埃及文化领土行政融合度 / 月 +1':'Integration in Egyptian-culture territories / month +1'}</span>`;
 if(key==='hellenicCouncil')return `<span class="dev-effect positive">${zh?'希腊文化领土且融合度≥45：当地满意度 / 季 +1':'Hellenic-culture territory with integration ≥45: local satisfaction / quarter +1'}</span>`;
 if(key==='culturalAccommodation')return `<span class="dev-effect positive">${zh?'异文化领土且融合度≥45：当地满意度 / 季 +1':'Different-culture territory with integration ≥45: local satisfaction / quarter +1'}</span>`;
 if(key==='ancestralRites')return `<span class="dev-effect caveat">${zh?'仅在当地祭司团主持主流祭仪、影响力≥35时生效':'Applies only where the local priesthood follows the dominant rites and has influence ≥35'}</span><span class="dev-effect positive">${zh?'本国祭仪满意度 / 季 +1':'Own rites satisfaction / quarter +1'}</span><span class="dev-effect negative">${zh?'异地祭仪满意度 / 季 −1':'Other rites satisfaction / quarter −1'}</span><span class="dev-effect caveat">${zh?'满意度低于30时，忠诚还会逐月下降；忠诚低于25且国家稳定度低于60时，守备薄弱的辖区可能起义。可通过承认地方祭仪或调整理念减轻风险。':'Below 30 satisfaction, loyalty also falls each month; below 25 loyalty and 60 national stability, a weakly guarded territory can rebel. Recognizing local rites or changing ideas can reduce the risk.'}</span>`;
 if(key==='provincialRitesCharter')return `<span class="dev-effect positive">${zh?'承认地方祭仪时：异地传统且少数信仰≥25%的行省满意度 / 季 +1':'With local rites recognized: satisfaction / quarter +1 in provinces with a different dominant tradition and minority faith ≥25%'}</span>`;
 if(key==='templeGuarantees')return `<span class="dev-effect positive">${zh?'埃及文化且埃及祭仪占主导、祭司团有效时：当地满意度 / 季 +1；祭司影响 / 季 +1':'In Egyptian-culture provinces with dominant Egyptian rites: local satisfaction / quarter +1 with an influential priesthood; priestly influence / quarter +1'}</span><span class="dev-effect negative">${zh?'每4处符合条件的领土另付1国库／月（最多6）':'Additional 1 treasury / month per 4 eligible provinces (maximum 6)'}</span>`;
 if(key==='estateLabor')return `<span class="dev-effect positive">${zh?'有产出乡村领土每处粮食 / 月 +1（上限4）':'Food / month +1 per productive rural territory (max 4)'}</span><span class="dev-effect negative">${zh?'这些领土满意度与忠诚 / 季 −1；不满人口迁出减半':'Satisfaction and loyalty / quarter −1 there; distressed outmigration halved'}</span>`;
 if(key==='tenantShares')return `<span class="dev-effect positive">${zh?'有产出乡村领土满意度与忠诚 / 季 +1；不满人口迁出上限 225':'Productive rural satisfaction and loyalty / quarter +1; distressed outmigration cap 225'}</span><span class="dev-effect negative">${zh?'国库可用粮食 / 月 −1 每处（上限3）':'State-available food / month −1 per territory (max 3)'}</span>`;
 if(key==='seasonalLabor')return `<span class="dev-effect positive">${zh?'有产出乡村领土粮食 / 月 +1 每处（上限3）；不满人口迁出上限 300':'Food / month +1 per productive rural territory (max 3); distressed outmigration cap 300'}</span>`;
 if(key==='bosporanGrainStewardship')return `<span class="dev-effect positive">${zh?'己方有产出的博斯普鲁斯文化港口：国库粮食 / 月 +1 每处（上限2）':'Owned, productive Bosporan-culture ports: state food / month +1 each (max 2)'}</span>`;
 if(key==='taxReview')return `<span class="dev-effect positive">${zh?'行政融合度≥65且实行高税时，当地满意度与忠诚的月度损失各减少1':'With high taxes and integration ≥65, monthly satisfaction and loyalty losses each fall by 1'}</span><span class="dev-effect negative">${zh?'高税期间，每12处受益领土另需1国库／月的复核费用':'While taxes are high, review costs 1 treasury / month per 12 eligible territories'}</span>`;
 if(key==='merchantPatronageStrain')return `<span class="dev-effect negative">${zh?'参与未暂停海路的己方目的港：当地忠诚 / 季 −1':'Owned destination ports on unpaused sea routes: local loyalty / quarter −1'}</span>`;
 if(key==='maritimeExchangeStrain')return `<span class="dev-effect negative">${zh?'本理念增加的货物实际启航后：下次季度结算国家稳定度 −1':'After this idea adds cargo to a departing ship: national stability −1 at the next quarterly review'}</span>`;
 return `<span class="dev-effect ${(key==='upkeep'||key==='decisionDelay'||key==='healthRisk'?value>0:value<0)?'negative':'positive'}">${esc(key==='loyalty'&&national?(zh?'各辖区忠诚 / 季':'Loyalty in each owned territory / quarter'):effectNames[key]?.[zh?1:0]||key)} ${value>0?'+':value<0?'−':''}${Math.abs(value)<1?(Math.abs(value)*100).toFixed(Math.abs(value)<.01?1:0)+'%':Math.abs(value)}</span>`;
 }).join('')}
function sourceLink(item,zh,inline=false){
 return [item.source,...(item.additionalSources||[])].map(ref=>`<a href="${esc(ref.url)}" target="_blank" rel="noopener noreferrer">${enzh(zh,'Historical source','史料来源')}: ${esc(zh&&ref.titleZh||ref.title)} ↗</a>${ref.guide?inline?`<p class="source-guide">${esc(ref.guide[zh?1:0])}</p>`:`<details class="source-guide"><summary>${ref.guideLabel?esc(ref.guideLabel[zh?1:0]):enzh(zh,"Reading Cato · search by bracketed number","读加图 · 可按方括号内的章号检索")}</summary><p>${esc(ref.guide[zh?1:0])}</p></details>`:""}`).join(' ');
}
function specialistDetails(id,role,zh){
 const evidence=FIGURE_EVIDENCE[id],lang=zh?1:0;
 const names=items=>items.map(item=>esc(item.name[lang])).join(zh?'、':', ');
 const policies=IDEAS.filter(item=>adoptionSpecialist(item)===role);
 const benefits=[];
 if(id==='varro'){
  const research=[...MATERIALS.filter(item=>VARRO_RESEARCH_EXPERTISE.material.has(item.id)),...IDEAS.filter(item=>VARRO_RESEARCH_EXPERTISE.idea.has(item.id))];
  benefits.push(enzh(zh,'Research saves up to 3¤ and one month on ','研究最多节省3国库和1个月，适用项目为')+names(research));
 }
 if(role==='engineer')benefits.push(enzh(zh,'Construction saves up to 3¤ and one month','建造最多节省3国库和1个月'));
 if(policies.length)benefits.push(enzh(zh,'Adoption saves up to one month on ','推行下列理念最多节省1个月，适用项目为')+names(policies));
 return `<details class="dev-specialty"><summary>${enzh(zh,'Expertise and evidence','专长与史料')}</summary>${benefits.map(b=>'<p>'+b+'</p>').join('')}<p>${esc(evidence[3+lang])} <a href="${esc(evidence[0])}" target="_blank" rel="noopener noreferrer">${esc(evidence[1+lang])} ↗</a></p></details>`;
}
export function bindFigureRelease(s,lang,refresh){
 const zh=lang==='zh';
 document.querySelectorAll('[data-release-figure]').forEach(button=>button.onclick=()=>{
  const id=button.dataset.releaseFigure,name=CHARACTER_CATALOG[id].name[zh?1:0];
  if(!confirm(zh?`解除${name}的顾问任命？已付费用不退，已开工项目不变。重新任命需要再次付费并等待到任。`:`Release ${name} from this advisory post? Fees are nonrefundable. Existing projects keep their terms. Reappointment requires payment and travel.`))return;
  if(releaseFigure(s,s.player,id).ok)refresh();
 });
}
function figurePanel(s,zh){
 const figures=initializeFigures(s),owner=s.player;
 const rows=Object.entries(FIGURE_ROLES).map(([role,data])=>{
  const people=data.candidates.map(id=>{
   const c=CHARACTER_CATALOG[id],status=figureStatus(s,owner,id),invite=figures.invitations.find(x=>x.id===id),journey=figures.journeys.find(x=>x.id===id);
   const foreign=s.world.characters[id]?.faction!==owner;
   const reasons={filled:['Post held by another adviser','该职位已有其他顾问'],access:['No civilian route','无可用民间通行路线'],reserved:['Post reserved pending reply or arrival','职位已预留，等待答复或到任'],assigned:['Already appointed','已任命'],unavailable:['Unavailable','不可用'],'in-office':['Serving in another office','已有公职'],diplomacy:['Diplomatic access unavailable','外交条件不足'],treasury:['Insufficient treasury','国库不足'],territory:['No home territory','无己方领土'],unknown:['Unavailable','不可用']};
   const place=site=>s.regions.find(r=>r.id===site)?.name?.[zh?1:0];
   const leg=journey?.owner===owner&&place(journey.currentRegion)&&place(journey.destination)?` · ${place(journey.currentRegion)} → ${place(journey.destination)}`:'';
   const suspended=figures.assignments[owner]?.[role]===id&&!figureActive(s,owner,role);
   const condition=suspended?enzh(zh,'Appointment retained · adviser unavailable','保留职位 · 顾问暂不可用'):invite?`${invite.remaining}${enzh(zh,'m until reply','个月后答复')}`:journey?`${journey.remaining}${enzh(zh,'m travel','个月行程')}${leg}`:status.ok?enzh(zh,foreign?'Foreign invitation possible':'Available for appointment',foreign?'可邀请外国人物':'可任命'):enzh(zh,...(reasons[status.postFilled?"filled":status.reason]||[status.reason,status.reason]));
   const price=foreign?enzh(zh,'5¤ now + 30¤ on acceptance','先付5国库；接受后付30国库'):`${status.cost||20}¤`;
   return {id,name:esc(c.name[zh?1:0]),appointed:figures.assignments[owner]?.[role]===id,source:esc(c.source),condition,price,foreign,enabled:status.ok};
  });
  return `<div class="dev-figure-role"><h4>${esc(data.name[zh?1:0])}${figureActive(s,owner,role)?' ✓':''}</h4>${people.map(p=>`<div class="dev-figure-person"><div class="dev-figure-bio"><strong>${p.name}</strong><span>${esc(p.condition)}</span><a href="${p.source}" target="_blank" rel="noopener noreferrer">${enzh(zh,'Historical source ↗','史料来源 ↗')}</a>${specialistDetails(p.id,role,zh)}</div>${p.appointed?`<button class="action" data-release-figure="${p.id}">${enzh(zh,"Release adviser","解除任命")}</button>`:`<button class="action" data-recruit-figure="${p.id}" ${p.enabled?'':'disabled'}>${enzh(zh,p.foreign?'Invite':'Appoint',p.foreign?'邀请':'任命')} · ${p.price}</button>`}</div>`).join('')}</div>`;
 }).join('');
 return `<section class="dev-category dev-figures"><h3>${enzh(zh,'Historical specialists','历史人物与专长')}</h3><p class="hint">${enzh(zh,'Domestic appointments require travel. A foreign invitation costs 5 treasury now; the person may decline after one month. Only acceptance charges the remaining 30 treasury and starts a real journey. War between courts or loss of all routes can interrupt travel. Paid fees are not returned. Other duties suspend advice. Appointments and bonuses are simulated.','本国任命需要行程。外国邀请现在花费5国库，人物可能在一个月后拒绝；只有接受时才再付30国库并开始实际行程。双方开战或无路可走会中断行程，已付费用不退。另任公职期间暂停顾问加成。任命与加成均属游戏模拟。')}</p>${rows}</section>`;
}
function conflictNotice(item,zh){
 const others=IDEAS.filter(other=>ideasConflict(item,other));
 if(!others.length)return '';
 const names=others.map(other=>esc(other.name[zh?1:0])).join(zh?'、':', ');
 return `<p class="dev-status dev-conflicts">${enzh(zh,'Cannot be active alongside','不可同时启用')} · ${names}${enzh(zh,'. Both can be researched. Replace the conflicting policy in its current slot.','。均可研究。可在原槽位替换冲突的理念。')}</p>`;
}
function card(s,item,zh,body,extra=''){
 const previous=(item.prerequisites||[]).map(id=>({id,name:(IDEAS.find(x=>x.id===id)||MATERIALS.find(x=>x.id===id))?.name[zh?1:0]||id}));
 const title=esc(item.name[zh?1:0]),other=esc(item.name[zh?0:1]);
 return `<article id="tech-${item.id}" class="dev-card dev-card-${item.category||'material'}" data-tech-node="${item.id}" data-prerequisites="${esc(previous.map(x=>x.id).join(' '))}"><button type="button" class="dev-node-toggle" aria-expanded="false" aria-controls="tech-detail-${item.id}"><span class="dev-node-art" aria-hidden="true">${techIllustration(item)}</span><span class="dev-node-caption"><strong>${title}</strong><small>${other}</small><span class="dev-node-status"></span>${previous.length?`<em>${enzh(zh,'After','前置')} ${esc(previous.map(x=>x.name).join(' + '))}</em>`:''}</span><span class="dev-node-chevron" aria-hidden="true">⌄</span></button><div class="dev-illustration" aria-hidden="true">${techIllustration(item)}</div><div id="tech-detail-${item.id}" class="dev-card-body"><h3>${title}</h3><small>${other}</small>${previous.length?`<p class="dev-prerequisite">↳ ${enzh(zh,'Requires','前置')}: ${previous.map(x=>`<a href="#tech-${x.id}" class="dev-prereq-link">${esc(x.name)}</a>`).join(' + ')}</p>`:''}<p>${esc(item.context[zh?1:0])}</p>${conflictNotice(item,zh)}${body}${MATERIALS.includes(item)?materialDetails(s,item,zh):''}${sourceLink(item,zh)}${extra}</div></article>`;
}
function treeLanes(list,zh,render){
 const byId=new Map(list.map(x=>[x.id,x])),depthCache=new Map();
 const depth=id=>{if(depthCache.has(id))return depthCache.get(id);const item=byId.get(id),parents=(item?.prerequisites||[]).filter(x=>byId.has(x));const value=parents.length?Math.max(...parents.map(x=>depth(x)))+1:0;depthCache.set(id,value);return value};
 const root=id=>{let item=byId.get(id);while(item?.prerequisites?.some(x=>byId.has(x)))item=byId.get(item.prerequisites.find(x=>byId.has(x)));return item?.id||id};
 const groups=new Map();for(const item of list){const key=item.category||materialFamilyById.get(item.id)||root(item.id);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(item)}
 const order=(list[0]?.category?IDEA_CATEGORIES:materialFamilies).map(group=>group.id);
 return [...groups].sort((a,b)=>order.indexOf(a[0])-order.indexOf(b[0])).map(([key,items])=>{const title=(items[0].category?IDEA_CATEGORIES:materialFamilies).find(f=>f.id===key)?.name[zh?1:0]||byId.get(key)?.name[zh?1:0]||key,levels=[...new Set(items.map(x=>depth(x.id)))].sort((a,b)=>a-b);
  return `<section class="dev-tree-lane" data-dev-lane="${esc(key)}"><h3>${esc(title)}</h3><div class="dev-tree-steps${levels.length<=3?' dev-tree-steps-short':''}"><svg class="dev-tree-links" aria-hidden="true"></svg>${levels.map(level=>`<div class="dev-tree-tier"><small>${enzh(zh,'Stage','阶段')} ${level+1}</small>${items.filter(x=>depth(x.id)===level).map(render).join('')}</div>`).join('')}</div></section>`;
 }).join('');
}
function materialUnlock(item,zh){const buildings=BUILDINGS.filter(b=>b.tech===item.id);if(buildings.length)return buildings.map(b=>b.name[zh?1:0]).join(' · ');return ({'improved-shipbuilding':['Faster ship construction','缩短造船时间'],'naval-equipment':['Heavy warship construction','大型战船建造'],'maritime-warehousing':['More planned cargo into owned ports (4 per ship maximum)','驶往己方港口的计划货量增加（每艘最多 4）'],'military-transport-organization':['Greater troop capacity per transport','每艘运输船增载士兵']})[item.id]?.[zh?1:0]||item.name[zh?1:0]}
function sitePreview(s,b,zh){
 const {sites,blocked}=constructionSites(s,s.player,b);
 const reasons={terrain:['Terrain','地形不符'],deposit:['No deposit','无矿藏'],labor:['Below 6,000 inhabitants','人口低于6,000'],harvest:['No local grain harvest','当地无粮食收成'],water:['No suitable water access','无合适水源或渡口'],coast:['Inland','非沿海'],settlement:['Requires a city','需要城市'],port:['Port not built','尚未建港'],road:['Road not built','尚未修路'],built:['Already built','已建成'],busy:['Construction in progress','正在施工']};
 const title=zh?'可选新址 '+sites.length+' 处':'Potential new sites: '+sites.length;
 const list=sites.map(r=>esc(r.name[zh?1:0])).join(zh?'、':', ');
 const rejected=Object.entries(blocked).map(([key,value])=>reasons[key][zh?1:0]+' '+value).join(' · ');
 return `<details class="dev-sites" data-sites="${b.id}"><summary>${title}</summary>${list?`<p>${list}</p>`:''}
 ${rejected?`<p>${zh?'其余领土的首项限制':'First restriction elsewhere'} · ${rejected}</p>`:''}
 <small>${zh?'按当前己方领土、设施与施工状态统计。开工仍需技术、资金和材料。':'Based on your current holdings, infrastructure and active projects. Starting construction still requires knowledge, funds and materials.'}</small></details>`;
}
function transportReadiness(s,zh){
 if(!s.naval||!s.grandMap)return '';
 const owner=s.player,d=s.development[owner],id='military-transport-organization';
 const alternate=known=>({...s,development:{...s.development,[owner]:{...d,knownMaterial:known}}});
 const before=alternate(d.knownMaterial.filter(k=>k!==id)),after=alternate([...before.development[owner].knownMaterial,id]);
 const format=n=>n.toLocaleString('en-US'),label=x=>esc(x.name?.[zh?1:0]||x.id);
 const sites=new Map(s.regions.map(r=>[r.id,r]));
 const ports=s.regions.filter(r=>r.owner===owner&&r.port&&s.naval.fleets.some(f=>f.owner===owner&&f.port===r.id&&fleetCapacity(f,s)>0));
 const rows=ports.map(r=>{
  const base=portLiftCapacity(before,owner,r.id),improved=portLiftCapacity(after,owner,r.id);
  const units=s.armies.filter(a=>a.owner===owner&&a.region===r.id&&a.men>0&&!a.move&&!a.siege&&!a.trainingRemaining&&!a.reconPending);
  const destinations=grandSeaDestinations(r.id).map(key=>sites.get(key)).filter(t=>t?.port&&(t.owner===owner||s.wars.some(w=>w.includes(owner)&&w.includes(t.owner))));
  const heading='<b>'+label(r)+'</b> · '+format(base)+' → '+format(improved);
  if(!improved)return heading+'<small>'+enzh(zh,'No squadron ready. Check reserve, crews, orders, hulls and stores.','暂无可用舰队。请检查封存、船员、命令、船况和补给。')+'</small>';
  if(!units.length)return heading+'<small>'+enzh(zh,'No available field army here.','本港暂无可登船的部队。')+'</small>';
  const lines=units.map(a=>{
   let note;
   if(a.men>improved)note=zh?'研发后仍缺 '+format(a.men-improved)+' 个船位':'Still short by '+format(a.men-improved)+' after research';
   else if(a.men<=base)note=enzh(zh,'Already fits','现有基础运力足够');
   else note=enzh(zh,'Fits with research','掌握后可整军登船');
   return '<small>'+label(a)+' · '+format(a.men)+' · '+note+'</small>';
  }).join('');
  const route=!units.some(a=>a.men<=improved)?'':!destinations.length?enzh(zh,'No legal direct crossing.','当前无合法直达航线。'):
   s.factions[owner].treasury<8?enzh(zh,'Insufficient treasury for the 8¤ fare.','国库不足，无法支付 8 的船费。'):
   enzh(zh,'Direct sea links · ','直达海路 · ')+destinations.map(label).join(zh?'、':', ');
  return heading+lines+(route?'<small>'+route+'</small>':'');
 });
 return '<details class="dev-lift"><summary>'+enzh(zh,'Largest ready convoy by port','各港单支舰队最大可用运力')+'</summary>'+
  (rows.map(row=>'<div>'+row+'</div>').join('')||'<small>'+enzh(zh,'No military transports docked at your ports.','己方港口没有停靠军用运输船。')+'</small>')+
  '<small>'+enzh(zh,'Current positions, before and after research. Each army is assessed separately. A sea leg costs 8¤. Orders and threats may change.','按当前驻地比较研发前后运力，每支军团单独计算。每段海运花费 8 国库。命令与敌情可能变化。')+'</small></details>';
}
function navalResearchImpact(s,id,zh){
 if(!s.naval||!s.grandMap)return '';
 const owner=s.player,d=s.development[owner],known=d.knownMaterial.includes(id);
 // Compare the same fleet, contracts and officers with only this discovery changed.
 const alternate={...s,development:{...s.development,[owner]:{...d,knownMaterial:known?d.knownMaterial.filter(k=>k!==id):[...d.knownMaterial,id]}}};
 const [before,after]=known?[alternate,s]:[s,alternate];
 if(id==='military-transport-organization'){
  const fleets=s.naval.fleets.filter(f=>f.owner===owner);
  const total=state=>fleets.reduce((sum,f)=>sum+fleetCapacity(f,state),0).toLocaleString('en-US');
  return enzh(zh,'Nominal troop capacity across your fleets without and with this research: ','现有舰队理论总运力（未掌握 → 已掌握）：')+total(before)+' → '+total(after)+enzh(zh,'. Actual lift depends on location, crews and orders.',' 人。实际运力取决于位置、船员和任务。');
 }
 if(id==='maritime-warehousing'){
  const routes=merchantPatronageRoutes(s,owner);
  const improved=routes.filter(r=>merchantShipmentCapacity(after,r)>merchantShipmentCapacity(before,r)).length;
  return zh?'当前 '+routes.length+' 条未暂停的抵港商路中，有 '+improved+' 条可提高计划装载量。实际送达仍受供需和航行风险影响。':improved+' of '+routes.length+' unpaused inbound routes gain planned cargo capacity. Delivery depends on supply, demand and sea risk.';
 }
 const yards=s.regions.filter(r=>r.owner===owner&&r.port&&r.buildings?.includes('shipyard'));
 if(!yards.length)return enzh(zh,'No shipyard under your control. Build one at an owned port to use this research.','目前没有己方船厂。需在己方港口建造船厂才能使用此技术。');
 if(id==='naval-equipment'){
  const ready=yards.filter(r=>shipConstructionPlan(after,owner,r.id,'quadrireme').ok).length;
  return zh?'按当前资源和船台状态，掌握技术后有 '+ready+' / '+yards.length+' 处船厂可单独开建四列桨战船。未扣研究费。':'With this knowledge, '+ready+' of '+yards.length+' yards could each start a quadrireme using current resources before research costs.';
 }
 const options=yards.flatMap(r=>Object.keys(SHIPS).map(type=>[r.id,type]));
 const faster=options.filter(([port,type])=>shipConstructionPlan(after,owner,port,type).months<shipConstructionPlan(before,owner,port,type).months).length;
 return zh?'计入现任监工后，现有船厂的 '+options.length+' 种船型与船厂组合中，'+faster+' 种工期缩短。仅影响新订单，含尚未解锁的船型。':'With current supervisors, '+faster+' of '+options.length+' yard and ship combinations save time. Includes locked classes. Only new orders benefit.';
}
function materialDetails(s,item,zh){
 const buildings=BUILDINGS.filter(b=>b.tech===item.id),terrain={plain:['Plains','平原'],hills:['Hills','丘陵'],forest:['Forest','森林'],urban:['Urban','城市'],desert:['Desert','沙漠']},sites={coast:['coast','海岸'],water:['river or water source','河流或水源'],urban:['large settlement','大型聚落']},materials={stone:['stone','石材'],timber:['timber','木材'],metal:['metal','金属']};
	 if(buildings.length)return `<div class="dev-material-details">${buildings.map(b=>{const place=[b.terrain.map(t=>terrain[t]?.[zh?1:0]||t).join(' / '),b.id==='bridge'?enzh(zh,'riverside or beside a mapped crossing','河畔或相连的地图渡口'):b.site?sites[b.site]?.[zh?1:0]:null,b.id==='mine'?(s.grandMap?enzh(zh,'metal deposit · at least 6,000 people','金属矿藏 · 至少6,000人口'):enzh(zh,'metal deposit','金属矿藏')):null,b.id==='grain-mill'?enzh(zh,'local grain harvest','当地有粮食收成'):null,b.id==='shipyard'?enzh(zh,'existing port','已有港口'):null,b.id==='milestone'?enzh(zh,'existing local road','当地已建道路'):null].filter(Boolean).join(' · ');return `<div class="dev-material-unlock"><strong>${esc(b.name[zh?1:0])}</strong><div class="dev-effects">${effectsText(b.effects,zh,false,b.id)}</div><small>${enzh(zh,'Base build cost','基础建造费')} ${b.cost}¤ · ${b.months}${enzh(zh,' months','个月')} · ${enzh(zh,'Upkeep','维护')} ${b.upkeep}¤/${enzh(zh,'month','月')}</small><small>${enzh(zh,'Materials','材料')}: ${Object.entries(b.materials).map(([k,v])=>`${v} ${materials[k]?.[zh?1:0]||k}`).join(' · ')}</small><small>${enzh(zh,'Location','地点')}: ${esc(place)}</small>${sitePreview(s,b,zh)}</div>`}).join('')}</div>`;
 const direct={'improved-shipbuilding':['Ship construction −1 month (minimum 1 month)','造船时间 −1 月（至少 1 月）'],'naval-equipment':['Quadriremes and quinqueremes become available at a shipyard','船厂可建造四列桨与五列桨战船'],'maritime-warehousing':['Planned cargo into owned ports +1 per shipment (maximum 4 per merchant ship)','驶往己方港口的商船计划货量每航次 +1（每艘商船最多 4）'],'military-transport-organization':['Military transport capacity +600 soldiers per transport','每艘军用运输船增载 600 名士兵']}[item.id];
 return direct?`<p class="dev-material-direct">${esc(direct[zh?1:0])}</p><p class="dev-material-impact">${esc(navalResearchImpact(s,item.id,zh))}</p>${item.id==='military-transport-organization'?transportReadiness(s,zh):''}`:'';
}
function researchTreasuryNotice(s,zh){
 const cash=s.factions[s.player].treasury,monthly=nationalBudget(s,s.player).projectedNet;
 const signed=monthly>0?`+${monthly}`:`${monthly}`;
 const runway=monthly<0?Math.max(0,Math.ceil(cash/-monthly)):null;
 return `<p class="dev-budget-preview">${enzh(zh,'Treasury before research','研究前国库')} ${cash}¤ · ${enzh(zh,'Projected monthly balance','预计每月收支')} ${signed}¤${runway===null?'':` · ${enzh(zh,'At current conditions, funds last about','按当前情况，资金约可维持')} ${runway}${enzh(zh,' months','个月')}`}. ${enzh(zh,'Research costs are paid now; buildings and policies require separate spending.','研究费立即扣除；建筑和政策仍需另行支付。')}</p>`;
}
function researchRunwayNotice(cash,price,monthly,zh){
 if(monthly>=0||cash<price)return '';
 const remaining=cash-price,months=Math.max(0,Math.ceil(remaining/-monthly));
 return `<p class="dev-budget-preview dev-research-runway">${enzh(zh,'Treasury after research fee','扣除研究费后国库')} ${remaining}¤ · ${enzh(zh,'At the current monthly deficit, about','按当前每月赤字，约可维持')} ${months}${enzh(zh,' months','个月')}. ${enzh(zh,'Later building or policy costs are extra; income may change.','后续建筑或理念费用另计；收入也可能变化。')}</p>`;
}
function developmentPanelContent(s,lang,branch){
  const zh=lang==='zh',d=development(s,s.player),f=s.factions[s.player];
  const list=branch==='material'?MATERIALS:IDEAS;
  const monthly=nationalBudget(s,s.player).projectedNet;
  return `<div class="panel-heading"><span class="eyebrow">INVENTIONES</span><h2>${enzh(zh,'Development','文明发展')}</h2></div><div class="segmented"><button data-dev-branch="material" class="${branch==='material'?'active':''}">${enzh(zh,'Material','物质')}</button><button data-dev-branch="idea" class="${branch==='idea'?'active':''}">${enzh(zh,'Non-material','非物质')}</button></div><p class="hint">${enzh(zh,'Research costs treasury and months. Buildings must then be constructed; ideas must be equipped. Delivered foreign trade can yield a dated research lead, not instant knowledge. Drawings are original interpretive art. On a phone, tap a node for details and use the stage arrows; on wider screens, scroll horizontally for later stages.','研究消耗国库与月份。建筑仍需建造，理念仍需装配。实际送达的外国贸易可能产生限时研究线索，不会直接授予知识。节点插画是原创示意图；手机上点开节点可查看详情，并用阶段箭头切换；宽屏上可横向滚动查看后续阶段。')}</p>${researchTreasuryNotice(s,zh)}<p class="dev-status">${d.research?`${enzh(zh,'Researching','研究中')}: ${esc(list.find(x=>x.id===d.research.id)?.name[zh?1:0]||d.research.id)} · ${d.research.remaining} ${enzh(zh,'months','个月')}`:enzh(zh,'No research in progress','暂无研究项目')}</p><div class="dev-cards dev-tree">${treeLanes(list,zh,item=>{const known=d[branch==='material'?'knownMaterial':'knownIdeas'].includes(item.id),inTransit=d.trade.some(t=>t.branch===branch&&t.id===item.id),busy=!!d.research,terms=researchTerms(s,s.player,branch,item.id),price=terms.cost,months=terms.months,blocked=known||inTransit||busy||f.treasury<price||item.prerequisites.some(pre=>!d[branch==='material'?'knownMaterial':'knownIdeas'].includes(pre));return card(s,item,zh,`<div class="dev-meta">${branch==='material'?`${enzh(zh,'Unlocks','解锁')} ${esc(materialUnlock(item,zh))}`:`${esc(IDEA_CATEGORIES.find(c=>c.id===item.category).name[zh?1:0])}<div class="dev-effects">${ideaEffectsText(item,zh,s)}</div>`}</div>${terms.scholar?`<p class="dev-meta">${enzh(zh,'Varro advises this subject: cost up to −3¤ / time up to −1m','瓦罗在此领域提供指导：费用最多 −3¤ / 时间最多 −1月')}</p>`:''}${terms.merchant?`<p class="dev-meta">${enzh(zh,'Merchant research lead','商贸研究线索')} · ${factionLabel(terms.merchant.seller,zh)} · ${Math.max(0,terms.merchant.expiresTurn-s.year*12-s.month)}${enzh(zh,' months left','个月后失效')} · ${enzh(zh,'Cost −3¤ / time −1m','费用 −3¤ / 时间 −1月')}</p>`:''}${blocked?'':researchRunwayNotice(f.treasury,price,monthly,zh)}<button class="action" data-research="${item.id}" data-research-branch="${branch}" ${blocked?'disabled':''}>${known?enzh(zh,'Known','已掌握'):inTransit?enzh(zh,'In transit','传输中'):`${enzh(zh,'Research','研究')} · ${price}¤ / ${months}${enzh(zh,'m','月')}`}</button>`)})}</div>${tradePanel(s,lang)}`;
}
function adoptionGateText(reason,zh){
 return ({'cultural-base':enzh(zh,'originating culture territory','起源文化领土'),'local-support':enzh(zh,'local satisfaction 45+','当地满意度至少45'),'priesthood':enzh(zh,'supportive Egyptian priesthood','有影响力的埃及祭司团'),'building':enzh(zh,'owned Private Book Collection','己方私人藏书室')})[reason]||enzh(zh,'local conditions','当地条件');
}
function ideaEffectsText(idea,zh,s){
 const details=effectsText(idea.effects, zh, true);
 if(idea.effects.estateLabor||idea.effects.tenantShares||idea.effects.seasonalLabor){
  const farms=s.regions.filter(r=>r.owner===s.player&&productiveEstateRegion(r));
  const distressed=farms.filter(r=>r.civicSatisfaction<35).length;
  const food=s.factions[s.player].food,capacity=nationalBudget(s,s.player).foodCapacity;
  const risk=s.grandMap?enzh(zh,` · Satisfaction below 35 in ${distressed}. Migration requires a suitable neighbor.`,` · 其中 ${distressed} 处满意度低于 35。迁出还需有合适的邻区。`):enzh(zh,' · Population migration requires the grand map.',' · 人口迁移仅在大战役地图生效。');
  const full=food>=capacity&&!idea.effects.tenantShares?enzh(zh,' Extra grain above capacity is lost.',' 超出容量的粮食无法留存。'):'';
  const note=enzh(zh,`Productive rural territories: ${farms.length} · Stores ${food}/${capacity}`,`有产出乡村领土 ${farms.length} 处 · 储粮 ${food}/${capacity}`);
  return `${details}<span class="dev-effect caveat">${note}${risk}${full}</span>`;
 }
 if(idea.id==='citizen-registration'){
  const count=s.regions.filter(r=>citizenRegistrationSite(r,s.player)).length;
  return `${details}<span class="dev-effect caveat">${zh?`按当前领土有 ${count} 处合格的意大利地区；${count?'兵源增益可在装配后生效。':'目前无可获得忠诚或兵源增益的地区。'}`:`At current holdings, ${count} eligible Italian ${count===1?'territory':'territories'}; ${count?'the manpower benefit can apply once equipped.':'neither benefit can currently apply.'}`}</span>`;
 }
 if(idea.id==='provincial-autonomy')return `${details}<span class="dev-effect caveat">${enzh(zh,'The 2¤ monthly cost is a direct policy expense. Higher loyalty may also change tax income, so the net treasury change can vary.','每月 2¤ 是政策直接支出。忠诚提高也可能改变税收，因此国库净变化可能不同。')}</span>`;
 if(idea.effects.navalTrade){
  const routes=merchantPatronageRoutes(s,s.player),ports=new Set(routes.map(route=>route.to)),active=Object.values(development(s,s.player).slots).flat().includes(idea.id);
  const useful=routes.filter(route=>merchantShipmentCapacity(s,route,active?0:1)>merchantShipmentCapacity(s,route,active?-1:0)).length;
  const cost=idea.id==='maritime-cultural-exchange'?enzh(zh,' Stability is charged at the next quarterly review only after an extra load actually departs.',' 只有额外货物实际启航，下一次季度结算才付出稳定度代价。'):'';
  const note=(zh?`当前有 ${ports.size} 处目的港参与未暂停海路；${routes.length} 条抵港航线中，${useful} 条的计划装载量还能增加。每船最多 4 份；实际送达仍取决于货源、需求、商船、战争及海上风险。`:`At present, ${ports.size} destination ${ports.size===1?'port':'ports'} on unpaused routes; the policy can raise planned loading on ${useful} of ${routes.length} inbound ${routes.length===1?'route':'routes'}. Each vessel holds at most 4; actual delivery still depends on stock, demand, ships, war and sea risk.`)+cost;
  return `${details}<span class="dev-effect caveat">${note}</span>`;
 }
 if(idea.id!=='provincial-tax-review')return details;
 const eligible=s.grandMap?s.regions.filter(r=>r.owner===s.player&&(r.integration??60)>=65).length:0;
 const review=Math.ceil(eligible/12),upkeep=idea.effects.upkeep||0,high=s.factions[s.player].tax==='high';
 const note=zh
  ?`按当前领土：${eligible} 处符合条件。若实行高税，复核费为 ${review}¤／月，另有理念维护费 ${upkeep}¤／月；当前${high?'实行高税':'并未实行高税'}，预计复核费 ${high?review:0}¤／月。领土、融合度或税率变化会改变此数。`
  :`At current holdings: ${eligible} eligible territories. With high taxes, review costs ${review}¤/month plus ${upkeep}¤/month idea upkeep. Current tax is ${high?'high':'not high'}, so projected review expense is ${high?review:0}¤/month. Holdings, integration and tax policy can change this.`;
 return `${details}<span class="dev-effect caveat">${note}</span>`;
}
function adoptionBudgetForecast(s,idea,slot,plan,zh){
 const slots=development(s,s.player).slots[idea.category],previous=slots[slot];
 const currentBudget=nationalBudget(s,s.player),current=currentBudget.projectedNet;
 slots[slot]=idea.id;
 let proposedBudget;
 try{proposedBudget=nationalBudget(s,s.player)}finally{slots[slot]=previous}
 const proposed=proposedBudget.projectedNet;
 const signed=value=>`${value>0?'+':''}${value}`;
 const runway=proposed<0?Math.max(0,Math.floor((s.factions[s.player].treasury-plan.cost)/-proposed)):null;
 const foodChange=proposedBudget.foodNet-currentBudget.foodNet;
 const food=s.factions[s.player].food,capacity=proposedBudget.foodCapacity;
 const monthsToCap=foodChange>0&&proposedBudget.foodNet>0?Math.max(0,Math.ceil((capacity-food)/proposedBudget.foodNet)):null;
 const fullStoreLoss=foodChange<0&&food>=capacity&&proposedBudget.foodNet>0;
 const foodNote=foodChange?` · ${enzh(zh,'Projected food / month','预计粮食 / 月')}: ${signed(currentBudget.foodNet)} → ${signed(proposedBudget.foodNet)} · ${enzh(zh,'Stores','储粮')} ${food}/${capacity}${monthsToCap===null?'':` · ${enzh(zh,`At this rate, stores reach capacity in about ${monthsToCap} months; later surplus is lost unless demand or capacity changes.`,`按此速度，约 ${monthsToCap} 个月后储粮达到上限；此后的盈余会损失，除非需求或容量改变。`)}`}${fullStoreLoss?` · ${enzh(zh,'Both flows still exceed demand at full stores, so the smaller surplus may not change stored food until conditions change.','粮仓已满，调整后收入仍超过消耗；在条件变化前，较少的盈余可能不会改变存粮。')}`:''}`:'';
 return `<small class="dev-budget-preview">${enzh(zh,'Projected treasury / month after transition','过渡完成后预计国库 / 月')}: ${signed(current)} → ${signed(proposed)}¤ · ${enzh(zh,'At current holdings and policies; adoption also costs','按当前领土与政策估算；装配另需')} ${plan.cost}¤${proposed<0?` · ${enzh(zh,'Monthly deficit at current conditions','按当前条件每月赤字')} · ${enzh(zh,`About ${runway} months of treasury after the fee at that rate; transition income may change this.`,`扣除费用后按该收支约可维持 ${runway} 个月；过渡期收入可能改变结果。`)}`:''}${foodNote}</small>`;
}
function ideaChoiceCard(s,zh,d,slots,idea){
 const known=d.knownIdeas.includes(idea.id),plans=slots.map((_,index)=>ideaAdoptionPlan(s,s.player,idea.id,index));
 const reason=plan=>plan.reason==='conflict'?`${enzh(zh,'Conflicts with','与其冲突')} ${esc(IDEAS.find(i=>i.id===plan.with)?.name[zh?1:0]||plan.with)}`:plan.reason==='prerequisite'?`${enzh(zh,'Requires knowledge of','须先掌握')} ${esc(IDEAS.find(i=>i.id===plan.with)?.name[zh?1:0]||plan.with)}`:plan.reason==='duplicate'?enzh(zh,'Already active in another slot','已在其他栏位生效'):plan.reason==='treasury'?enzh(zh,'Insufficient treasury','国库不足'):plan.reason==='active'?enzh(zh,'Already active','已生效'):plan.reason==='cultural-base'?enzh(zh,'Requires an owned territory of the originating culture','需要统治该理念起源文化的领土'):plan.reason==='local-support'?enzh(zh,'Local satisfaction must reach 45','当地满意度须达到45'):plan.reason==='priesthood'?enzh(zh,'Requires a supportive Egyptian priesthood with local satisfaction 45+','需要有影响力的埃及祭司团，且当地满意度至少45'):plan.reason==='building'?enzh(zh,'Build an owned Private Book Collection first','先在领土内建成私人藏书室'):d.adoption?enzh(zh,'Policy transition in progress','政策更换中'):enzh(zh,'Research first','先研究');
 const actions=plans.map((plan,index)=>`<div><button class="action" data-adopt-idea="${idea.id}" data-slot="${index}" ${plan.ok?'':'disabled'}>${slots[index]?enzh(zh,'Replace','更换'):enzh(zh,'Equip','装配')} ${index+1} · ${plan.cost}¤ / ${plan.months}${enzh(zh,'m','月')}${plan.stabilityLoss?` · ${enzh(zh,'stability','稳定度')} −${plan.stabilityLoss}`:''}</button>${plan.ok?adoptionBudgetForecast(s,idea,index,plan,zh):''}${plan.adviserActive?`<small>${enzh(zh,'Adviser','顾问')}: ${esc(FIGURE_ROLES[plan.specialist].name[zh?1:0])} · −1${enzh(zh,' month','个月')}</small>`:''}${known&&!plan.ok&&plan.reason!=='active'?`<small>${enzh(zh,'Slot','栏位')} ${index+1}: ${reason(plan)}</small>`:''}</div>`).join('');
 const comparisons=slots.map((oldId,index)=>{const old=IDEAS.find(i=>i.id===oldId);if(!old||old.id===idea.id)return '';const plan=plans[index];return `<details class="dev-compare"><summary>${enzh(zh,'Compare with slot','与栏位')} ${index+1}: ${esc(old.name[zh?1:0])}</summary><div class="dev-compare-grid"><div><b>${enzh(zh,'Current','当前')}</b><div class="dev-effects">${effectsText(old.effects,zh,true)}</div></div><div><b>${enzh(zh,'Proposed','拟装配')}</b><div class="dev-effects">${ideaEffectsText(idea,zh,s)}</div></div></div><p>${enzh(zh,'Transition','更换代价')}: ${plan.cost}¤ · ${plan.months}${enzh(zh,' months','个月')} · ${enzh(zh,'stability','稳定度')} −${plan.stabilityLoss}</p></details>`}).join('');
 return card(s,idea,zh,`<div class="dev-effects">${ideaEffectsText(idea,zh,s)}</div><p class="dev-meta">${known?enzh(zh,'Known','已掌握'):enzh(zh,'Research first','先研究')}${d.foreignOrigins[idea.id]||idea.origin&&s.player!==idea.origin?` · ${enzh(zh,'Foreign adaptation adds time','外来理念适应增加时间')}`:''}</p><div class="dev-actions">${actions}</div>${comparisons}`);
}
const selectedIdeaByCategory=new Map();
function ideaLoadoutBrowser(s,zh,d,category,slots,options){
 const key=`${s.player}:${category.id}`;
 const selected=options.find(idea=>idea.id===selectedIdeaByCategory.get(key))||options.find(idea=>slots.includes(idea.id))||options.find(idea=>d.knownIdeas.includes(idea.id))||options[0];
 selectedIdeaByCategory.set(key,selected.id);
 const choices=options.map(idea=>{const active=slots.includes(idea.id),known=d.knownIdeas.includes(idea.id),chosen=idea.id===selected.id;
  return `<button type="button" class="dev-idea-choice${chosen?' selected':''}${active?' active':''}" data-select-idea="${idea.id}" data-idea-category="${category.id}" aria-controls="tech-${idea.id}" aria-pressed="${chosen}"><span>${esc(idea.name[zh?1:0])}</span><small>${active?enzh(zh,'Equipped','已装配'):known?enzh(zh,'Known','已掌握'):enzh(zh,'Unresearched','未研究')}</small></button>`}).join('');
 const details=options.map(idea=>`<div class="dev-idea-detail" data-idea-detail="${idea.id}" ${idea.id===selected.id?'':'hidden'}>${ideaChoiceCard(s,zh,d,slots,idea)}</div>`).join('');
 return `<div class="dev-idea-browser"><div class="dev-idea-list" role="group" aria-label="${enzh(zh,'Choose an idea to inspect','选择理念查看详情')}">${choices}</div><div class="dev-idea-details">${details}</div></div>`;
}
export function bindIdeaSelection(root=document){
 root.querySelectorAll('[data-select-idea]').forEach(button=>button.onclick=()=>{
  const section=button.closest('.dev-category'),id=button.dataset.selectIdea;
  selectedIdeaByCategory.set(`${section.dataset.ideaFaction}:${button.dataset.ideaCategory}`,id);
  section.querySelectorAll('[data-select-idea]').forEach(choice=>{const selected=choice===button;choice.classList.toggle('selected',selected);choice.setAttribute('aria-pressed',String(selected))});
  section.querySelectorAll('[data-idea-detail]').forEach(detail=>{detail.hidden=detail.dataset.ideaDetail!==id});
 });
 root.querySelectorAll('.dev-idea-detail .dev-prereq-link').forEach(link=>link.onclick=event=>{
  const href=link.getAttribute('href')||'';
  if(!href.startsWith('#tech-'))return;
  const id=href.slice(6),choice=[...root.querySelectorAll('[data-select-idea]')].find(button=>button.dataset.selectIdea===id);
  if(!choice)return;
  event.preventDefault();choice.click();
  root.querySelector(`[data-idea-detail="${id}"]`)?.scrollIntoView({block:'nearest'});
 });
}
function ideaExpansionControls(zh,d,category,slots,plan){
 if(slots.length>=3)return '';
 const check=(met,en,cn)=>`<span class="dev-expansion-check ${met?'met':'missing'}">${met?'✓':'○'} ${enzh(zh,en,cn)}</span>`;
 const institutional=slots.length===1
  ?check(plan.administration||plan.education,'Administration or education','行政或教育制度')
  :check(plan.administration,'Administration','行政制度')+check(plan.education,'Education','教育制度');
 const requirements=check(plan.known>=plan.requiredKnown,`Known ideas ${plan.known}/${plan.requiredKnown}`,`已知理念 ${plan.known}/${plan.requiredKnown}`)+institutional+(plan.requiredStability?check(plan.stability>=plan.requiredStability,`Stability ${plan.stability}/${plan.requiredStability}`,`稳定度 ${plan.stability}/${plan.requiredStability}`):'')+check(plan.treasury>=plan.cost,`Treasury ${plan.treasury}/${plan.cost}¤`,`国库 ${plan.treasury}/${plan.cost}¤`);
 const progress=d.expansion?.category===category.id?`<p class="dev-status">${enzh(zh,'Slot expansion in progress','栏位扩建中')} · ${d.expansion.remaining}${enzh(zh,'m remaining','个月剩余')}</p>`:d.expansion?`<p class="dev-meta">${enzh(zh,'Another category is expanding first.','另一类别的栏位正在扩建。')}</p>`:'';
 return `<div class="dev-expansion"><button class="action" data-expand-idea="${category.id}" ${plan.ok?'':'disabled'}>${enzh(zh,'Expand to','扩展至')} ${slots.length+1} ${enzh(zh,'slots','栏位')} · ${plan.cost}¤ / ${plan.months}${enzh(zh,'m','月')}</button><p class="dev-meta">${enzh(zh,'After completion: +','完工后：每月增加')} ${plan.monthlyUpkeep}¤${zh?' 行政维护费':' administrative upkeep / month'}</p>${progress}<div class="dev-expansion-checks">${requirements}</div></div>`;
}
function constructionTreasuryNote(s,zh){
 const faction=s.factions[s.player],budget=nationalBudget(s,s.player),net=budget.projectedNet;
 const months=net<0&&faction.treasury>0?Math.ceil(faction.treasury/-net):0;
 const outlook=net<0?months?enzh(zh,`At the current rate, funds reach zero in about ${months} months.`,`若收支不变，约 ${months} 个月后国库耗尽。`):enzh(zh,'Funds are already exhausted.','国库已耗尽。'):'';
 return `<p class="dev-status">${enzh(zh,'Treasury outlook:','国库预估：')} ${faction.treasury}¤ · ${enzh(zh,'current monthly balance','当前每月收支')} ${net>0?'+':''}${net}¤ · ${enzh(zh,'food / capacity','粮食／储量上限')} ${faction.food}/${budget.foodCapacity} · ${enzh(zh,'food balance / month','每月粮食收支')} ${budget.foodNet>0?'+':''}${budget.foodNet}${zh?'。':'.'} ${outlook} ${enzh(zh,'Construction is paid now; upkeep starts when the building is complete. War and income can change this estimate.','建造费现在支付，维护费在完工后开始；战事和收入会改变此估算。')}</p>`;
}
function buildingRunningCost(b,zh,s){
 const workshopCount=s.regions.filter(r=>r.owner===s.player&&r.buildings?.includes('workshop')).length;
 const pendingWorkshops=s.regions.filter(r=>r.owner===s.player&&r.construction?.buildingId==='workshop').length;
 const income=b.id==='workshop'&&workshopCount+pendingWorkshops>=WORKSHOP_FULL_RETURN_LIMIT?1:b.effects?.treasury||0;
 const note=b.id==='workshop'?` · ${zh?`全国已建 ${workshopCount} 座${pendingWorkshops?`，另有 ${pendingWorkshops} 座在建`:''}；第 ${WORKSHOP_FULL_RETURN_LIMIT+1} 座起毛收入降为 +1¤/月`:`${workshopCount} built nationwide${pendingWorkshops?`, ${pendingWorkshops} underway`:''}; gross income falls to +1¤/month from workshop ${WORKSHOP_FULL_RETURN_LIMIT+1}`}`:'';
 return `<small class="dev-running-cost">${enzh(zh,'After completion: upkeep','完工后：每月维护费')} ${b.upkeep||0}¤${zh?'':' / month'}${income?` · ${enzh(zh,'gross treasury income','每月国库毛收入')} +${income}¤${zh?'':' / month'}`:''}${note}</small>`;
}
function constructionBudgetForecast(s,zh,r,b,check,current){
 if(!check.ok)return '';
 r.buildings.push(b.id);
 let projected;
 try{projected=nationalBudget(s,s.player).projectedNet}finally{r.buildings.pop()}
 const signed=value=>`${value>0?'+':''}${value}`;
 const remaining=s.factions[s.player].treasury-check.cost;
 const runway=projected<0?Math.ceil(remaining/-projected):null;
 return `<small class="dev-budget-preview">${enzh(zh,'If complete today, projected treasury / month','若今日建成，预计国库 / 月')}: ${signed(current)} → ${signed(projected)}¤${runway===null?'':` · ${enzh(zh,'After the construction fee, about','扣除建造费后，按此收支约')} ${runway}${enzh(zh,' months until funds run out','个月后国库耗尽')}`}. ${enzh(zh,'Actual completion takes time; war, taxes, trade and other projects can change the result.','实际建成需要时间；战事、税收、贸易和其他工程会改变结果。')}</small>`;
}
function removeIdeaLabel(s,zh){
  return s.factions[s.player].treasury>=5
    ?enzh(zh,'Remove · 5¤ / 2m','移除 · 5¤ / 2月')
    :enzh(zh,'Emergency repeal · 3m / 5 legitimacy','紧急撤销 · 3月 / 5合法性');
}
export function ideasPanel(s,lang){
  const zh=lang==='zh',d=development(s,s.player),e=activeEffects(s,s.player);
  const activeCount=Object.values(d.slots).flat().filter(Boolean).length;
  const activeList=effectsText(e,zh,true)||`<span class="dev-meta">${enzh(zh,'No active national effects yet.','尚无生效的国家加成。')}</span>`;
  const activeSummary=activeCount>3?`<details class="dev-active-summary"><summary>${enzh(zh,`Active effects · ${activeCount} ideas`,`已生效效果 · ${activeCount} 项理念`)}</summary><div class="dev-effects">${activeList}</div></details>`:`<div class="dev-effects">${activeList}</div>`;
  return `<div class="panel-heading"><span class="eyebrow">CONSILIA</span><h2>${enzh(zh,'National Ideas','国家理念')}</h2></div><p class="hint">${enzh(zh,'One starting slot in each of five categories. Only active ideas change the simulation. Adoption and replacement take months.','五类理念各有一个初始栏位。只有生效的理念改变模拟；装配与更换需要数月。')}</p>${d.adoption?`<p class="dev-status">${enzh(zh,'Policy transition','政策过渡')} · ${d.adoption.remaining} ${enzh(zh,'months','个月')}${d.adoption.pausedReason?` · ${enzh(zh,'Paused until local requirements recover','暂停，等待当地条件恢复')}: ${adoptionGateText(d.adoption.pausedReason,zh)}`:''} <button class="action" data-cancel-idea-adoption title="${enzh(zh,'The adoption fee is not refunded; any idea already in the slot remains active.','装配费用不退还；栏位中原有理念继续生效。')}">${enzh(zh,'Cancel transition','取消过渡')}</button></p>`:''}${activeSummary}${IDEA_CATEGORIES.map(category=>{const slots=d.slots[category.id],options=IDEAS.filter(i=>i.category===category.id),expansion=ideaSlotExpansionCheck(s,s.player,category.id);return `<section class="dev-category" data-idea-faction="${s.player}"><h3>${esc(category.name[zh?1:0])}</h3><div class="dev-slots">${[0,1,2].map(index=>{const id=slots[index],idea=IDEAS.find(i=>i.id===id);return `<div class="dev-slot ${index>=slots.length?'locked':''}"><small>${enzh(zh,'Slot','栏位')} ${index+1}</small><b>${index>=slots.length?enzh(zh,'Locked','未解锁'):idea?esc(idea.name[zh?1:0]):enzh(zh,'Empty','空')}</b>${idea?`<button data-remove-idea="${category.id}" data-slot="${index}" ${d.adoption?'disabled':''}>${removeIdeaLabel(s,zh)}</button>`:''}</div>`}).join('')}</div>${ideaExpansionControls(zh,d,category,slots,expansion)}${ideaLoadoutBrowser(s,zh,d,category,slots,options)}</section>`}).join('')}`+religionPanel(s,lang);
}
function constructionPanelBase(s,lang,r,extra=''){
  if(!r||r.owner!==s.player)return '';
  const zh=lang==='zh',d=development(s,s.player),local=localBuildingEffects(r),production=materialProduction(s,s.player),currentNet=nationalBudget(s,s.player).projectedNet,grainRouteOpen=grainTransferAccess(s,s.player).has(r.id);
  extra=constructionTreasuryNote(s,zh)+extra;
  if(!grainRouteOpen)extra=`<p class="dev-status">${zh?'本地未连通己方城市或港口；新建粮仓、仓库和军需仓不会从全国粮库自动入库，已有地方存粮也无法出库到全国。':'No friendly land route to a town or port: a new granary, warehouse or depot will not receive national food, and existing local grain cannot be withdrawn into the national pool.'}</p>`+extra;
  return `<section class="dev-construction"><div class="separator"></div><span class="eyebrow">AEDIFICIA</span><h3>${enzh(zh,'Material Construction','物质建造')}</h3><p class="hint">${enzh(zh,'Local terrain, knowledge, funds and materials determine availability.','可建项目取决于当地地形、知识、资金和材料。')}</p><p class="dev-meta">${enzh(zh,'Materials','材料')}: ${d.materials.stone} ${enzh(zh,'stone','石')} · ${d.materials.timber} ${enzh(zh,'timber','木')} · ${d.materials.metal} ${enzh(zh,'metal','金属')}</p><p class="dev-meta">${enzh(zh,'Monthly material collection (storage limit 100)','每月材料采集（库存上限100）')}: +${production.total.stone} ${enzh(zh,'stone','石材')} · +${production.total.timber} ${enzh(zh,'timber','木材')} · +${production.total.metal} ${enzh(zh,'metal','金属')}</p><p class="hint">${enzh(zh,'Hills supply stone; forests and mapped timber sites supply timber. Unworked collection is limited to 4 of each per month. Quarries and mines add their full output.','丘陵提供石材，森林及标注木材资源的地区提供木材；未经开采的全国自然采集每类每月最多4份。采石场和矿场的产量另计。')}</p>${local.localFoodCapacity?`<p class="dev-status">${enzh(zh,'Provincial grain reserve','地方粮仓储备')}: ${Math.max(0,Math.min(local.localFoodCapacity,Math.floor(Number(r.grainReserve)||0)))}/${local.localFoodCapacity} · ${grainReserveNote(zh,grainRouteOpen,r.buildings?.some(id=>id==='granary'||id==='supply-depot'))}</p>`:''}${r.construction?`<p class="dev-status">${enzh(zh,'Building','建造中')} ${esc(BUILDINGS.find(b=>b.id===r.construction.buildingId)?.name[zh?1:0]||r.construction.buildingId)} · ${r.construction.remaining}${enzh(zh,'m','月')}</p>`:''}<div class="dev-effects">${effectsText(local,zh,false,r.buildings?.includes("bridge")?"bridge":null)}</div>${extra}${BUILDINGS.map(b=>{const check=constructionCheck(s,s.player,r.id,b.id),done=r.buildings.includes(b.id);return `<div class="dev-build-row"><div><b>${esc(b.name[zh?1:0])}</b><small>${done?enzh(zh,'Built','已建成'):!check.ok?enzh(zh,check.reason==='labor'?'Unavailable: local population below 6,000':check.reason==='road'?'Unavailable: build a local road first':check.reason==='harvest'?'Unavailable: no local grain harvest':`Unavailable: ${check.reason}`,`不可建：${({technology:'缺少技术',terrain:'地形不适合',deposit:'缺少矿藏',labor:'当地劳力不足',queue:'队列占用或已建成',treasury:'国库不足',materials:'材料不足',coast:'需要海岸',water:'需要水源',settlement:'需要大型聚落',port:'需要港口',road:'需要当地已建道路',harvest:'当地没有粮食收成'})[check.reason]||check.reason}`):`${b.months}${enzh(zh,' months','个月')} · ${Object.entries(b.materials).map(([k,v])=>`${buildingMaterialNames[k]?.[zh?1:0]||k} ${v}`).join(zh?' · ':', ')}`}</small>${buildingRunningCost(b,zh,s)}${constructionBudgetForecast(s,zh,r,b,check,currentNet)}</div><button class="action" data-build="${b.id}" ${check.ok?'':'disabled'}>${enzh(zh,'Build','建造')} · ${check.cost||b.cost}¤</button></div>`}).join('')}</section>`;
}
// The examples are original campaign drafts. Only the final text goes into
// the existing construction order, so switching languages cannot rewrite it.
export function inscriptionModels(owner,lang){
  const zh=lang==='zh',t=(en,cn)=>enzh(zh,en,cn);
  const models=[];
  if(['senate','caesar'].includes(owner)){
    models.push({
      id:'works',label:t('Public works','公共工程'),text:'LVCIVS · MARCI · F · FACIVNDVM · COERAVIT',
      note:t('“Lucius, son of Marcus, had this made.” Substitute a patron of your choice. The formula follows the building inscription on the Pons Fabricius (62 BCE).','“马库斯之子卢基乌斯主持兴建。”可替换出资者姓名。措辞参考公元前62年的法布里奇奥桥营建铭文。'),
      source:'CIL VI 1305',url:'https://commons.wikimedia.org/wiki/File:Pons_Fabricius_Rome.jpg'
    },{
      id:'memory',label:t('Commemoration','纪念先人'),text:'FILII · MARCVM · PATREM · HONORAVERVNT',
      note:t('“His sons honour Marcus, their father.” The Scipio family tomb illustrates family commemoration. Its surviving eulogy is later than the sarcophagus.','“众子谨向父亲马库斯致敬。”西庇阿家族墓保留了纪念先人的实例，现存颂词晚于石棺本身。'),
      source:t('Vatican Museums · Scipio Barbatus','梵蒂冈博物馆 · 西庇阿·巴尔巴图斯'),url:MATERIALS.find(x=>x.id==='stone-inscription').source.url
    },{
      id:'altar',label:t('Altar restoration','修复祭坛'),text:'LVCIVS · PRAETOR · ARAM · DE · SENATI · SENTENTIA · RESTITVIT',
      note:t('“Lucius, the praetor, restored the altar by decree of the Senate.” This fictional draft follows the public dedication on a Roman altar dated roughly 90–80 BCE. The original names Calvinus and leaves the deity unspecified.','“裁判官卢基乌斯奉元老院决议修复此坛。”这段虚构文稿取材于约前90—80年的罗马祭坛。原铭记载的官员是卡尔维努斯，没有写明神祇的名字。'),
      source:'CIL I² 801',url:MATERIALS.find(x=>x.id==='stone-inscription').additionalSources.find(ref=>ref.title==='CIL I² 801').url
    });
  }else if(owner==='egypt'){
    models.push({
      id:'priests',label:t('Temple honours','神庙颂辞'),text:t('The priests assembled here honour the benefactors of this sanctuary.','祭司集会于此，向襄助本神庙者致敬。'),
      note:t('The Memphis decree of 196 BCE records priestly honours for Ptolemy V in three scripts. This draft leaves the recipient to you.','公元前196年的孟斐斯法令以三种文字记录祭司对托勒密五世的褒扬。这里的受颂者由你指定。'),
      source:t('British Museum · EA24, p. 43','大英博物馆 · EA24，第43页'),url:'https://www.britishmuseum.org/sites/default/files/2022-10/Hieroglyphs_unlocking_ancient_Egypt_large_print_guide_The_British_Museum_2.pdf#page=43'
    });
  }else if(['numidia','mauretania'].includes(owner)){
    models.push({
      id:'family',label:t('Family memorial','家族纪念'),text:t('In memory of our father, his children raised this stone.','众子女为纪念父亲，敬立此石。'),
      note:t('The bilingual dedication at Dougga offers a North African comparison. This draft does not reconstruct either ancient text.','北非杜加的双语铭文可供参照。这段拟文未尝试还原任何一种古代文字。'),
      source:t('Thugga · Bilingual inscription','杜加 · 双语铭文摹本'),url:'https://commons.wikimedia.org/wiki/File:Inscription_bilingue_de_Thugga.jpg'
    });
  }else if(owner==='armenia'){
    models.push({
      id:'boundary',label:t('Boundary marker','田界碑'),text:t('By order of the king this stone marks the boundary between the town and the estate.','奉王命立此石，以定城邑与田庄之界。'),
      note:t('Aramaic boundary stones bear the name of Artaxias I. This draft marks a fictional boundary and leaves the campaign borders unchanged.','阿拉米文界碑留有阿尔塔克西亚斯一世之名。拟文所指为虚构田界，不改变战役版图。'),
      source:t('History Museum of Armenia · Antiquity','亚美尼亚历史博物馆 · 古代展'),url:'https://historymuseum.am/en/exhibitions_type/armenia-4th-c-bc-3rd-c-ad/'
    });
  }else if(owner==='parthia'){
    models.push({
      id:'court',label:t('Royal homage','王廷礼赞'),text:t('Before the king stand the lords of the provinces, bearing the honours of their lands.','各地贵人列于王前，谨代表乡邦致敬。'),
      note:t('A relief at Bisotun shows four dignitaries honouring Mithridates II. This draft imagines a caption for a similar scene.','贝希斯敦的一处浮雕描绘四位显贵向米特里达梯二世致敬。此处为类似场面拟写题辞。'),
      source:t('Pascal Coste · Lower panel','帕斯卡尔·科斯特摹图 · 下部'),url:'https://commons.wikimedia.org/wiki/File:Behistun_by_Pascal_Coste.jpg'
    });
  }else if(owner==='galatia'){
    models.push({
      id:'letter',label:t('Sanctuary letter','圣所书信'),text:t('To the priest and the keepers of the sanctuary, greetings. Let our pledge of friendship stand.','致祭司及圣所守护者，敬问安好。愿友盟长存。'),
      note:t('Inscriptions from Pessinous record letters from Eumenes II to the priest Attis in the second century BCE. This draft borrows the letter form.','佩西努斯的铭文记录了公元前2世纪欧迈尼斯二世致祭司阿提斯的书信。拟文只借用书信体例。'),
      source:t('Oxford · Pessinous 6.91','牛津大学 · 佩西努斯 6.91'),url:'https://change.csad.ox.ac.uk/inscriptions/item/item-6.91'
    });
  }else if(owner==='bosporus'){
    models.push({
      id:'grain',label:t('Grain benefaction','赠粮颂辞'),text:t('May the city remember the generosity of those who supplied grain to its people.','愿城邦长念慷慨赠粮济民之人。'),
      note:t('An Athenian decree of 285/4 BCE honours Spartokos III for a gift of grain. It records the recipients’ perspective in Athens.','公元前285/284年的雅典法令褒奖斯帕尔托科斯三世赠粮之举，记录的是雅典受赠方的视角。'),
      source:t('Attic Inscriptions · IG II³ 1, 870','阿提卡铭文 · IG II³ 1, 870'),url:'https://atticinscriptions.com/inscription/IGII31/870'
    });
  }
  models.push({
    id:'civic',label:t('Community dedication','乡邦献辞'),text:t('The people of this town honour those who kept watch at its gates.','本城民众谨向守卫城门者致敬。'),
    note:t('A fictional dedication in the language of the game. Name the town and those you wish to honour.','游戏语言拟写的献辞，可加上城名及受颂者的姓名。')
  },{id:'custom',label:t('Free writing','自由撰写'),text:'',note:t('Write your own dedication.','请自拟铭文。')});
  return models;
}

export function openInscriptionEditor(button,lang,owner,onSubmit){
  const row=button.closest('.dev-build-row');
  if(!row||row.querySelector('.dev-inscription-editor'))return;
  const zh=lang==='zh';
  const form=document.createElement('form');
  form.className='dev-inscription-editor';
  form.innerHTML=`<label>${enzh(zh,'Draft the inscription','撰写石刻铭文')}<textarea maxlength="120" rows="3" required aria-label="${enzh(zh,'Inscription text','铭文正文')}" placeholder="${enzh(zh,'Write a civic dedication in a form suited to this culture and era.','写下符合本国文化与时代的公共纪念文字。')}"></textarea></label><p class="hint">${enzh(zh,'A civic dedication is part of this monument’s record. Avoid modern titles or claims about events that have not happened. Maximum 120 characters.','这段公共纪念文字会保存在石碑记录中。避免现代头衔或尚未发生的事件。最多120字。')}</p><blockquote class="dev-inscription" aria-live="polite"></blockquote><small class="dev-inscription-count">0 / 120</small><div class="dev-inscription-actions"><button class="action" type="submit">${enzh(zh,'Begin construction','开始建造')}</button><button class="action" type="button" data-inscription-cancel>${enzh(zh,'Cancel','取消')}</button></div>`;
  const input=form.querySelector('textarea'),preview=form.querySelector('blockquote'),count=form.querySelector('.dev-inscription-count');
  const models=inscriptionModels(owner,lang);
  const drafts=new Map(models.map(model=>[model.id,model.text]));
  const label=document.createElement('label'),select=document.createElement('select'),note=document.createElement('p');
  label.textContent=enzh(zh,'Inscription style · fictional drafts','铭文体例 · 游戏拟文');
  select.dataset.inscriptionStyle='';
  for(const model of models)select.add(new Option(model.label,model.id));
  note.className='dev-inscription-note';
  label.append(select);
  form.prepend(label,note);
  let current=models[0];
  const showDraft=()=>{
    input.value=drafts.get(current.id);
    note.textContent=current.note;
    if(current.url){
      const link=document.createElement('a');
      link.href=current.url;link.target='_blank';link.rel='noopener noreferrer';link.textContent=current.source;
      note.append(' ',link);
    }
    update();
  };
  select.onchange=()=>{
    drafts.set(current.id,input.value);
    current=models.find(model=>model.id===select.value);
    showDraft();
  };
  const update=()=>{preview.textContent=input.value.trim()||enzh(zh,'Your inscription will appear here.','铭文将在这里预览。');count.textContent=`${input.value.length} / 120`};
  input.addEventListener('input',update);showDraft();
  form.querySelector('[data-inscription-cancel]').onclick=()=>{row.classList.remove('editor-open');button.hidden=false;form.remove();button.focus()};
  form.onsubmit=event=>{event.preventDefault();const text=input.value.trim();if(!text){input.focus();return}onSubmit(text)};
  row.classList.add('editor-open');button.hidden=true;row.append(form);input.focus();
}
function purchaseRequestsHtml(s,zh,d){
 const rows=(d.purchaseRequests||[]).map(request=>{
  const item=(request.branch==='material'?MATERIALS:IDEAS).find(x=>x.id===request.id);
  const buyer=s.factions[request.buyer],recipient=s.development[request.buyer];if(!item||!buyer||!recipient)return '';
  const relation=s.relations[[s.player,request.buyer].sort().join(':')]??0;
  const war=s.wars.some(w=>w.includes(s.player)&&w.includes(request.buyer));
  const pending=recipient.trade.some(t=>t.branch===request.branch&&t.id===request.id)||recipient.research?.branch===request.branch&&recipient.research.id===request.id;
  const price=Math.max(12,Math.round(item.cost*.9));
  const eligible=!war&&relation>=15&&(!guardedKnowledge.has(item.id)||relation>=30)&&buyer.treasury>=price+knowledgeBuyerReserve(s,request.buyer)&&!pending&&!recipient[request.branch==='material'?'knownMaterial':'knownIdeas'].includes(item.id);
  return `<div class="dev-build-row"><div><b>${esc(item.name[zh?1:0])}</b><small>${factionLabel(request.buyer,zh)} · ${enzh(zh,'requests your knowledge','请求购买己方知识')} · ${Math.max(0,request.remaining)}${enzh(zh,'m left','个月后失效')}</small></div><button class="action" data-accept-purchase-buyer="${esc(request.buyer)}" data-purchase-branch="${esc(request.branch)}" data-purchase-id="${esc(request.id)}" ${eligible?'':'disabled'}>${enzh(zh,'Sell','出售')} · +${price}¤</button><button class="action" data-decline-purchase-buyer="${esc(request.buyer)}" data-purchase-branch="${esc(request.branch)}" data-purchase-id="${esc(request.id)}">${enzh(zh,'Decline','拒绝')}</button></div>`;
 }).join('');
 return rows?`<h4>${enzh(zh,'Requests to buy your knowledge','购买己方知识的请求')}</h4>${rows}`:'';
}
function exchangeRequestsHtml(s,zh,d){
 const rows=(d.exchangeRequests||[]).map(request=>{
  const partner=s.factions[request.partner],other=s.development[request.partner];if(!partner||!other)return '';
  const relation=s.relations[[s.player,request.partner].sort().join(':')]??0;
  const valid=!s.wars.some(w=>w.includes(s.player)&&w.includes(request.partner))&&relation>=20&&(!guardedKnowledge.has(request.offerId)&&!guardedKnowledge.has(request.wantId)||relation>=30)&&canFundKnowledgeExchange(s,s.player,request.partner)&&d[request.wantBranch==='material'?'knownMaterial':'knownIdeas'].includes(request.wantId)&&!d[request.offerBranch==='material'?'knownMaterial':'knownIdeas'].includes(request.offerId)&&other[request.offerBranch==='material'?'knownMaterial':'knownIdeas'].includes(request.offerId)&&!other[request.wantBranch==='material'?'knownMaterial':'knownIdeas'].includes(request.wantId)&&!d.trade.some(t=>t.branch===request.offerBranch&&t.id===request.offerId)&&!other.trade.some(t=>t.branch===request.wantBranch&&t.id===request.wantId)&&!(d.research?.branch===request.offerBranch&&d.research.id===request.offerId)&&!(other.research?.branch===request.wantBranch&&other.research.id===request.wantId);
  const attrs=`data-exchange-request-partner="${esc(request.partner)}" data-exchange-request-offer-branch="${esc(request.offerBranch)}" data-exchange-request-offer-id="${esc(request.offerId)}" data-exchange-request-want-branch="${esc(request.wantBranch)}" data-exchange-request-want-id="${esc(request.wantId)}"`;
  return `<div class="dev-build-row"><div><b>${factionLabel(request.partner,zh)} · ${enzh(zh,'Knowledge exchange','知识交换')}</b><small>${enzh(zh,'Receive','获得')} ${knowledgeLabel(request.offerBranch,request.offerId,zh)} · ${enzh(zh,'Give','提供')} ${knowledgeLabel(request.wantBranch,request.wantId,zh)} · ${Math.max(0,request.remaining)}${enzh(zh,'m left','个月后失效')}</small></div><button class="action" data-accept-exchange-request ${attrs} ${valid?'':'disabled'}>${enzh(zh,'Accept','接受')} · 8¤</button><button class="action" data-decline-exchange-request ${attrs}>${enzh(zh,'Decline','拒绝')}</button></div>`;
 }).join('');
 return rows?`<h4>${enzh(zh,'Knowledge exchange proposals','知识交换提议')}</h4>${rows}`:'';
}
function agreementRequestsHtml(s,zh,d){
 const rows=(d.agreementRequests||[]).map(request=>{
  const check=knowledgeAgreementCheck(s,s.player,request.partner);
  const date=campaignDate(request.sentYear,request.sentMonth,zh);
  return `<div class="dev-build-row"><div><b>${factionLabel(request.partner,zh)} · ${enzh(zh,'Knowledge-sharing proposal','知识共享提议')}</b><small>${enzh(zh,'Sent','发出于')} ${date} · ${request.remaining}${enzh(zh,'m left','个月后失效')} · ${enzh(zh,'each side pays 20 treasury on acceptance','接受时双方各付20国库')}</small></div><button class="action" data-accept-knowledge-agreement-request="${esc(request.partner)}" ${check.ok?'':'disabled'}>${enzh(zh,'Accept','接受')} · 20¤</button><button class="action" data-decline-knowledge-agreement-request="${esc(request.partner)}">${enzh(zh,'Decline','拒绝')}</button></div>`;
 }).join('');
 return rows?`<h4>${enzh(zh,'Proposed knowledge-sharing agreements','知识共享协定提议')}</h4>${rows}`:'';
}
function knowledgeAgreementsHtml(s,zh,partners){
 const active=s.knowledgeAgreements.filter(a=>a.a===s.player||a.b===s.player).map(a=>{
  const partner=a.a===s.player?a.b:a.a;
  return `<div class="dev-build-row"><div><b>${factionLabel(partner,zh)}</b><small>${enzh(zh,'Agreement active','协定生效中')} · ${a.remaining}${enzh(zh,'m left','个月剩余')} · ${a.next}${enzh(zh,'m to next exchange','个月后下次传递')}</small></div><button class="action" data-cancel-knowledge-agreement="${esc(partner)}">${enzh(zh,'End agreement','终止协定')}</button></div>`;
 }).join('');
 const available=partners.filter(([id])=>!s.knowledgeAgreements.some(a=>a.a===s.player&&a.b===id||a.a===id&&a.b===s.player)).map(([id])=>{
  const check=knowledgeAgreementCheck(s,s.player,id);
  return `<button class="action" data-negotiate-knowledge-agreement="${esc(id)}" ${check.ok?'':'disabled'}>${enzh(zh,'Negotiate with','与其缔结协定')} ${factionLabel(id,zh)} · 20¤ / 12${enzh(zh,'m','个月')}</button>`;
 }).join('');
 return `<h4>${enzh(zh,'Knowledge-sharing agreements','知识共享协定')}</h4><p class="hint">${enzh(zh,'Both sides pay 20 treasury and need relations of 45 or better plus knowledge each can share. Every three months, up to one nonstrategic invention from each side starts a two-month transfer. War or relations below 20 ends the agreement; adoption and construction still require separate action.','双方各付20国库，关系须至少45，且双方都有可分享的知识。每三个月，双方各有最多一项非战略性发明开始为期两个月的传递。战争或关系低于20会终止协定；理念装配与建筑建造仍须另行操作。')}</p>${active}${available}`;
}
const civilianKnowledgeRouteOpen=(s,partner)=>knowledgeTransitStatus(s,s.player,{seller:partner})==='open';
const civilianRouteNote=(s,partner,zh)=>civilianKnowledgeRouteOpen(s,partner)?'':` · ${enzh(zh,'No civilian route','民间通道中断')}`;
export function tradePanel(s,lang){
  const zh=lang==='zh',d=development(s,s.player),partners=Object.entries(s.development).filter(([id])=>id!==s.player&&s.regions.some(r=>r.owner===id));
  const offers=partners.flatMap(([id,other])=>['material','idea'].flatMap(branch=>other[branch==='material'?'knownMaterial':'knownIdeas'].filter(k=>!d[branch==='material'?'knownMaterial':'knownIdeas'].includes(k)).map(k=>({id,branch,item:(branch==='material'?MATERIALS:IDEAS).find(x=>x.id===k)})))).filter(x=>x.item);
  const ownOffers=(other)=>['material','idea'].flatMap(branch=>d[branch==='material'?'knownMaterial':'knownIdeas'].filter(k=>!other[branch==='material'?'knownMaterial':'knownIdeas'].includes(k)&&!other.trade.some(t=>t.branch===branch&&t.id===k)&&!(other.research?.branch===branch&&other.research.id===k)).map(id=>({branch,id,item:(branch==='material'?MATERIALS:IDEAS).find(x=>x.id===id)}))).filter(x=>x.item);
  const exchangeFunds=new Map(partners.map(([id])=>[id,canFundKnowledgeExchange(s,s.player,id)]));
  const reserves=new Map(partners.map(([buyer])=>[buyer,knowledgeBuyerReserve(s,buyer)]));
  const sales=partners.flatMap(([buyer,other])=>ownOffers(other).map(offer=>{const price=Math.max(12,Math.round(offer.item.cost*.9)),relation=s.relations[[s.player,buyer].sort().join(':')]??0,war=s.wars.some(w=>w.includes(s.player)&&w.includes(buyer)),reserve=reserves.get(buyer);return `<div class="dev-build-row"><div><b>${esc(offer.item.name[zh?1:0])}</b><small>${enzh(zh,'Sell to','售予')} ${factionLabel(buyer,zh)} · ${enzh(zh,'relations','关系')} ${relation}${civilianRouteNote(s,buyer,zh)}</small></div><button class="action" data-sell-buyer="${buyer}" data-sell-branch="${offer.branch}" data-sell-id="${offer.id}" ${war||!civilianKnowledgeRouteOpen(s,buyer)||relation<15||(guardedKnowledge.has(offer.id)&&relation<30)||other.research?.branch===offer.branch&&other.research.id===offer.id||other.trade.some(t=>t.branch===offer.branch&&t.id===offer.id)||s.factions[buyer].treasury<price+reserve?'disabled':''}>${enzh(zh,'Sell expertise','出售知识')} · +${price}¤</button></div>`})).join('');
  const visits=partners.map(([id])=>{const check=scholarVisitCheck(s,s.player,id),topics=scholarVisitTopics(s,s.player,id);return `<div class="dev-build-row"><div><b>${enzh(zh,'Instruction from','技术指导来自')} ${factionLabel(id,zh)}</b><small>${check.ok?`24¤ / ${check.travel}${enzh(zh,'m travel','个月行程')} + 6${enzh(zh,'m study','个月指导')}`:enzh(zh,'Unavailable under current conditions','当前条件下不可委托')}</small></div><label class="dev-trade-offer">${enzh(zh,'Subject','课题')} <select data-scholar-topic="${id}" ${topics.length?'':'disabled'}>${topics.map(({branch,item})=>`<option value="${branch}:${item.id}">${esc(item.name[zh?1:0])} · ${branch==='material'?enzh(zh,'Material','物质'):enzh(zh,'Idea','理念')}</option>`).join('')}</select></label><button class="action" data-invite-scholar="${id}" ${check.ok?'':'disabled'}>${enzh(zh,'Commission instruction','委托指导')}</button></div>`}).join('');
  const scholarRequests=d.scholarRequests.map(request=>{const check=scholarVisitCheck(s,request.host,s.player,request.branch,request.id,true);return `<div class="dev-build-row"><div><b>${enzh(zh,'Instruction request from','技术指导请求来自')} ${factionLabel(request.host,zh)}</b><small>${knowledgeLabel(request.branch,request.id,zh)} · ${request.remaining}${enzh(zh,'m to decide','个月内答复')} · ${enzh(zh,'Your court receives 10¤ if accepted','接受后本国获得10国库')}</small></div><button class="action" data-accept-scholar-host="${esc(request.host)}" data-scholar-branch="${esc(request.branch)}" data-scholar-id="${esc(request.id)}" ${check.ok?'':'disabled'}>${enzh(zh,'Accept','接受')}</button><button class="action" data-decline-scholar-host="${esc(request.host)}" data-scholar-branch="${esc(request.branch)}" data-scholar-id="${esc(request.id)}">${enzh(zh,'Decline','拒绝')}</button></div>`}).join('');
  const selectors=partners.map(([id,other])=>{const available=ownOffers(other);return available.length?`<label class="dev-trade-offer">${enzh(zh,'Offer to','向其提供')} ${factionLabel(id,zh)} <select data-exchange-offer="${id}">${available.map(x=>`<option value="${x.branch}:${x.id}">${esc(x.item.name[zh?1:0])}</option>`).join('')}</select></label>`:''}).join('');
  const incoming=d.offers.map(offer=>{const item=(offer.branch==='material'?MATERIALS:offer.branch==='idea'?IDEAS:[]).find(x=>x.id===offer.id);if(!item)return '';const price=Math.max(12,Math.round(item.cost*.9)),relation=s.relations[[s.player,offer.seller].sort().join(':')]??0,war=s.wars.some(w=>w.includes(s.player)&&w.includes(offer.seller)),pending=d.trade.some(t=>t.branch===offer.branch&&t.id===offer.id)||d.research?.branch===offer.branch&&d.research.id===offer.id,eligible=!war&&civilianKnowledgeRouteOpen(s,offer.seller)&&relation>=15&&(!guardedKnowledge.has(offer.id)||relation>=30)&&s.factions[s.player].treasury>=price&&!pending&&!d[offer.branch==='material'?'knownMaterial':'knownIdeas'].includes(offer.id);return `<div class="dev-build-row"><div><b>${esc(item.name[zh?1:0])}</b><small>${factionLabel(offer.seller,zh)} · ${Math.max(0,Number(offer.remaining)||0)}${enzh(zh,'m left','个月后失效')} · ${price}¤${civilianRouteNote(s,offer.seller,zh)}</small></div><button class="action" data-accept-offer-seller="${esc(offer.seller)}" data-offer-branch="${esc(offer.branch)}" data-offer-id="${esc(offer.id)}" ${eligible?'':'disabled'}>${enzh(zh,'Accept','接受')}</button><button class="action" data-decline-offer-seller="${esc(offer.seller)}" data-offer-branch="${esc(offer.branch)}" data-offer-id="${esc(offer.id)}">${enzh(zh,'Decline','拒绝')}</button></div>`}).join('');
  return `<section class="dev-category"><h3>${enzh(zh,'Knowledge & Innovation Trade','知识与发明交易')}</h3>${knowledgeAgreementsHtml(s,zh,partners)}${agreementRequestsHtml(s,zh,d)}${incoming}${purchaseRequestsHtml(s,zh,d)}${exchangeRequestsHtml(s,zh,d)}<p class="hint">${enzh(zh,'Both parties pay 8¤. A court at war may refuse if the fee would consume its military reserve.','双方各付 8 金。交战中的对方若需动用军费储备，会拒绝交换。')}</p><p class="hint">${enzh(zh,'Peacetime trade needs nonnegative relations and treasury. Purchases are scheduled for two months, or three at a neutral court’s higher price; exchanges take three. A closed route pauses delivery. Material knowledge does not build anything; foreign ideas still require adoption.','和平交易需要非负外交关系与国库；购买知识通常计划两个月后送达；关系仅为中立时需支付更高价格、等待三个月。交换需三个月，路线中断会暂停传递。技术不自动建造，外国理念仍需装配。')}</p>${inTransitHtml(s,d,zh)}${offers.map(x=>{const relation=s.relations[[s.player,x.id].sort().join(':')]||0,war=s.wars.some(w=>w.includes(s.player)&&w.includes(x.id)),terms=knowledgePurchaseTerms(x.item,relation),price=terms.price,pending=d.trade.some(t=>t.id===x.item.id&&t.branch===x.branch)||d.research?.branch===x.branch&&d.research.id===x.item.id;return `<div class="dev-build-row"><div><b>${esc(x.item.name[zh?1:0])}</b><small>${factionLabel(x.id,zh)} · ${x.branch==='material'?enzh(zh,'Material','物质'):enzh(zh,'Idea','理念')} · ${enzh(zh,'relations','关系')} ${relation}${civilianRouteNote(s,x.id,zh)}</small></div><button class="action" data-trade-seller="${x.id}" data-trade-branch="${x.branch}" data-trade-id="${x.item.id}" ${war||!civilianKnowledgeRouteOpen(s,x.id)||relation<0||(guardedKnowledge.has(x.item.id)&&relation<30)||pending||s.factions[s.player].treasury<price?'disabled':''}>${enzh(zh,terms.negotiated?'Negotiated purchase':'Purchase',terms.negotiated?'议价购入':'购入')} · ${price}¤ / ${terms.months}${enzh(zh,'m','月')}</button>${ownOffers(s.development[x.id]).length?`<button class='action' data-exchange-partner='${x.id}' data-exchange-branch='${x.branch}' data-exchange-id='${x.item.id}' ${war||!civilianKnowledgeRouteOpen(s,x.id)||relation<20||pending||!exchangeFunds.get(x.id)?'disabled':''}>${enzh(zh,'Exchange','交换')} · 8¤ / 3${enzh(zh,'m','月')}</button>`:''}</div>`}).join('')||`<p class="hint">${enzh(zh,'No eligible offers currently available.','目前没有可交易的知识。')}</p>`}<h4>${enzh(zh,'Offer your knowledge','提供己方知识')}</h4>${selectors}<h4>${enzh(zh,'Visiting scholars','来访学者')}</h4><p class="hint">${enzh(zh,'Choose a subject actually known to another court. That court may refuse; if it agrees, a civilian delegation follows a dated route before six months of guidance. War or a closed route can end the visit. Guidance helps research but grants no knowledge or building.','从其他王廷确实掌握的知识中选定课题。对方可以拒绝；同意后，民间技术代表沿可通行路线前来，抵达后指导六个月。战争或路线中断会终止访问。指导有助于研究，但不直接授予知识或建筑。')}</p>${scholarRequests}${visitingScholarStatus(d,zh,s)}${visits}<h4>${enzh(zh,'Sell expertise','出售知识')}</h4>${sales}</section>`;
}
export function developmentPanel(s,lang,branch){
  const zh=lang==='zh';
  const reference=branch==='material'?`<details class="dev-reference"><summary>${enzh(zh,'Building reference · costs and effects','建筑图鉴 · 费用与效果')}</summary>${BUILDINGS.map(b=>{const invention=MATERIALS.find(x=>x.id===b.tech);return `<article data-building-reference="${esc(b.id)}"><div class="dev-reference-heading"><span class="dev-reference-art" aria-hidden="true">${buildingIllustration(b)}</span><div><b>${esc(b.name[zh?1:0])}</b><small>${esc(b.name[zh?0:1])} · ${b.cost}¤ · ${b.months}${enzh(zh,' months','个月')} · ${enzh(zh,'upkeep','维护')} ${b.upkeep}¤</small></div></div><p>${esc((b.context||invention.context)[zh?1:0])}</p><div class="dev-effects">${effectsText(b.effects,zh,false,b.id)}</div>${sourceLink(b.source?b:invention,zh,true)}</article>`}).join('')}</details>`:'';
  return `<div class="dev-zoom"><span>${zh?'后续阶段':'LATER STAGES'}</span><button data-tree-pan="left" aria-label="${zh?'查看前一阶段':'Show earlier stages'}">←</button><button data-tree-pan="right" aria-label="${zh?'查看后一阶段':'Show later stages'}">→</button><span>${zh?'缩放':'ZOOM'}</span><button data-tree-zoom="out" aria-label="${zh?'缩小':'Zoom out'}">−</button><button data-tree-zoom="in" aria-label="${zh?'放大':'Zoom in'}">+</button></div>`+developmentPanelContent(s,lang,branch)+figurePanel(s,zh)+reference;
}
let linkResizeObserver,treeNavScrollAbort;
export function bindDevelopmentTreeNavigation(root,lang='en'){
 const tree=root.querySelector('.dev-tree');if(!tree)return;
 root.querySelector('.dev-lane-nav')?.remove();
 const inspector=tree.closest('.inspector, .selection'),nav=document.createElement('nav');
 const compact=()=>window.matchMedia('(max-width:700px)').matches;
 const tiers=[...tree.querySelectorAll('.dev-tree-tier')];
 for(const card of tree.querySelectorAll('[data-tech-node]')){
  const action=card.querySelector('[data-research]'),status=card.querySelector('.dev-node-status');
  if(action&&status){const label=action.textContent.trim();status.textContent=action.disabled&&/^(Research|研究)/.test(label)?`${lang==='zh'?'暂不可研究':'Currently unavailable'} · ${label}`:label;status.classList.toggle('unavailable',action.disabled)}
 }
 nav.className='dev-lane-nav';nav.setAttribute('aria-label',lang==='zh'?'研究分支':'Research branches');
 for(const lane of tree.querySelectorAll('.dev-tree-lane')){
  const button=document.createElement('button');button.type='button';button.dataset.devJump=lane.dataset.devLane;
  button.textContent=lane.querySelector('h3').textContent;
  button.onclick=()=>{inspector.scrollTop+=lane.getBoundingClientRect().top-inspector.getBoundingClientRect().top-nav.getBoundingClientRect().height-12;tree.scrollLeft=0;update()};
  nav.append(button);
 }
 tree.before(nav);
 tree.addEventListener('click',event=>{
  const toggle=event.target.closest('.dev-node-toggle');
  if(toggle&&compact()){
   const card=toggle.closest('[data-tech-node]'),open=!card.classList.contains('dev-node-open');
   for(const other of tree.querySelectorAll('.dev-node-open')){other.classList.remove('dev-node-open');other.querySelector('.dev-node-toggle')?.setAttribute('aria-expanded','false')}
   card.classList.toggle('dev-node-open',open);toggle.setAttribute('aria-expanded',String(open));refresh();return;
  }
  const link=event.target.closest('.dev-prereq-link');if(!link)return;
  const target=tree.querySelector(link.getAttribute('href'));if(!target)return;
  event.preventDefault();
  if(compact()){target.classList.add('dev-node-open');target.querySelector('.dev-node-toggle')?.setAttribute('aria-expanded','true')}
  inspector.scrollTop+=target.getBoundingClientRect().top-nav.getBoundingClientRect().bottom-10;
  if(compact()){target.tabIndex=-1;target.focus({preventScroll:true});update();refresh();return}
  const steps=target.closest('.dev-tree-steps'),maxLaneScroll=Math.max(0,steps.scrollWidth-tree.clientWidth);
  const left=target.getBoundingClientRect().left-tree.getBoundingClientRect().left,right=target.getBoundingClientRect().right-tree.getBoundingClientRect().left;
  let desired=tree.scrollLeft;
  if(left<12)desired+=left-12;
  else if(right>tree.clientWidth-12)desired+=right-tree.clientWidth+12;
  tree.scrollLeft=Math.max(0,Math.min(maxLaneScroll,desired));
  target.tabIndex=-1;target.focus({preventScroll:true});update();
 });
 const previous=root.querySelector('[data-tree-pan="left"]'),next=root.querySelector('[data-tree-pan="right"]');
 const stageIndex=()=>tiers.findLastIndex(tier=>tier.getBoundingClientRect().top<=nav.getBoundingClientRect().bottom+24);
 const update=()=>{
  if(compact()){const index=stageIndex();previous.disabled=index<=0;next.disabled=index>=tiers.length-1;return}
  previous.disabled=tree.scrollLeft<=1;next.disabled=tree.scrollLeft+tree.clientWidth>=tree.scrollWidth-1;
 };
 const panStage=direction=>{const index=stageIndex(),target=tiers[Math.max(0,Math.min(tiers.length-1,index+direction))];if(target)inspector.scrollTop+=target.getBoundingClientRect().top-nav.getBoundingClientRect().bottom-10;update()};
 previous.onclick=()=>{if(compact())panStage(-1);else tree.scrollLeft-=Math.max(240,tree.clientWidth*.8)};
 next.onclick=()=>{if(compact())panStage(1);else tree.scrollLeft+=Math.max(240,tree.clientWidth*.8)};
 const drawLinks=()=>{for(const steps of tree.querySelectorAll('.dev-tree-steps')){
  const svg=steps.querySelector('.dev-tree-links'),cards=new Map([...steps.querySelectorAll('[data-tech-node]')].map(card=>[card.dataset.techNode,card]));
  const bounds=steps.getBoundingClientRect(),scale=bounds.width/(steps.offsetWidth||bounds.width)||1,width=steps.scrollWidth,height=steps.scrollHeight;
  svg.setAttribute('viewBox',`0 0 ${width} ${height}`);svg.setAttribute('width',width);svg.setAttribute('height',height);
  const lines=[];for(const child of cards.values())for(const id of (child.dataset.prerequisites||'').split(' ').filter(Boolean)){
   const parent=cards.get(id);if(!parent)continue;
   const a=parent.getBoundingClientRect(),b=child.getBoundingClientRect(),x1=(a.right-bounds.left)/scale,y1=(a.top+a.height/2-bounds.top)/scale,x2=(b.left-bounds.left)/scale,y2=(b.top+b.height/2-bounds.top)/scale,bend=Math.max(20,(x2-x1)*.45);
   const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d',`M ${x1} ${y1} C ${x1+bend} ${y1}, ${x2-bend} ${y2}, ${x2} ${y2}`);path.dataset.from=id;path.dataset.to=child.dataset.techNode;lines.push(path);
  }
  svg.replaceChildren(...lines);
 }};
 let scheduled=false;const refresh=()=>{if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;if(tree.isConnected)drawLinks()})};
 linkResizeObserver?.disconnect();linkResizeObserver=new ResizeObserver(refresh);
 for(const steps of tree.querySelectorAll('.dev-tree-steps')){linkResizeObserver.observe(steps);for(const card of steps.querySelectorAll('[data-tech-node]'))linkResizeObserver.observe(card)}
 const focusLink=id=>{tree.classList.toggle('dev-link-focused',!!id);for(const path of tree.querySelectorAll('.dev-tree-links path'))path.classList.toggle('emphasis',!!id&&(path.dataset.from===id||path.dataset.to===id))};
 tree.addEventListener('pointerover',event=>{const card=event.target.closest('[data-tech-node]');if(card)focusLink(card.dataset.techNode)});
 tree.addEventListener('pointerout',event=>{if(!event.relatedTarget?.closest?.('[data-tech-node]'))focusLink(null)});
 tree.addEventListener('focusin',event=>{const card=event.target.closest('[data-tech-node]');if(card)focusLink(card.dataset.techNode)});
 tree.addEventListener('focusout',event=>{if(!event.relatedTarget?.closest?.('[data-tech-node]'))focusLink(null)});
 tree.addEventListener('scroll',update,{passive:true});update();refresh();
 treeNavScrollAbort?.abort();treeNavScrollAbort=new AbortController();
 inspector.addEventListener('scroll',update,{passive:true,signal:treeNavScrollAbort.signal});
 const hint=root.querySelector('.segmented + .hint'),wideHint=hint?.textContent;
 const updateHint=()=>{if(hint)hint.textContent=compact()?(lang==='zh'?'点开节点查看前置、效果、史料和研究命令。阶段箭头可切换节点。研究花费国库和时间；建筑仍需建造，理念仍需装配。':'Tap a node for prerequisites, effects, sources and the research order. Stage arrows move through the tree. Research costs treasury and time; buildings and ideas need separate action.'):wideHint};
 updateHint();window.addEventListener('resize',updateHint,{signal:treeNavScrollAbort.signal});
}
export function constructionPanel(s,lang,r){
  const zh=lang==='zh';
  const inscriptions=(r?.inscriptions||[]).map(record=>`<blockquote class="dev-inscription">${esc(record.text)}<small>${campaignDate(record.year,record.month,zh)}</small></blockquote>`).join('');
  if(!r||r.owner!==s.player)return '';
  const d=development(s,s.player);
  const purchases=`<div class="dev-material-buy"><p>${enzh(zh,'Acquire construction materials from merchants','向商人采购建筑材料')}</p>${[['stone','石材',10],['timber','木材',10],['metal','金属',20]].map(([kind,label,cost])=>`<button data-buy-material="${kind}" ${s.factions[s.player].treasury<cost||d.materials[kind]>=100?'disabled':''}>${enzh(zh,kind,label)} +5 · ${cost}¤</button>`).join('')}</div>`;
  const mineKnown=d.knownMaterial.includes('metal-extraction'),mineSite=['hills','forest'].includes(r.terrain)&&mineDepositAvailable(s,r);
  const mineNote=(r.buildings.includes('mine')||mineKnown&&mineSite)?`<p class="dev-status">${enzh(zh,'Mine labor','矿场劳力')}: ${Number.isFinite(r.population)?r.population.toLocaleString():enzh(zh,'unrecorded','未记录')} · ${r.buildings.includes('mine')?`${enzh(zh,'current metal output','当前金属产量')} ${mineMetalOutput(r)}/${enzh(zh,'month','月')} · `:''}${enzh(zh,'6,000 people for full output; 3,000–5,999 for half output. Maintenance continues even if production stops.','人口达到6,000时满产；3,000–5,999时产量减半。停产时仍需维护。')}</p>`:'';
  const mineHistoryNote=r.id==='t099'&&(r.buildings.includes('mine')||mineSite)?`<p class="dev-status">${enzh(zh,'Historical uncertainty: this mine represents possible extraction in the wider Arzanene region. An operating mine at Tigranocerta in 49 BCE is not established.','史料存疑：此矿场代表阿尔扎尼尼地区可能的采矿活动；尚无证据证实前49年的提格拉诺刻尔塔有运营中的矿场。')}</p>`:'';
  const millNote=r.buildings.includes('grain-mill')?`<p class="dev-status">${enzh(zh,'Grain mill output','磨坊粮食产量')}: ${grainMillFoodOutput(r)}/${enzh(zh,'month','月')} · ${enzh(zh,'At most 2, limited by this territory’s current harvest. Upkeep continues if the harvest fails.','最多每月2粮，受此地当前收成限制。歉收停产时仍需维护。')}</p>`:'';
  const capacityNote=s.grandMap&&r.terrain==='urban'?`<p class="dev-status">${enzh(zh,'Urban residents / capacity','城市居民／容量')}: ${Math.round(r.population||0).toLocaleString()}/${urbanCapacity(r).toLocaleString()} · ${enzh(zh,'Growth and arrivals stop at capacity; existing residents are never removed by this limit.','达到容量后停止增长和迁入；此上限不会驱逐已有居民。')}</p>`:'';
  const monumentNote=r.buildings.includes('monument')&&r.monumentPatron&&r.monumentPatron!==r.owner?`<p class="dev-status">${enzh(zh,'Rival dedication by','敌对铭文原属')} ${factionLabel(r.monumentPatron,zh)} · ${enzh(zh,'This monument gives the current ruler no legitimacy; local dissent and upkeep remain.','这座石碑不再赋予现任统治者合法性；地方不满和维护费仍在。')}</p>`:'';
  const seaCount=s.grandMap&&r.port?grandSeaDestinations(r.id).length:0;
  const crossingNote=s.grandMap&&r.port?`<p class="dev-status">${seaCount?enzh(zh,`Army sea crossings from this port: ${seaCount} mapped destination${seaCount===1?'':'s'}. A ready transport fleet and a legal destination are still required.`,`本港可供军队渡海的目的港：${seaCount}处。仍需可用运输舰队及合法目的地。`):enzh(zh,'No army sea crossing departs from this harbor. Fleet and merchant orders remain available.','本港无法让军队渡海；舰队和商船命令仍可使用。')}</p>`:'';
  return constructionPanelBase(s,lang,r,capacityNote+monumentNote+mineNote+mineHistoryNote+millNote+crossingNote)+purchases+(inscriptions?`<section class="dev-inscriptions"><h3>${zh?'石刻铭文':'Stone inscriptions'}</h3>${inscriptions}</section>`:'');
}
