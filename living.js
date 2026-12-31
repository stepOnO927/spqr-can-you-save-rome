import {localTruce,offerRelief} from './town-relief.js';
import {proposeMunicipalAccord} from './municipal-accord.js';
import {plots,names,valueOf,workshops} from './provinces.js';
const clamp=n=>Math.min(100,Math.max(0,n));
export const turn=s=>s.year*12+s.month;
const owned=(s,id)=>s.regions.find(r=>r.id===id&&r.owner===s.player);
const besieged=(s,id)=>s.armies.some(a=>a.siege&&a.region===id&&a.men>0&&a.owner!==s.player);
const hostile=(s,id)=>s.wars.some(w=>w.includes(s.player)&&w.includes(id));
const pair=(s,id)=>[s.player,id].sort().join(':');
export const eligible=s=>['caesar','senate','han'].includes(s.player)&&!s.localCampaign&&s.scenario!=='revolution';
export const home=s=>({caesar:'cisalpine',senate:'roma',han:'hanGuanzhong'})[s.player];
export const principal=s=>({caesar:'xiii',senate:'pompey',han:'hanCapitalGuard'})[s.player];
export function fresh(s){
 return {owner:s.player,start:turn(s),stock:{},jobs:[],works:[],news:[],local:{},trust:{},factions:[55,54,56,60,55,58,49],law:null,issue:null,deal:null,disorder:12,houses:{},vintages:[],prices:{},trade:0};
}
export const affairs=s=>s.living?.owner===s.player?s.living:fresh(s);
export function join(s){
 if(!eligible(s)||s.defeat)return null;
 return s.living=affairs(s);
}
function news(s,en,zh,region=null,kind='civic'){
 const w=s.living;
 w.news.unshift({at:turn(s),en,zh,region,kind});
 w.news.length=Math.min(24,w.news.length);
}
export const projects=[
 ['Aqueduct','高架引水渠',24,4,31,2,'food',4],
 ['Veterans’ colony','退伍军人屯田',20,3,16,2,'manpower',240],
 ['Customs port','商港与关税所',36,5,32,3,'treasury',6],
 ['Triumphal arch','凯旋门',42,6,30,2,'legitimacy',1],
 ['Beacon line','长城烽燧',28,4,16,3,'stability',1],
 ['Imperial road','驰道与驿站',30,4,32,2,'treasury',5]
];
export const laws=[
 ['Land grants','分田安民',8,[-12,-4,9,14,0,4,3],'food',3],
 ['Trade charter','商人特许',4,[3,15,-6,-2,-7,0,0],'treasury',5],
 ['Military levy','战时征调',6,[4,0,-7,-12,-3,14,-6],'manpower',300],
 ['Public workshops','官营工坊',10,[-6,-11,4,0,15,0,5],'treasury',2],
 ['Emancipation fund','赎身基金',14,[-12,-3,6,2,5,0,21],'stability',1]
];
export const groups=[['Nobles','贵族'],['Merchants','商人'],['Citizens','自由民'],['Farmers','农民'],['Artisans','工匠'],['Soldiers','军人'],['Bonded workers','奴役劳工']];
export function votes(s,i){
 const w=affairs(s),bill=laws[i];if(!bill)return 0;
 const weights=s.player==='han'?[28,12,8,13,10,26,3]:[25,17,14,13,10,18,3];
 return Math.round(w.factions.reduce((n,v,k)=>n+clamp(v+bill[3][k]*1.5+(w.lobby===i?10:0))*weights[k]/100,0));
}
function add(f,key,n){f[key]=['loyalty','legitimacy','stability','morale'].includes(key)?clamp(f[key]+n):f[key]+n}
function opinions(w,delta){w.factions=w.factions.map((v,k)=>clamp(v+(delta[k]||0)))}
const amount=(w,g)=>w.stock[g]||0;
function pay(w,items){for(const [g,n] of items)w.stock[g]-=n}
function canPay(w,items){return items.every(([g,n])=>amount(w,g)>=n)}
// Production and access to the local reserve follow effective administration.
export function districtPolicy(s,id){
 const r=owned(s,id);
 if(!r)return null;
 const status=r.administrativeStatus||'integrated';
 const truce=(r.localEntities||[]).some(t=>localTruce(s,r,t));
 const base={occupied:2,disputed:1,administered:3,integrated:4}[status]??1;
 return {status,truce,limit:Math.min(4,base+Number(truce&&base<3)),reserve:6-base,
  build:base>=3,blocked:besieged(s,id)};
}
export function yieldQuote(s,id,g,wage=2){
 const w=affairs(s),r=owned(s,id),p=plots(id).find(p=>p.good===g),f=s.factions[s.player];
 if(!r||!p||![1,2,3].includes(wage)||besieged(s,id))return null;
 const site=w.local[id]||{},morale=clamp(Math.round((r.loyalty+f.stability+w.factions[3])/3+(wage-2)*18-(site.fatigue||0)-(f.tax==='high'?14:0)));
 const policy=districtPolicy(s,id);
 const teams=Math.max(0,Math.min(policy.limit,Math.floor(morale/16),Math.floor(f.manpower/200)));
 const peak=(g<8?[6,7,9]:g<16?[4,5]:[3,10]).includes(s.month);
 const qty=Math.floor(teams*(p.grade+(peak?1:0))/3);
 return {teams,qty,wage,peak,morale,policy,cost:teams*wage,busy:w.jobs.some(x=>x.id===id)||w.jobs.length>=(s.estates?.expanded?3:2)};
}
export function salePrice(s,g){
 const w=affairs(s);return Math.max(1,valueOf(g)+(w.law===1?1:0)-(w.prices[g]||0));
}
export const sharedGoods={0:'grain',8:'livestock',10:'horses',11:'wool',16:'timber',21:'silk',23:'papyrus',24:'iron',25:'copper',31:'stone',33:'jade'};
export function caravanQuote(s){
 const w=affairs(s),east=s.player==='han';
 const start=east?'hanHexi':['syria','italiaS','roma','narbo','cisalpine'].find(id=>owned(s,id));
 const commodity=east?21:2;
 return {start,commodity,ready:!!(start&&owned(s,start)&&!besieged(s,start)&&!hostile(s,'parthia')&&
  s.factions.parthia&&s.factions[s.player].treasury>=8&&amount(w,commodity)>=3&&!w.caravan)};
}
// Diplomacy follows the last known relationship and completed exchanges.
export function bargaining(s){
 const w=affairs(s),d=w.deal;
 if(!d)return null;
 const trust=w.trust[d.actor]||0,relation=s.relations[pair(s,d.actor)]||0;
 const bonus=d.actor==='egypt'||d.actor==='shanshan'?5:3;
 return {bonus,accept:relation+trust*8>=5&&s.factions[d.actor]?.[d.get]>=d.returned+bonus};
}
const goals=cycle=>[Math.min(60,30+cycle*5),3,4];
export function mandate(s){
 const w=affairs(s),elapsed=turn(s)-w.start;
 if(elapsed<12)return null;
 const cycle=Math.floor((elapsed-12)/6),m=w.mandate?.cycle===cycle?w.mandate:null;
 const goal=goals(cycle);
 return {cycle,left:6-elapsed%6,goal,m};
}
// Civilian traffic uses the same contiguous home districts as the field map.
// A convoy reserves people, never armies. Completion is settled only by the clock.
const corridors={
 caesar:[['narbo','cisalpine'],['gaul','narbo'],['cisalpine','italiaN']],
 senate:[['roma','italiaN'],['roma','picenum'],['italiaS','roma']],
 han:[['hanGuanzhong','hanHexi'],['hanShu','hanGuanzhong'],['hanHenan','hanGuanzhong']]
};
export const contracts=[
 ['Feed the garrison','运粮济军',6,10,200],
 ['Merchant escort','护送商队',10,3,400],
 ['Bring families home','接回流民',4,8,200]
];
export const incidents=[
 ['A bridge washed away','洪水冲断木桥','Hire boatmen','雇船渡河','Ford the river','涉水抢渡'],
 ['Raiders on the ridge','山脊上的伏兵','Buy a safe passage','请向导带路','Break through','冒险突围'],
 ['A village without grain','沿途村落断粮','Open the stores','开仓分粮','Keep moving','继续赶路'],
 ['Snow on the pass','大雪封山','Buy firewood','购置柴薪','Push on','顶风赶路']
];
export function destinations(s){
 return (corridors[s.player]||[]).map(([from,to])=>({from,to,open:[from,to].every(id=>owned(s,id)&&!besieged(s,id))}));
}
export function convoyQuote(s,type,path){
 const w=affairs(s),line=destinations(s)[path],job=contracts[type],f=s.factions[s.player];
 if(!line||!job)return null;
 const gold=job[2]+path*2,food=job[3],crew=job[4];
 return {...line,gold,food,crew,ok:line.open&&!w.convoy&&f.treasury>=gold&&f.food>=food&&f.manpower>=crew};
}
export function toll(c){
 const grain=c.event===2;
 return {key:grain?'food':'treasury',cost:[4,6,5,3][c.event],damage:[24,38,0,30][c.event]};
}
export function roadLoss(s,c){
 const w=affairs(s);
 const escort=s.armies.some(a=>a.region===c.to&&a.owner===s.player&&a.men>=2000&&!a.move&&!a.siege);
 return Math.max(0,toll(c).damage-(w.seals===7?12:0)-(w.law===2?8:0)-(escort?8:0));
}
export function cargo(c){
 const scale=c.health/100;
 return Math.floor(([7,26,6][c.type]+c.path*2)*scale);
}
// Full deliveries bank a rising bonus. Collecting early ends the streak.
export const purse=w=>[0,3,9][w.streak||0];
function releaseCrew(s,c,status){
 const w=s.living,f=s.factions[s.player];
 f.manpower+=c.crew;
 const perfect=status==='delivered'&&c.health===100;
 const lost=perfect?0:purse(w);
 w.streak=perfect?(w.streak||0)+1:0;
 const jackpot=w.streak===3;
 if(jackpot){
  f.treasury+=18;w.streak=0;
  news(s,'Three perfect runs · +18 gold','连续三次满载 · 奖金 +18');
 }
 w.arrival={...c,at:turn(s),status,lost,jackpot};
 w.convoy=null;
}
function travel(s,w,f){
 const c=w.convoy;
 if(!c||c.depart>=turn(s))return;
 if(!destinations(s)[c.path].open){
  if(++c.delay<2){news(s,'Convoy blocked · one month to reopen the route','运输队受阻 · 一个月内恢复通行',c.to);return}
  releaseCrew(s,c,'blocked');news(s,'Route lost · crew returned without cargo','道路中断 · 人员撤回，货物损失',c.to);return;
 }
 c.delay=0;
 if(c.stage===0){
  c.stage=1;
  c.event=w.disorder>=55?1:[12,1,2].includes(s.month)?3:(s.month+c.type+c.path+2*(w.trips||0)+Math.abs(s.year))%3;
  news(s,incidents[c.event][0],incidents[c.event][1],c.to);return;
 }
 if(c.stage===1){
  // No response means a delay followed by the free option. No automatic spending.
  if(!c.waited){c.waited=true;news(s,'Waiting for orders · departing next month','运输队等待命令 · 下月自行出发',c.to);return}
  resolvePass(s,c,false);return;
 }
 const full=c.health===100,worth=cargo(c);
 w.trips=(w.trips||0)+1;
 w.seals=(w.seals||0)|(1<<c.type);
 if(c.type===0){
  for(const a of s.armies)if(a.region===c.to&&a.owner===s.player&&a.men>0&&!a.move)add(a,'morale',worth);
  f.food+=worth*2;
 }else if(c.type===1){f.treasury+=worth;w.trade+=worth}
 else {add(f,'stability',worth);f.manpower+=worth*100}
 if(full)add(f,'legitimacy',1);
 releaseCrew(s,c,'delivered');
 news(s,contracts[c.type][0]+' · arrived',contracts[c.type][1]+' · 抵达',c.to,'goods');
}
function resolvePass(s,c,paid){
 const t=toll(c),w=s.living;
 if(paid){
  s.factions[s.player][t.key]-=t.cost;
  if(c.event===2){add(s.factions[s.player],'legitimacy',2);opinions(w,[0,0,0,6])}
 }else if(c.event===2)opinions(w,[0,0,0,-5]);
 else c.health-=roadLoss(s,c);
 c.stage=2;
 news(s,'Convoy moving · cargo '+c.health+'%','运输队启程 · 载荷 '+c.health+'%',c.to);
}
function validConvoy(s,c){
 if(!c)return false;
 const line=destinations(s)[c.path];
 return [0,1,2].includes(c.path)&&[0,1,2].includes(c.type)&&line&&c.from===line.from&&c.to===line.to&&
  c.crew===contracts[c.type][4]&&[0,1,2].includes(c.stage)&&(c.stage===0||[0,1,2,3].includes(c.event))&&
  Number.isSafeInteger(c.depart)&&c.depart<=turn(s)&&Number.isInteger(c.health)&&c.health>=0&&c.health<=100&&[0,1,2].includes(c.delay);
}
export function order(s,action,{id,g,i,wage=2,actor,townId}={}){
 if(!eligible(s)||s.defeat)return false;
 const w=affairs(s),f=s.factions[s.player],r=owned(s,id),now=turn(s);
 const start=()=>{s.living=w};
 const spend=n=>Number.isFinite(n)&&n>=0&&f.treasury>=n;
 const validGood=Number.isInteger(g)&&g>=0&&g<names.length;
 if(action==='accord'||action==='relief'){
  const town=r?.localEntities?.find(t=>t.id===townId);
  if(!town)return false;
  const result=action==='accord'?proposeMunicipalAccord(s,r,town):offerRelief(s,r,town);
  if(!result.ok)return false;
  start();
  const cost=result.treasury+' / '+result.food;
  const subject=action==='accord'?['Municipal proposal','城镇加入提议']:['Municipal relief','城镇赈粮'];
  news(s,town.name[0]+' · '+subject[0]+' · Gold / food spent or reserved '+cost,
   town.name[1]+' · '+subject[1]+' · 支付或预留金 / 粮 '+cost,r.id);
 }else if(action==='collectBonus'){
  if(w.convoy||!purse(w))return false;
  const amount=purse(w);
  f.treasury+=amount;w.streak=0;
  news(s,'Bonus collected · +'+amount+' gold','已收取奖金 · 国库 +'+amount);
 }else if(action==='escort'){
  if(![0,1,2].includes(i)||![0,1,2].includes(g))return false;
  const q=convoyQuote(s,i,g);
  if(!q?.ok)return false;
  start();f.treasury-=q.gold;f.food-=q.food;f.manpower-=q.crew;
  w.convoy={type:i,path:g,from:q.from,to:q.to,crew:q.crew,health:100,stage:0,delay:0,depart:now};
  news(s,'Convoy departed','运输队出发',q.from);
 }else if(action==='detour'||action==='pushOn'||action==='recall'){
  const c=w.convoy;
  if(!c)return false;
  if(action==='recall'){
   releaseCrew(s,c,'recalled');news(s,'Crew recalled · departure costs lost','人员已召回 · 启程开支不退',c.from);
  }else{
   if(c.stage!==1||!destinations(s)[c.path].open)return false;
   const t=toll(c);
   if(action==='detour'&&f[t.key]<t.cost)return false;
   resolvePass(s,c,action==='detour');
  }
 }else if(action==='pledge'){
  const term=mandate(s);
  if(!term||term.m||![0,1,2].includes(i)||!spend(6))return false;
  start();f.treasury-=6;
  w.mandate={cycle:term.cycle,i,base:w.trade,progress:0,done:false};
  opinions(w,[[0,7,0,-3],[3,-4,0,0,0,7],[-5,0,6,6,0,-2]][i]);
  news(s,'Mandate funded · −6 gold','新政拨款 · 国库 −6');
 }else if(action==='counter'){
  const d=w.deal;
  if(!d||d.counter||d.until<now||hostile(s,d.actor))return false;
  const offer=bargaining(s);
  start();
  if(offer.accept){
   d.returned+=offer.bonus;d.counter=true;
   news(s,'Revised offer · confirm before expiry','对方让步 · 到期前确认成交',null,'diplomacy');
  }else{
   const k=pair(s,d.actor);s.relations[k]=Math.max(-100,(s.relations[k]||0)-2);
   w.trust[d.actor]=(w.trust[d.actor]||0)-1;w.deal=null;
   news(s,'Talks broke down · relations −2','使团离席 · 关系 −2',null,'diplomacy');
  }
 }else if(action==='work'){
  const q=yieldQuote(s,id,g,wage);
  if(!q||!q.qty||q.busy||!spend(q.cost))return false;
  start();f.treasury-=q.cost;f.manpower-=q.teams*200;
  w.jobs.push({id,g,qty:q.qty,crew:q.teams*200,wage,revision:r.controlRevision||0});
  if(!w.lesson||w.lesson.stage==='lost'||(w.lesson.stage==='stock'&&!amount(w,w.lesson.g))){
   w.lesson={stage:'crew',id,g,cost:q.cost,qty:q.qty};
  }
  opinions(w,[0,0,wage-2,(wage-2)*3]);
  news(s,'Work crews sent · '+names[g][0],'已派工 · '+names[g][1],id,'goods');
 }else if(action==='caravan'){
  const q=caravanQuote(s);
  if(!q.ready)return false;
  start();f.treasury-=8;w.stock[q.commodity]-=3;w.caravan={start:q.start,g:q.commodity,left:6,delays:0};
  news(s,'Caravan dispatched via Parthia','商队经安息出发',q.start,'goods');
 }else if(action==='collect'||action==='deposit'){
  const item=s.markets?.regions?.[id]?.goods?.[sharedGoods[g]];
  if(!r||!validGood||!item||besieged(s,id))return false;
  const qty=action==='deposit'?Math.min(3,amount(w,g)):-Math.min(3,Math.max(0,item.stock-item.consumption*districtPolicy(s,id).reserve));
  if(!qty||qty>0&&item.stock+qty>Math.max(80,item.production*24)+(r.buildings?.includes('market_halls')?20:0))return false;
  start();item.stock+=qty;w.stock[g]=amount(w,g)-qty;
  news(s,'Local depot · '+names[g][0]+' '+qty,'地方仓储 · '+names[g][1]+' '+qty,id,'goods');
 }else if(action==='sell'){
  if(!validGood||!amount(w,g))return false;
  const n=Math.min(3,amount(w,g)),cash=n*salePrice(s,g);start();
  if(w.lesson?.stage==='stock'&&w.lesson.g===g){
   w.lesson.stage='sold';w.lesson.cash=cash;w.lesson.sold=n;
  }
  w.stock[g]-=n;f.treasury+=cash;w.prices[g]=Math.min(4,(w.prices[g]||0)+2);w.trade+=cash;
  news(s,n+' '+names[g][0]+' · +'+cash+' ¤',names[g][1]+' × '+n+' · +'+cash+' ¤',null,'goods');
 }else if(action==='craft'){
  const recipe=Number.isInteger(i)&&workshops[i];
  if(!r||!recipe||!canPay(w,recipe[2])||besieged(s,id))return false;
  const [, ,items,key,n]=recipe,store=s.markets?.regions?.[id]?.goods?.[key];
  if(!store&&!['wine','food','treasury'].includes(key))return false;
  start();pay(w,items);
  if(store){store.stock+=n;store.produced=(store.produced||0)+n}
  else if(key==='wine')w.vintages.push({at:now,n});
  else add(f,key,n);
  opinions(w,[0,0,0,0,2]);news(s,recipe[0]+' · +'+n,recipe[1]+' · +'+n,id,'goods');
 }else if(action==='uncork'){
  if(!w.vintages.length)return false;
  start();const lot=w.vintages.shift(),price=lot.n*(3+Math.min(4,Math.floor((now-lot.at)/3)));
  f.treasury+=price;w.trade+=price;news(s,'Vintage sold · +'+price+' ¤','酒窖出货 · +'+price+' ¤',null,'goods');
 }else if(action==='build'){
  const p=Number.isInteger(i)&&projects[i];
  if(!p||!r||!districtPolicy(s,id).build||besieged(s,id)||(i===3&&s.player==='han')||(i>=4&&s.player!=='han')||w.works.some(a=>a.id===id||a.i===i))return false;
  const local=amount(w,p[4])>=p[5],cost=p[2]+(local?0:p[5]*6);
  if(!spend(cost))return false;
  start();if(local)w.stock[p[4]]-=p[5];f.treasury-=cost;w.works.push({id,i,left:p[3]});
  news(s,'Construction · '+p[0],'开工 · '+p[1],id,'build');
 }else if(action==='law'||action==='lobby'){
  const b=Number.isInteger(i)&&laws[i];
  if(!b||w.law===i||w.session===now)return false;
  if(action==='lobby'){
   if(!spend(4)||w.lobby!=null)return false;
   start();f.treasury-=4;w.lobby=i;return true;
  }
  if(!spend(b[2])||votes(s,i)<51)return false;
  start();f.treasury-=b[2];opinions(w,b[3]);w.law=i;w.session=now;w.lobby=null;
  news(s,'Passed · '+b[0],'议案通过 · '+b[1]);
 }else if(action==='patron'){
  const p=s.world?.characters?.[actor];
  if(!p||p.alive===false||p.missing||p.faction!==s.player||!spend(8)||w.patron===actor||w.appointed===now)return false;
  start();f.treasury-=8;w.appointed=now;w.patron=actor;
  const family=p.familyId||actor;w.houses[family]=(w.houses[family]||0)+1;
  const penalty=Math.min(9,w.houses[family]*3);
  opinions(w,[7,0,-penalty]);news(s,'Family influence · citizens −'+penalty,'家族势力扩大 · 自由民 −'+penalty);
 }else if(action==='deal'||action==='reject'){
  const d=w.deal;if(!d||d.until<now||hostile(s,d.actor))return false;
  const other=s.factions[d.actor],accept=action==='deal';
  if(!other||accept&&(f[d.give]<d.cost||other[d.get]<d.returned))return false;
  start();
  if(accept){f[d.give]-=d.cost;other[d.give]+=d.cost;f[d.get]+=d.returned;other[d.get]-=d.returned}
  const k=pair(s,d.actor);s.relations[k]=Math.max(-100,Math.min(100,(s.relations[k]||0)+(accept?5:-3)));
  w.trust[d.actor]=(w.trust[d.actor]||0)+(accept?1:-1);w.deal=null;
  news(s,accept?'Trade accepted · relations +5':'Refused · relations −3',accept?'成交 · 关系 +5':'拒绝交易 · 关系 −3',null,'diplomacy');
 }else if(action==='police'||action==='tolerate'){
  if(!w.issue||action==='police'&&!spend(7))return false;
  start();const hard=action==='police';
  f.treasury+=hard?-7:6;w.disorder=clamp(w.disorder+(hard?-21:13));opinions(w,[0,hard?-5:5,hard?5:-7]);w.issue=null;
  news(s,hard?'Patrols deployed':'Contraband tolerated',hard?'派出巡逻队':'默许走私');
 }else if(action==='rally'||action==='supply'){
  if(w.opening||!spend(action==='rally'?6:9))return false;
  start();w.opening=action;f.treasury-=action==='rally'?6:9;
  if(action==='rally'){add(f,'legitimacy',5);opinions(w,[-6,0,9,4]);news(s,'Assembly · legitimacy +5','集会演说 · 合法性 +5')}
  else {f.food+=14;opinions(w,[0,4,0,0,0,6]);news(s,'Stores prepared · food +14','整备粮仓 · 粮食 +14')}
 }else return false;
 return true;
}

