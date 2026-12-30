import {REGIONS as LEGACY_REGIONS,ROUTES as LEGACY_ROUTES} from './data.js';
import LAND_CORRIDORS from './land-corridors.js';
import SEA_CORRIDORS from './sea-corridors.js?v=20261231';

// Settlement anchors define operational territories, not asserted ancient
// administrative boundaries. Coordinates were manually curated as approximate
// ancient-site positions; this is game data, not a surveyed historical GIS.
const rows=`cisalpine|Ravenna|拉文纳|12.2035|44.4184|plain|port,road,grain
cisalpine|Mediolanum|梅迪奥拉努姆|9.1900|45.4642|plain|road,grain
cisalpine|Aquileia|阿奎莱亚|13.3683|45.7680|plain|port,road
cisalpine|Placentia|普拉森提亚|9.6930|45.0526|plain|road,river,grain
cisalpine|Bononia|博诺尼亚|11.3430|44.4940|plain|road,grain
cisalpine|Mutina|穆提纳|10.9250|44.6450|plain|road,grain
cisalpine|Verona|维罗纳|10.9930|45.4380|plain|road,river,grain
cisalpine|Patavium|帕塔维乌姆|11.8768|45.4064|plain|road,river,grain
italiaN|Ariminum|阿里米努姆|12.57028|44.05963|plain|port,road,grain
italiaN|Pisae|皮萨|10.4000|43.7167|plain|port,road,grain
italiaN|Arretium|阿雷提乌姆|11.8828|43.4633|hills|road,stone
italiaN|Perusia|佩鲁西亚|12.3888|43.1107|hills|road,stone
italiaN|Ancona|安科纳|13.510256|43.625323|hills|port,road,timber
italiaN|Spoletium|斯波莱提乌姆|12.7385|42.7405|hills|road,stone
roma|Roma|罗马|12.4964|41.9028|urban|road,river,stone
roma|Ostia|奥斯提亚|12.287656|41.7548549|plain|port,road,grain
roma|Tibur|提布尔|12.7989|41.9630|hills|road,stone
roma|Praeneste|普拉埃内斯特|12.8853|41.8394|hills|road,stone
roma|Tarracina|塔拉基纳|13.2488651|41.2912168|plain|port,road,grain
italiaS|Brundisium|布伦迪西姆|17.946867|40.641136|plain|port,road,grain
italiaS|Capua|卡普亚|14.2128|41.1050|plain|road,grain
italiaS|Neapolis|那不勒斯|14.25287|40.839995|urban|port,road,stone
italiaS|Beneventum|贝内文图姆|14.7826|41.1298|hills|road,grain
italiaS|Tarentum|塔兰托|17.228553|40.476034|plain|port,road,grain
italiaS|Canusium|卡努西乌姆|16.0667|41.2181|plain|road,grain
italiaS|Rhegium|雷吉乌姆|15.6500|38.1140|hills|port,road,timber
sicilia|Syracuse|叙拉古|15.29382|37.05963|plain|port,grain
sicilia|Messana|墨萨纳|15.5555232|38.1923323|hills|port,road,grain
sicilia|Panormus|帕诺尔穆斯|13.3614|38.1157|plain|port,grain
sicilia|Agrigentum|阿格里真图姆|13.5765|37.3111|hills|port,grain
gaul|Alesia|阿莱西亚|4.4915|47.5360|hills|road,stone
gaul|Lugdunum|卢格杜努姆|4.8357|45.7640|hills|road,river,grain
gaul|Bibracte|比布拉克特|4.0380|46.9230|forest|road,timber,metal
gaul|Avaricum|阿瓦里库姆|2.3960|47.0810|plain|road,grain
gaul|Cenabum|凯纳布姆|1.9040|47.9020|plain|road,river,grain
gaul|Gergovia|热尔戈维亚|3.1360|45.7200|hills|road,stone
gaul|Lutetia|卢泰提亚|2.3520|48.8560|plain|river,road,grain
gaul|Durocortorum|杜罗科尔托鲁姆|4.0310|49.2580|plain|road,grain
gaul|Vesontio|维松提奥|6.0250|47.2380|hills|river,road
gaul|Burdigala|布尔迪加拉|-.5790|44.8378|plain|port,river,grain
narbo|Tolosa|托洛萨|1.4440|43.6040|plain|road,river,grain
gaul|Samarobriva|萨马罗布里瓦|2.3000|49.8900|plain|river,road,grain
narbo|Narbo|纳博|3.0030|43.1840|plain|port,road,grain
narbo|Massilia|马西利亚|5.365307|43.299467|plain|port,road,grain
narbo|Nemausus|内毛苏斯|4.3600|43.8360|plain|road,grain
narbo|Arelate|阿雷拉特|4.6280|43.6760|plain|port,river,grain
narbo|Vienna|维恩纳|4.8750|45.5250|hills|road,river,grain
narbo|Carcaso|卡尔卡索|2.3500|43.2130|hills|road,stone
narbo|Forum Iulii|尤利乌斯广场|6.7360|43.4330|plain|port,road,grain
narbo|Glanum|格拉努姆|4.8320|43.7740|hills|road,stone
hispaniaN|Tarraco|塔拉科|1.258058|41.119196|hills|port,road,grain
hispaniaN|Ilerda|伊莱尔达|.6200|41.6170|plain|river,road,grain
hispaniaN|Osca|奥斯卡|-.4080|42.1400|hills|road,grain
hispaniaN|Salduie|萨尔杜伊|-.8810|41.6500|plain|river,road,grain
hispaniaN|Saguntum|萨贡图姆|-.275887|39.676219|hills|port,road,stone
hispaniaN|Valentia|瓦伦提亚|-.37564|39.47533|plain|port,road,grain
hispaniaN|Carthago Nova|新迦太基|-.9860|37.6050|hills|port,road,metal
hispaniaN|Numantia|努曼提亚| -2.4480|41.8080|hills|road,stone
hispaniaN|Bilbilis|比尔比利斯| -1.6500|41.3530|hills|road,metal
hispaniaN|Emporiae|恩波里埃|3.11709|42.13289|plain|port,road,grain
hispaniaS|Corduba|科尔杜巴| -4.7800|37.8880|plain|river,road,grain
hispaniaS|Hispalis|希斯帕利斯| -5.9940|37.3890|plain|port,river,grain
hispaniaS|Gades|加德斯| -6.294444|36.528381|plain|port,road,grain
hispaniaS|Italica|伊塔利卡| -6.0440|37.4380|plain|road,grain
hispaniaS|Astigi|阿斯提吉| -5.0800|37.5410|plain|road,grain
hispaniaS|Malaca|马拉卡| -4.4200163|36.7196484|hills|port,road,grain
hispaniaS|Castulo|卡斯图洛| -3.6280|38.0470|hills|road,metal
hispaniaS|Munda|蒙达| -4.7600|37.2750|hills|road,stone
hispaniaS|Metellinum|梅特利努姆| -5.9630|38.9610|plain|road,grain
hispaniaS|Olisipo|奥利西波| -9.1400|38.7220|plain|port,road,grain
illyricum|Salona|萨洛纳|16.4900|43.5400|hills|port,road,stone
illyricum|Iader|伊阿德尔|15.2310|44.1190|hills|port,road,timber
illyricum|Narona|纳罗纳|17.6200|43.0400|hills|port,road,stone
illyricum|Scodra|斯科德拉|19.5100|42.0670|hills|river,road,timber
illyricum|Epidaurum|埃皮达鲁姆|18.2670|42.5810|hills|port,road,stone
epirus|Dyrrhachium|狄拉希乌姆|19.44594|41.31497|hills|port,road,stone
epirus|Apollonia|阿波罗尼亚|19.4700|40.7300|hills|port,road,grain
epirus|Buthrotum|布特林图姆|20.0200|39.7450|hills|port,road,timber
epirus|Ambracia|安布拉基亚|20.9870|39.1600|hills|river,road,grain
epirus|Phoenice|腓尼基|20.0600|39.9150|hills|road,timber
achaia|Athenae|雅典|23.7275|37.9838|urban|road,stone
achaia|Patrae|帕特雷|21.7340|38.2460|plain|port,road,grain
achaia|Delphi|德尔斐|22.5010|38.4820|hills|road,stone
achaia|Thebae|底比斯|23.3200|38.3250|plain|road,grain
achaia|Larissa|拉里萨|22.4190|39.6390|plain|road,grain
anatolia|Ephesus|以弗所|27.3410|37.9390|plain|port,road,grain
anatolia|Smyrna|士麦那|27.1420|38.4230|plain|port,road,grain
anatolia|Pergamum|帕加马|27.1840|39.1200|hills|road,stone
anatolia|Miletus|米利都|27.2780|37.5310|plain|port,road,grain
anatolia|Sardis|萨尔迪斯|28.0400|38.4880|plain|river,road,grain
anatolia|Halicarnassus|哈利卡纳苏斯|27.423881|37.037892|hills|port,road,stone
anatolia|Sinope|锡诺普|35.143|42.025|hills|port,road,timber
galatia|Gordion|戈尔迪翁|31.9900|39.6540|plain|road,grain
galatia|Ancyra|安基拉|32.8600|39.9330|hills|road,stone
galatia|Pessinus|佩西努斯|31.5836|39.3329|hills|road,stone
bosporus|Panticapaeum|潘提卡帕伊翁|36.4700|45.3500|plain|port,road,grain
bosporus|Phanagoria|法纳戈里亚|36.9597|45.2763|plain|port,grain
armenia|Artaxata|阿尔塔克萨塔|44.5800|39.8850|hills|road,stone
armenia|Tigranocerta|提格拉诺刻尔塔|41.0000|37.9200|hills|road,metal
armenia|Armavir|阿尔马维尔|44.0336|40.0816|plain|road,grain
africa|Utica|乌提卡|10.0630|37.0560|plain|port,road,grain
africa|Hadrumetum|哈德鲁梅图姆|10.637786|35.824966|plain|port,road,grain
africa|Thapsus|塔普苏斯|11.0428|35.622788|plain|port,road,grain
africa|Leptis Magna|大莱普提斯|14.2930|32.6380|plain|port,road,grain
numidia|Cirta|基尔塔|6.6140|36.3650|hills|road,grain
numidia|Zama|扎马|9.285786|36.111664|plain|road,grain
numidia|Theveste|特韦斯特|8.1230|35.4040|hills|road,stone
mauretania|Iol|伊奥尔|2.1900|36.6070|plain|port,road,grain
mauretania|Tingis|廷吉斯| -5.8040|35.7670|hills|port,road,grain
egypt|Alexandria|亚历山大里亚|29.9187|31.2001|urban|port,road,grain
egypt|Memphis|孟菲斯|31.2500|29.8500|plain|river,road,grain
egypt|Pelusium|佩卢西乌姆|32.5500|31.0300|plain|port,road,grain
syria|Antioch|安条克|36.1600|36.2000|urban|river,road,grain
syria|Laodicea|劳迪基亚|35.782047|35.513994|plain|port,road,grain
syria|Apamea|阿帕梅亚|36.4000|35.4200|plain|river,road,grain
syria|Damascus|大马士革|36.2900|33.5100|plain|road,grain
parthia|Seleucia|塞琉西亚|44.5200|33.1000|plain|river,road,grain
parthia|Ecbatana|埃克巴坦那|48.5100|34.8000|hills|road
parthia|Arbela|阿尔贝拉|44.0100|36.1900|plain|road,grain
parthia|Susa|苏萨|48.2500|32.1900|plain|river,road,grain
africa|Cyrene|昔兰尼|21.8583|32.8250|hills|road,grain,hellenic`;

