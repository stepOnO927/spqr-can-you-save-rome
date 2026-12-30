// These are fictional, approximate gameplay sites. Their points and names do
// not assert that an autonomous polity existed there in 49 BCE.
export const LOCAL_GENERATION_BANDS=Object.freeze({
 travel:{count:[1,2],population:.72,militia:[.06,.09],wealth:.7,skill:[1,1]},
 beginner:{count:[3,4],population:.86,militia:[.07,.11],wealth:.85,skill:[1,2]},
 standard:{count:[5,6],population:1,militia:[.09,.14],wealth:1,skill:[2,3]},
 hard:{count:[7,8],population:1.25,militia:[.11,.17],wealth:1.25,skill:[3,4]},
 expert:{count:[9,10],population:1.5,militia:[.14,.2],wealth:1.5,skill:[4,5]}
});

export const NOMADIC_GENERATION_BANDS=Object.freeze({travel:[0,0],beginner:[0,1],standard:[1,1],hard:[1,2],expert:[2,2]});
export const VILLAGE_GENERATION_BANDS=Object.freeze({travel:[0,1],beginner:[1,2],standard:[2,3],hard:[3,4],expert:[4,5]});
// Two possible rural dependencies per city. A fixed draw for each slot keeps
// an existing village present when a campaign uses a harder difficulty.
export const CITY_HINTERLAND_CHANCES=Object.freeze({travel:[.15,0],beginner:[.35,0],standard:[.6,.15],hard:[.8,.4],expert:[1,.7]});
// The commandery lists are geographic anchors. Their census figures belong
// to a later period and are not opening population estimates for 49 BCE.
// Strabo wrote after the scenario opens. The passages supply regional
// context only. Neither a polity nor a seasonal itinerary is attested here.
// The references do not enter the draw, population, ownership or road graph.
function regionalNote(kind,section,en,zh){
 const limits={
  court:['This fictional polity and its approximate location are generated for this campaign.','本局政权为架空设定，位置仅为示意。'],
  household:['This household is fictional. Its personal control is not a recognized sovereign border.','本局豪强及部曲为架空设定，个人控制范围不代表获承认的主权边界。'],
  village:['Fictional village generated for this campaign. Its location is approximate.','本村、村民及示意位置均为架空设定。'],
  camp:['The herders, seasonal camps and itinerary are fictional.','牧群、季节营地与迁徙路线均为架空设定。']
 }[kind];
 return {contextSource:'https://topostext.org/work/144',geographicContext:[
  `${en} (Strabo, Geography ${section}.) ${limits[0]}`,
  `${zh}（斯特拉波《地理志》${section}）${limits[1]}`]};
}

const HAN_GEOGRAPHY='https://zh.wikisource.org/wiki/漢書/卷028';
export const INDEPENDENT_VILLAGE_SITES=Object.freeze([
 {theater:'hispaniaN',...regionalNote('village','3.4.12','Rivers crossed the rough country of Celtiberia, with the Berones to the north.','河流穿过崎岖的凯尔特伊比利亚地区，北面生活着贝罗内斯人。'),coordinates:[-3.7,42.3]},
 {theater:'hispaniaS',...regionalNote('village','3.2.6','Grain, oil and wine were exported from Turdetania.','图尔德塔尼亚曾向外输出谷物、橄榄油和葡萄酒。'),coordinates:[-4.7,37.2]},
 {theater:'gaul',...regionalNote('village','4.2.2','Strabo lists the Bituriges Cubi among the peoples between the Garonne and the Loire.','斯特拉波将比图里格斯人列在加龙河与卢瓦尔河之间的诸族中。'),coordinates:[1.4,47.1]},
 {theater:'illyricum',...regionalNote('village','7.5.5','Strabo distinguishes the port of Salona from the many other Dalmatian settlements.','斯特拉波将萨洛纳港与达尔马提亚的众多聚落分别记述。'),coordinates:[17.8,44.2]},
 {theater:'epirus',...regionalNote('village','7.7.11','The sanctuary of Dodona and Mount Tomarus were landmarks of inland Epirus.','多多纳圣地和托马罗斯山是伊庇鲁斯内陆的地标。'),coordinates:[20.5,39.6]},
 {theater:'achaia',...regionalNote('village','8.2.2','The northern Peloponnese faces the Gulf of Corinth, with Sicyon and Corinth to the east.','伯罗奔尼撒北岸面向科林斯湾，东面有西库翁和科林斯。'),coordinates:[22.5,38.0]},
 {theater:'anatolia',...regionalNote('village','12.6.5','Cremna and Sagalassus are two landmarks of the Pisidian uplands.','克雷姆纳和萨伽拉索斯是皮西迪亚高地的两处地标。'),coordinates:[30.0,38.0]},
 {theater:'galatia',...regionalNote('village','12.5.2','Pessinus and Ancyra appear in the account of the Galatian interior.','加拉太内陆的记载中提到了佩西努斯与安居拉。'),coordinates:[31.4,39.1]},
 {theater:'syria',...regionalNote('village','16.2.7','The Orontes flows through the district of Apameia toward Antioch.','奥龙特斯河经阿帕米亚一带流向安条克。'),coordinates:[36.0,34.5]},
 {theater:'numidia',...regionalNote('village','17.3.9','Inland North Africa includes inhabited mountain districts as well as arid stretches.','北非内陆兼有居民聚居的山地和干旱地带。'),coordinates:[6.4,35.0],pastoral:true},
 {theater:'egyptUpper',...regionalNote('village','17.1.42','A canal linked the area of Abydos to the Nile near the desert margin.','尼罗河的一条运河通往靠近沙漠边缘的阿拜多斯一带。'),coordinates:[31.5,26.0]},
 {theater:'media',...regionalNote('village','11.13.1','Ecbatana was a royal center of Greater Media.','埃克巴坦那曾是大米底亚的王都。'),coordinates:[48.5,35.0],pastoral:true},
 {theater:'hanGuanzhong',coordinates:[109.24,34.39],contextSource:HAN_GEOGRAPHY,
  geographicContext:['The Hanshu geography lists Chang’an and Xinfeng in Jingzhao. This fictional farming village in the Wei valley has an approximate location and a simulated harvest.','《汉书·地理志》在京兆尹下列有长安、新丰。此处渭河谷地村落为本局架空模拟，点位和收成均为游戏设定。']},
 {theater:'hanHenan',coordinates:[112.91,34.67],contextSource:HAN_GEOGRAPHY,
  geographicContext:['The Hanshu geography lists Luoyang and Yanshi in Henan. The village, its position in the Luo valley and its grain supply are fictional.','《汉书·地理志》在河南郡下列有雒阳、偃师。此处洛水谷地村落为本局架空模拟，点位及粮食储量均为游戏设定。']},
 {theater:'hanShu',coordinates:[103.88,30.68],contextSource:HAN_GEOGRAPHY,
  geographicContext:['The Hanshu geography lists Chengdu and Pi in Shu. This fictional farming community on the Chengdu plain has an approximate location and simulated fields.','《汉书·地理志》在蜀郡下列有成都、郫。此处成都平原村落为本局架空模拟，点位和农田均为游戏设定。']},
 {theater:'hanHexi',coordinates:[94.52,40.08],
  geographicContext:['The Han frontier gates near Dunhuang controlled caravan traffic. This fictional village is an approximate gameplay location in the oasis.','汉代敦煌附近的关塞管理商旅通行。本村为游戏生成的架空聚落，点位仅示意绿洲位置。'],
  contextSource:'https://idp.bl.uk/learn/dunhuang/dunhuang-articles/introducing-dunhuang/a-timeline-of-dunhuang/'},
 {theater:'shanshanOasis',coordinates:[88.21,39.04],pastoral:true,
  geographicContext:['In sandy parts of Shanshan, herders traded for grain from farming oases. This fictional community and its herds are generated for this campaign. Its point is approximate.','鄯善沙地的牧民向农耕绿洲换取谷物。本村及牧群均为本局架空模拟，点位仅供示意。'],
  contextSource:'https://en.unesco.org/silkroad/sites/default/files/knowledge-bank-article/vol_II%20silk%20road_the%20wester%20regions%20under%20the%20hsiung-nu%20and%20the%20han.pdf#page=4'}
]);
export const NOMADIC_RANGES=Object.freeze([
 {id:'western-pasture',...regionalNote('camp','17.3.9','North Africa has fertile coastal lands and drier inland districts.','北非沿海多沃土，内陆也有较为干旱的地区。'),camps:[{theater:'numidia',coordinates:[6.5,34.2]},{theater:'mauretania',coordinates:[2.1,35.0]}]},
 {id:'nile-fringe',...regionalNote('camp','17.1.37, 42','The canal and lake districts of the Nile contrast with the desert routes to the oases.','尼罗河沿岸的湖渠地带与通往绿洲的沙漠道路地貌迥异。'),camps:[{theater:'egypt',coordinates:[29.5,28.5]},{theater:'egyptUpper',coordinates:[32.4,25.1]}]},
 {id:'iranian-upland',...regionalNote('camp','11.13.7','Mountain country rises above Ecbatana in Media.','米底亚的埃克巴坦那附近有寒冷的山地。'),camps:[{theater:'parthia',coordinates:[48.8,33.8]},{theater:'media',coordinates:[46.3,35.3]}]},
 {id:'anatolian-pasture',...regionalNote('camp','12.5.2, 11.14.4','Galatia around Ancyra and the Araxes plain in Armenia are separate regional landmarks.','加拉太的安居拉一带与亚美尼亚的阿拉克斯河平原是两个不同地区的地标。'),camps:[{theater:'galatia',coordinates:[31.1,38.6]},{theater:'armenia',coordinates:[42.0,39.4]}]}
]);
export const WILDERNESS_SITES=Object.freeze([
 {theater:'gaul',coordinates:[2.4,47.5],kind:'forest_interior',passability:'difficult',settlement:'limited',occupancy:'sparse',
  geographicContext:['This simulated wooded point lies north of historical Avaricum. Avaricum is attested; the forest classification, settlement and occupancy here are gameplay estimates, not a historical tract or a free sovereign claim.','这处模拟林地点位于史实中的阿瓦里库姆以北。阿瓦里库姆有史料记载；此处森林分类、聚落与居住情况均为游戏估计，不代表史实地块或可自由取得的主权。'],
  contextSource:'https://pleiades.stoa.org/places/138207'},
 {theater:'illyricum',coordinates:[17.2,44.4],kind:'highland_valley',passability:'seasonal',settlement:'limited',occupancy:'seasonal',
  geographicContext:['Salona is an attested coastal city of Dalmatia in the wider Illyricum theater. This inland valley point, its seasonal passage and its inhabitants are fictional gameplay estimates; the city does not define this valley or a political border.','萨洛纳是伊利里库姆广域战区内有史料记载的达尔马提亚沿海城市。本内陆山谷点位、季节性通行和居民均为架空游戏估计；该城市并不界定山谷或政治边界。'],
  contextSource:'https://topostext.org/place/435165USal'},
 {theater:'hispaniaN',coordinates:[-2.4,42.2],kind:'remote_hills',passability:'difficult',settlement:'limited',occupancy:'sparse',
  geographicContext:['This simulated point lies south of the attested Hiberus (Ebro) in the middle river region. Its hills, passage, settlement and occupancy are gameplay estimates; the river does not establish an empty tract or a sovereign border.','这处模拟点位于史料所见希伯鲁斯河（埃布罗河）中游以南。山地、通行、聚落与居住情况均为游戏估计；河流不代表无人地块或主权边界。'],
  contextSource:'https://assets.press.princeton.edu/B_ATLAS/BATL025_.pdf'},
 {theater:'syria',coordinates:[37.3,34.8],kind:'dry_frontier',passability:'seasonal',settlement:'camp_only',occupancy:'seasonal',
  geographicContext:['This simulated frontier lies west of the historical Palmyra oasis. The oasis is attested; this wilderness point, its occupation and its survey results are fictional gameplay estimates. It is not ownerless land or a free sovereign claim.','这处模拟边地位于史实中的帕尔米拉绿洲以西。绿洲有史料记载；本荒野点、居住情况和勘察结果均为架空游戏估计，不代表无主土地或可自由取得的主权。'],
  contextSource:'https://pleiades.stoa.org/places/668331'},
 {theater:'egyptUpper',coordinates:[31.5,24.5],kind:'desert_margin',passability:'seasonal',settlement:'camp_only',occupancy:'unknown',
  geographicContext:['This simulated desert-margin point lies northwest of historical Syene. Syene is attested; the point, its camps and occupancy are fictional estimates and grant no free sovereign claim.','这处模拟沙漠边缘点位于史实中的塞伊尼西北。塞伊尼有史料记载；本地点、营地与居住情况均为架空估计，不产生可自由取得的主权。'],
  contextSource:'https://pleiades.stoa.org/places/786123'},
 {theater:'media',coordinates:[48.1,35.8],kind:'mountain_barrier',passability:'impassable',settlement:'none',occupancy:'unknown',
  geographicContext:['Ecbatana is an attested city in historical Media. This separate mountain point, its impassable classification and absence of settlement are fictional gameplay assumptions, not a sourced ancient barrier or sovereign border.','埃克巴坦那是历史米底地区有史料记载的城市。本独立山地点位、不可通行分类和无聚落设定均为架空游戏假设，并非有来源的古代屏障或主权边界。'],
  contextSource:'https://www.iranicaonline.org/articles/ecbatana/'}
]);