export function advanceLiving(s){
 const w=s.living,now=turn(s);
 if(!w||w.owner!==s.player||!eligible(s)||w.last===now)return;
 w.last=now;
 const f=s.factions[s.player],elapsed=now-w.start;
 travel(s,w,f);
 for(const a of Object.values(w.local))a.fatigue=Math.max(0,a.fatigue-9);
 for(const g in w.prices)w.prices[g]=Math.max(0,w.prices[g]-1);
 for(const job of w.jobs.splice(0)){
  f.manpower+=job.crew;
  const tracked=w.lesson?.stage==='crew'&&w.lesson.id===job.id&&w.lesson.g===job.g;
  const site=owned(s,job.id);
  if(!site||besieged(s,job.id)||job.revision!=null&&(site.controlRevision||0)!==job.revision){
   if(tracked)w.lesson.stage='lost';
   news(s,'Work interrupted · crews returned','战事中断生产，工队撤回',job.id);continue;
  }
  const a=w.local[job.id]||={fatigue:0};a.fatigue=Math.min(45,a.fatigue+14);
  w.stock[job.g]=amount(w,job.g)+job.qty;
  if(tracked)w.lesson.stage='stock';
  news(s,names[job.g][0]+' +'+job.qty,names[job.g][1]+'入库 +'+job.qty,job.id,'goods');
 }
 if(w.caravan){
  const c=w.caravan,p=s.factions.parthia;
  if(!p||hostile(s,'parthia')||!owned(s,c.start)||besieged(s,c.start)||p.treasury<24&&c.left===1){
   if(++c.delays>=3){w.stock[c.g]=amount(w,c.g)+3;w.caravan=null;news(s,'Caravan turned back · cargo recovered','商路中断，商队退回原货',c.start)}
   else news(s,'Caravan delayed','商队受阻，延迟一个月',c.start);
  }else if(--c.left===0){
   p.treasury-=24;f.treasury+=24;w.trade+=24;
   const returnGood=s.player==='han'?40:21;
   w.stock[returnGood]=amount(w,returnGood)+1;
   w.caravan=null;news(s,'Parthian exchange · +24 gold and '+names[returnGood][0],'安息转运结算 · +24 金与一批'+names[returnGood][1],c.start,'goods');
  }
 }
 const patron=s.world.characters[w.patron];
 if(w.patron&&(!patron?.alive||patron.faction!==s.player||patron.missing)){
  w.patron=null;opinions(w,[-6]);news(s,'Vacant works office','监工职位空缺，请另择人选');
 }
 for(const work of w.works){
  const p=projects[work.i];
  if(!districtPolicy(s,work.id)?.build||besieged(s,work.id)){
   if(!work.halted)news(s,'Works suspended · '+p[0],'工程停摆 · '+p[1],work.id);
   work.halted=true;continue;
  }
  work.halted=false;
  if(work.left){
   work.left=Math.max(0,work.left-(w.patron&&elapsed%2===0?2:1));
   if(!work.left)news(s,p[0]+' complete',p[1]+'落成',work.id,'build');
  }
  if(!work.left)add(f,p[6],p[7]);
 }
 if(w.law!=null){const b=laws[w.law];add(f,b[4],b[5])}
 if(f.food<12){opinions(w,[0,0,-6,-5]);w.disorder=clamp(w.disorder+5)}
 if(f.tax==='high')opinions(w,[0,-2,-2,-2]);
 if(f.tax==='low')opinions(w,[0,1,1,1]);
 if(f.treasury<0)opinions(w,[0,0,0,0,0,-5]);
 if(w.factions[3]<30)f.food-=2;
 if(w.factions[4]<30)f.treasury-=2;
 if(w.factions[5]<30)for(const a of s.armies)if(a.owner===s.player)add(a,'morale',-2);
 if(w.factions[0]<30)add(f,'legitimacy',-1);
 if(w.factions[1]<30)f.treasury-=3;
 if(w.factions[2]<30||w.factions[6]<30)add(f,'stability',-2);
 for(const v of s.estates?.receipts||[]){
  if(v.forced)opinions(w,[2,0,-2,0,0,0,-8]);
  if(v.value>0)w.trade+=v.value;
 }
 w.disorder=clamp(w.disorder+(f.tax==='high'?5:2)+(w.trade>60?2:0));
 if(w.issue&&w.issue.until<=now){
  f.treasury-=6;add(f,'stability',-2);w.issue=null;
  news(s,'Raided · −6 treasury, −2 stability','货物遭劫 · 国库 −6，稳定 −2');
 }
 if(w.disorder>=60){add(f,'stability',-2);f.treasury-=3}
 if(!w.issue&&elapsed%4===0)w.issue={pirates:s.player!=='han'&&elapsed%8===0,until:now+2};
 if(w.deal&&(now>w.deal.until||hostile(s,w.deal.actor)))w.deal=null;
 if(!w.deal&&elapsed%3===1){
  const pool=(s.player==='han'?['shanshan','parthia']:['egypt','numidia','parthia','armenia']).filter(id=>s.factions[id]&&!hostile(s,id)&&s.regions.some(r=>r.owner===id));
  const actor=pool[Math.floor(elapsed/3)%pool.length];
  if(actor){
   const other=s.factions[actor],tr=w.trust[actor]||0;
   const exportsGrain=other.food>=24&&(actor==='egypt'||actor==='shanshan'||f.food<30||other.treasury<20);
   const terms=exportsGrain?{give:'treasury',cost:Math.max(5,11-tr),get:'food',returned:16}:{give:'food',cost:12,get:'treasury',returned:Math.max(5,13+tr)};
   if(other[terms.get]>=terms.returned&&tr>-3){
    w.deal={actor,...terms,until:now+1};
    news(s,'Trade envoy · reply this month or next','贸易使团抵达 · 本月或下月可答复',null,'diplomacy');
   }
  }
 }
 // Settle the previous half-year before offering the next one.
 const m=w.mandate;
 if(m&&!m.done&&elapsed>12+m.cycle*6&&elapsed<=18+m.cycle*6){
  const target=s.player==='han'?'hanHexi':s.player==='caesar'?'italiaN':'roma';
  const secure=owned(s,target)&&!besieged(s,target);
  const goal=goals(m.cycle)[m.i];
  m.progress=[w.trade-m.base,secure?m.progress+1:0,m.progress+Number(f.food>=30&&w.disorder<=45)][m.i];
  if(m.progress>=goal){
   m.done=true;
   const [key,n]=[['treasury',24],['manpower',1600],['stability',8]][m.i];
   add(f,key,n);add(f,'legitimacy',3);w.honors=(w.honors||0)+1;
   news(s,['Guilds · +24 gold','Veterans · +1600 levies','Relief · +8 stability'][m.i]+' / +3 legitimacy',
    ['商会 · 国库 +24','老兵归队 · 兵源 +1600','赈济 · 稳定 +8'][m.i]+' / 合法性 +3');
  }else if(elapsed===18+m.cycle*6){
   add(f,'legitimacy',-2);news(s,'Pledge missed · legitimacy −2','失信 · 合法性 −2');
  }
 }
 if(elapsed<=12){
  const target=s.player==='han'?'hanHexi':s.player==='caesar'?'italiaN':'roma';
  w.achieved||=[];
  for(const [key,met,en,zh] of [
   ['front',elapsed===3&&owned(s,target)&&!besieged(s,target),'Front secured','守住前线'],
   ['trade',w.trade>=36,'Merchant network','商路初成'],
   ['works',w.works.some(a=>!a.left&&!a.halted),'First monument','首项工程竣工']
  ]){
   if(!met||w.achieved.includes(key))continue;
   w.achieved.push(key);f.treasury+=8;add(f,'legitimacy',2);
   news(s,en+' · +8 gold, +2 legitimacy',zh+' · 国库 +8，合法性 +2');
  }
 }
 const battle=s.battles?.find(b=>b.month===s.month&&b.year===s.year&&[b.attacker.owner,b.defender.owner].includes(s.player));
 if(battle){
  const won=battle.attackerWins===(battle.attacker.owner===s.player);
  opinions(w,[won?2:-3,0,0,0,0,won?4:-4]);news(s,won?'Battle won':'Battle lost',won?'战斗胜利':'战斗失利',battle.region,'battle');
 }
}

