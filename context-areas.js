// Hand-drawn WGS84 operational districts for the campaign. The cited texts
// establish the places, never the individual vertices. Separate components
// preserve islands, oases and intervening unassigned terrain.
const book='https://zh.wikisource.org/wiki/漢書/卷096上';
const han='https://zh.wikisource.org/wiki/漢書/卷028';
const southern='Hanshu 96A · Southern Route';
const districts=[
 ['bactra','Encyclopaedia Iranica · Bactria I','https://www.iranicaonline.org/articles/bactria/bactria-i-pre-islamic-period/',
  'Balkh oasis and southern approaches to the Oxus','巴尔赫绿洲与阿姆河南岸通道',
  [[65.71,36.75],[66.11,36.34],[66.62,36.21],[67.11,36.39],[67.43,36.32],[68.12,36.57],[68.39,36.91],[68.05,37.09],[67.46,37.18],[66.87,37.12],[66.35,37.29],[65.92,37.06]]],
 ['puli',southern,book,'Upper Tashkurgan valley, seat uncertain','塔什库尔干上游谷地，王治存疑',
  [[74.82,37.18],[75.02,37.05],[75.27,37.33],[75.34,37.61],[75.61,37.97],[75.39,38.22],[75.16,38.06],[75.03,37.78],[74.98,37.49]]],
 ['shache',southern,book,'Yarkand river and oasis fan','叶尔羌河与莎车绿洲',
  [[76.57,38.24],[76.9,37.9],[77.24,37.78],[77.61,38.08],[77.99,38.36],[77.8,38.62],[77.3,38.97],[77.01,38.85],[76.91,38.56]]],
 ['yutian',southern,book,'Khotan river fans north of the Kunlun','昆仑山北麓和田河绿洲群',
  [[79.03,37.24],[79.27,36.88],[79.63,36.75],[79.91,36.82],[80.27,36.61],[80.76,36.82],[80.63,37.13],[80.18,37.35],[79.96,37.73],[79.7,37.57],[79.52,37.31]]],
 ['qiemo',southern,book,'Qarqan river oasis at the desert margin','沙漠南缘车尔臣河绿洲',
  [[85.02,37.87],[85.14,37.55],[85.47,37.71],[85.8,37.99],[86.24,38.21],[86.32,38.54],[85.96,38.49],[85.52,38.32],[85.31,38.02]]],
 ['illyricum','Caesar, Bellum civile III.9 · Dzino ch. 5',
 'https://www.cambridge.org/core/books/abs/illyricum-in-roman-politics-229-bcad-68/construction-of-illyricum-caesar-in-illyricum-and-the-civil-wars-5944-bc/8C06B68D9FE789689625316A7B7A4E5B',
 'Issa island and the Salona coast, inland limits uncertain','伊萨岛与萨洛纳沿海，内陆界线存疑',
  [[15.48,43.87],[15.86,43.7],[16.09,43.53],[16.29,43.57],[16.46,43.47],[16.7,43.43],[16.94,43.25],[17.23,43.13],[17.51,43.18],[17.26,43.48],[16.87,43.72],[16.53,43.88],[16.17,44.1],[15.85,44.17]],
  [[16.02,43.05],[16.1,43.01],[16.23,43.02],[16.26,43.06],[16.18,43.09],[16.07,43.08]]],
 ['hanGuanzhong','Hanshu 28 · Jingzhao, Fengyi, Fufeng',han,
  'Wei valley from Yong through Chang’an to Huayin','雍、长安至华阴的渭河谷地',
  [[106.94,34.39],[107.47,34.16],[108.28,34.05],[109.1,33.98],[109.64,34.18],[110.31,34.42],[110.24,34.87],[109.74,35.29],[109.14,35.38],[108.65,35.11],[108.07,34.99],[107.48,34.85],[107.1,34.65]]],
 ['hanHenan','Hanshu 28 · Henan',han,'Yi and Luo valleys to the eastern gates','伊洛河谷至荥阳关口',
  [[111.41,34.62],[111.88,34.27],[112.48,34.06],[112.79,34.36],[113.36,34.5],[113.7,34.78],[113.32,34.97],[112.9,34.92],[112.51,35.07],[112.06,34.96]]],
 ['hanShu','Hanshu 28 · Shu',han,'Chengdu plain and the Min river irrigation area','成都平原和岷江灌区',
  [[103.04,30.33],[103.4,29.98],[103.86,29.83],[104.33,30.24],[104.49,30.66],[104.67,31.09],[104.29,31.42],[103.84,31.22],[103.55,31.01],[103.32,30.68]]],
 ['hanHexi','Hanshu 28 · four Hexi commanderies',han,'Dunhuang, Jiuquan, Zhangye and Wuwei oasis districts','敦煌、酒泉、张掖、武威四处绿洲分区',
  [[94.01,40.2],[94.38,39.86],[94.91,39.88],[95.31,40.08],[95.67,40.39],[95.14,40.53],[94.45,40.46]],
  [[97.55,39.82],[98.13,39.44],[98.81,39.33],[99.32,39.59],[99.02,39.9],[98.31,40.15],[97.83,40.09]],
  [[99.59,39.17],[99.92,38.79],[100.59,38.46],[101.19,38.5],[101.05,38.94],[100.37,39.32],[99.94,39.39]],
  [[101.65,38.39],[102.11,37.93],[102.71,37.49],[103.28,37.6],[103.16,38.01],[102.53,38.32],[102.03,38.58]]],
 ['shanshanOasis','Hanshu 96A · Shanshan',book,'Loulan and southern oases around Charklik and Miran, seat uncertain','楼兰与若羌、米兰一带南部绿洲，王治存疑',
  [[89.04,40.4],[89.5,40.19],[89.91,40.33],[90.03,40.65],[89.63,40.86],[89.22,40.71]],
  [[87.74,39.01],[88.14,38.76],[88.61,38.85],[89.18,38.97],[89.36,39.26],[88.91,39.51],[88.48,39.32],[88.01,39.26]]]
];
const places={
 bactra:'Balkh',puli:'Tashkurgan?',shache:'Yarkand',yutian:'Khotan',qiemo:'Qarqan',
 illyricum:'Salona, Issa',hanGuanzhong:'Yong, Chang’an, Huayin, Pinyang',
 hanHenan:'Yiyang, Luoyang, Gong, Xingyang',hanShu:'Pi, Chengdu, Lin Qiong, Fan',
 hanHexi:'Dunhuang, Jiuquan, Zhangye, Wuwei',shanshanOasis:'Loulan, Charklik?, Miran?'
};
export const contextAreas={type:'FeatureCollection',features:districts.map(([id,source,url,en,zh,...parts])=>({
 type:'Feature',properties:{id,source,url,en,zh,referenceYear:-49,kind:'operational',historicalBoundary:false,places:places[id]},
 geometry:{type:'MultiPolygon',coordinates:parts.map(ring=>[[...ring,ring[0]]])}
}))};
export const contextById=new Map(contextAreas.features.map(f=>[f.properties.id,f.properties]));
