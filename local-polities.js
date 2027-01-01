import {MARCH_CONFIG} from './march-geography.js';
import {advanceMarketHire,recordMarketIntroduction} from './local-market-hire.js';
import {localTruce,advanceRelief} from './town-relief.js';
import {ROUTES,FACTIONS} from './data.js?v=world-main-merge-1';
import {signLocalProtection,releaseLocalProtection,settleLocalProtection} from './local-protection.js';
import {introducedPassage} from './neighbor-introductions.js';
import {councilRecommendation} from './local-court-visits.js';
import {generatedLocalPolities,generatedIndependentVillages,generatedCityHinterlands,generatedNomadicCommunities,generatedWildernessSites,historicalLocalProfile,historicalCivicLeadership,LOCAL_GENERATION_BANDS} from './local-generation.js?v=world-main-merge-1';
import {sendLetter} from './epistulae.js?v=world-main-merge-1';
import {nonMilitaryAccessStatus,militaryAccessStatus} from './border-access.js?v=world-main-merge-1';
import {reportedControl,observeLocalCourtControl} from './control-intelligence.js?v=world-main-merge-1';
import {autonomousCourtCanPlan,localDiscoveryLevel,localRulerKnown,localCourtKnowsPeer,recordLocalDiscovery,LOCAL_DISCOVERY_LEVELS} from './local-discovery.js?v=world-main-merge-1';
import {localAdministrator} from './office-system.js?v=world-main-merge-1';
import {createFictionalPerson} from './dynasties.js?v=world-main-merge-1';
import {knownRelation,observeOwnBilateralWar} from './treaty-observation.js?v=treaty-observation-1';
import {localLeagueDefensePartners,fundLocalLeagueDefense} from './local-leagues.js';

// These points are dependencies of existing theaters. Their locations and names
// are historical anchors. The size classes, allegiance and budgets are scenario data.
const hanSeat = ['Han shu, Geography', '《汉书·地理志》'];
const hanSource = 'https://zh.wikisource.org/wiki/漢書/卷028';
const easternSeats = [
  ['changan', ["Chang'an",'长安'], 'hanGuanzhong', [108.94,34.27], 4, 'han', hanSource, hanSeat, ['Jingzhao','京兆尹']],
  ['luoyang', ['Luoyang','雒阳'], 'hanHenan', [112.45,34.68], 3, 'han', hanSource, hanSeat, ['Henan','河南郡']],
  ['chengdu', ['Chengdu','成都'], 'hanShu', [104.07,30.67], 3, 'han', hanSource, hanSeat, ['Shu','蜀郡']],
  ['dunhuang', ['Dunhuang','敦煌'], 'hanHexi', [94.66,40.14], 1, 'han', hanSource, hanSeat, ['Dunhuang','敦煌郡']],
  ['merv', ['Merv','木鹿'], 'merv', [62.2,37.66], 2, 'parthia', 'https://whc.unesco.org/en/list/886/',
    ['UNESCO, Ancient Merv','联合国教科文组织·古梅尔夫'], ['Merv oasis','木鹿绿洲']],
  ['bactra', ['Bactra','巴克特拉'], 'bactra', [66.9,36.76], 2, 'yuezhi', 'https://www.iranicaonline.org/articles/bactria/bactria-i-pre-islamic-period/',
    ['Encyclopaedia Iranica, Bactria','《伊朗百科全书》·巴克特里亚'], ['Bactria','巴克特里亚']]
].map(([key,name,theater,coordinates,size,initialController,source,sourceLabel,district])=>({
  id:'seat-'+key, type:'provincial_town', name, theater, coordinates, size, initialController, source, sourceLabel,
  historical:true, spatialAccuracy:'approximate_site_point', fiscalWeight:0, maxFootholdLevel:size===1?2:3,
  description:[district[0]+' · approximate site, simulated opening allegiance',district[1]+' · 地点近似，开局归属为模拟设定']
}));

function townProfile(size, tier, seed) {
  let value=seed;
  const draw=limit=>{
    value=(Math.imul(value,1664525)+1013904223)>>>0;
    return Math.floor(value/4294967296*limit);
  };
  // Population is the represented urban community, not a dated census figure.
  const population=100*(40+30*size+8*tier+draw(26));
  const militia=10*Math.round(population*(35+4*tier+draw(11))/10000);
  return {population,militia,fort:1+Number(size>=3||tier>=3),
    treasury:Math.ceil(population/750)+tier+draw(5), food:Math.ceil(population/1000)+6+tier+draw(5)};
}
export const isLocalTown = entity => entity?.type==='roman_town'||entity?.type==='provincial_town';

// Settlement control is stored inside its host theater. An autonomous city
// does not transfer the whole theater, and its point is not a border polygon.
export const LOCAL_ENTITY_TEMPLATES = Object.freeze([
  ...easternSeats,
  {
    id: 'massilia',
    type: 'city_state',
    name: ['Massilia', '马赛'],
    theater: 'narbo',
    coordinates: [5.3698, 43.2965],
    source: 'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Caesar/Civil_Wars/1B%2A.html',
    historical: true,
    description: ['Self-governing Greek city and Roman ally', '自治的希腊城邦与罗马盟友'],
    militia: 1800,
    fort: 1,
    treasury: 20,
    food: 12
  },
  {
    id: 'narbo-martius', type: 'roman_town', name: ['Narbo Martius', '纳博·马提乌斯'], theater: 'narbo',
    coordinates: [3.003611, 43.184722],
    source: 'https://academic.oup.com/edited-volume/61673/chapter-abstract/549685337',
    sourceLabel: ['Oxford Classical Dictionary', '牛津古典辞典'],
    coordinateSource: 'https://imperium.ahlfeldt.se/places/156.html', historical: true, spatialAccuracy: 'approximate_site_point',
    description: ['Roman colony founded in 118 BCE on the route to Spain. Its point is not a provincial border; militia, stores and outpost capacity are game estimates.', '公元前118年建立、位于通往西班牙道路上的罗马殖民城市。地点标记并非行省边界；守军、储备与据点容量均为游戏估计。'],
    initialController: 'caesar', maxFootholdLevel: 3, militia: 500, fort: 0, treasury: 8, food: 10,
    fiscalWeight: 0 // Existing Narbonensis theater tax already includes this colony.
  },
  {
    id: 'ariminum', type: 'roman_town', name: ['Ariminum', '阿里米努姆'], theater: 'italiaN',
    coordinates: [12.5683, 44.0678], source: 'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Caesar/Civil_Wars/1A%2A.html', historical: true,
    description: ['Roman town entered by Caesar at the start of the civil war', '内战初期凯撒进入的罗马城镇'],
    initialController: 'senate', maxFootholdLevel: 3, militia: 450, fort: 0, treasury: 6, food: 8
  },
  {
    id: 'aquileia', type: 'roman_town', name: ['Aquileia', '阿奎莱亚'], theater: 'cisalpine',
    coordinates: [13.370946, 45.769631],
    source: 'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Caesar/Gallic_War/1A%2A.html',
    sourceLabel: ['Caesar, Gallic War I.10', '凯撒《高卢战记》第一卷第10节'],
    coordinateSource: 'https://imperium.ahlfeldt.se/places/1468.html', historical: true, spatialAccuracy: 'approximate_site_point',
    description: ['Latin colony founded in 181 BCE. Caesar reports three legions wintering near Aquileia before his 58 BCE campaign. Its 49 BCE opening allegiance, militia, stores and outpost capacity are gameplay estimates; the point is not a Cisalpine border.', '公元前181年建立的拉丁殖民城市。凯撒记载公元前58年战役前有三个军团驻冬于阿奎莱亚附近。公元前49年开局归属、守军、储备和据点容量均为游戏估计；地点标记不是山南高卢边界。'],
    initialController: 'caesar', maxFootholdLevel: 3, militia: 500, fort: 0, treasury: 7, food: 9,
    fiscalWeight: 0 // Cisalpine theater tax already includes the colony.
  },
  {
    id: 'iguvium', type: 'roman_town', name: ['Iguvium', '伊古维乌姆'], theater: 'italiaN',
    coordinates: [12.5734, 43.3554], source: 'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Caesar/Civil_Wars/1A%2A.html',
    coordinateSource: 'https://pleiades.stoa.org/places/413174', historical: true, spatialAccuracy: 'approximate_site_point',
    description: ['Umbrian town held by the Pompeian praetor Thermus before its inhabitants welcomed Curio. The site point is not a theater border; local forces and stores are gameplay estimates.', '庞培派法务官特尔穆斯曾驻守的翁布里亚城镇，居民随后欢迎库里奥。地点标记并非战区边界；当地兵力与存粮为游戏估算。'],
    initialController: 'senate', maxFootholdLevel: 3, militia: 450, fort: 0, treasury: 6, food: 8
  },
  {
    id: 'auximum', type: 'roman_town', name: ['Auximum', '奥克西穆姆'], theater: 'picenum',
    coordinates: [13.47691, 43.48646], source: 'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Caesar/Civil_Wars/1A%2A.html',
    coordinateSource: 'https://pleiades.stoa.org/places/413045', historical: true, spatialAccuracy: 'approximate_site_point',
    description: ['Picene town held by Attius Varus until its decurions objected to keeping Caesar outside in 49 BCE. Its point is not a theater border; local forces and stores are gameplay estimates', '皮凯努姆城镇；公元前49年阿提乌斯·瓦鲁斯驻守此地，随后当地议员反对将凯撒拒于城外。地点标记并非战区边界；兵力与存粮为游戏估算'],
    initialController: 'senate', maxFootholdLevel: 3, militia: 500, fort: 0, treasury: 7, food: 9,
    fiscalWeight: 0,
    submissionAffinity: {caesar: 0.2}
  },
  {
    id: 'cingulum', type: 'roman_town', name: ['Cingulum', '钦古卢姆'], theater: 'picenum',
    coordinates: [13.21629, 43.37413], source: 'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Caesar/Civil_Wars/1A%2A.html',
    coordinateSource: 'https://pleiades.stoa.org/places/413082', historical: true, spatialAccuracy: 'approximate_site_point',
    description: ['Caesar reports that envoys from this Picene town offered aid and recruits after his march from Auximum in 49 BCE', '凯撒记载公元前49年他离开奥克西穆姆后，此皮凯努姆城镇派使者表示支持并提供兵员'],
    initialController: 'senate', maxFootholdLevel: 3, militia: 350, fort: 0, treasury: 5, food: 7,
    fiscalWeight: 0, submissionAffinity: {caesar: 0.2}
  },
  {
    id: 'asculum', type: 'roman_town', name: ['Asculum Picenum', '皮凯努姆的阿斯库卢姆'], theater: 'picenum',
    coordinates: [13.57495, 42.8554], source: 'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Caesar/Civil_Wars/1A%2A.html',
    coordinateSource: 'https://pleiades.stoa.org/places/413036', historical: true, spatialAccuracy: 'approximate_site_point',
    description: ['Caesar reports that Lentulus Spinther held this Picene town with ten cohorts before withdrawing as Caesar approached in 49 BCE', '凯撒记载公元前49年伦图卢斯·斯宾特尔曾率十个大队驻守此皮凯努姆城镇，随后在凯撒逼近时撤离'],
    initialController: 'senate', maxFootholdLevel: 3, militia: 700, fort: 1, treasury: 7, food: 10,
    fiscalWeight: 0, submissionAffinity: {caesar: 0.2}
  },
  {
    id: 'firmum', type: 'roman_town', name: ['Firmum Picenum', '皮凯努姆的菲尔穆姆'], theater: 'picenum',
    coordinates: [13.71682, 43.1611], source: 'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Caesar/Civil_Wars/1A%2A.html',
    coordinateSource: 'https://imperium.ahlfeldt.se/places/15297.html', historical: true, spatialAccuracy: 'approximate_site_point',
    description: ['Caesar reports recovering Firmum and expelling Lentulus after the Picene communities received him in 49 BCE. This point is not a theater border; local forces and stores are gameplay estimates.', '凯撒记载公元前49年皮凯努姆各城迎接他后，他收复菲尔穆姆并逐走伦图卢斯。地点标记并非战区边界；当地兵力与存粮为游戏估算。'],
    initialController: 'senate', maxFootholdLevel: 3, militia: 550, fort: 0, treasury: 7, food: 9, fiscalWeight: 0
  },
  {
    id: 'corfinium', type: 'roman_town', name: ['Corfinium', '科尔菲尼乌姆'], theater: 'italiaS',
    coordinates: [13.842185, 42.123814], source: 'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Caesar/Civil_Wars/1A%2A.html',
    coordinateSource: 'https://pleiades.stoa.org/places/413105', historical: true, spatialAccuracy: 'approximate_site_point',
    description: ['Paelignian town where Domitius Ahenobarbus surrendered to Caesar in 49 BCE. The site point is not a theater border; local forces and stores are gameplay estimates.', '佩利格尼人的城镇；公元前49年多米提乌斯·阿赫诺巴尔布斯在此向凯撒投降。地点标记并非战区边界；当地兵力与存粮为游戏估算。'],
    initialController: 'senate', maxFootholdLevel: 3, militia: 750, fort: 1, treasury: 9, food: 10
  },
  {
    id: 'sulmo', type: 'roman_town', name: ['Sulmo', '苏尔莫'], theater: 'italiaS',
    coordinates: [13.925648, 42.046828], source: 'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Caesar/Civil_Wars/1A%2A.html',
    coordinateSource: 'https://imperium.ahlfeldt.se/places/16755.html', historical: true, spatialAccuracy: 'approximate_site_point',
    description: ['Caesar, Civil Wars I.18, reports that Sulmo residents welcomed Antonius despite a hostile seven-cohort garrison in 49 BCE. The point is approximate and not a border', '凯撒《内战记》I.18记载，公元前49年苏尔莫居民不顾敌方七个大队驻军，迎接安东尼乌斯。地点为约略标记，并非边界'],
    initialController: 'senate', maxFootholdLevel: 3, militia: 550, fort: 0, treasury: 6, food: 9,
    fiscalWeight: 0, submissionAffinity: {caesar: 0.3}
  },
  {
    id: 'capua', type: 'roman_town', name: ['Capua', '卡普亚'], theater: 'italiaS',
    coordinates: [14.251, 41.107], source: 'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Caesar/Civil_Wars/1A%2A.html', historical: true,
    description: ['Roman colony used for Pompeian recruitment', '庞培派曾征募兵员的罗马殖民城市'],
    initialController: 'senate', maxFootholdLevel: 3, militia: 700, fort: 0, treasury: 8, food: 10
  },
  {
    id: 'brundisium', type: 'roman_town', name: ['Brundisium', '布伦迪西姆'], theater: 'italiaS',
    coordinates: [17.944, 40.637], source: 'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Caesar/Civil_Wars/1A%2A.html', historical: true,
    description: ['Adriatic port held by Pompey before his departure', '庞培离境前据守的亚得里亚海港口'],
    initialController: 'senate', maxFootholdLevel: 4, militia: 1200, fort: 1, treasury: 10, food: 12
  },
  {
    id: 'dyrrhachium', type: 'roman_town', name: ['Dyrrhachium', '狄拉希乌姆'], theater: 'epirus',
    coordinates: [19.44594, 41.31497],
    source: 'https://academic.oup.com/edited-volume/61673/chapter-abstract/548753572',
    sourceLabel: ['Oxford Classical Dictionary', '牛津古典辞典'],
    coordinateSource: 'https://imperium.ahlfeldt.se/places/16902.html', historical: true, spatialAccuracy: 'approximate_site_point',
    description: ['Adriatic port and Via Egnatia terminus; Pompey made it his main base in 48 BCE. Opening allegiance, militia, stores and outpost capacity are game estimates, and this point is not an Epirus border', '亚得里亚海港口、埃格纳提亚大道终点；庞培于公元前48年将其作为主要基地。开局归属、守军、储备与据点容量均为游戏估计，此地点不代表伊庇鲁斯边界'],
    initialController: 'senate', maxFootholdLevel: 4, militia: 600, fort: 0, treasury: 8, food: 10,
    fiscalWeight: 0 // The Epirus theater tax already includes this port.
  },
  {
    id: 'salona', type: 'roman_town', name: ['Salona', '萨洛纳'], theater: 'illyricum',
    coordinates: [16.48365, 43.53814],
    source: 'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Caesar/Civil_Wars/3A%2A.html',
    sourceLabel: ['Caesar, Civil Wars III.9', '凯撒《内战记》第三卷第9节'],
    coordinateSource: 'https://imperium.ahlfeldt.se/places/10939.html', historical: true, spatialAccuracy: 'approximate_site_point',
    description: ['Dalmatian port whose Roman citizen body resisted Octavius in 48 BCE. Its 49 BCE opening allegiance, militia, stores and outpost capacity are game estimates; the point is not an Illyricum border or a claim that it was already a Roman colony.', '达尔马提亚海港；当地罗马公民团体于公元前48年抵抗屋大维乌斯。公元前49年开局归属、守军、储备与据点容量均为游戏估计；地点标记不是伊利里库姆边界，也不表示当时已是罗马殖民城市。'],
    initialController: 'senate', maxFootholdLevel: 3, militia: 550, fort: 0, treasury: 7, food: 9,
    fiscalWeight: 0, submissionAffinity: {caesar: 0.15}
  },
  {
    id: 'utica', type: 'roman_town', name: ['Utica', '乌提卡'], theater: 'africa',
    coordinates: [10.059444, 37.056032],
    source: 'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Caesar/Civil_Wars/2B%2A.html',
    sourceLabel: ['Caesar, Civil Wars II.25–36', '凯撒《内战记》第二卷第25–36节'],
    coordinateSource: 'https://pleiades.stoa.org/places/315248', historical: true, spatialAccuracy: 'approximate_site_point',
    description: ['Punic-origin city in Roman Africa. Caesar reports Varus defending beside Utica and Curio blockading it in 49 BCE; he also calls its inhabitants friendly to Caesar. The opening controller, militia, stores and port outpost capacity are gameplay estimates, and the point is not an African border or a claim that Utica was a Roman colony.', '罗马阿非利加行省内源自腓尼基的城市。凯撒记载公元前49年瓦鲁斯在乌提卡旁设防、库里奥围困此城，并称当地居民倾向凯撒。开局控制者、守军、储备和港口据点容量均为游戏估计；地点标记不是阿非利加边界，也不表示乌提卡当时是罗马殖民城市。'],
    initialController: 'senate', maxFootholdLevel: 4, militia: 750, fort: 1, treasury: 9, food: 11,
    fiscalWeight: 0, submissionAffinity: {caesar: 0.2} // Africa theater tax already includes Utica.
  },
  {
    id: 'bibracte', type: 'tribe', name: ['Aeduan Bibracte', '埃杜伊人的比布拉克特'], theater: 'gaul',
    coordinates: [4.038, 46.921], source: 'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Caesar/Gallic_War/7E%2A.html', historical: true,
    description: ['Aeduan oppidum and council center; its relationship with Rome changed during the Gallic War. This point is not a tribal border', '埃杜伊人的城镇和议事中心；其与罗马的关系在高卢战争中曾变化。此点不是部族边界'],
    spatialAccuracy: 'approximate_site_point', maxFootholdLevel: 2, militia: 1100, fort: 1, treasury: 12, food: 14
  },
  {
    id: 'commagene', type: 'microstate', name: ['Commagene at Samosata', '萨莫萨塔的科马吉尼'], theater: 'syria',
    coordinates: [38.471342, 37.564519],
    source: 'https://www.iranicaonline.org/articles/commagene-a-portion-of-southwestern-asia-minor-modern-turkey/',
    coordinateSource: 'https://pleiades.stoa.org/places/658587', historical: true,
    description: ['Independent kingdom at the Euphrates crossing, ruled by Antiochus I in 49 BCE. The site point does not define its borders or make the Syrian theater Roman territory.', '幼发拉底河渡口的独立王国；公元前49年由安条克一世统治。地点标记不定义王国边界，也不表示整个叙利亚战区属于罗马。'],
    ruler: {id: 'commagene-antiochus-i', name: ['Antiochus I Theos', '安条克一世'], source: 'https://www.iranicaonline.org/articles/antiochus-of-commagene/'},
    spatialAccuracy: 'approximate_site_point', maxFootholdLevel: 3, militia: 1000, fort: 1, treasury: 18, food: 10
  },
  {
    id: 'chalcis', type: 'microstate', name: ['Ituraean Chalcis', '伊图里亚人的卡尔基斯'], theater: 'syria',
    coordinates: [36.241, 33.957],
    source: 'https://academic.oup.com/edited-volume/61673/chapter-abstract/549670360',
    coordinateSource: 'https://topostext.org/place/340362UChL', historical: true,
    description: ['Ptolemy son of Mennaeus ruled the Ituraean principality around Chalcis in 49 BCE. The regional marker is uncertain: the ancient seat has not been securely located and no border is drawn.', '公元前49年前后，门奈乌斯之子托勒密统治卡尔基斯周边的伊图里亚人政权。地区标记位置不确定：古城确址尚未考定，也没有据此绘制边界。'],
    ruler: {id: 'chalcis-ptolemy-mennaeus', name: ['Ptolemy son of Mennaeus', '门奈乌斯之子托勒密'], source: 'https://academic.oup.com/edited-volume/61673/chapter-abstract/549670360'},
    spatialAccuracy: 'uncertain_regional_anchor', maxFootholdLevel: 3, militia: 850, fort: 1, treasury: 14, food: 9
  },
  {
    id: 'ravenna-farms', type: 'village', name: ['Ravenna Countryside', '拉文纳乡村'], theater: 'cisalpine',
    coordinates: [12.10, 44.46], historical: false, spatialAccuracy: 'fictional_approximate_point',
    description: ['A fictional farming village representing the Ravenna hinterland. Its point and people are gameplay estimates.', '虚构农庄村落，代表拉文纳腹地。地点和人口均为游戏模拟。'],
    initialController: 'caesar', militia: 80, fort: 0, treasury: 2, food: 0,
    village: {population: 620, leader: ['Village council', '村社议事会'], specialty: ['grain', '谷物'], storedFood: 7, foodProduction: 3, foodNeed: 2, granary: 0, irrigation: 0, market: 0, well: 0, road: 0, wall: 0, shrine: 0, agriculture: 0, workshop: 0, satisfaction: 70, security: 70, marketAccess: 50, project: null, localIssue: null}
  }
]);

