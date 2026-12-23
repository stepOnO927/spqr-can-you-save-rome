import {SOUTHERN_COURTS,SOUTHERN_ROAD} from './southern-route.js';

export const REGIONS = [
  {id:'gaul',name:['Further Gaul','远高卢'],x:282,y:145,terrain:'forest',food:4,tax:3,supply:10,loyalty:75,owner:'caesar',fort:0,city:'Alesia'},
  {id:'narbo',name:['Narbonensis','纳博讷高卢'],x:407,y:251,terrain:'hills',food:4,tax:4,supply:10,loyalty:78,owner:'caesar',fort:0,city:'Narbo'},
  {id:'cisalpine',name:['Cisalpine Gaul','山南高卢'],x:548,y:223,terrain:'plain',food:5,tax:5,supply:14,loyalty:82,owner:'caesar',fort:0,city:'Ravenna'},
  {id:'hispaniaN',name:['Hispania Citerior','近西班牙'],x:175,y:329,terrain:'hills',food:5,tax:4,supply:11,loyalty:70,owner:'senate',fort:1,city:'Tarraco'},
  {id:'hispaniaS',name:['Hispania Ulterior','远西班牙'],x:185,y:437,terrain:'hills',food:5,tax:4,supply:10,loyalty:68,owner:'senate',fort:0,city:'Corduba'},
  {id:'italiaN',name:['Northern Italy','意大利北部'],x:588,y:309,terrain:'plain',food:4,tax:5,supply:10,loyalty:67,owner:'senate',fort:0,city:'Ariminum'},
  // Gameplay theater anchored at Asculum; its historical borders are not mapped.
  {id:'picenum',name:['Picenum','皮凯努姆'],x:622,y:355,terrain:'hills',food:2,tax:1,supply:5,loyalty:67,owner:'senate',fort:0,city:'Asculum Picenum',historicalSource:'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Caesar/Civil_Wars/1A%2A.html',historicalConfidence:'attested_region_unmapped_boundary'},
  {id:'roma',name:['Latium','拉丁姆'],x:605,y:389,terrain:'urban',food:5,tax:9,supply:17,loyalty:63,owner:'senate',fort:1,city:'Roma'},
  {id:'italiaS',name:['Southern Italy','意大利南部'],x:650,y:471,terrain:'hills',food:5,tax:5,supply:13,loyalty:66,owner:'senate',fort:0,city:'Brundisium'},
  {id:'sicilia',name:['Sicilia','西西里'],x:603,y:551,terrain:'plain',food:7,tax:4,supply:12,loyalty:65,owner:'senate',fort:0,city:'Syracuse'},
  {id:'africa',name:['Africa','阿非利加'],x:468,y:585,terrain:'plain',food:8,tax:5,supply:12,loyalty:70,owner:'senate',fort:0,city:'Utica'},
  {id:'illyricum',name:['Illyricum','伊利里库姆'],x:732,y:304,terrain:'hills',food:4,tax:3,supply:10,loyalty:67,owner:'senate',fort:0,city:'Salona'},
  {id:'epirus',name:['Epirus','伊庇鲁斯'],x:779,y:400,terrain:'hills',food:4,tax:4,supply:11,loyalty:72,owner:'senate',fort:0,city:'Dyrrhachium'},
  {id:'achaia',name:['Achaia','亚该亚'],x:849,y:493,terrain:'hills',food:4,tax:5,supply:11,loyalty:72,owner:'senate',fort:0,city:'Athenae'},
  {id:'anatolia',name:['Asia Minor','小亚细亚'],x:963,y:337,terrain:'hills',food:6,tax:7,supply:13,loyalty:69,owner:'senate',fort:0,city:'Ephesus'},
  {id:'syria',name:['Syria','叙利亚'],x:1089,y:456,terrain:'desert',food:4,tax:6,supply:9,loyalty:65,owner:'senate',fort:0,city:'Antioch'},
  {id:'egypt',name:['Alexandrian theater','亚历山大战区'],x:998,y:590,terrain:'desert',food:6,tax:5,supply:14,loyalty:77,owner:'egypt',fort:1,city:'Alexandria'},
  {id:'egyptUpper',name:['Upper Egyptian theater','上埃及战区'],x:1044,y:631,terrain:'desert',food:3,tax:3,supply:9,loyalty:77,owner:'egypt',fort:0,city:'Thebes'},
  {id:'numidia',name:['Numidia','努米底亚'],x:344,y:570,terrain:'plain',food:5,tax:4,supply:11,loyalty:72,owner:'numidia',fort:0,city:'Cirta'},
  {id:'mauretania',name:['Mauretania','毛里塔尼亚'],x:218,y:565,terrain:'hills',food:4,tax:3,supply:10,loyalty:70,owner:'mauretania',fort:0,city:'Iol'},
  {id:'armenia',name:['Armenia','亚美尼亚'],x:1085,y:250,terrain:'hills',food:4,tax:4,supply:10,loyalty:70,owner:'armenia',fort:1,city:'Artaxata'},
  {id:'parthia',name:['Mesopotamian theater','美索不达米亚战区'],x:1152,y:380,terrain:'desert',food:3,tax:4,supply:11,loyalty:70,owner:'parthia',fort:0,city:'Seleucia'},
  {id:'media',name:['Median theater','米底亚战区'],x:1180,y:329,terrain:'hills',food:2,tax:2,supply:9,loyalty:70,owner:'parthia',fort:0,city:'Ecbatana'},
  {id:'galatia',name:['Western Galatia','加拉太西部'],x:970,y:290,terrain:'hills',food:4,tax:3,supply:10,loyalty:70,owner:'galatia',fort:0,city:'Gordion area'},
  {id:'bosporus',name:['Cimmerian Bosporus','辛梅里安博斯普鲁斯'],x:1060,y:155,terrain:'plain',food:4,tax:4,supply:10,loyalty:70,owner:'bosporus',fort:0,city:'Panticapaeum'},
  // Operational anchors within one historical outline. Subsistence covers local upkeep.
  {id:'hecatompylos',name:['Hecatompylos','百门城'],x:1220,y:345,terrain:'hills',food:2,tax:0,supply:6,loyalty:70,owner:'parthia',fort:0,city:'Hecatompylos'},
  {id:'aria',name:['Aria · Herat','阿里亚 · 赫拉特'],x:1280,y:380,terrain:'desert',food:2,tax:0,supply:8,loyalty:70,owner:'parthia',fort:0,city:'Herat'},
  {id:'merv',name:['Margiana · Merv','马尔吉亚纳 · 木鹿'],x:1280,y:300,terrain:'desert',food:2,tax:0,supply:5,loyalty:70,owner:'parthia',fort:0,city:'Merv'},
  // Simulated economic theaters, not reconstructed Han administrative borders.
  {id:'hanGuanzhong',name:['Guanzhong core','关中核心区'],x:1400,y:315,terrain:'plain',food:13,tax:10,supply:24,loyalty:82,owner:'han',fort:2,city:'Chang’an'},
  {id:'hanHenan',name:['Henan heartland','河南腹地'],x:1460,y:330,terrain:'plain',food:12,tax:9,supply:22,loyalty:78,owner:'han',fort:1,city:'Luoyang'},
  {id:'hanShu',name:['Shu basin','蜀地盆地'],x:1390,y:405,terrain:'hills',food:11,tax:7,supply:18,loyalty:76,owner:'han',fort:1,city:'Chengdu'},
  {id:'hanHexi',name:['Hexi corridor','河西走廊'],x:1330,y:300,terrain:'desert',food:4,tax:3,supply:12,loyalty:70,owner:'han',fort:2,city:'Dunhuang'},
  // An independent oasis realm under Han influence, not a Han province.
  ...SOUTHERN_COURTS.map(c=>({id:c.seat,name:c.city,x:Math.round((c.point[0]+12)*1200/62),y:Math.round((55-c.point[1])*650/31),terrain:c.terrain,food:c.food,tax:c.tax,supply:c.supply,loyalty:70,owner:c.id,fort:0,city:c.city[0],eurasia:true})),
  {id:'shanshanOasis',name:['Shanshan oasis realm','鄯善绿洲王国'],x:1260,y:310,terrain:'desert',food:2,tax:2,supply:5,loyalty:68,owner:'shanshan',fort:1,city:'Shanshan oasis'}
];