// These are candidate locations and plausible government forms, not a roster
// of pre-existing states. Multi-form sites draw their type for each new seed.
export const LOCAL_GENERATION_SITES=Object.freeze([
 {theater:'narbo',type:'city_state',coordinates:[3.1,43.2],scale:.9,
  geographicContext:['Near the attested Roman colony of Narbo Martius. This generated city, its council and its militia are fictional; its point does not alter the colony or define a provincial border.','邻近史实中的罗马殖民城市纳博·马提乌斯。本局生成的城市、议会和守军均为架空模拟；其点位不改变殖民城市，也不界定行省边界。'],
  contextSource:'https://academic.oup.com/edited-volume/61673/chapter-abstract/549685337'},
 {theater:'sicilia',...regionalNote('court','6.2.6','Inland Sicily has farmed uplands around Enna.','西西里内陆的恩纳周边有可耕的高地。'),type:'city_state',coordinates:[14.3,37.7],scale:1},
 {theater:'achaia',...regionalNote('court','8.6.7–8','Argos stands on a plain in the region watered by the Inachus.','阿尔戈斯坐落在平原上，伊纳科斯河流经这一带。'),type:'city_state',eligibleTypes:['city_state','microstate'],coordinates:[22.7,37.5],scale:1},
 {theater:'anatolia',...regionalNote('court','13.4.4–5','The Hermus plain and the fortified city of Sardis feature in the geography of Lydia.','赫尔莫斯河平原和设有坚固城堡的萨第斯城是吕底亚的地理标志。'),type:'city_state',coordinates:[27.8,38.5],scale:1.05},
 {theater:'bosporus',...regionalNote('court','7.4.4','Grain villages lined the stretch between the harbors of Theodosia and Panticapaeum.','从狄奥多西亚到潘提卡派翁之间分布着产粮村落。'),type:'city_state',eligibleTypes:['city_state','microstate'],coordinates:[35.8,45.2],scale:.8},
 {theater:'africa',type:'city_state',coordinates:[10.5,36.8],scale:1,
  geographicContext:['In the wider region of attested Utica, contested during the civil war of 49 BCE. This generated city and its forces are fictional; the point is neither Utica nor a historical African frontier.','位于史实中的乌提卡所在广域地区；公元前49年内战期间该城曾被争夺。本局生成的城市与兵力均为架空模拟；此点既不是乌提卡，也不是史实中的阿非利加边界。'],
  contextSource:'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Caesar/Civil_Wars/2B%2A.html'},
 {theater:'illyricum',type:'tribe',eligibleTypes:['tribe','strongman'],coordinates:[16.1,43.3],scale:.85,
  geographicContext:['Near the attested Dalmatian port of Salona. This generated tribe or strongman, its followers and its point are fictional; Salona does not establish an exact Illyricum frontier.','邻近史实中的达尔马提亚海港萨洛纳。本局生成的部族或军阀、追随者及点位均为架空模拟；萨洛纳并不确定伊利里库姆的精确边界。'],
  contextSource:'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Caesar/Civil_Wars/3A%2A.html'},
 {theater:'hispaniaN',type:'tribe',coordinates:[.6,41.7],scale:.9,
  geographicContext:['Near historical Ilerda, a city attested during the civil war of 49 BCE. This generated tribe, its leader and its forces are fictional and do not depict the Ilergetes or a historical frontier.','邻近史实中的伊莱尔达；该城见于公元前49年的内战记载。本局生成的部族、首领与军力均为架空模拟，不代表伊勒尔盖特人或史实边界。'],
  contextSource:'https://academic.oup.com/edited-volume/61673/chapter-abstract/548932028'},
 {theater:'hispaniaS',...regionalNote('court','3.2.1–2','The Baetis ran through Turdetania, linking river towns such as Italica and Ilipa.','贝提斯河流经图尔德塔尼亚，沿岸有伊塔利卡、伊利帕等城镇。'),type:'tribe',eligibleTypes:['tribe','strongman'],coordinates:[-4.3,37.5],scale:.9},
 {theater:'galatia',...regionalNote('court','12.5.1','Strabo describes three Galatian peoples and an earlier division into tetrarchies.','斯特拉波记载了加拉太的三支部族及其早期的分区治理。'),type:'tribe',coordinates:[32.6,39.2],scale:1},
 {theater:'numidia',...regionalNote('court','17.3.13','Cirta was an inland royal center of the Numidian kings.','内陆的基尔塔曾是努米底亚诸王的王都。'),type:'tribe',coordinates:[6.1,35.4],scale:.75},
 // Cirta was the Numidian royal capital. This separate, optional hinterland
 // power is fictional rather than a second historical Numidian court.
 {id:'numidia:cirta-hinterland',theater:'numidia',type:'tribe',eligibleTypes:['tribe','strongman'],coordinates:[7.15,35.9],scale:.75,weight:.4,minDifficulty:'hard',
  geographicContext:["Near historical Cirta, Numidia's royal capital; this campaign power, its ruler and its forces are fictional and do not depict Juba's court or a historical border.",'邻近史实中努米底亚王国都城基尔塔；本局政权、统治者与军力均为架空模拟，不代表朱巴王廷或史实边界。'],
  contextSource:'https://pleiades.stoa.org/places/305064'},
 {theater:'syria',type:'microstate',coordinates:[38.8,36.4],scale:1,
  geographicContext:['In the wider Euphrates region south of attested Samosata, the seat of Commagene. This generated power is fictional and does not depict Commagene, its ruler or an exact border.','位于史实中的科马吉尼都城萨莫萨塔以南、幼发拉底河广域地区。本局生成的政权是架空模拟，不代表科马吉尼、其统治者或精确边界。'],
  contextSource:'https://www.iranicaonline.org/articles/commagene-a-portion-of-southwestern-asia-minor-modern-turkey/'},
 // Edessa itself is an attested Osrhoene capital (Syriaca place 78). This
 // nearby candidate is fictional and seed-selected, not an Abgarid claim.
 {id:'syria:edessa-vicinity',theater:'syria',type:'microstate',coordinates:[39.02,37.04],scale:.85,weight:.3,minDifficulty:'expert',
  geographicContext:['Near historical Edessa, capital of Osrhoene; this campaign polity, its ruler and its forces are fictional and do not depict the Abgar dynasty or a historical border.','邻近史实中的奥斯若恩都城埃德萨；本局政权、统治者与军力均为架空模拟，不代表阿布加尔王朝或史实边界。'],
  contextSource:'https://www.iranicaonline.org/articles/edessa/'},
 // Emesa itself is attested as a Roman-allied dynastic seat. This nearby
 // candidate is a seed-selected fictional power, not that attested kingdom.
 {id:'syria:emesa-vicinity',theater:'syria',type:'microstate',eligibleTypes:['microstate','strongman'],coordinates:[36.82,34.66],scale:.8,weight:.45,minDifficulty:'hard',
  geographicContext:['Near historical Emesa, whose first-century BCE dynasty was a Roman ally; this campaign polity, its ruler and its forces are fictional and do not depict Sampsigeramus or a historical border.','邻近史实中的埃梅萨；当地公元前一世纪的王朝曾与罗马结盟。本局政权、统治者与军力均为架空模拟，不代表萨姆普西革拉穆斯或史实边界。'],
  contextSource:'https://academic.oup.com/edited-volume/61673/chapter-abstract/548723349'},
 {theater:'armenia',...regionalNote('court','11.14.3–4','The Araxes crosses a fertile plain below the Armenian highlands.','阿拉克斯河穿过亚美尼亚高地间的平原。'),type:'microstate',coordinates:[43.3,40.1],scale:.85},
 {theater:'media',type:'microstate',eligibleTypes:['microstate','tribe'],coordinates:[47.5,34.8],scale:.9,
  geographicContext:['In the wider region of historical Ecbatana, a Parthian royal summer residence. This generated power and its ruler are fictional; the point is not Ecbatana or a reconstructed Median frontier.','位于史实中的埃克巴坦那广域地区；该城曾是安息王室夏季驻地。本局生成的政权及统治者均为架空模拟；此点不是埃克巴坦那，也不是复原的米底边界。'],
  contextSource:'https://www.iranicaonline.org/articles/ecbatana/'},
 {theater:'mauretania',...regionalNote('court','17.3.9','The western North African coast around Siga contrasts with the dry hills inland.','北非西部的西加沿海地带与内陆干旱山地形成对照。'),type:'microstate',coordinates:[.5,35.6],scale:.8},
 {theater:'egyptUpper',...regionalNote('court','17.1.46','The temples of Thebes marked a major center of the upper Nile valley.','底比斯的多座神庙见证了上尼罗河谷的一处重要中心。'),type:'microstate',eligibleTypes:['microstate','strongman'],coordinates:[31.9,25.4],scale:.8},
 {theater:'gaul',...regionalNote('household','4.2.2','Strabo associates the Bituriges Cubi of central Gaul with ironworking.','斯特拉波记述高卢中部比图里格斯人的冶铁活动。'),type:'strongman',coordinates:[1.5,46.0],scale:.8},
 {theater:'cisalpine',...regionalNote('household','5.1.11','Cremona and Placentia were nearby urban centers on the Po plain.','克雷莫纳和普拉肯提亚是波河平原上相距不远的两座城市。'),type:'strongman',coordinates:[10.3,45.1],scale:.8},
 {theater:'italiaN',type:'strongman',coordinates:[11.5,44.3],scale:.9,
  geographicContext:['West of attested Ariminum, which Caesar entered at the start of the civil war. This generated strongman and his force are fictional; the point is not Ariminum or an Italian frontier.','位于史实中的阿里米努姆以西；凯撒在内战初期进入该城。本局生成的军阀与兵力均为架空模拟；此点不是阿里米努姆，也不是意大利边界。'],
  contextSource:'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Caesar/Civil_Wars/1A%2A.html'},
 {theater:'egypt',...regionalNote('household','17.1.37','Lake Moeris took in water during the Nile flood in the Fayum region.','法尤姆地区的莫里斯湖在尼罗河涨水时蓄水。'),type:'strongman',coordinates:[30.6,29.8],scale:1},
 {theater:'hecatompylos',drawGroup:'parthia',type:'strongman',eligibleTypes:['strongman','tribe'],coordinates:[53.4,34.6],scale:.85,
  geographicContext:['In the broad Parthian region of attested Hecatompylos, whose exact location is uncertain. This generated strongman or tribe is fictional and does not represent an Arsacid court or a historical border.','位于史实中赫卡同皮洛斯所在的广域安息地区；该城具体位置仍有争议。本局生成的豪强或部族均为架空模拟，不代表阿尔沙克王廷或史实边界。'],
  contextSource:'https://www.iranicaonline.org/articles/achaemenid-satrapies/'},
 {theater:'aria',drawGroup:'parthia',type:'microstate',eligibleTypes:['microstate','tribe'],coordinates:[61.96,34.32],scale:.8,
  geographicContext:['Near the Hari Rud valley west of Herat. The river and regional setting are historical. The settlement, government and its location are fictional.','位于赫拉特以西的哈里河谷附近。河流与区域有地理依据，聚落、政权和具体位置均为本局架空设定。'],
  contextSource:'https://www.iranicaonline.org/articles/herat-i/'},
 {theater:'merv',drawGroup:'parthia',type:'tribe',eligibleTypes:['tribe','microstate'],coordinates:[62.04,37.53],scale:.75,
  geographicContext:['Near the Murghab oasis of ancient Merv. This fictional community is separate from the attested city. Its point implies no territorial border.','位于木鹿古城附近的穆尔加布河绿洲。本局架空社群与史实古城分开表示，该点不划定边界。'],
  contextSource:'https://whc.unesco.org/en/list/886/'},
 // The historical courts keep their seats. Two sparse draws compete with
 // every other opening site, and either can be absent from a campaign.
 ...[
  ['bactra','pamir',[67.31,36.81],.86,'Bactra','巴克特拉',['tribe','strongman']],
  ['puli','pamir',[75.46,37.65],.44,'Puli valley','蒲犁谷',['strongman','tribe']],
  ['shache','pamir',[77.43,38.21],.58,'Shache','莎车',['strongman','microstate']],
  ['yutian','southern-oases',[79.68,37.16],.65,'Yutian','于阗',['microstate','strongman']],
  ['qiemo','southern-oases',[85.36,38.21],.39,'Qiemo','且末',['tribe','strongman']]
 ].map(([theater,drawGroup,coordinates,scale,en,zh,eligibleTypes])=>({
  theater,drawGroup,coordinates,scale,eligibleTypes,type:eligibleTypes[0],weight:.52,
  geographicContext:[`Southern Route near ${en}. The local community and ruler are fictional. The map point is approximate and gives no title over the host court.`,`南道${zh}附近。地方社群与首领均为本局架空模拟，点位仅供示意，不改变所在战区的法理归属。`],
  contextSource:'https://zh.wikisource.org/wiki/漢書/卷096上'
 })),
 {theater:'epirus',...regionalNote('household','7.7.5','The Thesproti and Chaones were among the peoples of the Epirote coast.','伊庇鲁斯沿海有忒斯普罗提人、卡奥尼亚人等群体。'),type:'strongman',eligibleTypes:['strongman','tribe'],coordinates:[20.3,39.7],scale:.75}
]);