const now = state => state.year * 12 + state.month;
const localCityRelation=(state,a,b)=>state.relations?.[[a,b].sort().join(':')]??0;
// Historical courts keep their attested identity, while opening difficulty
// supplies only simulated population, resources and decision skill. Old saves
// without that profile retain their previous behavior.
export {autonomousCourtCanPlan};
// A court plans with its own dated control report. A courier or shipment still
// checks the actual controller when it reaches the border.
const localCityRouteOpen=(state,city,peer,planning=false)=>{
 if(city.theater===peer.theater)return true;
 if(!ROUTES.some(([a,b])=>a===city.theater&&b===peer.theater||b===city.theater&&a===peer.theater))return false;
 return [city.theater,peer.theater].every(id=>{
  const owner=planning?(id===city.theater?state.regions.find(region=>region.id===id)?.owner:reportedControl(state,city.id,id)?.owner??null):undefined;
  return nonMilitaryAccessStatus(state,city.id,id,owner,'commercial').allowed;
 });
};
// A host army in its own theater, an invited garrison and a neutral visiting
// force are not automatically attacking an autonomous community at one point
// inside that broad theater. A local war or an enemy of the host is different.
// A capable court can add up detachments under the same banner. Count
// only stationary local forces. Independent enemies do not share a command.
// A request for protection must also serve the prospective patron's war.
const localThreatStrength=(state,entity,patron=null)=>{
 const hostOwner=patron??host(state,entity)?.owner;
 const commands=entity.strategy>=4?new Map():null;
 let strongest=0;
 for(const army of state.armies){
  if(army.region!==entity.theater||army.move||!(army.men>0)||!army.owner||army.owner===entity.id)continue;
  const localWar=(state.wars||[]).some(war=>war.includes(army.owner)&&war.includes(entity.id));
  if(!localWar&&(army.owner===hostOwner||army.owner===entity.overlord||entity.access?.[army.owner]>now(state)))continue;
  const hostWar=army.owner!==hostOwner&&(state.wars||[]).some(war=>war.includes(army.owner)&&war.includes(hostOwner));
  if(!hostWar&&(patron||!localWar))continue;
  const strength=(commands?.get(army.owner)||0)+army.men;
  commands?.set(army.owner,strength);
  strongest=Math.max(strongest,strength);
 }
 return strongest;
};
const threatenedByHostEnemy=(state,entity,patron)=>!!patron&&localThreatStrength(state,entity,patron)>entity.militia;
const localCityThreat=(state,city)=>{
  if(city.siege)return true;
  return localThreatStrength(state,city)>city.militia;
};
const localDefenseTrust=peer=>5+Math.min(10,Math.max(0,peer.strategy||0))+({cautious:12,pragmatic:-6,bold:-4,ambitious:6}[peer.ruler?.personality]||0);
const localTradeTrust=peer=>peer?.ruler?.personality==='cautious'?5:peer?.ruler?.personality==='ambitious'?2:-5;
const councilVoice=(state,peer,actor,kind)=>{
 const support=peer?.civicCouncil?.support;
 if(support?.from!==actor||!Number.isInteger(support.until)||support.until<=now(state)||(support.kind??'merchants')!==kind)return 0;
 return Math.min(8,Math.max(0,Math.floor((peer.civicCouncil[kind]||50)/8)));
};
const SUPPLY_FOOD = 6, SUPPLY_PRICE = 10, SUPPLY_COURIER = 2;
const roll = entity => {
  entity.seed = (Math.imul(entity.seed, 1664525) + 1013904223) >>> 0;
  return entity.seed / 4294967296;
};
const host = (state, entity) => state.regions.find(region => region.id === entity.theater);
export const localEntity = (state, id) => state.regions.flatMap(region => region.localEntities || []).find(entity => entity.id === id) || null;
function neighboringCityCouncil(state,entity,actor){
 const city=state.localCampaign?.id===actor&&state.player===actor?localEntity(state,actor):null;
 return !!(city?.type==='city_state'&&city.controller===actor&&entity?.id!==actor&&
  (city.theater===entity.theater||ROUTES.some(([a,b])=>a===city.theater&&b===entity.theater||b===city.theater&&a===entity.theater)));
}
function canIncorporateLocalPolity(state,entity,actor){
 if(!neighboringCityCouncil(state,entity,actor)||!['city_state','microstate','tribe'].includes(entity.type)||entity.controller!==entity.id||entity.legalSovereign!==entity.id||entity.independentFactionId||entity.overlord&&entity.overlord!==actor||entity.siege)return false;
 if(localDiscoveryLevel(state,actor,entity.id)<LOCAL_DISCOVERY_LEVELS.identified)return false;
 const city=localEntity(state,actor);
 if(entity.population>city.population*1.25||entity.militia>city.militia*1.5)return false;
 return [city.theater,entity.theater].every(theater=>nonMilitaryAccessStatus(state,actor,theater,undefined,'diplomatic').allowed);
}
export function registerEmergentStrongmanFactions(state){
 for(const region of state.regions)for(const entity of region.localEntities||[]){
  const id=entity.independentFactionId;
  if(entity.type!=='strongman'||!id||!state.factions?.[id])continue;
  const alive=state.world?.localRulers?.[entity.ruler.id]?.alive!==false;
  FACTIONS[id]={name:[...entity.name],short:[...entity.name],color:'#b88963',ruler:alive?[...entity.ruler.name]:['Household council','家族议事会']};
 }
 return state;
}
export function localTradeOpen(state,entity,actor){
 const theater=host(state,entity),neighbors=ROUTES.filter(([a,b])=>a===entity.theater||b===entity.theater).map(([a,b])=>a===entity.theater?b:a);
 const cityCouncil=neighboringCityCouncil(state,entity,actor),city=cityCouncil?localEntity(state,actor):null;
 return !!(theater&&state.factions[actor]&&(theater.owner===actor||state.regions.some(region=>neighbors.includes(region.id)&&region.owner===actor)||cityCouncil)&&nonMilitaryAccessStatus(state,actor,entity.theater,theater.owner,'commercial').allowed&&(!city||nonMilitaryAccessStatus(state,actor,city.theater,undefined,'commercial').allowed));
}
// A remote column may buy at its own camp. It does not establish a
// commercial route to the capital or authorize emergency national purchases.
function fieldBuyer(state,entity,actor,loading=false){
 const province=host(state,entity);
 if(!province||!state.factions[actor]||!nonMilitaryAccessStatus(state,actor,province.id,province.owner,'commercial').allowed)return null;
 const access=militaryAccessStatus(state,actor,province.id,province.owner);
 if(!access.allowed||['war','unconfirmed','outpost_charter'].includes(access.basis))return null;
 const room=a=>Math.ceil(a.men/1000*MARCH_CONFIG.provisionCapacityPerThousand)-(a.provisions??0);
 return state.armies.filter(a=>a.owner===actor&&a.region===entity.theater&&a.men>0&&!a.move&&!a.siege&&(!loading||room(a)>=2))
  .sort((a,b)=>room(b)-room(a)||a.id.localeCompare(b.id))[0]||null;
}
function localMarketReach(state,entity,actor){
 return localTradeOpen(state,entity,actor)||!!fieldBuyer(state,entity,actor);
}
export function initializeLocalRulers(state){
 state.world ||= {};
 state.world.localRulers ||= {};
 for(const region of state.regions)for(const entity of region.localEntities||[]){
  if(entity.id==='massilia')for(const role of ['steward','captain']){
   const officer=entity.civicOfficers?.[role];
   if(officer?.id===`local-officer:narbo:${role}`)officer.id=`local-officer:massilia:${role}`;
  }
  if(entity.type==='strongman'&&entity.procedural&&entity.influence===undefined)entity.influence=strongmanNetwork(state,entity).influence;
  if(!entity.ruler?.id||state.world.localRulers[entity.ruler.id])continue;
  const {id,name,birthYear,personality,fictional,source}=entity.ruler;
  state.world.localRulers[id]={id,polityId:entity.id,name:structuredClone(name),birthYear:birthYear??null,
   personality:personality??null,fictional:!!fictional,source:source??null,alive:true};
 }
 registerEmergentStrongmanFactions(state);
 return reconcileLocalCareers(state);
}
export function reconcileLocalCareers(state){
 for(const region of state.regions)for(const entity of region.localEntities||[]){
  if(entity.type==='strongman'&&entity.independentFactionId){
   const person=state.world?.characters?.[entity.independentLeaderPersonId||entity.founderPersonId];
   const ruler=state.world?.localRulers?.[entity.ruler?.id];
   if(person?.alive===false&&ruler?.alive!==false){
    ruler.alive=false;
    entity.lastRulerDeathAt={year:person.deathYear??state.year,month:person.deathMonth??state.month};
    entity.influence=Math.max(0,(entity.influence||0)-20);
    const heir=(person.children||[]).map(id=>state.world.characters[id]).filter(child=>
     child?.alive&&!child.missing&&!child.travel&&!['seriously_ill','dying','deceased'].includes(child.health)&&
     child.parents?.includes(person.id)&&Number.isInteger(child.birthYear)&&state.year-child.birthYear>=18&&
     child.faction===entity.id&&child.location===region.id&&(!child.localOrigin||child.localOrigin===entity.id)&&
     Array.isArray(state.world.dynasties?.catalog?.[child.id]?.name)&&state.world.dynasties.catalog[child.id].name.length===2
    ).sort((a,b)=>a.birthYear-b.birthYear||a.id.localeCompare(b.id))[0];
    if(heir&&entity.controller===entity.id&&!entity.siege){
     const predecessor={id:entity.ruler.id,name:[...entity.ruler.name],...entity.lastRulerDeathAt};
     const successorId=`${entity.ruler.id}:heir:${heir.id}`;
     entity.ruler={id:successorId,name:[...state.world.dynasties.catalog[heir.id].name],birthYear:heir.birthYear,personality:'pragmatic',fictional:true};
     state.world.localRulers[successorId]={...entity.ruler,polityId:entity.id,alive:true,source:null};
     entity.lastSuccession={predecessor,successorId,successorPersonId:heir.id,year:state.year,month:state.month};
     entity.independentLeaderPersonId=heir.id;heir.localOrigin=entity.id;
     state.world.leadership[entity.id]=[heir.id];
     const village=region.localEntities?.find(site=>site.sponsor===entity.id&&site.controller===entity.id);
     if(village?.village)village.village.leader=[...entity.ruler.name];
     entity.influence=Math.max(0,Math.min(100,Math.floor(entity.influence/2)+strongmanNetwork(state,entity).strength*2));
     delete entity.lastRulerDeathAt;
     registerEmergentStrongmanFactions(state);
    }else{
     entity.independentLeaderPersonId=null;
     state.world.leadership[entity.id]=[];
     registerEmergentStrongmanFactions(state);
    }
   }
   continue;
  }
  if(entity.type!=='strongman'||!entity.careerPersonId)continue;
  const person=state.world?.characters?.[entity.careerPersonId],ruler=state.world?.localRulers?.[entity.ruler?.id];
  if(!person||!ruler)continue;
  if(person.alive===false&&ruler.alive!==false){
   ruler.alive=false;entity.lastRulerDeathAt={year:person.deathYear??state.year,month:person.deathMonth??state.month};
   if(entity.allegiance===entity.careerActor)entity.allegiance=null;
   entity.influence=Math.max(0,(entity.influence||0)-20);
   const heir=(person.children||[]).map(id=>state.world.characters[id]).filter(child=>
    child?.alive&&!child.missing&&!child.travel&&!['seriously_ill','dying','deceased'].includes(child.health)&&
    child.parents?.includes(person.id)&&Number.isInteger(child.birthYear)&&state.year-child.birthYear>=18&&
    child.faction===region.owner&&child.location===region.id&&(!child.localOrigin||child.localOrigin===entity.id)&&
    Array.isArray(state.world.dynasties?.catalog?.[child.id]?.name)&&state.world.dynasties.catalog[child.id].name.length===2).sort((a,b)=>a.birthYear-b.birthYear||a.id.localeCompare(b.id))[0];
   if(heir&&entity.controller===entity.id&&!entity.siege){
    const predecessor={id:entity.ruler.id,name:[...entity.ruler.name],...entity.lastRulerDeathAt};
    const successorId=`${entity.ruler.id}:heir:${heir.id}`;
    entity.ruler={id:successorId,name:[...state.world.dynasties.catalog[heir.id].name],birthYear:heir.birthYear,personality:'pragmatic',fictional:true};
    state.world.localRulers[successorId]={...entity.ruler,polityId:entity.id,alive:true,source:null};
    entity.lastSuccession={predecessor,successorId,successorPersonId:heir.id,year:state.year,month:state.month};
    delete entity.lastRulerDeathAt;
    entity.careerPersonId=heir.id;entity.careerActor=heir.faction;heir.localOrigin=entity.id;
    delete entity.lastCareerDepartureAt;
    entity.recognizedBy=null;delete entity.titleRecognizedAt;
    const talent={id:heir.id,actor:heir.faction,regionId:region.id,field:'provincial',found:{year:state.year,month:state.month},source:'local strongman succession'};
    state.world.localCareerTalents||=[];
    if(!state.world.localCareerTalents.some(entry=>entry.id===heir.id))state.world.localCareerTalents.push(talent);
    if(state.world.cursus){state.world.cursus.talents||=[];if(!state.world.cursus.talents.some(entry=>entry.id===heir.id))state.world.cursus.talents.push({...talent})}
    const village=region.localEntities?.find(site=>site.sponsor===entity.id&&site.controller===entity.id);
    if(village?.village)village.village.leader=[...entity.ruler.name];
    entity.influence=Math.max(0,Math.min(100,Math.floor(entity.influence/2)+strongmanNetwork(state,entity).strength*2));
   }
  }else if(person.alive!==false&&person.faction!==entity.careerActor&&!entity.lastCareerDepartureAt){
   entity.lastCareerDepartureAt={year:state.year,month:state.month};
   if(entity.allegiance===entity.careerActor)entity.allegiance=null;
   entity.influence=Math.max(0,(entity.influence||0)-10);
  }
 }
 return state;
}
// A settlement's status follows current population, production and infrastructure.
// It is a local classification, never an independent country or legal title.
export function villageDevelopment(village, {administrator = false} = {}) {
  if (!village) return {marketTown: false, fortified: false, tradingPost: false, administrativeCenter: false};
  const viable = village.population >= 700 && village.granary > 0 && village.foodProduction + village.irrigation + (village.agriculture || 0) >= village.foodNeed;
  const marketTown = viable && village.market > 0 && village.road > 0 && village.marketAccess >= 70 && village.satisfaction >= 55;
  return {
    marketTown,
    fortified: viable && village.wall > 0 && village.road > 0 && village.security >= 65,
    tradingPost: marketTown && village.population >= 850 && village.marketAccess >= 85 && village.security >= 60 && Array.isArray(village.specialty),
    administrativeCenter: marketTown && village.population >= 1000 && administrator && village.security >= 70 && village.satisfaction >= 65
  };
}
export function strongmanNetwork(state, entity) {
  if (entity?.type !== 'strongman' || !entity.procedural) return null;
  const region = host(state, entity);
  const dependent = region?.localEntities?.find(site => site.sponsor === entity.id && site.controller === entity.id);
  const village = dependent?.village;
  const person = state.world?.characters?.[entity.careerPersonId];
  const serving = person?.alive && !person.missing && !person.travel && !['seriously_ill','dying','deceased'].includes(person.health) && person.faction === entity.careerActor && region?.owner === person.faction && person.loyalty >= 40;
  const nationalOffice = serving && Object.values(state.world?.offices?.[person.faction] || {}).includes(entity.careerPersonId);
  const localOffice = serving && Object.entries(state.world?.localGovernors || {}).some(([theater,post]) =>
    post.person === entity.careerPersonId && post.faction === person.faction && person.location === theater && host(state,{theater})?.owner === person.faction);
  const relatives = serving ? [person.spouse,...(person.children || [])].filter(Boolean) : [];
  const familySupport = relatives.some(id => {
    const kin = state.world?.characters?.[id];
    const married = id === person.spouse && kin?.spouse === person.id;
    const adultChild = person.children?.includes(id) &&
      (kin?.parents?.includes(person.id) || kin?.adoptiveParents?.includes(person.id)) &&
      Number.isInteger(kin?.birthYear) && state.year - kin.birthYear >= 18;
    return kin?.alive && !kin.missing && kin.faction === person.faction &&
      (married || adultChild);
  });
  const factors = {
    landholding: !!village && village.population >= 600 && (village.agriculture > 0 || village.irrigation > 0),
    wealth: entity.treasury >= 12,
    security: !!village && village.security >= 60 && village.satisfaction >= 50,
    trade: !!village && village.market > 0 && village.road > 0 && village.marketAccess >= 70,
    military: entity.militia >= Math.max(200, entity.population * .1),
    patronage: !!entity.localCharter?.active || !!entity.allegiance,
    appointment: !!(nationalOffice || localOffice),
    family: familySupport
  };
  const strength = Object.values(factors).filter(Boolean).length;
  return {factors, strength, influence: Math.max(0, Math.min(100, Number.isInteger(entity.influence) ? entity.influence : 15 + entity.strategy * 5 + strength * 4))};
}

