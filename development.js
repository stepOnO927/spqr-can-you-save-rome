import {fleetReturnMonths} from './naval.js?v=20261228p';
import {nationalBudget} from './national-budget.js?v=20261224i';
import {recordExpense} from './expense-ledger.js?v=20261213';

// Phase XIV. All numbers below are game balance values, not historical measurements.
export const IDEA_CATEGORIES = [
  {id:'military',name:['Military & Training','军事与训练']},
  {id:'government',name:['Government & Law','政治与法律']},
  {id:'diplomacy',name:['Diplomacy & Intelligence','外交与情报']},
  {id:'economy',name:['Economy & Society','经济与社会']},
  {id:'culture',name:['Education, Culture & Belief','教育、文化与信仰']}
];
export const IDEA_SLOT_ADMIN_UPKEEP=1;
// Public Works improves local support only where the state has completed visible civic infrastructure.
export const PUBLIC_WORKS_BUILDINGS=new Set(['road','irrigation','drain','dam','reservoir','aqueduct','sewer','bridge','port','square','bath','administration']);
const appianSource='https://www.parcoarcheologicoappiaantica.it/il-parco/storia/lappia-ieri/regina-viarum/';
const gracchusMilestonesSource='https://classics.mit.edu/Plutarch/gracchus.html#203';
const miningSource='https://oxrep.site.ox.ac.uk/mines-database';
const quarrySource='https://oxrep.site.ox.ac.uk/stone-quarries-database';
const alesiaSource='https://alesia.com/archeologie/';
const numantiaSource='https://www.spain.info/en/places-of-interest/siege-numancia-archaeological-education-centre/';
const siegeSource='https://adfonteslibrary.org/work-caesar-civil-war';
const massiliaSource='https://adfonteslibrary.org/work-caesar-civil-war';
const militaryTransportSource='https://adfonteslibrary.org/work-caesar-civil-war';
const librarySource='https://en.wikisource.org/wiki/Letters_to_Atticus/4.4b';
const cloacaSource='https://www.sovraintendenzaroma.it/i_luoghi/roma_antica/monumenti/cloaca_massima';
const marciaSource='https://www.sovraintendenzaroma.it/i_luoghi/roma_antica/monumenti/acquedotto_marcio';
const pompeiiBathSource='https://www.geschkult.fu-berlin.de/e/klassarch/forschung/projekte/pompeji/index.html';
const verrineSource='https://www.attalus.org/cicero/verres23.html';
const catoEstateSource='https://thelatinlibrary.com/cato/cato.agri.html';
const oratorSource='https://www.attalus.org/cicero/deoratore1B.html';
const catoGranarySource='https://thelatinlibrary.com/cato/cato.agri.html';
const catoWaterSource='https://thelatinlibrary.com/cato/cato.agri.html';
const catoCraftSource='https://thelatinlibrary.com/cato/cato.agri.html';
const ciceroTrainingSource='https://www.attalus.org/cicero/caelius.html';
const pompeiiForumSource='https://www.pompeionline.net/en/buildings-and-places/regio-viii/basilica-viii-1-1';
const apteraCisternSource='https://ancientaptera.gr/en/cisterns/';
const alyziaDamSource='https://www.itia.ntua.gr/en/getfile/1175/2/documents/2012FloodsInGreece_pp_1.pdf#page=10';
const scipioInscriptionSource='https://www.museivaticani.va/content/museivaticani/en/collezioni/musei/museo-pio-clementino/sarcofago-scipione-barbato.html';
const gallicTrainingSource='https://adfonteslibrary.org/work-caesar-gallic-war';
const gallicNavySource='https://adfonteslibrary.org/work-caesar-gallic-war';
const gallicShipsSource='https://adfonteslibrary.org/work-caesar-gallic-war';
const polybiusTreatySource='https://www.gutenberg.org/files/44125/44125-h/44125-h.htm#b3_22';
const polybiusApameaSource='https://www.gutenberg.org/files/44126/44126-h/44126-h.htm#b21_45';
const ciceroPiratesSource='https://www.attalus.org/cicero/manilia.html';
const ciceroBalbusSource='https://www.attalus.org/cicero/balbus.html';
const diodorusTablesSource='https://topostext.org/work/134#12.26.1';
const ciceroArchiaSource='https://beta.perseus.tufts.edu/urn:cts:latinLit:phi0474.phi016.perseus-eng2:7/';
const gallicScoutsSource='https://adfonteslibrary.org/work-caesar-gallic-war';
const pompeiiGreekSource=pompeiiForumSource;
const frontinusInformantsSource='https://en.wikisource.org/wiki/Stratagems/Book_1#E.I.II.1';
// Anchor each citation to the opening passage in the linked edition.
const civilParagraphs={
 '1.25':'s3-p5','1.27':'s3-p7','1.32':'s4-p2','1.34':'s4-p4','1.35':'s4-p5','1.36':'s4-p6','1.37':'s4-p7','1.39':'s4-p9','1.40':'s4-p10','1.48':'s5-p8','1.54':'s6-p4','1.57':'s6-p7','1.58':'s6-p8',
 '2.1':'s10-p1','2.3':'s10-p3','2.4':'s10-p4','2.5':'s10-p5','2.17':'s13-p2','2.18':'s13-p3','2.19':'s13-p4','2.22':'s14-p2','2.25':'s14-p5','3.4':'s19-p4'
};
const gallicParagraphs={'2.11':'s12-p3','2.20':'s14-p4','3.9':'s21-p3','5.1':'s39-p1','7.85':'s64-p8'};
function passageURL(url,title=''){
 const section=title.match(/\d+\.\d+/)?.[0];
 if(url.endsWith('/crassus.html'))return url+(section==='19.2'?'#590':'#782');
 const paragraphs=url.endsWith('-civil-war')?civilParagraphs:url.endsWith('-gallic-war')?gallicParagraphs:null;
 return paragraphs?.[section]?url+'#par-e'+paragraphs[section].slice(1):url;
}
const source=(url,title)=>({title:title??(url.includes('metmuseum')?'Metropolitan Museum of Art':url.includes('whc.unesco')?'UNESCO World Heritage Centre':url.includes('oxrep.')?'Oxford Roman Economy Project':url.includes('musee-archeologie')?'Musée d’Archéologie nationale':url.includes('numanciasoria')?'Numancia Archaeological Site':url.includes('/cato/')?'Cato, On Agriculture':url.includes('attalus.org/cicero/caelius')?'Cicero, Pro Caelio 11':url.includes('/Plutarch/gracchus.html')?'Plutarch, Life of Caius Gracchus 7.2':url.includes('work-caesar-civil-war')?'Caesar, Civil Wars':url.includes('uni-heidelberg.de')?'Germania 93 (2015)':url.includes('persee.fr')?'Mélanges de l’École française de Rome':url.includes('sovraintendenzaroma.it')?'Sovrintendenza Capitolina':url.includes('sabapancona.cultura.gov.it')?'Italian Ministry of Culture':url.includes('museivaticani.va')?'Vatican Museums':url.includes('pompeiisites.org')?'Pompeii Archaeological Park':'Historical source'),url:passageURL(url,title)});
export const IDEAS = [
  {id:'legion-training',category:'military',name:['Legion Field Training','军团战场训练'],cost:24,months:3,adopt:12,effects:{recruitMorale:6,combatAttack:.06,upkeep:2},context:["When the Nervii attacked, Caesar says veterans drew on earlier battles to act without waiting for orders. His legates had stayed with their legions while the camp was unfinished. The game turns that experience into a training policy that improves recruit morale and attack.","凯撒记载，内尔维人突袭时，老兵凭以往的实战经验自行应变。营垒尚未筑成，各副将也依令留在本军团。游戏将这种经验改编为训练政策，提高新兵士气和进攻能力。"],source:source(gallicTrainingSource,'Caesar, Gallic War 2.20')},
  {id:'frontier-defense',category:'military',name:['Prepared Border Defense','边境预备防御'],cost:22,months:3,adopt:10,effects:{combatDefense:.09,upkeep:1,combatAttack:-.02},context:["At Ilerda, Caesar left six cohorts to guard a bridge, the camp and the baggage. Facing Afranius, he ordered a ditch dug to screen men building the next camp. The game turns these field precautions into a standing policy that strengthens defense at a small cost to attack.","凯撒记载，在伊莱尔达附近，他留下六个步兵大队守卫桥梁、营地和辎重。面对阿弗拉尼乌斯的军队，他又下令掘壕，掩护修筑新营的士兵。游戏将这些临阵措施改编为常设政策，增强防御，略微削弱进攻。"],source:source(massiliaSource,'Caesar, Civil Wars 1.40–42')},
  {id:'reserve-mobilization',category:'military',name:['Reserve Mobilization','预备役动员'],cost:24,months:3,adopt:12,effects:{manpower:120,recruitMorale:10,upkeep:2},context:["For the Spanish campaign Caesar lists cavalry from earlier wars alongside new contingents from Gaul, Aquitania and nearby mountain communities. The game imagines a permanent reserve that expands the levy pool and raises recruit morale. Caesar describes a single campaign.","凯撒在叙述西班牙战役时，列出了随他征战多年的骑兵，以及从高卢、阿基塔尼亚和邻近山区新征集的部队。史料记述的是一次战役的兵力调集。游戏设想将其发展为常设预备役，扩大征兵池并提高新兵士气。"],source:source(massiliaSource,'Caesar, Civil Wars 1.39')},
  {id:'senatorial-consultation',category:'government',adoptionCulture:'roman-local',nativeCommands:['caesar','senate'],name:['Senatorial Consultation','元老院协商'],cost:20,months:2,adopt:12,effects:{consultationStability:1,consultationSupport:1,decisionDelay:1},conflicts:['central-administration'],context:['Caesar says he convened the Senate in Rome in 49 BCE. It approved envoys to Pompey, but after three days no one agreed to go. The limited stability and Roman civic support in this optional policy are game interpretations, not the outcome of that debate. A foreign court needs a supportive Roman civic community before adopting this Roman institution.','凯撒记载，前49年他在罗马召集元老院。元老院同意派使节见庞培，但讨论三日后仍无人愿意出使。本可选政策所提供的有限稳定度及罗马公民社群支持属于游戏诠释，并非该次辩论的实际成果。外国朝廷需要统治支持该制度的罗马公民社群，才能采用这项罗马制度。'],source:source(massiliaSource,'Caesar, Civil Wars 1.32–33')},
  {id:'central-administration',category:'government',name:['Centralized Administration','中央集权行政'],cost:26,months:4,adopt:16,effects:{treasury:2,centralStrain:1},conflicts:['senatorial-consultation'],context:['Varro ordered provincial levies, shipbuilding and collection in Further Spain. The income and limited strain outside a court’s home culture are game interpretations, not evidence for a universal provincial reaction.','瓦罗在远西班牙下令征兵、造船并征集物资。收入与非本国文化辖区的有限压力属于游戏诠释，并非所有行省都会反抗的史料证据。'],source:source(siegeSource,'Caesar, Civil Wars 2.17–18')},
  {id:'provincial-autonomy',category:'government',name:['Provincial Autonomy','行省自治'],cost:25,months:3,adopt:14,effects:{loyalty:2,treasury:-2},conflicts:['central-administration'],context:['Corduba and Carmona took local action against Varro; this does not prove formal provincial autonomy or a fixed loyalty gain.','科尔杜巴与卡尔莫纳自行采取反瓦罗行动；这不证明行省享有正式自治或固定忠诚加成。'],source:source(siegeSource,'Caesar, Civil Wars 2.19')},
  {id:'provincial-tax-review',category:'government',name:['Provincial Tax Review','行省税务复核'],cost:25,months:3,adopt:14,effects:{taxReview:1,upkeep:2},context:['Cicero says Sicilian tithe rules were reviewed by Roman magistrates and alleges that Verres overrode established protections. Regular local review is a game policy: in administratively integrated territories it softens, but does not remove, the discontent caused by high taxes.','西塞罗记述罗马官员审议西西里什一税规则，并指控维勒斯破坏既有保障。定期地方复核是游戏政策：在行政融合度较高的领土，它减轻但不消除高税引起的不满。'],source:source(verrineSource,'Cicero, In Verrem 2.3.17–21')},
  {id:'hardline-diplomacy',category:'diplomacy',name:['Hardline Diplomacy','强硬外交'],cost:20,months:2,adopt:10,effects:{diplomacyPressure:12,relations:-2},conflicts:['diplomatic-accommodation'],context:['The older Apamea settlement imposed ships, tribute and hostages on Antiochus; diplomatic pressure here is an abstract policy, not a 49 BCE event.','较早的阿帕梅亚和约向安条克索取舰船、贡赋与人质；此处外交施压是抽象政策，并非前49年的事件。'],source:source(polybiusApameaSource,'Polybius, Histories 21.45 (Shuckburgh)')},
  {id:'royal-court-liaison',category:'diplomacy',name:['Royal Court Liaison','王廷联络'],cost:25,months:3,adopt:13,effects:{royalCourtCredit:8,upkeep:3},context:['In 51 BCE Cicero described maintaining contact with allied kings, while warning that other royal support was uncertain. This optional network modestly helps form alliances with independent kingdoms; it cannot override war or conflicting alliances. The bonus and upkeep are game values.','西塞罗在前51年记述与盟邦国王保持联络，也警告其他王廷的支持并不可靠。这一可选联络网略微帮助与独立王国结盟，但不能绕过战争或相互冲突的同盟。加成与维护费属于游戏数值。'],source:source('https://www.attalus.org/cicero/adfam15.html','Cicero, Ad Familiares 15.1.5–6; 15.2.2–4')},
  {id:'diplomatic-accommodation',category:'diplomacy',name:['Diplomatic Accommodation','外交妥协'],cost:20,months:2,adopt:10,effects:{diplomacy:5,upkeep:1},conflicts:['hardline-diplomacy'],context:['Massilian envoys professed equal goodwill toward Caesar and Pompey and denied both entry to their city and ports; soon afterward Domitius entered and took command of its defense. This policy and its bonus are game interpretations, not a successful neutrality agreement.','马赛使者宣称对凯撒和庞培同样友善，并拒绝双方进入城内及港口；不久多米提乌斯入城，接掌守城指挥。本政策及其加成属于游戏诠释，并非一次成功的中立协议。'],source:source(massiliaSource,'Caesar, Civil Wars 1.35–36')},
  {id:'commercial-agreements',category:'diplomacy',name:['Commercial Agreements','商业协定'],cost:24,months:3,adopt:12,effects:{diplomacy:3,treasury:1,upkeep:1},context:['Polybius records much earlier Roman–Carthaginian trade terms; this is treaty practice, not evidence of a new 49 BCE agreement.','波利比乌斯记载更早的罗马与迦太基贸易条款；此卡取其条约惯例，并非前49年的新协定。'],source:source(polybiusTreatySource,'Polybius, Histories 3.22–26')},
  {id:'public-works',category:'economy',name:['State-Sponsored Public Works','国家公共工程'],cost:24,months:3,adopt:12,effects:{constructionDiscount:4,treasury:-1,publicWorksLoyalty:1},context:['Armies built and repaired bridges at Ilerda to preserve supplies. The construction discount and quarterly loyalty gain only where civic infrastructure has been completed are game abstractions.','军队在伊莱尔达修筑和修复桥梁以维持补给。建造折扣，以及仅在已建成公共设施的地方每季提高忠诚，均属于游戏抽象。'],source:source(massiliaSource,'Caesar, Civil Wars 1.40–41')},
  {id:'tax-farming',category:'economy',name:['Tax Farming','包税制'],cost:20,months:3,adopt:10,effects:{taxFarming:1},context:['Cicero reports Sicilian tithe rights being auctioned and alleges abuses by a collector under Verres. In this optional game policy, each six taxable, integrated territories allow one provincial contract, rounded up to at most three. The contracts go to the eligible territories with the highest base tax; each earns one treasury monthly and strains only that contracted territory quarterly, or monthly under high tax. Low tax pauses both income and strain. This selection and all rates are game abstractions.','西塞罗记述西西里谷物什一税征收权的拍卖，也指控维勒斯手下征税人滥权。游戏中这项可选政策每六处可征税且行政融合的领土提供一份行省包税契约，向上取整、最多三份；契约分配给基础税收最高的合格领土。每份契约每月带来1国库，只使签约地区每季降低忠诚与满意度，高税率时每月下降。低税率使收入和压力同时暂停。分配方法和数值属于游戏抽象。'],source:source(verrineSource,'Cicero, In Verrem 2.3.17–22, 32–37')},
  {id:'estate-organization',category:'economy',name:['Estate Organization','庄园组织'],cost:23,months:3,adopt:12,effects:{food:2,upkeep:1},context:['Cato advises estate owners to supervise overseers, labor, harvests and accounts. The state food increase and monthly administrative cost are game interpretations; his passage does not establish a province-wide loyalty loss.','加图建议庄园主督察管事、劳力、收成与账目。国家粮食增益与每月行政费用属于游戏诠释；原文没有证明所有行省都会降低忠诚。'],source:source(catoEstateSource,'Cato, On Agriculture 1–2')},
  {id:'rhetorical-education',category:'culture',name:['Greek Rhetorical Education','希腊修辞教育'],cost:22,months:3,adopt:12,effects:{researchDiscount:4,upkeep:2},context:['Crassus, speaking in Cicero’s dialogue, recalls translating Greek orators’ speeches as an exercise.','在西塞罗的对话作品中，克拉苏回忆自己曾以翻译希腊演说家的讲辞作为练习。'],source:source(oratorSource,'Cicero, De Oratore 1.155')},
  {id:'cultural-accommodation',category:'culture',name:['Cultural Accommodation','文化包容'],cost:22,months:3,adopt:12,effects:{culturalAccommodation:1,accommodationStability:1,treasury:-1},context:['Cicero argues that an allied Gaditanian could receive Roman citizenship. This optional game policy improves satisfaction each quarter only in a different-culture province with administrative integration of at least 45. Its national stability lift needs such a province and stops at 80. His defense of one person does not prove broad cultural or religious tolerance; the rates and treasury cost are game values.','西塞罗为一位来自盟邦加的斯的罗马公民身份辩护。本可选游戏政策仅在行政融合度至少为45的异文化行省每季度改善当地满意度。全国稳定度增益也需要这样的辖区，并在80点停止。为一人辩护不能证明普遍的文化或宗教宽容；增益速度与财政成本是游戏数值。'],source:source(ciceroBalbusSource,'Cicero, Pro Balbo 25–27')},
  {id:'civic-education',category:'culture',name:['Civic Education','公民教育'],cost:24,months:3,adopt:12,effects:{civicEducationStability:1,researchDiscount:2,upkeep:2},context:['Crassus, speaking in Cicero’s dialogue, urges orators to study law, Senate custom and allied treaties; this does not establish public schooling. The limited quarterly stability lift and research discount are game values.','在西塞罗的对话作品中，克拉苏主张演说家研习法律、元老院惯例与盟邦条约；这不证明存在大众公民学校。有限的季度稳定度增益和研究折扣属于游戏数值。'],source:source(oratorSource,'Cicero, De Oratore 1.159')}
];
IDEAS.push({id:'sanctuary-protection',category:'culture',name:['Provincial Sanctuary Protection','行省圣所保护'],cost:25,months:3,adopt:12,effects:{sanctuaryProtection:1,upkeep:2},context:['Cicero reports Sicilian outrage after Verres took sacred images from Henna. Protecting locally important sanctuaries is a game policy, not a documented universal Roman guarantee.','西塞罗记载维勒斯从恩纳圣所夺走神像后，当地人深感愤怒。保护地方重要圣所是游戏政策，并非史料证实的罗马普遍保障。'],source:source('https://www.attalus.org/cicero/verres24_3.html','Cicero, In Verrem 2.4.110–115')});
IDEAS.push({id:'ancestral-rites',category:'culture',name:['Ancestral Rites Patronage','传统祭仪扶持'],cost:28,months:3,adopt:14,effects:{ancestralRites:1,upkeep:3},conflicts:['provincial-rites-charter'],context:['In De Legibus 2.8.19–22, Cicero proposes preserving inherited family rites while restricting private worship of new or foreign gods without public recognition. This is a proposed Roman law, not evidence that it was enacted or applied to every province. Supporting each faction’s own traditions, the quarterly local effects and the upkeep are game adaptations; influential different rites may lose support.','西塞罗在《论法律》2.8.19—22主张保存家族传承的祭仪，同时限制未经公认的新神或外来神的私人崇拜。这是罗马法律的拟议条文，并非它已实施或适用于每个行省的证据。游戏让各派系扶持自身传统；每季地方效果及维护费均属改编，有影响力的其他祭仪可能失去支持。'],source:source('https://droitromain.univ-grenoble-alpes.fr/Auteurs_anciens/delegibus2_lat.htm','Cicero, De Legibus 2.8.19–22')});
IDEAS.push({id:'provincial-rites-charter',category:'culture',name:['Provincial Rites Accord','地方祭仪协定'],cost:27,months:4,adopt:14,effects:{provincialRitesCharter:1,upkeep:3},conflicts:['ancestral-rites'],context:['In a prosecution speech, Cicero says envoys from Henna sought the return of sacred images and invoked an ancestral custom about whether to testify against Verres. He does not describe a provincial rites charter. This optional accord is a game adaptation: it helps provinces with a substantial minority tradition only while local rites are recognized.','西塞罗在控诉演说中说，恩纳使者要求归还神像，并援引祖传惯例决定是否出庭指控维勒斯；原文没有记载行省祭仪协定。本可选协定属于游戏改编：只有承认地方祭仪时，它才帮助拥有一定比例少数信仰的行省。'],source:source('https://www.attalus.org/cicero/verres24_3.html','Cicero, In Verrem 2.4.113–115')});
IDEAS.push(
 {id:'public-legal-reference',category:'government',name:['Public Legal Reference','公开法律参照'],cost:23,months:3,adopt:12,effects:{loyalty:2,upkeep:2},context:['Diodorus says the Twelve Tables were engraved and publicly displayed centuries before 49 BCE. This policy represents maintaining accessible legal records; its loyalty effect is a game interpretation.','狄奥多罗斯记载十二铜表法在前49年数世纪前已刻写并公开展示。本政策代表维护可查阅的法律记录；忠诚效果属于游戏诠释。'],source:source(diodorusTablesSource,'Diodorus Siculus, Library of History 12.26.1')},
 {id:'citizen-registration',category:'government',name:['Allied Citizen Registration','盟邦公民登记'],cost:24,months:3,adopt:13,effects:{citizenRegistration:1,citizenRegistrationManpower:80,upkeep:2},context:['Cicero describes allied-city citizenship, residence in Italy and a time-limited declaration to a praetor under an earlier law. The game limits this policy’s support to controlled Italian territories with administrative integration of at least 45. One such territory also enables the national manpower gain; the quarterly and monthly numbers are game abstractions, not measured effects or universal grants.','西塞罗记载更早法令中的盟邦城市公民资格、意大利居住和限期向裁判官申报。游戏把本政策的地方支持限于己方控制且行政融合度至少45的意大利领土；至少有一处合格领土时才获得全国兵源增益。季度和月度数值属于游戏抽象，并非史料测得的效果，也不是普遍授予公民权。'],source:source(ciceroArchiaSource,'Cicero, Pro Archia 7')}
);
IDEAS.push({id:'field-reconnaissance',category:'military',name:['Field Scout Coordination','战场斥候编组'],cost:25,months:3,adopt:13,effects:{scoutReliability:.12,upkeep:2},context:['Caesar reports holding his army back until scouts checked a retreating enemy in 57 BCE. Coordinated verification modestly improves this game’s field reports but cannot remove uncertainty or deception.','凯撒记载在前57年敌军撤退时，他让军队停留，待斥候复核消息。协调核查在游戏中略微改善战场报告，但无法消除不确定性或欺骗。'],source:source(gallicScoutsSource,'Caesar, Gallic War 2.11')});
IDEAS.push({id:'numidian-mounted-scouts',category:'military',origin:'numidia',originCulture:'north-african',name:['Numidian Mounted Scouts','努米底亚骑马斥候'],cost:27,months:4,adopt:15,effects:{scoutReliability:.08,plainProbeConcealment:.2,upkeep:2},context:['Caesar records King Juba sending Numidian horsemen to support Varus at Utica in 49 BCE; they fought Curio’s cavalry. He does not say they served as scouts. This optional policy adapts mounted local guides for field reconnaissance. The game gives these riders a better chance of avoiding notice when probing a plain. Their bonuses and upkeep are design choices. Reports can still miss or misidentify enemy forces. A foreign ruler must govern a supportive North African community to adopt it.','凯撒记载前49年朱巴国王派努米底亚骑兵支援乌提卡的瓦鲁斯，并与库里奥的骑兵交战；原文并未称他们为斥候。本可选政策将本地骑马向导用于战场侦察，属于游戏改编。游戏设定骑兵在平原试探时更不易暴露。各项加成与维护费均为游戏数值，报告仍可能遗漏或误判敌军。外来统治者须统治得到当地支持的北非社群才能装配。'],source:source('https://adfonteslibrary.org/work-caesar-civil-war','Caesar, Civil Wars 2.25')});
IDEAS.push({id:'galatian-auxiliary-muster',category:'military',origin:'galatia',name:['Galatian Auxiliary Muster','加拉太辅助兵征募'],cost:25,months:3,adopt:14,effects:{galatianMuster:6,upkeep:2},context:['In his account of Pompey’s later army, Caesar lists six hundred Gauls brought by Deiotarus among the cavalry, not as a general infantry levy. This optional policy adapts that example into local recruitment preparation only in supportive, administratively integrated Galatian communities; the game morale effect applies to all newly raised forces there. The bonus, upkeep and adoption gate are game rules, not figures attested by Caesar or evidence of a standing policy in 49 BCE.','凯撒记述庞培后来的军队时，把德约塔鲁斯带来的六百名高卢人列在骑兵之中，并非泛指步兵征募。本可选政策将这一事例改编为只在支持统治、行政融合的加拉太社群进行的地方征募准备；游戏士气效果适用于当地所有新军。加成、维护费与装配门槛均属游戏规则，史料也不证明前49年已有常设政策。'],source:source('https://adfonteslibrary.org/work-caesar-civil-war','Caesar, Civil Wars 3.4')});
IDEAS.push({id:'parthian-arrow-trains',category:'military',origin:'parthia',name:['Parthian Arrow Supply Trains','帕提亚箭矢补给队'],cost:27,months:4,adopt:15,effects:{parthianArrowTrains:.10,upkeep:1},context:['Plutarch, writing long after the battle of Carrhae in 53 BCE, describes camels carrying replacement arrows to Parthian horse archers. This optional policy adapts that field logistics practice: a supplied defender in an owned Parthian-culture plain gains a conditional combat defense bonus. It does not apply in hills, at sea or under weak supply; adoption by a foreign ruler needs a supportive local community. The bonus, geographic rule and upkeep are game values, not measurements in Plutarch.','后世普鲁塔克记述前53年卡莱战役中，骆驼为帕提亚骑射手运送备用箭矢。本可选政策改编这种野战补给方法：在己方帕提亚文化平原且补给充足时，守军获得有条件的防御加成。山地、海上或补给不足时不生效；外来统治者须有支持它的当地社群。加成、地域限制及维护费均属游戏数值，并非普鲁塔克的测量。'],source:source('https://classics.mit.edu/Plutarch/crassus.html','Plutarch, Life of Crassus 25.1')});
IDEAS.push({id:'armenian-highland-provisioning',category:'military',origin:'armenia',name:['Armenian Highland Provisioning','亚美尼亚高地军需筹划'],cost:26,months:4,adopt:14,effects:{armenianHighlandSupply:.08,upkeep:2},context:['Plutarch, writing long after Carrhae, says King Artavasdes promised supplies if Crassus took the Armenian mountain route in 53 BCE. Crassus declined. This optional policy adapts local route knowledge and provisioning: an army on an owned Armenian-culture hill gains a small supply improvement only while its land route remains reachable. It does not help an isolated army, foreign terrain, or an army at sea. Foreign rulers need local support to adopt it. The bonus, costs and restrictions are game rules, not measured ancient effects or proof of a permanent institution in 49 BCE.','后世普鲁塔克记述，前53年亚美尼亚王阿尔塔瓦兹德建议克拉苏经亚美尼亚山地行军，承诺沿途供应军需。克拉苏没有采纳这一建议。本可选政策改编当地路线知识与军需筹划：军队位于己方亚美尼亚文化丘陵，且陆路补给可达时，获得小幅补给改善。孤立军队、其他地形及海上军队不受益；外来统治者须获得当地支持才能装配。加成、成本及限制均为游戏规则，不是史料测得的效果，也不证明前49年有常设制度。'],source:source('https://classics.mit.edu/Plutarch/crassus.html','Plutarch, Life of Crassus 19.2')});
IDEAS.push({id:'field-march-coordination',category:'military',name:['Coordinated Field Marches','野战行军调度'],cost:28,months:4,adopt:15,effects:{march:1,upkeep:3},context:["Caesar sent Fabius ahead with three legions. After driving the enemy outpost from a Pyrenean pass, Fabius pressed on by forced marches toward Afranius’s army in Spain. In the game, route planning saves up to one month per land leg, with a minimum of one month per leg. Sea crossings take the same time.","凯撒派法比乌斯率三个军团先行。法比乌斯驱逐了比利牛斯山口的敌军哨兵，随即急行军，向西班牙境内的敌将阿弗拉尼乌斯所部推进。游戏中，路线筹划可使每段陆路行程最多缩短一个月，每段至少耗时一个月。海路航程不变。"],source:source(massiliaSource,'Caesar, Civil Wars 1.37')});
IDEAS.push({id:'field-reserve-command',category:'military',name:['Field Reserve Command','野战预备队指挥'],cost:26,months:4,adopt:14,effects:{combinedDefense:.05,upkeep:2},context:['At Alesia in 52 BCE, Caesar describes shifting cohorts to support hard-pressed defensive sectors. This optional command practice adds 5% defense only when at least two friendly armies defend an owned theater together with adequate supply. It is not a standing 49 BCE institution; the threshold, bonus and monthly cost are game rules.','凯撒记述前52年阿莱西亚之战中调遣步兵队增援吃紧的防线。本可选指挥惯例仅在至少两支己方部队共同守卫己方战区、且补给足够时增加5%防御。它并非史料证实的前49年常设机构；门槛、加成和月费均为游戏规则。'],source:source('https://adfonteslibrary.org/work-caesar-gallic-war','Caesar, Gallic War 7.85–87')});
IDEAS.push({id:'court-informant-patronage',category:'diplomacy',name:['Court Informant Patronage','宫廷情报人员扶持'],cost:25,months:3,adopt:14,effects:{agentCapacity:1,upkeep:3},context:["Frontinus describes an earlier ruse. Scipio Africanus sent officers disguised as servants with Laelius to visit Syphax. Chasing a loose horse gave them a chance to inspect the camp. This account cannot establish a permanent Roman spy service. In play, upkeep funds one additional spy or counterintelligence mission at a time. Reports can still be wrong.","据后世的弗龙提努斯记载，大西庇阿派军官乔装成仆从，随莱利乌斯出使西法克斯的营地。他们故意放走一匹马，借追马之机察看营防。这段记载不能证明罗马设有常备谍报机构。游戏中，支付维护费后，可同时执行的间谍或反谍任务上限增加一项，情报仍可能有误。"],source:source(frontinusInformantsSource,'Frontinus, Stratagems 1.2.1')});
IDEAS.push({id:'civic-exercise',category:'culture',name:['Civic Exercise Patronage','公民体能训练扶持'],cost:26,months:4,adopt:14,effects:{civicExercise:4,upkeep:3},context:['Aristotle discusses civic exercise and criticizes excessive Spartan severity in Politics VIII.4. This policy adapts supervised practice in administratively integrated towns; it raises recruit morale there, not across an entire population. The bonus and upkeep are game values.','亚里士多德在《政治学》卷八第4章讨论城邦体能训练，并批评斯巴达式的过度严苛。本政策把有组织的训练改编到行政融合程度较高的城市；只提高当地新兵士气，不作用于全体人口。加成与维护费属于游戏数值。'],source:source('https://classics.mit.edu/Aristotle/politics.8.eight.html','Aristotle, Politics VIII.4')});
IDEAS.push({id:'philosophical-patronage',category:'culture',name:['Philosophical and Scholarly Patronage','哲学与学术赞助'],cost:25,months:4,adopt:15,effects:{ideaResearchDiscount:3,upkeep:2},requiresBuilding:'library',context:['In 56 BCE Cicero described Tyrannio arranging his private books with help from Atticus’s staff. This optional policy funds scholarly exchange through an owned private collection; its discount applies only to future national-idea research. It does not establish a public library or a measured ancient research rate.','前56年，西塞罗记述蒂兰尼奥在阿提库斯属员协助下整理其私人藏书。本可选政策通过统治范围内的私人藏书室资助学者交流，只降低后续国家理念研究费用；它不证明当时存在公共图书馆，也不代表史料测得的研究速度。'],source:source('https://www.attalus.org/cicero/atticus4.html','Cicero, Letters to Atticus 4.8')});
IDEAS.push({id:'estate-labor-control',category:'economy',name:['Restrictive Estate Labor','庄园劳役约束'],cost:25,months:4,adopt:14,effects:{estateLabor:1,upkeep:1},conflicts:['negotiated-crop-shares','seasonal-labor-contracts'],context:['In On Agriculture 5, Cato instructs the overseer to settle disputes among enslaved workers, punish offenses proportionately and guard against hunger and cold. This optional policy models harsher control only in productive rural territories. It is not the late Roman bound colonate, nor proof that every estate followed Cato. Food, discontent and migration values are game interpretations.','加图在《农业志》第5章要求管事调解奴隶之间的纠纷，按过错轻重惩戒，并防止劳工挨饿受冻。本可选政策只模拟有产出的乡村领土中更严厉的控制；它不是后期罗马的束缚农制度，也不表示所有庄园都遵照加图。粮食、不满及迁移数值属于游戏诠释。'],source:source(catoEstateSource,'Cato, On Agriculture 5')});
IDEAS.push({id:'negotiated-crop-shares',category:'economy',name:['Share Tenancy Arrangements','分成佃作安排'],cost:23,months:3,adopt:12,effects:{tenantShares:1,upkeep:1},conflicts:['estate-labor-control'],context:['Cato, On Agriculture 136–137, describes grain shares at Casinum and Venafrum that vary with soil quality and whether grain has been threshed. This optional policy adapts share-tenancy terms in productive rural territories; it is not proof of universal tenant freedom or a 49 BCE public law. Reduced state grain, satisfaction and migration values are game interpretations.','加图《农业志》第136—137章记载卡西努姆和韦纳弗鲁姆的谷物分成随土地质量及是否脱粒而异。本可选政策在有产出的乡村领土模拟分成佃作安排，并不证明佃农普遍自由，也不是前49年的成文公法。国家存粮、满意度与迁移数值均属游戏设计。'],source:source('https://thelatinlibrary.com/cato/cato.agri.html','Cato, On Agriculture 136–137')});
IDEAS.push({id:'seasonal-labor-contracts',category:'economy',name:['Seasonal Free-Labor Contracts','季节性自由劳工契约'],cost:24,months:3,adopt:13,effects:{seasonalLabor:1,upkeep:3},conflicts:['estate-labor-control'],context:['Varro, writing after the 49 BCE opening, describes hiring free workers for vintage and haying rather than binding every farm task to an estate workforce. This optional policy models paid seasonal hiring in productive rural territories: a small harvest gain and more possible distressed migration between neighboring owned provinces, at continuing treasury cost. It does not establish a universal 49 BCE labor law or prove that migrants always found work; rates and movement cap are game choices.','瓦罗在前49年开局之后写到，葡萄采收和割草可雇用自由劳工，并非庄园所有劳动都由固定劳力承担。本可选政策在有产出的乡村领土模拟付费季节性雇工：小幅增加收成，并允许更多不满人口在相邻己方行省之间迁移，代价是持续的国库支出。它不证明前49年已有统一劳工法，也不保证迁出者都能找到工作；产量和迁移上限均为游戏设计。'],source:source('https://en.wikisource.org/wiki/Roman_Farm_Management/Varro/Book_1','Varro, On Agriculture 1.17')});
IDEAS.push({id:'grain-dues-commutation',category:'economy',name:['Requisition Grain Commutation','征粮折现协定'],cost:24,months:3,adopt:13,effects:{grainCommutation:1},context:['Cicero discusses grain requisitioned for a magistrate’s maintenance, not the ordinary Sicilian tithe. He says farmers or communities sometimes requested permission to pay its fair value in cash instead of delivering grain, and cites one community request; he condemns coercive overpricing. This optional policy adapts voluntary commutation in productive, supportive territories. Each month it shifts at most three units from positive state food income to treasury, only while national stores are adequate. The exchange rate, limits and nationwide adoption are game rules.','西塞罗讨论的是官员供给所征用的粮食，并非西西里的普通什一税。他说农民或社群有时请求按公平价值以现金代替交粮，且举出社群提出请求的一例；他谴责强迫抬价。本可选政策在有产出且支持统治的领土模拟自愿折现；全国存粮充足时，每月最多把三份正向粮食收入转为国库。兑换比例、上限和全国装配均属游戏规则。'],source:source('https://www.attalus.org/cicero/verres23_4.html','Cicero, In Verrem 2.3.188–190, 214')});
IDEAS.push({id:'egyptian-multiscript-decrees',category:'government',origin:'egypt',name:['Egyptian Multiscript Decrees','埃及多文字诏令'],cost:26,months:4,adopt:14,effects:{egyptianDecrees:1,upkeep:2},context:['The Memphis Decree of 196 BCE survives in hieroglyphic, Demotic and Greek versions. This optional adaptation improves administrative integration only in Egyptian-culture territories, regardless of their ruler. Foreign rulers need extra adoption time and an owned Egyptian-culture community with sufficient local support. It does not claim that every decree in 49 BCE used three scripts; the monthly gain and upkeep are game values.','前196年的孟斐斯诏令留有圣书体、世俗体和希腊文版本。本可选改编只提高埃及文化领土的行政融合度，不论统治者是谁；外来统治者需要额外适应时间，且须统治有足够当地支持的埃及文化社群。这不表示前49年的每道诏令都使用三种文字。每月增益与维护费是游戏数值。'],source:source('https://ausstellungen.deutsche-digitale-bibliothek.de/rosetta-stone','Deutsche Digitale Bibliothek, Three Languages — One Decree')});
IDEAS.push({id:'achaean-assembly-practice',category:'government',origin:'hellenic',name:['Achaean Assembly Practice','亚该亚议事传统'],cost:25,months:4,adopt:14,effects:{hellenicCouncil:1,decisionDelay:1,upkeep:2},context:['Polybius describes an Achaean federal assembly hearing cities and envoys in the earlier Social War. This optional policy adapts consultation in Hellenic-culture territories with administrative integration of at least 45. It gives a small quarterly local satisfaction gain, but slows later policy changes and costs upkeep. The source does not establish that every Greek city in 49 BCE used the same assembly, and all effects are game values.','波利比乌斯记述较早同盟战争期间，亚该亚联邦大会听取各城与使节陈述。本可选政策只在行政融合度至少为45的希腊文化领土改编协商惯例：每季度有限提高当地满意度，但拖慢今后的政策更换并增加维护费。史料不能证明前49年所有希腊城市都采用同一种大会，具体效果均为游戏数值。'],source:source('https://www.gutenberg.org/files/44125/44125-h/44125-h.htm#b4_7','Polybius, Histories 4.7')});
IDEAS.push({id:'egyptian-temple-revenues',category:'culture',origin:'egypt',name:['Egyptian Temple Revenue Guarantees','埃及神庙收入保障'],cost:28,months:4,adopt:14,effects:{templeGuarantees:1,upkeep:2},context:['A royal decree of 118 BCE guaranteed Egyptian temples existing land revenues and treasury payments. This optional 49 BCE policy models a renewed guarantee, not an uninterrupted historical law. It needs a supportive Egyptian priesthood; where that cult remains locally dominant, continued funding gradually strengthens its priests and local satisfaction. Monthly treasury costs and quarterly local effects are game values.','前118年的王室诏令保障埃及神庙原有的土地收入与国库拨款。本可选前49年政策模拟重新确认保障，不宣称该诏令一直连续有效。它需要当地埃及祭司团支持；在该信仰仍占主导的地方，持续资助逐步增强祭司影响与民众满意度。每月财政成本和每季地方效果均为游戏设计值。'],source:source('https://www.attalus.org/egypt/ptolemy_viii_decrees.html','Ptolemy VIII, Royal Decrees of 118 BCE, §§50–72')});
IDEAS.push({id:'bosporan-grain-stewardship',category:'economy',origin:'bosporus',name:['Bosporan Grain Stewardship','博斯普鲁斯谷物统筹'],cost:25,months:4,adopt:13,effects:{bosporanGrainStewardship:1,upkeep:2},context:['Strabo, writing later, describes fertile grain country near Theodosia and an earlier large shipment to Athens under Leucon. This optional policy imagines coordinated grain handling in owned, productive Bosporan-culture ports. Each qualifying port adds one state food per month, at most two, while the policy costs two treasury per month. Strabo does not attest a permanent grain office in 49 BCE; the administrative practice and numbers are game interpretations.','后世的斯特拉波记述狄奥多西亚附近的肥沃产粮地，以及较早时留孔治下向雅典运送大批谷物。本可选政策设想在己方有产出的博斯普鲁斯文化港口统筹谷物。每处合格港口每月增加1份国库粮食，最多两处；政策每月花费2国库。史料不证明前49年存在常设谷物官署，行政做法与数值均属游戏诠释。'],source:source('https://topostext.org/work/144#7.4.6','Strabo, Geography 7.4.6')});
export const MATERIALS = [
  {id:'roadmaking',name:['Road Building','道路修筑'],cost:22,months:3,building:'road',context:['In 312 BCE the censor Appius Claudius Caecus commissioned a road from Rome to Capua to speed troop movements during the Second Samnite War. This project spreads existing roadbuilding skills. Its revenue is a game estimate.','前312年，监察官阿庇乌斯·克劳狄乌斯·凯库斯主持修筑从罗马通往卡普阿的道路，以便在第二次萨莫奈战争期间快速调兵。此项推广已有的筑路技术，收入为游戏估算。'],source:source(appianSource,'Parco Archeologico dell’Appia Antica, Regina Viarum')},
  {id:'water-control',name:['Water Management','水利管理'],cost:24,months:4,building:'irrigation',context:['Cato advises gentle irrigation of beds and maintenance of drainage ditches; local channels adapt these older practices.','加图建议温和引水灌溉苗床并维护排水沟；地方水渠改造这些已有做法。'],source:source(catoWaterSource,'Cato, On Agriculture 151, 155')},
  {id:'barracks-design',name:['Barracks Planning','兵营规划'],cost:21,months:3,building:'barracks',context:['The Garray archaeological centre presents a reconstruction of the Roman siege setting at Numantia. It is a teaching display, not an excavated Republican barrack; local shelter planning and the training bonus are game adaptations.','加赖考古展厅展示了努曼提亚罗马围城场景的复原。这是教学展陈，并非发掘出土的共和国兵营；地方营舍规划与训练加成属于游戏改编。'],source:source(numantiaSource,'Spain Tourism, Numantia siege centre')},
  {id:'stone-fortification',name:['Fortification Planning','防御工事规划'],cost:25,months:4,building:'fort',context:['Caesar’s works at Alesia show extensive field fortifications; materials and layouts varied by site.','凯撒在阿莱西亚修筑了大规模野战工事；材料和布局因地而异。'],source:source(alesiaSource,'MuséoParc Alésia, Archaeology of the Siege')},
  {id:'quarrying',name:['Quarrying','采石'],cost:20,months:3,building:'quarry',context:['The Oxford inventory includes confirmed and suspected Roman quarries. Locations can be uncertain by several kilometres and working dates are often unknown. Allowing quarrying in hill territories is a game rule, not evidence that each supplied stone in 49 BCE.','牛津的目录同时收录已确认和疑似罗马时期的采石场。遗址位置可能相差数公里，具体开采年代也常难确定。丘陵可建采石场是游戏规则，不能据此认定各地在前49年都曾供石。'],source:source(quarrySource)},
  {id:'metal-extraction',name:['Metal Extraction','金属采掘'],cost:23,months:4,building:'mine',context:['The Oxford inventory focuses on gold, silver, copper and lead. Its coverage of iron mines is incomplete and most sites are hard to date. The map groups metals together. Its deposit markers and local population threshold of 6,000 are simulation choices.','牛津的矿场目录主要收录金、银、铜和铅矿，铁矿记录并不完整，多数遗址难以断代。地图将各类金属合并计算，矿藏标记和当地人口达到6,000的要求属于游戏设定。'],source:source(miningSource)},
  {id:'grain-storage',name:['Grain Storage','谷物储藏'],cost:20,months:3,building:'granary',context:['Cato describes protecting stored grain against weevils and mice; a granary still must be built.','加图记载了防止谷仓中的谷物受象鼻虫与老鼠侵害的方法；研究后仍需建造粮仓。'],source:source(catoGranarySource,'Cato, On Agriculture 92')},
  {id:'urban-drainage',name:['Urban Drainage Improvement','城市排水改进'],cost:27,months:4,building:'drain',context:['In archaic Rome, the Cloaca Maxima channelled a stream through the Velabrum, a low area prone to flooding from the Tiber. Draining the valley helped make space for the Forum. This project adapts that older practice to another city.','早在罗马古风时期，大下水道就用于疏导流经维拉布鲁姆低地的溪水。当地常受台伯河洪水侵袭，排水工程为罗马广场的发展创造了条件。此项因地制宜地沿用早期排水技术。'],source:source(cloacaSource)}
];
export const BUILDINGS = [
  {id:'road',name:['Road','道路'],tech:'roadmaking',cost:18,months:3,materials:{stone:2,timber:1},upkeep:1,effects:{treasury:1},terrain:['plain','hills','forest','urban','desert']},
  {id:'irrigation',name:['Irrigation Channel','灌溉水渠'],tech:'water-control',cost:22,months:4,materials:{stone:2,timber:1},upkeep:1,effects:{food:2,dryProtection:3},terrain:['plain','desert']},
  {id:'barracks',name:['Barracks','兵营'],tech:'barracks-design',cost:20,months:3,materials:{stone:1,timber:2,metal:1},upkeep:2,effects:{recruitMorale:5},terrain:['plain','hills','urban']},
  {id:'fort',name:['Fortification','防御工事'],tech:'stone-fortification',cost:28,months:5,materials:{stone:4,timber:2,metal:2},upkeep:2,effects:{fort:1},terrain:['hills','plain','urban']},
  {id:'quarry',name:['Quarry','采石场'],tech:'quarrying',cost:18,months:3,materials:{timber:2},upkeep:1,effects:{stone:2},terrain:['hills']},
  {id:'mine',name:['Mine','矿场'],tech:'metal-extraction',cost:24,months:5,materials:{stone:2,timber:2},upkeep:2,effects:{metal:2,loyalty:-1},terrain:['hills','forest']},
  {id:'granary',name:['Granary','粮仓'],tech:'grain-storage',cost:18,months:3,materials:{stone:1,timber:2},upkeep:1,effects:{foodCapacity:21,localFoodCapacity:24},terrain:['plain','urban','hills','desert']},
  {id:'drain',name:['Urban Drainage','城市排水'],tech:'urban-drainage',cost:30,months:5,materials:{stone:4,timber:1},upkeep:2,effects:{loyalty:2,stability:1,integration:1},terrain:['urban']}
];
// Further historically plausible families. Each entry has a distinct bilingual
// encyclopedia summary; dates denote adaptation rather than first invention.
const additionalMaterials=[
 ['dam-engineering',['Dam Engineering','堤坝工程'],'dam',alyziaDamSource,['A stone dam survives near Alyzia in western Greece. Its construction date is disputed across published studies. Its reservoir filled with sediment, and researchers disagree whether it stored water or controlled floods and sediment. This card adapts an older local work, not a Roman invention in 49 BCE or proof of reliable crop gains.','希腊西部阿利齐亚附近保存有古代石坝。不同研究对其建造年代有争议。坝后蓄水区已被泥沙填满；研究者对其蓄水、控洪或拦沙用途有不同解释。本卡改编较早的地方工程，并非前49年的罗马新发明，也不能证明堤坝一定增产。'],31,5,['water-control']],
 ['reservoir-design',['Reservoir Design','蓄水池设计'],'reservoir',apteraCisternSource,['Greek heritage authorities describe public cisterns at Aptera with Hellenistic origins and later alterations. This card adapts site-dependent water storage; it does not assert that the preserved structures had the same form or output in 49 BCE.','希腊文保机构记述阿普特拉公共蓄水池起源于希腊化时期，后来又有改建。本卡改编依地点条件设置的储水设施；不声称留存建筑在前49年具有同样形态或产量。'],22,3,['water-control']],
 ['aqueduct-refinement',['Aqueduct Refinement','渡槽改进'],'aqueduct',marciaSource,['Rome’s Aqua Marcia was built in 144 BCE; this node refines water distribution rather than inventing aqueducts.','罗马的马尔基亚水道建于前144年；此项改进配水，而非发明渡槽。'],27,4,['water-control']],
 ['sewer-improvement',['Sewer Improvement','下水道改进'],'sewer',cloacaSource,['Rome adapted the Cloaca Maxima over centuries for flood control and wastewater. This upgrade represents local improvements to an existing system. The illness modifier is a simulation estimate.','罗马人历经数世纪改造大下水道，使其兼具排涝和排污功能。此项模拟地方对既有系统的改进，患病概率变化为游戏估算。'],29,5,['urban-drainage']],
 ['training-ground',['Training Ground','训练场'],'training-camp',ciceroTrainingSource,['Cicero recalls youths exercising on the Campus Martius and similar discipline on entering military service. The dedicated training ground is a game adaptation.','西塞罗回忆青年在战神广场锻炼，入伍后在军营中也要遵守类似的纪律。专设训练场是游戏改编。'],20,3,['barracks-design']],
 ['supply-organization',['Supply Organization','军需组织'],'supply-depot',massiliaSource,["Caesar says Massilia gathered grain from nearby districts and reserved provisions against a siege. Near Ilerda, Fabius sent men over the Sicoris to gather fodder. Pompeian commanders did much the same. The local supply depot is a game adaptation.","据凯撒记载，马西利亚从周边征集粮食，储备物资以防围城。在伊莱尔达附近，法比乌斯派人渡过西科里斯河采集饲料，庞培一方的将领也采取了类似做法。地方军需仓是游戏对这些措施的改编。"],22,3,['barracks-design']],
 ['armory-craft',['Armory Craft','军械制造'],'armory',massiliaSource,['Caesar reports that Massilia set up arms workshops in 49 BCE; a local armory adapts that wartime practice.','凯撒记载马赛在前49年设立兵器作坊；地方军械库代表这种战时做法的改造。'],24,4,['metal-extraction']],
 ['siege-machinery',['Siege Machinery','攻城器械'],'siege-workshop',siegeSource,['Caesar describes earthworks, covered galleries and towers at the siege of Massilia in 49 BCE.','凯撒记载了前49年马赛围城中的土垒、带顶通道与攻城塔。'],25,4,['armory-craft']],
 ['metalworking',['Metalworking','金属加工'],'metalworks',catoCraftSource,['Cato lists Italian markets for iron tools, nails, bars, and copper vessels; local production capacity is a game abstraction.','加图列出意大利各地铁器、铁钉、铁条与铜器的市场；地方产能属于游戏抽象。'],22,3,['metal-extraction']],
 ['craft-workshops',['Craft Workshops','手工业作坊'],'workshop',catoCraftSource,['Cato names markets for tools, pottery, rope, and oil mills; this card models local craft organization rather than a single ancient factory.','加图记载可购买工具、陶器、绳索和榨油设备的市场；此卡模拟地方手工业组织，并非某座古代工厂。'],18,3,[]],
 ['grain-processing',['Grain Processing','谷物加工'],'grain-mill',catoEstateSource,['Cato lists donkey-driven and hand mills among estate equipment; milling was not new in 49 BCE.','加图把驴力磨和手磨列为庄园设备；碾磨并非前49年的新发明。'],19,3,['grain-storage']],
 ['stone-inscription',['Stone Inscription','石刻铭文'],'monument',scipioInscriptionSource,["The Scipio Barbatus sarcophagus dates to about 280–270 BCE. The surviving eulogy was added around the early second century BCE over an erased text. The sequence of the three inscriptions remains uncertain. In Rome a stone base records a consul’s gift by Senate vote (CIL I² 658). An altar honours an unnamed god or goddess and credits a praetor with its restoration by Senate vote (CIL I² 801). A dedication could make both worship and political authority visible. The legitimacy bonus is a game rule.","西庇阿·巴尔巴图斯石棺约制于前280—270年。旧文被抹去，现存颂词约在前2世纪初补刻，三处铭文的先后关系仍有疑问。罗马一座石台记下了执政官奉元老院决议献礼（CIL I² 658）。另一座祭坛没有指明供奉哪位男神或女神，却记下了裁判官奉元老院决议修复祭坛（CIL I² 801）。一篇献辞既能表达敬神之意，也能彰显公共权力。合法性加成是游戏规则。"],18,2,['quarrying']],
 ['road-milestones',['Road Milestones','道路里程碑'],'milestone',gracchusMilestonesSource,['Plutarch, writing later, credits Gaius Gracchus with measuring roads by miles and setting stone markers. This card organizes an existing practice, not a new invention in 49 BCE.','后世普鲁塔克记述盖乌斯·格拉古按里程丈量道路并立石柱。本卡组织已有做法，并非前49年的新发明。'],16,2,['roadmaking']],
 ['public-square-planning',['Public Square Planning','公共广场规划'],'square',pompeiiForumSource,['Pompeii’s Forum gained major public buildings in the second century BCE. This card models civic-space planning without reconstructing its later surviving layout.','庞贝广场在前2世纪增添了重要公共建筑。此卡模拟公共空间规划，并不复原后来留存的广场布局。'],21,3,['roadmaking']],
 ['library-organization',['Private Collection Organization','私人藏书整理'],'library',librarySource,['In 56 BCE Cicero asked Atticus for assistants to help Tyrannio arrange his private books and make title slips. This card models a local private collection; the letter does not describe a public library or a research bonus.','前56年，西塞罗请阿提库斯派助手协助提拉尼翁整理自己的书卷，并制作书卷标签。此卡模拟地方私人藏书；信中没有描述公共图书馆，也没有记载研究加成。'],24,4,['craft-workshops']],
 ['bath-construction',['Bath Construction','浴场建造'],'bath',pompeiiBathSource,['Pompeii’s Stabian and Republican baths were built in the second century BCE; their water and heating systems changed over time.','庞贝的斯塔比亚浴场与共和国浴场建于前2世纪；供水和加热设施后来多次改造。'],24,4,['aqueduct-refinement']],
 ['administrative-building',['Administrative Building','行政建筑'],'administration',pompeiiForumSource,['Pompeii’s Basilica served civic and judicial business beside the Forum and was built in the later second century BCE. This standardized local office is a game abstraction, not a reconstruction of that one building.','庞贝巴西利卡位于广场旁，办理公共事务与司法事务，建于前2世纪后期。此处标准化的地方官署属于游戏抽象，并非对这座建筑的复原。'],23,4,['public-square-planning']],
 ['bridge-engineering',['Bridge Engineering','桥梁工程'],'bridge',massiliaSource,["Near Ilerda, flooding destroyed both of Fabius’ bridges in one day. Caesar describes ferrying soldiers across in hide-covered boats and building a new bridge from both banks in two days. March and income bonuses are game rules.","伊莱尔达附近的洪水在一天内冲毁了法比乌斯架设的两座桥。凯撒记载，士兵乘蒙皮小船渡河，随后两岸同时施工，两天建成新桥。行军和收入加成属于游戏设定。"],24,4,['roadmaking']],
 ['port-facilities',['Port Facilities','港口设施'],'port',massiliaSource,['Massilia received merchant ships and warships during the 49 BCE siege; port works still require a suitable coast.','前49年马赛围城时商船与战船进出港口；港口工程仍须依托适宜海岸。'],26,4,['roadmaking']],
 ['warehouse-management',['Warehouse Management','仓储管理'],'warehouse',massiliaSource,['At Massilia, provisions were gathered and reserved for a possible siege; storage capacity is a game abstraction.','马赛曾为可能的围城收集并储备粮食与物资；仓储容量是游戏抽象值。'],20,3,['grain-storage']],
 ['shipyard-craft',['Shipyard Craft','造船工艺'],'shipyard',massiliaSource,['Caesar reports twelve warships made at Arelate in 49 BCE and equipped before deployment; the card represents local yard organization.','凯撒记载前49年阿雷拉特建造并装备十二艘战船；此卡代表地方船厂组织。'],28,5,['port-facilities']]
];
const checkedMaterialSourceTitles={
  'dam-engineering':'Koutsoyiannis et al., Floods in Greece 11.4.3 (2012)',
 'reservoir-design':'Greek Ministry of Culture, Aptera Cisterns',
 'supply-organization':'Caesar, Civil Wars 1.34–36, 1.40',
 'armory-craft':'Caesar, Civil Wars 1.34',
 'siege-machinery':'Caesar, Civil Wars 2.1–2',
 'aqueduct-refinement':'Rome Archaeology Office, Aqua Marcia',
 'sewer-improvement':'Rome Archaeology Office, Cloaca Maxima',
 'training-ground':'Cicero, Pro Caelio 11',
 'metalworking':'Cato, On Agriculture 135',
 'craft-workshops':'Cato, On Agriculture 135',
 'stone-inscription':'Vatican Museums, Scipio Barbatus Sarcophagus',
  'public-square-planning':'Pompeii Online, Basilica VIII.1.1',
  'administrative-building':'Pompeii Online, Basilica VIII.1.1',
  'bath-construction':'Freie Universität Berlin, Pompeii Baths Project',
 'bridge-engineering':'Caesar, Civil Wars 1.40–41, 1.48–54',
 'port-facilities':'Caesar, Civil Wars 1.34–36',
 'warehouse-management':'Caesar, Civil Wars 1.34, 1.36',
 'shipyard-craft':'Caesar, Civil Wars 1.36',
 'library-organization':'Cicero, Letters to Atticus 4.4b (56 BCE)'
};
for(const [id,name,building,url,context,cost,months,prerequisites] of additionalMaterials)MATERIALS.push({id,name,building,cost,months,prerequisites,context,source:source(url,checkedMaterialSourceTitles[id])});
MATERIALS.find(item=>item.id==='stone-inscription').additionalSources=[source('https://www.attalus.org/docs/cil/dedicat1.html#658','CIL I² 658'),source('https://www.attalus.org/docs/cil/dedicat1.html#801','CIL I² 801')];
MATERIALS.find(item=>item.id==='grain-processing').source=source(catoEstateSource,'Cato, On Agriculture 10–11');
const additionalBuildings=[
 ['dam',['Dam','堤坝'],'dam-engineering',34,6,{stone:6,timber:2},3,{food:3,dryProtection:6},['hills','plain'],'water'],
 ['reservoir',['Reservoir','蓄水池'],'reservoir-design',22,4,{stone:3},1,{food:1,foodCapacity:30,dryProtection:4},['plain','hills','desert'],'water'],
 ['aqueduct',['Aqueduct Improvement','渡槽改进'],'aqueduct-refinement',29,5,{stone:5,metal:1},2,{food:1,loyalty:1},['plain','urban','hills'],'water'],
 ['sewer',['Sewer Improvement','下水道改进'],'sewer-improvement',32,6,{stone:5,metal:1},3,{loyalty:2,stability:1,integration:1,healthRisk:-.004,urbanCapacity:.2},['urban','desert','plain','hills'],'urban'],
 ['training-camp',['Training Camp','训练场'],'training-ground',20,3,{timber:2,metal:1},2,{recruitMorale:4},['plain','hills','urban']],
 ['supply-depot',['Supply Depot','军需仓'],'supply-organization',20,3,{timber:3,stone:1},2,{foodCapacity:25,localFoodCapacity:12},['plain','hills','urban']],
 ['armory',['Armory','军械库'],'armory-craft',24,4,{stone:2,timber:2,metal:2},2,{recruitCost:3},['plain','hills','urban']],
 ['siege-workshop',['Siege Workshop','攻城作坊'],'siege-machinery',26,4,{stone:2,timber:3,metal:2},2,{siegeReduction:1},['plain','hills','urban']],
 ['metalworks',['Metalworking Facility','金属加工场'],'metalworking',23,4,{stone:2,timber:2,metal:1},2,{constructionDiscount:2},['plain','hills','urban']],
 ['workshop',['Craft Workshop','手工业作坊'],'craft-workshops',18,3,{timber:2},1,{treasury:2},['plain','hills','urban']],
 ['grain-mill',['Grain-Processing Facility','谷物加工场'],'grain-processing',20,3,{stone:2,timber:2},1,{food:2},['plain','hills','urban']],
 ['monument',['Inscribed Stone Monument','铭文石碑'],'stone-inscription',23,4,{stone:3},1,{legitimacy:1,loyalty:-1},['plain','hills','urban']],
 ['milestone',['Milestone','里程碑'],'road-milestones',15,2,{stone:1},0,{treasury:1},['plain','hills','forest','urban','desert']],
 ['square',['Public Square','公共广场'],'public-square-planning',24,4,{stone:3,timber:1},2,{loyalty:1},['plain','hills','urban'],'urban'],
 ['library',['Private Book Collection','私人藏书室'],'library-organization',25,4,{stone:2,timber:2},2,{researchDiscount:3},['plain','hills','urban'],'urban'],
 ['bath',['Bath','浴场'],'bath-construction',25,5,{stone:3,metal:1},2,{loyalty:1,healthRisk:-.002},['plain','hills','urban'],'water'],
 ['administration',['Administrative Building','行政官署'],'administrative-building',24,4,{stone:3,timber:2},2,{treasury:2,stability:1,integration:1},['plain','hills','urban'],'urban'],
 ['bridge',['Bridge','桥梁'],'bridge-engineering',25,4,{stone:3,timber:2},1,{treasury:1,march:1},['plain','hills','forest','urban'],'water'],
 ['port',['Port','港口'],'port-facilities',30,5,{stone:4,timber:3},2,{treasury:2,food:1},['plain','hills','desert'],'coast'],
 ['warehouse',['Warehouse','仓库'],'warehouse-management',20,3,{stone:2,timber:2},1,{foodCapacity:40,localFoodCapacity:20},['plain','hills','urban','desert']],
 ['shipyard',['Shipyard','造船厂'],'shipyard-craft',30,5,{stone:3,timber:4,metal:2},3,{treasury:2,seaSpeed:1},['plain','hills','desert'],'coast']
];
for(const [id,name,tech,cost,months,materials,upkeep,effects,terrain,site] of additionalBuildings)BUILDINGS.push({id,name,tech,cost,months,materials,upkeep,effects,terrain,site});
MATERIALS.push(
 {id:'improved-shipbuilding',name:['Improved Shipbuilding','改良造船'],cost:27,months:4,prerequisites:['shipyard-craft'],context:["Caesar says the yards at Arelate equipped twelve warships within thirty days of felling the first timber. This exceptional effort inspired the game’s shorter construction time.","据凯撒记载，阿雷拉特从砍伐第一批木料到造好并装备十二艘战船，在三十天内便告完成。游戏据此模拟集中造船带来的工期缩短。"],source:source(massiliaSource,'Caesar, Civil Wars 1.36')},
 {id:'naval-equipment',name:['Heavy Naval Equipment','重型海军装备'],cost:32,months:5,prerequisites:['shipyard-craft','metalworking'],context:["At Massilia, men aboard Decimus Brutus’ outnumbered fleet prepared iron grapnels. Caesar says the ships were slow because they were built from green timber. His men grappled and boarded at close quarters. Unlocking heavier hulls is a game rule.","马西利亚海战中，德基穆斯·布鲁图斯的舰船数量居于劣势。凯撒记载，仓促使用湿木造船拖慢了航速。士兵备好铁钩，近战时钩住敌舰，登船作战。解锁重型舰船属于游戏设定。"],source:source(massiliaSource,'Caesar, Civil Wars 1.57')},
 {id:'repair-facilities',name:['Naval Repair Facilities','海军修理设施'],cost:25,months:4,prerequisites:['shipyard-craft'],context:["Massilia refitted old hulls and decked fishing boats to protect rowers. Caesar also reports that Brutus repaired and equipped six captured Massilian ships. The repair facility and its rates are game rules.","马西利亚修整旧船，给渔船加装甲板以保护桨手。凯撒还记载，布鲁图斯修复并装备了六艘缴获的马西利亚战船。修理设施及其效率属于游戏设定。"],source:source(siegeSource,'Caesar, Civil Wars 2.4')},
 {id:'maritime-warehousing',name:['Maritime Warehousing','海运仓储'],cost:23,months:3,prerequisites:['port-facilities'],context:["During the siege of Massilia, residents survived on millet and barley set aside long before in public stores. The game assigns a cargo bonus to port storage.","马西利亚被围时，居民靠公共粮仓里早年储备的粟和大麦维生。港口仓储提高航次载货量属于游戏设定。"],source:source(siegeSource,'Caesar, Civil Wars 2.22')},
 {id:'military-transport-organization',name:['Military Transport Organization','军事海运组织'],cost:26,months:4,prerequisites:['shipyard-craft'],context:["In 49 BCE the consuls sent ships back from Dyrrachium to Brundisium for Pompey’s remaining troops. Caesar describes his own shortage of ships. The extra capacity per transport is a game abstraction.","前49年，两位执政官将船只从狄拉基乌姆派回布伦迪西姆，接运庞培余部。凯撒记述自己因缺船而难以立即追击。每艘运输船的额外运力属于游戏抽象。"],source:source(militaryTransportSource,'Caesar, Civil Wars 1.27–29')}
);
BUILDINGS.push(
 {id:'naval-depot',name:['Naval Supply Depot','海军补给站'],tech:'port-facilities',cost:23,months:3,materials:{timber:2,stone:1},upkeep:1,effects:{navalSupply:12},terrain:['plain','hills','urban'],site:'coast'},
 {id:'dockyard',name:['Naval Dockyard','海军船坞'],tech:'repair-facilities',cost:29,months:5,materials:{timber:3,stone:2,metal:1},upkeep:2,effects:{navalRepair:8},terrain:['plain','hills','urban'],site:'coast'},
 {id:'coastal-fort',name:['Coastal Fortification','海岸堡垒'],tech:'stone-fortification',cost:30,months:5,materials:{stone:4,timber:1,metal:1},upkeep:2,effects:{navalDefense:4},terrain:['plain','hills','urban'],site:'coast'},
 {id:'naval-training',name:['Naval Training Facility','海军训练场'],tech:'shipyard-craft',cost:22,months:4,materials:{timber:2,stone:1},upkeep:2,effects:{navalExperience:2},terrain:['plain','hills','urban'],site:'coast'}
);
Object.assign(BUILDINGS.find(b=>b.id==='coastal-fort'),{
 context:['At Brundisium in 49 BCE, Caesar tried to close the harbor with moles and rafts; Pompey sent towered ships against those works. A maintained coastal work resisting a light close blockade is a game abstraction, not evidence of a permanent stone harbor fort.','前49年凯撒在布伦迪西乌姆试图用堤道和木筏封港；庞培派装有高塔的船只攻击这些工事。常设海岸工事抵抗轻型近港封锁属于游戏抽象，并非永久石砌港垒存在的证据。'],
 source:source('https://adfonteslibrary.org/work-caesar-civil-war','Caesar, Civil Wars 1.25–26')
});
// Research documents a practice; the building reference must instead explain
// the particular local investment. Linked research sources support the
// historical example, never the numerical game effect.
const buildingEntries={
 road:['The Via Appia shows that roads were established before this campaign. A local road can shorten connected land marches; its one gross treasury is offset by one upkeep, and neither number is a measured ancient return.','阿庇亚大道表明道路早在本战役前就已存在。地方道路可缩短相连陆路的行军；每月1国库毛收入由1维护费抵消，两者都不是古代实测数值。'],
 irrigation:['Cato describes modest irrigation of cultivated beds. A channel here adds food output and reduces seasonal dry-month loss at its site, with continuing maintenance; one estate instruction does not establish a uniform provincial canal network.','加图描述过对田畦的适度灌溉。游戏水渠增加粮食产出，并减少所在地季节性干旱月份的损失，但需持续维护；一条庄园建议不能证明各行省都有统一水渠网络。'],
 barracks:['The Numantian camp reconstruction illustrates planned military quarters. This paid local barracks improves new recruits’ morale in the game, without claiming an identical standing barracks in every Republican town.','努曼提亚军营复原展示了规划过的营舍。游戏里付费建造的地方兵营提高新兵士气，但不代表共和国每座城镇都有同样的常设兵营。'],
 fort:['Caesar’s Alesia works show substantial temporary fortification. This maintained provincial work adds one defense level; its durable form and combat value are game abstractions, not a claim that the source describes a permanent stone fort.','凯撒在阿莱西亚的工事表明当时能修筑大规模临时防御。此处需要维护的地方工事增加1级防御；其常设形式和战斗数值属于游戏抽象，并非史料记载的永久石堡。'],
 quarry:['Roman-period quarry sites are known, though their exact 49 BCE operation is often uncertain. A hill quarry produces stone for construction only after its paid project finishes, and continues to cost upkeep.','罗马时期的采石场确有遗址，但具体哪处在前49年开采往往不能确定。山地采石场须先付费建成，之后才为建筑提供石材，并持续产生维护费。'],
 mine:['The mine gazetteer records Roman-period extraction without precisely dating every deposit. This game mine needs a metal-bearing hill and local labor; output falls with population, while upkeep and local political strain remain.','矿业资料记录了罗马时期的采掘，却无法精确确定每处矿藏的年代。游戏矿场须有含金属的山地和地方劳力；人口下降会降低产量，维护费及地方政治压力仍会存在。'],
 granary:['Cato’s grain-storage advice concerns protecting an existing harvest. A completed granary holds a finite local reserve and adds limited national capacity; deposits transfer real food and shortage releases can delay, but not abolish, famine.','加图的谷仓建议针对已有收成的保存。建成的粮仓持有有限的地方储粮并增加少量全国容量；入库转移真实粮食，荒年出库只能延缓、不能消除饥荒。'],
 drain:['The Cloaca Maxima began as drainage long before 49 BCE. This urban drainage project costs stone and upkeep and improves local political conditions; it does not imply modern disease control.','罗马大下水道作为排水工程早于前49年很久。此项城市排水建设消耗石材和维护费，改善地方政治状况；它不代表现代疾病防控。'],
  dam:['The ancient Alyzia dam stands in a narrow limestone gorge. Its reservoir filled with sediment; the exact date and original purpose remain debated. A game dam needs suitable water terrain, materials and upkeep. It adds 3 food to the monthly national budget and reduces local dry-month harvest loss; both are game rules, not measured outcomes of the ancient structure.','古代阿利齐亚石坝位于狭窄的石灰岩峡谷。坝后蓄水区已被泥沙填满；确切年代与原用途仍有争议。游戏堤坝须有适宜水域、材料及维护费。它每月为国家粮食收支增加3，并减轻当地干旱月份的收成损失；两项均属游戏规则，并非古坝实测成效。'],
 reservoir:['The public cisterns at Aptera have Hellenistic origins and later alterations. A completed game reservoir at a water site adds food output and national storage capacity and reduces local seasonal dry-month loss, with paid upkeep. These values are simulation proxies, not measured ancient cistern yields or an exact 49 BCE form.','阿普特拉的公共蓄水池起源于希腊化时期，后来又有改建。游戏蓄水池在有水的地点建成后，以维护费换取粮食产出、全国储粮容量，并减少当地季节性干旱月份的损失。这些数值是模拟指标，不是古代蓄水池的实测产量，也不代表前49年的确切形态。'],
 aqueduct:['Aqua Marcia predates Caesar’s civil war. This local aqueduct improvement requires an actual water site and construction materials, then adds food and loyalty; it is an adaptation of existing engineering.','马尔基亚水道早于凯撒内战。此项地方渡槽改进须有水源并投入建筑材料，建成后增加粮食和忠诚；它是已有工程的地方改造。'],
 sewer:['The Cloaca Maxima was altered across many periods. A costly urban sewer here offers modest civic and character-health effects and room for more residents, with maintenance. The capacity bonus is a game value, not evidence of a measured ancient population limit or modern sanitation.','罗马大下水道在不同时期多次改造。这里昂贵的城市下水道带来有限的城市、人物健康和居民容纳效果，并需维护。容量加成是游戏数值，不代表古代城市有实测人口上限，也不能等同于现代卫生系统。'],
 'training-camp':['Cicero describes exercise on the Campus Martius and discipline in camp. A designated local practice ground improves the morale of recruits trained there, but its recurring expense and numerical gain are game choices.','西塞罗提到战神广场上的锻炼和军营中的纪律。划定的地方训练场提高在当地招募者的士气，但持续费用和具体增益属于游戏设定。'],
 'supply-depot':['Caesar describes Afranius gathering grain at Ilerda while floods broke Caesar’s bridges and disrupted his supplies. This passage documents wartime provisioning, not a standardized permanent depot. A paid game depot transfers real food into a finite local reserve and supports the land supply network only while stocked; its rates are game values.','凯撒记载阿弗拉尼乌斯在伊莱尔达集中储粮，洪水冲断凯撒军的桥梁并阻碍其补给。这段史料记述了战时筹粮，不能证明存在统一的永久军需仓。游戏中付费建造的军需仓把真实粮食转入有限的地方储备，只有存粮时才支持陆路补给网；转存数值属于游戏设定。'],
 armory:['Caesar reports wartime arms workshops at Massilia. This maintained local armory lowers recruitment cost in the game; the saving is a designed logistical effect, not a documented citywide rate.','凯撒记载马赛在战时设立兵器作坊。此处需维护的地方军械库在游戏中降低征兵费用；节省幅度是设计的后勤效果，不是史料记载的全城比例。'],
 'siege-workshop':['Massilia’s siege involved constructed galleries and towers. A local workshop shortens a siege only through the game’s actual siege calculation, at a material and upkeep cost; the source gives no universal timetable.','马赛围城中修筑了带顶通道和高塔。地方攻城作坊投入材料并支付维护费，通过游戏的真实围攻计算缩短时间；史料没有给出通用工期。'],
 metalworks:['Cato names markets for iron tools and metal vessels. A local metalworking facility reduces later construction costs in the game, without treating his list of markets as proof of one standardized factory.','加图列出铁器与金属容器的市场。地方金属加工场在游戏中降低日后建造费用，但他的市场清单不能证明存在统一标准的工厂。'],
 workshop:['Cato lists tools, pottery, rope and oil-mill equipment sold in different places. A paid local workshop adds treasury income with upkeep. The first 30 workshops nationwide earn 2 treasury gross each month; later workshops earn 1, with the same 1 upkeep. Market saturation is a game balance rule, not an ancient profit measurement.','加图列出各地出售的工具、陶器、绳索与榨油设备。付费建成的地方作坊增加国库收入并产生维护费。全国前30座作坊每月各有2国库毛收入，之后每座只有1国库毛收入，仍需支付1国库维护费。市场饱和是游戏平衡规则，并非古代利润实测。'],
 'grain-mill':['Cato includes hand and donkey mills in estate equipment. A mill requires a local grain harvest; its game food output is capped by that harvest and can fall if production declines. It continues to cost upkeep.','加图把手磨和驴力磨列入庄园器具。磨坊须有当地谷物收成；游戏粮食收益受该收成限制，产量下降时也会减少。维护费仍需支付。'],
 monument:['The Scipio Barbatus tomb preserves a Republican inscription, not a template for every province. A player-written dedication adds political prestige but can lower local loyalty; a captured rival dedication no longer legitimizes its new ruler. The wording and effects are campaign choices.','西庇阿·巴尔巴图斯墓留有共和国铭文，却不是各行省通用范本。玩家撰写的铭文增加政治声望，也可能降低地方忠诚；敌对派系占领后，该铭文不再赋予新统治者合法性。文字及效果都取决于战役选择。'],
 milestone:['Plutarch describes stone distance markers along roads in Gaius Gracchus’s time. Build a local road first; the small treasury benefit models trade administration, not income produced by the stone itself.','普鲁塔克记述盖乌斯·格拉古时期沿道路设置石制里程标记。须先修建当地道路；少量国库收益模拟沿路商贸管理，并非石柱本身生财。'],
 square:['Pompeii’s Forum acquired new public buildings in the second century BCE. A local square needs an urban site, materials and upkeep, then helps loyalty; the political gain is a game estimate, not a measured ancient effect.','庞贝广场在前2世纪增添公共建筑。地方广场须位于城市，投入材料并持续维护，随后改善忠诚；政治增益是游戏估算，并非古代实测效果。'],
 library:['Private book collections existed before Roman public libraries. This urban private collection costs money and upkeep and helps future research; it is not a public institution or an automatic invention unlock.','罗马公共图书馆出现之前已有私人藏书。此处城市私人藏书室花费国库并需维护，可帮助未来研究；它不是公共机构，也不会自动解锁发明。'],
 bath:['Pompeii’s Republican baths existed before 49 BCE but changed later. A bath at a suitable water site modestly improves local loyalty and character-health risk, with upkeep; no modern medical claim follows.','庞贝的共和国浴场早于前49年，但后来又经历改造。建于适宜水域的浴场有限改善地方忠诚和人物患病风险，并需维护；这不构成现代医学主张。'],
  administration:['Pompeii’s Basilica served civic and judicial business by the later second century BCE. This urban office adds treasury and stability in the game while charging upkeep; it is not evidence of a universal 49 BCE bureaucracy.','庞贝巴西利卡在前2世纪后期已用于公共与司法事务。此处城市官署在游戏中增加国库与稳定度并收取维护费；它不证明前49年存在统一官僚体制。'],
 bridge:['Caesar records bridges over the Sicoris carrying supplies, failing in floods and being rebuilt under pressure in 49 BCE. A local game bridge needs a water crossing and materials; its march and treasury effects are simulation values.','凯撒记载前49年西科里斯河上的桥梁运送军需，遭洪水冲毁后又在压力下重建。游戏中的地方桥梁须有水道跨越点并投入材料；行军与国库效果是模拟数值。'],
 port:['Caesar’s account shows merchant and war vessels using Massilia’s harbor. A game port needs a real coastal site and construction project before it can support local commerce and later shipyard work. Its one food per month models coastal provisioning, not a documented Massilian yield; an effective enemy blockade suspends that bonus.','凯撒记载商船与战船使用马赛港。游戏港口须位于真正的海岸并完成建设，之后才可支持地方贸易及后续船厂工程。每月1份粮食模拟海岸补给，并非马赛的史料产量；敌军有效封锁会使此收益暂停。'],
 warehouse:['Massilia kept provisions against a possible siege. This maintained warehouse holds at most 20 local food from the existing state stock and adds 40 national storage spaces. It can return up to four food during a monthly shortage; capture transfers its actual contents. These capacities are game values, not documented ancient quantities.','马赛曾为可能的围城储备物资。这座需维护的仓库从现有全国存粮转入最多20份地方粮食，并增加40份全国储粮空间。每月缺粮时最多归还4份；领土易手时实际存粮随之转移。容量属于游戏数值，并非史料记载的古代数量。'],
 shipyard:['Caesar reports an emergency build of ships at Arelate, not a standard production rate. A coastal shipyard needs a port, materials and months of work; it enables ship construction and shortens a crossing that embarks there, while upkeep exceeds its gross treasury gain.','凯撒记载阿雷拉特紧急造船，而非通用生产速率。海岸船厂须先有港口，投入材料并经过数月建设；它使舰船建造成为可能，并缩短从该港出发的渡海行程，但维护费高于其国库毛收入。'],
 'naval-depot':['Historical port stores are represented here by a maintained coastal depot. It raises supply for actual fleets docked in that port; the extra capacity and monthly expense are game rules, not attested ancient quantities.','这里用需维护的海岸军需站模拟历史上的港口储备。它提高停泊于该港的真实舰队的补给；新增容量和月费是游戏规则，并非史料记载的数量。'],
 dockyard:['Massilia repaired and fitted out older ships after defeat. A paid coastal dockyard speeds repair of actual damaged hulls, without implying the source gives a universal monthly repair rate.','马赛失利后曾修理并整备旧船。付费建造的海岸船坞加快真实受损船体的维修；史料并未给出通用的月修理速率。'],
 'naval-training':['Caesar describes warships hurriedly built under Brutus and later notes their less-trained rowers and pilots. A coastal game site improves an active docked fleet’s experience with upkeep; the passages do not describe a standardized naval school.','凯撒记述由布鲁图斯指挥的战船仓促建成，后来又说船上桨手与舵手训练不足。游戏中的海岸设施让停泊的现役舰队积累经验并需维护；这些段落并未记载统一的海军学校。']
};
for(const building of BUILDINGS)if(buildingEntries[building.id])building.context=buildingEntries[building.id];
BUILDINGS.find(building=>building.id==='naval-training').source=source(massiliaSource,'Caesar, Civil Wars 1.36, 1.57–58');
BUILDINGS.find(building=>building.id==='supply-depot').source=source(massiliaSource,'Caesar, Civil Wars 1.48–49');
IDEAS.push(
 {id:'naval-crew-training',category:'military',name:['Naval Crew Training','海军船员训练'],cost:23,months:3,adopt:12,effects:{navalPower:.08,upkeep:2},context:['Caesar gathered rowers, sailors and helmsmen for a Gallic campaign; regular drills and combat gains are game interpretations.','凯撒为高卢战役召集桨手、水手和舵手；定期操练与战力加成属于游戏诠释。'],source:source(gallicNavySource,'Caesar, Gallic War 3.9')},
 {id:'fleet-coordination',category:'military',name:['Fleet Coordination','舰队协同'],cost:25,months:4,adopt:13,effects:{navalPower:.06,navalSupply:3,upkeep:1},context:['Caesar says he had twelve warships built at Arelate. At Massilia he gave Decimus Brutus command and assigned picked legionaries to the fleet. The combat and supply bonuses and monthly cost are game rules.','据凯撒记载，他命人在阿雷拉特建造十二艘战舰。舰队抵达马赛后，由德基穆斯·布鲁图斯指挥，军团精兵也登舰作战。战力加成、补给减耗与每月开支均为游戏设定。'],source:source(massiliaSource,'Caesar, Civil Wars 1.36, 1.57')},
 {id:'maritime-administration',category:'government',name:['Maritime Administration','海务行政'],cost:23,months:3,adopt:12,effects:{navalTrade:1,upkeep:2},context:['Varro ordered ships built at Gades and Caesar received their accounts; a permanent maritime office is a game abstraction.','瓦罗下令在加的斯造船，凯撒接收相关账目；常设海务机关属于游戏抽象。'],source:source(siegeSource,'Caesar, Civil Wars 2.18–21')},
 {id:'harbor-regulation',category:'government',name:['Harbor Regulation','港口条例'],cost:22,months:3,adopt:10,effects:{navalSecurity:8,treasury:-1},context:['Earlier Rome–Carthage treaties restricted where ships could trade or stop; inspection and security gains are game interpretations.','早期罗马与迦太基条约限制船只贸易与停泊地点；检查与安全加成属于游戏诠释。'],source:source(polybiusTreatySource,'Polybius, Histories 3.22–24')},
 {id:'maritime-intelligence',category:'diplomacy',name:['Maritime Intelligence Networks','海事情报网'],cost:24,months:3,adopt:12,effects:{navalIntel:1,upkeep:1},context:['A small vessel warned Massilia of an approaching fleet; the game generalizes this courier into uncertain naval sightings.','一艘小船提前通报马赛舰队将至；游戏把这种信使概括成不确定的海上目击情报。'],source:source(siegeSource,'Caesar, Civil Wars 2.3')},
 {id:'commercial-treaties',category:'diplomacy',name:['Commercial Treaties','商业条约'],cost:25,months:3,adopt:12,effects:{navalTrade:1,upkeep:1},context:['Polybius records older treaty clauses on merchants and coastal access; the card does not claim those terms still applied in 49 BCE.','波利比乌斯记录较早条约中关于商人和沿海准入的条款；此卡不声称这些条款前49年仍然有效。'],source:source(polybiusTreatySource,'Polybius, Histories 3.22–26')},
 {id:'merchant-patronage',category:'economy',name:['Merchant Patronage','商人赞助'],cost:23,months:3,adopt:12,effects:{navalTrade:1,merchantPatronageStrain:1},context:['Cicero argued for defending merchants and public revenue from pirates. This optional patronage adds planned cargo capacity only up to the per-vessel limit; while a destination port participates in an unpaused sea route, favoring its merchants costs that port one loyalty per quarter. The subsidy and local political cost are game choices, not measured ancient effects.','西塞罗主张保护商人与税收免遭海盗侵害。本可选赞助政策只在每艘船的装载上限以内增加计划货量；目的港参与未暂停的海路时，偏向该港商人使当地忠诚每季减少1。赞助和地方政治代价属于游戏设计，并非史料测得的效果。'],source:source(ciceroPiratesSource,'Cicero, De Lege Manilia 32–34')},
 {id:'state-supported-trade',category:'economy',name:['State-Supported Trade','国家扶助贸易'],cost:27,months:4,adopt:14,effects:{navalSecurity:10,treasury:-2},context:['Cicero credits Pompey with fleets and garrisons against pirates; their trade-security benefit is a speech claim, not a measured value.','西塞罗称庞培用舰队与驻军打击海盗；贸易安全收益来自演说陈述，并非可量化数值。'],source:source(ciceroPiratesSource,'Cicero, De Lege Manilia 32–35')},
 {id:'naval-engineering-education',category:'culture',name:['Shipwright Refit Practice','造船匠修缮技艺'],cost:25,months:4,adopt:13,effects:{navalRepair:4,upkeep:1},context:['For another British expedition, Caesar ordered new ships built and old ones repaired. He specified lower hulls for easier loading and beaching, citing the tides and relatively smaller waves off Gaul. Sharing shipwright repair practice is this game policy; neither a formal naval school nor a measured repair gain is documented.','为再次远征不列颠，凯撒下令建造新船并修缮旧舰；他考虑高卢近海的潮汐与相对较小的海浪，要求降低船身以方便装载和拖上岸。造船匠技艺传习属于游戏政策；史料没有记载正规海军学校，也没有测得修理加成。'],source:source(gallicShipsSource,'Caesar, Gallic War 5.1')},
  {id:'maritime-cultural-exchange',category:'culture',name:['Maritime Cultural Exchange','海上文化交流'],cost:22,months:3,adopt:11,effects:{navalTrade:1,maritimeExchangeStrain:1},context:['A guide to Pompeii’s Basilica describes Campanian merchants trading through Mediterranean ports including Delos, Rhodes and Alexandria in the second century BCE, alongside renewal of the city’s public buildings. This optional policy models contact through trade. It costs one national stability at the next quarterly review only if a merchant vessel actually departed for an owned port with cargo above the limit without this idea. A departure can still fail to deliver. The commercial gain and political unease are game interpretations, not measured effects.','庞贝巴西利卡介绍记述前2世纪坎帕尼亚商人经由提洛、罗得与亚历山大里亚等地中海港口交易，庞贝的公共建筑也在这一时期更新。本可选政策模拟贸易往来带来的接触。只有商船实际载着超过未采用本理念时装载上限的货物驶往己方港口，下一次季度结算才扣除1点国家稳定度；启航仍不保证送达。商业收益与政治不安是游戏诠释，并非史料测得的效果。'],source:source(pompeiiGreekSource,'Pompeii Online, Basilica VIII.1.1')}
);
// Separate anchors for evidence beyond the opening chapter of each citation.
const civilReadings={
 "supply-organization":[["1.36","Reserves for the siege","围城储备"],["1.40","Foraging across the Sicoris","渡西科里斯河采集饲料"]],
 "bridge-engineering":[["1.48","Both bridges washed away","两桥同日被冲毁"],["1.54","Boats and a new crossing","渡船与新桥"]],
 "warehouse-management":[["1.36","Stocks set aside","物资留储"]],
 "port-facilities":[["1.36","Merchant vessels in the harbor","港内商船"]],
 "fleet-coordination":[["1.57","The soldiers assigned to Brutus","拨给布鲁图斯的军团士兵"]],
 "naval-equipment":[["1.58","Slow ships and boarding tactics","航速劣势与接舷战"]],
 "repair-facilities":[["2.5","Brutus refits captured ships","布鲁图斯修整缴获的战船"]],
 "naval-training":[["1.57","Soldiers on board","军团士兵登舰"],["1.58","Pilots and oarsmen","舵手与桨手"]]
};
for(const card of [...MATERIALS,...IDEAS,...BUILDINGS]){
 const readings=civilReadings[card.id];
 if(readings)card.additionalSources=readings.map(([section,en,zh])=>({
  ...source(massiliaSource,'Caesar, Civil Wars '+section+' · '+en),
  titleZh:'凯撒《内战记》'+section+' · '+zh
 }));
}
const catoReadings={
 "estate-organization": [
  "[1] Inspect the land more than once before buying. [2] After arrival, the owner tours the property and checks the overseer’s accounts.",
  "[1] 买地前应多次察看。[2] 庄园主抵达后巡视田产，核查管事的账目。"
 ],
 "estate-labor-control": [
  "[5] The overseer answers to the owner for discipline and provisions. These are instructions to a manager. They tell us little about how enslaved people experienced the estate.",
  "[5] 管事向主人负责，既要执行惩戒，也要供应衣食。这里记载的是对管事的要求，受奴役者的亲身经历很少见于这段文字。"
 ],
 "negotiated-crop-shares": [
  "[136] Compare the grain shares for different soils. [137] The subject shifts to a vineyard and fodder for oxen. The grain fractions belong to the preceding chapter.",
  "[136] 可对照不同土质下的谷物分成比例。[137] 转谈葡萄园和耕牛饲料。谷物分成的具体比例见前一章。"
 ],
 "water-control": [
  "[151] A grower from Nola explains how to water cypress seedbeds gently in dry weather. [155] Winter runoff calls for clearing hillside ditches.",
  "[151] 诺拉的种植者讲解天旱时如何轻浇柏树苗床。[155] 冬季排水要清理坡地的沟渠。"
 ],
 "grain-storage": [
  "[92] The recipe uses olive press residue in a clay coating. The granary must dry before the cooled grain goes in. Cato claims this deters pests.",
  "[92] 加图建议把榨橄榄留下的废液掺入泥中涂仓，等泥层干透再放入晾凉的谷物。他认为这样可以防虫。"
 ],
 "metalworking": [
  "[135] Look for sickles, spades and axes on the shopping list for Cales and Minturnae. The list gives buyers destinations, without reporting how much iron each town produced.",
  "[135] 卡莱斯和明图尔奈的采购清单中有镰刀、铲和斧。加图指明了采买地点，未记载两地的铁器产量。"
 ],
 "craft-workshops": [
  "[135] Cato sends buyers to Rome for storage jars and to Venafrum for tiles. A place of purchase alone cannot locate the kiln.",
  "[135] 加图建议去罗马买大陶缸，去维纳弗鲁姆买瓦。仅凭采购地点无法断定窑址。"
 ],
 "grain-processing": [
  "[10] The olive estate needs one donkey mill. [11] The vineyard list calls for three. Both inventories also include a hand mill.",
  "[10] 橄榄园清单列出一套驴拉磨。[11] 葡萄园清单列出三套。两张清单都列有手推磨。"
 ]
};
for(const card of [...MATERIALS,...IDEAS]){
 const guide=catoReadings[card.id];
 if(!guide)continue;
 card.source={...card.source,titleZh:card.source.title.replace('Cato, On Agriculture ','加图《农业志》第').replace(', ','、')+'章',guide};
}
// Attalus numbers speeches by section and correspondence by letter.
// The two letter references still give the paragraph numbers in the title.
const ciceroPassages={
 'training-ground':[11,'为凯利乌斯辩护','11'],
 'provincial-tax-review':[17,'控维勒斯','2.3.17–21'],
 'tax-farming':[17,'控维勒斯','2.3.17–22',[32,'2.3.32–37']],
 'grain-dues-commutation':[188,'控维勒斯','2.3.188–190',[214,'2.3.214']],
 'rhetorical-education':[155,'论演说家','1.155'],
 'civic-education':[159,'论演说家','1.159'],
 'cultural-accommodation':[25,'为巴尔布斯辩护','25–27'],
 'sanctuary-protection':[110,'控维勒斯','2.4.110–115'],
 'provincial-rites-charter':[113,'控维勒斯','2.4.113–115'],
 'philosophical-patronage':[8,'致阿提库斯书','4.8'],
 'royal-court-liaison':[1,'致友人书','15.1.5–6',[2,'15.2.2–4']],
 'merchant-patronage':[32,'论曼尼利乌斯法','32–34',[11,'11–12']],
 'state-supported-trade':[34,'论曼尼利乌斯法','34–35']
};
for(const card of [...MATERIALS,...IDEAS]){
 const reading=ciceroPassages[card.id];
 if(!reading)continue;
 const [anchor,work,section,second]=reading;
 const {url,title}=card.source;
 const book=title.slice(0,title.search(/\d/)).trim();
 const cite=(number,location)=>({url:url+'#'+number,title:book+' '+location,titleZh:'西塞罗《'+work+'》'+location});
 card.source=cite(anchor,section);
 if(second)card.additionalSources=[cite(...second)];
}
// Offline reading notes distinguish the author's narrative from the game rules.
const caesarReadings={
 'legion-training':["The alarm interrupted camp construction. Caesar credits veterans’ judgment and officers who stayed with their legions.","警报打断了筑营。凯撒把应变归功于老兵的判断，也归功于留在军团身边的军官。"],
 'frontier-defense':["Follow the bridge guard at Ilerda. Six cohorts covered the crossing, camp and baggage while the army advanced.","留意伊莱尔达的守桥部队。大军前进时，六个步兵大队须同时保护渡口、营地和辎重。"],
 'reserve-mobilization':["Separate the cavalry already on campaign from men recently summoned in Gaul. Caesar lists contingents without describing a permanent reserve system.","分清随军征战已久的骑兵和新从高卢征召的人马。凯撒列举了各部兵力，常备预备役制度则是游戏推演。"],
 'senatorial-consultation':["Compare Caesar’s speech with what followed. The Senate approved an embassy, yet senators feared the cost of volunteering.","对照凯撒的演说和后续行动。元老院同意派使团，元老们却担心自告奋勇的后果。"],
 'central-administration':["Track Varro’s change of course through orders for troops, grain and ships. These are wartime demands on one province.","从征兵、调粮和造船的命令看瓦罗如何转变态度。这些命令反映的是一地的战时征调。"],
 'provincial-autonomy':["Who controls the gates? Compare how Corduba and Carmo respond to Varro. Caesar describes local choices during a change of allegiance.","谁控制着城门？比较科尔杜巴和卡尔莫纳如何回应瓦罗。凯撒写下了阵营更替时城市自己的选择。"],
 'diplomatic-accommodation':["Massilia invoked obligations to both commanders. Read on to see whom the city admitted and who took command.","马西利亚以两位统帅都有恩于本城为由申明立场。往下读，看城里接纳了谁，又由谁掌权。"],
 'public-works':["A broken crossing separated the foragers’ guard from support. A second bridge allowed reinforcements through while repairs continued.","断桥让掩护征粮的部队一度孤立。另一座桥让援军得以赶到，受损的桥仍需抢修。"],
 'field-reconnaissance':["Night scouts reported movement. Caesar still feared an ambush and waited for confirmation at dawn before sending cavalry.","夜间斥候发现敌军移动。凯撒仍担心伏击，等到拂晓复核军情才派出骑兵。"],
 'numidian-mounted-scouts':["At Utica, Varus sent Numidian riders and infantry to protect property in transit. Their scouting role here is a game inference.","在乌提卡，瓦鲁斯派努米底亚骑兵和步兵保护转运中的财物。游戏据此延伸出骑兵侦察用途。"],
 'galatian-auxiliary-muster':["Find Deiotarus in Pompey’s cavalry list. Caesar distinguishes his contingent from other troops supplied by allied rulers.","在庞培的骑兵名单里找德约塔鲁斯。凯撒将他带来的队伍与其他盟王提供的部队分列。"],
 'field-march-coordination':["Locate Fabius’s three legions before the march. Their winter quarters near Narbo mattered to the race for the Pyrenean passes.","先找出法比乌斯三个军团的出发地。纳尔博一带的冬营位置影响了争夺比利牛斯山口的行军。"],
 'field-reserve-command':["At Alesia, compare sending reinforcements with authorizing a sortie. Labienus was to leave the works only in extremis.","在阿莱西亚，增援和出击是两道不同的命令。拉比埃努斯只有在迫不得已时才能率部离开工事。"],
 'naval-crew-training':["Look for three distinct staffing needs along the Loire. Rowers, sailors and pilots had to be found while warships were built.","留意卢瓦尔河造船令中的三种人手。造战船的同时，还得征集桨手、水手和领航员。"],
 'fleet-coordination':["Compare Brutus’s naval command with Trebonius’s work on land. Then turn to 1.57 for the men placed aboard the smaller fleet.","先比较布鲁图斯的海上指挥和特雷博尼乌斯的陆上围攻，再翻到1.57看兵力如何配给船数较少的一方。"],
 'maritime-administration':["Follow the ships ordered by Varro through the transfer of authority in Spain. Pay attention to the cities as well as the commanders.","从瓦罗下令造船读到西班牙的权力交接。除了统帅，也要看负责出船的城市采取了什么行动。"],
 'maritime-intelligence':["Nasidius sent a small craft ahead to announce his approach. The passage concerns a message carried by sea, with no guarantee of wider visibility.","纳西狄乌斯先派小船通报自己即将抵达。这段写的是海上传讯，不能据此推知整片海域的舰队位置。"],
 'naval-engineering-education':["Compare two design choices for the British expedition. Lower sides aided loading and beaching, while greater beam allowed space for horses.","比较远征不列颠时的两项设计。降低船舷便于装载和拖船上岸，加宽船身则便于运马。"],
 'supply-organization':["Compare the grain assembled inside Massilia with the armed foraging parties near Ilerda in 1.40. One city prepared for isolation while an army needed open crossings.","对比马西利亚城内的储粮和1.40中伊莱尔达附近有军队掩护的征粮队。城里准备固守，野战军则需要畅通的渡口。"],
 'armory-craft':["Read the arms workshops alongside repairs to gates, walls and ships. All formed part of Massilia’s emergency preparations.","将兵器作坊与同段的城门、城墙和舰船修缮放在一起读。这些都是马西利亚的紧急备战措施。"],
 'siege-machinery':["Compare the attackers’ covered approaches with the defenders’ artillery. The strength of the missiles forced changes in the siege works.","对照攻方的掩蔽通道和守方的抛射器械。守军火力迫使攻城者调整工事。"],
 'bridge-engineering':["Trace the first repair, then the flood in 1.48. In 1.54 light boats carried troops across to secure a new bridge site.","先看第一次抢修，再读1.48的洪水。到1.54，轻舟载兵渡河，先为新的桥址夺取立足点。"],
 'port-facilities':["Follow the ships arriving with Domitius and those fitted out by the city. Harbour access shaped the choices available to both sides.","追踪多米提乌斯带来的船只和城内整备的舰船。谁能进入港口，影响了双方能采取的行动。"],
 'warehouse-management':["First find where the grain came from. In 1.36 distinguish grain for common use from other supplies held back for a siege.","先找出粮食从何处运来。再读1.36，分清供全城使用的粮食和预留给围城期间的其他物资。"],
 'shipyard-craft':["Distinguish Arelate, where Caesar ordered ships built, from Massilia, where Brutus took command. Construction and deployment happened in different places.","分清凯撒下令造船的阿雷拉特与布鲁图斯接掌舰队的马西利亚。建造和部署发生在两地。"],
 'improved-shipbuilding':["Caesar counts from the first timber cut to twelve warships fitted out. Treat the thirty days as his account of one emergency effort.","凯撒从伐下首批木材算到十二艘战船装备完毕。三十天是他对这次紧急造船的记载，不能当作通用工期。"],
 'naval-equipment':["Look for the hooks used to hold opposing ships together. Closing the distance let experienced legionaries fight on deck.","留意用来钩住敌船的器具。拉近距离以后，经验丰富的军团士兵便能在甲板上近战。"],
 'repair-facilities':["Massilia returned older hulls to service and fitted fishing craft with cover for their rowers. Separate repair from conversion.","马西利亚既修复旧舰，又给渔船加装掩护桨手的设施。注意修理与改装的区别。"],
 'maritime-warehousing':["The last grain came from public stocks. Caesar records the poor quality of the food but gives no dimensions for the storehouses.","最后的口粮取自公共储备。凯撒记下粮食品质之差，粮仓的尺寸与容量却无从得知。"],
 'military-transport-organization':["Follow the transports back from Dyrrachium to Brundisium. Then ask why Caesar could not immediately follow Pompey across the sea.","追踪运输船从狄拉基乌姆返回布伦迪西姆的航程。再看凯撒为何无法立即渡海追赶庞培。"]
};
for(const card of [...MATERIALS,...IDEAS]){
 const guide=caesarReadings[card.id];
 if(!guide)continue;
 const titleZh=card.source.title.replace('Caesar, Civil Wars ','凯撒《内战记》').replace('Caesar, Gallic War ','凯撒《高卢战记》');
 card.source={...card.source,titleZh,guide,guideLabel:['Reading Caesar · book and chapter','读凯撒 · 按卷章查阅']};
}
const sourceTitlesZh={
"Polybius, Histories 21.45 (Shuckburgh)":"波利比乌斯《历史》21.45（Shuckburgh 英译）",
"Polybius, Histories 3.22–26":"波利比乌斯《历史》3.22–26",
"Cicero, De Legibus 2.8.19–22":"西塞罗《论法律》2.8.19–22",
"Diodorus Siculus, Library of History 12.26.1":"西西里的狄奥多罗斯《历史文库》12.26.1",
"Cicero, Pro Archia 7":"西塞罗《为阿基亚辩护》7",
"Plutarch, Life of Crassus 25.1":"普鲁塔克《克拉苏传》25.1",
"Plutarch, Life of Crassus 19.2":"普鲁塔克《克拉苏传》19.2",
"Frontinus, Stratagems 1.2.1":"弗龙提努斯《谋略》1.2.1",
"Aristotle, Politics VIII.4":"亚里士多德《政治学》第八卷第4章",
"Varro, On Agriculture 1.17":"瓦罗《论农业》1.17",
"Deutsche Digitale Bibliothek, Three Languages — One Decree":"德国数字图书馆《三种语言，一道法令》",
"Polybius, Histories 4.7":"波利比乌斯《历史》4.7",
"Ptolemy VIII, Royal Decrees of 118 BCE, §§50–72":"托勒密八世《公元前118年王令》第50–72节",
"Strabo, Geography 7.4.6":"斯特拉波《地理志》7.4.6",
"Polybius, Histories 3.22–24":"波利比乌斯《历史》3.22–24",
"Pompeii Online, Basilica VIII.1.1":"庞贝在线 · 巴西利卡大厅 VIII.1.1",
"Parco Archeologico dell’Appia Antica, Regina Viarum":"古阿庇亚大道考古公园《道路女王》",
"Spain Tourism, Numantia siege centre":"西班牙旅游局 · 努曼提亚围城展览中心",
"MuséoParc Alésia, Archaeology of the Siege":"阿莱西亚博物园 · 围城考古",
"Oxford Roman Economy Project":"牛津大学罗马经济研究项目",
"Sovrintendenza Capitolina":"罗马市文化遗产管理局",
"Koutsoyiannis et al., Floods in Greece 11.4.3 (2012)":"Koutsoyiannis 等《希腊的洪水》11.4.3（2012年）",
"Greek Ministry of Culture, Aptera Cisterns":"希腊文化部 · 阿普特拉蓄水池",
"Rome Archaeology Office, Aqua Marcia":"罗马考古部门 · 马尔基亚水道",
"Rome Archaeology Office, Cloaca Maxima":"罗马考古部门 · 大排水渠",
"Vatican Museums, Scipio Barbatus Sarcophagus":"梵蒂冈博物馆 · 西庇阿·巴尔巴图斯石棺",
"CIL I² 658":"《拉丁铭文集》CIL I² 658",
"CIL I² 801":"《拉丁铭文集》CIL I² 801",
"Plutarch, Life of Caius Gracchus 7.2":"普鲁塔克《盖乌斯·格拉古传》7.2",
"Cicero, Letters to Atticus 4.4b (56 BCE)":"西塞罗《致阿提库斯书信集》4.4b（公元前56年）",
"Freie Universität Berlin, Pompeii Baths Project":"柏林自由大学 · 庞贝浴场研究项目"
};
for(const card of [...MATERIALS,...IDEAS,...BUILDINGS]){
 for(const ref of [card.source,...(card.additionalSources||[])]){
  if(!ref||ref.titleZh)continue;
  if(ref.title.startsWith('Caesar, Civil Wars '))ref.titleZh=ref.title.replace('Caesar, Civil Wars ','凯撒《内战记》');
  else ref.titleZh=sourceTitlesZh[ref.title];
 }
}
const materialPrerequisites={'stone-fortification':['barracks-design'],'metal-extraction':['quarrying'],'urban-drainage':['water-control']};
const ideaPrerequisites={'reserve-mobilization':['legion-training'],'field-march-coordination':['legion-training'],'field-reserve-command':['frontier-defense'],'provincial-autonomy':['senatorial-consultation'],'commercial-agreements':['diplomatic-accommodation'],'estate-organization':['public-works'],'estate-labor-control':['estate-organization'],'negotiated-crop-shares':['estate-organization'],'seasonal-labor-contracts':['estate-organization'],'civic-education':['rhetorical-education']};
for(const item of MATERIALS)item.prerequisites=materialPrerequisites[item.id]||item.prerequisites||[];
for(const item of IDEAS)item.prerequisites=ideaPrerequisites[item.id]||[];
import {figureActive,scholarExpertise,VARRO_RESEARCH_EXPERTISE} from './great-figures.js';
import {FACTIONS,ROUTES} from './data.js';
import {GRAND_ROUTES} from './grand-map-data.js?v=20261215j';
const ids = x => x.map(item=>item.id);
const strategicKnowledge=new Set(['stone-fortification','siege-machinery','legion-training']);
const metalDeposits=new Set(['hispaniaN','hispaniaS','illyricum','anatolia','armenia','gaul']);
const coastalSites=new Set(['narbo','hispaniaN','hispaniaS','italiaS','sicilia','africa','epirus','achaia','anatolia','syria','egypt','numidia','mauretania','bosporus']);
const waterSites=new Set(['gaul','cisalpine','narbo','hispaniaN','hispaniaS','italiaN','roma','italiaS','anatolia','syria','egypt','armenia']);
const urbanSites=new Set(['roma','egypt','anatolia','syria','achaia','sicilia']);
const fresh = faction => ({knownMaterial:faction==='egypt'?['water-control','grain-storage']:['roadmaking','grain-storage'],knownIdeas:[],foreignOrigins:{},slots:Object.fromEntries(IDEA_CATEGORIES.map(c=>[c.id,[null]])),research:null,adoption:null,expansion:null,trade:[],offers:[],purchaseRequests:[],exchangeRequests:[],agreementRequests:[],materials:{stone:6,timber:7,metal:3}});
// Conflicts can be declared on either card. The tree, adoption and old
// campaign repair all use the same rule, including one-sided declarations.
export function ideasConflict(a,b){
  return !!(a&&b&&a.id!==b.id&&(a.conflicts?.includes(b.id)||b.conflicts?.includes(a.id)));
}
// Imported campaigns may predate the current categories or contain a
// partially written transition. Preserve slot indices and paid project time.
// Never run this during a temporary AI policy or budget forecast.
export function restoreIdeaSlots(d){
  let repaired=false;
  const saved=d.slots;
  const active=[],slots={};
  const compatible=(idea,others)=>!others.some(other=>other.id===idea.id||ideasConflict(idea,other));
  for(const {id} of IDEA_CATEGORIES){
    const row=saved?.[id];
    if(row!=null&&(!Array.isArray(row)||!row.length||row.length>3))repaired=true;
    slots[id]=Array.isArray(row)&&row.length?Array.from(row.slice(0,3),value=>{
      if(value==null)return null;
      const idea=IDEAS.find(item=>item.id===value);
      if(!idea||idea.category!==id||!compatible(idea,active)){
        repaired=true;
        return null;
      }
      active.push(idea);
      return value;
    }):[null];
  }
  if(saved&&Object.keys(saved).some(id=>!Object.hasOwn(slots,id)))repaired=true;
  d.slots=slots;
  // Older records without a research list still document enacted policies.
  if(!Array.isArray(d.knownIdeas))d.knownIdeas=active.map(item=>item.id);
  const validProject=p=>Object.hasOwn(slots,p.category)&&Number.isInteger(p.remaining)&&p.remaining>0;
  const expansion=d.expansion;
  if(expansion&&(!validProject(expansion)||slots[expansion.category].length>=3)){
    d.expansion=null;repaired=true;
  }
  const p=d.adoption;
  if(p){
    const current=slots[p.category]?.[p.slot],idea=IDEAS.find(item=>item.id===p.ideaId);
    const valid=validProject(p)&&Number.isInteger(p.slot)&&current!==undefined&&
      (p.old===undefined||p.old===current)&&(p.ideaId===null?!!current:
      idea&&idea.category===p.category&&idea.id!==current&&d.knownIdeas.includes(idea.id)&&
      idea.prerequisites.every(id=>d.knownIdeas.includes(id))&&compatible(idea,active.filter(i=>i.id!==current)));
    if(!valid){d.adoption=null;repaired=true}
  }
  return repaired;
}