// A corrupt optional ledger must not break rendering after a campaign is loaded.
export function validateLiving(s){
 const w=s.living;if(w==null)return;
 const count=n=>Number.isSafeInteger(n)&&n>=0;
 const items=x=>Array.isArray(x);
 const numeric=o=>o&&typeof o==='object'&&!items(o)&&Object.values(o).every(Number.isSafeInteger);
 const known=id=>s.regions.some(r=>r.id===id);
 const valid=w.owner===s.player&&Number.isSafeInteger(w.start)&&count(w.disorder)&&count(w.trade)
  &&items(w.factions)&&w.factions.length===groups.length&&w.factions.every(count)
  &&items(w.jobs)&&w.jobs.length<=3&&new Set(w.jobs.map(j=>j?.id)).size===w.jobs.length
  &&w.jobs.every(j=>j&&known(j.id)&&[200,400,600,800].includes(j.crew)&&count(j.qty)&&j.qty>0&&count(j.g)
   &&plots(j.id).some(p=>p.good===j.g&&j.qty<=Math.floor((j.crew/200)*(p.grade+1)/3))
   &&[1,2,3].includes(j.wage)&&(j.revision===undefined||count(j.revision)))
  &&items(w.works)&&new Set(w.works.map(p=>p?.id)).size===w.works.length&&new Set(w.works.map(p=>p?.i)).size===w.works.length
  &&w.works.every(p=>p&&known(p.id)&&count(p.i)&&projects[p.i]&&count(p.left)&&p.left<=projects[p.i][3])
  &&items(w.vintages)&&w.vintages.every(v=>v&&count(v.n)&&Number.isSafeInteger(v.at))
  &&numeric(w.stock)&&numeric(w.houses)&&numeric(w.prices)&&numeric(w.trust)
  &&Object.keys(w.stock).every(g=>String(Number(g))===g&&names[g]&&count(w.stock[g]))
  &&w.local&&typeof w.local==='object'&&Object.values(w.local).every(a=>a&&count(a.fatigue))
  &&items(w.news)&&w.news.every(n=>n&&Number.isSafeInteger(n.at)&&typeof n.en==='string'&&typeof n.zh==='string'&&(!n.region||known(n.region)))
  &&(w.law==null||count(w.law)&&laws[w.law])
  &&(w.convoy==null||validConvoy(s,w.convoy)&&w.convoy.delay<2)
  &&(w.arrival==null||validConvoy(s,w.arrival)&&Number.isSafeInteger(w.arrival.at)&&['blocked','recalled','delivered'].includes(w.arrival.status))
  &&(w.streak==null||[0,1,2].includes(w.streak))
  &&(w.arrival?.lost==null||[0,3,9].includes(w.arrival.lost))
  &&(w.seals==null||count(w.seals)&&w.seals<=7)&&(w.trips==null||count(w.trips))
  &&(w.lesson==null||known(w.lesson.id)&&count(w.lesson.g)&&names[w.lesson.g]&&count(w.lesson.cost)&&count(w.lesson.qty)
   &&(['crew','lost','stock'].includes(w.lesson.stage)||w.lesson.stage==='sold'&&count(w.lesson.cash)&&count(w.lesson.sold)))
  &&(w.honors==null||count(w.honors))
  &&(w.change==null||items(w.change)&&w.change.length===3&&w.change.every(Number.isSafeInteger))
  &&(!w.mandate||count(w.mandate.cycle)&&[0,1,2].includes(w.mandate.i)&&count(w.mandate.base)&&w.mandate.base<=w.trade&&count(w.mandate.progress)&&typeof w.mandate.done==='boolean')
  &&(!w.achieved||items(w.achieved))
  &&(!w.issue||Number.isSafeInteger(w.issue.until))
  &&(!w.caravan||known(w.caravan.start)&&count(w.caravan.left)&&count(w.caravan.delays)&&[2,21].includes(w.caravan.g))
  &&(!w.deal||Object.hasOwn(s.factions,w.deal.actor)&&Number.isSafeInteger(w.deal.until)&&count(w.deal.cost)&&count(w.deal.returned)&&['food','treasury'].includes(w.deal.give)&&['food','treasury'].includes(w.deal.get));
 if(!valid)throw new Error('Invalid provincial ledger');
}