// A foreign war patron who never secured the district can lose a retinue
// after the service passage lapses. Old undated pledges stay in force.
function exposedWarPledge(state,entity,region) {
 const patron=entity?.allegiance;
 if(!patron || !region || region.owner===patron || !state.factions?.[patron] ||
    entity.recognizedBy===patron || !Number.isInteger(entity.access?.[patron]) ||
    entity.access[patron]>now(state) ||
    !state.wars.some(pair=>pair.includes(patron)&&pair.includes(region.owner)))return false;
 const protection=state.armies.filter(a=>a.owner===patron&&a.region===region.id&&!a.move&&a.men>0)
   .reduce((total,a)=>total+a.men,0);
 return protection<entity.militia;
}

export function strongmanIndependenceAssessment(state,entity){
 const region=entity&&host(state,entity),hostCourt=state.factions?.[region?.owner];
 const village=region?.localEntities?.find(site=>site.sponsor===entity?.id&&site.controller===entity.id)?.village;
 const network=strongmanNetwork(state,entity),ruler=state.world?.localRulers?.[entity?.ruler?.id];
 const hostAtWar=!!state.wars?.some(war=>war.includes(region?.owner));
 const date=now(state),last=entity?.lastIndependenceAttempt;
 const exposed=exposedWarPledge(state,entity,region);
 // The patron's support cannot count toward a bid against both courts.
 const supports=(network?.strength||0)-Number(exposed&&network?.factors.patronage);
 const ready=entity?.type==='strongman'&&entity.procedural&&!entity.independentFactionId&&
  entity.controller===entity.id&&region?.owner===entity.legalSovereign&&hostCourt&&ruler?.alive!==false&&
  !entity.careerPersonId&&!entity.careerMission&&!entity.npcCharterOffer&&(!entity.allegiance||exposed)&&!entity.localCharter?.active&&!entity.pending&&!entity.siege&&
  (!last||date-(last.year*12+last.month)>=24)&&
  ['ambitious','bold'].includes(entity.ruler?.personality)&&entity.strategy>=4&&
  supports>=4&&network.influence>=60&&entity.militia>=Math.max(260,entity.population*.1)&&
  entity.treasury>=18&&entity.food>=8&&village?.satisfaction>=55&&village.security>=50&&
  (hostCourt.stability<=45||hostAtWar);
 const chance=ready?Math.max(.15,Math.min(.7,.18+(network.influence-60)*.006+(45-hostCourt.stability)*.004+
  Math.max(0,entity.militia/entity.population-.1)*.5+(hostAtWar?.09:0))):0;
 return {ready:!!ready,chance,host:region?.owner||null,hostAtWar,network:supports,exposed};
}

export function strongmanFactionEconomy(state,id){
 const region=state.regions.find(item=>item.localEntities?.some(entity=>entity.independentFactionId===id));
 const chief=region?.localEntities?.find(entity=>entity.independentFactionId===id&&entity.controller===entity.id);
 if(!chief||!state.factions[id])return null;
 const village=region.localEntities.find(entity=>entity.sponsor===chief.id&&entity.controller===chief.id)?.village;
 const troops=state.armies.filter(army=>army.owner===id&&army.men>0).reduce((sum,army)=>sum+army.men,0);
 const protectedFood=village?Math.max(village.foodNeed*2,Math.ceil(village.population/350)*2):0;
 const foodTransfer=village?Math.min(2,Math.max(0,village.storedFood-protectedFood)):0;
 return {chief,village,treasuryIncome:village?.satisfaction>=40?1:0,foodTransfer,troops,manpower:Math.min(3,Math.floor(chief.population/1500))};
}

export function attemptStrongmanIndependence(state,entity){
 const assessment=strongmanIndependenceAssessment(state,entity);
 if(!assessment.ready)return {ok:false,reason:'conditions'};
 const region=host(state,entity),village=region.localEntities.find(site=>site.sponsor===entity.id&&site.controller===entity.id);
 const formerPatron=assessment.exposed?entity.allegiance:null;
 if(formerPatron){
  if(entity.lastPledgeReview===now(state))return {ok:false,reason:'reviewed'};
  entity.lastPledgeReview=now(state);
  // Keeping the pledge is still possible even for an ambitious, well-funded house.
  const resolve=Math.min(.8,.25+(strongmanNetwork(state,entity).influence-60)*.01+assessment.network*.04);
  if(roll(entity)>=resolve)return {ok:false,reason:'loyal'};
  entity.allegiance=null;
 }
 entity.treasury-=6;entity.food-=2;
 const succeeded=roll(entity)<assessment.chance;
 entity.lastIndependenceAttempt={year:state.year,month:state.month,host:assessment.host,succeeded,chance:assessment.chance,...(formerPatron?{formerPatron}:{})};
 if(succeeded){
  const id=entity.id,field=Math.min(800,Math.max(150,Math.floor(entity.militia*.35)));
  entity.militia-=field;
  const treasury=Math.floor(entity.treasury/2),food=Math.floor(entity.food/2);
  entity.treasury-=treasury;entity.food-=food;
  state.factions[id]={treasury,food,manpower:Math.floor(entity.population*.05),stability:52,legitimacy:30,tax:'normal',research:0};
  entity.independentFactionId=id;entity.claimedSovereignty=true;entity.government='emergent_household';entity.administrativeStatus='self_declared_domain';
  entity.access={};entity.tradeRights={};entity.recognizedBy=null;delete entity.titleRecognizedAt;
  const founder=createFictionalPerson(state,{name:[...entity.ruler.name],faction:id,birthYear:entity.ruler.birthYear,
   location:region.id,homeland:region.id,role:['Self-declared household ruler (fictional)','本局虚构的自称家族领袖'],origin:'institution_recruit',personalitySeed:entity.seed});
  entity.founderPersonId=founder;entity.independentLeaderPersonId=founder;state.world.characters[founder].localOrigin=entity.id;
  state.world.leadership[id]=[founder];
  state.world.localPolityObjectives||={};state.world.localPolityObjectives[id]={kind:'defend_local_domain',theater:region.id,host:assessment.host,startedAt:{year:state.year,month:state.month}};
  state.armies.push({id:`local-field:${id}`,name:['Household retinue','地方家族部曲'],owner:id,region:region.id,men:field,provisions:0,morale:Math.min(85,55+entity.strategy*4),skill:Math.max(1,Math.floor(entity.strategy/2)),experience:0,commander:[...entity.ruler.name],move:null,siege:null});
  state.relations[[id,assessment.host].sort().join(':')]=-50;
  if(!state.wars.some(war=>war.includes(id)&&war.includes(assessment.host))){
   state.wars.push([id,assessment.host]);observeOwnBilateralWar(state,id,assessment.host);
   state.world.warGenerations||={};const key=[id,assessment.host].sort().join(':');state.world.warGenerations[key]=(state.world.warGenerations[key]||0)+1;
  }
  state.knowledge||={};
  for(const actor of Object.keys(state.factions)){
   state.knowledge[actor]||={};state.knowledge[actor][id]||={reportedLeaders:[],reports:[],sightings:{}};
  }
  for(const actor of Object.keys(state.factions))state.knowledge[id][actor]||={reportedLeaders:[],reports:[],sightings:{}};
  state.controlKnowledge||={};state.controlKnowledge[id]={[region.id]:{owner:region.owner,year:state.year,month:state.month}};
  recordLocalDiscovery(state,id,entity.id,LOCAL_DISCOVERY_LEVELS.documented,'own_household');
  registerEmergentStrongmanFactions(state);
 }else{
  entity.influence=Math.max(0,entity.influence-8);
  if(village?.village)village.village.satisfaction=Math.max(0,village.village.satisfaction-5);
 }
 if(formerPatron===state.player&&state.mail?.messages){
  sendLetter(state,{senderFaction:formerPatron,senderInstitution:formerPatron,recipient:formerPatron,category:'government',priority:'important',source:region.id,
   subject:[`Service ended at ${entity.name[0]}`,`${entity.name[1]}家族终止效忠`],
   body:[`${entity.ruler.name[0]} renounced our service after passage expired. The household lacked a sufficient local garrison and ${succeeded?'declared a new court':'failed in its independence bid'}.`,`通行期限已过，我方当地驻军不足。${entity.ruler.name[1]}终止效忠，${succeeded?'宣布另立宫廷':'但独立尝试失败'}。`],
   options:['acknowledge'],context:{kind:'strongman_service_ended',polityId:entity.id,succeeded}});
 }
 if(assessment.host===state.player&&state.mail?.messages){
  const sent=sendLetter(state,{senderFaction:state.player,senderInstitution:state.player,recipient:state.player,category:'government',priority:'important',source:region.id,
   subject:succeeded?[`Household independence declared at ${entity.name[0]}`,`${entity.name[1]}地方家族宣布独立`]:[`Household independence attempt failed at ${entity.name[0]}`,`${entity.name[1]}地方家族独立图谋失败`],
   body:succeeded?[`${entity.ruler.name[0]} raised a separate fictional local court and field retinue. The household and its village remain locally controlled; the host theater's legal title did not transfer. A war now contests this claim.`,`本局虚构的${entity.ruler.name[1]}建立了独立地方宫廷和部曲。家族仍掌管自身及村落，战区法理归属未转移；新的战争将决定其主张。`]:[`${entity.ruler.name[0]} failed to establish an independent court. The household spent resources and lost local support; no new faction or legal title was created.`,`本局虚构的${entity.ruler.name[1]}未能建立独立宫廷。家族耗费资源并失去地方支持；没有出现新政权或新法理归属。`],
   options:['acknowledge'],eventId:`strongman-independence:${entity.id}:${state.year}:${state.month}`,context:{kind:'strongman_independence',polityId:entity.id,succeeded}});
  if(sent.ok){sent.letter.arrival=now(state);sent.letter.delivery='received'}
 }
 return {ok:true,succeeded,factionId:succeeded?entity.id:null,chance:assessment.chance};
}

export function strongmanReconciliationQuote(state,id,actor=state.player){
 const entity=localEntity(state,id),region=entity&&host(state,entity),court=state.factions?.[id],hostCourt=state.factions?.[actor];
 if(!entity?.independentFactionId||entity.independentFactionId!==id||!court||!hostCourt||region?.owner!==actor||actor===id)return {ok:false,reason:'authority'};
 if(entity.controller!==id||entity.siege||entity.pending||entity.reconciliationOffer)return {ok:false,reason:'busy'};
 if(!state.wars.some(war=>war.includes(actor)&&war.includes(id)))return {ok:false,reason:'not_at_war'};
 if(localDiscoveryLevel(state,actor,id)<LOCAL_DISCOVERY_LEVELS.identified)return {ok:false,reason:'unknown'};
 if(entity.lastReconciliationAt&&now(state)-(entity.lastReconciliationAt.year*12+entity.lastReconciliationAt.month)<12)return {ok:false,reason:'cooldown'};
 if(hostCourt.treasury<8)return {ok:false,reason:'resources'};
 return {ok:true,treasury:8,months:2};
}

export function offerStrongmanReconciliation(state,id,actor=state.player){
 const quote=strongmanReconciliationQuote(state,id,actor);if(!quote.ok)return quote;
 const entity=localEntity(state,id);state.factions[actor].treasury-=quote.treasury;
 entity.reconciliationOffer={actor,remaining:quote.months,lastAdvancedAt:now(state),sentYear:state.year,sentMonth:state.month,escrow:5};
 entity.lastReconciliationAt={year:state.year,month:state.month};
 return {ok:true,months:quote.months,cost:quote.treasury};
}

function settleStrongmanReconciliation(state,entity,region){
 const offer=entity.reconciliationOffer;if(!offer||offer.lastAdvancedAt===now(state))return;
 offer.lastAdvancedAt=now(state);if(--offer.remaining>0)return;
 const actor=offer.actor,court=state.factions[entity.id],hostCourt=state.factions[actor];
 const valid=!!(court&&hostCourt&&region.owner===actor&&entity.controller===entity.id&&!entity.siege&&
  state.wars.some(war=>war.includes(actor)&&war.includes(entity.id)));
 const field=state.armies.filter(army=>army.owner===entity.id&&army.men>0).reduce((sum,army)=>sum+army.men,0);
 const hostForce=state.armies.filter(army=>army.owner===actor&&army.region===region.id&&army.men>0).reduce((sum,army)=>sum+army.men,0);
 const chance=Math.max(.15,Math.min(.85,.38+(hostForce-field)/5000+(55-court.stability)*.003+(40-court.food)*.002-(entity.influence-50)*.002));
 const accepted=valid&&roll(entity)<chance;
 if(accepted){
  court.treasury+=offer.escrow;
  state.wars=state.wars.filter(war=>!(war.includes(actor)&&war.includes(entity.id)));
  state.relations[[actor,entity.id].sort().join(':')]=15;
  entity.reconciledWith=actor;entity.lastReconciliation={actor,accepted:true,year:state.year,month:state.month};
  state.world.localPolityObjectives[entity.id]={...state.world.localPolityObjectives[entity.id],kind:'hold_autonomous_court',reconciledAt:{year:state.year,month:state.month}};
 }else{
  if(hostCourt)hostCourt.treasury+=offer.escrow;
  entity.lastReconciliation={actor,accepted:false,year:state.year,month:state.month,reason:valid?'refused':'conditions_changed'};
 }
 entity.reconciliationOffer=null;
 if(actor===state.player){const sent=sendLetter(state,{senderFaction:actor,senderInstitution:actor,recipient:actor,category:'government',priority:'important',source:region.id,
  subject:accepted?[`Armistice with ${entity.name[0]}`,`与${entity.name[1]}达成停战`]:[`No armistice with ${entity.name[0]}`,`与${entity.name[1]}未达成停战`],
  body:accepted?[`The household court accepted five treasury and ended its war with us. It keeps its own court, village and retinue; the theater's legal owner did not change.`,`地方宫廷收取五国库并结束与本方的战争。其宫廷、村落和部曲仍由自己掌管，战区法理归属未变。`]:[`The household court did not accept the armistice, or control changed before the envoy returned. Five treasury was refunded; three treasury was spent on the envoy.`,`地方宫廷未接受停战，或使者返回前控制局势已变化。五国库已退还，三国库信使费已支出。`],
  options:['acknowledge'],eventId:`strongman-reconciliation:${entity.id}:${offer.sentYear}:${offer.sentMonth}`,context:{kind:'strongman_reconciliation',polityId:entity.id,accepted}});if(sent.ok){sent.letter.arrival=now(state);sent.letter.delivery='received'}}
}
export function localEntityRevenue(state, actor) {
  let revenue = 0;
  for (const region of state.regions.filter(item => item.owner === actor)) for (const entity of region.localEntities || []) {
    if (entity.type === 'roman_town' && !localTruce(state,region,entity)) revenue += (entity.fiscalWeight ?? 1) * (entity.controller === actor ? entity.resistance >= 60 ? 0 : 1 : -1);
    if (['city_state','microstate','tribe','strongman'].includes(entity.type)) {
      if (entity.controller === actor && entity.resistance < 60) revenue += entity.administrativeStatus === 'administered' ? entity.type === 'city_state' ? 3 : 2 : entity.type === 'city_state' ? 2 : 1;
      else if (entity.controller === entity.id && (entity.access[actor] > now(state) || entity.overlord === actor)) revenue++;
    }
    if (entity.type === 'village' && entity.controller === actor && entity.village?.market > 0 && entity.village.satisfaction >= 40) {
      const development=villageDevelopment(entity.village,{administrator:!!localAdministrator(state,entity.id)});
      revenue += 1 + Number(development.marketTown) + Number(development.tradingPost) + Number(development.administrativeCenter);
    }
  }
  return revenue;
}

export function initializeLocalEntities(state, {opening = false} = {}) {
  if (!opening) return state; // Old saves cannot establish an unmodeled city's intervening history.
  for (const template of LOCAL_ENTITY_TEMPLATES) {
    const region = state.regions.find(region => region.id === template.theater);
    if (!region) continue;
    region.localEntities ||= [];
    if (region.localEntities.some(entity => entity.id === template.id)) continue;
    region.localEntities.push({
      ...structuredClone(template),
      ...(template.type==='provincial_town'?townProfile(template.size,2,49149):{}),
      controller: template.initialController || template.id,
      legalSovereign: template.initialController || template.id,
      militaryOccupier: null,
      administrativeStatus: template.initialController ? 'integrated' : 'self_governing',
      overlord: null,
      access: {},
      pending: null,
      siege: null,
      administrationProject: null,
      resistance: 0,
      lastOfferAt: {},
      seed: 49149
    });
  }
  return initializeLocalRulers(state);
}