const normalizedDevelopments=new WeakSet();
export function initializeDevelopment(s){
  s.development ||= {};
  s.knowledgeAgreements=Array.isArray(s.knowledgeAgreements)?s.knowledgeAgreements.filter(a=>a&&typeof a.a==='string'&&typeof a.b==='string'&&a.a!==a.b&&s.factions[a.a]&&s.factions[a.b]&&Number.isInteger(a.remaining)&&a.remaining>0&&a.remaining<=12&&Number.isInteger(a.next)&&a.next>0&&a.next<=3):[];
  for(const id of Object.keys(s.factions).filter(id=>id!=='rebels')){
    const d=s.development[id] ||= fresh(id);
    d.knownMaterial ||= fresh(id).knownMaterial;d.knownIdeas ||= [];
    if(!normalizedDevelopments.has(d)){d.knownMaterial=[...new Set(d.knownMaterial)];d.knownIdeas=[...new Set(d.knownIdeas)];normalizedDevelopments.add(d)}
    d.slots ||= fresh(id).slots;for(const c of IDEA_CATEGORIES)d.slots[c.id] ||= [null];
    d.materials ||= {stone:6,timber:7,metal:3};d.trade ||= [];d.offers=Array.isArray(d.offers)?d.offers.filter(o=>o&&typeof o.seller==='string'&&s.factions[o.seller]&&['material','idea'].includes(o.branch)&&typeof o.id==='string'&&Number.isFinite(o.remaining)&&o.remaining>0&&o.remaining<=12):[];d.purchaseRequests=Array.isArray(d.purchaseRequests)?d.purchaseRequests.filter(o=>o&&typeof o.buyer==='string'&&o.buyer!=='rebels'&&s.factions[o.buyer]&&['material','idea'].includes(o.branch)&&typeof o.id==='string'&&Number.isFinite(o.remaining)&&o.remaining>0&&o.remaining<=12):[];d.foreignOrigins ||= {};d.visitingScholars=Array.isArray(d.visitingScholars)?d.visitingScholars.filter(v=>v&&s.factions[v.partner]&&Number.isFinite(v.remaining)&&v.remaining>0):[];
    d.scholarRequests=Array.isArray(d.scholarRequests)?d.scholarRequests.filter(v=>v&&s.factions[v.host]&&['material','idea'].includes(v.branch)&&typeof v.id==='string'&&Number.isInteger(v.remaining)&&v.remaining>0&&v.remaining<=12):[];
    d.merchantContacts=d.merchantContacts&&typeof d.merchantContacts==='object'&&!Array.isArray(d.merchantContacts)?d.merchantContacts:{};
    d.merchantLeads=Array.isArray(d.merchantLeads)?d.merchantLeads.filter(lead=>{
      const branch=lead?.branch||'material',catalog=branch==='material'?MATERIALS:branch==='idea'?IDEAS:[],known=branch==='material'?d.knownMaterial:d.knownIdeas;
      return !!(lead&&s.factions[lead.seller]&&catalog.some(item=>item.id===lead.id)&&Number.isInteger(lead.expiresTurn)&&lead.expiresTurn>s.year*12+s.month&&!known.includes(lead.id));
    }):[];
    d.exchangeRequests=Array.isArray(d.exchangeRequests)?d.exchangeRequests.filter(o=>o&&o.partner!==id&&o.partner!=='rebels'&&s.factions[o.partner]&&['material','idea'].includes(o.offerBranch)&&['material','idea'].includes(o.wantBranch)&&typeof o.offerId==='string'&&typeof o.wantId==='string'&&Number.isFinite(o.remaining)&&o.remaining>0&&o.remaining<=12):[];
    d.agreementRequests=Array.isArray(d.agreementRequests)?d.agreementRequests.filter(o=>o&&o.partner!==id&&o.partner!=='rebels'&&s.factions[o.partner]&&Number.isInteger(o.remaining)&&o.remaining>0&&o.remaining<=4&&Number.isInteger(o.sentYear)&&Number.isInteger(o.sentMonth)&&o.sentMonth>=1&&o.sentMonth<=12):[];
  }
  for(const r of s.regions){
    r.buildings ||= [];r.construction ||= null;
    if(r.buildings.includes('monument')&&!s.factions[r.monumentPatron])r.monumentPatron=r.inscriptions?.findLast(record=>s.factions[record?.owner])?.owner||r.owner;
  }
  return s;
}
export const development = (s,id) => (initializeDevelopment(s),s.development[id]);
const knowledgeInProgress=(d,branch,id)=>d.research?.branch===branch&&d.research.id===id||d.trade.some(t=>t.branch===branch&&t.id===id);
const guardedMerchantIdeas=new Set(['court-informant-patronage','maritime-intelligence']);
const visitingScholarFor=(s,owner,branch,id)=>development(s,owner)?.visitingScholars.find(visit=>visit.remaining>0&&!visit.travelRemaining&&(!visit.route||visit.currentRegion===visit.destination)&&(!visit.id||visit.branch===branch&&visit.id===id));
export function scholarResearchBonus(s,owner,branch,id){return !!visitingScholarFor(s,owner,branch,id)}
export function merchantResearchLead(s,owner,branch,id){
 if(!['material','idea'].includes(branch))return null;
 return development(s,owner)?.merchantLeads.find(lead=>(lead.branch||'material')===branch&&lead.id===id&&lead.expiresTurn>s.year*12+s.month)||null;
}
export function recordMerchantContact(s,route){
 const last=route?.last,buyer=last?.buyer,seller=last?.seller;
 if(!last||last.year!==s.year||last.month!==s.month||last.reason!=='delivered'||last.amount<1||last.paid<=0||last.security<50||!buyer||!seller||buyer===seller||s.wars.some(w=>w.includes(buyer)&&w.includes(seller)))return null;
 initializeDevelopment(s);
 const recipient=s.development[buyer],source=s.development[seller];if(!recipient||!source)return null;
 const turn=s.year*12+s.month,previous=recipient.merchantContacts[route.id];
 if(previous?.seller===seller&&previous.lastTurn===turn)return null;
 const contact=previous?.seller===seller&&turn-previous.lastTurn<=9?previous:{seller,months:0,lastTurn:null};
 contact.months++;contact.lastTurn=turn;recipient.merchantContacts[route.id]=contact;
 if(contact.months<2)return null;
 contact.months=0;contact.pairs=(Number.isSafeInteger(contact.pairs)?contact.pairs:0)+1;
 if(recipient.merchantLeads.length>=3)return null;
 const eligible=branch=>{
  const catalog=branch==='material'?MATERIALS:IDEAS,known=branch==='material'?'knownMaterial':'knownIdeas';
  return catalog.find(candidate=>(branch==='material'?!strategicKnowledge.has(candidate.id):candidate.category!=='military'&&!guardedMerchantIdeas.has(candidate.id))&&source[known].includes(candidate.id)&&!recipient[known].includes(candidate.id)&&!knowledgeInProgress(recipient,branch,candidate.id)&&candidate.prerequisites.every(id=>recipient[known].includes(id))&&!recipient.merchantLeads.some(lead=>(lead.branch||'material')===branch&&lead.id===candidate.id));
 };
 const order=contact.pairs%2?['material','idea']:['idea','material'];
 const picked=order.map(branch=>({branch,item:eligible(branch)})).find(choice=>choice.item);
 if(!picked)return null;
 const {branch,item}=picked,lead={seller,routeId:route.id,branch,id:item.id,year:s.year,month:s.month,expiresTurn:turn+6};recipient.merchantLeads.push(lead);
 return {buyer,...lead,name:item.name};
}
export function researchTerms(s,owner,branch,id){
 const item=(branch==='material'?MATERIALS:branch==='idea'?IDEAS:[]).find(x=>x.id===id);if(!item)return null;
 const visitor=!!visitingScholarFor(s,owner,branch,id),merchant=merchantResearchLead(s,owner,branch,id),scholar=scholarExpertise(s,owner,branch,id);
 const effects=activeEffects(s,owner);
 return {cost:Math.max(8,item.cost-(effects.researchDiscount||0)-(branch==='idea'?(effects.ideaResearchDiscount||0):0)-(scholar?3:0)-(visitor?3:0)-(merchant?3:0)),months:Math.max(1,item.months-(scholar?1:0)-(visitor?1:0)-(merchant?1:0)),merchant,scholar};
}
export function policyEffects(slots={}){
  const result={};
  for(const ideaId of Object.values(slots).flat().filter(Boolean))for(const [key,value] of Object.entries(IDEAS.find(i=>i.id===ideaId)?.effects||{}))result[key]=(result[key]||0)+value;
  return result;
}
export function activeEffects(s,id){
  const d=development(s,id);
  if(!d)return {};
  const result=policyEffects(d.slots);
  for(const r of s.regions.filter(x=>x.owner===id))for(const buildingId of r.buildings){const e=BUILDINGS.find(x=>x.id===buildingId)?.effects||{};for(const key of ['researchDiscount','constructionDiscount'])if(e[key])result[key]=(result[key]||0)+e[key]}
  return result;
}
const CITIZEN_REGISTRATION_ITALY=new Set(['roma','italiaN','italiaS']);
export function citizenRegistrationSite(region,owner){
 return region?.owner===owner&&CITIZEN_REGISTRATION_ITALY.has(region.macro||region.id)&&(region.integration??60)>=45;
}
// Merchant patronage is a local port bargain, not a nationwide loyalty tax.
// Both the monthly simulation and the policy card use this same route set.
export function merchantPatronagePorts(s,owner){
 return new Set(merchantPatronageRoutes(s,owner).map(route=>route.to));
}
export function merchantPatronageRoutes(s,owner){
 const ports=new Set(s.regions.filter(r=>r.owner===owner&&r.port).map(r=>r.id));
 return (s.naval?.routes||[]).filter(route=>ports.has(route.to)&&!route.pausedBy?.includes(owner)&&!route.pausedBy?.includes(s.regions.find(r=>r.id===route.from)?.owner));
}
export function taxReviewExpense(s,owner){
 if(!s.grandMap||s.factions[owner]?.tax!=='high'||!development(s,owner)?.slots?.government?.includes('provincial-tax-review'))return 0;
 return Math.ceil(s.regions.filter(r=>r.owner===owner&&(r.integration??60)>=65).length/12);
}
export function templeGuaranteeExpense(s,owner){
 if(!s.grandMap||!s.development?.[owner]?.slots?.culture?.includes('egyptian-temple-revenues'))return 0;
 const supported=s.regions.filter(r=>r.owner===owner&&r.culture==='egypt'&&r.faiths?.[0]?.id==='egyptian-cults'&&r.priesthood?.tradition==='egyptian-cults').length;
 return Math.min(6,Math.ceil(supported/4));
}
export function researchInnovation(s,owner,branch,id){
  const d=development(s,owner),item=(branch==='material'?MATERIALS:branch==='idea'?IDEAS:[]).find(x=>x.id===id),f=s.factions[owner];
  if(!item||d.research||d[branch==='material'?'knownMaterial':'knownIdeas'].includes(id)||knowledgeInProgress(d,branch,id))return {ok:false,reason:'unavailable'};
  if(item.prerequisites.some(pre=>!d[branch==='material'?'knownMaterial':'knownIdeas'].includes(pre)))return {ok:false,reason:'prerequisite'};
  const terms=researchTerms(s,owner,branch,id),visitingScholar=visitingScholarFor(s,owner,branch,id);
  if(f.treasury<terms.cost)return {ok:false,reason:'treasury'};
  f.treasury-=terms.cost;recordExpense(s,owner,'research',terms.cost);d.research={branch,id,remaining:terms.months,scholarPartner:visitingScholar?.id?visitingScholar.partner:null};
  if(terms.merchant)d.merchantLeads.splice(d.merchantLeads.indexOf(terms.merchant),1);
  return {ok:true};
}
export function ideaCompatibility(s,owner,ideaId,slot){
  const d=development(s,owner),idea=IDEAS.find(i=>i.id===ideaId);
  if(!idea)return {ok:false,reason:'unknown'};
  if(slot!==undefined&&(!Number.isInteger(slot)||slot<0||slot>=d.slots[idea.category].length))return {ok:false,reason:'unavailable'};
  const active=Object.entries(d.slots).flatMap(([category,slots])=>slots.filter((id,index)=>id&&!(category===idea.category&&index===slot)));
  if(active.includes(ideaId))return {ok:false,reason:'duplicate',with:ideaId};
  const conflict=active.find(id=>ideasConflict(idea,IDEAS.find(x=>x.id===id)));
  return conflict?{ok:false,reason:'conflict',with:conflict}:{ok:true};
}
const religiousAdoptionIdeas=new Set(['sanctuary-protection','ancestral-rites','provincial-rites-charter','egyptian-temple-revenues']);
export function adoptionSpecialist(idea){
 if(idea.category==='military'||idea.id==='civic-exercise')return 'military';
 if(idea.category==='government'||idea.id==='cultural-accommodation')return 'statesman';
 if(idea.id==='public-works')return 'engineer';
 if(religiousAdoptionIdeas.has(idea.id))return 'religious';
 if(VARRO_RESEARCH_EXPERTISE.idea.has(idea.id))return 'scholar';
 return null;
}
export function ideaAdoptionPlan(s,owner,ideaId,slot=0){
  const d=development(s,owner),idea=IDEAS.find(x=>x.id===ideaId),f=s.factions[owner];
  if(!idea||!Number.isInteger(slot)||slot<0||slot>=d.slots[idea.category]?.length)return {ok:false,reason:'unavailable'};
  const old=d.slots[idea.category][slot],specialist=adoptionSpecialist(idea),adviserActive=!!(specialist&&figureActive(s,owner,specialist));
  const plan={cost:idea.adopt,months:Math.max(1,(old?3:2)+(activeEffects(s,owner).decisionDelay||0)+(d.foreignOrigins[ideaId]||idea.origin&&owner!==idea.origin?2:0)-(adviserActive?1:0)),stabilityLoss:old&&old!==ideaId?2:0,old,specialist,adviserActive};
  if(!d.knownIdeas.includes(ideaId)||d.adoption)return {...plan,ok:false,reason:'unavailable'};
  const missingPrerequisite=idea.prerequisites.find(id=>!d.knownIdeas.includes(id));
  if(missingPrerequisite)return {...plan,ok:false,reason:'prerequisite',with:missingPrerequisite};
  const compatible=ideaCompatibility(s,owner,ideaId,slot);if(!compatible.ok)return {...plan,...compatible};
  if(old===ideaId)return {...plan,ok:false,reason:'active'};
  const localGate=ideaLocalAdoptionGate(s,owner,idea);
  if(localGate)return {...plan,ok:false,reason:localGate};
  if(f.treasury<plan.cost)return {...plan,ok:false,reason:'treasury'};
  return {...plan,ok:true};
}
function ideaLocalAdoptionGate(s,owner,idea){
  if(idea.adoptionCulture&&!idea.nativeCommands?.includes(owner)){
    const civicBase=s.regions.filter(r=>r.owner===owner&&r.culture===idea.adoptionCulture);
    if(!civicBase.length)return 'cultural-base';
    if(!civicBase.some(r=>(r.civicSatisfaction??r.loyalty??0)>=45))return 'local-support';
  }
  if(idea.origin&&owner!==idea.origin){
    const culturalBase=s.regions.filter(r=>r.owner===owner&&(r.culture===(idea.originCulture||idea.origin)||!s.grandMap&&r.id===idea.origin));
    if(!culturalBase.length)return 'cultural-base';
    if(!culturalBase.some(r=>(r.civicSatisfaction??r.loyalty??0)>=45))return 'local-support';
  }
  if(idea.id==='egyptian-temple-revenues'&&!s.regions.some(r=>r.owner===owner&&r.culture==='egypt'&&r.faiths?.[0]?.id==='egyptian-cults'&&r.priesthood?.tradition==='egyptian-cults'&&r.priesthood.influence>=35&&(r.civicSatisfaction??r.loyalty??0)>=45))return 'priesthood';
  if(idea.requiresBuilding&&!s.regions.some(r=>r.owner===owner&&r.buildings.includes(idea.requiresBuilding)))return 'building';
  return null;
}
export function adoptIdea(s,owner,ideaId,slot=0){
  const plan=ideaAdoptionPlan(s,owner,ideaId,slot);if(!plan.ok)return {ok:false,reason:plan.reason,...(plan.with?{with:plan.with}:{})};
  const d=development(s,owner),idea=IDEAS.find(x=>x.id===ideaId),f=s.factions[owner];
  f.treasury-=plan.cost;recordExpense(s,owner,'policy',plan.cost);d.adoption={ideaId,category:idea.category,slot,remaining:plan.months,old:plan.old};
  if(plan.stabilityLoss)f.stability=Math.max(0,f.stability-plan.stabilityLoss);
  return {ok:true};
}
export function removeIdea(s,owner,category,slot=0){
  const d=development(s,owner),current=d.slots[category]?.[slot],f=s.factions[owner];
  if(!current||d.adoption)return {ok:false,reason:'unavailable'};
  // A court in debt must be able to retire an unaffordable policy. The
  // emergency route trades a longer transition and legitimacy for the fee.
  const emergency=f.treasury<5,months=emergency?3:2;
  if(emergency)f.legitimacy=Math.max(0,f.legitimacy-5);
  else{f.treasury-=5;recordExpense(s,owner,'policy',5)}
  d.adoption={ideaId:null,category,slot,remaining:months,old:current};
  return {ok:true,emergency,months,cost:emergency?0:5,legitimacyLoss:emergency?5:0};
}
export function cancelIdeaAdoption(s,owner){
  const d=development(s,owner);
  if(!d?.adoption)return {ok:false,reason:'unavailable'};
  d.adoption=null;
  return {ok:true};
}
export function ideaSlotExpansionCheck(s,owner,category){
  const d=development(s,owner),slots=d.slots[category],f=s.factions[owner];
  if(!slots||slots.length>=3)return {ok:false,reason:'capacity'};
  const known=d.knownIdeas.filter(id=>IDEAS.find(i=>i.id===id)?.category===category).length;
  const active=Object.values(d.slots).flat().filter(Boolean),owned=s.regions.filter(r=>r.owner===owner);
  const administration=active.some(id=>['senatorial-consultation','central-administration','maritime-administration'].includes(id))||owned.some(r=>r.buildings?.includes('administration'));
  const education=active.some(id=>['rhetorical-education','civic-education','naval-engineering-education'].includes(id))||owned.some(r=>r.buildings?.includes('library'));
  const cost=slots.length===1?35:60,months=slots.length===1?6:9;
  const requirements={known,requiredKnown:slots.length+1,administration,education,stability:f.stability,requiredStability:slots.length===2?55:0,treasury:f.treasury,cost,months,monthlyUpkeep:IDEA_SLOT_ADMIN_UPKEEP};
  if(d.expansion)return {...requirements,ok:false,reason:'capacity'};
  if(known<requirements.requiredKnown)return {...requirements,ok:false,reason:'knowledge'};
  if(slots.length===1&&!administration&&!education||slots.length===2&&(!administration||!education||f.stability<55))return {...requirements,ok:false,reason:'institution'};
  return f.treasury<cost?{...requirements,ok:false,reason:'treasury'}:{...requirements,ok:true};
}
export function expandIdeaSlot(s,owner,category){
  const check=ideaSlotExpansionCheck(s,owner,category);if(!check.ok)return check;
  const d=development(s,owner);s.factions[owner].treasury-=check.cost;recordExpense(s,owner,'policy',check.cost);d.expansion={category,remaining:check.months};return {ok:true,cost:check.cost,months:check.months};
}
export function mineDepositAvailable(s,r){
 // The explicit flag lets a forest site supply timber and host a separate
 // worked deposit. Older grand-map saves used the single resource field.
 return s.grandMap?(r.metalDeposit===true||(r.metalDeposit==null&&r.resource==='metal')):metalDeposits.has(r.id);
}
function siteSuitability(s,r,b){
  if(!b.terrain.includes(r.terrain))return {ok:false,reason:'terrain'};
  if(b.id==='grain-mill'&&!(Number(r.food)>0))return {ok:false,reason:'harvest'};
  if(b.id==='mine'&&!mineDepositAvailable(s,r))return {ok:false,reason:'deposit'};
  if(b.id==='mine'&&s.grandMap&&Number.isFinite(r.population)&&r.population<6000)return {ok:false,reason:'labor'};
  if(b.site==='coast'&&!(s.grandMap?r.port:coastalSites.has(r.id)))return {ok:false,reason:'coast'};
  // A bridge can be built beside a mapped crossing even when the town center
  // itself is not tagged as riverside (for example Tarraco–Saguntum at Ebro).
  const mappedCrossing=b.id==='bridge'&&s.grandMap&&GRAND_ROUTES.some(([a,c,kind,edge])=>kind!=='sea'&&edge.river&&!edge.existingBridges&&(a===r.id||c===r.id));
  if(b.site==='water'&&!(s.grandMap?r.river||mappedCrossing:waterSites.has(r.id)))return {ok:false,reason:'water'};
  if(b.site==='urban'&&!(s.grandMap?r.terrain==='urban':urbanSites.has(r.id)))return {ok:false,reason:'settlement'};
  if(b.id==='shipyard'&&!r.buildings.includes('port'))return {ok:false,reason:'port'};
  if(b.id==='milestone'&&!r.buildings.includes('road'))return {ok:false,reason:'road'};
  return {ok:true};
}
// Forecast only local requirements. Keep knowledge and affordability in the actual order.
export function constructionSites(s,owner,b){
 const sites=[],blocked={};
 for(const r of s.regions){
  if(r.owner!==owner)continue;
  const reason=r.buildings?.includes(b.id)?'built':r.construction?'busy':siteSuitability(s,r,b).reason;
  if(reason)blocked[reason]=(blocked[reason]||0)+1;
  else sites.push(r);
 }
 return {sites,blocked};
}
export function constructionCheck(s,owner,regionId,buildingId){
  const d=development(s,owner),r=s.regions.find(x=>x.id===regionId),b=BUILDINGS.find(x=>x.id===buildingId),f=s.factions[owner];
  if(!r||!b||r.owner!==owner)return {ok:false,reason:'owner'};
  if(!d.knownMaterial.includes(b.tech))return {ok:false,reason:'technology'};
  const suitability=siteSuitability(s,r,b);if(!suitability.ok)return suitability;
  if(r.buildings.includes(buildingId)||r.construction)return {ok:false,reason:'queue'};
  const cost=Math.max(5,b.cost-(activeEffects(s,owner).constructionDiscount||0)-(figureActive(s,owner,'engineer')?3:0));
  if(f.treasury<cost)return {ok:false,reason:'treasury'};
  if(Object.entries(b.materials).some(([k,v])=>(d.materials[k]||0)<v))return {ok:false,reason:'materials'};
  return {ok:true,cost};
}
export function startConstruction(s,owner,regionId,buildingId,inscription=''){
  const check=constructionCheck(s,owner,regionId,buildingId);if(!check.ok)return check;
  const d=development(s,owner),r=s.regions.find(x=>x.id===regionId),b=BUILDINGS.find(x=>x.id===buildingId);
  s.factions[owner].treasury-=check.cost;recordExpense(s,owner,'construction',check.cost);for(const [k,v] of Object.entries(b.materials))d.materials[k]-=v;
  r.construction={buildingId,owner,remaining:Math.max(1,b.months-(figureActive(s,owner,'engineer')?1:0)),inscription:buildingId==='monument'?String(inscription).slice(0,120):''};return {ok:true};
}
export function purchaseMaterials(s,owner,kind,amount=5){
  const d=development(s,owner),f=s.factions[owner],unit={stone:2,timber:2,metal:4}[kind];
  if(!d||!f||!unit||!Number.isInteger(amount)||amount<1||amount>20)return {ok:false,reason:'unavailable'};
  const quantity=Math.min(amount,100-(d.materials[kind]||0));if(quantity<1)return {ok:false,reason:'capacity'};
  const cost=unit*quantity;if(f.treasury<cost)return {ok:false,reason:'treasury'};
  f.treasury-=cost;recordExpense(s,owner,'materials',cost);d.materials[kind]+=quantity;return {ok:true,cost,quantity};
}
function knowledgeCorridor(s,sender,receiver){
 // Either court may send a civilian courier to hand over the agreed material.
 for(const [courier,host] of [[sender,receiver],[receiver,sender]]){
  const regions=new Map(s.regions.map(r=>[r.id,r])),queue=s.regions.filter(r=>r.owner===courier).map(r=>r.id),seen=new Set(queue),neighbors=new Map();
  for(const [a,b] of s.grandMap?GRAND_ROUTES:ROUTES){
   if(!regions.has(a)||!regions.has(b))continue;
   if(!neighbors.has(a))neighbors.set(a,[]);if(!neighbors.has(b))neighbors.set(b,[]);
   neighbors.get(a).push(b);neighbors.get(b).push(a);
  }
  for(let i=0;i<queue.length;i++)for(const id of neighbors.get(queue[i])||[]){
   if(seen.has(id))continue;
   const ruler=regions.get(id).owner;
   if(ruler==='rebels'||atWarWith(s,courier,ruler))continue;
   if(ruler===host)return true;
   seen.add(id);queue.push(id);
  }
 }
 return false;
}
export function knowledgeTransitStatus(s,owner,trade){
  if(atWarWith(s,owner,trade.seller))return 'war';
  return knowledgeCorridor(s,trade.seller,owner)?'open':'route';
}
export const KNOWLEDGE_BLOCKED_LIMIT=12;
// A merely neutral court will trade, but requires a dearer, slower agreement.
// Both sides see these terms before the order is placed; no private fact is read.
export function knowledgePurchaseTerms(item,relation){
 const negotiated=relation>=0&&relation<15;
 return {price:Math.max(negotiated?20:16,Math.round(item.cost*(negotiated?1.6:1.3))),months:negotiated?3:2,negotiated};
}
// Apply the same three-month operating buffer used for other discretionary
// expenses. A human buyer may deliberately spend the last levy.
export function knowledgeBuyerReserve(s,buyer){
 if(buyer===s.player)return 0;
 const recipient=s.development[buyer];
 const study=recipient.knownIdeas.length===0&&recipient.knownMaterial.length>=8?55:24;
 if(!s.grandMap||!s.wars.some(w=>w.includes(buyer)))return study;
 const owned=s.regions.filter(r=>r.owner===buyer).length;
 const outnumbered=s.wars.some(w=>w.includes(buyer)&&s.regions.filter(r=>r.owner===w.find(id=>id!==buyer)).length>owned*1.5);
 if(!outnumbered)return study;
 return Math.max(study,24+3*Math.max(0,-nationalBudget(s,buyer).projectedNet));
}
export function knowledgeTrade(s,buyer,seller,branch,id){
  initializeDevelopment(s);
  if(seller===s.player&&buyer!==s.player)return {ok:false,reason:'consent'};
  const bd=s.development[buyer],sd=s.development[seller],buyerFaction=s.factions[buyer],sellerFaction=s.factions[seller];
  const key=branch==='material'?'knownMaterial':branch==='idea'?'knownIdeas':null;
  const item=(branch==='material'?MATERIALS:branch==='idea'?IDEAS:[]).find(x=>x.id===id);
  if(!key||!item||!bd||!sd||!sd[key].includes(id)||bd[key].includes(id)||knowledgeInProgress(bd,branch,id))return {ok:false,reason:'knowledge'};
  if(s.wars.some(w=>w.includes(buyer)&&w.includes(seller)))return {ok:false,reason:'war'};
  if(!knowledgeCorridor(s,seller,buyer))return {ok:false,reason:'access'};
  const relation=s.relations[[buyer,seller].sort().join(':')]||0;
  if(relation<0)return {ok:false,reason:'relations'};
  if(strategicKnowledge.has(id)&&relation<30)return {ok:false,reason:'strategic'};
  const {price,months,negotiated}=knowledgePurchaseTerms(item,relation);
  if(buyerFaction.treasury<price+knowledgeBuyerReserve(s,buyer))return {ok:false,reason:'treasury'};
  buyerFaction.treasury-=price;sellerFaction.treasury+=Math.round(price*.7);
  bd.trade.push({seller,branch,id,remaining:months});return {ok:true,price,months,negotiated};
}
export function sellKnowledge(s,seller,buyer,branch,id,minimumPrice=0,protectedCash=0){
 initializeDevelopment(s);const source=s.development[seller],recipient=s.development[buyer],key=branch==='material'?'knownMaterial':branch==='idea'?'knownIdeas':null,item=(branch==='material'?MATERIALS:branch==='idea'?IDEAS:[]).find(x=>x.id===id);
 if(!source||!recipient||!key||!item||!source[key].includes(id)||recipient[key].includes(id)||knowledgeInProgress(recipient,branch,id))return {ok:false,reason:'knowledge'};
 if(s.wars.some(w=>w.includes(seller)&&w.includes(buyer)))return {ok:false,reason:'war'};
 if(!knowledgeCorridor(s,seller,buyer))return {ok:false,reason:'access'};
 const relation=s.relations[[seller,buyer].sort().join(':')]??0,price=Math.max(12,Math.round(item.cost*.9));
 if(relation<15)return {ok:false,reason:'relations'};
 if(strategicKnowledge.has(id)&&relation<30)return {ok:false,reason:'strategic'};
 if(price<minimumPrice)return {ok:false,reason:'price'};
 // An AI buyer keeps its levy reserve. If it already knows many engineering
 // practices but no institution, a larger reserve preserves a first idea
 // study from an endless stream of unsolicited knowledge sales.
 const reserve=Math.max(protectedCash,knowledgeBuyerReserve(s,buyer));
 if(s.factions[buyer].treasury<price+reserve)return {ok:false,reason:'buyer treasury'};
 s.factions[buyer].treasury-=price;s.factions[seller].treasury+=price;
 recipient.trade.push({seller,branch,id,remaining:2,method:'sale'});return {ok:true,price};
}
export function proposeKnowledgeSale(s,seller,buyer,branch,id){
 initializeDevelopment(s);
 if(seller===buyer||buyer!==s.player||seller===s.player)return {ok:false,reason:'recipient'};
 const source=s.development[seller],recipient=s.development[buyer],key=branch==='material'?'knownMaterial':branch==='idea'?'knownIdeas':null;
 const item=(branch==='material'?MATERIALS:branch==='idea'?IDEAS:[]).find(x=>x.id===id);
 if(!source||!recipient||!key||!item||!source[key].includes(id)||recipient[key].includes(id)||knowledgeInProgress(recipient,branch,id)||recipient.offers.some(o=>o.seller===seller&&o.branch===branch&&o.id===id)||recipient.offers.length>=3)return {ok:false,reason:'knowledge'};
 if(s.wars.some(w=>w.includes(seller)&&w.includes(buyer)))return {ok:false,reason:'war'};
 if(!knowledgeCorridor(s,seller,buyer))return {ok:false,reason:'access'};
 const relation=s.relations[[seller,buyer].sort().join(':')]??0;
 if(relation<15)return {ok:false,reason:'relations'};
 if(strategicKnowledge.has(id)&&relation<30)return {ok:false,reason:'strategic'};
 const price=Math.max(12,Math.round(item.cost*.9));
 recipient.offers.push({seller,branch,id,price,remaining:4});return {ok:true,price,months:4};
}
export function proposeKnowledgePurchase(s,buyer,seller,branch,id){
 initializeDevelopment(s);
 if(seller!==s.player||buyer===s.player||buyer===seller)return {ok:false,reason:'recipient'};
 const source=s.development[seller],recipient=s.development[buyer],key=branch==='material'?'knownMaterial':branch==='idea'?'knownIdeas':null;
 const item=(branch==='material'?MATERIALS:branch==='idea'?IDEAS:[]).find(x=>x.id===id);
 if(!source||!recipient||!key||!item||!source[key].includes(id)||recipient[key].includes(id)||knowledgeInProgress(recipient,branch,id)||source.purchaseRequests.some(o=>o.buyer===buyer&&o.branch===branch&&o.id===id)||source.purchaseRequests.length>=3)return {ok:false,reason:'knowledge'};
 if(s.wars.some(w=>w.includes(seller)&&w.includes(buyer)))return {ok:false,reason:'war'};
 if(!knowledgeCorridor(s,seller,buyer))return {ok:false,reason:'access'};
 const relation=s.relations[[seller,buyer].sort().join(':')]??0;
 if(relation<15)return {ok:false,reason:'relations'};
 if(strategicKnowledge.has(id)&&relation<30)return {ok:false,reason:'strategic'};
 const price=Math.max(12,Math.round(item.cost*.9));
 if(s.factions[buyer].treasury<price+knowledgeBuyerReserve(s,buyer))return {ok:false,reason:'buyer treasury'};
 source.purchaseRequests.push({buyer,branch,id,price,remaining:4});return {ok:true,price,months:4};
}
export function acceptKnowledgePurchase(s,seller,buyer,branch,id){
 const source=development(s,seller),request=source?.purchaseRequests.find(o=>o.buyer===buyer&&o.branch===branch&&o.id===id);
 if(!request||seller!==s.player)return {ok:false,reason:'request'};
 const result=sellKnowledge(s,seller,buyer,branch,id);
 if(result.ok)source.purchaseRequests.splice(source.purchaseRequests.indexOf(request),1);
 return result;
}
export function declineKnowledgePurchase(s,seller,buyer,branch,id){
 const source=development(s,seller),request=source?.purchaseRequests.find(o=>o.buyer===buyer&&o.branch===branch&&o.id===id);
 if(!request||seller!==s.player)return {ok:false,reason:'request'};
 source.purchaseRequests.splice(source.purchaseRequests.indexOf(request),1);return {ok:true};
}
export function acceptKnowledgeOffer(s,buyer,seller,branch,id){
 const recipient=development(s,buyer),offer=recipient?.offers.find(o=>o.seller===seller&&o.branch===branch&&o.id===id);
 if(!offer||buyer!==s.player)return {ok:false,reason:'offer'};
 const result=sellKnowledge(s,seller,buyer,branch,id);
 if(result.ok)recipient.offers.splice(recipient.offers.indexOf(offer),1);
 return result;
}
export function declineKnowledgeOffer(s,buyer,seller,branch,id){
 const recipient=development(s,buyer),offer=recipient?.offers.find(o=>o.seller===seller&&o.branch===branch&&o.id===id);
 if(!offer||buyer!==s.player)return {ok:false,reason:'offer'};
 recipient.offers.splice(recipient.offers.indexOf(offer),1);return {ok:true};
}
export function canFundKnowledgeExchange(s,a,b){
 return [a,b].every(id=>{
  const faction=s.factions[id];
  if(!s.grandMap||id===s.player)return faction.treasury>=8;
  const wartime=faction.stability<45&&s.wars.some(w=>w.includes(id));
  const reserve=wartime?knowledgeBuyerReserve(s,id):0;
  // A partner can initiate the exchange immediately after an emergency sale.
  // Protect operating losses through docking even when morale is still high.
  const months=fleetReturnMonths(s,id);
  const payroll=months?months*Math.max(0,-nationalBudget(s,id).projectedNet):0;
  return faction.treasury>=8+Math.max(reserve,payroll);
 });
}
export function exchangeKnowledge(s,a,b,offerBranch,offerId,wantBranch,wantId){
 initializeDevelopment(s);const ad=s.development[a],bd=s.development[b],ak=offerBranch==='material'?'knownMaterial':offerBranch==='idea'?'knownIdeas':null,bk=wantBranch==='material'?'knownMaterial':wantBranch==='idea'?'knownIdeas':null;
 if(b===s.player&&a!==s.player)return {ok:false,reason:'consent'};
 if(!ad||!bd||!ak||!bk||!ad[ak].includes(offerId)||!bd[bk].includes(wantId)||ad[bk].includes(wantId)||bd[ak].includes(offerId))return {ok:false,reason:'knowledge'};
 if(knowledgeInProgress(ad,wantBranch,wantId)||knowledgeInProgress(bd,offerBranch,offerId))return {ok:false,reason:'pending'};
 if(s.wars.some(w=>w.includes(a)&&w.includes(b)))return {ok:false,reason:'war'};
 if(!knowledgeCorridor(s,a,b))return {ok:false,reason:'access'};
 if((s.relations[[a,b].sort().join(':')]??0)<20)return {ok:false,reason:'relations'};
 if((strategicKnowledge.has(offerId)||strategicKnowledge.has(wantId))&&(s.relations[[a,b].sort().join(':')]??0)<30)return {ok:false,reason:'strategic'};
 if(!canFundKnowledgeExchange(s,a,b))return {ok:false,reason:'treasury'};
 s.factions[a].treasury-=8;s.factions[b].treasury-=8;
 ad.trade.push({seller:b,branch:wantBranch,id:wantId,remaining:3,method:'exchange'});
 bd.trade.push({seller:a,branch:offerBranch,id:offerId,remaining:3,method:'exchange'});
 return {ok:true,months:3,cost:8};
}
export function proposeKnowledgeExchange(s,partner,player,offerBranch,offerId,wantBranch,wantId){
 initializeDevelopment(s);
 if(player!==s.player||partner===player)return {ok:false,reason:'recipient'};
 const pd=s.development[partner],recipient=s.development[player],offerKey=offerBranch==='material'?'knownMaterial':offerBranch==='idea'?'knownIdeas':null,wantKey=wantBranch==='material'?'knownMaterial':wantBranch==='idea'?'knownIdeas':null;
 if(!pd||!recipient||!offerKey||!wantKey||!(offerBranch==='material'?MATERIALS:IDEAS).some(x=>x.id===offerId)||!(wantBranch==='material'?MATERIALS:IDEAS).some(x=>x.id===wantId)||!pd[offerKey].includes(offerId)||!recipient[wantKey].includes(wantId)||pd[wantKey].includes(wantId)||recipient[offerKey].includes(offerId)||knowledgeInProgress(pd,wantBranch,wantId)||knowledgeInProgress(recipient,offerBranch,offerId)||recipient.exchangeRequests.some(x=>x.partner===partner)||recipient.exchangeRequests.length>=3)return {ok:false,reason:'knowledge'};
 if(s.wars.some(w=>w.includes(partner)&&w.includes(player)))return {ok:false,reason:'war'};
 if(!knowledgeCorridor(s,partner,player))return {ok:false,reason:'access'};
 const relation=s.relations[[partner,player].sort().join(':')]??0;
 if(relation<20)return {ok:false,reason:'relations'};
 if((strategicKnowledge.has(offerId)||strategicKnowledge.has(wantId))&&relation<30)return {ok:false,reason:'strategic'};
 if(!canFundKnowledgeExchange(s,partner,player))return {ok:false,reason:'treasury'};
 recipient.exchangeRequests.push({partner,offerBranch,offerId,wantBranch,wantId,remaining:4});return {ok:true,months:4};
}
export function acceptKnowledgeExchange(s,player,partner,offerBranch,offerId,wantBranch,wantId){
 const recipient=development(s,player),request=recipient?.exchangeRequests.find(x=>x.partner===partner&&x.offerBranch===offerBranch&&x.offerId===offerId&&x.wantBranch===wantBranch&&x.wantId===wantId);
 if(!request||player!==s.player)return {ok:false,reason:'request'};
 const result=exchangeKnowledge(s,player,partner,wantBranch,wantId,offerBranch,offerId);
 if(result.ok)recipient.exchangeRequests.splice(recipient.exchangeRequests.indexOf(request),1);
 return result;
}
export function declineKnowledgeExchange(s,player,partner,offerBranch,offerId,wantBranch,wantId){
 const recipient=development(s,player),request=recipient?.exchangeRequests.find(x=>x.partner===partner&&x.offerBranch===offerBranch&&x.offerId===offerId&&x.wantBranch===wantBranch&&x.wantId===wantId);
 if(!request||player!==s.player)return {ok:false,reason:'request'};
 recipient.exchangeRequests.splice(recipient.exchangeRequests.indexOf(request),1);return {ok:true};
}
export function scholarVisitTopics(s,host,partner){
 initializeDevelopment(s);const hd=s.development[host],pd=s.development[partner];
 if(!hd||!pd)return [];
 return [...MATERIALS.map(item=>({branch:'material',item})),...IDEAS.map(item=>({branch:'idea',item}))].filter(({branch,item})=>{const key=branch==='material'?'knownMaterial':'knownIdeas';return !strategicKnowledge.has(item.id)&&pd[key].includes(item.id)&&!hd[key].includes(item.id)&&!hd.trade.some(t=>t.branch===branch&&t.id===item.id)&&!(hd.research?.branch===branch&&hd.research.id===item.id)&&item.prerequisites.every(id=>hd[key].includes(id))});
}
import {atWarWith,civilianRoute as scholarRoute} from './civilian-route.js';
export function scholarVisitCheck(s,host,partner,branch,id,ignoreRequest=false){
 initializeDevelopment(s);const hd=s.development[host],pd=s.development[partner],relation=s.relations[[host,partner].sort().join(':')]??0;
 if(!hd||!pd||host===partner||!s.regions.some(r=>r.owner===host)||!s.regions.some(r=>r.owner===partner)||s.wars.some(w=>w.includes(host)&&w.includes(partner)))return {ok:false,reason:'partner'};
 if(relation<20)return {ok:false,reason:'relations'};
 if(hd.visitingScholars.some(x=>x.partner===partner)||!ignoreRequest&&pd.scholarRequests.some(x=>x.host===host))return {ok:false,reason:'already invited'};
 const topics=scholarVisitTopics(s,host,partner),candidate=branch===undefined&&id===undefined?topics[0]:topics.find(topic=>topic.branch===branch&&topic.item.id===id);
 if(!candidate)return {ok:false,reason:'expertise'};
 const origin=s.regions.find(r=>r.owner===partner&&r.terrain==='urban')||s.regions.find(r=>r.owner===partner),destination=s.regions.find(r=>r.owner===host&&r.terrain==='urban')||s.regions.find(r=>r.owner===host);
 const route=scholarRoute(s,origin.id,destination.id,partner);if(!route)return {ok:false,reason:'access'};
 const travel=Math.max(2,Math.min(6,Math.ceil((route.length-1)/4)));
 if(s.factions[host].treasury<24)return {ok:false,reason:'treasury',travel};
 return {ok:true,branch:candidate.branch,id:candidate.item.id,travel,months:6,cost:24,origin:origin.id,destination:destination.id,route,requiresConsent:partner===s.player&&host!==s.player};
}
function beginScholarVisit(s,host,partner,check,acceptedBy){
 s.factions[host].treasury-=check.cost;s.factions[partner].treasury+=10;
 s.development[host].visitingScholars.push({partner,branch:check.branch,id:check.id,expertise:{branch:check.branch,id:check.id},origin:check.origin,destination:check.destination,route:check.route,currentRegion:check.origin,travelTotal:check.travel,travelRemaining:check.travel,remaining:check.months,sentYear:s.year,sentMonth:s.month,acceptedYear:s.year,acceptedMonth:s.month,acceptedBy});
 return {...check,accepted:true};
}
export function inviteForeignScholars(s,host,partner,branch,id){
 const check=scholarVisitCheck(s,host,partner,branch,id);if(!check.ok)return check;
 if(check.requiresConsent){s.development[partner].scholarRequests.push({host,branch:check.branch,id:check.id,remaining:12,sentYear:s.year,sentMonth:s.month});return {...check,pending:true}}
 const relation=s.relations[[host,partner].sort().join(':')]??0;
 if(relation<25||relation<40&&s.wars.some(w=>w.includes(partner)))return {ok:false,reason:'refused'};
 return beginScholarVisit(s,host,partner,check,'ai');
}
export function acceptScholarVisit(s,partner,host,branch,id){
 const d=development(s,partner),request=d?.scholarRequests.find(x=>x.host===host&&x.branch===branch&&x.id===id);
 if(partner!==s.player||!request)return {ok:false,reason:'request'};
 const check=scholarVisitCheck(s,host,partner,branch,id,true);if(!check.ok)return check;
 d.scholarRequests.splice(d.scholarRequests.indexOf(request),1);
 return beginScholarVisit(s,host,partner,check,'player');
}
export function declineScholarVisit(s,partner,host,branch,id){
 const d=development(s,partner),request=d?.scholarRequests.find(x=>x.host===host&&x.branch===branch&&x.id===id);
 if(partner!==s.player||!request)return {ok:false,reason:'request'};
 d.scholarRequests.splice(d.scholarRequests.indexOf(request),1);return {ok:true};
}
function agreementCandidate(s,seller,buyer,cycle=0){
 const source=s.development[seller],recipient=s.development[buyer];if(!source||!recipient)return null;
 for(const branch of cycle%2?['idea','material']:['material','idea']){
  const key=branch==='material'?'knownMaterial':'knownIdeas';
  const id=source[key].find(id=>!strategicKnowledge.has(id)&&!recipient[key].includes(id)&&!knowledgeInProgress(recipient,branch,id));
  if(id)return {branch,id};
 }
 return null;
}
export function knowledgeAgreementCheck(s,a,b){
 initializeDevelopment(s);
 if(a===b||!s.development[a]||!s.development[b]||!s.regions.some(r=>r.owner===a)||!s.regions.some(r=>r.owner===b))return {ok:false,reason:'partner'};
 if(s.knowledgeAgreements.some(x=>x.a===a&&x.b===b||x.a===b&&x.b===a))return {ok:false,reason:'existing'};
 if(s.wars.some(w=>w.includes(a)&&w.includes(b)))return {ok:false,reason:'war'};
 if(!knowledgeCorridor(s,a,b))return {ok:false,reason:'access'};
 if((s.relations[[a,b].sort().join(':')]??0)<45)return {ok:false,reason:'relations'};
 if(s.factions[a].treasury<20||s.factions[b].treasury<20)return {ok:false,reason:'treasury'};
 if(!agreementCandidate(s,a,b)||!agreementCandidate(s,b,a))return {ok:false,reason:'knowledge'};
 return {ok:true,cost:20,months:12};
}
export function proposeKnowledgeAgreement(s,partner,player){
 initializeDevelopment(s);
 if(player!==s.player||partner===player||partner==='rebels')return {ok:false,reason:'recipient'};
 const requests=s.development[player]?.agreementRequests;
 if(!requests||requests.some(x=>x.partner===partner)||requests.length>=3)return {ok:false,reason:'request'};
 const check=knowledgeAgreementCheck(s,partner,player);if(!check.ok)return check;
 s.development[player].agreementRequests.push({partner,sentYear:s.year,sentMonth:s.month,remaining:4});
 return {ok:true,cost:check.cost,months:check.months,offerMonths:4};
}
export function negotiateKnowledgeAgreement(s,a,b){
 if(a!==s.player&&b===s.player)return {ok:false,reason:'consent'};
 const check=knowledgeAgreementCheck(s,a,b);if(!check.ok)return check;
 s.factions[a].treasury-=20;s.factions[b].treasury-=20;
 s.knowledgeAgreements.push({a,b,remaining:12,next:3,cycle:0});
 if(a===s.player||b===s.player){const requests=s.development[s.player].agreementRequests;for(let i=requests.length-1;i>=0;i--)if(requests[i].partner===(a===s.player?b:a))requests.splice(i,1)}
 return check;
}
export function acceptKnowledgeAgreement(s,player,partner){
 const requests=development(s,player)?.agreementRequests;
 if(player!==s.player||!requests?.some(x=>x.partner===partner))return {ok:false,reason:'request'};
 return negotiateKnowledgeAgreement(s,player,partner);
}
export function declineKnowledgeAgreement(s,player,partner){
 const requests=development(s,player)?.agreementRequests,request=requests?.find(x=>x.partner===partner);
 if(player!==s.player||!request)return {ok:false,reason:'request'};
 requests.splice(requests.indexOf(request),1);return {ok:true};
}
export function cancelKnowledgeAgreement(s,a,b){
 initializeDevelopment(s);
 if(a!==s.player)return {ok:false,reason:'consent'};
 const agreement=s.knowledgeAgreements.find(x=>x.a===a&&x.b===b||x.a===b&&x.b===a);
 if(!agreement)return {ok:false,reason:'agreement'};
 s.knowledgeAgreements.splice(s.knowledgeAgreements.indexOf(agreement),1);return {ok:true};
}
export function materialProduction(s,owner){
 const natural={stone:0,timber:0,metal:0},structures={stone:0,timber:0,metal:0};
 for(const r of s.regions.filter(site=>site.owner===owner)){
  // Forest terrain and mapped timber resources are separate site attributes.
  // A timber-tagged hill must still supply wood even when its broad terrain
  // class is hills; forest sites keep their existing two-unit yield.
  if(r.terrain==='forest')natural.timber+=2;
  else if(r.resource==='timber')natural.timber++;
  if(r.terrain==='hills')natural.stone++;
  const effects=localBuildingEffects(r);
  for(const key of Object.keys(structures))structures[key]+=effects[key]||0;
 }
 // A faction can collect only a limited amount of unworked local material
 // each month. Paid quarries and mines add their full output above that limit.
 natural.stone=Math.min(4,natural.stone);
 natural.timber=Math.min(4,natural.timber);
 return {natural,structures,total:Object.fromEntries(Object.keys(natural).map(key=>[key,natural[key]+structures[key]]))};
}
export function advanceDevelopment(s,log=()=>{},onConstruction=()=>{}){
  initializeDevelopment(s);
  for(const [owner,d] of Object.entries(s.development)){
    const f=s.factions[owner];if(!f)continue;
    if(d.research&&--d.research.remaining<=0){const {branch,id,scholarPartner}=d.research,key=branch==='material'?'knownMaterial':'knownIdeas',newKnowledge=!d[key].includes(id);if(newKnowledge)d[key].push(id);if(newKnowledge&&branch==='idea'&&scholarPartner)d.foreignOrigins[id]=scholarPartner;d.research=null;if(newKnowledge&&owner===s.player){const name=(branch==='material'?MATERIALS:IDEAS).find(item=>item.id===id)?.name||[id,id];log(`Research completed: ${name[0]}.`,`研究完成：${name[1]}。`)}}
    if(d.adoption&&--d.adoption.remaining<=0){
      const {category,slot,ideaId,old}=d.adoption,idea=IDEAS.find(item=>item.id===ideaId),gate=idea?ideaLocalAdoptionGate(s,owner,idea):null;
      if(gate){
        d.adoption.remaining=1;
        if(d.adoption.pausedReason!==gate&&owner===s.player)log('National idea transition paused: local adoption requirements are no longer met.','国家理念过渡暂停：当地装配条件已不再满足。');
        d.adoption.pausedReason=gate;
      }else{
        d.slots[category][slot]=ideaId;d.adoption=null;
        if(owner===s.player){
          if(idea)log(`National idea ${idea.name[0]} is now in effect.`,`国家理念${idea.name[1]}现已生效。`);
          else{const name=IDEAS.find(item=>item.id===old)?.name||[category,category];log(`National idea ${name[0]} has been removed.`,`国家理念${name[1]}已移除。`)}
        }
      }
    }
    if(d.expansion&&--d.expansion.remaining<=0){d.slots[d.expansion.category].push(null);d.expansion=null}
    d.offers=d.offers.filter(offer=>--offer.remaining>0&&!d[offer.branch==='material'?'knownMaterial':'knownIdeas'].includes(offer.id)&&!knowledgeInProgress(d,offer.branch,offer.id));
    d.purchaseRequests=d.purchaseRequests.filter(request=>--request.remaining>0&&!s.wars.some(w=>w.includes(owner)&&w.includes(request.buyer))&&d[request.branch==='material'?'knownMaterial':'knownIdeas'].includes(request.id)&&!s.development[request.buyer]?.[request.branch==='material'?'knownMaterial':'knownIdeas'].includes(request.id)&&!knowledgeInProgress(s.development[request.buyer],request.branch,request.id));
    d.exchangeRequests=d.exchangeRequests.filter(request=>--request.remaining>0&&!s.wars.some(w=>w.includes(owner)&&w.includes(request.partner))&&d[request.wantBranch==='material'?'knownMaterial':'knownIdeas'].includes(request.wantId)&&!d[request.offerBranch==='material'?'knownMaterial':'knownIdeas'].includes(request.offerId)&&s.development[request.partner]?.[request.offerBranch==='material'?'knownMaterial':'knownIdeas'].includes(request.offerId)&&!s.development[request.partner]?.[request.wantBranch==='material'?'knownMaterial':'knownIdeas'].includes(request.wantId)&&!knowledgeInProgress(d,request.offerBranch,request.offerId)&&!knowledgeInProgress(s.development[request.partner],request.wantBranch,request.wantId));
    d.agreementRequests=d.agreementRequests.filter(request=>--request.remaining>0&&!s.wars.some(w=>w.includes(owner)&&w.includes(request.partner))&&(s.relations[[owner,request.partner].sort().join(':')]??0)>=20&&s.regions.some(r=>r.owner===owner)&&s.regions.some(r=>r.owner===request.partner)&&!s.knowledgeAgreements.some(a=>a.a===owner&&a.b===request.partner||a.a===request.partner&&a.b===owner));
    d.scholarRequests=d.scholarRequests.filter(request=>--request.remaining>0&&!atWarWith(s,owner,request.host)&&s.regions.some(r=>r.owner===owner)&&s.regions.some(r=>r.owner===request.host));
    for(const trade of [...d.trade]){
      const transit=knowledgeTransitStatus(s,owner,trade);
      if(transit!=='open'){
        if(trade.pausedReason!==transit&&owner===s.player)log(transit==='war'?'Foreign knowledge transfer paused by war.':'Foreign knowledge transfer paused: no civilian route.',transit==='war'?'战争使外国知识传递暂停。':'民间通行路线中断，外国知识传递暂停。');
        trade.pausedReason=transit;
        trade.blockedMonths=Math.min(KNOWLEDGE_BLOCKED_LIMIT,Math.max(0,Number.isInteger(trade.blockedMonths)?trade.blockedMonths:0)+1);
        if(trade.blockedMonths>=KNOWLEDGE_BLOCKED_LIMIT){
          d.trade.splice(d.trade.indexOf(trade),1);
          if(owner===s.player)log('Foreign knowledge transfer expired after a year without a passable route. The original payment is not returned.','外国知识传递因一年未能通行而失效，原付款不退还。');
        }
        continue;
      }
      if(trade.pausedReason&&owner===s.player)log('Foreign knowledge transfer resumed.','外国知识传递已恢复。');
      delete trade.pausedReason;
      delete trade.blockedMonths;
      if(--trade.remaining>0)continue;
      const key=trade.branch==='material'?'knownMaterial':'knownIdeas',newKnowledge=!d[key].includes(trade.id);
      if(newKnowledge)d[key].push(trade.id);
      if(newKnowledge&&trade.branch==='idea')d.foreignOrigins[trade.id]=trade.seller;
      d.trade.splice(d.trade.indexOf(trade),1);
      if(newKnowledge&&owner===s.player){const name=(trade.branch==='material'?MATERIALS:IDEAS).find(item=>item.id===trade.id)?.name||[trade.id,trade.id],seller=FACTIONS[trade.seller]?.short||[trade.seller,trade.seller];log(`Knowledge arrived from ${seller[0]}: ${name[0]}.`,`来自${seller[1]}的知识已传入：${name[1]}。`)}
    }
    for(const visit of [...d.visitingScholars]){
      if(atWarWith(s,owner,visit.partner)||!s.regions.some(r=>r.owner===owner)||!s.regions.some(r=>r.owner===visit.partner)||visit.destination&&s.regions.find(r=>r.id===visit.destination)?.owner!==owner){d.visitingScholars.splice(d.visitingScholars.indexOf(visit),1);continue}
      if(visit.travelRemaining>0){
        if(Array.isArray(visit.route)&&visit.route.length>1){
          const current=visit.currentRegion||visit.origin,position=Math.max(0,visit.route.indexOf(current));
          if(visit.route.slice(position+1).some(id=>{const ruler=s.regions.find(r=>r.id===id)?.owner;return ruler==='rebels'||atWarWith(s,visit.partner,ruler)})){
            const reroute=scholarRoute(s,current,visit.destination,visit.partner);
            if(!reroute){d.visitingScholars.splice(d.visitingScholars.indexOf(visit),1);if(owner===s.player)log('Foreign instruction was cancelled when the civilian route closed.','民间通行路线中断，外国技术指导取消。');continue}
            visit.route=reroute;visit.travelTotal=Math.max(visit.travelRemaining,Math.min(6,Math.ceil((reroute.length-1)/4)));
            visit.travelRemaining=visit.travelTotal;
          }
          visit.travelRemaining--;
          const total=visit.travelTotal||1,progress=Math.floor((total-visit.travelRemaining)*(visit.route.length-1)/total);
          visit.currentRegion=visit.route[Math.min(visit.route.length-1,progress)];
        }else visit.travelRemaining--;
        if(!visit.travelRemaining&&owner===s.player){const name=(visit.branch==='material'?MATERIALS:IDEAS).find(item=>item.id===visit.id)?.name||[visit.id,visit.id];log(`Scholars arrived to advise research on ${name[0]}.`,`外国学者抵达，将协助研究${name[1]}。`)}continue;
      }
      if(--visit.remaining<=0)d.visitingScholars.splice(d.visitingScholars.indexOf(visit),1);
    }
    const added=materialProduction(s,owner).total;
    for(const k of Object.keys(added))d.materials[k]=Math.min(100,d.materials[k]+added[k]);
    f.treasury-=Object.values(d.slots).reduce((n,slots)=>n+Math.max(0,slots.length-1)*IDEA_SLOT_ADMIN_UPKEEP,0)+taxReviewExpense(s,owner)+templeGuaranteeExpense(s,owner);
    const relationEffect=activeEffects(s,owner).relations||0;
    if(relationEffect&&s.month%3===0&&s.wars.some(w=>w.includes(owner)))for(const other of Object.keys(s.development).filter(id=>id!==owner&&!s.wars.some(w=>w.includes(owner)&&w.includes(id))&&!s.alliances.some(pair=>pair.includes(owner)&&pair.includes(id)))){
      const key=[owner,other].sort().join(':');s.relations[key]=Math.max(-100,Math.min(100,(s.relations[key]||0)+relationEffect));
    }
  }
  for(const r of s.regions){const c=r.construction;if(!c)continue;if(r.owner!==c.owner){r.construction=null;continue}if(--c.remaining<=0){r.buildings.push(c.buildingId);if(c.buildingId==='fort')r.fort++;if(c.buildingId==='monument'){r.monumentPatron=c.owner;if(c.inscription)(r.inscriptions||=[]).push({text:c.inscription,owner:c.owner,year:s.year,month:s.month})}if(c.owner===s.player){onConstruction(r.id,c.buildingId);const name=BUILDINGS.find(item=>item.id===c.buildingId)?.name||[c.buildingId,c.buildingId];log(`${name[0]} completed in ${r.name[0]}.`,`${r.name[1]}的${name[1]}建成。`)}r.construction=null}}
  for(const agreement of [...s.knowledgeAgreements]){
    const {a,b}=agreement;
    if(s.wars.some(w=>w.includes(a)&&w.includes(b))||(s.relations[[a,b].sort().join(':')]??0)<20||!s.regions.some(r=>r.owner===a)||!s.regions.some(r=>r.owner===b)){
      s.knowledgeAgreements.splice(s.knowledgeAgreements.indexOf(agreement),1);continue;
    }
    if(--agreement.next<=0){
      if(!knowledgeCorridor(s,a,b))agreement.next=1;
      else{
        for(const [seller,buyer] of [[a,b],[b,a]]){
          const candidate=agreementCandidate(s,seller,buyer,agreement.cycle);
          if(candidate)s.development[buyer].trade.push({seller,...candidate,remaining:2,method:'agreement'});
        }
        agreement.next=3;agreement.cycle++;
      }
    }
    if(--agreement.remaining<=0)s.knowledgeAgreements.splice(s.knowledgeAgreements.indexOf(agreement),1);
  }
}
export function mineMetalOutput(r){const population=r.population;return !Number.isFinite(population)?2:population>=6000?2:population>=3000?1:0}
export function grainMillFoodOutput(r,maxOutput=2){return Math.min(maxOutput,Math.max(0,Number(r.food)||0))}
export function localBuildingEffects(r){
 const out={};
 for(const id of r.buildings||[]){
  const b=BUILDINGS.find(x=>x.id===id);if(!b)continue;
  for(const [k,v] of Object.entries(b.effects)){
   if(id==='monument'&&k==='legitimacy'&&(r.monumentPatron||r.inscriptions?.at(-1)?.owner||r.owner)!==r.owner)continue;
   out[k]=k==='dryProtection'?Math.max(out[k]||0,v):(out[k]||0)+(id==='mine'&&k==='metal'?mineMetalOutput(r):id==='grain-mill'&&k==='food'?grainMillFoodOutput(r,v):v);
  }
  out.upkeep=(out.upkeep||0)+b.upkeep;
 }
 return out;
}