// Sea routes require transport and take longer. All others represent adjoining land theaters.
export const ROUTES = [
  ...SOUTHERN_ROAD.slice(1).map((to,i)=>[SOUTHERN_ROAD[i],to,[1,4,5].includes(i)?'frontier':'land']),
  ['gaul','narbo'],['narbo','cisalpine'],['narbo','hispaniaN'],['hispaniaN','hispaniaS'],
  ['cisalpine','italiaN'],['italiaN','roma'],['italiaN','picenum'],['picenum','roma'],['roma','italiaS'],['italiaS','illyricum','sea'],
  ['illyricum','epirus'],['epirus','achaia'],['anatolia','syria'],['syria','egypt'],['egypt','egyptUpper'],['parthia','media'],
  ['media','hecatompylos'],['hecatompylos','aria'],['aria','merv'],
  ['italiaS','sicilia','sea'],['sicilia','africa','sea'],['africa','hispaniaS','sea'],
  ['achaia','anatolia','sea'],['italiaS','epirus','sea'],['africa','numidia'],['numidia','mauretania'],['mauretania','hispaniaS','sea'],['anatolia','armenia'],['armenia','parthia'],['parthia','syria'],['anatolia','galatia'],['galatia','armenia'],['anatolia','bosporus','sea'],
  ['hanGuanzhong','hanHenan'],['hanGuanzhong','hanShu'],['hanGuanzhong','hanHexi'],['hanHexi','shanshanOasis','frontier']
];