function dependentStrongmanVillage(template,region){
 const draw=salt=>{
  let value=(template.seed^salt)>>>0;
  value=Math.imul(value^(value>>>16),0x7feb352d);
  value=Math.imul(value^(value>>>15),0x846ca68b);
  return ((value^(value>>>16))>>>0)/4294967296;
 };
 const population=Math.max(350,Math.min(1200,Math.round(template.population*.35/50)*50));
 const foodNeed=Math.max(2,Math.ceil(population/350));
 const storedFood=Math.min(12,foodNeed*2+Math.floor(draw(0x51f15e)*5));
 const foodProduction=foodNeed+1+Math.floor(draw(0x134c70)*2);
 const treasury=Math.max(1,Math.min(4,Math.round(population/450*(.8+draw(0x71ea50)*.4))));
 return {id:`generated-village:${template.theater}`,type:'village',theater:template.theater,
  coordinates:[template.coordinates[0]+.09,template.coordinates[1]-.07],
  name:[`${template.name[0]} Hamlet`,`${template.name[1]}附属村落`],
  historical:false,procedural:true,proceduralVillage:true,spatialAccuracy:'fictional_approximate_point',
  description:['Fictional village under a local strongman. Its position, people and production are simulated; the chief has no recognized sovereign title here.','架空地方豪强控制的村落。地点、人口和产粮均为模拟；首领并未在此获得承认的主权。'],
  controller:template.id,legalSovereign:region.owner,militaryOccupier:null,administrativeStatus:'local_dependency',
  sponsor:template.id,lastHostOwner:region.owner,lastPatronController:template.id,overlord:null,access:{},pending:null,siege:null,administrationProject:null,
  resistance:0,lastOfferAt:{},militia:0,fort:0,treasury,food:storedFood,seed:template.seed,
  village:{population,leader:[...template.ruler.name],specialty:template.theater==='parthia'?['pastoral food','畜牧食物']:['grain','谷物'],storedFood,
   foodProduction,foodNeed,granary:0,irrigation:0,market:0,well:0,road:0,wall:0,shrine:0,agriculture:0,workshop:0,
   satisfaction:62,security:55,marketAccess:45,project:null,localIssue:null}};
}

// Difficulty is selected after the opening state is assembled. Only new
// campaigns call this; loaded campaigns retain every local polity and value.
export function generateOpeningLocalPolities(state,difficulty,seed){
 if(state.world?.localGeneration)return state;
 if(!LOCAL_GENERATION_BANDS[difficulty])throw new Error('Invalid local generation difficulty');
 const number=seed>>>0;
 const hash=id=>[...id].reduce((value,char)=>Math.imul(value^char.charCodeAt(0),16777619)>>>0,number);
 for(const region of state.regions)for(const entity of region.localEntities||[]){
  if(isLocalTown(entity))entity.seed=hash(`${entity.id}:decisions`);
  if(entity.type==='provincial_town'){
   const tier=['travel','beginner','standard','hard','expert'].indexOf(difficulty);
   Object.assign(entity,townProfile(entity.size,tier,hash(`${entity.id}:stores`)));
  }
 }
 for(const id of ['massilia','bibracte','commagene','chalcis']){
  const entity=localEntity(state,id);if(!entity)continue;
  const profile=historicalLocalProfile(hash(id),difficulty,entity.type,id==='massilia'?1.15:1);
  Object.assign(entity,profile,{seed:hash(`${id}:decisions`)});
  if(id==='massilia')Object.assign(entity,historicalCivicLeadership(hash(id),difficulty,state.year));
 }
 const candidates=generatedLocalPolities(number,difficulty,new Set(state.regions.map(region=>region.id)),state.year);
 for(const template of candidates){
  const region=host(state,template);if(!region)continue;
  region.localEntities||=[];
  if(region.localEntities.some(entity=>entity.id===template.id))continue;
  region.localEntities.push({...template,controller:template.id,legalSovereign:template.id,militaryOccupier:null,
   administrativeStatus:template.type==='strongman'?'personal_rule':'self_governing',overlord:null,allegiance:null,access:{},pending:null,siege:null,administrationProject:null,
   resistance:0,lastOfferAt:{}});
  if(template.type==='strongman'){
   const strongman=region.localEntities.at(-1);strongman.legalSovereign=region.owner;strongman.claimedSovereignty=false;
   if(!region.localEntities.some(entity=>entity.id===`generated-village:${template.theater}`))region.localEntities.push(dependentStrongmanVillage(template,region));
  }
 }
 const cities=state.regions.flatMap(region=>region.localEntities||[]).filter(entity=>entity.type==='city_state'&&entity.controller===entity.id);
 const cityVillages=generatedCityHinterlands(number,difficulty,cities,state.year);
 for(const template of cityVillages){
  const region=host(state,template);if(!region)continue;
  region.localEntities||=[];
  if(region.localEntities.some(entity=>entity.id===template.id))continue;
  region.localEntities.push({...template,controller:template.sponsor,legalSovereign:template.sponsor,militaryOccupier:null,
   administrativeStatus:'local_dependency',lastHostOwner:region.owner,lastPatronController:template.sponsor,
   overlord:null,access:{},pending:null,siege:null,administrationProject:null,resistance:0,lastOfferAt:{}});
 }
 const independentVillages=generatedIndependentVillages(number,difficulty,new Set(state.regions.map(region=>region.id)),state.year);
 for(const template of independentVillages){
  const region=host(state,template);if(!region)continue;
  region.localEntities||=[];
  if(region.localEntities.some(entity=>entity.id===template.id))continue;
  region.localEntities.push({...template,controller:region.owner,legalSovereign:region.owner,militaryOccupier:null,administrativeStatus:'integrated',
   overlord:null,access:{},pending:null,siege:null,administrationProject:null,resistance:0,lastOfferAt:{}});
 }
 const nomads=generatedNomadicCommunities(number,difficulty,new Set(state.regions.map(region=>region.id)),state.year);
 for(const template of nomads){
  const region=host(state,template);if(!region)continue;
  region.localEntities||=[];
  if(region.localEntities.some(entity=>entity.id===template.id))continue;
  region.localEntities.push({...template,controller:template.id,legalSovereign:region.legalSovereign??region.owner,claimedSovereignty:false,militaryOccupier:null,administrativeStatus:'seasonal_camp',overlord:null,allegiance:null,access:{},pending:null,siege:null,administrationProject:null,resistance:0,lastOfferAt:{}});
 }
 const wilds=generatedWildernessSites(number,new Set(state.regions.map(region=>region.id)));
 for(const template of wilds){
  const region=host(state,template);if(!region)continue;
  region.localEntities||=[];
  if(region.localEntities.some(entity=>entity.id===template.id))continue;
  region.localEntities.push({...template,controller:null,legalSovereign:region.owner,militaryOccupier:null,administrativeStatus:'unadministered_land',overlord:null,access:{},pending:null,siege:null,administrationProject:null,resistance:0,militia:0,fort:0,treasury:0,food:0,lastOfferAt:{}});
 }
 state.world.localGeneration={version:5,seed:number,difficulty,count:candidates.length,cityVillageCount:cityVillages.length,independentVillageCount:independentVillages.length,nomadCount:nomads.length,wildernessCount:wilds.length};
 return initializeLocalRulers(state);
}

// The envoy's report offers one follow-up during the normal negotiating pause.
// A counteroffer is tied to this ruler and site, never to the entire theater.
function localMilitaryPressure(state,entity,actor){
 const army=state.armies.filter(unit=>unit.owner===actor&&unit.region===entity.theater&&!unit.move).reduce((total,unit)=>total+unit.men,0);
 return army/Math.max(500,entity.militia);
}
const councilType=e=>['city_state','microstate','tribe'].includes(e?.type);
const autonomousPartner=(s,e,actor)=>councilType(e)&&e.controller===e.id&&e.legalSovereign===e.id&&
 !e.independentFactionId&&!e.overlord&&!e.siege&&!e.militaryOccupier&&e.id!==actor&&
 s.world?.localRulers?.[e.ruler?.id]?.alive===true&&!s.wars.some(pair=>pair.includes(actor)&&pair.includes(e.id));

function adjustLocalTreasury(s,actor,amount){
 const faction=s.factions[actor];
 faction.treasury+=amount;
 if(s.localCampaign?.id===actor){
  const seat=localEntity(s,actor);
  if(seat)seat.treasury=faction.treasury;
 }
}

export function answerLocalRefusal(s,m,choice){
 const c=m?.context,actor=s.player,entity=localEntity(s,c?.polityId),current=now(s);
 const unavailable={ok:false,reason:'changed_state'};
 if(!entity||!s.mail.messages.includes(m)||m.delivery!=='received'||m.recipient!==actor||m.senderFaction!==actor||
  !m.options.includes(choice)||m.responses.length||m.archived||m.source!==entity.theater||
  c.kind!=='local_contact_result'||c.proposal!=='access'||c.accepted!==false||c.replyTo||
  !Number.isInteger(m.expires)||current>m.expires||current<m.arrival||m.expires!==m.arrival+3||
  entity.lastOutcome?.mailId!==m.id||entity.lastOutcome?.actor!==actor||entity.lastOutcome.accepted!==false||
  entity.lastOutcome.proposal!=='access'||entity.pending||entity.ruler?.id!==c.rulerId||
  !autonomousPartner(s,entity,actor)||entity.access[actor]>current)return unavailable;
 const funds=s.factions[actor].treasury;
 if(choice==='local_explanation'){
  if(funds<2)return {ok:false,reason:'resources'};
  const grounds=c.guarded?
   ['The council cited the cost of guarding the gates and saw little reason to admit troops without compensation.','议事会指出，守卫城门需要开支，缺少补偿时不愿接纳驻军。']:
   ['The council would not commit its gates to foreign troops. It treats civilian trade as a separate question.','议事会不愿向外军开放城门，民间贸易可另案商议。'];
  const result=sendLetter(s,{senderInstitution:entity.id,senderFaction:entity.id,recipient:actor,source:entity.theater,
   destination:m.destination,threadId:m.threadId,category:'government',priority:'important',
   subject:['Reply to our inquiry at '+entity.name[0],entity.name[1]+'的通行说明'],
   body:[entity.name[0]+' · '+grounds[0]+' No right of passage was granted.',entity.name[1]+' · '+grounds[1]+' 本次询问未获通行权。'],
   options:['acknowledge'],context:{kind:'local_refusal_explanation',rulerId:c.rulerId,polityId:entity.id,replyTo:m.id}});
  if(!result.ok)return unavailable;
  result.letter.senderName=[...entity.ruler.name];
  // Both legs take time. The report travels through the usual loss checks.
  result.letter.arrival+=result.letter.arrival-current;
  adjustLocalTreasury(s,actor,-2);
  return {ok:true,body:['Our envoy requested reasons. The round trip costs 2 treasury.','已请使者查问缘由，往返信使费为2国库。']};
 }
 if(choice==='local_abandon'){
  entity.lastOfferAt[actor]=current;
  return {ok:true,body:['Negotiations at this site are suspended for six months.','已停止此次交涉，六个月内不再向该地提案。']};
 }
 const trade=choice==='local_trade_instead';
 if(!trade&&choice!=='local_compensate')return unavailable;
 const proposal=trade?'trade':'access';
 const quote=contactTerms(s,entity.id,actor,proposal,true);
 if(!quote.ok)return quote;
 if(!trade&&funds<12)return {ok:false,reason:'resources'};
 adjustLocalTreasury(s,actor,trade?-quote.cost:-2);
 entity.lastOfferAt[actor]=current;
 entity.pending={actor,proposal,remaining:2,sentYear:s.year,sentMonth:s.month,lastAdvancedAt:current,localReplyTo:m.id};
 return {ok:true,body:trade?
  ['Our envoy will negotiate trade for two months. The mission costs 10 treasury and grants no passage.','改谈地方贸易，为期两个月，花费10国库，未获通行权。']:
  ['Our courier took 2 treasury. In two months we must have 10 more to pay for passage if approved.','已支付2国库信使费。两个月后若对方同意，届时须有10国库支付通行补偿。']};
}

function reportLocalOffer(state,entity,pending,accepted){
 if(pending.actor!==state.player)return null;
 const zhName=entity.name[1],enName=entity.name[0];
 const ruler=state.world?.localRulers?.[entity.ruler?.id];
 const officialEn=ruler?.name?.[0]||'the local council',officialZh=ruler?.name?.[1]||'当地议事机构';
 const kind=pending.proposal==='access'?'access':pending.proposal==='trade'?'trade':pending.proposal==='supplies'?'supplies':pending.proposal==='protectorate'?'protectorate':pending.proposal==='service'?'service':pending.proposal==='recognition'?'recognition':pending.proposal==='pasture'?'pasture':pending.proposal==='incorporation'?'incorporation':'submission';
 const subject={access:[`Access reply from ${enName}`,`${zhName}的通行答复`],trade:[`Trade reply from ${enName}`,`${zhName}的贸易答复`],supplies:[`Supply reply from ${enName}`,`${zhName}的粮食答复`],protectorate:[`Protectorate reply from ${enName}`,`${zhName}的附属答复`],service:[`Service reply from ${enName}`,`${zhName}的效忠答复`],recognition:[`Title reply from ${enName}`,`${zhName}的称号答复`],pasture:[`Pasture reply from ${enName}`,`${zhName}的牧地答复`],incorporation:[`Incorporation reply from ${enName}`,`${zhName}的并入答复`],submission:[`Submission reply from ${enName}`,`${zhName}的归降答复`]}[kind];
 const outcome=accepted?['accepted','接受']:['refused','拒绝'];
 const body=kind==='incorporation'?(accepted?
  [`${officialEn} agreed to join the city after three months of negotiation. Fifteen treasury was placed in the local treasury; the three-treasury courier fee was spent. Only ${enName}'s own site and legal title changed, not the surrounding theater or any military border.`,`${officialZh}经三个月商谈同意并入城邦。15国库留作当地财库，3国库信使费用已支出；只变更${zhName}这一据点的控制与法理归属，周围战区及军事边界不变。`]:
  [`${officialEn} refused incorporation. Fifteen treasury held for the local community was returned; the three-treasury courier fee was spent. No title or control changed.`,`${officialZh}拒绝并入。预留给当地社群的15国库已退还，3国库信使费用已支出；控制与法理归属均未改变。`]):kind==='supplies'?(accepted?
  [`${officialEn} supplied 6 food from ${enName}'s finite stores for the 10 treasury held in escrow. The 2-treasury courier fee was spent. No passage or political title changed.`,`${officialZh}从${zhName}有限的存粮中交付6粮食，收取预存的10国库；2国库信使费用已支出。通行权及法理归属均未改变。`]:
  [`${officialEn} did not supply food from ${enName}. The 10-treasury price held in escrow was returned; the 2-treasury courier fee was spent.`,`${officialZh}未能从${zhName}交付粮食；预存的10国库货款已退回，2国库信使费用已支出。`]):
  [`Our envoy reports that ${officialEn} has ${outcome[0]} the ${kind} proposal at ${enName}.`,
   `我方使者回报：${officialZh}已${outcome[1]}向${zhName}提出的${{access:'通行',trade:'地方贸易',protectorate:'自治附属',service:'个人效忠',recognition:'承认地方称号',pasture:'牧地协定',submission:'归降'}[kind]}提议。`];
 if(kind==='protectorate'&&accepted){
  body[0]+=' The council owes one treasury each December. It retains self-rule and its own army. We have site access only.';
  body[1]+=' 当地议事会每年十二月缴纳1国库，仍保有自治权与军队。我方仅获据点通行权。';
 }
 const appeal=kind==='access'&&!accepted&&!pending.introduction&&!pending.localReplyTo&&autonomousPartner(state,entity,pending.actor);
 const original=pending.localReplyTo&&state.mail.messages.find(m=>m.id===pending.localReplyTo);
 if(original&&!accepted){
  body[0]='Our envoy could not conclude a new '+(kind==='trade'?'trade':'access')+' agreement at '+enName+'.';
  body[1]='使者未能在'+zhName+'谈妥新的'+(kind==='trade'?'贸易':'通行')+'协定。';
 }
 if(appeal){
  body[0]+=' Our envoy can return within three months to request reasons, offer compensation or discuss trade. Permission here covers only this site.';
  body[1]+=' 三个月内可请使者追问缘由、提出补偿或改谈贸易。即使获准也仅限该据点。';
 }
 if(original&&kind==='access'){
  body[0]+=accepted?' We paid 10 treasury for 24 months of access to this site only.':' No compensation was paid. This offer granted no rights.';
  body[1]+=accepted?' 已付10国库，获准在该据点通行24个月。':' 未支付补偿，本次提案未授予通行权。';
 }
 if(entity.siege&&!accepted){
  body[0]='The siege of '+enName+' interrupted negotiations. No terms were signed.'+(entity.lastOutcome.refunded?' The reserved '+entity.lastOutcome.refunded+' treasury was returned.':'');
  body[1]=zhName+'遭到围攻，谈判中断，未签署协定。'+(entity.lastOutcome.refunded?'已退回预留的'+entity.lastOutcome.refunded+'国库。':'');
 }
 if(pending.introduction&&entity.lastOutcome.interrupted){
  body[0]='The introduction could not be confirmed on arrival. No terms were signed.';
  body[1]='送达时未能核实引荐或通行条件，未签署协定。';
 }
 const options=appeal?['local_explanation','local_compensate','local_trade_instead','war_council','local_abandon','acknowledge']:['acknowledge'];
 const sent=sendLetter(state,{senderFaction:pending.actor,senderInstitution:pending.actor,recipient:pending.actor,category:'government',
  subject,body,options,source:entity.theater,priority:appeal||original?'important':'routine',threadId:original?.threadId,
  ...(appeal?{expires:now(state)+3}:{}),
  eventId:`local:${entity.id}:${kind}:${pending.sentYear}:${pending.sentMonth}`,
  context:{kind:'local_contact_result',polityId:entity.id,proposal:kind,accepted,
   ...(appeal?{guarded:entity.treasury>=25&&localMilitaryPressure(state,entity,pending.actor)<2}:{}),...(original?{replyTo:original.id}:{}),...(pending.introduction?{introduction:pending.introduction,interrupted:!!entity.lastOutcome.interrupted}:
    {rulerId:ruler?.id||null,rulerName:ruler?.name||null})}});
 if(!sent.ok)return null;
 // The negotiation's existing multi-month delay includes the envoy's return trip.
 sent.letter.arrival=now(state);sent.letter.delivery='received';
 return sent.letter.id;
}

