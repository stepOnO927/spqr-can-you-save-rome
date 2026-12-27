import {RATION_SOLDIER_MONTHS,produceMarketGood} from './market-goods.js?v=world-main-merge-1';
import {reserveBudget} from './front.js';
import {REGIONS,ROUTES} from './data.js?v=world-main-merge-1';
import {startResearch,startConstruction} from './inventions.js?v=world-main-merge-1';
import {TRADITIONS} from './religious-demographics.js';
export const paths=['legacy','faith','dominion','science'];
export const arts=['author','philosopher','artist','musician','historian','architect','scientist','statesman'];
export const schools=['engineering','nature','medicine','metals','power','education'];
export const milestones=['academy','repository','workshop','engine','revolution'];
export const units={missionary:[8,4,3],priest:[9,5,3],apostle:[14,9,4],theologian:[13,10,2],inquisitor:[12,8,3],prophet:[20,11,5],bishop:[16,7,5],pilgrim:[5,2,1]};
export const doctrines=['mission','charity','tithe','ascetic','royal','martial','learning','commerce','tolerance','crusade'];
export const doctrinesCost=24;
const seats={senate:'roma',caesar:'cisalpine',han:'hanGuanzhong',shanshan:'shanshanOasis'};
const idx=(s,id)=>s.regions.find(r=>r.id===id);
const clock=s=>s.year*12+s.month;
const pair=(a,b)=>[a,b].sort().join(':');
const war=(s,a,b)=>a!==b&&s.wars.some(w=>w.includes(a)&&w.includes(b));
const clamp=(v,max=100)=>Math.max(0,Math.min(max,v));
const has=(r,k)=>r?.buildings?.includes(k);
const land=(s,id)=>s.regions.filter(r=>r.owner===id);
const rand=w=>(w.seed=(Math.imul(1664525,w.seed)+1013904223)>>>0)/4294967296;
const choose=(w,a)=>a[Math.floor(rand(w)*a.length)];
const total=(a,fn)=>a.reduce((v,r)=>v+fn(r),0);
const alive=(s,id)=>s.regions.some(r=>r.owner===id);
const known=(s,id,k)=>s.inventions[id]?.knownMaterial.includes(k)||s.inventions[id]?.knownIdeas.includes(k);
const pact=(w,a,b)=>w.treaties.find(x=>x.actor===a&&x.host===b&&x.end>w.time&&!x.broken);
const goods=(s,r)=>s.markets?.regions[r.id]?.goods||{};
const standing=(s,a,b,d)=>{const k=pair(a,b);s.relations[k]=clamp((s.relations[k]||0)+100+d,200)-100};
const special={caesar:2,senate:2,egypt:0,han:3,parthia:3,armenia:1,galatia:0};
export function initPaths(s){
 if(s.paths?.version===1)return s.paths;
 const w=s.paths={version:1,seed:s.seed||1,time:clock(s),start:clock(s),serial:0,seats:{},nations:{},faiths:{},units:[],works:[],treaties:[],events:[],wins:[],history:[],borders:{},extreme:false};
 for(const r of s.regions)w.borders[r.id]=r.owner;
 for(const id of Object.keys(s.factions)){
  const core=REGIONS.filter(r=>r.owner===id&&idx(s,r.id)).map(r=>r.id);
  if(!core.length||id==='rebels')continue;
  const seat=w.seats[id]=core.includes(seats[id])?seats[id]:core[0];
  const faith=Object.keys(idx(s,seat).population?.traditions||{})[0]||'local';
  w.nations[id]={core,faith,policy:'open',goal:special[id]??1,people:[],progress:[0,0,0,0],streak:[0,0,0,0],levels:schools.map(()=>0),labs:{},machines:[],outreach:{},prestige:0,grievances:{},bans:{},defences:0,stage:0};
 }
 return w;
}
function record(w,kind,actor,target,value){
 w.events.unshift({time:w.time,kind,actor,target,value});w.events.length=Math.min(90,w.events.length);
}
function links(s,id){
 const out=[];
 for(const [a,b] of ROUTES)if(a===id||b===id)out.push(a===id?b:a);
 // Caravans, books and pilgrims can cross the abstract gap between the two theatres.
 if(id==='shanshanOasis')out.push('media');
 if(id==='media')out.push('shanshanOasis');
 return out.filter(x=>idx(s,x));
}
export function journey(s,from,to,owner,trade=false){
 const q=[[from]],seen=new Set([from]);
 for(const p of q){
  const a=p.at(-1);
  if(a===to)return p;
  for(const b of links(s,a)){
   if(seen.has(b))continue;
   if(trade){
    const host=idx(s,b)?.owner;
    if(!host||war(s,owner,host)||s.paths?.nations[host]?.bans?.[owner]>s.paths?.time)continue;
   }
   seen.add(b);q.push([...p,b]);
  }
 }
 return [];
}
export function share(r,id){return r?.population?.traditions?.[id]||0}
function convert(r,id,points){
 if(!r?.population||!id)return;
 const t=r.population.traditions||={local:100},other=Object.keys(t).filter(k=>k!==id);
 const sum=total(other,k=>t[k]);
 if(!sum)return;
 const gain=Math.min(sum,points);
 for(const k of other)t[k]*=1-gain/sum;
 t[id]=100-(sum-gain);
}
export function census(r){
 const pop=r.population.total,parts=Object.entries(r.population.traditions);
 let left=pop;
 return Object.fromEntries(parts.map(([k,v],i)=>{const count=i===parts.length-1?left:Math.min(left,Math.floor(pop*v/100));left-=count;return [k,count]}));
}
function faithOf(w,n){return w.faiths[n.faith]}
function controlled(s,id,r){
 return r?.owner===id&&!s.armies.some(a=>a.men>0&&a.owner!==id&&(a.siege?.region===r.id||a.region===r.id&&war(s,id,a.owner)));
}
const seatsOf=w=>Object.values(w.seats);
function schoolBonus(s,id,n,i){
 const a=land(s,id);
 return [a.filter(r=>has(r,'roads')).length>=5||n.defences>=3,n.people.filter(p=>p.role==='scientist').length>=2,a.some(r=>has(r,'baths')&&r.population.satisfaction>=70),a.filter(r=>goods(s,r).iron?.production>0).length>=3,a.filter(r=>has(r,'dams')).length>=2,a.filter(r=>has(r,'archives')).length>=3][i];
}
export const basics=['roads','archives','water','metalworking','water','archives'];
export function metrics(s,id){
 const w=initPaths(s),n=w.nations[id],rs=land(s,id),all=s.regions,people=total(all,r=>r.population?.total||0)||1;
 const states=Object.keys(w.nations).filter(k=>alive(s,k)),others=states.filter(k=>k!==id);
 const works=w.works.filter(a=>a.origin===id&&!a.lost),epics=works.filter(a=>a.quality>=4);
 const readers=r=>Math.max(0,...works.map(a=>a.reach[r.id]||0));
 const proportion=(a,fn)=>total(a,r=>(r.population?.total||0)*fn(r))/(total(a,r=>r.population?.total||0)||1);
 const covered=others.filter(k=>proportion(land(s,k),readers)>=25).length;
 const reach=total(all,r=>readers(r)*(r.population?.total||0))/people;
 const f=faithOf(w,n),rule=r=>share(r,n.faith),followers=total(all,r=>rule(r)*(r.population?.total||0))/people;
 const converted=states.filter(k=>w.extreme?proportion(land(s,k),rule)>=90:proportion(land(s,k),rule)>50).length;
 const held=seatsOf(w).filter(k=>controlled(s,id,idx(s,k))).length;
 const labs=milestones.filter(k=>n.labs[k]&&controlled(s,id,idx(s,n.labs[k]))).length;
 const machines=n.core.filter(k=>n.machines.includes(k)&&controlled(s,id,idx(s,k))).length;
 const counts=[
 [[epics.length,12],[new Set(epics.map(a=>a.role)).size,4],[epics.filter(a=>a.quality===5).length,3],[covered,others.length],[Math.floor(reach*100),6001]],
 [[+(f?.founder===id&&controlled(s,id,idx(s,f.city))),1],[converted,states.length],[Math.floor(followers),70]],
 [[held,seatsOf(w).length],[+controlled(s,id,idx(s,w.seats[id])),1]],
 [[n.levels.reduce((a,b)=>a+b,0),18],[labs,5],[machines,Math.ceil(n.core.length*.6)],[+(s.factions[id].treasury>=0&&rs.length>0&&!n.damage),1]]
 ];
 return counts.map((a,i)=>{
  const ready=rs.length>0&&a.every(([v,t])=>v>=t);
  const duration=i===2?6:12;
  const weighted=i===3?a.slice(0,3):i===2?a.slice(0,1):a;
  const pct=ready?95+Math.floor(5*n.streak[i]/duration):Math.min(94,Math.floor(95*total(weighted,([v,t])=>t?Math.min(1,v/t):1)/weighted.length));
  return {counts:a,ready,duration,pct:Math.min(100,pct)};
 });
}
export function judge(s){
 const w=initPaths(s);
 if(w.judged===w.time)return;
 w.judged=w.time;
 for(const [id,n] of Object.entries(w.nations)){
  const report=metrics(s,id);
  report.forEach(({ready,duration,pct},i)=>{
   n.streak[i]=ready?Math.min(duration,n.streak[i]+1):0;
   if(n.streak[i]===duration&&!w.wins.some(x=>x.id===id&&x.path===i)){
    w.wins.push({id,path:i,year:s.year,month:s.month});record(w,'victory',id,null,i);
   }
   n.progress[i]=w.wins.some(x=>x.id===id&&x.path===i)?100:pct;
  });
 }
}

