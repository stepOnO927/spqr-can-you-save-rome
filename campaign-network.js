// A charter takes a year of local administration. Completed
// charters can be rededicated, but each site counts once, only while held.
const own=(s,id,key)=>s.regions.find(r=>r.id===key&&r.owner===id);
const safe=(s,id,key)=>own(s,id,key)&&!s.armies.some(a=>a.siege?.region===key);
export const trades=['granary','market','forum'];
export function service(s,id){
 const p=s.race.players[id];
 return (p.sites||[]).filter(x=>safe(s,id,x.place));
}
export function networkScore(s,id){
 const sites=service(s,id);
 const kinds=new Set(sites.map(x=>x.kind)).size;
 return sites.length*3+(kinds===3?6:0);
}
// Commit two or three different districts to a fair for two harvests.
// Losing a district or changing its use breaks the contract.
export function fair(s,id,count){
 const a=s.race,p=a?.players?.[id];
 if(a?.key!=='marathon'||a.result||!p||p.fair||![2,3].includes(count))return false;
 const elapsed=s.year*12+s.month-a.start;
 if(elapsed<48||elapsed%24>12||p.fairRound===a.round)return false;
 const sites=service(s,id),selected=[];
 for(let i=0;i<trades.length;i++){
  const kind=trades[(a.round+i)%3],x=sites.find(r=>r.kind===kind);
  if(x)selected.push({place:x.place,kind});
 }
 if(selected.length<count)return false;
 p.fair={members:selected.slice(0,count),left:12,prize:count===3?6:3};
 p.fairRound=a.round;
 return true;
}
export function charter(s,id,key,place){
 const a=s.race,p=a?.players[id],f=s.factions[id];
 if(a?.key!=='marathon'||a.result||!p||!safe(s,id,place))return false;
 const sites=p.sites||[],site=sites.find(x=>x.place===place);
 const elapsed=s.year*12+s.month-a.start;
 if(key==='replace'){
  const lost=sites.find(x=>!own(s,id,x.place));
  if(!lost||site||p.job||sites.length<5||f.treasury<10||elapsed+12>=432)return false;
  p.sites=sites.filter(x=>x!==lost);
  f.treasury-=10;
  p.job={place,left:12};
 }else if(key==='begin'){
  if(site||p.job||sites.length>=5||f.treasury<10||elapsed+12>=432)return false;
  f.treasury-=10;
  p.job={place,left:12};
 }else if(key==='move'){
  if(site||!p.job||p.job.place===place||f.food<6)return false;
  f.food-=6;
  p.job={place,left:Math.min(12,p.job.left+3)};
 }else if(trades.includes(key)){
  if(site){
   if(p.fair?.members.some(x=>x.place===place)||site.kind===key||elapsed-site.since<24||f.treasury<8)return false;
   f.treasury-=8;site.kind=key;site.since=elapsed;
  }else{
   if(p.job?.place!==place||p.job.left!==0)return false;
   (p.sites??=[]).push({place,kind:key,since:elapsed});
   delete p.job;
  }
 }else return false;
 return true;
}
export function buildNetwork(s,t,auto){
 const a=s.race;
 for(const [id,p] of Object.entries(a.players)){
  const f=s.factions[id],bot=auto||id!==s.player;
  const job=p.job;
  if(job&&job.left>0&&safe(s,id,job.place))job.left--;
  if(bot){
   const best=s.regions.filter(r=>safe(s,id,r.id)&&!(p.sites||[]).some(x=>x.place===r.id))
    .sort((x,y)=>y.loyalty-x.loyalty)[0];
   if(!job&&best&&f.treasury>=45)charter(s,id,p.sites?.length===5?'replace':'begin',best.id);
   else if(job&&!safe(s,id,job.place)&&best&&f.food>=45)charter(s,id,'move',best.id);
   else if(job?.left===0){
    const used=service(s,id).map(x=>x.kind);
    const choice=f.food<30?'granary':f.treasury<20?'market':trades.find(k=>!used.includes(k))||'forum';
    charter(s,id,choice,job.place);
   }
  }
  const live=service(s,id),members=p.fair?.members||[];
  if(p.fair){
   const intact=members.every(x=>live.some(y=>x.place===y.place&&x.kind===y.kind));
   if(!intact||--p.fair.left===0){
    const award=intact?p.fair.prize:0;
    p.points+=award;
    p.lastFair={award,at:t.elapsed};
    delete p.fair;
   }
  }
  if(bot&&t.elapsed%24===0&&f.food>=45&&f.treasury>=30){
   if(!fair(s,id,3))fair(s,id,2);
  }
  if(t.elapsed%6!==0)continue;
  for(const site of live){
   if(members.some(x=>x.place===site.place))continue;
   if(site.since>=t.elapsed)continue;
   if(site.kind==='granary')f.food+=4;
   if(site.kind==='market')f.treasury+=3;
   if(site.kind==='forum'){
    const r=own(s,id,site.place);
    r.loyalty=Math.min(100,r.loyalty+3);
   }
  }
 }
}