// Campaign month indices are negative before the common era. A missing
// expiry cannot use zero, which would grant centuries of apparent rights.
export function localRightsMonths(s,entity,actor){
 const remaining=until=>Number.isInteger(until)?Math.max(0,until-now(s)):0;
 return {access:remaining(entity.access?.[actor]),trade:remaining(entity.tradeRights?.[actor])};
}

export function localContactQuote(state, id, actor = state.player, proposal = 'access', introduction=null) {
  return contactTerms(state,id,actor,proposal,false,introduction);
}

function contactTerms(state,id,actor,proposal,reopening,introduction=null) {
  const entity = localEntity(state, id), faction = state.factions[actor];
  if (!entity || !faction || !['access', 'trade','supplies','protectorate','service','recognition','pasture','incorporation'].includes(proposal)) return {ok: false, reason: 'unavailable'};
  if(entity.independentFactionId)return {ok:false,reason:'independent_court'};
  if(['trade','supplies'].includes(proposal)&&!['city_state','microstate','tribe'].includes(entity.type))return {ok:false,reason:'unavailable'};
  if((['service','recognition'].includes(proposal)&&entity.type!=='strongman')||(proposal==='pasture'&&entity.type!=='nomadic')||(entity.type==='nomadic'&&proposal!=='pasture')||(proposal==='protectorate'&&entity.type==='strongman'))return {ok:false,reason:'unavailable'};
  if (entity.controller !== entity.id) return {ok: false, reason: 'controlled'};
  if (entity.pending || entity.siege) return {ok: false, reason: 'busy'};
  const theater = host(state, entity), neighbors = ROUTES.filter(([a, b]) => a === entity.theater || b === entity.theater).map(([a, b]) => a === entity.theater ? b : a);
  const frontierEnvoy = state.armies.some(army => {
    if (army.owner !== actor || army.men <= 0 || army.move || ![entity.theater, ...neighbors].includes(army.region)) return false;
    const station = state.regions.find(region => region.id === army.region);
    if (!station) return false;
    const passage = militaryAccessStatus(state, actor, station.id, station.owner);
    return passage.allowed && !['war', 'unconfirmed'].includes(passage.basis);
  });
  if(introduction!==null){
    if(proposal!=='access'||actor!==state.player||!introducedPassage(state,entity,actor,introduction))return {ok:false,reason:'no_contact'};
  }else if (theater.owner !== actor && !state.regions.some(region => neighbors.includes(region.id) && region.owner === actor) && !neighboringCityCouncil(state,entity,actor) && !frontierEnvoy) return {ok: false, reason: 'no_contact'};
  if(proposal==='incorporation'&&!canIncorporateLocalPolity(state,entity,actor))return {ok:false,reason:'not_eligible'};
  if(proposal==='trade'&&!localMarketReach(state,entity,actor)||proposal==='supplies'&&!localTradeOpen(state,entity,actor))return {ok:false,reason:'trade_route_closed'};
  if(proposal==='trade'&&entity.food-2<Math.max(4,Math.ceil((entity.population||3000)/3000)))return {ok:false,reason:'no_surplus'};
  if(proposal==='supplies'&&entity.food-SUPPLY_FOOD<Math.max(4,Math.ceil((entity.population||3000)/3000)))return {ok:false,reason:'no_surplus'};
  if(proposal==='supplies'&&faction.food>=20)return {ok:false,reason:'no_need'};
  if (proposal === 'recognition' && (theater.owner !== actor || entity.allegiance && entity.allegiance !== actor)) return {ok: false, reason: 'no_authority'};
  if(['service','recognition'].includes(proposal)&&!localRulerKnown(state,actor,entity))return {ok:false,reason:'unknown'};
  if(['service','recognition'].includes(proposal)&&state.world?.localRulers?.[entity.ruler?.id]?.alive===false)return {ok:false,reason:'unavailable'};
  if (!reopening && entity.lastOfferAt[actor] != null && now(state) - entity.lastOfferAt[actor] < 6) return {ok: false, reason: 'cooldown'};
  if (proposal === 'access' && entity.overlord === actor) return {ok: false, reason: 'already_subject'};
  if (proposal === 'access' && entity.access[actor] > now(state)) return {ok: false, reason: 'already_granted'};
  if (proposal === 'trade' && entity.tradeRights?.[actor] > now(state)) return {ok: false, reason: 'already_granted'};
  if (proposal === 'protectorate' && entity.overlord) return {ok: false, reason: 'already_subject'};
  if(proposal==='service'&&entity.allegiance)return {ok:false,reason:'already_affiliated'};
  if(proposal==='recognition'&&entity.recognizedBy===actor)return {ok:false,reason:'already_recognized'};
  if(proposal==='pasture'&&entity.pastureRights?.[actor]>now(state))return {ok:false,reason:'already_granted'};
  const cost = proposal === 'access' ? 8 : proposal==='trade'?10:proposal==='supplies'?SUPPLY_PRICE+SUPPLY_COURIER:proposal==='service'?12:proposal==='recognition'?8:proposal==='pasture'?6:proposal==='incorporation'?18:16;
  if (faction.treasury < cost) return {ok: false, reason: 'resources'};
  return {ok: true, cost, months: ['protectorate','incorporation'].includes(proposal) ? 3 : 2};
}

export function offerLocalContact(state, id, actor = state.player, proposal = 'access', introduction=null) {
  const quote = localContactQuote(state, id, actor, proposal,introduction);
  if (!quote.ok) return quote;
  const entity = localEntity(state, id);
  adjustLocalTreasury(state,actor,-quote.cost);
  entity.lastOfferAt[actor] = now(state);
  entity.pending = {actor, proposal, remaining: quote.months, sentYear: state.year, sentMonth: state.month,
    ...(introduction?{introduction,lastAdvancedAt:now(state)}:{}),...(proposal==='supplies'?{escrow:SUPPLY_PRICE,lastAdvancedAt:now(state)}:proposal==='incorporation'?{escrow:15}:{})};
  return {ok: true, months: quote.months};
}

// Personal allegiance does not automatically turn a chief into a court
// officer. The host must invite the known person and wait for the escort.
export function localCareerQuote(state,id,actor=state.player){
 const entity=localEntity(state,id),region=entity&&host(state,entity);
 if(entity?.type!=='strongman'||!entity.procedural||!entity.ruler?.fictional||!state.factions[actor])return {ok:false,reason:'unavailable'};
 if(entity.independentFactionId)return {ok:false,reason:'independent_court'};
 if(entity.allegiance!==actor||region?.owner!==actor||entity.controller!==entity.id)return {ok:false,reason:'authority'};
 if(localDiscoveryLevel(state,actor,id)<LOCAL_DISCOVERY_LEVELS.identified)return {ok:false,reason:'unknown'};
 if(entity.pending||entity.siege||entity.careerMission)return {ok:false,reason:'busy'};
 if(entity.careerPersonId)return {ok:false,reason:'already_recruited'};
 if(state.world?.localRulers?.[entity.ruler.id]?.alive===false)return {ok:false,reason:'unavailable'};
 if(state.factions[actor].treasury<6)return {ok:false,reason:'resources'};
 return {ok:true,treasury:6,months:2};
}

export function inviteLocalCareer(state,id,actor=state.player){
 const quote=localCareerQuote(state,id,actor);if(!quote.ok)return quote;
 const entity=localEntity(state,id);state.factions[actor].treasury-=quote.treasury;
 entity.careerMission={actor,remaining:quote.months,lastAdvancedAt:now(state),sentYear:state.year,sentMonth:state.month};
 return {ok:true,months:quote.months,cost:quote.treasury};
}

function settleLocalCareer(state,entity,region){
 const mission=entity.careerMission;if(!mission||mission.lastAdvancedAt===now(state))return;
 mission.lastAdvancedAt=now(state);if(--mission.remaining>0)return;
 const actor=mission.actor,accepted=!!(state.factions[actor]&&region.owner===actor&&entity.allegiance===actor&&entity.controller===entity.id&&!entity.siege&&!entity.careerPersonId&&state.world?.localRulers?.[entity.ruler.id]?.alive!==false);
 entity.careerMission=null;
 if(accepted){
  const id=createFictionalPerson(state,{name:[...entity.ruler.name],faction:actor,birthYear:entity.ruler.birthYear,location:region.id,homeland:region.id,sex:'unknown',culture:['Fictional local campaign culture','本局虚构地方文化'],role:['Local chief in court service (fictional)','入朝效力的虚构地方首领'],origin:'institution_recruit',personalitySeed:entity.seed,ambition:entity.ruler.personality==='ambitious'?70:entity.ruler.personality==='bold'?60:40,wealth:Math.min(20,Math.floor(entity.treasury/4))});
  const person=state.world.characters[id];person.education=Math.min(95,35+entity.strategy*9);person.influence=strongmanNetwork(state,entity).influence;person.loyalty=60;person.localOrigin=entity.id;
  entity.careerPersonId=id;entity.careerActor=actor;
  const talent={id,actor,regionId:region.id,field:'provincial',found:{year:state.year,month:state.month},source:'local strongman invitation'};
  state.world.localCareerTalents||=[];state.world.localCareerTalents.push(talent);
  if(state.world.cursus){state.world.cursus.talents||=[];state.world.cursus.talents.push({...talent})}
 }
 entity.lastCareerOutcome={actor,accepted,year:state.year,month:state.month,personId:accepted?entity.careerPersonId:null};
 if(actor===state.player){const letter=sendLetter(state,{senderFaction:actor,senderInstitution:actor,recipient:actor,category:'government',source:region.id,priority:'routine',subject:accepted?[`Chief ${entity.ruler.name[0]} reached our court`,`${entity.ruler.name[1]}抵达本方宫廷`]:[`Chief ${entity.ruler.name[0]} could not enter service`,`${entity.ruler.name[1]}未能入朝`],body:accepted?[`The fictional local chief can now be considered for an eligible administrative post. The household still controls its village and the legal title of the theater is unchanged.`,`这位本局虚构地方首领现可按任职资格接受行政任命。其家族仍控制村落，战区法理归属没有变化。`]:[`The invitation failed because local allegiance or control changed before the escort arrived. The 6-treasury escort cost was spent; no person entered the court.`,`护送抵达前地方效忠或控制权发生变化，邀请失败。6国库护送费用已支出，无人进入宫廷。`],options:['acknowledge'],eventId:`local-career:${entity.id}:${mission.sentYear}:${mission.sentMonth}`,context:{kind:'local_career_result',polityId:entity.id,accepted,personId:accepted?entity.careerPersonId:null}});if(letter.ok){letter.letter.arrival=now(state);letter.letter.delivery='received'}}
}

// A grain-poor court can ask a known neighbour to run an exposed town's
// civil granary for one year. This is not a change of title or a military
// occupation. Only AI principals can sign, and each rechecks its own position.
const grainRoad=(state,region,source,hostId,steward)=>{
  if (!source || !state.factions[hostId] || source.owner!==steward || region.owner!==hostId ||
      !ROUTES.some(([a,b,kind])=>kind!=='sea'&&
        (a===source.id&&b===region.id || b===source.id&&a===region.id))) return false;
  return nonMilitaryAccessStatus(state,steward,region.id,hostId,'commercial').allowed &&
    nonMilitaryAccessStatus(state,hostId,source.id,steward,'diplomatic').allowed;
};

function needsSteward(state,region,town) {
  const owner=region.owner, court=state.factions[owner];
  return court && court.food<=5 && court.treasury<25 && town.treasury>=8 &&
    town.food<=Math.ceil(town.population/1000)+3 &&
    region.legalSovereign===owner && region.administrativeStatus==='integrated' &&
    town.controller===owner && town.legalSovereign===owner && town.administrativeStatus==='integrated' &&
    !town.militaryOccupier && town.resistance<60 && !town.siege && !town.pending &&
    !town.foothold && !town.administrationProject && !localAdministrator(state,town.id) &&
    !state.armies.some(a=>a.region===region.id&&!a.move&&(a.siege||a.owner===owner&&a.men>=1000));
}

function exportingGranary(source,steward) {
  return source?.localEntities?.find(t=>t.type==='provincial_town'&&t.controller===steward&&
    t.legalSovereign===steward&&t.administrativeStatus==='integrated'&&!t.siege&&!t.pending&&
    t.resistance<60&&t.food>=Math.max(4,Math.ceil(t.population/1000))+6);
}

function canSupplyTown(state,region,town,source,steward) {
  const donor=state.factions[steward];
  return donor && donor.food>=24 && donor.stability>=45 && exportingGranary(source,steward) &&
    source?.administrativeStatus==='integrated' && source.legalSovereign===steward &&
    localDiscoveryLevel(state,steward,town.id)>=3 &&
    reportedControl(state,steward,region.id)?.owner===region.owner &&
    knownRelation(state,steward,region.owner)>=0 &&
    grainRoad(state,region,source,region.owner,steward);
}

function endGrainCompact(state,town) {
  const c=town.grainCompact;
  delete town.grainCompact;
  // A later conquest, revolt or title change supersedes this agreement.
  if (c.phase!=='active'||town.controller!==c.steward||town.controlRevision!==c.revision||
      town.legalSovereign!==c.host||!state.factions[c.host]) return;
  town.controller=c.host;
  town.controlRevision++;
  town.administrativeStatus='integrated';
  // Opposition to the foreign steward does not all carry over to home rule.
  town.resistance=Math.min(35,town.resistance);
  town.lastOutcome={actor:c.host,proposal:'grain_return',accepted:true,year:state.year,month:state.month};
}

// Political terms have a fixed, non-renewable calendar. Imported saves may
// not invent a sponsor, a long-distance crossing, or a second payment.
export function validGrainCompacts(state) {
  const parties=new Set(), date=now(state);
  for (const region of state.regions) for (const town of Array.isArray(region?.localEntities)?region.localEntities:[]) {
    const c=town?.grainCompact;
    if (town?.lastGrainRequest!==undefined && (town.type!=='provincial_town'||
        !Number.isSafeInteger(town.lastGrainRequest)||town.lastGrainRequest>date)) return false;
    if (town?.lastCivilIssue!==undefined && (town.type!=='provincial_town'||
        !Number.isSafeInteger(town.lastCivilIssue)||town.lastCivilIssue>date)) return false;
    if (town?.lastGrainPurchase!==undefined && (town.type!=='provincial_town'||
        !Number.isSafeInteger(town.lastGrainPurchase)||town.lastGrainPurchase>state.year)) return false;
    if (c===undefined) continue;
    if (!c||Array.isArray(c)||town.type!=='provincial_town'||town.theater!==region.id||
        !['pending','active'].includes(c.phase)||typeof c.host!=='string'||typeof c.steward!=='string'||
        c.host===c.steward||[c.host,c.steward].some(id=>id==='rebels'||parties.has(id)||!Object.hasOwn(state.factions,id))||
        ![c.revision,c.district,c.origin].every(n=>Number.isSafeInteger(n)&&n>=0)||
        !Number.isSafeInteger(c.due)||c.due<=date||!Number.isSafeInteger(town.lastGrainRequest)||
        c.due!==town.lastGrainRequest+(c.phase==='pending'?2:14)||
        !state.regions.some(r=>r?.id===c.source)||
        !ROUTES.some(([a,b,k])=>k!=='sea'&&(a===region.id&&b===c.source||b===region.id&&a===c.source))) return false;
    if (c.phase==='active' && (town.controller!==c.steward||town.legalSovereign!==c.host||
        town.militaryOccupier||town.administrativeStatus!=='administered'||town.controlRevision!==c.revision||
        town.lastOutcome?.proposal!=='grain_compact'||!town.lastOutcome.accepted||town.lastOutcome.actor!==c.steward||
        town.lastOutcome.year*12+town.lastOutcome.month!==c.due-12)) return false;
    parties.add(c.host);
    parties.add(c.steward);
  }
  return true;
}

export function advanceGrainCompacts(state,{autoplayPlayer=false}={}) {
  const date=now(state), automated=id=>id!=='rebels'&&(id!==state.player||autoplayPlayer);
  const occupied=new Set(), requests=[];
  for (const region of state.regions) for (const town of region.localEntities||[]) {
    if (town.type!=='provincial_town') continue;
    // During a national shortage the civil granary feeds its own residents
    // from surplus first. It cannot lend the same grain back to the army.
    const c=town.grainCompact;
    const justDelivered=c?.phase==='active'&&date===c.due-12;
    if (automated(region.owner) && !justDelivered && town.lastCivilIssue!==date && !town.siege && town.resistance<60 &&
        (town.controller===region.owner||c?.phase==='active'&&c.host===region.owner) &&
        state.factions[region.owner]?.food<=5 && town.food>Math.max(4,Math.ceil(town.population/1000))) {
      town.food--;
      town.lastCivilIssue=date;
      if (state.factions[region.owner].food<0) region.loyalty=Math.min(100,region.loyalty+1);
    }
    if (!c) {
      if (state.month%3===0 && automated(region.owner) && needsSteward(state,region,town) &&
          date-(town.lastGrainRequest??-Infinity)>=36) requests.push({region,town});
      continue;
    }
    occupied.add(c.host);
    occupied.add(c.steward);
    const source=state.regions.find(r=>r.id===c.source);
    if (town.legalSovereign!==c.host || (town.controlRevision??0)!==c.revision ||
        (source?.controlRevision??0)!==c.origin ||
        (region.controlRevision??0)!==c.district || town.siege || !state.factions[c.steward] ||
        !grainRoad(state,region,source,c.host,c.steward)) {
      endGrainCompact(state,town);
      continue;
    }
    if (c.phase==='active') {
      if (date>=c.due || town.controller!==c.steward) endGrainCompact(state,town);
      continue;
    }
    if (date<c.due) continue;
    delete town.grainCompact;
    if (date!==c.due||!automated(c.host)||!automated(c.steward)||!needsSteward(state,region,town)||
        !canSupplyTown(state,region,town,source,c.steward)) continue;
    // Dependence on outside grain favours assent, but a strong militia
    // and residual opposition to the previous steward count against it.
    const consent=Math.max(.15,Math.min(.8,.36+(70-region.loyalty)/250+
      (state.factions[c.host].food<=0 ? .12 : 0)+(town.food<=Math.ceil(town.population/1000) ? .08 : 0)-
      town.resistance/200-Math.min(.15,town.militia/8000)));
    const accepted=roll(town)<consent;
    town.lastOutcome={actor:c.steward,proposal:'grain_compact',accepted,year:state.year,month:state.month};
    if (!accepted) continue;
    // Local merchants settle the bill. These six lots cannot also feed an
    // expedition or change either country's national payroll.
    const granary=exportingGranary(source,c.steward);
    granary.food-=6;
    town.food+=6;
    town.treasury-=4;
    granary.treasury+=4;
    town.controller=c.steward;
    town.controlRevision=c.revision+1;
    town.administrativeStatus='administered';
    town.grainCompact={...c,phase:'active',due:date+12,revision:town.controlRevision};
  }
  for (const {region,town} of requests) {
    const host=region.owner;
    if (occupied.has(host)) continue;
    for (const [a,b,kind] of ROUTES) {
      if (kind==='sea'||a!==region.id&&b!==region.id) continue;
      const id=a===region.id?b:a, steward=reportedControl(state,host,id)?.owner;
      if (!steward || steward===host || !automated(steward) || occupied.has(steward) ||
          knownRelation(state,host,steward)<0) continue;
      const source=state.regions.find(r=>r.id===id);
      if (!grainRoad(state,region,source,host,steward) ||
          !source.localEntities?.some(t=>t.type==='provincial_town'&&localDiscoveryLevel(state,host,t.id)>=3)) continue;
      // The petition costs local money even if the other court declines.
      town.treasury--;
      town.lastGrainRequest=date;
      town.grainCompact={host,steward,source:id,origin:source.controlRevision??0,district:region.controlRevision??0,
        revision:town.controlRevision??0,phase:'pending',due:date+2};
      occupied.add(host);
      occupied.add(steward);
      break;
    }
  }
}