export const FACTIONS = {
  caesar:{name:['Caesarian command','凯撒派军队'],short:['Caesar','凯撒'],color:'#a74737',ruler:['Gaius Julius Caesar','盖乌斯·尤利乌斯·凯撒']},
  senate:{name:['Senate and Pompeian command','元老院与庞培派军队'],short:['Senate','元老院'],color:'#c1a576',ruler:['Gnaeus Pompeius Magnus','格奈乌斯·庞培·马格努斯']},
  egypt:{name:['Ptolemaic Egypt','托勒密埃及'],short:['Egypt','埃及'],color:'#8ca490',ruler:['Cleopatra VII and Ptolemy XIII','克娄巴特拉七世与托勒密十三世']},
  numidia:{name:['Kingdom of Numidia','努米底亚王国'],short:['Numidia','努米底亚'],color:'#ad8e51',ruler:['Juba I','朱巴一世']},
  mauretania:{name:['Mauretanian kingdoms','毛里塔尼亚诸王国'],short:['Mauretania','毛里塔尼亚'],color:'#849063',ruler:['Bocchus II and Bogud','博库斯二世与博古德']},
  armenia:{name:['Kingdom of Armenia','亚美尼亚王国'],short:['Armenia','亚美尼亚'],color:'#967d91',ruler:['Artavasdes II','阿尔塔瓦兹德二世']},
  parthia:{name:['Parthian Empire','帕提亚帝国'],short:['Parthia','帕提亚'],color:'#b28560',ruler:['Orodes II','奥罗德二世']},
  egypt_claimant:{name:['Egyptian claimant command','埃及竞争者军队'],short:['Egyptian claimant','埃及竞争者'],color:'#b49052',ruler:['Contested leadership','争议中的领袖']},
  parthia_claimant:{name:['Parthian claimant command','帕提亚竞争者军队'],short:['Parthian claimant','帕提亚竞争者'],color:'#a26d57',ruler:['Contested leadership','争议中的领袖']},
  caesar_claimant:{name:['Rival Roman imperial court','罗马帝国竞争宫廷'],short:['Rival court','竞争宫廷'],color:'#9a5e52',ruler:['Contested imperial authority','争议中的帝国权威']},
  senate_claimant:{name:['Rival Roman imperial court','罗马帝国竞争宫廷'],short:['Rival court','竞争宫廷'],color:'#a78765',ruler:['Contested imperial authority','争议中的帝国权威']},
  galatia:{name:['Deiotarus’ Galatian realm','代奥塔鲁斯的加拉太领地'],short:['Galatia','加拉太'],color:'#7c8760',ruler:['Deiotarus','代奥塔鲁斯']},
  bosporus:{name:['Bosporan Kingdom','博斯普鲁斯王国'],short:['Bosporus','博斯普鲁斯'],color:'#8b7270',ruler:['Pharnaces II','法尔纳刻斯二世']},
  han:{name:['Western Han Empire','西汉帝国'],short:['Han','汉'],color:'#8c6444',ruler:['Emperor Xuan (Liu Xun)','汉宣帝（刘询）']},
  ...Object.fromEntries(SOUTHERN_COURTS.map(c=>[c.id,{name:c.name,short:c.name,color:c.color,ruler:['Local ruler','当地统治者']}])),
  shanshan:{name:['Shanshan oasis kingdom','鄯善绿洲王国'],short:['Shanshan','鄯善'],color:'#8a8060',ruler:['Unnamed local ruler','未具名当地君主']},
  rebels:{name:['Provincial rebels','行省叛军'],short:['Rebels','叛军'],color:'#8a7365',ruler:['Local leaders','地方首领']}
};