const STEMS=Object.freeze([
 ['Asteron','阿斯特隆'],['Kallion','卡利翁'],['Nerion','涅里翁'],['Thalaron','塔拉隆'],
 ['Erymon','埃里蒙'],['Lykaron','吕卡隆'],['Ortheon','奥尔忒翁'],['Myralon','米拉隆'],
 ['Akrion','阿克里翁'],['Syralon','叙拉隆'],['Arkanis','阿尔卡尼斯'],['Helaron','赫拉隆'],
 ['Tiramon','提拉蒙'],['Vardion','瓦尔迪翁'],['Mekaron','梅卡隆'],['Daronis','达罗尼斯'],
 ['Pyralon','皮拉隆'],['Selaron','塞拉隆'],['Vekrion','维克里翁'],['Olyron','奥利隆']
]);
// Fictional phonetic pools give each broad theater a local flavor without
// asserting a historical settlement, language boundary or attested ruler.
const REGIONAL_NAMES=Object.freeze({
 iranian:Object.freeze([
  ['Arshavan','阿尔沙凡'],['Barzun','巴尔尊'],['Dastava','达斯塔瓦'],['Farzun','法尔尊'],
  ['Gurvan','古尔凡'],['Harivan','哈里凡'],['Kavrud','卡夫鲁德'],['Mehrak','梅赫拉克'],
  ['Nivarak','尼瓦拉克'],['Ruzan','鲁赞'],['Tiravan','提拉凡'],['Vashkur','瓦什库尔']]),
 weiValley:Object.freeze([
  ['Weiliu','渭柳'],['Shangqu','上渠'],['Xingyuan','杏原'],['Qingmai','青麦'],
  ['Lutai','芦台'],['Sangwan','桑湾'],['Xiatian','下田'],['Zaopo','枣坡']]),
 luoValley:Object.freeze([
  ['Luobei','洛北'],['Hejian','禾涧'],['Shiliang','石梁'],['Xidu','西渡'],
  ['Dongmo','东陌'],['Qiumai','秋麦'],['Liudi','柳堤'],['Xintang','新塘']]),
 shuPlain:Object.freeze([
  ['Zhuwan','竹湾'],['Shuitian','水田'],['Canxi','蚕溪'],['Taopu','桃浦'],
  ['Xiqiao','溪桥'],['Baiqu','白渠'],['Shuangzhu','双竹'],['Daoxiang','稻香']]),
 hexi:Object.freeze([
  ['Qingsha','青沙'],['Shiquan','石泉'],['Liuwan','柳湾'],['Bailu','白芦'],
  ['Yuejing','月井'],['Huangtan','黄滩'],['Xiqu','西渠'],['Shuangjing','双井']]),
 tarim:Object.freeze([
  ['Azhan','阿展'],['Kerun','克伦'],['Miranak','弥兰那'],['Reshan','热珊'],
  ['Suvak','苏瓦克'],['Veshan','维善'],['Atur','阿图尔'],['Nerak','尼拉克']]),
 western:Object.freeze([
  ['Arvion','阿尔维翁'],['Belaron','贝拉隆'],['Brigion','布里吉翁'],['Carvion','卡尔维翁'],
  ['Drunon','德鲁农'],['Elvion','埃尔维翁'],['Marvion','马尔维翁'],['Nertion','涅尔提翁'],
  ['Tavrion','塔夫里翁'],['Uxeron','乌克塞隆'],['Virdon','维尔冬'],['Zerakon','泽拉孔']]),
 iberian:Object.freeze([
  ['Arketon','阿尔凯顿'],['Balcion','巴尔西翁'],['Ileron','伊莱隆'],['Karbion','卡尔比翁'],
  ['Lurakon','卢拉孔'],['Oretun','奥雷吞'],['Saldon','萨尔冬'],['Tarsion','塔尔西翁'],
  ['Turmion','图尔米翁'],['Veskon','韦斯孔'],['Ybrion','伊布里翁'],['Zaldun','扎尔敦']]),
 hellenic:Object.freeze([
  ['Akrion','阿克里翁'],['Delyron','德吕隆'],['Epharon','埃法隆'],['Kallion','卡利翁'],
  ['Myralon','米拉隆'],['Ortheon','奥尔忒翁'],['Pyralon','皮拉隆'],['Selaron','塞拉隆'],
  ['Thalaron','塔拉隆'],['Vekrion','维克里翁'],['Xanthion','克桑提翁'],['Zelyron','泽吕隆']]),
 eastern:Object.freeze([
  ['Arkanis','阿尔卡尼斯'],['Daronis','达罗尼斯'],['Esharan','埃沙兰'],['Faradon','法拉冬'],
  ['Harvash','哈尔瓦什'],['Kezaran','凯扎兰'],['Mekaron','梅卡隆'],['Narzash','纳尔扎什'],
  ['Paradon','帕拉冬'],['Ravash','拉瓦什'],['Tiramon','提拉蒙'],['Vardion','瓦尔迪翁']]),
 african:Object.freeze([
  ['Aduron','阿杜隆'],['Barakon','巴拉孔'],['Dazuron','达祖隆'],['Emazir','埃马齐尔'],
  ['Farsun','法尔孙'],['Imlaron','伊姆拉隆'],['Kezuron','凯祖隆'],['Mazaron','马扎隆'],
  ['Namarun','纳马伦'],['Taziron','塔齐隆'],['Umaron','乌马隆'],['Zamarun','扎马伦']]),
 nile:Object.freeze([
  ['Abaron','阿巴隆'],['Demeron','德梅隆'],['Eshamon','埃沙蒙'],['Faranet','法拉内特'],
  ['Hekaron','赫卡隆'],['Imeron','伊梅隆'],['Kameret','卡梅雷特'],['Meneron','梅涅隆'],
  ['Nefaron','涅法隆'],['Pameret','帕梅雷特'],['Tameron','塔梅隆'],['Zekaron','泽卡隆']])
});
const REGION_GROUP=Object.freeze({
 hecatompylos:'iranian',aria:'iranian',merv:'iranian',
 hanGuanzhong:'weiValley',hanHenan:'luoValley',hanShu:'shuPlain',
 hanHexi:'hexi',shanshanOasis:'tarim',
 bactra:'iranian',puli:'tarim',shache:'tarim',yutian:'tarim',qiemo:'tarim',
 narbo:'western',gaul:'western',cisalpine:'western',italiaN:'western',illyricum:'western',
 hispaniaN:'iberian',hispaniaS:'iberian',
 sicilia:'hellenic',achaia:'hellenic',epirus:'hellenic',anatolia:'hellenic',galatia:'hellenic',bosporus:'hellenic',
 syria:'eastern',armenia:'eastern',media:'eastern',parthia:'eastern',
 africa:'african',numidia:'african',mauretania:'african',
 egypt:'nile',egyptUpper:'nile'
});
const LOCAL_RULER_CULTURES=Object.freeze({
 iranian:['Iranian plateau and oasis communities (game reconstruction)','伊朗高原与绿洲社群（游戏复原）'],
 weiValley:['Wei valley (game reconstruction)','渭河谷地地方文化（游戏复原）'],
 luoValley:['Luo valley (game reconstruction)','洛水谷地地方文化（游戏复原）'],
 shuPlain:['Chengdu plain (game reconstruction)','成都平原地方文化（游戏复原）'],
 hexi:['Hexi corridor (game reconstruction)','河西走廊地方文化（游戏复原）'],
 tarim:['Tarim oasis (game reconstruction)','塔里木绿洲地方文化（游戏复原）'],
 western:['Western Mediterranean local (game reconstruction)','西地中海地方文化（游戏复原）'],
 iberian:['Iberian local (game reconstruction)','伊比利亚地方文化（游戏复原）'],
 hellenic:['Greek-speaking local (game reconstruction)','希腊语地方文化（游戏复原）'],
 eastern:['Eastern Mediterranean local (game reconstruction)','东地中海地方文化（游戏复原）'],
 african:['North African local (game reconstruction)','北非地方文化（游戏复原）'],
 nile:['Nile local (game reconstruction)','尼罗河流域地方文化（游戏复原）']
});
export const localRulerCulture=theater=>LOCAL_RULER_CULTURES[REGION_GROUP[theater]]||['Regional local (game reconstruction)','地方文化（游戏复原）'];
// Gameplay weights for broad geography, not claims about attested population
// or borders. Sparse theaters can still be drawn, but have fewer candidates.
const DEFAULT_GENERATION_PROFILE=Object.freeze({political:1,village:1,nomad:1,wilderness:1,population:1,food:1,trade:1,city_state:1,microstate:1,tribe:1,strongman:1});
const REGIONAL_GENERATION_BASE=Object.freeze({
 iranian:{political:.65,village:.55,nomad:1.45,wilderness:1.35,food:.85,trade:1.05,tribe:.8},
 weiValley:{village:1.45,population:1.15,food:1.2,trade:1.15},
 luoValley:{village:1.55,population:1.2,food:1.15,trade:1.25},
 shuPlain:{village:1.35,population:1.1,food:1.35,trade:1.05},
 hexi:{village:.5,population:.85,food:.85,trade:1.2},
 tarim:{village:.35,population:.7,food:.6,trade:1.1},
 western:{political:1.05,village:1,nomad:.7,wilderness:1,population:1,food:1,trade:1.05,tribe:1.1,strongman:1.1},
 iberian:{political:.85,village:.8,nomad:.7,wilderness:1.15,population:.9,food:.9,trade:.85,tribe:1.2,strongman:.8},
 hellenic:{political:1.35,village:1.2,nomad:.8,wilderness:.75,population:1.1,food:1,trade:1.25,city_state:1.4,microstate:.85,strongman:.75},
 eastern:{political:.95,village:.9,nomad:1,wilderness:1.2,population:1,food:.85,trade:1.05,microstate:1.2,tribe:.8},
 african:{political:.75,village:.65,nomad:1.3,wilderness:1.35,population:.85,food:.8,trade:.9,tribe:1.1,strongman:1.15},
 nile:{political:.8,village:1.25,nomad:.8,wilderness:1.2,population:1.15,food:1.3,trade:1.05,microstate:.7,strongman:1.2}
});
const THEATER_GENERATION_ADJUSTMENTS=Object.freeze({
 puli:{political:.35,food:.5},qiemo:{political:.3,food:.5},shache:{political:.7},yutian:{political:.75},
 aria:{food:1.15,trade:1.1},merv:{population:.85,food:.95,trade:1.2},
 cisalpine:{political:.7,village:1.3},italiaN:{political:.5,village:1.6,population:1.15,food:1.15,trade:1.2},
 gaul:{political:1.1,wilderness:1.45},illyricum:{village:.75,wilderness:1.5},
 sicilia:{political:1.6,village:1.35},bosporus:{political:.95,village:.7,trade:1.15},
 egypt:{political:.65,village:1.45,nomad:.35,wilderness:.4},
 egyptUpper:{political:.45,village:.5,nomad:1.15,wilderness:1.8,population:.8,food:.9,trade:.7},
 numidia:{village:.7,nomad:1.4},mauretania:{political:.55,village:.5,nomad:1.5},
 media:{political:.6,village:.55,nomad:1.4,wilderness:1.5,food:.7},
 parthia:{political:.65,village:.55,nomad:1.45,wilderness:1.35}
});
const configuredTheaters=new Set([...LOCAL_GENERATION_SITES,...INDEPENDENT_VILLAGE_SITES,...WILDERNESS_SITES,...NOMADIC_RANGES.flatMap(range=>range.camps)].map(site=>site.theater));
export const LOCAL_REGION_PROFILES=Object.freeze(Object.fromEntries([...configuredTheaters].map(theater=>[theater,Object.freeze({...DEFAULT_GENERATION_PROFILE,...REGIONAL_GENERATION_BASE[REGION_GROUP[theater]],...THEATER_GENERATION_ADJUSTMENTS[theater]})])));
const regionProfile=theater=>LOCAL_REGION_PROFILES[theater]||DEFAULT_GENERATION_PROFILE;
const stemsFor=theater=>REGIONAL_NAMES[REGION_GROUP[theater]]||STEMS;
const TITLES=Object.freeze({
 city_state:[['Free Port','自由港'],['Harbor Council','港口议事城'],['Maritime Commune','海滨公社']],
 microstate:[['March','边地小国'],['Court','地方王廷'],['Highland Realm','高地小国']],
 tribe:[['Hill Council','山地议事会'],['River Clan','河谷部族'],['Frontier Assembly','边地部落联盟']],
 strongman:[['Household','地方家族'],['Retinue','地方部曲'],['River Following','河谷武装']]
});
const RULER_NAMES=Object.freeze([
 ['Aleron','阿勒隆'],['Beren','贝伦'],['Damar','达马尔'],['Elyon','埃利翁'],['Haron','哈隆'],
 ['Ilyra','伊莉拉'],['Keren','凯伦'],['Lysara','莉萨拉'],['Maron','马隆'],['Neressa','涅蕾莎'],
 ['Oryon','奥里翁'],['Pheron','菲隆'],['Rovena','罗薇娜'],['Salyra','萨莉拉'],['Taron','塔隆'],
 ['Velira','维莉拉'],['Xeron','泽隆'],['Ylena','伊蕾娜'],['Zareon','扎雷翁'],['Mirena','米蕾娜']
]);
const REGIONAL_RULERS=Object.freeze({
 iranian:Object.freeze([
  ['Artavan','阿尔塔凡'],['Barzadar','巴尔扎达尔'],['Daryushak','达里尤沙克'],['Farnazad','法尔纳扎德'],
  ['Guraz','古拉兹'],['Harivad','哈里瓦德'],['Kamvar','卡姆瓦尔'],['Mihrava','米赫拉瓦'],
  ['Nivar','尼瓦尔'],['Rozman','罗兹曼'],['Tirdan','提尔丹'],['Vardavan','瓦尔达凡']]),
 weiValley:Object.freeze([['Dou Liang','窦良'],['Su Yu','苏羽'],['Wei Xin','卫信'],['Tian Zhi','田直'],['Gong An','龚安'],['Lu Sheng','陆生'],['Feng Qian','冯谦'],['Duan Jing','段敬']]),
 luoValley:Object.freeze([['Zheng Tong','郑通'],['Yin Ping','尹平'],['Zhang Yun','张允'],['Shen Yi','申益'],['Gao He','高和'],['Meng Xuan','孟宣'],['Fan Jian','樊简'],['Xu Du','徐度']]),
 shuPlain:Object.freeze([['Yan Mu','严牧'],['Ren Bo','任伯'],['Deng Xiu','邓修'],['Wen Chun','文淳'],['Luo Chang','罗昌'],['Yang Rong','杨荣'],['Fan Shou','范寿'],['Jiang Xin','姜信']]),
 hexi:Object.freeze([['Du Ning','杜宁'],['Tian Xiu','田修'],['Wei Song','魏松'],['Han Yi','韩义'],['Zhao An','赵安'],['Zhou Qing','周庆'],['Lu Cheng','卢成'],['Xu Ping','徐平']]),
 tarim:Object.freeze([['Armek','阿尔麦克'],['Vashir','瓦希尔'],['Nerat','尼拉特'],['Kezan','凯赞'],['Tiruk','提鲁克'],['Shavar','沙瓦尔'],['Mavik','马维克'],['Orsan','奥尔桑']]),
 western:Object.freeze([['Arovas','阿罗瓦斯'],['Belia','贝莉娅'],['Carvos','卡尔沃斯'],['Dervena','德尔维娜'],['Elvar','埃尔瓦尔'],['Maros','马罗斯'],['Nertara','涅尔塔拉'],['Talvion','塔尔维翁'],['Uxer','乌克塞尔'],['Virdessa','维尔德萨']]),
 iberian:Object.freeze([['Arbel','阿尔贝尔'],['Balsara','巴尔萨拉'],['Karet','卡雷特'],['Lurena','卢蕾娜'],['Oretan','奥雷坦'],['Saldira','萨尔迪拉'],['Tarsen','塔尔森'],['Turmara','图尔马拉'],['Veska','韦斯卡'],['Zaldar','扎尔达尔']]),
 hellenic:RULER_NAMES,
 eastern:Object.freeze([['Arzavan','阿尔扎万'],['Darvash','达尔瓦什'],['Eshara','埃沙拉'],['Farazon','法拉宗'],['Harzena','哈尔泽娜'],['Kevar','凯瓦尔'],['Narvaz','纳尔瓦兹'],['Ravazan','拉瓦赞'],['Tiraz','蒂拉兹'],['Vardaz','瓦尔达兹']]),
 african:Object.freeze([['Adur','阿杜尔'],['Baresa','巴雷萨'],['Dazun','达尊'],['Emazira','埃马齐拉'],['Farsen','法尔森'],['Imlara','伊姆拉拉'],['Kezun','凯尊'],['Mazar','马扎尔'],['Tazira','塔齐拉'],['Zamur','扎穆尔']]),
 nile:Object.freeze([['Abar','阿巴尔'],['Demera','德梅拉'],['Eshamet','埃沙梅特'],['Faret','法雷特'],['Hekara','赫卡拉'],['Imeret','伊梅雷特'],['Kamer','卡梅尔'],['Menera','梅涅拉'],['Pamer','帕梅尔'],['Tameret','塔梅雷特']])
});
const rulersFor=theater=>REGIONAL_RULERS[REGION_GROUP[theater]]||RULER_NAMES;
export function nextVillageLeader(theater, previous, seed) {
 const choices=rulersFor(theater).map(name=>[`Elder ${name[0]}`,`${name[1]}村长`]).filter(name=>name[0]!==previous?.[0]);
 return choices[(seed>>>0)%choices.length];
}
const NOMAD_TITLES=Object.freeze([['Pastoral Camp','牧营'],['Seasonal Encampment','季节营地'],['Herding Band','游牧群体'],['Range Council','牧地议事群']]);
const VILLAGE_TITLES=Object.freeze([['Village','村'],['Hamlet','小村'],['Farmstead','农庄']]);
const WILDERNESS_NAMES=Object.freeze([['Remote Tract','偏远地带'],['Interior Reach','内陆荒地'],['Outer Range','边缘地带'],['Sparse Corridor','稀疏走廊'],['Wild Margin','荒野边缘'],['High Frontier','高地边疆']]);
const WILDERNESS_KINDS=Object.freeze({forest_interior:['Forest Interior','森林腹地'],highland_valley:['Highland Valley','高地山谷'],remote_hills:['Remote Hills','偏远丘陵'],dry_frontier:['Dry Frontier','干旱边疆'],desert_margin:['Desert Margin','沙漠边缘'],mountain_barrier:['Mountain Barrier','山地屏障']});
const RULER_TITLES=Object.freeze({city_state:['Archon','执政官'],microstate:['Ruler','地方君主'],tribe:['Elder','长老'],strongman:['Chief','地方首领']});
const PERSONALITIES=Object.freeze(['cautious','pragmatic','bold','ambitious']);
const BASE=Object.freeze({city_state:[6000,13000,1.25,1.1],microstate:[8000,17000,1.1,1],tribe:[4500,11000,.75,1.2],strongman:[1200,4200,.7,1.1]});
const next=state=>{state.value=(Math.imul(state.value,1664525)+1013904223)>>>0;return state.value/4294967296};
const integer=(rng,low,high)=>low+Math.floor(next(rng)*(high-low+1));
const range=(rng,low,high)=>low+next(rng)*(high-low);
const siteSeed=(seed,theater)=>[...theater].reduce((value,char)=>Math.imul(value^char.charCodeAt(0),16777619)>>>0,seed>>>0);
const mixedSeed=(seed,salt)=>{let value=siteSeed(seed,salt);value=Math.imul(value^(value>>>16),0x7feb352d);value=Math.imul(value^(value>>>15),0x846ca68b);return (value^(value>>>16))>>>0};
const weightedOrder=(seed,sites,weight)=>sites.map((site,index)=>({site,index,priority:-Math.log(Math.max((mixedSeed(seed,site.drawGroup||site.id||site.theater)+.5)/4294967296,Number.MIN_VALUE))/Math.max(.1,weight(site))})).sort((a,b)=>a.priority-b.priority||a.index-b.index).map(entry=>entry.site);
function generatedType(site,seed){
 const types=site.eligibleTypes||[site.type];
 if(types.length===1)return site.type;
 const regional=regionProfile(site.theater),weights=types.map(type=>regional[type]),total=weights.reduce((sum,value)=>sum+value,0);
 let draw=(mixedSeed(seed,`${site.id||site.theater}:type`)+.5)/4294967296*total;
 for(let index=0;index<types.length-1;index++){draw-=weights[index];if(draw<0)return types[index]}
 return types.at(-1);
}