export function localSubmissionQuote(state, id, actor = state.player) {
  const entity = localEntity(state, id), faction = state.factions[actor];
  if (entity?.grainCompact?.phase==='active') return {ok:false,reason:'busy'};
  if (!isLocalTown(entity) || !faction || entity.controller === actor || !state.factions[entity.controller]) return {ok: false, reason: 'unavailable'};
  if (!state.wars.some(pair => pair.includes(actor) && pair.includes(entity.controller))) return {ok: false, reason: 'not_at_war'};
  if (host(state, entity)?.owner !== actor) return {ok: false, reason: 'host_control'};
  if (localTruce(state,host(state,entity),entity)||entity.relief?.status==='pending') return {ok:false,reason:'municipal_truce'};
  if (entity.pending || entity.siege) return {ok: false, reason: 'busy'};
  if (entity.lastOfferAt[actor] != null && now(state) - entity.lastOfferAt[actor] < 6) return {ok: false, reason: 'cooldown'};
  if (!state.armies.some(army => army.owner === actor && army.region === entity.theater && !army.move && army.men >= Math.max(1000, entity.militia))) return {ok: false, reason: 'garrison'};
  if (faction.treasury < 6) return {ok: false, reason: 'resources'};
  return {ok: true, treasury: 6, months: 2};
}

export function offerLocalSubmission(state, id, actor = state.player) {
  const quote = localSubmissionQuote(state, id, actor);
  if (!quote.ok) return quote;
  const entity = localEntity(state, id);
  state.factions[actor].treasury -= quote.treasury;
  entity.lastOfferAt[actor] = now(state);
  entity.pending = {actor, proposal: 'submission', expectedController: entity.controller, remaining: quote.months, sentYear: state.year, sentMonth: state.month};
  return {ok: true, months: quote.months};
}

export function localSiegeQuote(state, id, armyId, actor = state.player) {
  const entity = localEntity(state, id), army = state.armies.find(unit => unit.id === armyId);
  if(entity?.grainCompact?.phase==='active')return {ok:false,reason:'busy'};
  if(entity?.type==='nomadic')return {ok:false,reason:'mobile_camp'};
  if(entity?.relief?.actor===actor&&(entity.relief.status==='pending'||localTruce(state,host(state,entity),entity)))return {ok:false,reason:'municipal_truce'};
  if(entity?.independentFactionId&&!state.wars.some(war=>war.includes(actor)&&war.includes(entity.id)))return {ok:false,reason:'not_at_war'};
  if (entity?.overlord === actor) return {ok: false, reason: 'own_subject'};
  const eligible = entity?.controller === entity?.id || isLocalTown(entity) && state.wars.some(pair => pair.includes(actor) && pair.includes(entity.controller));
  if (!entity || !eligible || entity.controller === actor || entity.siege || !army || army.owner !== actor || army.region !== entity.theater || army.move || army.siege || army.men < entity.militia * 1.5) return {ok: false, reason: 'army_or_resistance'};
  if (!state.factions[actor] || state.factions[actor].food < 8) return {ok: false, reason: 'supplies'};
  return {ok: true, food: 8, months: Math.max(2, entity.fort * 3)};
}

export function besiegeLocalEntity(state, id, armyId, actor = state.player) {
  const quote = localSiegeQuote(state, id, armyId, actor);
  if (!quote.ok) return quote;
  const entity = localEntity(state, id),army=state.armies.find(unit=>unit.id===armyId);
  state.factions[actor].food -= quote.food;
  const pending=entity.pending;
  entity.pending = null;
  entity.siege = {actor, armyId, remaining: quote.months,armyMarked:true};
  army.siege={region:entity.theater,localEntityId:id,remaining:quote.months};
  // A siege ends the talks. Return any reserved price to the petitioner,
  // even when a different army started the siege. Courier costs are spent.
  if(pending&&state.factions[pending.actor]){
    const price=pending.proposal==='supplies'?SUPPLY_PRICE:pending.proposal==='incorporation'?15:0;
    const refunded=price&&pending.escrow===price?price:0;
    if(refunded)adjustLocalTreasury(state,pending.actor,refunded);
    entity.lastOutcome={actor:pending.actor,proposal:pending.proposal,accepted:false,year:state.year,month:state.month,refunded,interrupted:true,...(pending.introduction?{introduction:pending.introduction}:{})};
    entity.lastOutcome.mailId=reportLocalOffer(state,entity,pending,false);
  }
  const protectedBy = entity.overlord || (state.factions[entity.controller] ? entity.controller : 'senate');
  if (actor !== protectedBy && state.factions[protectedBy]) {
    const key = [actor, protectedBy].sort().join(':');
    state.relations[key] = Math.max(-100, (state.relations[key] || 0) - 10);
  }
  return {ok: true, months: quote.months};
}

export function localAdministrationQuote(state, id, actor = state.player) {
  const entity = localEntity(state, id);
  if (!entity || entity.controller !== actor || entity.administrativeStatus !== 'occupied') return {ok: false, reason: 'not_occupied'};
  if (host(state, entity)?.owner !== actor) return {ok: false, reason: 'route_cut'};
  if (entity.administrationProject) return {ok: false, reason: 'in_progress'};
  if (!state.armies.some(army => army.owner === actor && army.region === entity.theater && army.men >= 1000 && !army.move)) return {ok: false, reason: 'garrison'};
  if (state.factions[actor]?.treasury < 12 || state.factions[actor]?.food < 3) return {ok: false, reason: 'resources'};
  return {ok: true, treasury: 12, food: 3, months: 2};
}

export function startLocalAdministration(state, id, actor = state.player) {
  const quote = localAdministrationQuote(state, id, actor);
  if (!quote.ok) return quote;
  const entity = localEntity(state, id);
  state.factions[actor].treasury -= quote.treasury;
  state.factions[actor].food -= quote.food;
  entity.administrationProject = {actor, remaining: quote.months};
  return {ok: true, months: quote.months};
}

export function localOfferChance(state,entity,actor,proposal){
 const skill=entity.strategy||2,pressure=localMilitaryPressure(state,entity,actor);
 if(proposal==='incorporation'){
  const trust=state.relations[[actor,entity.id].sort().join(':')]??0;
  return Math.max(.05,Math.min(.75,.18+(5-skill)*.035+Math.max(-.15,Math.min(.15,trust*.003))+(entity.tradeRights?.[actor]>now(state)?.12:0)+(entity.overlord===actor?.22:0)+(entity.food<8?.06:0)));
 }
 if(proposal==='access')return Math.max(.08,Math.min(.9,(actor==='senate'?.7:.45)+(pressure>=2?.025*skill:entity.treasury>=25?-.018*skill:0)+councilRecommendation(state,entity,actor,proposal)));
 if(proposal==='service')return Math.max(.08,Math.min(.8,.4+(pressure>=2?.035*skill:-.02*skill)+(host(state,entity)?.owner===actor ? .1 : 0)+(entity.recognizedBy===actor ? .12 : 0)-(entity.treasury>=18 ? .05 : 0)-((strongmanNetwork(state,entity)?.influence||40)-40)*.0015));
 if(proposal==='recognition')return Math.max(.1,Math.min(.85,.58-.025*skill+(host(state,entity)?.owner===actor ? .12 : 0)+(entity.treasury<10 ? .06 : 0)));
 if(proposal==='pasture')return Math.max(.12,Math.min(.9,.65-.035*skill+(host(state,entity)?.owner===actor ? .1 : 0)+(entity.waterSecurity<60 ? .08 : 0)));
 if(proposal==='trade')return Math.max(.1,Math.min(.85,.6-(skill-2)*.025+(entity.food<8?-.18:0)+(host(state,entity)?.owner===actor ? .08 : 0)+councilRecommendation(state,entity,actor,proposal)));
 if(proposal==='supplies')return Math.max(.08,Math.min(.85,.67-(skill-2)*.025+(host(state,entity)?.owner===actor ? .08 : 0)-(entity.food<16 ? .12 : 0)+councilRecommendation(state,entity,actor,proposal)));
 return Math.max(.04,Math.min(.75,.22+(pressure>=2?.045*skill:-.028*skill)+(entity.food<8?.06:0)));
}

// A compact transfers finite local food and actual treasury at a nearby
// commercial border. It grants no army passage or political title.
export function advanceLocalTrade(state){
 if(state.localTradeLastAdvancedAt===now(state))return state;
 state.localTradeLastAdvancedAt=now(state);
 if(state.month%3!==0)return state;
 for(const region of state.regions)for(const entity of region.localEntities||[]){
  if(entity.controller!==entity.id||!['city_state','microstate','tribe'].includes(entity.type))continue;
  for(const [actor,until] of Object.entries(entity.tradeRights||{})){
   const reserve=Math.max(4,Math.ceil((entity.population||3000)/3000));
   const buyer=state.factions[actor];
   if(!buyer||entity.siege||until<=now(state)||entity.food-2<reserve||buyer.treasury<3)continue;
   const domestic=localTradeOpen(state,entity,actor);
   const column=domestic?null:fieldBuyer(state,entity,actor,true);
   if(!domestic&&!column)continue;
   entity.food-=2;entity.treasury+=3;buyer.treasury-=3;
   if(column)column.provisions=(column.provisions??0)+2;
   else buyer.food+=2;
   const count=entity.lastTrade?.year===state.year&&entity.lastTrade?.month===state.month?(entity.lastTrade.count||1)+1:1;
   entity.lastTrade={actor,year:state.year,month:state.month,food:2,price:3,count,...(column?{armyId:column.id}:{})};
   recordMarketIntroduction(state,entity,actor);
   if(column&&actor===state.player)state.log.unshift({year:state.year,month:state.month,en:`${column.name[0]} bought 2 field rations from ${entity.name[0]} for 3 treasury.`,zh:`${column.name[1]}在${entity.name[1]}就地购买 2 份口粮，花费 3 金。`});
   else if(actor===state.player)state.log.unshift({year:state.year,month:state.month,en:`A commercial compact brought 2 food from ${entity.name[0]} for 3 treasury.`,zh:`地方贸易协定从${entity.name[1]}购得2粮食，支付3国库。`});
  }
 }
 state.log=state.log.slice(0,80);return state;
}

// Autonomous communities keep a small budget for their own fields and
// defenders. The surrounding game theater's tax and food remain with its
// controller; this settlement neither owns nor silently taxes that theater.
export function advanceLocalCivicEconomy(state){
 if(state.localCivicEconomyLastAt===now(state))return state;
 state.localCivicEconomyLastAt=now(state);
 for(const region of state.regions)for(const entity of region.localEntities||[]){
  const incorporated=entity.incorporatedAt?.actor===entity.controller&&entity.legalSovereign===entity.controller&&entity.administrativeStatus==='integrated'&&state.localCampaign?.id===entity.controller;
  if(!['city_state','microstate','tribe'].includes(entity.type)||entity.controller!==entity.id&&!incorporated||entity.siege)continue;
  const population=Math.max(1000,entity.population||6000),militia=Math.max(0,entity.militia||0),strategy=Math.max(0,entity.strategy||0);
  const production=Math.ceil(population/4000)+(strategy>0?Math.max(1,strategy-1):0),civilianNeed=Math.ceil(population/6500),guardNeed=Math.ceil(militia/2400);
  const harvest=state.month===9?Math.ceil(population/4000):0;
  const officeSkill=role=>{
   const office=entity.civicOfficers?.[role];if(!office||office.active===false)return 1;
   if(state.localCampaign?.id===entity.id){
    if(!office.personId)return 1;
    const person=state.world?.characters?.[office.personId];
    if(!person?.alive||person.missing||person.travel||['seriously_ill','dying','deceased'].includes(person.health)||person.faction!==entity.id||person.location!==entity.theater)return 1;
   }
   return office.skill||1;
  };
  const stewardBenefit=Math.floor(Math.max(0,officeSkill('steward')-1)/2);
  const captainBenefit=Math.floor(Math.max(0,officeSkill('captain')-1)/2);
  const tax=Math.ceil(population/6000)+Math.max(0,strategy-1)+stewardBenefit,upkeep=Math.max(0,Math.ceil(militia/1800)-captainBenefit);
  const storageCap=Math.max(8,entity.food,Math.ceil(population/300)),grossFood=Math.max(0,entity.food+production+harvest-civilianNeed-guardNeed);
  const availableFood=Math.min(storageCap,grossFood),spoilage=grossFood-availableFood;
  const foodShortfall=Math.max(0,civilianNeed+guardNeed-entity.food-production-harvest);
  const hinterlandRevenue=state.regions.flatMap(place=>place.localEntities||[]).filter(site=>site.proceduralCityVillage&&site.sponsor===entity.id&&site.controller===entity.id&&site.village?.market>0&&site.village.satisfaction>=40).reduce((total,site)=>{
   const development=villageDevelopment(site.village);
   return total+1+Number(development.marketTown)+Number(development.tradingPost);
  },0);
  const availableTreasury=Math.max(0,entity.treasury+tax+hinterlandRevenue-upkeep);
  const payShortfall=Math.max(0,upkeep-entity.treasury-tax);
  entity.food=availableFood;entity.treasury=availableTreasury;
  if(foodShortfall){entity.population=Math.max(1000,population-Math.min(Math.floor(population*.01),foodShortfall*80));entity.militia=Math.max(0,militia-foodShortfall*45)}
  if(payShortfall)entity.militia=Math.max(0,entity.militia-payShortfall*35);
  entity.lastCivicBudget={year:state.year,month:state.month,production,harvest,civilianNeed,guardNeed,tax,...(hinterlandRevenue?{hinterlandRevenue}:{}),upkeep,storageCap,spoilage,foodShortfall,payShortfall,...(entity.civicOfficers?{stewardBenefit,captainBenefit}:{})};
  if(incorporated){
   const city=localEntity(state,entity.controller);
   if(city&&[city.theater,entity.theater].every(theater=>nonMilitaryAccessStatus(state,city.id,theater,undefined,'commercial').allowed)){
    const treasury=Math.min(2,Math.max(0,tax-upkeep),Math.max(0,entity.treasury-4));
    const reserve=Math.max(4,Math.ceil(entity.population/3000)),food=Math.min(1,Math.max(0,production+harvest-civilianNeed-guardNeed),Math.max(0,entity.food-reserve));
    entity.treasury-=treasury;entity.food-=food;city.treasury+=treasury;city.food+=food;
    entity.lastCivicBudget.remitted={treasury,food};
   }
  }
 }
 return state;
}