const parsed=rows.split('\n').map((line,index)=>{const [macro,en,zh,lon,lat,terrain,tags]=line.split('|');return {id:index===0?macro:`t${String(index+1).padStart(3,'0')}`,macro,site:[en,zh],lon:Number(lon),lat:Number(lat),terrain,tags:tags.split(',')}});
// The first item in each group keeps the legacy identifier so characters,
// reports and objectives can be mapped without altering their meaning.
for(const macro of new Set(parsed.map(x=>x.macro))){
 const legacyAnchor=macro==='narbo'?'Narbo':null;
 const first=parsed.find(x=>x.macro===macro&&(!legacyAnchor||x.site[0]===legacyAnchor));
 first.id=macro;
}
export const GRAND_SITES=parsed;
export const GRAND_GROUPS=Object.fromEntries([...new Set(parsed.map(x=>x.macro))].map(id=>[id,parsed.filter(x=>x.macro===id)]));
const point=(lon,lat)=>({x:(lon+12)/62*1200,y:(55-lat)/31*650});
// Reproject old anchors only. Keep ongoing marches, region IDs and control.
export function migrateEasternSites(s){
 if(!s.grandMap)return;
 for(const [id,x,y] of [['t095',31.501,39.366],['t097',36.83,45.19],['t100',44.04,40.15]]){
  const region=s.regions.find(r=>r.id===id);
  if(region?.lon!==x||region.lat!==y)continue;
  const {lon,lat}=GRAND_SITES.find(site=>site.id===id);
  Object.assign(region,{lon,lat,...point(lon,lat)});
 }
}
export function grandRegionsFrom(legacyRegions){
 const old=Object.fromEntries(legacyRegions.map(r=>[r.id,r]));
 return GRAND_SITES.map((site,index)=>{const base=old[site.macro],count=GRAND_GROUPS[site.macro].length,urban=site.terrain==='urban',tags=site.tags;
  return {...base,id:site.id,macro:site.macro,site:[...site.site],name:[...site.site],lon:site.lon,lat:site.lat,...point(site.lon,site.lat),terrain:site.terrain,
   food:Math.max(.15,base.food/count*(tags.includes('grain')?1.25:.7)),tax:Math.max(.15,base.tax/count*(urban?1.6:tags.includes('port')?1.18:.88)),
   population:Math.round((urban?85000:tags.includes('grain')?43000:24000)*(index%4===0?1.13:1)),resource:tags.includes('timber')?'timber':tags.includes('metal')?'metal':tags.includes('stone')?'stone':'grain',metalDeposit:tags.includes('metal'),
   port:tags.includes('port'),river:tags.includes('river'),road:tags.includes('road'),
   culture:tags.includes('hellenic')?'hellenic':['egypt','parthia','armenia','bosporus','galatia'].includes(site.macro)?site.macro:['africa','numidia','mauretania'].includes(site.macro)?'north-african':['achaia','epirus','anatolia'].includes(site.macro)?'hellenic':'roman-local',
   religion:['egypt','parthia','armenia','bosporus','galatia'].includes(site.macro)?site.macro:'local-cults',integration:['caesar','senate'].includes(base.owner)&&!['egypt','parthia','armenia','bosporus','galatia'].includes(site.macro)?65:55,civicSatisfaction:base.loyalty,city:site.site[0],fort:site.id===site.macro?base.fort:urban?1:0,
   supply:Math.max(4,Math.round(base.supply/count*3)+(urban?3:0)+(tags.includes('port')?2:0)),loyalty:base.loyalty,owner:base.owner,buildings:site.id===site.macro?[...(base.buildings||[])]:[]};
 });
}
const km=(a,b)=>Math.hypot((a.lon-b.lon)*Math.cos((a.lat+b.lat)/2*Math.PI/180),a.lat-b.lat);
const edgeKey=(a,b)=>[a,b].sort().join(':');
// Ancient sources identify these as military river obstacles, while the
// operational links remain approximate rather than surveyed Republican roads.
// Caesar, Civil Wars 1.40–41: Sicoris bridges near Ilerda (49 BCE).
// Polybius, Histories 3.97.6: the Ebro crossing en route to Saguntum
// (an earlier campaign, not evidence for a specific bridge in 49 BCE).
// Nemausus lies west of the Rhône and Vienna's game anchor is on the east
// bank. Ancient Vienna occupied both banks; this is an operational link, not
// a claim that a specific 49 BCE road or bridge crossed at Vienna itself.
// The Ravenna–Aquileia coastal corridor traverses the Po–Adige delta system.
// Its waypoint path and crossing delay are abstractions: the ancient shoreline,
// channel locations and army-scale crossing facilities are not established.
// Arrian, Anabasis 3.7–8 supplies a parallel for crossing both major
// rivers between Syria and the approaches to Arbela, not a 49 BCE itinerary.
const TWO_RIVER_LINKS=new Set([edgeKey('syria','t119'),edgeKey('t115','t119')]);
// Caesar, Gallic War 7.34–35 and 7.53–56. The Loire and Allier
// obstruct the eastern approaches to the Gergovia game anchor independently.
const LOIRE_ALLIER_LINKS=new Set(['t032','t033','t047'].map(id=>edgeKey(id,'t036')));
const LUSITANIAN_LINKS=new Set([edgeKey("t069","t070"),edgeKey("t064","t070")]);
const DOUBLE_CROSSINGS=new Set([edgeKey('roma','t014'),edgeKey('t049','t002'),...LUSITANIAN_LINKS,...TWO_RIVER_LINKS,...LOIRE_ALLIER_LINKS,edgeKey('t040','t034')]);
const easternCrossings={
 'armenia:t099':[1,'Araxes','阿拉斯河'],
 't090:t092':[2,'Sangarius twice','两渡桑加里奥斯河'],
 't088:t092':[2,'Sangarius and Macestus','桑加里奥斯河与马刻斯托斯河'],
 't099:t100':[2,'Araxes and Arsanias','阿拉斯河与阿尔萨尼亚斯河'],
 'mauretania:t109':[1,'Moulouya','穆卢耶河'],
 't111:t112':[1,'Nile at Memphis','孟菲斯附近的尼罗河'],
 'egypt:t112':[2,'Western and eastern Nile Delta','尼罗河三角洲西部与东部水道'],
 't118:t120':[1,'Choaspes','科阿斯佩斯河'],
 ...Object.fromEntries(['syria:t092','t092:t114'].map(key=>[key,[2,'Sarus and Pyramus','萨罗斯河与皮拉莫斯河']])),
 't112:t116':[1,'Jordan','约旦河'],
 ...Object.fromEntries(['t092:t099','t094:t099','galatia:t099'].map(key=>[key,[4,'Halys twice, Euphrates and Tigris','两渡哈吕斯河、幼发拉底河与底格里斯河']])),
 't092:t100':[4,'Halys, Iris, upper Euphrates and Araxes','哈吕斯河、伊里斯河、幼发拉底河上游与阿拉斯河'],
 't099:t119':[3,'Tigris twice and Great Zab','两渡底格里斯河与大扎卜河']
};
const HISTORICAL_RIVER_CROSSINGS=new Map([
 ...Object.entries(easternCrossings).map(([key,[,en,zh]])=>[key,[en,zh]]),
 [edgeKey('roma','t014'),['Tiber at Rome and Ocriculum','罗马与奥克里库卢姆两处台伯河渡口']],
 [edgeKey('t049','t002'),['Po and Ticino','波河与提契诺河']],
 ...['t089','t091'].map(id=>[edgeKey('anatolia',id),['Maeander','迈安德河']]),
 [edgeKey('t023','t025'),['Aufidus','奥菲杜斯河']],
 ...['epirus','t077'].map(id=>[edgeKey('t074',id),['Drin','德林河']]),
 ...[...LUSITANIAN_LINKS].map(key=>[key,['Guadiana and Tagus','瓜迪亚纳河与塔霍河']]),
 [edgeKey('t053','t054'),['Ebro','埃布罗河']],
 [edgeKey('hispaniaN','t053'),['Sicoris','西科里斯河']],
 ...[['hispaniaS','t065'],['hispaniaS','t068'],['t062','t064'],['t063','t064'],
     ['t064','t065'],['t067','t068'],['t057','t067']].map(([a,b])=>[edgeKey(a,b),['Baetis','贝提斯河']]),
 ...[...LOIRE_ALLIER_LINKS].map(key=>[key,['Loire and Allier','卢瓦尔河与阿列河']]),
 [edgeKey('t033','t034'),['Loire','卢瓦尔河']],
 [edgeKey('t045','t046'),['Rhône','罗讷河']],
 [edgeKey('t045','t050'),['Rhône','罗讷河']],
 [edgeKey('t047','t050'),['Durance','迪朗斯河']],
 [edgeKey('t036','t040'),['Garonne–Dordogne lowlands','加龙河—多尔多涅河低地']],
 [edgeKey('t040','t034'),['Garonne–Dordogne lowlands and Vienne','加龙河—多尔多涅河低地与维埃纳河']],
 // Operational obstacles, not a count of modern channels. In the lower
 // plain the ancient Po and Adige network is treated as one crossing.
 [edgeKey('t004','t002'),['Po','波河']],
 [edgeKey('t006','t007'),['Po','波河']],
 [edgeKey('t002','t007'),['Mincio','明乔河']],
 [edgeKey('t007','t008'),['Adige','阿迪杰河']],
 [edgeKey('t008','t005'),['Po–Adige plain','波河—阿迪杰河平原']],
 ...[['italiaN','t011'],['t012','t014'],['t013','t012'],['t014','t011']]
  .map(([a,b])=>[edgeKey(a,b),['Upper Tiber','台伯河上游']]),
 ...[...TWO_RIVER_LINKS].map(key=>[key,['Tigris and Euphrates','底格里斯河与幼发拉底河']]),
 ...['t118','t119','t120'].map(id=>[edgeKey('parthia',id),['Tigris','底格里斯河']]),
 [edgeKey('hispaniaN','t052'),['Sicoris','西科里斯河']],
 [edgeKey('t052','t060'),['Sicoris','西科里斯河']],
 [edgeKey('hispaniaN','t055'),['Ebro','埃布罗河']],
 [edgeKey('t045','t047'),['Rhône','罗讷河']],
 [edgeKey('cisalpine','t003'),['Po–Adige delta','波河—阿迪杰河三角洲']]
]);
// An approximate operational crossing, not a surveyed 49 BCE road trace.
// Via Flaminia linked Rome and Ariminum through the Furlo gorge. The alignment
// via Spoletium is historically uncertain in 49 BCE; this does not depict
// Vespasian's later tunnel.
// Shared coastal approach and Apennine crossing toward Dertona. These
// bends model a route, not the later Augustan pavement of the Riviera.
const ligurianApproach=[[6.96,43.61],[7.24,43.75],[7.55,43.83],[7.81,43.9],[8.06,43.99],[8.24,44.18],[8.41,44.34],[8.72,44.46],[8.92,44.44],[8.91,44.56],[8.86,44.72],[8.86,44.91]];
// Inland approach east of the ancient Latmian Gulf, not across the modern delta.
const carianApproach=[[27.43,37.92],[27.53,37.85],[27.63,37.77],[27.68,37.71],[27.73,37.64],[27.78,37.54],[27.75,37.43],[27.68,37.38]];
const drinApproach=[[19.5,42.05],[19.52,41.94],[19.54,41.84],[19.61,41.78],[19.66,41.74],[19.68,41.65]];
// Schematic eastern and African march corridors. See docs/eastern-crossings.md.
const ponticDescent=[[35.05,41.95],[34.87,41.63],[34.27,41.14],[33.8,40.58]];
const cilicianRoad=[...ponticDescent,[33.28,39.92],[33.08,39.4],[34.05,38.4],[34.57,37.54],[34.79,37.28],[34.9,36.93],[35.32,37],[35.84,36.97],[36.24,37.07],[36.36,36.83],[36.29,36.58],[36.39,36.48],[36.34,36.3],[36.16,36.2]];
const melitene=[[35.5,38.74],[36.49,38.72],[37.22,38.86],[38.36,38.42],[38.77,38.37],[39.21,38.35],[39.95,37.94],[40.24,38.04],[40.62,38.09]];
const amanus=[[36.05,35.85],[35.96,35.61]];
const easternRoads={
 'armenia:t099':{waypoints:[[44.44,39.74],[44.23,39.48],[44.05,39.05],[43.55,38.55],[43.35,38.36],[42.96,38.26],[42.5,38.29],[42.03,38.35],[41.7,38.1],[41.32,38.01]]},
 't090:t092':{waypoints:[...ponticDescent.slice(0,2),[33.77,41.38],[32.61,41.2],[31.58,40.73],[30.41,40.69],[30.05,40.53],[30.12,39.81],[29.99,39.42],[29.42,38.92],[28.65,38.53]].reverse()},
 't088:t092':{waypoints:[...ponticDescent.slice(0,2),[33.77,41.38],[32.61,41.2],[31.58,40.73],[30.41,40.69],[30.05,40.53],[29.53,40.38],[28.84,40.14],[28.2,39.84],[27.88,39.65],[27.49,39.31]].reverse()},
 'armenia:t100':{waypoints:[[44.56,39.98],[44.39,40.12],[44.24,40.16]]},
 't099:t100':{waypoints:[[43.98,40.04],[43.7,39.82],[43.46,39.41],[42.84,39.18],[42.12,38.96],[42.03,38.55],[41.99,38.4],[41.7,38.1],[41.32,38.01]].reverse()},
 'mauretania:t109':{waypoints:[[1.35,36.27],[0.39,35.97],[-0.63,35.53],[-1.47,35.03],[-1.95,35.05],[-2.38,34.96],[-3.01,34.93],[-4,34.91],[-4.75,35.15],[-5.47,35.38]]},
 't111:t112':{waypoints:[[31.36,29.91],[31.31,30.13],[31.52,30.52],[31.97,30.62],[32.15,30.81]]},
 'egypt:t112':{waypoints:[[30.11,31.11],[30.48,30.93],[30.8,30.79],[31.04,30.69],[31.52,30.52],[31.97,30.62],[32.15,30.81]]},
 't118:t120':{waypoints:[[48.38,34.21],[48.32,33.91],[48.35,33.48],[48.1,33.13],[48.23,32.78],[48.35,32.47]]},
 'syria:t092':{waypoints:cilicianRoad.slice(0,-1).reverse()},
 't092:t114':{waypoints:[...cilicianRoad,...amanus]},
 't112:t116':{waypoints:[[36.08,33.33],[35.84,33.13],[35.63,33.01],[35.52,32.91],[35.3,32.7],[35.19,32.58],[34.94,32.46],[34.81,32.06],[34.65,31.72],[34.45,31.48],[34.3,31.35],[33.95,31.15],[32.9,31]].reverse()},
 't092:t099':{waypoints:[...ponticDescent,[35.83,40.25],[36.55,39.99],[37.22,39.91],[37.38,39.24],...melitene.slice(3)]},
 't092:t100':{waypoints:[...ponticDescent.slice(0,2),[35.68,41.39],[36.32,41.16],[36.9,41.12],[37.58,40.86],[38.34,40.71],[39.44,40.76],[39.68,40.86],[39.56,40.46],[40.21,40.25],[41.28,39.91],[41.87,39.98],[42.72,40.55],[43.1,40.6],[43.65,40.18]]},
 't099:t119':{waypoints:[[41.2,37.55],[41.28,37.21],[41.88,37.08],[42.24,36.76],[42.63,36.45],[43.06,36.32],[43.28,36.38],[43.68,36.32]]},
 't094:t099':{waypoints:[[33.42,39.84],[33.96,39.56],[34.52,39.13],...melitene]},
 'galatia:t099':{waypoints:[[32.37,39.58],[33.23,39.44],[33.98,39.37],[34.52,39.13],...melitene]}
};
const OPERATIONAL_CORRIDORS={
 ...easternRoads,
 'roma:t014':{existingBridges:2,waypoints:[[12.479,41.92],[12.46,41.945],[12.46,42.015],[12.49,42.14],[12.43,42.25],[12.416,42.384],[12.49,42.413],[12.52,42.52],[12.65,42.565]]},
 't023:t025':{waypoints:[[14.96,41.19],[15.18,41.24],[15.36,41.31],[15.63,41.31],[15.98,41.26],[16.046,41.239]]},
 'epirus:t074':{waypoints:[...drinApproach,[19.65,41.5],[19.5,41.37]].reverse()},
 'anatolia:t089':{waypoints:[...carianApproach,[27.58,37.4],[27.48,37.43],[27.39,37.45],[27.32,37.48]]},
 'anatolia:t091':{waypoints:[...carianApproach,[27.78,37.31],[27.7,37.23],[27.58,37.15],[27.45,37.05]]},
 't074:t077':{waypoints:[...drinApproach,[19.62,41.34],[19.55,40.9],[19.45,40.75]]},
 't002:t049':{waypoints:[...ligurianApproach,[9.02,45.01],[9.126,45.151],[9.17,45.21],[9.16,45.3]].reverse()},
 't004:t049':{waypoints:[...ligurianApproach,[9.12,44.99],[9.38,45.005],[9.59,45.025]].reverse()},
 // Schematic river-bank approaches, not surveyed Republican roads.
 'hispaniaS:t068':{waypoints:[[-4.779,37.854]]},
 'hispaniaS:t067':{waypoints:[[-4.71,37.975],[-4.38,38.081],[-4.13,38.105],[-3.89,38.09]]},
 't062:t063':{waypoints:[[-5.94,37.24],[-5.99,36.92],[-6.15,36.6],[-6.2,36.4]]},
 't069:t070':{waypoints:[[-6.09,39.04],[-6.69,39.015],[-7.18,39.02],[-8.53,39.19],[-8.72,39.24],[-9,38.95]]},
 't064:t070':{waypoints:[[-6.58,37.98],[-7.2,38.34],[-7.92,38.6],[-8.53,39.19],[-8.72,39.24],[-9,38.95]]},
 // Schematic approaches. Keep east of the Rhône until the Durance,
 // and north of the Marne bends on the road out of Lutetia.
 't047:t050':{waypoints:[[4.91,45.29],[4.96,45.05],[4.93,44.74],[4.84,44.39],[4.89,44.12],[4.92,43.96]]},
 't045:t046':{waypoints:[[4.52,43.764],[4.65,43.748]]},
 't037:t038':{waypoints:[[2.56,49.02],[2.87,49.12]]},
 // Approach Burdigala from the north side of the lower Dordogne.
 't036:t040':{waypoints:[[2.63,45.72],[1.92,45.52],[.77,45.19],[-.24,44.98],[-.51,44.89]]},
 't034:t040':{waypoints:[[1.27,46.47],[.52,45.66],[-.24,44.98],[-.51,44.89]]},
 // Keep the Ostia approaches on the left bank of the Tiber.
 'roma:t016':{waypoints:[[12.483,41.866],[12.479,41.825],[12.403,41.79],[12.341,41.777]]},
 't016:t017':{waypoints:[[12.341,41.777],[12.403,41.79],[12.479,41.825],[12.515,41.876]]},
 // Cross the Po once at Placentia and east of the Mincio confluence.
 't002:t004':{waypoints:[[9.56,45.21],[9.697,45.139]]},
 't006:t007':{waypoints:[[11.055,44.965],[11.075,45.153]]},
 // Leave Seleucia eastward before turning north. The straight link to
 // Arbela used to weave across four bends in the modern Tigris layer.
 'parthia:t119':{waypoints:[[44.74,33.36],[44.75,34.08]]},
 'italiaN:t014':{
  pass:'via-flaminia',
  waypoints:[[12.54,44.03],[12.59,43.98],[12.66,43.94],[12.76,43.9],[12.88,43.87],[13.017,43.84],[12.72,43.65],[12.67,43.41],[12.79,43.12],[12.7,42.95]]
 }
};
export function grandRoutes(){
 const links=new Map(),add=(a,b,kind='land')=>{if(a===b)return;const key=edgeKey(a.id,b.id);if(links.has(key))return;const sea=kind==='sea'||key===edgeKey('bosporus','t097'),source=sea?SEA_CORRIDORS[key]:OPERATIONAL_CORRIDORS[key]||LAND_CORRIDORS[key],waypoints=source?.waypoints?(a.id===key.split(':')[0]?source.waypoints:[...source.waypoints].reverse()):[],points=[a,...waypoints.map(([lon,lat])=>({lon,lat})),b];links.set(key,[a.id,b.id,sea?'sea':undefined,{distance:source?.distance??Math.round(points.slice(1).reduce((sum,p,i)=>sum+km(points[i],p),0)*111),river:!sea&&(HISTORICAL_RIVER_CROSSINGS.has(key)||a.tags.includes('river')&&b.tags.includes('river')),...(HISTORICAL_RIVER_CROSSINGS.has(key)?{riverName:HISTORICAL_RIVER_CROSSINGS.get(key),...(easternCrossings[key]?{riverCount:easternCrossings[key][0]}:DOUBLE_CROSSINGS.has(key)?{riverCount:2}:{})}:{}),road:!sea&&a.tags.includes('road')&&b.tags.includes('road'),mountain:!sea&&(!!source?.pass||a.terrain==='hills'&&b.terrain==='hills'),...(source?.pass?{pass:source.pass}:{}),...(source?.existingBridges?{existingBridges:source.existingBridges}:{}),...(sea&&key===edgeKey('epirus','t073')?{ancientRiverApproach:'Neretva'}:{}),...(sea&&key===edgeKey('t091','t112')?{ancientRiverApproach:'Pelusiac'}:{}),...(sea&&key===edgeKey('t062','t109')?{ancientRiverApproach:'Baetis'}:{}),...(sea&&key===edgeKey('t046','t060')?{ancientRiverApproach:'Fossa Mariana'}:{}),...(sea&&key===edgeKey('narbo','t044')?{ancientRiverApproach:'Atax lagoon'}:{}),...(waypoints.length?{waypoints}:{})}])};
 for(const sites of Object.values(GRAND_GROUPS)){
  const reached=[sites[0]],remaining=new Set(sites.slice(1));while(remaining.size){let best;for(const a of reached)for(const b of remaining)if(!best||km(a,b)<best.d)best={a,b,d:km(a,b)};add(best.a,best.b);reached.push(best.b);remaining.delete(best.b)}
  for(const a of sites)for(const b of sites.filter(x=>x!==a).sort((x,y)=>km(a,x)-km(a,y)).slice(0,2)){
   // Cyrene joins the long land corridor through Leptis, not a second
   // shortcut across the Gulf of Sidra to western Africa.
   if((a.id==='t121'||b.id==='t121')&&a.id!=='t104'&&b.id!=='t104')continue;
   add(a,b);
  }
 }
 for(const [from,to,kind] of LEGACY_ROUTES){const left=GRAND_GROUPS[from],right=GRAND_GROUPS[to];if(!left||!right)continue;let candidates=left.flatMap(a=>right.filter(b=>kind!=='sea'||a.tags.includes('port')&&b.tags.includes('port')).map(b=>({a,b,d:km(a,b)})));if(!candidates.length)continue;
  // Keep the charted Sinope to Phanagoria crossing when the new port position changes
  // which straight-line crossing happens to be shortest.
  const charted=({a,b})=>Number(kind==='sea'&&edgeKey(a.id,b.id)==='t092:t097');
  candidates.sort((x,y)=>charted(y)-charted(x)||x.d-y.d);
  for(const {a,b} of candidates.slice(0,kind==='sea'?1:2))add(a,b,kind)}
 // The mountain crossing connects these broad operational cells without
 // treating a generic straight-line hill edge as an attested Roman pass.
 add(GRAND_SITES.find(site=>site.id==='italiaN'),GRAND_SITES.find(site=>site.id==='t014'));
 // Additional operational embarkations between named ports. Their plotted
 // water corridors are derived separately from the modern land mask.
 for(const [from,to] of [['t091','t112'],['egypt','t114'],['egypt','t091'],['t016','t029'],['t022','t028'],['italiaS','epirus'],['t013','t072'],['t044','t060'],['narbo','t044'],['t024','t082'],['t016','t102'],['t055','mauretania'],['t091','t114'],['t010','t044'],['t016','africa'],['t029','africa'],['t024','sicilia'],['t057','mauretania'],['t013','illyricum'],['italiaS','t082'],['cisalpine','t013'],['t003','t072'],['t016','t022'],['t078','t082'],['t019','t029'],['t030','t102']]){
  const a=GRAND_SITES.find(site=>site.id===from),b=GRAND_SITES.find(site=>site.id===to);
  if(a?.tags.includes('port')&&b?.tags.includes('port'))add(a,b,'sea');
 }
 // Connect additional coastal embarkation points. Narona's Neretva approach
 // follows a historical navigable river, not today's GSHHG shoreline; the
 // route to Dyrrhachium is an operational coastal-sailing approximation.
 for(const [from,to] of [['italiaN','t072'],['t049','t060'],['hispaniaN','t044'],['t056','mauretania'],['anatolia','t082'],['t089','t087'],['t104','sicilia'],['t070','t063'],['t073','epirus'],['t062','t109'],['t046','t060']]){
  const a=GRAND_SITES.find(site=>site.id===from),b=GRAND_SITES.find(site=>site.id===to);
  if(a?.tags.includes('port')&&b?.tags.includes('port'))add(a,b,'sea');
 }
 return [...links.values()];
}
export const GRAND_ROUTES=grandRoutes();
// These are the army-scale sea crossings on the campaign map. River and
// lagoon harbors can still serve smaller fleets through the naval sea zones.
export function grandSeaDestinations(portId){
 return GRAND_ROUTES.filter(([a,b,kind])=>kind==='sea'&&(a===portId||b===portId)).map(([a,b])=>a===portId?b:a);
}
export function grandRouteCoordinates(from,to){
 const a=GRAND_SITES.find(site=>site.id===from),b=GRAND_SITES.find(site=>site.id===to),edge=GRAND_ROUTES.find(route=>route[0]===from&&route[1]===to||route[0]===to&&route[1]===from);
 if(!a||!b)return [];
 const waypoints=edge?.[3].waypoints||[];
 return [[a.lon,a.lat],...(edge?.[0]===from?waypoints:[...waypoints].reverse()),[b.lon,b.lat]];
}
export function grandRouteRiverApproachLegs(from,to){
 return SEA_CORRIDORS[edgeKey(from,to)]?.riverApproachLegs||0;
}
export const GRAND_COUNT=GRAND_SITES.length;
export const LEGACY_COUNT=LEGACY_REGIONS.length;
