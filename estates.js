// Campaign-scale production districts. Richness and labour quantities are game values.
const deposits={
 narbo:['wine',4,'Hills of Narbo','纳博讷坡地'],italiaS:['wine',5,'Falernian slopes','法勒努斯山坡'],
 roma:['wine',4,'Alban Hills','阿尔巴山'],cisalpine:['grain',4,'Po valley','波河谷地'],
 gaul:['iron',4,'Gallic forges','高卢铁场'],italiaN:['iron',3,'Apennines','亚平宁矿场'],
 sicilia:['grain',5,'Sicilian plains','西西里平原'],picenum:['timber',4,'Adriatic woods','亚得里亚林场'],
 hispaniaN:['iron',5,'Iberian mines','伊比利亚矿场'],hispaniaS:['wine',4,'Southern vineyards','南部酒乡'],
 africa:['grain',5,'African plains','北非平原'],egypt:['grain',5,'Nile delta','尼罗河三角洲'],
 hanGuanzhong:['grain',5,'Wei valley','渭河平原'],hanHenan:['iron',4,'Central plains','中原铁场'],
 hanShu:['timber',5,'Shu forest','蜀地林场'],hanHexi:['horses',4,'Hexi pasture','河西牧场']
};
export const goods={
 wine:['Wine','葡萄酒'],grain:['Grain','谷物'],iron:['Iron','铁矿'],timber:['Timber','木材'],horses:['Horses','马匹']
};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const stamp=s=>s.year*12+s.month;
const roman=s=>['caesar','senate'].includes(s.player);
const live=s=>s.estates?.owner===s.player?s.estates:null;
const record=(s,id)=>live(s)?.sites?.[id]||{};
export function districts(s){
 return s.regions.filter(r=>Object.hasOwn(deposits,r.id)).map(r=>{
  const [good,richness,en,zh]=deposits[r.id];
  return {id:r.id,good,richness,en,zh,own:r.owner===s.player};
 });
}
export function commission(s){
 const e=live(s),preferred=s.player==='han'?'grain':'wine';
 const available=districts(s).filter(d=>d.own).map(d=>d.good);
 const target=e?.target??(available.includes(preferred)?preferred:available[0]||preferred);
 const due=e?.due??stamp(s)+3;
 return {target,due,left:Math.max(0,due-stamp(s)),done:e?.done||0,paid:!!e?.paid,expanded:!!e?.expanded,need:12,reward:e?.expanded&&!e.paid?8:(e?.reward||14)};
}
export function estateQuote(s,id,{teams=3,wage=2,policy='hire',use='sell',improve=false}={}){
 const d=districts(s).find(x=>x.id===id),r=s.regions.find(x=>x.id===id);
 if(!d||!d.own||s.defeat||!Number.isInteger(teams)||teams<1||teams>6||![1,2,3].includes(wage)||
   !['hire','estate','free'].includes(policy)||!['sell','keep'].includes(use)||typeof improve!=='boolean')return null;
 const f=s.factions[s.player],e=live(s),site=record(s,id),pending=e?.pending||[];
 const republic=roman(s)&&(!s.world?.romanRegimes?.[s.player]||s.world.romanRegimes[s.player]==='republican_command');
 const bonded=roman(s)&&!site.freed&&!s.paths?.nations?.[s.player]?.laws?.includes('liberty');
 if(!bonded&&policy!=='hire')return null;
 const coercion=policy==='estate',release=policy==='free';
 const upgraded=!!site.improved||improve;
 const pressure=s.armies.some(a=>a.region===id&&a.siege&&a.men>0);
 const willing=clamp(Math.round(.55*r.loyalty+.35*f.stability+18*(wage-2)+(site.freed||release?14:0)
  +(f.tax==='high'?-15:f.tax==='low'?8:0)-(site.fatigue||0)-(pressure?28:0)),0,100);
 const pool=Math.min(6,Math.floor(f.manpower/200),Math.floor((2+d.richness)*willing/100));
 const forced=coercion?Math.min(2,teams):0;
 const hired=Math.min(pool,teams-forced),people=hired*200;
 const peak={wine:[9,10],grain:[6,7],iron:[3,4],timber:[11,12],horses:[4,5]}[d.good].includes(s.month);
 const output=Math.floor((hired+forced*.75)*(d.richness+2+(peak?2:0)+(upgraded?2:0))/3);
 const cost=hired*wage+forced+(release?9:0)+(improve&&!site.improved?12:0);
 // Fine vintages need skilled, paid crews. Quantity and grade are separate.
 const fine=d.good==='wine'&&d.richness===5&&!coercion&&wage>=2&&(upgraded||peak||wage===3);
 const price=Math.max(1,(d.richness>=4?3:2)+(fine?1:0)-(site.glut||0));
 const value=use==='sell'?price*output:0;
 const loyalty=coercion?-4:release?5:wage===1?-2:wage===3?2:0;
 const legitimacy=coercion?(republic?-3:-1):release?2:0;
 const blocked=pending.some(o=>o.id===id)?'busy':pending.length>=(e?.expanded?2:1)?'limit':pressure?'siege':
  !output?'workers':cost>f.treasury?'funds':use==='keep'&&d.good!=='wine'&&!s.markets?.regions?.[id]?.goods?.[d.good]?'market':'';
 return {...d,fine,willing,teams,hired,people,forced,pool,output,cost,price,value,loyalty,legitimacy,republic,bonded,blocked,peak,upgraded,use};
}
function book(s){
 if(!live(s))s.estates={owner:s.player,sites:{},pending:[],target:commission(s).target,due:stamp(s)+3,done:0,paid:false};
 return s.estates;
}
export function dispatchWorkers(s,id,options){
 const q=estateQuote(s,id,options);
 if(!q||q.blocked)return false;
 const e=book(s),site=e.sites[id]||={},f=s.factions[s.player],r=s.regions.find(r=>r.id===id);
 f.manpower-=q.people;f.treasury-=q.cost;
 f.legitimacy=clamp(f.legitimacy+q.legitimacy,0,100);
 r.loyalty=clamp(r.loyalty+q.loyalty,0,100);
 if(options?.policy==='free')site.freed=true;
 site.improved=q.upgraded;
 e.pending.push({id,people:q.people,output:q.output,cost:q.cost,value:q.value,use:q.use,forced:q.forced,good:q.good});
 return true;
}
export function useWine(s,id){
 const r=s.regions.find(r=>r.id===id),site=record(s,id);
 if(s.defeat||!r||r.owner!==s.player||!(site.stock>=3)||site.feast===stamp(s)||r.loyalty>=100)return false;
 site.stock-=3;site.feast=stamp(s);r.loyalty=Math.min(100,r.loyalty+4);
 return true;
}
export function settleEstates(s,log){
 const e=live(s);if(!e)return;
 const f=s.factions[s.player],c=commission(s);
 e.receipts=[];
 // Keep the successful delivery visible through its settlement turn.
 for(const site of Object.values(e.sites)){
  site.fatigue=Math.max(0,(site.fatigue||0)-12);
  site.glut=Math.max(0,(site.glut||0)-1);
 }
 for(const o of e.pending.splice(0)){
  const r=s.regions.find(r=>r.id===o.id),site=e.sites[o.id];
  f.manpower+=o.people;
  if(!r||r.owner!==s.player||s.armies.some(a=>a.region===o.id&&a.siege&&a.men>0)){
   e.receipts.push({id:o.id,lost:true});
   log(s,'Work interrupted. Crews returned without cargo.','产地失守或遭围攻，工队空手返回。');
   continue;
  }
  site.fatigue=Math.min(55,site.fatigue+16+o.forced*8);
  if(o.use==='sell'){
   f.treasury+=o.value;site.glut=Math.min(2,site.glut+2);
   if(o.good===c.target&&stamp(s)<=c.due&&!e.paid)e.done=Math.min(c.need,e.done+o.output);
  }else if(o.good==='wine')site.stock=(site.stock||0)+o.output;
  else {
   const item=s.markets.regions[o.id].goods[o.good];
   item.stock+=o.output;
   item.produced=(item.produced||0)+o.output;
   const limit=Math.max(80,item.production*24)+(r.buildings?.includes('market_halls')?20:0);
   if(item.stock>limit){
    o.overflow=item.stock-limit;
    item.surplusDiscarded=(item.surplusDiscarded||0)+o.overflow;
    item.stock=limit;
   }
  }
  e.receipts.push({...o});
  const [en,zh]=goods[o.good];
  if(o.overflow)log(s,'Warehouse full. Lost '+o.overflow+' batches.','仓库已满，损耗 '+o.overflow+' 批。');
  log(s,`${r.name[0]} · ${o.output} ${en} · ${o.value?'sold +'+o.value:'stored'} · cost ${o.cost}`,`${r.name[1]} · ${zh} ${o.output} 批 · ${o.value?'售出 +'+o.value:'已入库'} · 支出 ${o.cost}`);
 }
 if(!e.paid&&e.done>=c.need&&stamp(s)<=c.due){
  e.paid=true;e.reward=c.reward;f.treasury+=c.reward;
  if(!e.expanded)log(s,'Commission filled. +14 treasury and a second crew slot.','订单交付！国库 +14，可同时经营两处产地。');
  else log(s,'Commission filled. +8 treasury.','订单交付！国库 +8。');
  e.expanded=true;
 }
 // An unfilled commission expires. Merchants offer a new contract next quarter.
 if(stamp(s)>=c.due){
  const choices=[...new Set(districts(s).filter(d=>d.own).map(d=>d.good))];
  if(choices.length){
   e.target=choices[(choices.indexOf(c.target)+1)%choices.length];
   e.done=0;e.paid=false;e.due=stamp(s)+3;
   log(s,'New commission · '+goods[e.target][0],'新订单 · '+goods[e.target][1]);
  }
 }
}
