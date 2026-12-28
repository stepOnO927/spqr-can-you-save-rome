// WGS84 display envelopes for the opening campaign. No title, routes or ownership.
// Each group is a separate cluster of approximate modern place proxies.
// The 0.25 degree cartographic margin has no historical or statistical meaning.
const han='https://zh.wikisource.org/wiki/漢書/卷028';
import {SOUTHERN_COURTS} from './southern-route.js';
const entries=[
 ...SOUTHERN_COURTS.map(({seat,city,point})=>[seat,'Hanshu 96A · Southern Route',
  'https://zh.wikisource.org/wiki/漢書/卷096上',
  city[0]+' vicinity, approximate campaign anchor only',city[1]+'附近，仅为近似战役锚点',
  [[[city[0],...point]]]]),
 ['illyricum','Caesar, Bellum civile III.9 · Dzino ch. 5',
 'https://www.cambridge.org/core/books/abs/illyricum-in-roman-politics-229-bcad-68/construction-of-illyricum-caesar-in-illyricum-and-the-civil-wars-5944-bc/8C06B68D9FE789689625316A7B7A4E5B',
 'Salona and Issa, coastal operations only','萨洛纳与伊萨岛，仅示沿海战事',
 [[['Issa',16.18,43.06],['Salona',16.49,43.54]]]],
 ['hanGuanzhong','Hanshu 28 · Jingzhao, Fengyi, Fufeng',han,
 'Wei valley around Chang’an','长安周边渭河谷地',
 [[['Yong',107.4,34.52],['Chang’an',108.9,34.33],['Huayin',110.09,34.57],['Pinyang',109.22,34.75]]]],
 ['hanHenan','Hanshu 28 · Henan',han,
 'Luo valley and the eastern gates','洛水谷地及东侧关口',
 [[['Yiyang',111.95,34.51],['Luoyang',112.62,34.73],['Gong',112.98,34.76],['Xingyang',113.4,34.83]]]],
 ['hanShu','Hanshu 28 · Shu',han,
 'Chengdu plain only','仅示成都平原',
 [[['Pi',103.88,30.81],['Chengdu',104.06,30.67],['Lin Qiong',103.46,30.41],['Fan',103.84,30.2]]]],
 ['hanHexi','Hanshu 28 · four Hexi commanderies',han,
 'Oasis chain, gaps between settlements generalized','四郡绿洲轴线，聚落间空隙已简化',
 [[['Dunhuang',94.66,40.14],['Jiuquan',98.5,39.74],['Zhangye',100.45,38.93],['Wuwei',102.64,37.93]]]],
 ['shanshanOasis','Hanshu 96A · Shanshan; Hill, notes §1',
 'https://zh.wikisource.org/wiki/漢書/卷096上',
 'Loulan and probable southern seat, location uncertain','楼兰及推测的南部王治，位置存疑',
 [[['Loulan',89.55,40.50]],[['Charklik?',88.17,39.02],['Miran?',88.98,39.23]]]]
];
function envelope(group){
 const points=group.flatMap(([,x,y])=>[-.25,.25].flatMap(dx=>[-.25,.25].map(dy=>[+(x+dx).toFixed(3),+(y+dy).toFixed(3)])));
 points.sort(([x,y],[u,v])=>x-u||y-v);
 function half(list){
  const out=[];
  for(const p of list){
   while(out.length>1){
    const a=out.at(-2),b=out.at(-1);
    if((b[0]-a[0])*(p[1]-a[1])>(b[1]-a[1])*(p[0]-a[0]))break;
    out.pop();
   }
   out.push(p);
  }
  return out.slice(0,-1);
 }
 return [...half(points),...half([...points].reverse()),points[0]];
}
export const contextAreas={type:'FeatureCollection',features:entries.map(([id,source,url,en,zh,groups])=>({
 type:'Feature',properties:{id,source,url,en,zh,referenceYear:-49,kind:'schematic',places:groups.flat().map(p=>p[0]).join(', ')},
 geometry:{type:'MultiPolygon',coordinates:groups.map(group=>[envelope(group)])}
}))};
export const contextById=new Map(contextAreas.features.map(f=>[f.properties.id,f.properties]));