const openingBands=Object.values(LOCAL_GENERATION_BANDS);
// Hold the local draw fixed across difficulties. Use finer census units for
// small households without scaling them up to the size of a larger settlement.
// Three rolls preserve the existing stream for leaders and councils.
function openingStrength(rng,people,band,goldPerPerson,foodPerPerson){
 const enrollment=next(rng),trade=next(rng),harvest=next(rng);
 const unit=people<1000?50:100;
 let population=0,militia=0,treasury=0,food=0;
 for(const [rank,level] of openingBands.entries()){
  // Compare the same rolls at lower ranks to avoid ties after rounding.
  population=Math.max(400+rank*50,population+unit,Math.round(people*level.population/unit)*unit);
  const [low,high]=level.militia;
  const rate=low+enrollment*(high-low);
  const formation=population<2500?10:50;
  const muster=Math.round(population*rate/formation)*formation;
  militia=Math.min(Math.floor(population*high),Math.max(militia+1,Math.ceil(population*low),muster));
  const economy=population*level.wealth;
  // A small household can always send a two-gold envoy. The expert
  // minimum also covers a four-gold mobilization without free credit.
  treasury=Math.max(treasury+1,2+rank+Math.floor(2*trade),Math.round(economy*goldPerPerson*(.8+.4*trade)));
  food=Math.max(food+1,4+rank+Math.floor(2*harvest),Math.round(economy*foodPerPerson*(.8+.4*harvest)));
  if(level===band)break;
 }
 return {population,militia,treasury,food};
}

