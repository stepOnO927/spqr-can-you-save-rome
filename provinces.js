// Regional specialities are campaign abstractions, not archaeological coordinates.
// Each entry gives a district eight separately workable plots.
const glossary=[
 'Wheat 小麦','Barley 大麦','Grapes 葡萄','Olives 橄榄','Dates 椰枣','Millet 粟米','Rice 稻米','Fish 鱼获',
 'Cattle 牛群','Sheep 绵羊','Horses 马匹','Wool 羊毛','Hides 皮革','Salt 盐','Honey 蜂蜜','Figs 无花果',
 'Timber 木材','Pine 松木','Reeds 芦苇','Flax 亚麻','Hemp 大麻纤维','Silk 生丝','Dyes 染料','Papyrus 纸莎草',
 'Iron 铁矿','Copper 铜矿','Tin 锡矿','Silver 白银','Gold 黄金','Lead 铅矿','Marble 大理石','Stone 石料',
 'Clay 陶土','Jade 玉石','Lacquer 生漆','Incense 香料','Resin 树脂','Furs 毛皮','Alum 明矾','Sulphur 硫磺',
 'Glass 玻璃','Coral 珊瑚','Saffron 藏红花','Murex 紫螺'
];
export const names=glossary.map(x=>x.split(' '));
const belts={
 gaul:[24,16,12,8,28,11,1,37],narbo:[2,3,13,43,14,7,32,17],cisalpine:[0,1,8,16,20,18,24,12],
 hispaniaN:[24,26,27,29,11,8,2,36],hispaniaS:[2,3,27,25,29,7,13,10],
 italiaN:[24,30,16,0,8,11,32,31],picenum:[16,3,14,2,1,9,17,7],roma:[2,3,32,31,0,8,13,15],
 italiaS:[2,3,39,11,15,7,32,10],sicilia:[0,39,38,7,1,3,9,13],africa:[0,3,4,13,1,43,8,32],
 illyricum:[16,27,24,13,10,7,31,37],epirus:[8,10,9,14,17,12,7,11],achaia:[30,3,14,2,27,15,38,7],
 anatolia:[11,30,42,22,24,2,15,25],syria:[40,35,43,16,3,2,0,19],egypt:[0,23,19,18,40,7,1,32],
 egyptUpper:[28,31,4,19,18,0,8,32],numidia:[10,8,0,3,12,9,30,1],mauretania:[41,43,7,16,8,10,13,3],
 armenia:[10,25,24,2,9,31,27,11],parthia:[10,4,35,1,11,20,13,22],media:[10,9,42,2,25,11,24,1],
 galatia:[9,11,13,16,1,10,12,14],bosporus:[0,7,13,12,10,1,37,14],
 hanGuanzhong:[5,21,24,20,0,32,16,25],hanHenan:[24,5,21,1,20,32,13,18],hanShu:[16,34,6,21,13,25,17,36],
 hanHexi:[10,9,5,37,1,11,13,33],shanshanOasis:[33,2,13,10,11,1,37,18]
};
export const plots=id=>(belts[id]||[]).map((good,i)=>({good,grade:[5,4,4,3,3,3,2,2][i]}));
export const workshops=[
 ['Field bread','军粮烘焙',[[0,2],[13,1]],'food',14],
 ['Arms forge','锻造兵器',[[24,2],[16,1]],'weapons',1],
 ['Merchant dyehouse','染织作坊',[[11,2],[22,1]],'treasury',22],
 ['Amphora cellar','陶罐酿酒',[[2,2],[32,1]],'wine',4],
 ['Silk looms','织造锦帛',[[21,2],[20,1]],'treasury',24],
 ['Supply carts','辎重车队',[[16,2],[8,1]],'provisions',3],
 ['Bronze foundry','青铜铸造',[[25,2],[26,1]],'treasury',26],
 ['Lacquer workshop','漆器作坊',[[34,1],[16,2]],'treasury',23],
 ['Garrison kitchens','边军伙房',[[5,2],[13,1]],'food',14],
 ['Fish salting','腌鱼工坊',[[7,2],[13,1]],'food',12]
];
export const prestige=new Set([21,27,28,33,34,35,40,41,42,43]);
export const valueOf=good=>prestige.has(good)?5:good>=24?4:3;