export function advanceLocalEntities(state) {
  for (const region of state.regions) for (const entity of region.localEntities || []) {
    if(entity.marketHire?.mission)advanceMarketHire(state,entity,region,localMarketReach,roll);
    if(entity.relief)advanceRelief(state,region,entity,sendLetter);
    if(entity.controller!==entity.id&&Object.keys(entity.peerDefenseRights||{}).length){
      for(const peerId of Object.keys(entity.peerDefenseRights)){const peer=localEntity(state,peerId);if(peer?.peerDefenseRights)delete peer.peerDefenseRights[entity.id]}
      entity.peerDefenseRights={};
    }
    if(entity.overlord&&!state.factions[entity.overlord]){
      releaseLocalProtection(state,entity,'protector_dissolved');
      if(state.localCampaign?.id===entity.id){state.localCampaign.independenceOffer=null;state.log.unshift({year:state.year,month:state.month,en:`${entity.name[0]} no longer owes tribute after its protector's court dissolved.`,zh:`${entity.name[1]}的庇护国政权消亡，年度贡金义务终止。`})}
    }
    if(entity.type==='strongman'&&entity.procedural){
      settleLocalCareer(state,entity,region);
      settleStrongmanReconciliation(state,entity,region);
      const rulerAlive=state.world?.localRulers?.[entity.ruler?.id]?.alive!==false;
      const network=strongmanNetwork(state,entity);
      if(rulerAlive&&state.month===12&&entity.lastNetworkAt!==now(state)){
        const change=entity.controller===entity.id&&!entity.siege?Math.max(-8,Math.min(8,network.strength*2-5)):-8;
        entity.influence=Math.max(0,Math.min(100,network.influence+change));
        entity.lastNetworkAt=now(state);
      }
      const charter=entity.localCharter;
      if(charter?.active&&(region.owner!==charter.host||entity.controller!==entity.id||!state.factions[charter.host]||entity.allegiance&&entity.allegiance!==charter.host)){
        charter.active=false;charter.ended={year:state.year,month:state.month,reason:'control_changed'};
        if(entity.administrativeStatus==='chartered_household')entity.administrativeStatus='personal_rule';
      }
      if(charter?.active&&[6,12].includes(state.month)&&(charter.lastPayment?.year!==state.year||charter.lastPayment?.month!==state.month)){
        charter.lastPayment={year:state.year,month:state.month};
        if(entity.treasury>=2){entity.treasury-=2;state.factions[charter.host].treasury+=2;charter.arrears=0}
        else if(++charter.arrears>=2){charter.active=false;charter.ended={year:state.year,month:state.month,reason:'arrears'};entity.administrativeStatus='personal_rule'}
      }
      const last=entity.lastCharterPetitionAt;
      if(state.month===4&&rulerAlive&&!entity.independentFactionId&&entity.controller===entity.id&&!entity.siege&&!entity.pending&&!entity.localCharter?.active&&(!entity.allegiance||entity.allegiance===region.owner)&&region.owner===state.player&&entity.strategy>=4&&network.influence>=25&&entity.treasury>=6&&entity.militia>=Math.max(200,entity.population*.08)&&(!last||now(state)-(last.year*12+last.month)>=12)){
        const sent=sendLetter(state,{senderFaction:state.player,senderInstitution:state.player,recipient:state.player,category:'government',priority:'important',source:region.id,
          subject:[`Autonomy petition from ${entity.name[0]}`,`${entity.name[1]}自治请愿`],
          body:[`${entity.ruler.name[0]} asks for a local household charter. Granting it costs 5 treasury; the chief keeps personal control and legal title stays with the host court. The household owes 2 treasury each half-year while the charter is active.`,` ${entity.ruler.name[1]}请求地方家族自治特许。批准需5国库；首领继续掌管当地，法理归属仍属本方。特许有效时，地方家族每半年缴纳2国库。`],
          options:['grant_local_charter','refuse'],context:{kind:'strongman_charter_request',polityId:entity.id,host:region.owner}});
        if(sent.ok){sent.letter.senderName=[...entity.ruler.name];entity.lastCharterPetitionAt={year:state.year,month:state.month};entity.charterPetitionMailId=sent.letter.id}
      }
      const npcHost=region.owner,npcLast=entity.lastNpcCharterAt;
      if(state.month===4&&rulerAlive&&!entity.independentFactionId&&npcHost!==state.player&&state.factions[npcHost]?.treasury>=10&&state.factions[npcHost].stability>=45&&entity.controller===entity.id&&!entity.siege&&!entity.pending&&!entity.localCharter?.active&&!entity.npcCharterOffer&&(!entity.allegiance||entity.allegiance===npcHost)&&entity.strategy>=4&&network.influence>=25&&entity.treasury>=6&&entity.militia>=Math.max(200,entity.population*.08)&&localDiscoveryLevel(state,npcHost,entity.id)>=LOCAL_DISCOVERY_LEVELS.identified&&(!npcLast||now(state)-(npcLast.year*12+npcLast.month)>=12)){
        entity.npcCharterOffer={host:npcHost,remaining:2,sentYear:state.year,sentMonth:state.month,lastAdvancedAt:now(state)};
        entity.lastNpcCharterAt={year:state.year,month:state.month};
      }
      if(entity.npcCharterOffer&&entity.npcCharterOffer.lastAdvancedAt!==now(state)){
        entity.npcCharterOffer.lastAdvancedAt=now(state);
        if(--entity.npcCharterOffer.remaining<=0){
          const offer=entity.npcCharterOffer,hostCourt=state.factions[offer.host];
          const accepted=region.owner===offer.host&&entity.controller===entity.id&&!entity.siege&&!entity.pending&&!entity.localCharter?.active&&(!entity.allegiance||entity.allegiance===offer.host)&&hostCourt?.treasury>=10&&hostCourt.stability>=45&&entity.treasury>=3;
          if(accepted){hostCourt.treasury-=5;entity.localCharter={host:offer.host,active:true,granted:{year:state.year,month:state.month},arrears:0,lastPayment:null};entity.administrativeStatus='chartered_household';const village=region.localEntities.find(site=>site.sponsor===entity.id)?.village;if(village)village.satisfaction=Math.min(100,village.satisfaction+3)}
          entity.lastNpcCharterOutcome={host:offer.host,accepted:!!accepted,year:state.year,month:state.month};
          entity.npcCharterOffer=null;
        }
      }
      if(state.month===9)attemptStrongmanIndependence(state,entity);
    }
    if(autonomousCourtCanPlan(entity)&&entity.id!==state.player&&state.month===4&&entity.strategy>=3&&entity.controller===entity.id&&!entity.siege&&!entity.pending&&!entity.tradePetitionReply&&state.factions[state.player]&&!(entity.tradeRights?.[state.player]>now(state))){
      const buyer=state.factions[state.player],reserve=Math.max(4,Math.ceil(entity.population/3000));
      const last=entity.lastTradePetitionAt;
      if(buyer.food<20&&buyer.treasury>=6&&entity.food>=reserve+4&&entity.treasury>=3&&localTradeOpen(state,entity,state.player)&&(!last||now(state)-(last.year*12+last.month)>=12)){
        const official=entity.ruler?.name||['Local council','地方议事机构'];
        const identity=entity.ruler?.fictional?['a fictional local ruler in this campaign','本局虚构的地方领袖']:entity.ruler?.id?['the local ruler','当地统治者']:['the local council','当地议事机构'];
        const sent=sendLetter(state,{senderFaction:state.player,senderInstitution:state.player,recipient:state.player,category:'government',priority:'routine',source:entity.theater,
          subject:[`Food compact proposed by ${entity.name[0]}`,`${entity.name[1]}提出粮食贸易`],
          body:[`${official[0]}, ${identity[0]}, proposes a two-year compact. Your answer must travel back; the court can buy 2 local food for 3 treasury each quarter only after acceptance arrives and the commercial route and both reserves remain sufficient. The compact grants no military access or political title.`,`${identity[1]}${official[1]}提议订立两年粮食协定。本方回信须送抵当地；此后仅当商路及双方储备允许时，本方每季度可用3国库购入当地2粮食。协定不授予军队通行或法理归属。`],
          options:['accept_local_trade','refuse'],expires:now(state)+6,
          context:{kind:'local_trade_petition',polityId:entity.id,host:state.player,rulerName:[...official]}});
        if(sent.ok){sent.letter.senderName=[...official];entity.lastTradePetitionAt={year:state.year,month:state.month};entity.tradePetitionMailId=sent.letter.id}
      }
    }
    if(entity.tradePetitionReply&&entity.tradePetitionReply.lastAdvancedAt!==now(state)){
      entity.tradePetitionReply.lastAdvancedAt=now(state);
      if(--entity.tradePetitionReply.remaining<=0){
        const reply=entity.tradePetitionReply,buyer=state.factions[reply.host],reserve=Math.max(4,Math.ceil((entity.population||3000)/3000));
        const concluded=reply.accepted&&entity.controller===entity.id&&!entity.siege&&buyer?.treasury>=3&&entity.food>=reserve+2&&localTradeOpen(state,entity,reply.host)&&!(entity.tradeRights?.[reply.host]>now(state));
        if(concluded){entity.tradeRights||={};entity.tradeRights[reply.host]=now(state)+24}
        entity.lastOutcome={actor:reply.host,proposal:'trade_petition',accepted:!!concluded,year:state.year,month:state.month};
        entity.tradePetitionReply=null;
        if(reply.host===state.player&&buyer){
          const status=concluded?['Your acceptance reached the local ruler. The two-year food compact is now active; each quarterly exchange still needs an open route and funded reserves.','本方同意书已送达地方领袖。两年粮食协定现已生效；每季度交易仍须商路畅通且双方有足够储备。']:reply.accepted?['The acceptance reached the locality, but changed control, a closed route or depleted reserves prevented the compact. No trade right was created.','同意书抵达当地，但控制权、商路或储备已变化，协定未能成立；未获得贸易权利。']:['Your refusal reached the local ruler. No trade right was created.','本方拒绝书已送达地方领袖；未获得贸易权利。'];
          const sent=sendLetter(state,{senderFaction:reply.host,senderInstitution:reply.host,recipient:reply.host,category:'government',priority:'routine',source:entity.theater,
            subject:[`Reply delivered to ${entity.name[0]}`,`致${entity.name[1]}的回信已送达`],body:status,options:['acknowledge'],
            context:{kind:'local_trade_reply_result',polityId:entity.id,host:reply.host,accepted:!!concluded}});
          if(sent.ok){sent.letter.arrival=now(state);sent.letter.delivery='received'}
        }
      }
    }
    if(autonomousCourtCanPlan(entity)&&entity.id!==state.player&&state.localCampaign?.id!==entity.id&&state.month===4&&entity.strategy>=3&&entity.controller===entity.id&&!entity.siege&&!entity.pending&&!entity.npcTradeOffer&&!entity.npcPeerTradeOffer&&!entity.npcPeerFactionOffer){
      const last=entity.lastNpcTradeOfferAt,reserve=Math.max(4,Math.ceil(entity.population/3000));
      if(entity.food>=reserve+4&&(!last||now(state)-(last.year*12+last.month)>=12)){
        const candidates=Object.entries(state.factions).filter(([actor,buyer])=>actor!==state.player&&buyer.food<20&&buyer.treasury>=6&&!(entity.tradeRights?.[actor]>now(state))&&localDiscoveryLevel(state,actor,entity.id)>=LOCAL_DISCOVERY_LEVELS.identified&&localTradeOpen(state,entity,actor));
        candidates.sort(([a,buyerA],[b,buyerB])=>buyerA.food-buyerB.food||a.localeCompare(b));
        if(candidates.length){entity.npcTradeOffer={host:candidates[0][0],remaining:2,sentYear:state.year,sentMonth:state.month,lastAdvancedAt:now(state)};entity.lastNpcTradeOfferAt={year:state.year,month:state.month}}
      }
    }
    if(entity.npcTradeOffer&&entity.npcTradeOffer.lastAdvancedAt!==now(state)){
      entity.npcTradeOffer.lastAdvancedAt=now(state);
      if(--entity.npcTradeOffer.remaining<=0){
        const offer=entity.npcTradeOffer,buyer=state.factions[offer.host],reserve=Math.max(4,Math.ceil((entity.population||3000)/3000));
        const accepted=entity.controller===entity.id&&!entity.siege&&buyer?.food<20&&buyer.treasury>=6&&entity.food>=reserve+2&&localTradeOpen(state,entity,offer.host)&&!(entity.tradeRights?.[offer.host]>now(state));
        if(accepted){entity.tradeRights||={};entity.tradeRights[offer.host]=now(state)+24}
        entity.lastNpcTradeOutcome={host:offer.host,accepted:!!accepted,year:state.year,month:state.month};
        entity.npcTradeOffer=null;
      }
    }
    if(autonomousCourtCanPlan(entity)&&entity.id!==state.player&&state.month===4&&entity.strategy>=3&&entity.controller===entity.id&&!entity.overlord&&!entity.siege&&!entity.pending&&!entity.npcProtectorateOffer&&!entity.npcPeerTradeOffer&&!entity.npcPeerFactionOffer&&state.localCampaign?.id!==entity.id){
      const patron=region.owner,court=state.factions[patron],last=entity.lastNpcProtectorateAt;
      const threat=threatenedByHostEnemy(state,entity,patron);
      if(patron!==state.player&&court?.treasury>=12&&court.stability>=45&&entity.treasury>=2&&threat&&localDiscoveryLevel(state,patron,entity.id)>=LOCAL_DISCOVERY_LEVELS.identified&&(!last||now(state)-(last.year*12+last.month)>=12)){
        entity.treasury-=2;
        entity.npcProtectorateOffer={host:patron,remaining:3,sentYear:state.year,sentMonth:state.month,lastAdvancedAt:now(state)};
        entity.lastNpcProtectorateAt={year:state.year,month:state.month};
      }
    }
    if(entity.npcProtectorateOffer&&entity.npcProtectorateOffer.lastAdvancedAt!==now(state)){
      entity.npcProtectorateOffer.lastAdvancedAt=now(state);
      if(--entity.npcProtectorateOffer.remaining<=0){
        const offer=entity.npcProtectorateOffer,court=state.factions[offer.host];
        const threat=threatenedByHostEnemy(state,entity,offer.host);
        const accepted=region.owner===offer.host&&entity.controller===entity.id&&!entity.overlord&&!entity.siege&&!entity.pending&&court?.treasury>=10&&court.stability>=45&&threat;
        if(accepted){
          // The petitioner knows its own stocks. The protector can agree to
          // a food clause only with a commercial route and its own surplus.
          const asksForGrain=entity.strategy>=4&&entity.food<Math.max(8,Math.ceil(entity.population/3000)+2);
          const grain=asksForGrain&&court.food>=10&&localTradeOpen(state,entity,offer.host);
          court.treasury-=6;entity.treasury+=6;
          signLocalProtection(state,entity,offer.host,'frontier_petition',grain?'grain':'ordinary');
        }
        entity.lastNpcProtectorateOutcome={host:offer.host,accepted:!!accepted,year:state.year,month:state.month};
        entity.npcProtectorateOffer=null;
      }
    }
    // A capable autonomous city invests in a peer council only if its voice
    // can turn a currently unviable defense or food compact into a viable one.
    if(['hard','expert'].includes(state.difficulty)&&entity.type==='city_state'&&state.localCampaign?.id!==entity.id&&entity.controller===entity.id&&!entity.siege&&!entity.pending&&!entity.npcTradeOffer&&!entity.tradePetitionReply&&!entity.npcProtectorateOffer&&!entity.npcPeerDefenseOffer&&!entity.npcPeerTradeOffer&&!entity.npcPeerFactionOffer&&entity.strategy>=(state.difficulty==='expert'?3:4)&&entity.treasury>=(state.difficulty==='expert'?14:18)&&now(state)-(entity.lastNpcFactionAt??-Infinity)>=12){
      const threat=localCityThreat(state,entity),hungry=entity.food<Math.max(8,Math.ceil(entity.population/3000)+2);
      const kind=threat&&entity.militia>=200&&entity.food>=6&&state.month%3===1?'guards':hungry&&state.month%3===2?'merchants':null;
      if(kind){
        const candidates=state.regions.flatMap(place=>place.localEntities||[]).filter(peer=>{
          if(peer.type!=='city_state'||peer.id===entity.id||peer.id===state.localCampaign?.id||peer.theater!==entity.theater||peer.controller!==peer.id||peer.siege||peer.civicCouncil?.support?.until>now(state)||!localCityRouteOpen(state,entity,peer)||state.wars.some(war=>war.includes(entity.id)&&war.includes(peer.id)))return false;
          const voice=Math.min(8,Math.floor((peer.civicCouncil?.[kind]??50)/8)),relation=localCityRelation(state,entity.id,peer.id);
          if(voice<5||relation<(peer.ruler?.personality==='cautious'?10:-35))return false;
          if(kind==='guards'){
            const threshold=localDefenseTrust(peer)-10;
            return peer.food>=6&&peer.militia>=300&&!(entity.peerDefenseRights?.[peer.id]>now(state))&&relation<threshold&&relation-4>=threshold-voice;
          }
          const reserve=Math.max(4,Math.ceil(peer.population/3000)),threshold=localTradeTrust(peer);
          return peer.food>=reserve+4&&!(entity.peerTradeRights?.[peer.id]>now(state))&&relation<threshold&&relation-4>=threshold-voice;
        });
        candidates.sort((a,b)=>(b.civicCouncil?.[kind]??50)-(a.civicCouncil?.[kind]??50)||a.id.localeCompare(b.id));
        if(candidates.length){entity.treasury-=6;entity.npcPeerFactionOffer={host:candidates[0].id,kind,remaining:2,escrow:4,lastAdvancedAt:now(state)};entity.lastNpcFactionAt=now(state)}
      }
    }
    if(entity.npcPeerFactionOffer&&entity.npcPeerFactionOffer.lastAdvancedAt!==now(state)){
      const offer=entity.npcPeerFactionOffer;offer.lastAdvancedAt=now(state);
      if(--offer.remaining<=0){
        const peer=localEntity(state,offer.host),relation=peer?localCityRelation(state,entity.id,peer.id):0;
        const delivered=!!peer&&peer.controller===peer.id&&localCityRouteOpen(state,entity,peer)&&!state.wars.some(war=>war.includes(entity.id)&&war.includes(peer.id));
        if(delivered)recordLocalDiscovery(state,peer.id,entity.id,3,'peer_envoy');
        const accepted=!!(delivered&&entity.controller===entity.id&&!entity.siege&&peer.type==='city_state'&&!peer.siege&&!(peer.civicCouncil?.support?.until>now(state))&&(peer.civicCouncil?.[offer.kind]??50)>=25&&relation>=(peer.ruler?.personality==='cautious'?10:-35));
        if(accepted){peer.civicCouncil||={merchants:50,guards:50};peer.civicCouncil.support={from:entity.id,until:now(state)+12,amount:4,kind:offer.kind};state.relations[[entity.id,peer.id].sort().join(':')]=Math.max(-100,relation-4)}
        else entity.treasury+=offer.escrow;
        entity.lastNpcFactionOutcome={host:offer.host,kind:offer.kind,accepted,amount:accepted?4:0,year:state.year,month:state.month};entity.npcPeerFactionOffer=null;
      }
    }
    if(autonomousCourtCanPlan(entity)&&entity.id!==state.player&&state.localCampaign?.id!==entity.id&&entity.controller===entity.id&&!entity.overlord&&!entity.pending&&!entity.npcTradeOffer&&!entity.tradePetitionReply&&!entity.npcProtectorateOffer&&!entity.npcPeerTradeOffer&&!entity.npcPeerFactionOffer&&entity.strategy>=4&&entity.treasury>=5&&entity.food>=6&&entity.militia>=200&&state.month%3===1&&!entity.npcPeerDefenseOffer&&now(state)-(entity.lastNpcDefenseAt??-Infinity)>=12&&localCityThreat(state,entity)){
      const neighbors=state.regions.flatMap(place=>place.localEntities||[]).filter(peer=>(entity.type==='city_state'?peer.type==='city_state':autonomousCourtCanPlan(peer))&&peer.id!==entity.id&&peer.id!==state.localCampaign?.id&&localCourtKnowsPeer(state,entity.id,peer)&&!(entity.peerDefenseRights?.[peer.id]>now(state))&&localCityRouteOpen(state,entity,peer,true)&&!state.wars.some(war=>war.includes(entity.id)&&war.includes(peer.id))&&(peer.theater!==entity.theater||peer.controller===peer.id&&!peer.siege&&peer.food>=6&&peer.militia>=300));
      neighbors.sort((a,b)=>Number(b.theater===entity.theater)-Number(a.theater===entity.theater)||localCityRelation(state,entity.id,b.id)-localCityRelation(state,entity.id,a.id)||(a.theater===entity.theater?b.militia-a.militia:0)||a.id.localeCompare(b.id));
      if(neighbors.length){entity.treasury-=5;entity.npcPeerDefenseOffer={host:neighbors[0].id,remaining:2,lastAdvancedAt:now(state)};entity.lastNpcDefenseAt=now(state)}
    }
    if(entity.npcPeerDefenseOffer&&entity.npcPeerDefenseOffer.lastAdvancedAt!==now(state)){
      const offer=entity.npcPeerDefenseOffer;offer.lastAdvancedAt=now(state);
      if(--offer.remaining<=0){
        const peer=localEntity(state,offer.host),delivered=!!peer&&peer.controller===peer.id&&localCityRouteOpen(state,entity,peer)&&!state.wars.some(war=>war.includes(entity.id)&&war.includes(peer.id));
        if(delivered){recordLocalDiscovery(state,peer.id,entity.id,3,'peer_envoy');observeLocalCourtControl(state,entity,peer.theater,'peer_envoy')}
        const accepted=!!(delivered&&entity.controller===entity.id&&entity.militia>=200&&(peer.type==='city_state'||autonomousCourtCanPlan(peer))&&!peer.siege&&peer.food>=6&&peer.militia>=300&&localCityRelation(state,entity.id,peer.id)>=localDefenseTrust(peer)-(localCityThreat(state,entity)?10:0)-councilVoice(state,peer,entity.id,'guards'));
        if(accepted){const until=now(state)+24;entity.peerDefenseRights||={};peer.peerDefenseRights||={};entity.peerDefenseRights[peer.id]=until;peer.peerDefenseRights[entity.id]=until}
        entity.lastNpcDefenseOutcome={host:offer.host,accepted,year:state.year,month:state.month};entity.npcPeerDefenseOffer=null;
      }
    }
    if(autonomousCourtCanPlan(entity)&&entity.controller===entity.id&&entity.id!==state.localCampaign?.id&&!entity.siege&&!entity.pending&&!entity.npcTradeOffer&&!entity.tradePetitionReply&&!entity.npcProtectorateOffer&&!entity.npcPeerDefenseOffer&&!entity.npcPeerTradeOffer&&!entity.npcPeerFactionOffer&&entity.strategy>=3&&entity.treasury>=5&&entity.food<Math.max(8,Math.ceil(entity.population/3000)+2)&&state.month%3===2&&now(state)-(entity.lastNpcPeerTradeAt??-Infinity)>=12){
      const neighbors=state.regions.flatMap(place=>place.localEntities||[]).filter(peer=>autonomousCourtCanPlan(peer)&&peer.id!==entity.id&&peer.id!==state.localCampaign?.id&&localCourtKnowsPeer(state,entity.id,peer)&&!(entity.peerTradeRights?.[peer.id]>now(state))&&localCityRouteOpen(state,entity,peer,true)&&!state.wars.some(war=>war.includes(entity.id)&&war.includes(peer.id))&&(peer.theater!==entity.theater||peer.controller===peer.id&&!peer.siege&&peer.food>=Math.max(4,Math.ceil(peer.population/3000))+4));
      neighbors.sort((a,b)=>Number(b.theater===entity.theater)-Number(a.theater===entity.theater)||(a.theater===entity.theater?b.food-a.food:0)||localCityRelation(state,entity.id,b.id)-localCityRelation(state,entity.id,a.id)||a.id.localeCompare(b.id));
      if(neighbors.length){entity.treasury-=2;entity.npcPeerTradeOffer={host:neighbors[0].id,remaining:2,lastAdvancedAt:now(state)};entity.lastNpcPeerTradeAt=now(state)}
    }
    if(entity.npcPeerTradeOffer&&entity.npcPeerTradeOffer.lastAdvancedAt!==now(state)){
      const offer=entity.npcPeerTradeOffer;offer.lastAdvancedAt=now(state);
      if(--offer.remaining<=0){
        const peer=localEntity(state,offer.host),reserve=peer&&Math.max(4,Math.ceil(peer.population/3000));
        const delivered=!!peer&&peer.controller===peer.id&&localCityRouteOpen(state,entity,peer)&&!state.wars.some(war=>war.includes(entity.id)&&war.includes(peer.id));
        if(delivered){recordLocalDiscovery(state,peer.id,entity.id,3,'peer_envoy');observeLocalCourtControl(state,entity,peer.theater,'peer_envoy')}
        const trust=localTradeTrust(peer)-councilVoice(state,peer,entity.id,'merchants');
        const accepted=!!(delivered&&autonomousCourtCanPlan(entity)&&entity.controller===entity.id&&!entity.siege&&entity.food<Math.max(12,Math.ceil(entity.population/3000)+6)&&entity.treasury>=3&&autonomousCourtCanPlan(peer)&&!peer.siege&&peer.food>=reserve+2&&localCityRelation(state,entity.id,peer.id)>=trust);
        if(accepted){entity.peerTradeRights||={};entity.peerTradeRights[peer.id]=now(state)+24}
        entity.lastNpcPeerTradeOutcome={host:offer.host,accepted,year:state.year,month:state.month};entity.npcPeerTradeOffer=null;
      }
    }
    if(autonomousCourtCanPlan(entity)&&entity.id!==state.localCampaign?.id&&entity.controller===entity.id&&!entity.siege&&state.month%3===0&&entity.food<Math.max(12,Math.ceil(entity.population/3000)+6)){
      for(const [peerId,until] of Object.entries(entity.peerTradeRights||{}).sort(([a],[b])=>a.localeCompare(b))){
        if(until<=now(state)||entity.treasury<3)continue;
        const peer=localEntity(state,peerId),reserve=peer&&Math.max(4,Math.ceil(peer.population/3000));
        if(!peer||!autonomousCourtCanPlan(peer)||peer.id===state.localCampaign?.id||peer.controller!==peer.id||peer.siege||peer.food-2<reserve||!localCityRouteOpen(state,entity,peer)||state.wars.some(war=>war.includes(entity.id)&&war.includes(peer.id)))continue;
        entity.treasury-=3;entity.food+=2;peer.treasury+=3;peer.food-=2;
        entity.lastNpcPeerTradeShipment={host:peer.id,food:2,price:3,year:state.year,month:state.month};
        break;
      }
    }
    if(entity.id!==state.player&&state.localCampaign?.id!==entity.id&&(entity.procedural&&!entity.proceduralVillage||autonomousCourtCanPlan(entity))&&entity.controller===entity.id&&!entity.siege){
      if(entity.type==='strongman'&&state.month%3===0&&(entity.lastVillageLevy?.year!==state.year||entity.lastVillageLevy?.month!==state.month)){
        entity.lastVillageLevy={year:state.year,month:state.month};
        const dependent=region.localEntities.find(site=>site.sponsor===entity.id&&site.controller===entity.id),village=dependent?.village;
        if(village&&village.storedFood>village.foodNeed*2&&village.satisfaction>55&&entity.food<Math.max(12,Math.ceil(entity.population/200))){village.storedFood--;village.satisfaction=Math.max(0,village.satisfaction-1);entity.food++}
      }
      const threat=localThreatStrength(state,entity);
      if(state.month%3===0&&entity.strategy>=3&&threat>entity.militia&&entity.treasury>=4&&entity.food>=2&&(entity.lastMobilized?.year!==state.year||entity.lastMobilized?.month!==state.month)){
        const recruits=Math.min(Math.max(0,Math.floor(entity.population*.22)-entity.militia),entity.strategy*60);
        if(recruits>0){entity.treasury-=4;entity.food-=2;entity.militia+=recruits;entity.lastMobilized={year:state.year,month:state.month}}
      }else if(entity.type!=='nomadic'&&state.month===12&&entity.strategy>=4&&threat===0&&entity.fort<3&&entity.treasury>=16&&entity.food>=6&&
        (entity.type!=='strongman'||!entity.procedural||(entity.treasury>=30&&strongmanNetwork(state,entity).strength>=4))&&(entity.lastFortified?.year!==state.year||entity.lastFortified?.month!==state.month)){
        entity.treasury-=12;entity.food-=2;entity.fort++;entity.lastFortified={year:state.year,month:state.month};
      }
    }
    const dated=entity.pending?.proposal==='supplies'||entity.pending?.localReplyTo||entity.pending?.introduction;
    const canAdvancePending=entity.pending&&(!dated||entity.pending.lastAdvancedAt!==now(state));
    if(canAdvancePending&&dated)entity.pending.lastAdvancedAt=now(state);
    if (canAdvancePending && --entity.pending.remaining <= 0) {
      const pending=entity.pending,{actor, proposal, expectedController} = pending;
      const submission = proposal === 'submission',incorporation=proposal==='incorporation';
      const buyer=state.factions[actor],supplyReady=proposal!=='supplies'||pending.escrow===SUPPLY_PRICE&&buyer?.food<20&&entity.food-SUPPLY_FOOD>=Math.max(4,Math.ceil((entity.population||3000)/3000))&&localTradeOpen(state,entity,actor);
      const original=pending.localReplyTo&&state.mail.messages.find(m=>m.id===pending.localReplyTo);
      const compensated=!!original&&proposal==='access';
      const interrupted=!!pending.introduction&&(!autonomousPartner(state,entity,actor)||!introducedPassage(state,entity,actor,pending.introduction,pending));
      const ready=!pending.localReplyTo||!!original&&entity.ruler?.id===original.context.rulerId&&autonomousPartner(state,entity,actor)&&
       (compensated?buyer?.treasury>=10&&!(entity.access[actor]>now(state)):
        proposal==='trade'&&localMarketReach(state,entity,actor)&&!(entity.tradeRights?.[actor]>now(state))&&entity.food-2>=Math.max(4,Math.ceil((entity.population||3000)/3000)));
      const chance=()=>Math.min(.90,localOfferChance(state,entity,actor,proposal)+(compensated ? .15 : 0));
      const submissionChance = Math.max(0.15, Math.min(0.85, 0.6 + (Number(entity.submissionAffinity?.[actor]) || 0)));
      const accepted = submission ? isLocalTown(entity) && entity.controller === expectedController && state.wars.some(pair => pair.includes(actor) && pair.includes(expectedController)) && host(state, entity)?.owner === actor && !entity.siege && state.armies.some(army => army.owner === actor && army.region === entity.theater && !army.move && army.men >= Math.max(1000, entity.militia)) && roll(entity) < submissionChance : incorporation ? pending.escrow===15&&!!buyer&&canIncorporateLocalPolity(state,entity,actor)&&roll(entity)<localOfferChance(state,entity,actor,proposal) : entity.controller === entity.id && !entity.siege && supplyReady && ready && !interrupted && roll(entity) < chance();
      if(accepted&&compensated){adjustLocalTreasury(state,actor,-10);entity.treasury+=10}
      entity.lastOutcome = {actor, proposal, accepted, year: state.year, month: state.month,...(pending.introduction?{introduction:pending.introduction}:{}),...(interrupted?{interrupted:true}:{}),...(compensated?{payment:accepted?10:0}:{}),...(proposal==='supplies'?{food:accepted?SUPPLY_FOOD:0,price:accepted?SUPPLY_PRICE:0,refunded:accepted?0:pending.escrow===SUPPLY_PRICE&&buyer?SUPPLY_PRICE:0}:incorporation?{payment:accepted?15:0,refunded:!accepted&&pending.escrow===15&&buyer?15:0}:{})};
      entity.pending = null;
      if(incorporation&&pending.escrow===15&&buyer){
        if(accepted){
          entity.treasury+=15;entity.controller=actor;entity.legalSovereign=actor;entity.militaryOccupier=null;
          entity.administrativeStatus='integrated';entity.resistance=0;releaseLocalProtection(state,entity,'incorporation');
          entity.access={};entity.tradeRights={};entity.peerTradeRights={};
          for(const peerId of Object.keys(entity.peerDefenseRights||{})){const peer=localEntity(state,peerId);if(peer?.peerDefenseRights)delete peer.peerDefenseRights[entity.id]}
          entity.peerDefenseRights={};
          const city=localEntity(state,actor);if(city?.peerTradeRights)delete city.peerTradeRights[entity.id];if(city?.peerDefenseRights)delete city.peerDefenseRights[entity.id];
          entity.incorporatedAt={actor,year:state.year,month:state.month,previousTitle:entity.id};
        }else {buyer.treasury+=15;if(state.localCampaign?.id===actor){const city=localEntity(state,actor);if(city)city.treasury+=15}}
      }
      if (accepted && proposal === 'access') entity.access[actor] = now(state) + 24;
      if (accepted && proposal === 'trade') {entity.tradeRights||={};entity.tradeRights[actor]=now(state)+24;}
      if(proposal==='supplies'&&pending.escrow===SUPPLY_PRICE&&buyer){if(accepted){entity.food-=SUPPLY_FOOD;entity.treasury+=SUPPLY_PRICE;buyer.food+=SUPPLY_FOOD}else buyer.treasury+=SUPPLY_PRICE}
      if (accepted && proposal === 'protectorate') signLocalProtection(state,entity,actor,'protector_offer');
      if (accepted && proposal === 'service') {entity.allegiance=actor;entity.access[actor]=now(state)+24;}
      if (accepted && proposal === 'recognition') {entity.recognizedBy=actor;entity.titleRecognizedAt={year:state.year,month:state.month};const village=region.localEntities?.find(site=>site.sponsor===entity.id)?.village;if(village){village.satisfaction=Math.min(100,village.satisfaction+3);village.security=Math.min(100,village.security+2)}}
      if (accepted && proposal === 'pasture') {entity.pastureRights[actor]=now(state)+24;entity.treasury+=6;}
      if (accepted && submission) { entity.controlRevision=(entity.controlRevision??0)+1; entity.controller = actor; entity.militaryOccupier = actor; entity.administrativeStatus = 'occupied'; entity.resistance = 18; }
      entity.lastOutcome.mailId=reportLocalOffer(state,entity,pending,accepted);
    }
    if (entity.siege) {
      const {actor, armyId} = entity.siege, army = state.armies.find(unit => unit.id === armyId && unit.owner === actor && unit.region === entity.theater && !unit.move && unit.men > 0);
      if (!army) {const former=state.armies.find(unit=>unit.id===armyId);if(former?.siege?.localEntityId===entity.id)former.siege=null;entity.siege = null; continue; }
      // Older saves could leave a town under siege after its controller
      // made peace, especially when the attacker already held the district.
      if(isLocalTown(entity)&&!state.wars.some(w=>w.includes(actor)&&w.includes(entity.controller))){
        if(army.siege?.localEntityId===entity.id){army.siege=null;army.order=null}
        entity.siege=null;
        continue;
      }
      if(entity.siege.armyMarked&&army.siege?.localEntityId!==entity.id){entity.siege=null;continue}
      if(!entity.siege.armyMarked){if(army.siege&&army.siege.localEntityId!==entity.id){entity.siege=null;continue}army.siege||={region:entity.theater,localEntityId:entity.id,remaining:entity.siege.remaining};entity.siege.armyMarked=true}
      const leaguePartners=new Set(localLeagueDefensePartners(state,entity.id));
      const defensePeers=[...new Set([...Object.keys(entity.peerDefenseRights||{}),...leaguePartners])].sort();
      for(const peerId of defensePeers){
        const bilateral=entity.peerDefenseRights?.[peerId]>now(state),league=leaguePartners.has(peerId);
        if(!bilateral&&!league||entity.siege.defenseAidFrom?.includes(peerId))continue;
        const peer=localEntity(state,peerId),adjacent=peer&&(peer.theater===entity.theater||ROUTES.some(([a,b])=>a===peer.theater&&b===entity.theater||b===peer.theater&&a===entity.theater));
        if(!adjacent||!(peer.type==='city_state'||autonomousCourtCanPlan(peer))||peer.controller!==peer.id||peer.siege||peer.food<6||peer.militia<300||!(peer.peerDefenseRights?.[entity.id]>now(state)||league&&localLeagueDefensePartners(state,peer.id).includes(entity.id))||peer.id===actor||state.wars.some(war=>war.includes(peer.id)&&war.includes(entity.id)))continue;
        if(peer.theater!==entity.theater&&![peer.theater,entity.theater].every(theater=>nonMilitaryAccessStatus(state,peer.id,theater,undefined,'commercial').allowed))continue;
        const soldiers=peer.theater===entity.theater||militaryAccessStatus(state,peer.id,entity.theater).allowed?Math.min(200,Math.floor(peer.militia*.1)):0;
        const leagueFunded=league&&!(bilateral&&peer.peerDefenseRights?.[entity.id]>now(state));
        if(leagueFunded&&!fundLocalLeagueDefense(state,entity.id,peer.id,soldiers))continue;
        peer.food-=2;entity.food+=2;peer.militia-=soldiers;entity.militia+=soldiers;
        entity.siege.defenseAidFrom||=[];entity.siege.defenseAidFrom.push(peer.id);
        entity.lastDefenseAid={peerId:peer.id,food:2,soldiers,source:leagueFunded?'local_league':'bilateral_compact',year:state.year,month:state.month};
        state.log.unshift({year:state.year,month:state.month,en:`${peer.name[0]} sent 2 food${soldiers?` and ${soldiers} militia`:''} to besieged ${entity.name[0]}.`,zh:`${peer.name[1]}向被围困的${entity.name[1]}送来2粮食${soldiers?`及${soldiers}名民兵`:''}。`});
      }
      army.men = Math.max(1, army.men - Math.max(20, Math.round(entity.militia * 0.012 * (1+(entity.strategy||0)*.08))));
      entity.militia = Math.max(0, Math.round(entity.militia * 0.9));
      entity.siege.remaining--;army.siege.remaining=entity.siege.remaining;
      if (entity.siege.remaining > 0 || army.men <= entity.militia) continue;
      if(isLocalTown(entity))entity.controlRevision=(entity.controlRevision??0)+1;
      entity.controller = actor;
      entity.militaryOccupier = actor;
      entity.administrativeStatus = 'occupied';
      entity.resistance = 30;
      entity.tradeRights = {};
      for(const peerId of Object.keys(entity.peerDefenseRights||{})){const peer=localEntity(state,peerId);if(peer?.peerDefenseRights)delete peer.peerDefenseRights[entity.id]}
      if (entity.type==='city_state'||['microstate','tribe'].includes(entity.type)
          && (entity.procedural||entity.historical)&&Number.isInteger(entity.population)&&Number.isInteger(entity.strategy)) entity.peerDefenseRights = {};
      else delete entity.peerDefenseRights;
      releaseLocalProtection(state,entity,'conquest');
      entity.allegiance = null;
      entity.siege = null;
      army.siege=null;
      entity.lastOutcome = {actor, proposal: 'siege', accepted: true, year: state.year, month: state.month};
      if(entity.type==='strongman')for(const village of region.localEntities||[])if(village.sponsor===entity.id&&village.controller===entity.id){village.controller=actor;village.lastPatronController=actor;village.militaryOccupier=actor;village.administrativeStatus='occupied';village.village.project=null;village.village.satisfaction=Math.max(0,village.village.satisfaction-10)}
    }
    if (entity.administrationProject) {
      const {actor} = entity.administrationProject;
      const garrison = host(state, entity)?.owner === actor && state.armies.some(army => army.owner === actor && army.region === entity.theater && army.men >= 1000 && !army.move);
      if (entity.controller !== actor) entity.administrationProject = null;
      else if (garrison && --entity.administrationProject.remaining <= 0) {
        entity.administrationProject = null;
        entity.administrativeStatus = 'administered';
      }
    }
    if(entity.overlord)settleLocalProtection(state,entity,localTradeOpen);
  }
  advanceLocalTrade(state);
  return state;
}