function profile(rng,type,scale,band,regional=DEFAULT_GENERATION_PROFILE){
 const [low,high,wealth,foodValue]=BASE[type];
 const people=integer(rng,low,high)*scale*regional.population;
 const strength=openingStrength(rng,people,band,wealth*regional.trade/450,foodValue*regional.food/650);
 const fort=Math.max(0,Math.min(3,(['tribe','strongman'].includes(type)?0:1)+(band.skill[0]>=3?1:0)+(band.skill[0]>=4&&next(rng)>.5?1:0)));
 return {...strength,fort,strategy:integer(rng,...band.skill)};
}

export function localClerkProfile(seed,entity,year){
 const key=mixedSeed(seed,entity.id+':market-clerk');
 const rng={value:key};
 const council=[entity.ruler,...Object.values(entity.civicOfficers||{})];
 const names=rulersFor(entity.theater).filter(([name])=>!council.some(p=>p?.name?.[0]===name||p?.name?.[0]?.endsWith(' '+name)));
 const name=names[integer(rng,0,names.length-1)];
 return {name:[...name],seed:key,birthYear:year-integer(rng,25,39),skill:integer(rng,1,5),ambition:integer(rng,25,80)};
}

function civicOfficers(seed,theater,band,rulerName,names=rulersFor(theater),key=theater,identity=key){
 const rng={value:siteSeed(seed,`${key}:council`)},chosen=new Set();
 const appoint=role=>{
  let index=integer(rng,0,names.length-1);
  while(chosen.has(index)||rulerName[0].endsWith(` ${names[index][0]}`))index=(index+1)%names.length;
  chosen.add(index);
  return {id:`local-officer:${identity}:${role}`,name:[...names[index]],skill:integer(rng,...band.skill),fictional:true};
 };
 return {steward:appoint('steward'),captain:appoint('captain')};
}