export const GRANARY_RESERVE_CAPACITY=24;
export const GRAIN_DEPOSIT_START=30,GRAIN_DEPOSIT_FLOOR=25,GRAIN_DEPOSIT_PER_STORE=2,GRAIN_RELEASE_PER_STORE=4;
export const grainStorageCapacity=site=>Math.max(0,localBuildingEffects(site).localFoodCapacity||0);
const storedGrain=site=>Math.max(0,Math.min(grainStorageCapacity(site),Math.floor(Number(site.grainReserve)||0)));
// National grain transfers need an owned land route to a town, port or home
// command. A stocked rural store can feed its local army, but cannot create a
// new route for treasury grain through enemy-controlled land.
export function grainTransferAccess(s,owner){
 const owned=new Set(s.regions.filter(r=>r.owner===owner).map(r=>r.id));
 if(!s.grandMap)return owned;
 const access=new Set(s.regions.filter(r=>owned.has(r.id)&&(r.terrain==='urban'||r.port||r.id===owner)).map(r=>r.id));
 const neighbors=new Map([...owned].map(id=>[id,[]]));
 for(const [from,to,kind] of GRAND_ROUTES)if(kind!=='sea'&&owned.has(from)&&owned.has(to)){neighbors.get(from).push(to);neighbors.get(to).push(from)}
 const queue=[...access];
 for(let i=0;i<queue.length;i++)for(const next of neighbors.get(queue[i])||[])if(!access.has(next)){access.add(next);queue.push(next)}
 return access;
}
// Transfer actual state food into a provincial store; no food is created by storage.
export function settleGranaryReserves(s,owner){
 const treasury=s.factions[owner],access=grainTransferAccess(s,owner),stores=s.regions.filter(r=>r.owner===owner&&access.has(r.id)&&grainStorageCapacity(r)>0);
 if(!treasury||!stores.length)return 0;
 let transferred=0;
 if(treasury.food<0){
  for(const site of stores){const reserve=storedGrain(site),amount=Math.min(GRAIN_RELEASE_PER_STORE,reserve,-treasury.food);site.grainReserve=reserve-amount;treasury.food+=amount;transferred+=amount;if(treasury.food>=0)break}
 }else if(treasury.food>GRAIN_DEPOSIT_START){
  // Stock less-full stores first. A military depot wins a tie, so building a
  // forward depot does not leave it empty behind old rear-area granaries.
  const priority=stores.slice().sort((a,b)=>storedGrain(a)/grainStorageCapacity(a)-storedGrain(b)/grainStorageCapacity(b)||Number(b.buildings.includes('supply-depot'))-Number(a.buildings.includes('supply-depot')));
  for(const site of priority){const reserve=storedGrain(site),amount=Math.min(GRAIN_DEPOSIT_PER_STORE,grainStorageCapacity(site)-reserve,Math.max(0,treasury.food-GRAIN_DEPOSIT_FLOOR));site.grainReserve=reserve+amount;treasury.food-=amount;transferred+=amount;if(treasury.food<=GRAIN_DEPOSIT_FLOOR)break}
 }
 return transferred;
}
// Record where armies actually drew supply before this month's movement and
// fighting. Otherwise a force could eat at a store and march away for free.
export function isolatedGrainDemands(s){
 if(!s.grandMap)return [];
 const access=new Map(),demands=[];
 for(const site of s.regions){
  if(!site.buildings?.some(id=>id==='granary'||id==='supply-depot')||storedGrain(site)<=0)continue;
  const units=s.armies.filter(a=>a.owner===site.owner&&a.region===site.id&&a.men>0&&!a.move?.sea);
  if(!units.length)continue;
  if(!access.has(site.owner))access.set(site.owner,grainTransferAccess(s,site.owner));
  if(access.get(site.owner).has(site.id))continue;
  const needed=Math.max(1,Math.ceil(units.reduce((men,a)=>men+a.men,0)/3000));
  demands.push({regionId:site.id,owner:site.owner,needed});
 }
 return demands;
}
// This is a local logistics cost in addition to the normal national upkeep.
export function consumeIsolatedGrain(s,demands=isolatedGrainDemands(s)){
 const draws=[];
 for(const {regionId,owner,needed} of demands){
  const site=s.regions.find(r=>r.id===regionId);
  if(!site)continue;
  const used=Math.min(storedGrain(site),needed);
  if(!used)continue;
  site.grainReserve-=used;
  draws.push({regionId,owner,used,remaining:site.grainReserve});
 }
 return draws;
}
// Older saves counted all 45 granary spaces in the national pool. Move only
// the excess above the new national limit into owned stores, exactly once.
export function migrateGranaryReserves(s,nationalCapacity){
 if(s.granaryReservesVersion===1)return;
 for(const [owner,faction] of Object.entries(s.factions||{})){
  let overflow=Math.max(0,Math.floor(faction.food-(nationalCapacity(s,owner)||0)));
  for(const site of s.regions.filter(r=>r.owner===owner&&r.buildings?.includes('granary'))){
   const reserve=storedGrain(site),amount=Math.min(overflow,GRANARY_RESERVE_CAPACITY-reserve);
   site.grainReserve=reserve+amount;faction.food-=amount;overflow-=amount;
   if(!overflow)break;
  }
 }
 s.granaryReservesVersion=1;
}
export const developmentCatalogIds={ideas:ids(IDEAS),materials:ids(MATERIALS),buildings:ids(BUILDINGS)};
