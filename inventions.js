// Campaign abstractions of documented ancient practices, not claims of first invention in 49 BCE.
// Research unlocks a local project; only completed buildings affect the simulation.
import {campaignPlanner} from './front.js';
import {ROUTES} from './data.js?v=world-main-merge-1';
import {terrainFor,marchNeighbors} from './march-geography.js';
import {specialistBonus} from './civilization.js';
import {initializeMarkets} from './trade-markets.js?v=world-main-merge-1';

const pair=(a,b)=>[a,b].sort().join(':');
const sum=(items,key)=>items.reduce((n,x)=>n+(x[key]||0),0);
const url={engineering:'https://www.metmuseum.org/-/media/files/learn/for-educators/publications-for-educators/roman.pdf',roads:'https://whc.unesco.org/en/list/1708',water:'https://www.worldhistory.org/Roman_Aqueduct/',port:'https://www.worldhistory.org/article/2041/roman-ports/',army:'https://assets.cambridge.org/97805218/82699/excerpt/9780521882699_excerpt.pdf',mill:'https://www.worldhistory.org/article/907/roman-mills/',law:'https://www.cambridge.org/core/books/cambridge-companion-to-the-roman-republic/power-and-process-under-the-republican-constitution/72F9A38F210BBF2B5FD9D7EF6AC59DBB',tax:'https://www.cambridge.org/core/journals/social-science-history/article/abs/perils-of-privatization/ED0CC74ECD0C79B068BB3CE233932B04',culture:'https://www.cambridge.org/core/journals/greece-and-rome/article/abs/roman-education-in-the-late-republic-and-early-empire/DE44732153A1D79F555EB7AD58856237',quarry:'https://whc.unesco.org/en/tentativelists/5004/',market:'https://resources.metmuseum.org/resources/metpublications/pdf/Roman_Art_A_Resource_for_Educators.pdf',archive:'https://www.metmuseum.org/essays/intellectual-pursuits-of-the-hellenistic-age',baths:'https://pompeiisites.org/en/excavations-plan-en/stabian-baths-and-republican-baths/'};
// The different engravings are generated from distinct, subject-specific silhouettes.
const drawings={dams:'M8 38h48M14 35l5-17h26l5 17M27 18V9h10v9M4 46q8-5 16 0t16 0t16 0',water:'M8 43h48M12 34h40M16 34V18h32v16M22 18V9h8v9M36 18V9h8v9',irrigation:'M7 12h50M13 12v30m15-30v30m15-30v30m15-30v30M6 42h50M9 32q4-6 8 0t8 0t8 0t8 0t8 0',sewers:'M7 17h50M10 17v27h44V17M18 42V29q14-18 28 0v13M8 48h48',inscriptions:'M17 48V15h30v33M11 15h42M24 23h16m-16 7h16m-16 7h12',barracks:'M7 44h50M11 44V26l20-17 21 17v18M20 44V30h10v14m8 0V30h8v14',mines:'M8 48h48M12 42l11-23 8 8 7-18 14 33M19 38l18-18m-12 2 18 18',roads:'M6 46l15-37h22l15 37M24 9l-7 37m23-37 7 37M9 38h47M14 27h37',bridges:'M4 43h56M9 43V28h46v15M9 28q10 0 10 15m0 0q10-25 20 0m0 0q8-15 16-15M8 25h48',granaries:'M8 46h48M12 46V20l20-11 20 11v26M20 25h24M20 32h24M20 39h24',ports:'M5 44h54M12 37h40M16 37l5-18h22l5 18M32 19V6m0 4 12 9H32M7 49q8-4 16 0t16 0t16 0',shipyards:'M7 37q24 23 50 0H7M16 36V14h30v22M31 14V5m0 3 15 6H31M11 47h42',metalworking:'M6 41h52M11 25h42l-7 16H18l-7-16M17 25l5-11h21l4 11M32 14V5M23 48h18',siege:'M8 46h48M16 44V26h27v18M23 26l7-16h11l9 19M31 10l19 19M10 25l15 7',warehouses:'M8 48h48M11 48V17h42v31M7 17l25-10 25 10M20 25h10v10H20zm15 0h10v10H35zM27 48V39h11v9'};
// A culture-neutral enclosure silhouette avoids presenting one tradition's
// temple architecture as the form used by every 49 BCE community.
drawings.ritual_precinct='M8 47h48M12 42V15h40v27M12 20h40M22 42V29h20v13M28 29v-9h8v9M17 14l15-8 15 8';
drawings.quarries='M7 46h50M9 38l8-17h13l7-11 18 28M15 39h32M29 17l9 20M43 23l-8 15';
drawings.market_halls='M6 45h52M10 43V20h44v23M7 20l25-13 25 13M17 26h9v17m12-17h9v17M28 31h8';
drawings.archives='M8 46h48M12 45V14h40v31M18 21h8v18h-8zm13 0h8v18h-8zm13 0h4v18h-4zM10 14l22-8 22 8';
drawings.baths='M7 44h50M12 39q20 10 40 0M14 30h36M18 28V17h28v11M24 18V9m8 8V8m8 9V9';
drawings.civic_offices='M7 46h50M12 44V20h40v24M9 20l23-12 23 12M20 27h8v17m8-17h8v17M17 22h30';
drawings.fortifications='M6 46h52M11 45V18h8v-7h8v7h10v-7h8v7h8v27M18 45V29h28v16M27 45V34h10v11';
drawings.training_fields='M7 46h50M12 38h40M15 37V16h34v21M23 37V22m18 15V22M30 24l4 6m-4 0 4-6';
const STONE_REQUIREMENTS={dams:2,water:1,sewers:1,inscriptions:1,roads:1,bridges:2,granaries:1,ports:2,warehouses:1,ritual_precinct:1,market_halls:1,archives:1,baths:2,civic_offices:1,fortifications:2};
const TIMBER_REQUIREMENTS={dams:2,barracks:2,mines:1,bridges:2,granaries:1,ports:2,shipyards:2,siege:2,warehouses:1,ritual_precinct:1,quarries:1,market_halls:1,archives:1,baths:1,civic_offices:1,fortifications:2,training_fields:1};
const IRON_REQUIREMENTS={metalworking:1,shipyards:1,siege:1};
const localMaterial=(s,regionId,good)=>s.markets?.regions?.[regionId]?.goods?.[good]??initializeMarkets(s).regions[regionId].goods[good];
const material=(id,en,zh,descEn,descZh,cost,duration,prereq,effect,source,site='any')=>({id,branch:'material',name:[en,zh],description:[descEn,descZh],cost,duration,prereq,effect,source,image:`data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 56"><rect width="64" height="56" fill="#25352f"/><path d="${drawings[id]}" fill="none" stroke="#d7bb7d" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`)}`,site,buildCost:Math.max(12,Math.round(cost*.7)),buildTime:Math.max(2,Math.round(duration*.7)),stoneCost:STONE_REQUIREMENTS[id]||0,timberCost:TIMBER_REQUIREMENTS[id]||0,ironCost:IRON_REQUIREMENTS[id]||0});
export const MATERIALS=[
 material('dams','Water-retaining works','蓄水工程','Adapt existing earthen and stone water controls to local storage.','改进已有土石水利设施，增加当地蓄水。',25,5,['water'],{food:2,upkeep:1},url.engineering,'dry'),
 material('water','Water distribution','供水网络','Extend established conduits and cisterns; aqueducts predate this campaign.','扩建已有水渠与蓄水池；渡槽并非此时新发明。',18,4,[],{food:1,loyalty:1},url.water),
 material('irrigation','Field irrigation','农田灌溉','Adapt canals and channels to local farmland.','因地修整渠道，为农田供水。',21,4,['water'],{food:2,upkeep:1},url.engineering,'farm'),
 material('sewers','Drainage improvements','排水设施改良','Extend existing urban drains; Rome had sewers long before 49 BCE.','扩建既有城市排水系统；罗马的下水道早于前49年。',18,4,['water'],{loyalty:2,upkeep:1},url.engineering,'urban'),
 material('inscriptions','Public stone inscriptions','公共石刻','Commission durable public records and decrees.','刻写并公开法令与纪事。',15,3,[],{loyalty:1,upkeep:1},url.engineering),
 material('ritual_precinct','Local ritual precinct (game reconstruction)','地方祭仪场所（游戏复原）','Maintain a shared local ceremonial space; its form follows the community rather than a universal temple design.','维护当地共用的祭仪场所；形制依社群而异，并非统一神庙样式。',20,4,[],{satisfaction:1,faith:1,upkeep:1},'https://www.metmuseum.org/essays/eastern-religions-in-the-roman-world'),
 material('barracks','Barracks improvement','兵营改良','Expand existing garrison quarters and training grounds.','扩建现有驻军营舍与操练场。',21,4,[],{recruit:1,upkeep:1},url.army),
 material('training_fields','Local training field','地方训练场','Provide an established assembly and drill ground; newly formed troops complete training one month sooner.','整备既有集结与操练场地；新编军队的训练期缩短一个月。',22,4,['barracks'],{recruit:1,training:1,upkeep:1},url.army),
 material('fortifications','Theater fortification works','战区防御工事','Strengthen existing local walls and earthworks; a completed project raises the recorded defense level by one.','加固当地城墙及土垒；工程完工后战区防御等级提高一级。',25,5,['barracks'],{fort:1,upkeep:2},url.army),
 material('mines','Mine organization','矿场整顿','Organize extraction in suitable hill country.','在适宜丘陵整顿采矿生产。',24,5,['metalworking'],{tax:3,upkeep:1},url.engineering,'hills'),
 material('quarries','Stone quarry works','石料采场','Improve extraction only where local stone is already attested by the campaign market.','仅在战役市场已有石材产出的地区整顿采石。',20,4,[],{stoneProduction:1,tax:1,upkeep:1},url.quarry,'stone'),
 material('roads','Road maintenance network','道路维护体系','Improve already established roads and relay maintenance.','整修已存在的道路并组织接力维护。',18,4,[],{tax:1,march:1,upkeep:1},url.roads),
 material('bridges','Bridge works','桥梁工程','Repair and extend crossings along established routes.','修复并扩建既有路线上的桥梁。',22,4,['roads'],{tax:1,march:1,upkeep:1},url.engineering,'river'),
 material('granaries','Granary network','粮仓网络','Build managed stores to reduce supply losses.','建立管理有序的粮仓以减少补给损耗。',22,4,[],{food:2,supply:2,upkeep:1},url.engineering),
 material('market_halls','Market stalls and shelter','市集摊棚','Improve existing local exchange and covered storage without implying an imperial-era market complex.','改善既有地方交易及遮棚储货，并非帝国时代的大型市场建筑。',19,4,[],{tax:1,storage:20,upkeep:1},url.market,'urban'),
 material('archives','Scholarly collection','典籍收藏所','Maintain a local collection of manuscripts for recorded study, inspired by Hellenistic scholarship.','维护供研习的地方典籍收藏，借鉴希腊化时代的学术传统。',23,5,[],{research:1,upkeep:1},url.archive,'urban'),
 material('baths','Public bathing facilities','公共浴场设施','Extend modest Republican-period bathing spaces and water maintenance.','扩建符合共和国时代的浴场与供水维护设施。',24,5,['water'],{satisfaction:2,upkeep:2},url.baths,'urban'),
 material('civic_offices','Civic record office','公民政务馆','Provide space for local records and tax administration in an established urban center.','在已有城市中心设置地方档案与税务办公场所。',20,4,[],{tax:1,loyalty:1,upkeep:1},url.market,'urban'),
 material('ports','Harbor improvement','港口改良','Improve existing Mediterranean harbor facilities.','改进地中海既有港口设施。',26,5,['roads'],{tax:2,supply:1,upkeep:1},url.port,'coast'),
 material('shipyards','Shipyard expansion','船坞扩建','Expand ship repair and fitting at a harbor.','在港口扩建船只维修与装配设施。',29,6,['ports','metalworking'],{tax:2,upkeep:2},url.port,'coast'),
 material('metalworking','Metalworking refinement','金属加工改良','Spread existing forging and toolmaking practice.','推广已有锻造与制工具艺。',21,4,[],{tax:1,battle:1,upkeep:1},url.mill),
 material('siege','Siege workshops','攻城工坊','Improve established artillery and field engineering.','改进已有投射器械与野战工程。',29,6,['barracks','metalworking'],{siege:1,upkeep:2},url.army),
 material('warehouses','Supply warehouses','军需仓库','Store equipment and provisions near campaign routes.','沿战役路线储存装备和粮秣。',19,4,['granaries'],{food:1,supply:2,upkeep:1},url.engineering)
];
export const CATEGORIES=[['military','Military & Training','军事与训练'],['government','Government & Law','政治与法律'],['diplomacy','Diplomacy & Intelligence','外交与情报'],['economy','Economy & Society','经济与社会'],['culture','Education, Culture & Belief','教育、文化与信仰']];
const idea=(id,category,en,zh,benefit,drawback,mods,cost=18,duration=4,prereq=[],source=url.law)=>({id,category,branch:'idea',name:[en,zh],benefit,drawback,mods,cost,duration,prereq,source});
export const IDEAS=[
 idea('gc_civic_compromise','government','Civic compromise','公民妥协',['Public movement growth −10%','公开运动增长−10%'],['Costs a government idea slot','占用政治理念槽位'],{},18,4),
 idea('gc_oversight','government','Institutional oversight','制度监督',['Fewer eligible conspiracies begin','降低阴谋形成概率'],['Costs a government idea slot','占用政治理念槽位'],{},18,4),
 idea('gc_diplomacy','diplomacy','Diplomatic custom','外交惯例',['Treaty proposals +4','条约提议评估+4'],['Costs a diplomacy idea slot','占用外交理念槽位'],{},18,4),
 idea('gc_tolerance','culture','Civic tolerance','公民宽容',['Institutional negotiation +2','机构协商关系+2'],['Costs a culture idea slot','占用文化理念槽位'],{},18,4),
 idea('legion_training','military','Standardized legion training','军团统一训练',['Battle readiness +8%','战斗准备度+8%'],['Monthly training expense 2','每月训练费用2'],{battle:.08,treasury:-2},20,4,[],url.army),
 idea('defensive_doctrine','military','Defensive doctrine','防御学说',['Defensive strength +12%','防御战力+12%'],['Marches take longer','行军更加缓慢'],{defense:.12,march:-1},18,4,[],url.army),
 idea('reserve_mobilization','military','Reserve mobilization','预备兵动员',['Manpower +140 each month','每月兵源+140'],['Food expense 2 each month','每月粮食支出2'],{manpower:140,food:-2},22,5,[],url.army),
 idea('professional_organization','military','Professional organization','职业军制',['Battle readiness +12%','战斗准备度+12%'],['Monthly pay expense 4','每月军饷支出4'],{battle:.12,treasury:-4},29,6,['legion_training'],url.army),
 idea('senatorial_consultation','government','Senatorial consultation','元老院咨议',['Stability +1 per month','每月稳定度+1'],['Institutional decisions take longer','制度调整耗时增加'],{stability:1,policyTime:1},18,4,[],url.law),
 idea('central_administration','government','Central administration','中央行政整顿',['Tax receipts +8%','税收+8%'],['Local loyalty −1 per month','地方忠诚每月−1'],{tax:.08,loyalty:-1},25,6,[],url.law),
 idea('provincial_autonomy','government','Provincial autonomy','行省自治',['Local loyalty +1 per month','地方忠诚每月+1'],['Tax receipts −8%','税收−8%'],{loyalty:1,tax:-.08},21,5,[],url.law),
 idea('legal_reform','government','Legal reform','法律整顿',['Stability +1 per month','每月稳定度+1'],['Monthly administration expense 2','每月行政支出2'],{stability:1,treasury:-2},23,5,[],url.law),
 idea('hardline_diplomacy','diplomacy','Hardline diplomacy','强硬外交',['Diplomatic pressure +10','外交施压+10'],['Foreign relations decay','与外国的关系逐渐恶化'],{pressure:10,relations:-1},19,4,[],url.law),
 idea('diplomatic_accommodation','diplomacy','Diplomatic accommodation','外交妥协',['Foreign relations recover','与外国关系逐渐恢复'],['Diplomatic pressure −10','外交施压−10'],{relations:1,pressure:-10},19,4,[],url.law),
 idea('intelligence_networks','diplomacy','Intelligence networks','情报网络',['Inquiries and intelligence missions cost 1 less (minimum 1)','询问信与情报行动费用减少1（最低1）'],['Monthly agent expense 2','每月情报人员支出2'],{intelligence:1,treasury:-2},22,5,[],url.law),
 idea('client_influence','diplomacy','Client kingdom influence','附属王国影响',['Diplomatic pressure +5','外交施压+5'],['Monthly patronage expense 2','每月资助支出2'],{pressure:5,treasury:-2},22,5,[],url.law),
 idea('provincial_tenancy','economy','Provincial tenancy','行省租佃',['Tax receipts +5%','税收+5%'],['Local loyalty −1 per month','地方忠诚每月−1'],{tax:.05,loyalty:-1},19,4,[],url.tax),
 idea('tax_farming','economy','Tax farming oversight','包税监督',['Tax receipts +12%','税收+12%'],['Stability −1 per month','每月稳定度−1'],{tax:.12,stability:-1},21,4,[],url.tax),
 idea('public_works','economy','Public works','公共工程',['Local loyalty +1 per month','地方忠诚每月+1'],['Monthly works expense 3','每月工程支出3'],{loyalty:1,treasury:-3},20,5,[],url.engineering),
 idea('labor_mobility','economy','Labor mobility','劳动力流动',['Manpower +100 each month','每月兵源+100'],['Tax receipts −5%','税收−5%'],{manpower:100,tax:-.05},20,5,[],url.tax),
 idea('spartan_training','culture','Spartan-style civic training','斯巴达式公民训练',['Manpower +120 each month','每月兵源+120'],['Stability −1 and food −2 monthly','每月稳定度−1、粮食−2'],{manpower:120,stability:-1,food:-2},24,5,[],url.culture),
 idea('rhetorical_education','culture','Rhetorical education','修辞教育',['Stability +1 per month','每月稳定度+1'],['Monthly school expense 2','每月教育支出2'],{stability:1,treasury:-2},18,4,[],url.culture),
 idea('philosophical_patronage','culture','Philosophical patronage','哲学赞助',['Research duration reduced','研究耗时减少'],['Monthly patronage expense 2','每月赞助支出2'],{research:1,treasury:-2},22,5,[],url.culture),
 idea('cultural_integration','culture','Cultural integration','文化融合',['Local loyalty +1 per month','地方忠诚每月+1'],['Tax receipts −5%','税收−5%'],{loyalty:1,tax:-.05},20,5,[],url.culture),
 idea('religious_accommodation','culture','Religious accommodation','宗教包容',['Stability +1 per month','每月稳定度+1'],['Monthly administration expense 2','每月行政支出2'],{stability:1,treasury:-2},20,5,[],url.culture)
];
// Permanent unlocks are separate from the modifiers of an enacted idea.
function project(id,name,foundation,idea,effect,buildCost,buildTime,stoneCost,timberCost){
 return {id,name,requires:[foundation,idea].filter(Boolean),foundation,effect,buildCost,buildTime,stoneCost,timberCost};
}
export const PROJECTS=[
 project('monastery',['Monastery','修道院'],'ritual_precinct',null,{faith:2,research:1,upkeep:2},24,4,1,1),
 project('church',['Church','教堂'],'ritual_precinct','religious_accommodation',{faith:3,loyalty:1,upkeep:2},26,4,2,1),
 project('academy',['Academy','学园'],'archives','rhetorical_education',{research:1,satisfaction:2,upkeep:2},22,3,0,1),
 project('relief_depot',['Public relief depot','义仓'],'granaries','public_works',{food:2,satisfaction:2,upkeep:1},20,3,0,1),
 project('cadet_school',['Officer school','军官学校'],'barracks','legion_training',{recruit:3,training:1,upkeep:2},24,4,0,2),
 project('courthouse',['Courthouse','法庭'],'civic_offices','legal_reform',{loyalty:1,tax:2,upkeep:2},24,3,1,0),
 project('guest_house',['Envoys’ lodge','使节馆'],'market_halls','diplomatic_accommodation',{storage:15,tax:2,upkeep:1},18,3,0,1)
];
const buildings=new Map([...MATERIALS,...PROJECTS].map(i=>[i.id,i]));
export function faithIncome(s,owner){
 return s.regions.reduce((sum,r)=>sum+(r.owner===owner?(buildingModifiers(r).faith||0):0),0);
}
export function spendFaith(s,owner,regionId,action){
 const x=inventionState(s,owner),r=s.regions.find(r=>r.id===regionId);
 if(!x||!r||r.owner!==owner)return {ok:false,reason:'owner'};
 if(!buildingModifiers(r).faith)return {ok:false,reason:'foundation'};
 if(action==='relief'){
  if(!r.population||r.population.satisfaction>=100)return {ok:false,reason:'full'};
  if(x.faith<12)return {ok:false,reason:'faith'};
  x.faith-=12;
  r.population.satisfaction=Math.min(100,r.population.satisfaction+6);
 }else if(action==='teach'){
  if(!r.buildings.includes('monastery'))return {ok:false,reason:'foundation'};
  if(!x.research||x.research.remaining<=1)return {ok:false,reason:'study'};
  if(x.faith<18)return {ok:false,reason:'faith'};
  x.faith-=18;
  x.research.remaining--;
 }else return {ok:false,reason:'unknown'};
 return {ok:true};
}
export const ALL=[...MATERIALS,...IDEAS];
const conflicts=[['hardline_diplomacy','diplomatic_accommodation'],['central_administration','provincial_autonomy'],['tax_farming','labor_mobility']];
const byId=id=>ALL.find(x=>x.id===id);
const peopleBonus=(s,owner,subject)=>{const leaders=s.world?.leadership?.[owner]||[];const people=s.world?.characters||{};return Object.entries(people).some(([id,p])=>p.alive&&p.faction===owner&&!p.missing&&((subject.category==='military'&&leaders.includes(id)&&/caesar|pompey/i.test(id))||(subject.category==='government'&&/cicero/i.test(id))||(subject.branch==='material'&&/vitruvius/i.test(id))))||specialistBonus(s,owner,subject.branch==='material'?'engineer':'scholar')?1:0};
export function initializeInventions(s){s.inventions||={};for(const owner of Object.keys(s.factions||{})){if(owner==='rebels')continue;const x=s.inventions[owner]||={};x.faith??=0;x.knownMaterial||=[];x.knownIdeas||=[];x.active||={};x.slots||={};for(const [cat] of CATEGORIES){x.active[cat]||=[];x.slots[cat]||=1}x.research||=null;x.reform||=null;x.cooldown??=0;s.inventions[owner]=x}if(!s.grandChessboardIdeasMigrated){for(const [owner,ids] of Object.entries(s.world?.nationalIdeas||{})){const x=s.inventions[owner];if(!x)continue;for(const id of ids){const item=IDEAS.find(i=>i.id==='gc_'+id);if(!item)continue;if(!x.knownIdeas.includes(item.id))x.knownIdeas.push(item.id);if(!x.active[item.category].includes(item.id))x.active[item.category].push(item.id);x.slots[item.category]=Math.max(x.slots[item.category],x.active[item.category].length)}}s.grandChessboardIdeasMigrated=true}for(const r of s.regions||[]){r.buildings||=[];r.construction||=null}s.knowledgeTrades||=[];return s}
export const inventionState=(s,owner)=>initializeInventions(s).inventions[owner];
export function activeModifiers(s,owner){const x=inventionState(s,owner);return x?Object.values(x.active).flat().map(byId).filter(Boolean).reduce((out,i)=>{for(const [k,v] of Object.entries(i.mods))out[k]=(out[k]||0)+v;return out},{}):{}}
export function buildingModifiers(r){return (r.buildings||[]).map(id=>buildings.get(id)?.effect||{}).reduce((out,e)=>{for(const [k,v] of Object.entries(e))out[k]=(out[k]||0)+v;return out},{})}
export function canResearch(s,owner,id){const x=inventionState(s,owner),item=byId(id),f=s.factions[owner];if(!x||!item||!f)return 'unknown';if(x.knownMaterial.includes(id)||x.knownIdeas.includes(id))return 'known';if(x.research)return 'busy';if(item.prereq.some(pre=>!x.knownMaterial.includes(pre)&&!x.knownIdeas.includes(pre)))return 'prerequisite';if(f.treasury<item.cost)return 'treasury';return null}
export function startResearch(s,owner,id){const reason=canResearch(s,owner,id);if(reason)return {ok:false,reason};const item=byId(id),x=inventionState(s,owner),mods=activeModifiers(s,owner),archives=Math.min(2,s.regions.filter(r=>r.owner===owner).reduce((n,r)=>n+(buildingModifiers(r).research||0),0));s.factions[owner].treasury-=item.cost;x.research={id,remaining:Math.max(2,item.duration-(mods.research||0)-archives-peopleBonus(s,owner,item)-(x.scholarVisits||0))};x.scholarVisits=0;return {ok:true,remaining:x.research.remaining}}
const coastal=new Set(['narbo','hispaniaN','hispaniaS','cisalpine','italiaS','sicilia','africa','illyricum','epirus','achaia','anatolia','syria','egypt','numidia','mauretania','bosporus']);
export function canConstruct(s,owner,regionId,id){const x=inventionState(s,owner),r=s.regions.find(x=>x.id===regionId),item=buildings.get(id);if(!x||!r||!item)return 'unknown';if(r.owner!==owner)return 'owner';if((item.requires||[id]).some(key=>!x.knownMaterial.includes(key)&&!x.knownIdeas.includes(key)))return 'knowledge';
 if(item.foundation&&!r.buildings.includes(item.foundation))return 'foundation';
 if(['church','monastery'].includes(id)&&r.buildings.some(key=>key!==id&&['church','monastery'].includes(key)))return 'exclusive';
 if(r.buildings.includes(id))return 'built';if(r.construction)return 'busy';if(id==='fortifications'&&r.fort>=4)return 'site';if(item.site==='coast'&&!coastal.has(regionId)||item.site==='hills'&&r.terrain!=='hills'||item.site==='stone'&&localMaterial(s,regionId,'stone').production<1||item.site==='urban'&&(!r.city||r.supply<8||r.terrain==='forest')||item.site==='farm'&&!['plain','desert'].includes(r.terrain)||item.site==='dry'&&!['desert','hills'].includes(r.terrain)||item.site==='river'&&!terrainFor(regionId).includes('river')&&!marchNeighbors(regionId).some(edge=>edge.river))return 'site';if(s.factions[owner].treasury<item.buildCost)return 'treasury';if(s.factions[owner].manpower<400)return 'manpower';for(const good of ['stone','timber','iron'])if(item[`${good}Cost`]&&localMaterial(s,regionId,good).stock<item[`${good}Cost`])return good;return null}
export function startConstruction(s,owner,regionId,id){const reason=canConstruct(s,owner,regionId,id);if(reason)return {ok:false,reason};const item=buildings.get(id),r=s.regions.find(x=>x.id===regionId),materials={};s.factions[owner].treasury-=item.buildCost;s.factions[owner].manpower-=400;for(const good of ['stone','timber','iron'])if(item[`${good}Cost`]){const stock=localMaterial(s,regionId,good),quantity=item[`${good}Cost`];stock.stock-=quantity;stock.usedForConstruction=(stock.usedForConstruction||0)+quantity;materials[good]=quantity}r.construction={id,owner,remaining:Math.max(1,item.buildTime-peopleBonus(s,owner,item)),...(Object.keys(materials).length?{materials}:{})};return {ok:true,remaining:r.construction.remaining}}
export function canEquip(s,owner,id,replace=null){const x=inventionState(s,owner),i=IDEAS.find(x=>x.id===id),f=s.factions[owner];if(!x||!i)return 'unknown';if(!x.knownIdeas.includes(id))return 'knowledge';if(x.active[i.category].includes(id))return 'active';if(x.cooldown>0)return 'cooldown';if(x.reform)return 'busy';if(replace&&!x.active[i.category].includes(replace))return 'replace';if(conflicts.some(group=>group.includes(id)&&group.some(other=>other!==id&&Object.values(x.active).flat().includes(other)&&other!==replace)))return 'conflict';if(!replace&&x.active[i.category].length>=x.slots[i.category])return 'slots';if(f.treasury<8)return 'treasury';return null}
export function equipIdea(s,owner,id,replace=null){const reason=canEquip(s,owner,id,replace);if(reason)return {ok:false,reason};const x=inventionState(s,owner),i=IDEAS.find(x=>x.id===id);s.factions[owner].treasury-=8;x.reform={kind:'equip',id,replace,remaining:2+(activeModifiers(s,owner).policyTime||0)};return {ok:true,remaining:x.reform.remaining}}
export function removeIdea(s,owner,id){const x=inventionState(s,owner),i=IDEAS.find(x=>x.id===id);if(!x||!i||!x.active[i.category].includes(id))return {ok:false,reason:'active'};if(x.cooldown||x.reform)return {ok:false,reason:'cooldown'};if(s.factions[owner].treasury<5)return {ok:false,reason:'treasury'};s.factions[owner].treasury-=5;x.reform={kind:'remove',id,remaining:2};return {ok:true}}
export function expandSlot(s,owner,category){const x=inventionState(s,owner),f=s.factions[owner];if(!x||!CATEGORIES.some(c=>c[0]===category))return {ok:false,reason:'unknown'};if(x.reform)return {ok:false,reason:'busy'};if(x.slots[category]>=3)return {ok:false,reason:'maximum'};if(!x.knownIdeas.includes('central_administration'))return {ok:false,reason:'prerequisite'};if(x.slots[category]===2&&!x.knownIdeas.includes('legal_reform'))return {ok:false,reason:'prerequisite'};const cost=x.slots[category]===1?25:40;if(f.treasury<cost||f.stability<40)return {ok:false,reason:'resources'};f.treasury-=cost;f.stability-=3;x.reform={kind:'slot',category,remaining:x.slots[category]===1?4:7};return {ok:true}}
const connected=(s,a,b)=>{const home=s.regions.filter(r=>r.owner===a).map(r=>r.id),foreign=new Set(s.regions.filter(r=>r.owner===b).map(r=>r.id));return home.some(id=>foreign.has(id)||ROUTES.some(([x,y])=>x===id&&foreign.has(y)||y===id&&foreign.has(x)))};
export function requestKnowledge(s,actor,target,id){initializeInventions(s);const item=byId(id),a=s.inventions[actor],b=s.inventions[target],f=s.factions[actor],other=s.factions[target];if(!item||!a||!b||!f||!other||actor===target)return {ok:false,reason:'unknown'};if(s.wars?.some(w=>w.includes(actor)&&w.includes(target)))return {ok:false,reason:'war'};if((s.relations?.[pair(actor,target)]||0)<-20)return {ok:false,reason:'relations'};if(!connected(s,actor,target))return {ok:false,reason:'contact'};if(a.knownMaterial.includes(id)||a.knownIdeas.includes(id)||s.knowledgeTrades.some(t=>t.actor===actor&&t.id===id))return {ok:false,reason:'known'};const cost=Math.max(12,Math.round(item.cost*.8));if(f.treasury<cost)return {ok:false,reason:'treasury'};f.treasury-=cost;s.knowledgeTrades.push({actor,target,id,cost,remaining:3,kind:item.branch});return {ok:true,remaining:3}}
export function offerKnowledge(s,seller,buyer,id){initializeInventions(s);const item=byId(id),a=s.inventions[buyer],b=s.inventions[seller];if(!item||!a||!b||seller===buyer)return {ok:false,reason:'unknown'};if(!b.knownMaterial.includes(id)&&!b.knownIdeas.includes(id))return {ok:false,reason:'knowledge'};if(a.knownMaterial.includes(id)||a.knownIdeas.includes(id))return {ok:false,reason:'known'};if(s.wars.some(w=>w.includes(seller)&&w.includes(buyer)))return {ok:false,reason:'war'};if(!connected(s,seller,buyer))return {ok:false,reason:'contact'};if((s.relations[pair(seller,buyer)]||0)<-20)return {ok:false,reason:'relations'};if(s.knowledgeTrades.some(t=>t.actor===buyer&&t.id===id))return {ok:false,reason:'busy'};s.knowledgeTrades.push({actor:buyer,target:seller,id,cost:Math.max(12,Math.round(item.cost*.8)),remaining:3,kind:item.branch,offer:true});return {ok:true,remaining:3}}
export function inviteScholars(s,actor,target){initializeInventions(s);if(!s.inventions[actor]||!s.inventions[target]||actor===target)return {ok:false,reason:'unknown'};if(s.wars.some(w=>w.includes(actor)&&w.includes(target)))return {ok:false,reason:'war'};if(!connected(s,actor,target))return {ok:false,reason:'contact'};if((s.relations[pair(actor,target)]||0)<0)return {ok:false,reason:'relations'};if(s.factions[actor].treasury<15)return {ok:false,reason:'treasury'};if(s.knowledgeTrades.some(t=>t.actor===actor&&t.scholar))return {ok:false,reason:'busy'};s.factions[actor].treasury-=15;s.knowledgeTrades.push({actor,target,remaining:3,scholar:true,cost:15});return {ok:true,remaining:3}}
export function advanceInventions(s){initializeInventions(s);for(const [owner,x] of Object.entries(s.inventions)){x.faith+=faithIncome(s,owner);if(x.cooldown)x.cooldown--;if(x.research&&--x.research.remaining<=0){const item=byId(x.research.id);if(item){const list=item.branch==='material'?x.knownMaterial:x.knownIdeas;if(!list.includes(item.id))list.push(item.id);if(owner===s.player)s.log.unshift({year:s.year,month:s.month,en:`Research completed: ${item.name[0]}.`,zh:`研究完成：${item.name[1]}。`})}x.research=null}if(x.reform&&--x.reform.remaining<=0){const r=x.reform;if(r.kind==='slot')x.slots[r.category]=Math.min(3,x.slots[r.category]+1);else {const i=IDEAS.find(z=>z.id===r.id);if(i){x.active[i.category]=x.active[i.category].filter(id=>id!==r.replace&&id!==r.id);if(r.kind==='equip')x.active[i.category].push(r.id)}s.factions[owner].stability=Math.max(0,s.factions[owner].stability-2);x.cooldown=3}x.reform=null}}
 for(const r of s.regions){if(r.construction&&--r.construction.remaining<=0){const project=r.construction;if(r.owner===project.owner&&!r.buildings.includes(project.id)){r.buildings.push(project.id);if(project.id==='metalworking'){const weapons=s.markets?.regions?.[r.id]?.goods?.weapons;if(weapons)weapons.production=Math.max(1,weapons.production||0)}if(project.id==='quarries'){const stone=s.markets?.regions?.[r.id]?.goods?.stone;if(stone)stone.production++}if(project.id==='fortifications')r.fort=Math.min(4,r.fort+1);if(r.owner===s.player){const item=buildings.get(project.id);s.log.unshift({year:s.year,month:s.month,en:`${item.name[0]} completed in ${r.name[0]}.`,zh:`${r.name[1]}建成${item.name[1]}。`})}}r.construction=null}}
 for(const trade of [...s.knowledgeTrades]){if(--trade.remaining>0)continue;s.knowledgeTrades.splice(s.knowledgeTrades.indexOf(trade),1);const seller=s.inventions[trade.target],buyer=s.inventions[trade.actor],item=byId(trade.id);if(!seller||!buyer)continue;const willingness=(s.relations?.[pair(trade.actor,trade.target)]||0)+((s.alliances||[]).some(a=>a.includes(trade.actor)&&a.includes(trade.target))?30:0);if(trade.scholar){if(willingness>=0)buyer.scholarVisits=1;else s.factions[trade.actor].treasury+=7;continue}if(!item)continue;if(willingness<-10||!seller.knownMaterial.includes(trade.id)&&!seller.knownIdeas.includes(trade.id)||trade.offer&&s.factions[trade.actor].treasury<trade.cost){if(!trade.offer)s.factions[trade.actor].treasury+=Math.floor(trade.cost/2);if(trade.actor===s.player)s.log.unshift({year:s.year,month:s.month,en:`Knowledge request to ${trade.target} was declined; ${trade.offer?'no payment made':'half the deposit returned'}.`,zh:`向${trade.target}求取知识未获同意，${trade.offer?'未付款':'退还一半定金'}。`});continue}if(trade.offer)s.factions[trade.actor].treasury-=trade.cost;s.factions[trade.target].treasury+=trade.cost;if(item.branch==='material'){if(!buyer.knownMaterial.includes(item.id))buyer.knownMaterial.push(item.id)}else if(!buyer.adapting)buyer.adapting={id:item.id,remaining:Math.max(2,Math.ceil(item.duration/2))};else (buyer.adaptationQueue||=[]).push({id:item.id,remaining:Math.max(2,Math.ceil(item.duration/2))});if(trade.actor===s.player||trade.target===s.player)s.log.unshift({year:s.year,month:s.month,en:`Knowledge exchange with ${trade.target}: ${item.name[0]} ${item.branch==='idea'?'requires adaptation':'is now available for construction'}.`,zh:`与${trade.target}的知识交易：${item.name[1]}${item.branch==='idea'?'仍需本土适应':'现可用于建设'}。`})}
 for(const x of Object.values(s.inventions)){if(x.adapting&&--x.adapting.remaining<=0){if(!x.knownIdeas.includes(x.adapting.id))x.knownIdeas.push(x.adapting.id);x.adapting=x.adaptationQueue?.shift()||null}}
 s.log=s.log.slice(0,80);
}
export function aiInnovation(s,owner,defenseReserve=0){
 const x=inventionState(s,owner),f=s.factions[owner];if(!x||!f||f.treasury<38)return;
 // The distant Han court needs a war chest to defend its frontier and capital.
 const reserve=Math.max(owner==='han'?125:0,defenseReserve);
 const affordable=cost=>f.treasury-cost>=reserve;
 // Keep established research choices stable when special-purpose projects
 // are introduced. These two works should not alter the calendar lottery
 // that also drives a seeded court's later finances and family decisions.
 const candidates=ALL.filter(i=>!['ritual_precinct','training_fields'].includes(i.id)&&!canResearch(s,owner,i.id)&&affordable(i.cost));
 const ritualNeed=s.regions.some(r=>r.owner===owner&&r.population?.satisfaction<45&&!r.buildings?.includes('ritual_precinct'));
 // Schedule the first sanctuary before competing projects consume its materials.
 const goal=!campaignPlanner(s)?undefined:s.world?.imperium?.enabled===false?undefined:s.paths?.nations?.[owner]?.goal;
 const needsTemple=goal===1&&!s.regions.some(r=>r.owner===owner&&(r.buildings?.includes('ritual_precinct')||r.construction?.id==='ritual_precinct'));
 if(needsTemple&&x.knownMaterial.includes('ritual_precinct')){
  const city=s.regions.find(r=>r.owner===owner&&!canConstruct(s,owner,r.id,'ritual_precinct'));
  if(city&&affordable(byId('ritual_precinct').buildCost)){startConstruction(s,owner,city.id,'ritual_precinct');return}
 }
 const priorities=needsTemple?['ritual_precinct']:goal===3?['roads','archives','water','metalworking','philosophical_patronage']:[];
 const focused=priorities.find(k=>!canResearch(s,owner,k)&&affordable(byId(k).cost));
 const ritualReady=ritualNeed&&!s.wars.some(w=>w.includes(owner))&&f.treasury>=reserve+80&&!canResearch(s,owner,'ritual_precinct')&&affordable(20);
 if(!x.research){if(focused)startResearch(s,owner,focused);else if(ritualReady)startResearch(s,owner,'ritual_precinct');else if(candidates.length){const pick=candidates[Math.abs(s.year*12+s.month+owner.length*7)%candidates.length];startResearch(s,owner,pick.id)}}
 if(s.month%4===0){
  const project=s.regions.filter(r=>r.owner===owner).flatMap(r=>x.knownMaterial.map(id=>[r,id])).find(([r,id])=>(id!=='ritual_precinct'||r.population?.satisfaction<45)&&!canConstruct(s,owner,r.id,id)&&affordable(byId(id).buildCost));
  if(project&&f.treasury>50)startConstruction(s,owner,project[0].id,project[1]);
  const idea=x.knownIdeas.find(id=>!Object.values(x.active).flat().includes(id)&&!canEquip(s,owner,id));
  if(idea&&f.treasury>50&&affordable(8))equipIdea(s,owner,idea);
 }
 if(s.month%6===0&&!s.knowledgeTrades.some(t=>t.actor===owner)){
  const targets=Object.keys(s.inventions).filter(id=>id!==owner&&!s.wars?.some(w=>w.includes(id)&&w.includes(owner))&&connected(s,owner,id));
  const target=targets[(s.month+owner.length)%targets.length],wanted=ALL.find(i=>!x.knownMaterial.includes(i.id)&&!x.knownIdeas.includes(i.id)&&!s.knowledgeTrades.some(t=>t.actor===owner&&t.id===i.id));
  if(target&&wanted&&f.treasury>65&&affordable(Math.max(12,Math.round(wanted.cost*.8))))requestKnowledge(s,owner,target,wanted.id);
 }
}