// Massilia is an attested city, while its opening speaker and named staff are
// explicitly fictional game characters. Caesar records the city's own
// decision-making in 49 BCE but does not name a January council speaker.
export function historicalCivicLeadership(seed,difficulty,startYear=-49){
 const band=LOCAL_GENERATION_BANDS[difficulty]||LOCAL_GENERATION_BANDS.standard;
 const rng={value:siteSeed(seed,'massilia:leadership')},names=REGIONAL_RULERS.hellenic;
 const person=names[integer(rng,0,names.length-1)];
 const name=[`Council Speaker ${person[0]}`,`${person[1]}议事会发言人`];
 return {ruler:{id:'local-ruler:massilia',name,birthYear:startYear-integer(rng,28,64),
  personality:PERSONALITIES[integer(rng,0,PERSONALITIES.length-1)],fictional:true},
  // Preserve the original name and skill rolls while distinguishing the
  // historic city from a generated court in the same theater.
  civicOfficers:civicOfficers(seed,'narbo',band,name,names,'narbo','massilia'),civicCouncil:civicCouncil(seed,'massilia')};
}

function civicCouncil(seed,key){
 const merchants=integer({value:siteSeed(seed,`${key}:civic-council`)},35,65);
 return {merchants,guards:100-merchants};
}