export const INITIAL_ARMIES = [
  {id:'xiii',name:['Legio XIII','第十三军团'],owner:'caesar',region:'cisalpine',men:7200,morale:82,skill:4,experience:3,commander:['Julius Caesar','尤利乌斯·凯撒']},
  {id:'viii',name:['Gallic veterans','高卢老兵'],owner:'caesar',region:'narbo',men:5400,morale:77,skill:2,experience:2,commander:['Unnamed legate','未具名副将']},
  {id:'italy',name:['Italian levies','意大利征召军'],owner:'senate',region:'italiaN',men:5200,morale:62,skill:2,experience:1,commander:['Unnamed officer','未具名军官']},
  {id:'pompey',name:['Pompeian field army','庞培野战军'],owner:'senate',region:'roma',men:8800,morale:75,skill:4,experience:2,commander:['Pompey','庞培']},
  {id:'spain',name:['Hispanian legions','西班牙军团'],owner:'senate',region:'hispaniaN',men:6700,morale:68,skill:2,experience:2,commander:['Unnamed officer','未具名军官']},
  {id:'egyptguard',name:['Royal guard','王室卫队'],owner:'egypt',region:'egypt',men:4700,morale:66,skill:2,experience:1,commander:['Unnamed officer','未具名军官']},
  ...['numidia','mauretania','armenia','parthia','galatia','bosporus'].map(id=>({id:id+'army',name:['Royal forces','王国军队'],owner:id,region:id,men:4200,morale:65,skill:2,experience:1,commander:['Unnamed officer','未具名军官']})),
  {id:'hanCapitalGuard',name:['Capital Guard','京师卫军'],owner:'han',region:'hanGuanzhong',men:8500,morale:78,skill:3,experience:2,commander:['Capital Commandant','京师都尉']},
  {id:'hanHexiGarrison',name:['Hexi Garrison','河西戍军'],owner:'han',region:'hanHexi',men:6800,morale:73,skill:3,experience:2,commander:['Frontier Commandant','边郡都尉']},
  {id:'hanEasternReserve',name:['Eastern Reserve','东部预备军'],owner:'han',region:'hanHenan',men:6200,morale:71,skill:2,experience:1,commander:['Regional Commandant','郡都尉']},
  ...SOUTHERN_COURTS.map(c=>({id:c.id+'Guard',owner:c.id,region:c.seat,name:[c.city[0]+' guard',c.city[1]+'守军'],men:c.guard,morale:64,skill:2,experience:1,commander:['Local officer','当地军官'],eurasia:true})),
  {id:'shanshanGuard',name:['Oasis guard','绿洲卫队'],owner:'shanshan',region:'shanshanOasis',men:2500,morale:66,skill:2,experience:1,commander:['Oasis commandant','绿洲都尉']}
];

