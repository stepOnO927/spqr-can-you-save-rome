// Broad modern physiographic labels, placed for orientation rather than
// reconstructed 49 BCE political or settlement geography.
export const physicalLabels=[
 {id:'mediterranean-overview',kind:'sea',point:[17.5,34.3],en:'Mediterranean Sea',zh:'地中海',overviewEn:'MARE INTERNVM',overviewSubtitle:true,minZoom:3.6,maxZoom:5.25},
 {id:'mediterranean',kind:'sea',point:[30,31.45],en:'Mediterranean Sea',zh:'地中海'},
 {id:'tyrrhenian',kind:'sea',point:[11.3,40.5],en:'Tyrrhenian Sea',zh:'第勒尼安海',overviewEn:'MARE TYRRHENVM',minZoom:4.25},
 {id:'adriatic',kind:'sea',point:[16.2,42.4],inset:[14.25,43.5],shortEn:'Adriatic',en:'Adriatic Sea',zh:'亚得里亚海',overviewEn:'MARE ADRIATICVM',minZoom:4.8,maxZoom:8.3},
 {id:'northern-adriatic',kind:'sea',point:[13.0,44.3],en:'Northern Adriatic',zh:'北亚得里亚海',minZoom:8.3},
 {id:'ligurian',kind:'sea',point:[8.6,43.75],en:'Ligurian Sea',zh:'利古里亚海',minZoom:8.3},
 {id:'ionian',kind:'sea',point:[19.1,37.2],en:'Ionian Sea',zh:'爱奥尼亚海',overviewEn:'IONIVM MARE',minZoom:5.1},
 {id:'aegean',kind:'sea',point:[24.3,36.6],en:'Aegean Sea',zh:'爱琴海',overviewEn:'AEGAEVM MARE',minZoom:5.1},
 // Strabo distinguishes the Myrtoan waters west of the Cyclades from the
 // broader Aegean. This name orients close views; it is not a surveyed edge.
 {id:'myrtoan',kind:'sea',point:[23.9,37.35],en:'Myrtoan Sea',zh:'米尔托翁海',minZoom:7.9,maxZoom:9.5},
 {id:'iberian-peninsula',kind:'land',point:[-4.4,40.0],compactBelow:4.15,en:'Iberian Peninsula',zh:'伊比利亚半岛',minZoom:3.6,maxZoom:5.25},
 // Broad geographic captions for the atlas-only view. Their anchors aid
 // orientation; they do not outline faction control or ancient provinces.
 {id:'region-gaul',kind:'region',point:[2.1,47.1],en:'Gaul',zh:'高卢',overviewEn:'GALLIA',minZoom:3.6,maxZoom:6.2},
 {id:'region-italy',kind:'region',point:[14.0,41.3],en:'Italy',zh:'意大利',overviewEn:'ITALIA',minZoom:4.15,maxZoom:6.2},
 {id:'region-balkans',kind:'region',point:[23.5,44.0],en:'Balkan Peninsula',zh:'巴尔干半岛',overviewEn:'BALKANS',minZoom:3.6,maxZoom:4.1},
 {id:'region-anatolia',kind:'region',point:[33.4,39.2],en:'Anatolia',zh:'安纳托利亚',overviewEn:'ANATOLIA',minZoom:3.6,maxZoom:6.2},
 {id:'region-syria',kind:'region',point:[37.8,35.5],en:'Syria',zh:'叙利亚',overviewEn:'SYRIA',minZoom:3.6,maxZoom:6.2},
 {id:'region-egypt',kind:'region',point:[28.8,26.6],en:'Egypt',zh:'埃及',overviewEn:'AEGYPTVS',minZoom:3.6,maxZoom:6.2},
 {id:'sahara',kind:'land',point:[3.0,27.4],en:'Sahara',zh:'撒哈拉沙漠',minZoom:3.6,maxZoom:5.25},
 {id:'pyrenees',kind:'mountain',point:[0.4,42.75],en:'Pyrenees',zh:'比利牛斯山脉',minZoom:4.1,maxZoom:5.25},
 {id:'atlas-mountains',kind:'mountain',point:[-3.7,33.65],en:'Atlas Mountains',zh:'阿特拉斯山脉',minZoom:4.1,maxZoom:5.25},
 {id:'balkan-mountains',kind:'mountain',point:[25.5,43.2],en:'Balkan Mountains',zh:'巴尔干山脉',minZoom:4.1,maxZoom:5.25},
 {id:'taurus-mountains',kind:'mountain',point:[35.1,37.45],en:'Taurus Mountains',zh:'托罗斯山脉',minZoom:4.1,maxZoom:5.25},
 // Regional labels describe broad terrain, not period political boundaries.
 {id:'eastern-taurus',kind:'mountain',point:[38.65,39.3],en:'Eastern Taurus',zh:'东托罗斯山脉',minZoom:7.2,maxZoom:8.9},
 {id:'upper-mesopotamia',kind:'land',point:[39.25,36.45],en:'Upper Mesopotamia',zh:'上美索不达米亚',minZoom:7.2,maxZoom:8.9},
 {id:'corsica',kind:'island',point:[9.1,42.15],en:'Corsica',zh:'科西嘉岛',overviewEn:'CORSICA',minZoom:5.1,maxZoom:7.4},
 {id:'sardinia',kind:'island',point:[9.05,40.15],en:'Sardinia',zh:'撒丁岛',overviewEn:'SARDINIA',minZoom:5.1,maxZoom:7.4},
 {id:'sicily',kind:'island',point:[14.15,37.65],en:'Sicily',zh:'西西里岛',overviewEn:'SICILIA',minZoom:5.1,maxZoom:7.4},
 {id:'crete',kind:'island',point:[24.8,35.2],en:'Crete',zh:'克里特岛',overviewEn:'CRETA',minZoom:5.1,maxZoom:7.4},
 {id:'cyprus',kind:'island',point:[33.2,35.05],en:'Cyprus',zh:'塞浦路斯岛',overviewEn:'CYPRVS',minZoom:5.1,maxZoom:7.4},
 {id:'euboea',kind:'island',point:[23.87,38.53],en:'Euboea',zh:'优卑亚岛',minZoom:8.3},
 {id:'andros',kind:'island',point:[24.86,37.85],en:'Andros',zh:'安德罗斯岛',minZoom:8.3},
 {id:'tenos',kind:'island',point:[25.11,37.59],en:'Tenos',zh:'提诺斯岛',minZoom:8.3},
 {id:'black-sea',kind:'sea',point:[33.0,43.1],en:'Black Sea',zh:'黑海',overviewEn:'PONTVS EVXINVS',overviewSubtitle:true,minZoom:3.6},
 {id:'caspian-sea',kind:'sea',point:[50.25,42.2],compactBelow:5,en:'Caspian Sea',zh:'里海',minZoom:3.6,maxZoom:7.5},
 // These names identify modern reference lake polygons, not surveyed 49 BCE shores.
 {id:'lake-van',kind:'lake',point:[42.9,38.65],en:'Lake Van',zh:'凡湖',minZoom:8.0},
 {id:'lake-urmia',kind:'lake',point:[45.47,37.75],en:'Lake Urmia',zh:'乌尔米耶湖',minZoom:8.0},
 // This anchor follows the named Ebro reach in the bundled Natural Earth
 // river line downstream of Salduie; it makes the close Iberian valley legible.
 {id:'loire',kind:'river',point:[3.65789,46.68594],en:'Liger (Loire)',zh:'利格尔河（卢瓦尔河）',minZoom:8.1},
 {id:'allier',kind:'river',point:[3.32677,46.49119],en:'Elaver (Allier)',zh:'埃拉维尔河（阿列河）',minZoom:8.1},
 {id:'ebro',kind:'river',point:[-0.55,41.52],en:'Ebro River',zh:'埃布罗河',minZoom:8.25},
 {id:'nile-delta',kind:'land',point:[30.45,31.05],en:'Nile Delta',zh:'尼罗河三角洲'},
 {id:'western-desert',kind:'land',point:[29.7,30.95],en:'Western Desert',zh:'西部沙漠'},
 {id:'alps',kind:'mountain',point:[10.5,46.7],en:'Alps',zh:'阿尔卑斯山',overviewEn:'A L P E S',minZoom:4.1},
 {id:'benacus',kind:'lake',point:[10.66,45.61],en:'Benacus',zh:'贝纳库斯湖',minZoom:8.15},
 {id:'bolsena',kind:'lake',point:[11.92806,42.59306],en:'Lake Bolsena',zh:'博尔塞纳湖',minZoom:8.7},
 {id:'bracciano',kind:'lake',point:[12.2314,42.1225],en:'Lake Bracciano',zh:'布拉恰诺湖',minZoom:8.7},
 {id:'fucinus',kind:'lake',point:[13.547222,41.995],en:'Lacus Fucinus · approx.',zh:'富奇诺湖 · 约略',minZoom:8.4},
 {id:'po-plain',kind:'land',point:[10.5,45.1],en:'Po Plain',zh:'波河平原',minZoom:7.7},
 {id:'apennines',kind:'land',point:[13.3,42.9],en:'Apennines',zh:'亚平宁山脉',overviewEn:'APENNINVS',minZoom:4.8,maxZoom:8.3},
 {id:'apennines-north',kind:'land',point:[12.34,43.86],en:'Apennines',zh:'亚平宁山脉',minZoom:8.3},
 {id:'apennines-central',kind:'land',point:[13.3,42.9],en:'Apennines',zh:'亚平宁山脉',minZoom:8.3},
 {id:'apennines-south',kind:'land',point:[15.45,40.45],en:'Apennines',zh:'亚平宁山脉',minZoom:8.3},
 {id:'anatolian-plateau',kind:'land',point:[32.1,38.5],en:'Anatolian Plateau',zh:'安纳托利亚高原'}
];