// The old Parthian draw represented one sparse frontier, not three guaranteed
// settlements. Choose one available location before ranking that draw. Both
// lotteries use stable keys so changing difficulty cannot move a polity.
function openingSites(seed,difficulty,available){
 const sites=LOCAL_GENERATION_SITES.filter(site=>available.has(site.theater)&&
  (!site.minDifficulty||Object.keys(LOCAL_GENERATION_BANDS).indexOf(difficulty)>=Object.keys(LOCAL_GENERATION_BANDS).indexOf(site.minDifficulty)));
 const choices=new Map();
 for(const site of sites)if(site.drawGroup){
  if(!choices.has(site.drawGroup))choices.set(site.drawGroup,[]);
  choices.get(site.drawGroup).push(site);
 }
 const selected=new Set();
 for(const [group,candidates] of choices)selected.add(candidates[mixedSeed(seed,group+':location')%candidates.length]);
 return sites.filter(site=>!site.drawGroup||selected.has(site)).map(site=>({...site,type:generatedType(site,seed)}));
}
export function generatedLocalPolities(seed,difficulty,availableTheaters,startYear=-49){
 const band=LOCAL_GENERATION_BANDS[difficulty]||LOCAL_GENERATION_BANDS.standard;
 const rng={value:seed>>>0},sites=weightedOrder(seed,openingSites(seed,difficulty,availableTheaters),site=>regionProfile(site.theater).political*(site.weight??1));
 const count=Math.min(sites.length,integer({value:mixedSeed(seed,'polity-count')},...band.count)),used=new Set(),usedRulers=new Set();
 const result=[];
 // Keep one playable civic start available; every remaining slot is drawn
 // from the geographic weights, without category quotas.
 const firstCity=sites.findIndex(site=>site.type==='city_state');
 if(firstCity>0)sites.unshift(...sites.splice(firstCity,1));
 const selected=sites.slice(0,count);
 for(const site of selected){
  const key=site.id||site.theater;
  const localRng={value:siteSeed(seed,`${key}:identity`)};
  let name,english;
  do{const stems=stemsFor(site.theater),stem=stems[integer(localRng,0,stems.length-1)],title=TITLES[site.type][integer(localRng,0,TITLES[site.type].length-1)];name=[`${stem[0]} ${title[0]}`,`${stem[1]}${title[1]}`];english=name[0]}while(used.has(english));
  used.add(english);
  let rulerName,rulerKey;
  do{const names=rulersFor(site.theater),person=names[integer(localRng,0,names.length-1)],title=RULER_TITLES[site.type];rulerName=[`${title[0]} ${person[0]}`,`${person[1]}${title[1]}`];rulerKey=rulerName[0]}while(usedRulers.has(rulerKey));
  usedRulers.add(rulerKey);
  const age=integer(localRng,28,64);
  result.push({id:`generated:${key}`,type:site.type,theater:site.theater,coordinates:site.coordinates,name,
   historical:false,procedural:true,spatialAccuracy:'fictional_approximate_point',
   description:site.geographicContext|| (site.type==='strongman'?['Fictional local strongman and armed household generated for this campaign; personal control is not a recognized sovereign border.','本局生成的架空地方豪强及其部曲；个人控制不等于获得承认的主权边界。']:['Fictional autonomous polity generated for this campaign; the point is approximate and does not define a border.','本局生成的架空自治政权；地点为近似点，不代表真实历史边界。']),
   ...(site.contextSource?{contextSource:site.contextSource}:{}),
   ruler:{id:`local-ruler:${key}`,name:rulerName,birthYear:startYear-age,personality:PERSONALITIES[integer(localRng,0,PERSONALITIES.length-1)],fictional:true},
   government:site.type==='strongman'?'personal_following':site.type==='city_state'?'civic_council':site.type==='tribe'?'tribal_assembly':'local_dynasty',
   maxFootholdLevel:site.type==='strongman'?2:site.type==='tribe'?2:3,...profile({value:siteSeed(seed,key)},site.type,site.scale,band,regionProfile(site.theater)),
   ...(site.type==='strongman'?{}:{civicOfficers:civicOfficers(seed,site.theater,band,rulerName,rulersFor(site.theater),key)}),
   ...(site.type==='city_state'?{civicCouncil:civicCouncil(seed,key)}:{}),seed:integer(localRng,0,0xffffffff)});
 }
 return result;
}

// Rank the candidate sites once for all difficulties. In a full eastern
// opening keep one of the three agricultural basins in the expert draw.
// Which one still depends on the weighted order. Protect drawn oases,
// and do not add a free village or change the order on a classic map.
function balanceFarmSites(sites,seed){
 const farm=sites.findIndex(site=>['weiValley','luoValley','shuPlain'].includes(REGION_GROUP[site.theater]));
 if(farm<0)return;
 const limit=integer({value:mixedSeed(seed,'village-count')},...VILLAGE_GENERATION_BANDS.expert);
 if(farm<limit)return;
 for(let slot=limit-1;slot>=0;slot--){
  if(['hexi','tarim'].includes(REGION_GROUP[sites[slot].theater]))continue;
  [sites[slot],sites[farm]]=[sites[farm],sites[slot]];
  return;
 }
}

export function generatedIndependentVillages(seed,difficulty,availableTheaters,year=-49){
 const band=LOCAL_GENERATION_BANDS[difficulty]||LOCAL_GENERATION_BANDS.standard;
 const countBand=VILLAGE_GENERATION_BANDS[difficulty]||VILLAGE_GENERATION_BANDS.standard;
 const rng={value:(seed^0x27d4eb2d)>>>0};
 const sites=weightedOrder(rng.value,INDEPENDENT_VILLAGE_SITES.filter(site=>availableTheaters.has(site.theater)).map(site=>({...site})),site=>regionProfile(site.theater).village);
 balanceFarmSites(sites,seed);
 const count=Math.min(sites.length,integer({value:mixedSeed(seed,'village-count')},...countBand));
 next(rng);
 const used=new Set();
 return sites.slice(0,count).map(site=>{
  let name;
  do{const stems=stemsFor(site.theater),stem=stems[integer(rng,0,stems.length-1)],title=VILLAGE_TITLES[integer(rng,0,VILLAGE_TITLES.length-1)];name=[`${stem[0]} ${title[0]}`,`${stem[1]}${title[1]}`]}while(used.has(name[0]));
  used.add(name[0]);
  const names=rulersFor(site.theater),head=names[integer(rng,0,names.length-1)];
  const regional=regionProfile(site.theater),population=Math.round(integer(rng,350,850)*band.population*regional.population/50)*50;
  const foodNeed=Math.max(2,Math.ceil(population/350));
  const foodRng={value:siteSeed(seed,`${site.theater}:village-food`)};
  const storedFood=Math.min(12,foodNeed*2+integer(foodRng,0,Math.min(4,foodNeed+2)));
  const foodProduction=foodNeed+Math.max(1,Math.round(range(foodRng,.8,1.8)*regional.food));
  const treasury=Math.max(2,Math.round(integer(rng,2,6)*band.wealth*regional.trade));
  const localSeed=integer(rng,0,0xffffffff);
  return {id:`generated-independent-village:${site.theater}`,type:'village',theater:site.theater,coordinates:[...site.coordinates],
   name,historical:false,procedural:true,proceduralVillage:true,proceduralIndependentVillage:true,spatialAccuracy:'fictional_approximate_point',
   description:site.geographicContext||['Fictional village generated for this campaign. Its approximate point, people and production do not assert a historical settlement or independent territory.','本局生成的架空村落。地点、人口与生产均为模拟，不表示真实历史聚落或独立领土。'],
   militia:0,fort:0,treasury,food:storedFood,seed:localSeed,
   village:{population,leader:[`Elder ${head[0]}`,`${head[1]}村长`],leaderBornYear:year-(50+(localSeed%18)),specialty:site.pastoral?['pastoral food','畜牧食物']:['grain','谷物'],storedFood,
    foodProduction,foodNeed,granary:0,irrigation:0,market:0,well:0,road:0,wall:0,shrine:0,agriculture:0,workshop:0,
    satisfaction:integer(rng,55,75),security:integer(rng,50,70),marketAccess:integer(rng,35,65),project:null,localIssue:null}};
 });
}