export const SOURCES = [
  {title:'Han Shu · Biographies of the Western Regions (Shanshan)',url:'https://ctext.org/han-shu/xi-yu-zhuan-shang/ens'},
  {title:'Džino · Caesar and the construction of Illyricum',url:'https://www.cambridge.org/core/books/abs/illyricum-in-roman-politics-229-bcad-68/construction-of-illyricum-caesar-in-illyricum-and-the-civil-wars-5944-bc/8C06B68D9FE789689625316A7B7A4E5B'},
  {title:'Šačić Beća · Origins and division of Illyricum',url:'https://hrcak.srce.hr/file/443309'},
  {title:'Archaeological Museum Split · Salona and the Civil War',url:'https://www.armus.hr/en/collections/roman-provincial-collection'},
  {title:'Pleiades · Rubico and uncertainty of its modern location',url:'https://pleiades.stoa.org/indexes-old/river/late-antique?b_start%3Aint=360'},
  {title:'Castulo and the Republican provinces of Hispania',url:'https://www.mdpi.com/2071-1050/14/18/11581'},
  {title:'Natural Earth · Public domain geographic data',url:'https://www.naturalearthdata.com/about/terms-of-use/'},
  {title:'Seshat · Cliopatria historical polity dataset (CC BY 4.0)',url:'https://github.com/Seshat-Global-History-Databank/cliopatria'},
  {title:'Ancient World Mapping Center · Roman extent c. 60 BCE (ODbL 1.0)',url:'https://github.com/AWMC/geodata/tree/master/Cultural-Data/political_shading/roman_empire_bce_60'},
  {title:'University of Birmingham · The Late Republic in 5 Timelines',url:'https://www.birmingham.ac.uk/Documents/college-artslaw/caha/classroom/The-Late-Republic-in-5-timelines-teacher-guide-and-notes.pdf'},
  {title:'Macquarie University · Crossing the Rubicon',url:'https://www.mq.edu.au/faculty-of-arts/schools/school-of-humanities/our-research/australian-centre-for-ancient-numismatic-studies/digital-exhibitions/the-coinage-of-julius-caesar/the-civil-wars/crossing-the-rubicon-the-coins-of-49-bc'},
  {title:'World History Encyclopedia · Pompey',url:'https://www.worldhistory.org/pompey/'},
  {title:'World History Encyclopedia · Julius Caesar',url:'https://www.worldhistory.org/Julius_Caesar/'},
  {title:'University of Warwick · Juba and North Africa',url:'https://warwick.ac.uk/fac/arts/classics/intranets/students/modules/africa/handouts/lecture_week_7_-_sallust_and_livy.pdf'},
  {title:'Encyclopaedia Iranica · Orodes II',url:'https://www.iranicaonline.org/articles/orodes-ii/'},
  {title:'Armenian Numismatic Research · Artavasdes II',url:'https://armnumres.org/collections/show/91'}
];

// Split the former Median levy between the four commands. Conquest
// transfers a share, while redrawing the map creates no extra recruits.
const easternLevy=new Map([['media',80],['hecatompylos',30],['aria',35],['merv',25]]);
export const regionalManpower=owned=>owned.reduce((sum,r)=>sum+(easternLevy.get(r.id)??170),0);
