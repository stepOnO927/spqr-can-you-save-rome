// Hanshu 96A, southern road. Seats are geographic proxies from the existing
// Han simulation. The five commands are campaign abstractions. No civil or
// military access follows from a caravan connection or imperial influence.
export const SOUTHERN_COURTS=[
 {id:'yuezhi',seat:'bactra',point:[66.9,36.76],name:['Great Yuezhi','大月氏'],city:['Bactra','巴克特拉'],color:'#866249',terrain:'plain',food:6,tax:5,supply:10,guard:3200},
 {id:'puli',seat:'puli',point:[75.2,37.8],name:['Puli','蒲犁'],city:['Puli','蒲犁'],color:'#756287',terrain:'hills',food:3,tax:2,supply:4,guard:900},
 {id:'shache',seat:'shache',point:[77.24,38.41],name:['Shache','莎车'],city:['Yarkand','莎车'],color:'#9b644c',terrain:'plain',food:4,tax:3,supply:7,guard:1700},
 {id:'yutian',seat:'yutian',point:[79.92,37.1],name:['Yutian','于阗'],city:['Khotan','于阗'],color:'#53755d',terrain:'plain',food:5,tax:4,supply:8,guard:2200},
 {id:'qiemo',seat:'qiemo',point:[85.6,38.1],name:['Qiemo','且末'],city:['Qiemo','且末'],color:'#987740',terrain:'desert',food:3,tax:2,supply:5,guard:1000}
];
export const southernSeat=id=>SOUTHERN_COURTS.some(c=>c.seat===id);
export const SOUTHERN_ROAD=['merv',...SOUTHERN_COURTS.map(c=>c.seat),'shanshanOasis'];

// The mission designates a neighboring local objective. It carries no
// permission, supply, or ownership data of its own.
export function validSouthernPost(s,unit){
 const order=unit?.expedition;
 if(order?.southernPost===undefined)return true;
 if(!s.eurasia||!unit.detachment||order.southernPost!==true||typeof order.localObjectiveId!=='string'||!Array.isArray(order.nodes)||
    order.nodes.length!==2||order.nodes[1]!==order.destination||!southernSeat(order.nodes[0])||
    !southernSeat(order.destination)||Math.abs(SOUTHERN_ROAD.indexOf(order.nodes[0])-SOUTHERN_ROAD.indexOf(order.destination))!==1)return false;
 const region=s.regions?.find(r=>r?.id===order.destination);
 return !!(Array.isArray(region?.localEntities)&&region.localEntities.some(e=>e?.id===order.localObjectiveId&&
   e.procedural&&['tribe','strongman','microstate'].includes(e.type)));
}
export const southernFactions=()=>Object.fromEntries(SOUTHERN_COURTS.map(c=>[c.id,{
 treasury:20+c.tax*6,food:22+c.food*5,manpower:c.guard*2,stability:65,legitimacy:60,tax:'normal',research:0
}]));
// The historical courts remain identifiable. Each opening samples its own
// fictional rulers and forces without advancing the campaign's battle RNG.
const names=[['Varzan','瓦尔赞'],['Temura','特穆拉'],['Ardak','阿尔达克'],['Shirak','希拉克'],
 ['Zurvan','祖尔凡'],['Baruka','巴鲁卡'],['Tirasha','提拉沙'],['Suvana','苏瓦纳'],
 ['Kumara','库玛拉'],['Darsan','达尔桑'],['Mirak','米拉克'],['Yashan','雅珊'],
 ['Aruvan','阿鲁凡'],['Saraka','萨拉卡'],['Naruk','纳鲁克'],['Vishar','维沙尔']];
export function seedSouthernCourts(s,seed,create,capacity){
 if(!s.eurasia||s.world.southernCourtsSeeded)return;
 const pool=names.slice();
 let x=(seed^0x5cb13c8d)>>>0;
 const draw=n=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return Math.floor(x/4294967296*n)};
 for(const c of SOUTHERN_COURTS){
  const add=militaryOnly=>{
   const [en,zh]=pool.splice(draw(pool.length),1)[0];
   return create(s,{faction:c.id,location:c.seat,homeland:c.seat,sex:'male',militaryOnly,
    name:[en+' of '+c.name[0],c.name[1]+'的'+zh],birthYear:s.year-27-draw(25),
    culture:[c.name[0]+' (simulation)',c.name[1]+'（模拟）'],
    role:militaryOnly?['Fictional commander','虚构指挥官']:['Fictional ruler','虚构统治者']});
  };
  s.world.leadership[c.id]=[add(false)];
  const unit=s.armies.find(a=>a.id===c.id+'Guard');
  unit.characterId=add(true);
  unit.commander=[...s.world.dynasties.catalog[unit.characterId].name];
  unit.men=Math.round(c.guard*(.85+draw(31)/100)/25)*25;
  unit.provisions=Math.ceil(unit.men/1000*capacity);
 }
 s.world.southernCourtsSeeded=true;
}