export function generatedCityHinterlands(seed,difficulty,cities,year=-49){
 const band=LOCAL_GENERATION_BANDS[difficulty]||LOCAL_GENERATION_BANDS.standard;
 const chances=CITY_HINTERLAND_CHANCES[difficulty]||CITY_HINTERLAND_CHANCES.standard;
 const used=new Set();
 const result=[];
 for(const city of cities.filter(site=>site.type==='city_state'&&Array.isArray(site.coordinates))){
  for(let index=0;index<chances.length;index++){
   const key=`${city.id}:hinterland:${index}`;
   if((mixedSeed(seed,`${key}:presence`)+.5)/4294967296>=chances[index])continue;
   const nameRng={value:siteSeed(seed,`${key}:name`)},stems=stemsFor(city.theater);
   let name;
   do{const stem=stems[integer(nameRng,0,stems.length-1)],title=VILLAGE_TITLES[integer(nameRng,0,VILLAGE_TITLES.length-1)];name=[`${stem[0]} ${title[0]}`,`${stem[1]}${title[1]}`]}while(used.has(name[0])||name[0]===city.name[0]);
   used.add(name[0]);
   const rng={value:siteSeed(seed,`${key}:resources`)},localSeed=integer(rng,0,0xffffffff),regional=regionProfile(city.theater);
   const basePopulation=integer(rng,350,700);
   const population=Math.max(250,Math.min(Math.round(city.population/5/50)*50,Math.round(basePopulation*band.population*regional.population/50)*50));
   const foodNeed=Math.max(2,Math.ceil(population/350));
   const reserveExtra=integer(rng,1,3);
   const storedFood=Math.min(12,foodNeed*2+reserveExtra);
   const foodProduction=foodNeed+1+integer(rng,0,2);
   const treasury=Math.max(2,Math.round(integer(rng,3,7)*band.wealth*regional.trade));
   const person=rulersFor(city.theater)[integer(rng,0,rulersFor(city.theater).length-1)];
   const angle=range(rng,0,Math.PI*2),distance=range(rng,.12,.22);
   result.push({id:`generated-city-village:${city.id}:${index}`,type:'village',theater:city.theater,
    coordinates:[city.coordinates[0]+Math.cos(angle)*distance,city.coordinates[1]+Math.sin(angle)*distance],
    name,historical:false,procedural:true,proceduralVillage:true,proceduralCityVillage:true,spatialAccuracy:'fictional_approximate_point',
    description:['Fictional village in this city-state’s limited hinterland. Its location and production are gameplay estimates, not a historical settlement or a claim to the surrounding theater.','城邦有限腹地中生成的架空村落。地点与生产为游戏估计，不代表史实聚落，也不主张整个周围战区。'],
    sponsor:city.id,militia:Math.round(population*(.025+band.skill[0]*.005)/10)*10,fort:0,treasury,food:storedFood,seed:localSeed,
    village:{population,leader:[`Elder ${person[0]}`,`${person[1]}村长`],leaderBornYear:year-integer(rng,35,60),specialty:['grain','谷物'],storedFood,
     foodProduction,foodNeed,granary:0,irrigation:0,market:0,well:0,road:0,wall:0,shrine:0,agriculture:0,workshop:0,
     satisfaction:integer(rng,55,75),security:integer(rng,50,70),marketAccess:integer(rng,35,65),project:null,localIssue:null}});
  }
 }
 return result;
}

export function generatedNomadicCommunities(seed,difficulty,availableTheaters,startYear=-49){
 const band=LOCAL_GENERATION_BANDS[difficulty]||LOCAL_GENERATION_BANDS.standard,countBand=NOMADIC_GENERATION_BANDS[difficulty]||NOMADIC_GENERATION_BANDS.standard;
 const rng={value:(seed^0x9e3779b9)>>>0},ranges=weightedOrder(rng.value,NOMADIC_RANGES.filter(range=>range.camps.every(camp=>availableTheaters.has(camp.theater))).map(range=>({...range})),route=>route.camps.reduce((total,camp)=>total+regionProfile(camp.theater).nomad,0)/route.camps.length);
 const count=Math.min(ranges.length,integer({value:mixedSeed(seed,'nomad-count')},...countBand));
 next(rng);
 return ranges.slice(0,count).map(route=>{
  const stems=stemsFor(route.camps[0].theater),names=rulersFor(route.camps[0].theater),stem=stems[integer(rng,0,stems.length-1)],title=NOMAD_TITLES[integer(rng,0,NOMAD_TITLES.length-1)],person=names[integer(rng,0,names.length-1)];
  const regional=regionProfile(route.camps[0].theater),people=integer(rng,1000,3200)*regional.population;
  const {population,militia,treasury,food}=openingStrength(rng,people,band,regional.trade/550,regional.food/800);
  const camps=route.camps.map(camp=>({theater:camp.theater,coordinates:[...camp.coordinates]}));
  return {id:`generated-nomad:${route.id}`,type:'nomadic',theater:camps[0].theater,coordinates:[...camps[0].coordinates],name:[`${stem[0]} ${title[0]}`,`${stem[1]}${title[1]}`],
   historical:false,procedural:true,proceduralNomad:true,spatialAccuracy:'fictional_approximate_point',
   description:[...route.geographicContext],contextSource:route.contextSource,
   ruler:{id:`local-ruler:nomad:${route.id}`,name:[`Herd Elder ${person[0]}`,`${person[1]}牧群长老`],birthYear:startYear-integer(rng,28,64),personality:PERSONALITIES[integer(rng,0,PERSONALITIES.length-1)],fictional:true},
   government:'seasonal_camp',population,militia,treasury,food,fort:0,strategy:integer(rng,...band.skill),herds:Math.max(4,Math.round(population/250)),
   seasonalRange:camps,rangeIndex:0,pastureRights:{},waterSecurity:integer(rng,50,80),maxFootholdLevel:0,seed:integer(rng,0,0xffffffff)};
 });
}

export function generatedWildernessSites(seed,availableTheaters){
 const rng={value:(seed^0x85ebca6b)>>>0},sites=weightedOrder(rng.value,WILDERNESS_SITES.filter(site=>availableTheaters.has(site.theater)).map(site=>({...site})),site=>regionProfile(site.theater).wilderness);
 const count=Math.min(sites.length,integer({value:mixedSeed(seed,'wilderness-count')},3,4));
 next(rng);
 return sites.slice(0,count).map((site,index)=>{
  const label=WILDERNESS_NAMES[integer(rng,0,WILDERNESS_NAMES.length-1)],kind=WILDERNESS_KINDS[site.kind];
  return {id:`generated-wilderness:${site.theater}`,type:'wilderness',theater:site.theater,coordinates:[...site.coordinates],
   name:[`${label[0]} · ${kind[0]}`,`${kind[1]}·${label[1]}`],historical:false,procedural:true,proceduralWilderness:true,spatialAccuracy:'fictional_approximate_point',
   description:site.geographicContext||['Simulated sparse or difficult terrain in this broad theater. This point is approximate; it is not proof of empty land or a free sovereign claim.','此广域战区内模拟的稀疏或难行地带。地点为近似点，不代表无人土地或可自由取得的主权。'],
   ...(site.contextSource?{contextSource:site.contextSource}:{}),
   wilderness:{kind:site.kind,passability:site.passability,settlement:site.settlement,occupancy:site.occupancy,populationEstimate:integer(rng,0,site.occupancy==='sparse'?180:90),surveyedBy:{},surveyProject:null},
   maxFootholdLevel:site.settlement==='none'?0:1,seed:integer(rng,0,0xffffffff),generatedIndex:index};
 });
}

// A save can contain legacy prose or an edited URL. Use the static
// catalogue for links, including nomads after a seasonal move.
export function regionalSource(entity){
 if(!entity?.procedural)return null;
 if(entity.proceduralNomad)return NOMADIC_RANGES.find(r=>entity.id==='generated-nomad:'+r.id)?.contextSource??null;
 if(entity.proceduralIndependentVillage)return INDEPENDENT_VILLAGE_SITES.find(v=>
  v.theater===entity.theater&&entity.id==='generated-independent-village:'+v.theater)?.contextSource??null;
 if(entity.proceduralWilderness)return WILDERNESS_SITES.find(w=>
  w.theater===entity.theater&&entity.id==='generated-wilderness:'+w.theater)?.contextSource??null;
 return LOCAL_GENERATION_SITES.find(p=>p.theater===entity.theater&&entity.id==='generated:'+(p.id||p.theater))?.contextSource??null;
}

export function historicalLocalProfile(seed,difficulty,type,scale=1){
 const band=LOCAL_GENERATION_BANDS[difficulty]||LOCAL_GENERATION_BANDS.standard;
 return profile({value:seed>>>0},type,scale,band);
}