export const reforms={
 senate:'senatorial_consultation',crown:'central_administration',staff:'professional_organization',exchange:'public_works',conscience:'religious_accommodation',liberty:'labor_mobility',embassy:'diplomatic_accommodation',schooling:'rhetorical_education',justice:'legal_reform'
};
export const programs={
 library:['archives',12],greatLibrary:['library',18],theatre:['rhetorical_education',12],studio:['inscriptions',10],lyceum:['philosophical_patronage',14],scriptorium:['archives',10],translation:['archives',14],museum:['library',12],college:['lyceum',18],
 altar:['ritual_precinct',6],temple:['ritual_precinct',12],cathedral:['temple',18],seminary:['temple',14],pilgrimage:['temple',12],headquarters:['seminary',18],shrine:['cathedral',24]
};
const site=(r,k)=>r?.institutes?.includes(k);
const dates=w=>({time:w.time,id:++w.serial});
const aliases={
 han:[['Wei Qiu','卫秋'],['Chen Shu','陈舒'],['Lu Heng','陆衡'],['Du Yu','杜羽']],
 egypt:[['Nefru','奈芙鲁'],['Paser','帕塞尔'],['Aset','阿塞特'],['Hori','霍里']],
 parthia:[['Mithra','米特拉'],['Arsam','阿尔萨姆'],['Roxana','罗克珊'],['Vardan','瓦尔丹']],
 galatia:[['Dion','狄翁'],['Kleio','克利欧'],['Thales','泰勒斯'],['Hera','赫拉']],
 roman:[['Lucia','卢基娅'],['Aulus','奥卢斯'],['Flavia','弗拉维娅'],['Sextus','塞克斯图斯']]
};
const genres=[['Ballad','长歌'],['Dialogues','思辨录'],['Bronze figures','群像'],['Hymns','颂'],['Annals','纪年'],['Colonnade','柱廊'],['Observations','观象录'],['Charter','法典']];
function talent(w,id,n,role,r){
 const mentor=n.people.find(p=>p.role===role);
 const person={...dates(w),role,origin:id,birthplace:r.id,born:w.time-12*(20+Math.floor(rand(w)*17)),skill:55+Math.floor(rand(w)*36),style:Math.floor(rand(w)*4),loyalty:70,faith:n.faith,wealth:0,renown:0,health:100,mentor:mentor?.id,career:[],friends:[],rivals:[],temper:rand(w),politics:n.policy};
 const names=aliases[id]||aliases[['caesar','senate'].includes(id)?'roman':'galatia'];
 person.name=names[(person.id+person.style)%names.length];
 if(mentor)mentor.friends.push(person.id);
 const rival=n.people.find(a=>a.style!==person.style&&a!==mentor);
 if(rival){person.rivals.push(rival.id);rival.rivals.push(person.id)}
 n.people.push(person);
}
function workSite(s,rs,p){
 const sculpture=p.role==='artist'||p.role==='architect';
 const supply=r=>{const g=goods(s,r);return sculpture?g.stone?.stock||0:Math.max(g.papyrus?.stock||0,g.timber?.stock||0)};
 return rs.filter(r=>supply(r)>=1).sort((a,b)=>supply(b)-supply(a))[0];
}
function publish(s,id,n,r,p,memoir=null){
 const w=s.paths,stock=goods(s,r),sculpt=p.role==='artist'||p.role==='architect';
 const key=sculpt?'stone':stock.papyrus?.stock?'papyrus':'timber';
 if(!(stock[key]?.stock>=1))return false;
 stock[key].stock--;
 stock[key].usedForManufacture=(stock[key].usedForManufacture||0)+1;
 const battles=(s.battles||[]).filter(b=>[b.attacker.owner,b.defender.owner].includes(id));
 const score=p.skill+rand(w)*33+(p.role==='historian'&&battles.length?10:0)+(site(r,'studio')||site(r,'lyceum')?6:0)+(s.factions[id].stability-50)/6+(n.policy==='open'?3:0);
 const a={...dates(w),author:p.id,role:p.role,origin:id,holder:id,city:r.id,home:r.id,quality:1+[64,76,87,102].filter(t=>score>=t).length,condition:100,copies:1,translations:[],reach:{[r.id]:50},routes:[],material:key,context:battles[0]?.region,style:p.style};
 const genre=genres[arts.indexOf(p.role)];
 if(memoir){
  a.battle=memoir.key;a.context=memoir.region;
  if(memoir.won)a.quality=Math.min(5,a.quality+1);
  else s.factions[id].legitimacy=clamp(s.factions[id].legitimacy-2);
 }
 const setting=idx(s,a.context)||r;
 a.title=[genre[0]+' of '+setting.name[0]+' · '+(p.career.length+1),setting.name[1]+genre[1]+' · '+(p.career.length+1)];
 if(memoir)a.title= memoir.won?['The campaign of '+setting.name[0],setting.name[1]+'战记']:['After the defeat at '+setting.name[0],setting.name[1]+'败后书'];
 a.by=p.name;
 w.works.push(a);p.career.push(a.id);p.skill=Math.min(100,p.skill+4);p.renown+=a.quality;p.wealth+=2;
 record(w,'published',id,null,a.id);
 return true;
}
export function debatePreview(s,u){
 const w=s.paths,r=idx(s,u.place),n=w.nations[u.owner],doctrine=w.faiths[u.faith]?.doctrine;
 const home=r.owner===u.owner;
 const power=u.power+u.level+share(r,u.faith)/12+w.units.filter(a=>a.place===u.place&&a.faith===u.faith&&!a.prison).length+(home&&site(r,'temple')?4:0)+(home&&n.policy==='unity'?2:0)+(doctrine==='martial'?1:0);
 return {power,range:[r.id,...links(s,r.id)]};
}
function preach(s,u,r,points,active){
 const w=s.paths,n=w.nations[r.owner];
 if(active&&n&&r.owner!==u.owner){
  const t=pact(w,u.owner,r.owner);
  if(t){
   t.broken=w.time;n.grievances[u.owner]=w.time+24;standing(s,u.owner,r.owner,-28);
   for(const id of Object.keys(w.nations))if(id!==u.owner&&id!==r.owner)standing(s,id,u.owner,-3);
   record(w,'broken',u.owner,r.owner,u.id);
  }
 }
 convert(r,u.faith,points*(n?.policy==='unity'&&n.faith!==u.faith?.65:1));
}
// Feed an isolated garrison from its own local market. One batch needs
// a real grain lot and paid processing, and leaves a civilian reserve.
export function rationQuote(s,id,a){
 const r=a&&idx(s,a.region),stock=r&&goods(s,r).grain;
 if(!r||a.owner!==id||r.owner!==id||a.move||a.siege||a.reorg||!(a.men>0)||
    a.expeditionSupply?.status!=='cut_off'||r.loyalty<35||
    s.armies.some(b=>b.siege?.region===r.id)||!stock||!goods(s,r).provisions||!(stock.stock>=2)||
    !Number.isFinite(stock.price)||stock.price<=0||
    (a.fieldRations||0)+RATION_SOLDIER_MONTHS>a.men*6+RATION_SOLDIER_MONTHS)return null;
 return {cost:Math.ceil(stock.price)+1,place:r.id};
}
// Route the exhibition to a reachable audience. Repeating the same port
// in a populous country may never reach a quarter of its population.
export function exhibitionRoute(s,id,art,target){
 const w=s.paths;
 if(!art||art.origin!==id||art.holder!==id||art.tour||art.destroyed||art.lost||
    idx(s,art.home)?.owner!==id||!art.reach[art.home]||id===target||
    !w.nations[target]||war(s,id,target)||w.nations[target].bans[id]>w.time)return [];
 const books=w.works.filter(a=>a.origin===id&&!a.lost);
 const choices=land(s,target).map(r=>{
  const present=Math.max(0,...books.map(a=>a.reach[r.id]||0));
  const gain=r.population.total*Math.max(0,20+8*art.quality-present);
  return {r,gain};
 }).sort((a,b)=>b.gain-a.gain||Number(has(b.r,'ports'))-Number(has(a.r,'ports')));
 for(const {r} of choices){
  const route=journey(s,art.home,r.id,id,true);
  if(route.length>1)return route;
 }
 return [];
}
export function action(s,id,kind,key,place,target,extra={}){
 const w=initPaths(s),n=w.nations[id],r=idx(s,place),f=s.factions[id],x=s.inventions[id],other=w.nations[target];
 if(!n||!r||!x||!alive(s,id))return 'region';
 const mine=r.owner===id,own=land(s,id),unit=w.units.find(u=>u.id===Number(key)),p=n.people.find(a=>a.id===Number(key)),art=w.works.find(a=>a.id===Number(key)&&!a.lost);
 const pay=(cost,faith=0)=>{if((cost>0&&f.treasury<cost)||x.faith<faith)return false;f.treasury-=cost;x.faith-=faith;return true};
 
 const rival=other&&target!==id&&alive(s,target);
 if(kind==='fieldMill'){
  const a=s.armies.find(a=>a.id===key),q=rationQuote(s,id,a);
  if(!q||q.place!==place)return 'region';
  if(!pay(q.cost))return 'cost';
  const market=s.markets.regions[place];
  const milled=produceMarketGood(market,'provisions',1);
  const stock=market.goods.provisions;
  // The batch goes straight to the army. Account for both production
  // and consumption without leaving a duplicate in the warehouse.
  stock.produced=(stock.produced||0)+milled;
  stock.usedForMilitary=(stock.usedForMilitary||0)+1;
  a.fieldRations=(a.fieldRations||0)+RATION_SOLDIER_MONTHS;
  return 'ok';
 }
 // Local administrators can distribute one shipment per region per quarter.
 if(kind==='annona'){
  if(!mine||!r.population||r.loyalty>=80||s.armies.some(a=>a.siege?.region===place))return 'region';
  if(clock(s)-(r.lastAnnona??-Infinity)<3)return 'busy';
  if(!(f.food>=12))return 'cost';
  f.food-=12;r.lastAnnona=clock(s);
  r.loyalty=clamp(r.loyalty+8);
  r.population.satisfaction=clamp(r.population.satisfaction+5);
  return 'ok';
 }
 if(kind==='moveWork'){
  const j=n.artist;
  if(!mine||!j?.awaitingMaterials||place===j.place)return 'region';
  const author=j.kind==='memoir'?{role:'historian'}:j.kind==='commission'&&n.people.find(a=>a.id===Number(j.key));
  if(!author||!workSite(s,[r],author))return 'materials';
  j.place=r.id;delete j.awaitingMaterials;
  record(w,'relocated',id,null,r.id);
  return 'ok';
 }
 if(kind==='retire'){
  if(!unit||unit.owner!==id||unit.prison)return 'unit';
  w.units=w.units.filter(a=>a!==unit);return 'ok';
 }
 if(kind==='dismiss'){
  if(!mine||!p||n.artist?.key==key)return 'person';
  n.people.splice(n.people.indexOf(p),1);
  const host=Object.keys(w.nations).find(k=>k!==id&&alive(s,k)&&!war(s,id,k)&&w.nations[k].people.length<12);
  if(host){p.loyalty=50;w.nations[host].people.push(p)}
  return 'ok';
 }
 if(kind==='exchange'){
  const swap=w.works.find(a=>a.id===Number(target)&&a.holder!==id&&!a.destroyed&&a.reach[place]);
  if(!mine||!swap||!art||art.destroyed||art.holder!==id||swap.quality>art.quality||war(s,id,swap.holder))return 'refuse';
  art.holder=swap.holder;art.home=swap.home;swap.holder=id;swap.home=r.id;return 'ok';
 }
 if(kind==='memoir'){
  const b=s.battles?.find(b=>b.id===key);
  const a=b?.attacker.owner===id?b.attacker:b?.defender.owner===id?b.defender:null;
  const person=s.world.characters?.[a?.characterId];
  if(!mine||n.artist||!a||!person?.alive||person.faction!==id||person.missing||w.works.some(v=>v.battle===key))return 'person';
  if(!pay(8))return 'cost';
  n.artist={kind,key,place,left:4,author:a.characterId,name:a.commander,region:b.region,won:b.attackerWins===(a===b.attacker)};return 'ok';
 }
 if(kind==='reformLaw'){
  if(!Object.hasOwn(reforms,key)||!known(s,id,reforms[key])||n.laws?.includes(key)||n.law)return 'requires';
  if(!pay(15))return 'cost';
  n.law={key,left:3};return 'ok';
 }
 if(kind==='tour'){
  if(!art||art.tour||art.origin!==id||!mine||!rival||!art.copies)return 'region';
  const route=exhibitionRoute(s,id,art,target);
  if(!route.length)return 'refuse';
  if(!pay(3+route.length))return 'cost';
  art.copies--;art.tour={route:route.slice(1),from:art.home};return 'ok';
 }
 if(kind==='study')return startResearch(s,id,key).reason||'ok';
 if(kind==='build')return startConstruction(s,id,place,key).reason||'ok';
 if(kind==='train'||kind==='commission'){
  if(!mine||n.artist)return 'busy';
  if(kind==='train'&&(!arts.includes(key)||n.people.length>=12)||kind==='commission'&&(!p||p.health<=0))return 'person';
  if(!pay(kind==='train'?8:5))return 'cost';
  n.artist={kind,key,place,left:kind==='train'?(site(r,'college')?2:4):(site(r,'theatre')?2:3)};
 }else if(kind==='invite'){
  const person=other?.people.find(a=>a.id===Number(key));
  if(!rival||!person||!person.renown||person.loyalty>75||other.artist?.key==key||!pay(30))return 'person';
  person.loyalty=95;other.people.splice(other.people.indexOf(person),1);n.people.push(person);standing(s,id,target,-8);
 }else if(kind==='ban'){
  if(!rival)return 'region';
  n.bans[target]=w.time+18;standing(s,id,target,-5);
 }else if(['buy','gift','steal','restore','copy'].includes(kind)){
  if(!art||!mine||art.destroyed)return 'region';
  if(kind==='buy'||kind==='steal'){
   if(art.holder===id||!art.reach[place]||!s.factions[art.holder])return 'region';
   const price=art.quality*(n.laws?.includes('exchange')?6:7);
   if(!pay(kind==='buy'?price:12))return 'cost';
   if(kind==='buy')s.factions[art.holder].treasury+=price;
   else{standing(s,id,art.holder,-20);if(rand(w)<.5)return 'caught'}
   art.holder=id;art.home=place;
  }else{
   if(art.holder!==id)return 'owner';
   if(kind==='gift'){
    if(!rival)return 'region';
    art.holder=target;art.home=land(s,target)[0].id;art.reach[art.home]=80;standing(s,id,target,12);
   }else if(kind==='restore'){if(!pay(5))return 'cost';art.condition=100}
   else{if(!pay(3))return 'cost';art.copies+=site(r,'scriptorium')?6:2}
  }
 }else if(kind==='institute'){
  if(!mine||!Object.hasOwn(programs,key)||site(r,key)||r.instituteJob)return 'busy';
  const [pre,cost]=programs[key];
  if(!known(s,id,pre)&&!site(r,pre))return 'requires';
  if(!pay(cost))return 'cost';
  r.instituteJob={id,key,left:3};
 }else if(kind==='policy'){
  if(!['open','unity','secular','tolerant'].includes(key)||key==='tolerant'&&!known(s,id,'religious_accommodation'))return 'requires';
  if(!pay(5))return 'cost';n.policy=key;
 }else if(kind==='adopt'){
  if(!Object.hasOwn(TRADITIONS,key)&&!Object.hasOwn(w.faiths,key))return 'requires';
  if(!own.some(a=>share(a,key)>=5))return 'followers';n.faith=key;
 }else if(kind==='found'||kind==='reform'){
  if(!mine||!doctrines.includes(key))return 'requires';
  if(kind==='found'){
   if(!has(r,'ritual_precinct')||!known(s,id,'ritual_precinct')||Object.values(w.faiths).some(a=>a.founder===id))return 'requires';
   const leader=w.units.find(u=>u.owner===id&&u.role==='prophet'&&u.place===place&&!u.prison);
   if(!leader||share(r,n.faith)<5)return 'followers';
   if(!pay(0,16))return 'cost';
   n.faith='rite'+(++w.serial);
   w.faiths[n.faith]={founder:id,city:place,name:String(extra.name||'').trim().slice(0,32),badge:['✦','☀','☾','◆'].includes(extra.badge)?extra.badge:'✦',color:/^#[0-9a-f]{6}$/i.test(extra.color)?extra.color:'#e8b652',doctrine:key};
   leader.faith=n.faith;convert(r,n.faith,35);
  }else{
   if(faithOf(w,n)?.founder!==id||!pay(0,doctrinesCost))return 'requires';
   faithOf(w,n).doctrine=key;
  }
 }else if(kind==='recruit'){
  if(!mine||!has(r,'ritual_precinct')||!Object.hasOwn(units,key)||n.policy==='secular'||w.units.filter(u=>u.owner===id).length>=12)return 'requires';
  if(['theologian','bishop','inquisitor'].includes(key)&&!site(r,'seminary'))return 'requires';
  const [cost,power,uses]=units[key];
  if(x.faith<cost)return 'cost';x.faith-=cost;
  w.units.push({...dates(w),role:key,owner:id,place,faith:n.faith,power,uses:uses+(faithOf(w,n)?.doctrine==='mission'?2:0),level:1,xp:0,hp:100,ap:1,route:[]});
 }else if(['travel','debate','spread','promote'].includes(kind)){
  if(!unit||unit.owner!==id||unit.prison||!unit.ap)return 'unit';
  const here=idx(s,unit.place);
  if(kind==='travel'){
   const route=journey(s,unit.place,place,id);
   if(route.length<2)return 'region';
   unit.route=route.slice(1);unit.ap=0;
  }else if(kind==='promote'){
   if(unit.xp<3||!['voice','logic'].includes(target))return 'unit';
   unit.xp-=3;unit.level++;if(target==='voice')unit.uses+=2;else unit.power+=3;
  }else if(kind==='spread'){
   if(unit.uses<1||unit.role==='inquisitor'&&here.owner!==id)return 'unit';
   preach(s,unit,here,15+unit.power+unit.level,true);unit.ap=0;unit.uses--;unit.xp++;
  }else{
   const enemy=w.units.find(a=>a.id===Number(target)&&!a.prison&&a.place===unit.place&&a.faith!==unit.faith&&a.owner!==id);
   if(!enemy||!['apostle','theologian','inquisitor'].includes(unit.role))return 'unit';
   const strength=u=>debatePreview(s,u).power+rand(w)*5;
   const [winner,loser]=strength(unit)>=strength(enemy)?[unit,enemy]:[enemy,unit];
   unit.ap=0;winner.xp+=2;loser.hp-=55;s.inventions[winner.owner].faith+=4;
   for(const k of debatePreview(s,winner).range)preach(s,winner,idx(s,k),9,false);
   record(w,'debate',winner.owner,loser.owner,here.id);
   if(loser.hp<=0)w.units.splice(w.units.indexOf(loser),1);
  }
 }else if(['arrest','expel','execute','release','confiscate'].includes(kind)){
  if(!unit||unit.owner===id||unit.prison&&unit.prison!==id||idx(s,unit.place)?.owner!==id)return 'unit';
  if(kind!=='release'&&n.permits?.[unit.owner]>w.time&&!war(s,id,unit.owner))return 'protected';
  if(kind!=='release'&&!s.armies.some(a=>a.owner===id&&a.region===unit.place&&!a.move&&a.men>0))return 'army';
  const foreign=w.nations[unit.owner];
  if(kind==='release'&&!unit.prison)return 'unit';
  if(kind==='execute'){
   if(!war(s,id,unit.owner)&&!unit.prison)return 'arrest';
   w.units.splice(w.units.indexOf(unit),1);standing(s,id,unit.owner,-40);f.stability=clamp(f.stability-6);
   foreign.grievances[id]=w.time+24;
   if(unit.power>=8||unit.level>1){convert(idx(s,unit.place),unit.faith,20);record(w,'martyr',unit.owner,id,unit.place)}
  }else if(kind==='confiscate'){
   if(unit.seized)return 'unit';unit.seized=true;f.treasury+=4;f.stability=clamp(f.stability-3);standing(s,id,unit.owner,-10);
  }else if(kind==='arrest'){
   if(unit.prison)return 'unit';unit.prison=id;unit.route=[];standing(s,id,unit.owner,-15);
  }else{
   const home=land(s,unit.owner)[0];if(!home)return 'region';
   unit.prison=null;unit.place=home.id;unit.route=[];standing(s,id,unit.owner,kind==='release'?6:-5);
  }
  record(w,kind,id,unit.owner,unit.id);
 }else if(kind==='treaty'){
  if(!rival||!['stop','mutual','withdraw','pass','ransom','recognize','reparations'].includes(key))return 'pact';
  if(['stop','mutual'].includes(key)&&pact(w,target,id)||['pass','recognize'].includes(key)&&other.permits?.[id]>w.time)return 'pact';
  if(key==='reparations'){
   if(!(n.grievances[target]>w.time)||s.factions[target].treasury<15)return 'refuse';
   s.factions[target].treasury-=15;f.treasury+=15;delete n.grievances[target];
   record(w,key,target,id,15);return 'ok';
  }
  const rel=s.relations[pair(id,target)]||0;
  if(war(s,id,target)||rel< -25)return 'refuse';
  const fee=key==='ransom'?12:rel<10&&key!=='mutual'&&!n.laws?.includes('embassy')?8:0;
  const guests=w.units.filter(u=>u.owner===target&&idx(s,u.place)?.owner===id&&!u.prison);
  const captives=w.units.filter(u=>u.owner===id&&u.prison===target);
  if(key==='ransom'&&!captives.length)return 'unit';
  if(!pay(fee))return 'cost';s.factions[target].treasury+=fee;
  const sendHome=(u,owner)=>{u.place=land(s,owner)[0].id;u.route=[];u.prison=null};
  if(key==='withdraw')guests.forEach(u=>sendHome(u,target));
  if(key==='ransom')captives.forEach(u=>sendHome(u,id));
  if(key==='pass'||key==='recognize'){(other.permits||={})[id]=w.time+24;standing(s,id,target,4)}
  if(['stop','mutual','withdraw'].includes(key)&&!pact(w,target,id))w.treaties.push({actor:target,host:id,end:w.time+24});
  if(key==='mutual')w.treaties.push({actor:id,host:target,end:w.time+24});
  record(w,key,id,target,fee);

 }else if(kind==='discipline'){
  const i=schools.indexOf(key);
  if(i<0||!mine||n.project||n.levels[i]>=3||!known(s,id,basics[i]))return 'requires';
  const boost=!n.inspired?.[i]&&schoolBonus(s,id,n,i);
  if(!pay(7+n.levels[i]*3))return 'cost';
  if(boost)(n.inspired||={})[i]=true;
  n.project={kind,key,place,left:Math.ceil((4+n.levels[i])*(boost?.6:1))};
 }else if(kind==='milestone'){
  const i=milestones.indexOf(key);
  if(i<0||!mine||n.project||n.labs[key]||i&&!n.labs[milestones[i-1]]||n.levels.some(v=>v<Math.min(3,i+1)))return 'requires';
  if(i===0&&(!site(r,'college')||n.people.filter(p=>p.role==='scientist').length<2))return 'school';
  if(i===1&&(!site(r,'library')||!site(r,'translation')||!w.works.some(a=>a.origin!==id&&a.reach[place])))return 'books';
  if(i===2&&!n.people.some(p=>p.role==='architect'))return 'expert';
  const materials=[{}, {timber:2},{iron:1,copper:1,timber:1},{timber:2},{iron:1}][i];
  const stock=goods(s,r);
  if(Object.entries(materials).some(([k,v])=>!(stock[k]?.stock>=v)))return 'materials';
  if(!pay(20+5*i))return 'cost';
  for(const [k,v] of Object.entries(materials)){
   stock[k].stock-=v;stock[k].usedForConstruction=(stock[k].usedForConstruction||0)+v;
  }
  n.project={kind,key,place,left:5+i};
 }else if(kind==='machine'){
  if(!mine||!n.labs.engine||n.machines.includes(place)||!pay(12))return 'requires';
  n.machines.push(place);
 }else if(kind==='repair'){
  if(!n.damage||!pay(10))return 'cost';n.damage=false;
 }else if(kind==='passage'){
  const a=s.armies.find(a=>a.owner===id&&a.id===key&&!a.siege&&!a.move&&a.men>0);
  if(!a||![a.region,place].includes('media')||![a.region,place].includes('shanshanOasis')||!mine&&!war(s,id,r.owner)||f.food<20||!pay(18))return 'army';
  f.food-=20;a.move={to:place,remaining:8,totalMonths:8,elapsed:0,progress:0,frontier:true,caravan:true,km:3200,pace:'normal',provisionCost:0,sea:false,risk:0,intent:mine?'move':'attack'};
 }else return 'unknown';
 return 'ok';
}
function circulation(s,w,a){
 const home=idx(s,a.home);
 if(!a.destroyed){
  if(a.holder!==home.owner){a.holder=home.owner;a.condition-=20;record(w,'looted',a.holder,a.origin,a.id)}
  if(w.time%12===0&&!site(home,'museum')&&!site(home,'greatLibrary'))a.condition-=2;
  if(a.condition<=0){a.destroyed=true;a.lost=!a.copies;record(w,'fire',a.origin,a.holder,a.id)}
  else if(site(home,'scriptorium')&&w.time%4===0)a.copies++;
 }
 if(a.tour){
  const b=a.tour.route.shift(),host=idx(s,b)?.owner;
  if(!host||war(s,a.origin,host)||w.nations[host]?.bans[a.origin]>w.time)delete a.tour;
  else{
   a.routes.push([a.tour.from,b]);a.tour.from=b;
   a.reach[b]=Math.max(a.reach[b]||0,20+8*a.quality);
   if(!a.tour.route.length)delete a.tour;
  }
 }
 if(a.lost||((w.time%3)+3)%3!==a.id%3)return;
 const source=w.nations[a.origin];
 const candidates=[];
 for(const key of Object.keys(a.reach)){
  const r=idx(s,key);if(!r)continue;
  const country=w.nations[r.owner];
  if(country?.bans[a.origin]>w.time)continue;
  if(a.reach[key]<95)a.reach[key]=clamp(a.reach[key]+(site(r,'library')?5:2)+(a.translations?.includes(r.owner)?1:0));
  for(const k of links(s,key)){
   const dest=idx(s,k);
   if(a.reach[k]||war(s,r.owner,dest.owner)||w.nations[dest.owner]?.bans[a.origin]>w.time)continue;
   candidates.push([r,dest]);
  }
 }
 if(!candidates.length||!a.copies)return;
 const [from,to]=choose(w,candidates);
 const foreign=from.owner!==to.owner;
 const rate=30+a.quality*8+(a.translations?.includes(to.owner)?15:0)+(has(from,'ports')||has(from,'market_halls')?12:0)+(site(from,'translation')?18:0)+(source?.levels[5]||0)*4+(s.relations[pair(a.origin,to.owner)]||0)/3-(foreign?14:0)-(w.nations[to.owner]?.policy==='unity'?10:0);
 if(rand(w)*100>rate)return;
 a.reach[to.id]=a.quality*6;a.routes.push([from.id,to.id]);
 if(foreign&&!a.translations.includes(to.owner))a.translations.push(to.owner);
 // A physical copy must stay with each new foreign readership.
 // The last manuscript used to propagate across unlimited borders.
 // Domestic readings can still share their local copy.
 if(foreign||(!site(from,'scriptorium')&&a.copies>1))a.copies--;
}
// Break a tie between alternative strategies without consuming the world RNG.
// An unchanged campaign and a reloaded save choose the same alternative.
export function leadingAlternative(progress,seed,id){
 const best=Math.max(...progress);
 const ties=[];
 for(let i=0;i<progress.length;i++)if(progress[i]===best)ties.push(i);
 if(ties.length===1)return ties[0];
 let key=seed>>>0;
 for(const c of id)key=(Math.imul(key,31)+c.charCodeAt(0))>>>0;
 return ties[Math.floor(key/65536)%ties.length];
}
function advanceCountry(s,w,id,n,rs,ai){
 const f=s.factions[id],x=s.inventions[id],rite=faithOf(w,n),d=rite?.doctrine;
 for(const job of ['artist','project']){
  const j=n[job];if(!j)continue;
  const r=idx(s,j.place);
  if(!r||r.owner!==id){
   // Finished buildings and engineering sites stay behind. A writer or
   // sculptor can evacuate an unfinished work, losing a month of progress.
   const author=j.kind==='memoir'?{role:'historian'}:j.kind==='commission'&&n.people.find(p=>p.id===Number(j.key));
   if(author&&rs.length){
    j.place=(workSite(s,rs,author)||rs[0]).id;
    record(w,'relocated',id,null,j.place);
    continue;
   }
   record(w,'lostSite',id,null,j.place);delete n[job];continue
  }
  function resupply(person){
   const fallback=ai&&workSite(s,rs,person);
   j.left=1;j.awaitingMaterials=!fallback;
   if(fallback){j.place=fallback.id;record(w,'relocated',id,null,j.place)}
  }
  if(--j.left>0)continue;
  if(j.kind==='train')talent(w,id,n,j.key,r);
  if(j.kind==='memoir'){
   const person=s.world.characters?.[j.author];
   if(person?.alive&&person.faction===id&&!person.missing){
    const writer={id:j.author,name:j.name,role:'historian',career:[],skill:65+Math.min(20,(person.battlesCommanded||0)*2),style:0,renown:0,wealth:0};
    if(!publish(s,id,n,r,writer,j)){resupply(writer);continue}
   }else record(w,'lostAuthor',id);
  }
  if(j.kind==='commission'){
   const person=n.people.find(p=>p.id===Number(j.key));
   if(person&&!publish(s,id,n,r,person)){
    resupply(person);continue
   }
  }
  if(j.kind==='discipline')n.levels[schools.indexOf(j.key)]++;
  if(j.kind==='milestone'){n.labs[j.key]=r.id;record(w,'built',id,null,j.key)}
  delete n[job];
 }
 if(n.law&&--n.law.left<=0){
  const k=n.law.key;
  n.laws=(n.laws||[]).filter(a=>!(k==='crown'&&a==='senate'||k==='senate'&&a==='crown'));
  n.laws.push(k);delete n.law;
  if(k==='liberty'){
   f.stability=clamp(f.stability-5);
   if(id===s.player&&s.estates?.owner===id)for(const r of rs)((s.estates.sites||={})[r.id]||={}).freed=true;
  }
 }
 if(w.time%3===0&&n.laws){
  for(const k of n.laws){
   if(k==='senate')f.stability=clamp(f.stability+1);
   if(k==='crown')f.legitimacy=clamp(f.legitimacy+1);
   if(k==='justice')for(const r of rs)if(r.loyalty<55)r.loyalty++;
   if(k==='conscience')for(const r of rs)if(share(r,n.faith)<50)r.population.satisfaction=clamp(r.population.satisfaction+1);
   if(k==='staff'){f.treasury-=3;for(const a of s.armies)if(a.owner===id)a.morale=clamp(a.morale+3)}
   if(k==='schooling')for(const p of n.people)p.skill=clamp(p.skill+1);
   if(k==='liberty'&&n.project?.kind==='discipline'&&n.project.left>1)n.project.left--;
  }
 }
 const active=w.units.filter(u=>u.owner===id&&!u.prison);
 if(w.time%3===0&&active.length&&d!=='ascetic')f.treasury-=active.length;
 for(const u of active){
  if(u.route.length)u.place=u.route.shift();
  u.ap=1;
  if(u.role==='pilgrim')preach(s,u,idx(s,u.place),1,false);
 }
 for(const r of rs){
  if(w.time%6===0&&share(r,n.faith)>=50&&rite&&n.policy!=='secular'){
   x.faith+=1;
   if(has(r,'ritual_precinct'))f.treasury+=2;
  }
  if(r.instituteJob&&(--r.instituteJob.left<=0||r.instituteJob.id!==id)){
   if(r.instituteJob.id===id)(r.institutes||=[]).push(r.instituteJob.key);
   delete r.instituteJob;
  }
  if(n.machines.includes(r.id)&&!n.damage&&n.labs.engine)f.treasury+=2;
  if(w.time%3===0){
   if(has(r,'ritual_precinct')&&n.policy!=='secular'){
    convert(r,n.faith,1+(site(r,'temple')?2:0)+(site(r,'cathedral')?2:0)+(has(r,'church')?2:0));
    x.faith+=['altar','shrine','headquarters','pilgrimage'].filter(k=>site(r,k)).length;
    for(const k of links(s,r.id))if(!war(s,id,idx(s,k).owner))convert(idx(s,k),n.faith,d==='commerce'?2:0.5);
   }
   if(d==='charity'||d==='tolerance'&&share(r,n.faith)<50)r.population.satisfaction=clamp(r.population.satisfaction+1);
   if(d==='tithe'&&share(r,n.faith)>50){f.treasury++;if(w.time%12===0)r.population.satisfaction=clamp(r.population.satisfaction-1)}
   if(n.policy==='unity'&&share(r,n.faith)<40)r.loyalty=clamp(r.loyalty-1);
   if(n.levels[2]>=2)r.population.satisfaction=clamp(r.population.satisfaction+1);
  }
 }
 if(w.time%6===0){
  if(d==='royal')f.legitimacy=clamp(f.legitimacy+1);
  if(d==='martial')for(const a of s.armies)if(a.owner===id)a.morale=clamp(a.morale+2);
  if(d==='learning'&&x.research&&x.research.remaining>1)x.research.remaining--;
  if(d==='crusade')f.manpower+=150;
  if(n.labs.engine&&!n.damage&&rand(w)<.12){n.damage=true;record(w,'damage',id)}
  for(const p of n.people){
   if(w.time-p.born>660)p.health-=Math.floor(rand(w)*7);
   p.loyalty=clamp(p.loyalty+(f.treasury<0?-6:1));
  }
  n.people=n.people.filter(p=>p.health>0);
 }
 if(ai&&s.world?.imperium?.enabled!==false){
  const strategy=s.world?.strategicPlans?.[id];
  // Do not spend the diplomatic reserve on a new commission before a council vote.
  const ministry=n.goal===1&&known(s,id,'ritual_precinct')&&rs.some(r=>has(r,'ritual_precinct'));
  // Debt can push loyalty to zero, at which point even a full granary
  // cannot pay the army. Buy local trust with actual grain before raising taxes.
  if(w.time-w.start>=48&&f.treasury<28&&f.food>=84&&
    !(['caesar','senate'].includes(id)&&war(s,'senate','caesar'))){
   const due=rs.filter(r=>r.loyalty<65&&clock(s)-(r.lastAnnona??-Infinity)>=3)
    .sort((a,b)=>(b.tax+1)*(80-b.loyalty)-(a.tax+1)*(80-a.loyalty));
   let sent=0;
   for(const r of due){
    if(f.food<84||sent>=2)break;
    if(action(s,id,'annona',null,r.id)==='ok')sent++;
   }
  }
  // Peaceful courts commonly retain the diplomatic mandate for years.
  // Keep their envoy budget, but let them spend a genuine surplus on
  // domestic development once the opening campaign has settled.
  if(!reserveBudget(s,id)){
   if(strategy?.goal!=='diplomacy'||f.treasury>90||ministry)plan(s,w,id,n,rs,active);
   else if(w.time-w.start>=(n.goal===0?120:60)&&f.food>=36&&f.treasury>=26){
    const reserve=15;
    f.treasury-=reserve;
    try{plan(s,w,id,n,rs,active)}
    finally{f.treasury+=reserve}
   }
  }
 }
}
// Reserve the primary campaign and redirect spare funds only after
// several years without a new high. This also works on older campaigns.
export function patronageFallback(w,n,f,regions){
 if(w.time-w.start<72)return false;
 const progress=n.progress[n.goal],last=n.campaignReview;
 if(!last||last.goal!==n.goal||progress>last.best||last.since>w.time){
  n.campaignReview={goal:n.goal,best:progress,since:w.time};
  return false;
 }
 if(![2,3].includes(n.goal)||progress>=95||regions<3||f.food<60||f.treasury<45)return false;
 return w.time-last.since>=60&&w.time-w.start>=156&&last.best>=(n.goal===2?60:35);
}
function plan(s,w,id,n,rs,active){
 const f=s.factions[id],x=s.inventions[id];
 const late=w.time-w.start>=72;
 const home=rs.find(r=>r.id===w.seats[id])||rs[0],act=(kind,k,r=home,to)=>action(s,id,kind,k,r.id,to);
 if(w.time%6===0){
  // Public signals are milestones, never a rival's private research queue.
  if(n.goal===2&&w.time-w.start>30&&rs.length>=2&&id==='han'&&rs.some(r=>r.id==='shanshanOasis')){
   const a=s.armies.find(a=>a.owner===id&&a.region==='shanshanOasis'&&!a.move&&!a.siege);
   if(a&&idx(s,'media'))act('passage',a.id,idx(s,'media'));
  }
  const candidates=Object.entries(w.nations).filter(([a])=>a!==id&&alive(s,a));
  const threat=candidates.filter(([a])=>rs.some(r=>links(s,r.id).some(k=>idx(s,k).owner===a))).sort((a,b)=>b[1].stage-a[1].stage)[0];
  if(threat&&threat[1].stage>=70&&(s.relations[pair(id,threat[0])]||0)<20){
   if(threat[1].publicPath===0&&(!n.bans[threat[0]]||w.time-n.bans[threat[0]]>=18))act('ban',null,home,threat[0]);
   // Leave a diplomatic window after a 24-month mutual moratorium.
   const rival=threat[0];
   if(threat[1].publicPath===1&&!pact(w,rival,id)&&!(n.renewAfter?.[rival]>w.time)
      &&act('treaty','mutual',home,rival)==='ok'){
    (n.renewAfter||={})[rival]=w.time+42;
   }
  }
  // A court may have acquired a credible alternative through conquest
  // or exchange. Finish a near-complete route before starting a new one.
  if(late&&Math.max(...n.progress)>=80&&Math.max(...n.progress)>n.progress[n.goal]+15)
   n.goal=leadingAlternative(n.progress,w.seed,id);
  if(n.goal===2&&!s.armies.some(a=>a.owner===id&&a.men>0))n.goal=id==='senate'?3:0;
  if(n.goal===3&&rs.length===1&&!n.labs.academy&&f.treasury<0)n.goal=0;
 }
 if(f.treasury<(late&&n.goal===0?5:9)&&n.goal!==1)return;
 const study=k=>!known(s,id,k)&&!x.research&&act('study',k)==='ok';
 const diversify=patronageFallback(w,n,f,rs.length);
 // Alternate the arts and sciences when the foreign book exchange stalls.
 if(n.goal===0||diversify&&(n.goal===2||w.time%2===0)){
  const books=w.works.filter(a=>a.origin===id&&!a.lost),epics=books.filter(a=>a.quality>=4);
  const genres=new Set(epics.map(a=>a.role));
  if(w.time%4===0&&f.treasury>12&&epics.length){
   const catalogue=epics.filter(a=>a.holder===id&&!a.destroyed&&!a.tour&&idx(s,a.home)?.owner===id);
   // Fund an actual scriptorium at the busiest publishing centre. It
   // still needs archives, a free construction slot, money and three turns.
   const press=rs.find(r=>site(r,'scriptorium'));
   if(!press&&f.treasury>=19&&known(s,id,'archives')&&!rs.some(r=>r.instituteJob?.key==='scriptorium')){
    const titles=r=>catalogue.filter(a=>a.home===r.id).length;
    const city=rs.filter(r=>!r.instituteJob&&titles(r)>=2).sort((a,b)=>titles(b)-titles(a))[0];
    if(city)act('institute','scriptorium',city);
   }
   const readers=r=>Math.max(0,...books.map(a=>a.reach[r.id]||0));
   const hosts=Object.keys(w.nations).filter(k=>k!==id&&alive(s,k)&&!war(s,id,k)&&!(w.nations[k].bans[id]>w.time))
    .map(k=>{const regions=land(s,k);return {k,reach:total(regions,r=>readers(r)*r.population.total)/(total(regions,r=>r.population.total)||1)}});
   const limit=late&&n.progress[0]>=90?60:25;
   const available=catalogue.sort((a,b)=>Number(!!b.copies)-Number(!!a.copies)||b.quality-a.quality);
   // Select one work per departure city. Pay for copies only after
   // checking the full itinerary and postage, including transit bans.
   const cities=new Set(),departures=[];
   for(const a of available)if(!cities.has(a.home)){cities.add(a.home);departures.push(a)}
   let sent=false;
   for(const host of hosts.filter(a=>a.reach<limit).sort((a,b)=>a.reach-b.reach)){
    for(const a of departures){
     const route=exhibitionRoute(s,id,a,host.k);
     if(!route.length||f.treasury<3+route.length+(a.copies?0:3))continue;
     if(!a.copies&&act('copy',a.id,press||home)!=='ok')continue;
     if(act('tour',a.id,home,host.k)==='ok'){sent=true;break}
    }
    if(sent)break;
   }
   // A closed border is not a reason to reprint the same book forever.
   const empty=!sent&&available.find(a=>!a.copies&&!site(idx(s,a.home),'scriptorium'));
   if(empty&&f.treasury>=14&&s.regions.some(r=>!readers(r)&&!war(s,id,r.owner)&&!(w.nations[r.owner]?.bans[id]>w.time)))
    act('copy',empty.id,press||home);
  }
  if(!n.artist&&(epics.length<12||genres.size<4||epics.filter(a=>a.quality===5).length<3)){
   const roster=['author','philosopher','musician',workSite(s,rs,{role:'artist'})?'artist':'historian'];
   const missing=roster.find(role=>!n.people.some(p=>p.role===role));
   if(missing&&n.people.length<12)act('train',missing);
   else{
    const priority=p=>(genres.size<4&&!genres.has(p.role)?200:0)+p.skill+(late&&p.role==='historian'&&s.battles?.some(b=>b.attacker.owner===id||b.defender.owner===id)?10:0);
    for(const p of [...n.people].sort((a,b)=>priority(b)-priority(a))){
     const city=workSite(s,rs,p);
     if(city){act('commission',p.id,city);break}
    }
   }
  }
  if(f.treasury>44||epics.length>=2&&f.treasury>=21)study('archives');
 }else if(n.goal===1){
  if(study('ritual_precinct'))return;
  const base=rs.find(r=>has(r,'ritual_precinct'));
  if(!base){if(known(s,id,'ritual_precinct')&&!rs.some(r=>r.construction?.id==='ritual_precinct'))for(const r of rs)if(act('build','ritual_precinct',r)==='ok')break;return}
  if(!faithOf(w,n)){
   if(!active.some(u=>u.role==='prophet'))act('recruit','prophet',base);
   else act('found',rs.length>1?'tithe':'mission',base);
   return;
  }
  // A sanctuary can fund its own altar instead of waiting for a passive
  // trickle of faith. It uses the same institute slot and cost as the player.
  if(late&&f.treasury>=22&&x.faith<20&&!site(base,'altar')&&!base.instituteJob)act('institute','altar',base);
  const finalMission=late&&n.progress[1]>=60;
  if(active.length<(f.treasury>=18?5:f.treasury>=0?2:1)){
   const role=active.length%2?'missionary':'apostle';
   if(act('recruit',role,base)==='cost'&&finalMission&&role==='apostle')act('recruit','missionary',base);
  }
  for(const u of active){
   if(u.route.length)continue;
   const r=idx(s,u.place);
   if(u.level===1&&u.xp>=3)act('promote',u.id,r,'voice');
   if(!u.uses){w.units=w.units.filter(a=>a!==u);continue}
   const enemy=w.units.find(a=>a.owner!==id&&!a.prison&&a.place===u.place&&a.faith!==u.faith);
   if(enemy&&u.role==='apostle'&&act('debate',u.id,r,enemy.id)==='ok')continue;
   const threshold=w.extreme?90:50;
   const need=country=>total(land(s,country),t=>t.population.total*(share(t,u.faith)-threshold))<=0;
   const missing=finalMission?new Set(Object.keys(w.nations).filter(k=>alive(s,k)&&need(k))):null;
   // Units at a converted sanctuary used to consume their entire allotment
   // there. Route them to the remaining majority first, observing truces.
   if(share(r,u.faith)<(finalMission&&w.extreme?95:80)&&
      (!missing?.size||missing.has(r.owner))&&(!pact(w,id,r.owner)||!finalMission&&rand(w)<.08))act('spread',u.id,r);
   else{
    const targets=s.regions.filter(t=>t!==r&&share(t,u.faith)<(finalMission&&w.extreme?95:75)&&!pact(w,id,t.owner)&&!active.some(v=>v!==u&&v.route.at(-1)===t.id));
    // Once the global majority is close, seek the remaining national majorities.
    const priority=missing||new Set();
    if(!missing&&n.progress[1]>=75){
     for(const country of Object.keys(w.nations)){
      const residents=land(s,country);
      const threshold=w.extreme?90:50;
      if(total(residents,t=>t.population.total*(share(t,u.faith)-threshold))<=0)priority.add(country);
     }
    }
    // Rank unreserved regions by expected new adherents per month of
    // travel. A distant metropolis is not always worth the journey.
    const scores=new Map();
    function leverage(t){
     if(!scores.has(t)){
      const distance=Math.max(1,journey(s,r.id,t.id,id).length-1);
      scores.set(t,t.population.total*Math.min(u.uses*(15+u.power+u.level),100-share(t,u.faith))/distance);
     }
     return scores.get(t);
    }
    const target=targets.sort((a,b)=>Number(priority.has(b.owner))-Number(priority.has(a.owner))||
     (finalMission?leverage(b)-leverage(a):0)||
     b.population.total*((finalMission?100:80)-share(b,u.faith))-a.population.total*((finalMission?100:80)-share(a,u.faith)))[0];
    if(target)act('travel',u.id,target);
   }
  }
 }else if(n.goal===3){
  if(n.damage)act('repair');
  if(!n.artist&&n.people.length<12){
   if(n.people.filter(p=>p.role==='scientist').length<2)act('train','scientist');
   else if(!n.people.some(p=>p.role==='architect'))act('train','architect');
  }
  if(n.project)return;
  if(!n.artist&&n.people.length>=3&&n.levels[5]>=1&&!w.works.some(a=>a.origin===id)){
   act('commission',n.people[0].id);
  }
  for(const k of [...new Set([...basics,'philosophical_patronage'])])if(study(k))return;
  const i=n.levels.indexOf(Math.min(...n.levels));
  if(n.levels[i]<3){act('discipline',schools[i]);return}
  for(const k of ['lyceum','college','library','translation'])if(!site(home,k)){act('institute',k);return}
  const next=milestones.find(k=>!n.labs[k]);
  if(next){
   let started=false;
   for(const r of rs)if(act('milestone',next,r)==='ok'){started=true;break}
   // A foreign title can arrive in another city. Build the repository
   // where there are actual books and timber instead of waiting forever.
   if(!started&&late&&next==='repository'&&!rs.some(r=>r.instituteJob)){
    const port=rs.find(r=>r!==home&&goods(s,r).timber?.stock>=2&&
      w.works.some(a=>a.origin!==id&&a.reach[r.id])&&(!site(r,'library')||!site(r,'translation')));
    if(port)act('institute',site(port,'library')?'translation':'library',port);
   }
  }
  if(n.labs.engine&&n.core.filter(k=>n.machines.includes(k)).length<Math.ceil(n.core.length*.6))for(const r of rs)if(n.core.includes(r.id)&&!n.machines.includes(r.id)){act('machine',null,r);break}
 }
}
export function advancePaths(s,auto){
 const w=initPaths(s);w.time=clock(s);
 for(const r of s.regions){
  if(w.borders[r.id]!==r.owner){
   const prev=w.nations[w.borders[r.id]];
   if(prev){
    for(const k of Object.keys(prev.labs))if(prev.labs[k]===r.id)delete prev.labs[k];
    prev.machines=prev.machines.filter(k=>k!==r.id);
   }
   w.borders[r.id]=r.owner;
  }
 }
 w.treaties=w.treaties.filter(t=>t.end>w.time);
 for(const [id,n] of Object.entries(w.nations)){
  const rs=land(s,id);if(!rs.length)continue;
  if((s.battles||[]).some(b=>b.year===s.year&&b.month===s.month&&!b.attackerWins&&b.defender.owner===id))n.defences++;
  advanceCountry(s,w,id,n,rs,auto||id!==s.player);
 }
 for(const a of w.works)circulation(s,w,a);
 judge(s);
 for(const [id,n] of Object.entries(w.nations)){
  const max=Math.max(...n.progress),stage=[95,85,70,50,25].find(t=>max>=t)||0;
  if(stage!==n.stage&&stage>=50)record(w,'signal',id,null,stage);
  n.stage=stage;n.publicPath=n.progress.indexOf(max);
 }
 if(s.month===1){
  w.history.push({year:s.year,borders:{...w.borders},treasury:s.factions[s.player].treasury,people:total(land(s,s.player),r=>r.population?.total||0),leader:s.world.leadership?.[s.player]?.[0],works:w.works.length});
  if(w.history.length>200)w.history.shift();
 }
}
