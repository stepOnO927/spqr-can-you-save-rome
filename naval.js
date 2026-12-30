import {recordNavalEntry} from './naval-journal.js';
import {campaignMonthsBetween} from './campaign-calendar.js';
import {moraleAfterLoss} from './morale.js';
import {GRAND_SITES,GRAND_ROUTES} from './grand-map-data.js?v=20261215j';
import {activeEffects,localBuildingEffects,recordMerchantContact} from './development.js?v=20261213';
import {officeOf} from './office-system.js';
import {nationalBudget} from './national-budget.js?v=20261224i';
import {recordEvent} from './campaign-reports.js?v=20261213';

// Sea areas and costs are game-scale approximations of the 49 BCE Mediterranean.
export const SEA_ZONES=[
 {id:'biscay',name:['Bay of Biscay','比斯开湾'],point:[-5,45],links:['atlantic-iberian']},
 {id:'atlantic-iberian',name:['Iberian Atlantic and Gibraltar','伊比利亚大西洋与直布罗陀海峡'],point:[-10,37],links:['biscay','western']},
 {id:'western',name:['Western Mediterranean','西地中海'],point:[2,39],links:['atlantic-iberian','ligurian','african']},
 {id:'ligurian',name:['Ligurian Sea','利古里亚海'],point:[8.5,42.5],links:['western','tyrrhenian']},
 {id:'tyrrhenian',name:['Tyrrhenian Sea','第勒尼安海'],point:[12,40],links:['ligurian','sicilian','central']},
 {id:'sicilian',name:['Sicilian Waters','西西里海域'],point:[15,37.5],links:['tyrrhenian','central','ionian','african']},
 {id:'adriatic',name:['Adriatic Sea','亚得里亚海'],point:[16.8,42.3],links:['ionian']},
 {id:'ionian',name:['Ionian Sea','爱奥尼亚海'],point:[19.2,38],links:['adriatic','sicilian','aegean','central']},
 {id:'aegean',name:['Aegean Sea','爱琴海'],point:[25.5,38.3],links:['ionian','eastern','propontis']},
 {id:'propontis',name:['Sea of Marmara','马尔马拉海'],point:[28.8,40.8],links:['aegean','euxine']},
 {id:'euxine',name:['Black Sea','黑海'],point:[34.5,43.2],links:['propontis']},
 {id:'central',name:['Central Mediterranean','地中海中部'],point:[17.8,35],links:['tyrrhenian','sicilian','ionian','african','eastern']},
 {id:'african',name:['North African Waters','北非沿岸海域'],point:[9.6,35.5],links:['western','sicilian','central']},
 {id:'eastern',name:['Eastern Mediterranean','东地中海'],point:[30,35],links:['aegean','central','alexandrian']},
 {id:'alexandrian',name:['Alexandrian Waters','亚历山大海域'],point:[29.8,32.3],links:['eastern']}
];
export const SHIPS={
 light:{name:['Light warship','轻型战船'],cost:12,months:2,crew:65,power:2,speed:3,upkeep:1,capacity:0,materials:{timber:1}},
 trireme:{name:['Trireme','三列桨战船'],cost:22,months:3,crew:180,power:5,speed:2,upkeep:2,capacity:0,materials:{timber:2,metal:1}},
 quadrireme:{name:['Quadrireme','四列桨战船'],cost:32,months:4,crew:250,power:7,speed:2,upkeep:3,capacity:0,materials:{timber:3,metal:2}},
 quinquereme:{name:['Quinquereme','五列桨战船'],cost:43,months:5,crew:310,power:9,speed:1,upkeep:4,capacity:0,materials:{timber:4,metal:2}},
 // Civilian freight covers merchant crews; the state pays for hull construction and naval escorts.
 merchant:{name:['Merchant vessel','商船'],cost:17,months:3,crew:45,power:0,speed:1,upkeep:0,capacity:4,materials:{timber:2}},
 transport:{name:['Military transport','军用运输船'],cost:20,months:3,crew:70,power:1,speed:1,upkeep:2,capacity:3000,materials:{timber:2}}
};
export const SHIPYARD_MIN_WORKERS=600;
export const shipyardWorkers=port=>Number.isFinite(port?.population)?port.population:1000;
export const NAVAL_JOBS={harbor:{name:['Harbor Administrator','港口行政官'],port:true,building:'port'},engineer:{name:['Naval Engineer','海军工程师'],port:true,building:'shipyard'},trade:{name:['Trade Administrator','贸易行政官'],port:false},supervisor:{name:['Shipyard Supervisor','造船厂监工'],port:true,building:'shipyard'},intelligence:{name:['Maritime Intelligence Officer','海事情报官'],port:false}};
export const NAVAL_TACTICS={formation:{name:['Keep formation','保持阵型'],description:['Balanced maneuver and reduced hull damage.','稳健机动，减少船体损伤。']},ramming:{name:['Ram','冲撞'],description:['Warships strike harder, but take more hull damage.','战船冲击力更强，但自身船体也更易受损。']},boarding:{name:['Board','接舷'],description:['Chance to seize ships or commanders, with greater sailor losses.','可俘获舰船或舰长，但水手伤亡较多。']},missile:{name:['Missile skirmish','远射牵制'],description:['Fewer sailor losses, but weaker attacks and less hull damage dealt.','水手伤亡较少，但攻击较弱、对敌船体伤害较低。']}};
const historicalNavalAptitude={pompey:{commander:60,harbor:40,intelligence:40},mamurra:{engineer:55,supervisor:50},varro:{trade:45},antony:{commander:35}};
// A public game rating for one's own appointment choices; reading it must not
// create a skill in campaign state before the officer is employed.
export const navalCommanderAptitude=person=>person?.navalSkills?.commander??historicalNavalAptitude[person?.id]?.commander??20;
function navalSkill(p,kind){p.navalSkills||={};p.navalSkills[kind]??=historicalNavalAptitude[p.id]?.[kind]??20;return p.navalSkills[kind]}
export function activeNavalJob(s,owner,kind,port=null){return s.naval?.jobs?.find(j=>j.owner===owner&&j.kind===kind&&j.port===port&&j.remaining===0&&s.world?.characters?.[j.characterId]?.alive&&s.world.characters[j.characterId].faction===owner)}
export function navalJobEffect(s,owner,kind,port=null){
 const j=activeNavalJob(s,owner,kind,port),p=j&&s.world.characters[j.characterId];
 if(!p)return 0;
 const skill=p.navalSkills?.[kind]??historicalNavalAptitude[p.id]?.[kind]??20;
 return 1+Math.floor(skill/40)+Math.floor((j.experience||0)/12);
}
export function appointNavalJob(s,owner,kind,port,characterId){initializeNaval(s);const role=NAVAL_JOBS[kind],r=s.regions.find(x=>x.id===port),p=s.world?.characters?.[characterId];if(!role||!s.factions[owner])return {ok:false,reason:'role'};if(role.port?(!r?.port||r.owner!==owner||!r.buildings?.includes(role.building)):port!=null)return {ok:false,reason:'port'};if(!p?.alive||p.faction!==owner||p.missing||p.travel||p.specialistJourney||p.loyalty<35||officeOf(s,owner,characterId)||s.armies.some(a=>a.characterId===characterId)||s.naval.fleets.some(f=>f.commanderId===characterId||f.pendingCommanderId===characterId)||s.naval.jobs.some(j=>j.characterId===characterId))return {ok:false,reason:'character'};if(s.naval.jobs.some(j=>j.owner===owner&&j.kind===kind&&j.port===(role.port?port:null)))return {ok:false,reason:'occupied'};if(s.factions[owner].treasury<5)return {ok:false,reason:'treasury'};s.factions[owner].treasury-=5;navalSkill(p,kind);const months=role.port&&p.location!==r.macro?2:1;s.naval.jobs.push({owner,kind,port:role.port?port:null,characterId,remaining:months,experience:0});return {ok:true,months,cost:5}}
export function dismissNavalJob(s,owner,kind,port=null){initializeNaval(s);const j=s.naval.jobs.find(x=>x.owner===owner&&x.kind===kind&&x.port===port);if(!j)return {ok:false,reason:'role'};const p=s.world?.characters?.[j.characterId];if(p)p.loyalty=Math.max(0,p.loyalty-2);s.naval.jobs.splice(s.naval.jobs.indexOf(j),1);return {ok:true}}
const byId=Object.fromEntries(SEA_ZONES.map(z=>[z.id,z]));
const site=id=>GRAND_SITES.find(x=>x.id===id);
const rng=s=>{s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296};
const atWar=(s,a,b)=>a!==b&&s.wars.some(w=>w.includes(a)&&w.includes(b));
const ships=f=>Object.values(f.ships).reduce((n,v)=>n+v,0);
export const fleetCapacity=(f,s)=>(f.ships.transport||0)*(SHIPS.transport.capacity+(s?.development?.[f.owner]?.knownMaterial?.includes('military-transport-organization')?600:0));
export const transportCrewReady=f=>{const needed=Object.entries(f.ships||{}).reduce((sum,[type,count])=>sum+(SHIPS[type]?.crew||0)*count,0);return needed>0&&Number(f.sailors)>=Math.ceil(needed/2)};
export const fleetCargoCapacity=f=>(f.ships.merchant||0)*SHIPS.merchant.capacity;
export const fleetSpeed=f=>Math.max(1,Math.min(...Object.entries(f.ships).filter(([,count])=>count>0).map(([type])=>SHIPS[type]?.speed||1)));
export const fleetUpkeep=f=>Object.entries(f.ships).reduce((n,[id,count])=>n+(SHIPS[id]?.upkeep||0)*count,0);
export function fleetReturnMonths(s,owner){
 // Upkeep is charged before docking. Reassess when the first paid
 // squadron can lay up instead of projecting full pay indefinitely.
 let months=Infinity;
 for(const f of s.naval?.fleets||[]){
  if(f.owner!==owner||f.port||f.reserve||f.order?.kind!=='return'||!Array.isArray(f.order.path)||!fleetUpkeepDue(f))continue;
  months=Math.min(months,1+Math.ceil(f.order.path.length/fleetSpeed(f)));
 }
 return Number.isFinite(months)?months:0;
}
export const fleetUpkeepDue=f=>(f.reserve&&f.port&&fleetUpkeep(f)>0?Math.max(1,Math.ceil(fleetUpkeep(f)*.15)):fleetUpkeep(f))+(f.commanderId?1:0);
const BLOCKADE_WARSHIPS=['light','trireme','quadrireme','quinquereme'];
const warshipCount=f=>BLOCKADE_WARSHIPS.reduce((n,type)=>n+(f.ships[type]||0),0);
function blockadePower(f){
 const crew=BLOCKADE_WARSHIPS.reduce((n,type)=>n+(f.ships[type]||0)*SHIPS[type].crew,0);
 if(!crew||f.sailors<crew/2||f.hull<20||f.supply<20)return 0;
 const strength=BLOCKADE_WARSHIPS.reduce((n,type)=>n+(f.ships[type]||0)*SHIPS[type].power,0);
 return strength*Math.min(1,f.hull/50,f.sailors/crew);
}
export function portZone(id){const s=site(id);if(!s)return null;if(id==='t040')return 'biscay';if(['t062','t063','t070','t109'].includes(id))return 'atlantic-iberian';if(id==='t066'||id==='narbo')return 'western';if(['t024','t082'].includes(id))return 'ionian';if(['italiaS','illyricum','epirus'].includes(id))return 'adriatic';if(id==='egypt')return 'alexandrian';if(id==='sicilia')return 'sicilian';if(id==='t016'||s.macro==='roma')return 'tyrrhenian';if(s.macro==='cisalpine'&&s.lon>11)return 'adriatic';if(s.macro==='italiaN'&&s.lon>11)return 'adriatic';if(s.macro==='africa'||s.macro==='numidia'||s.macro==='mauretania')return 'african';if(['t092','bosporus','t097'].includes(id))return 'euxine';if(s.macro==='achaia'||s.macro==='anatolia')return 'aegean';if(s.macro==='syria')return 'eastern';return SEA_ZONES.reduce((best,z)=>Math.hypot((s.lon-z.point[0])*Math.cos(s.lat*Math.PI/180),s.lat-z.point[1])<Math.hypot((s.lon-best.point[0])*Math.cos(s.lat*Math.PI/180),s.lat-best.point[1])?z:best).id}
function blockadeContribution(s,f,port){
 if(f.order?.kind!=='blockade'||f.order.targetPort!==port.id||f.zone!==portZone(port.id)||
    f.port||f.reserve||f.mobilizing||!atWar(s,f.owner,port.owner))return 0;
 return blockadePower(f);
}
// Harbor works can resist a light close blockade, but cannot protect ships
// elsewhere in the same broad sea zone. Only crewed warships on station count.
export function isPortBlockaded(s,portId){
 const port=s.regions.find(r=>r.id===portId);if(!port?.port)return false;
 const defense=localBuildingEffects(port).navalDefense||0;
 const power=(s.naval?.fleets||[]).reduce((total,f)=>total+blockadeContribution(s,f,port),0);
 return power>defense;
}
export function seaRoute(from,to){if(!byId[from]||!byId[to])return null;if(from===to)return [];const previous=new Map([[from,null]]),queue=[from];while(queue.length){const id=queue.shift();for(const next of byId[id].links){if(previous.has(next))continue;previous.set(next,id);if(next===to){const path=[];let at=to;while(at!==from){path.unshift(at);at=previous.get(at)}return path}queue.push(next)}}return null}
const makeFleet=(id,name,owner,port,composition,commanderId=null)=>({id,name,owner,port,zone:portZone(port),commanderId,ships:{...composition},sailors:Object.entries(composition).reduce((n,[k,v])=>n+(SHIPS[k]?.crew||0)*v,0),morale:65,experience:18,supply:100,hull:100,tactic:'formation',order:null});
const bosporanStraitFleet=()=>({...makeFleet('bosporan-strait',['Bosporan Strait Fleet','博斯普鲁斯海峡船队'],'bosporus','bosporus',{transport:2}),reserve:true});
const additionalRoutes=[
 ['narbo-wine','narbo','t016','wine',2],['african-oil','africa','t016','oil',2],['eastern-stone','t091','t016','stone',1],['aegean-textiles','egypt','anatolia','textiles',2],['egypt-papyrus','egypt','t016','papyrus',2],['levant-luxury','t114','t016','luxury',1],['western-horses','mauretania','t016','horses',1],['pontic-timber','t092','t016','timber',2],['hispanic-metal','hispaniaN','t016','metal',1]
];
const marketGoods=new Set(['wine','oil','textiles','papyrus','luxury','horses']);
function ensureTrade(s){
 s.naval.stock||={};s.naval.voyages||=[];s.naval.nextVoyage||=1;s.naval.marketSupport||={};
 if(!Array.isArray(s.naval.disputes))s.naval.disputes=[];s.naval.nextDispute||=1;
 for(const owner of Object.keys(s.factions))s.naval.stock[owner]||={wine:0,oil:0,textiles:0,papyrus:0,luxury:0,horses:0};
 for(const [id,from,to,good,volume] of additionalRoutes)if(!s.naval.routes.some(r=>r.id===id))s.naval.routes.push({id,from,to,good,volume,last:null});
 for(const route of s.naval.routes){
  route.pausedBy=Array.isArray(route.pausedBy)?[...new Set(route.pausedBy.filter(id=>typeof id==='string'&&s.factions[id]))]:[];
  if(!route.lastDelivered&&route.last?.reason==='delivered'&&route.last.amount>0)route.lastDelivered={year:route.last.year,month:route.last.month,amount:route.last.amount};
 }
}
function seedMarketMerchants(s){
 const ports=[...new Set(s.naval.routes.filter(route=>{const from=s.regions.find(r=>r.id===route.from),to=s.regions.find(r=>r.id===route.to);return from&&to&&(from.owner!==to.owner||marketGoods.has(route.good))}).map(route=>route.from))];
 for(const id of ports){
  const port=s.regions.find(r=>r.id===id);
  if(!port?.port||!s.factions[port.owner]||port.owner==='rebels')continue;
  if(s.naval.fleets.some(f=>f.owner===port.owner&&f.port===id&&(f.ships.merchant||0)>0))continue;
  if(s.naval.voyages.some(v=>v.from===id&&v.vesselOwner===port.owner))continue;
  if(s.naval.queues.some(q=>q.port===id&&q.owner===port.owner&&q.type==='merchant'))continue;
  const fleetId=`market-${id}`;
  if(s.naval.fleets.some(f=>f.id===fleetId))continue;
  s.naval.fleets.push(makeFleet(fleetId,[`Merchant ships at ${site(id)?.site[0]||id}`,`${site(id)?.site[1]||id}商船队`],port.owner,id,{merchant:1}));
 }
}
export function toggleTradeRoute(s,actor,id){initializeNaval(s);const route=s.naval?.routes.find(r=>r.id===id),from=route&&s.regions.find(r=>r.id===route.from),to=route&&s.regions.find(r=>r.id===route.to);if(actor!==s.player||!route||!from||!to||from.owner!==actor&&to.owner!==actor)return {ok:false,reason:'route'};const at=route.pausedBy.indexOf(actor);if(at<0)route.pausedBy.push(actor);else route.pausedBy.splice(at,1);return {ok:true,paused:at<0}}
function produceGoods(s){ensureTrade(s);for(const r of s.regions.filter(x=>x.port)){const stock=s.naval.stock[r.owner];if(!stock)continue;const kinds=({narbo:['wine'],africa:['oil'],egypt:['papyrus','textiles'],syria:['luxury'],mauretania:['horses'],achaia:['wine'],anatolia:['textiles']})[r.macro]||[];for(const kind of kinds)stock[kind]=Math.min(30,(stock[kind]||0)+1)}}
const calendarMonth=s=>(s.year>0?s.year-1:s.year)*12+s.month;
function expireMarketSupport(s){
 const now=calendarMonth(s);
 for(const [port,entries] of Object.entries(s.naval.marketSupport)){
  const city=s.regions.find(r=>r.id===port),active=[];
  for(const entry of entries){
   if(entry.until>now){active.push(entry);continue}
   if(city){const current=city.civicSatisfaction??city.loyalty??70;city.civicSatisfaction=Math.max(0,current-entry.amount)}
  }
  if(active.length)s.naval.marketSupport[port]=active;else delete s.naval.marketSupport[port];
 }
}
function transferGood(s,from,to,good,planned){const origin=s.factions[from],destination=s.factions[to];if(!origin||!destination)return 0;const material=['timber','metal','stone'].includes(good),grain=good==='grain',left=grain?origin.food:material?s.development?.[from]?.materials?.[good]:s.naval.stock[from]?.[good],right=grain?destination.food:material?s.development?.[to]?.materials?.[good]:s.naval.stock[to]?.[good],cap=grain?(destination.foodCapacity??100):material?100:20;if(left==null||right==null)return 0;const amount=Math.max(0,Math.min(planned,left,cap-right));if(amount<=0)return 0;if(grain){origin.food-=amount;destination.food+=amount}else if(material){s.development[from].materials[good]-=amount;s.development[to].materials[good]+=amount}else{s.naval.stock[from][good]-=amount;s.naval.stock[to][good]+=amount}return amount}
function cargoAccount(s,owner,good){if(good==='grain')return {stock:s.factions[owner],key:'food',cap:s.factions[owner].foodCapacity??100};if(['timber','metal','stone'].includes(good))return {stock:s.development?.[owner]?.materials,key:good,cap:100};return {stock:s.naval.stock?.[owner],key:good,cap:20}}
function pirateSeize(s,p,owner,good,planned){const account=cargoAccount(s,owner,good);if(!account.stock)return 0;const amount=Math.max(0,Math.min(planned,account.stock[account.key]||0));account.stock[account.key]-=amount;p.cargo||={};p.cargo[good]=(p.cargo[good]||0)+amount;return amount}
function pirateRecover(s,p,owner){p.cargo||={};for(const [good,held] of Object.entries(p.cargo)){const account=cargoAccount(s,owner,good);if(!account.stock||held<=0)continue;const amount=Math.max(0,Math.min(held,account.cap-(account.stock[account.key]||0),1));if(!amount)continue;p.cargo[good]-=amount;account.stock[account.key]=(account.stock[account.key]||0)+amount;return {good,amount}}return null}
function tradeUnitPrice(s,route,zones,buyer){
 const base=route.good==='grain'?1:route.good==='luxury'?4:route.good==='horses'?3:2;
 const distance=Math.floor(Math.max(0,zones.length-2)/2);
 const stock=route.good==='grain'?s.factions[buyer].food:['stone','timber','metal'].includes(route.good)?s.development?.[buyer]?.materials?.[route.good]:null;
 const market=s.regions.find(r=>r.id===route.to);
 const scarce=marketGoods.has(route.good)?(market?.civicSatisfaction??market?.loyalty??70)<50?1:0:stock!=null&&stock<(route.good==='grain'?25:4)?1:0;
 return base+distance+scarce;
}
function tradeAccountMove(s,owner,good,amount,into){
 const account=cargoAccount(s,owner,good);if(!account.stock)return 0;
 const held=account.stock[account.key]||0,actual=Math.max(0,Math.min(amount,into?account.cap-held:held));
 account.stock[account.key]=held+(into?actual:-actual);return actual;
}
function tradeRecord(s,route,buyer,seller,reason,security,price,extra={}){
 if(route.last?.year===s.year&&route.last?.month===s.month&&route.last.reason==='delivered'&&reason!=='delivered')return;
 if(reason==='delivered'&&extra.amount>0){
  const previous=route.lastDelivered,sameMonth=previous?.year===s.year&&previous.month===s.month;
  route.lastDelivered={year:s.year,month:s.month,amount:(sameMonth?previous.amount:0)+extra.amount};
 }
 if(route.last?.year===s.year&&route.last?.month===s.month&&route.last.reason==='delivered'&&reason==='delivered'){
  route.last.amount+=extra.amount||0;route.last.paid+=extra.paid||0;
  route.last.marketBenefit=(route.last.marketBenefit||0)+(extra.marketBenefit||0);return;
 }
 route.last={year:s.year,month:s.month,buyer,seller,reason,security,unitPrice:price,amount:0,paid:0,captured:0,...extra};
}
function openMerchantDispute(s,v,reason){
 if(v.buyer===v.seller||!v.cargo||!Number.isFinite(v.price)||v.price<=0)return null;
 const compensation=Math.max(1,Math.ceil(v.cargo*v.price/4));
 const dispute={id:`merchant-dispute-${s.naval.nextDispute++}`,voyageId:v.id,routeId:v.routeId,buyer:v.buyer,seller:v.seller,from:v.from,to:v.to,good:v.good,cargo:v.cargo,price:v.price,compensation,reason,year:s.year,month:s.month,status:'open'};
 s.naval.disputes.push(dispute);
 const key=[v.buyer,v.seller].sort().join(':');
 const before=s.relations[key]??0;s.relations[key]=Math.max(-100,before-3);dispute.relationLoss=before-s.relations[key];
 report(s,{kind:'merchant-dispute',owner:v.buyer,seller:v.seller,from:v.from,to:v.to,good:v.good,cargo:v.cargo,compensation,reason,disputeId:dispute.id});
 return dispute;
}
export function settleMerchantDispute(s,actor,id){
 initializeNaval(s);
 const dispute=s.naval?.disputes?.find(d=>d.id===id);
 if(!dispute||dispute.buyer!==actor||dispute.status!=='open')return {ok:false,reason:'dispute'};
 const buyer=s.factions[actor],seller=s.factions[dispute.seller];
 if(!buyer||!seller||atWar(s,actor,dispute.seller))return {ok:false,reason:'diplomacy'};
 if(buyer.treasury<dispute.compensation)return {ok:false,reason:'treasury'};
 buyer.treasury-=dispute.compensation;seller.treasury+=dispute.compensation;
 const key=[actor,dispute.seller].sort().join(':');
 s.relations[key]=Math.min(100,(s.relations[key]??0)+(dispute.relationLoss??3));
 dispute.status='settled';dispute.settledYear=s.year;dispute.settledMonth=s.month;
 report(s,{kind:'merchant-dispute-settled',owner:actor,seller:dispute.seller,from:dispute.from,to:dispute.to,good:dispute.good,compensation:dispute.compensation,disputeId:id});
 return {ok:true,paid:dispute.compensation};
}
function tradeGrainNeed(s,buyer,good,seller){
 if(good!=='grain')return Infinity;
 if(buyer===seller)return 0;
 const budget=nationalBudget(s,buyer);
 return Math.max(0,Math.ceil(Math.max(18,12+3*Math.max(0,-budget.foodNet))-s.factions[buyer].food));
}
function tradeNeed(s,route,buyer,seller){
 if(marketGoods.has(route.good)){
  const city=s.regions.find(r=>r.id===route.to);
  return city?.owner===buyer?Math.max(0,80-(city.civicSatisfaction??city.loyalty??70)):0;
 }
 if(buyer===seller&&['timber','metal','stone'].includes(route.good))return 0;
 return tradeGrainNeed(s,buyer,route.good,seller);
}
function tradeCashFloor(s,buyer,good){
 if(marketGoods.has(good)&&s.wars.some(w=>w.includes(buyer))){
  const budget=nationalBudget(s,buyer);
  return Math.max(30,24+3*Math.max(0,-budget.projectedNet));
 }
 if(good!=='grain')return 0;
 const budget=nationalBudget(s,buyer),holdings=s.regions.filter(r=>r.owner===buyer).length;
 const outnumbered=s.wars.some(w=>w.includes(buyer)&&s.regions.filter(r=>r.owner===w.find(id=>id!==buyer)).length>holdings*1.5);
 return outnumbered&&s.factions[buyer].food>=6+3*Math.max(0,-budget.foodNet)?24:0;
}
function tradeExposure(s,route,zone,buyer,seller){
 const pirates=s.naval.pirates.filter(p=>p.zone===zone&&p.ships>0),piracy=Math.max(0,...pirates.map(p=>p.pressure));
 // Only operational warships at sea can protect or seize a merchant vessel.
 // A saved order must not give a bonus after its crew or hull is lost.
 const operational=f=>f.zone===zone&&!f.port&&!f.reserve&&!f.mobilizing&&blockadePower(f)>0;
 const escorts=s.naval.fleets.filter(f=>operational(f)&&(f.order?.kind==='patrol'||f.order?.kind==='escort'&&f.order.target===route.id)&&!atWar(s,f.owner,buyer)&&!atWar(s,f.owner,seller));
 const raiders=s.naval.fleets.filter(f=>operational(f)&&f.order?.kind==='raid'&&f.order.target===route.id&&f.owner!==buyer&&f.owner!==seller&&hostileTradeRoute(s,f.owner,route));
 const security=Math.max(0,Math.min(100,100-piracy+escorts.length*16-raiders.length*28+(activeEffects(s,buyer).navalSecurity||0)+navalJobEffect(s,buyer,'harbor',route.to)*4-(atWar(s,buyer,seller)?35:0)));
 return {security,piracy,pirates,raiders};
}
function navigationTroubleRisk(s,v){
 const elapsed=(s.year-(s.startYear??-49))*12+s.month-(s.startMonth??1);
 if(elapsed<12||v.navigationDelayed)return 0;
 const winter=[12,1,2].includes(s.month),administrator=navalJobEffect(s,v.vesselOwner,'trade');
 return Math.max(.005,(winter?.06:.02)-administrator*.005);
}
function tradeHome(s,v){
 return s.regions.find(r=>r.id===v.from&&r.owner===v.vesselOwner)||s.regions.filter(r=>r.owner===v.vesselOwner&&r.port).map(r=>({r,path:seaRoute(v.zone,portZone(r.id))})).filter(x=>x.path).sort((a,b)=>a.path.length-b.path.length)[0]?.r||null;
}
function tradeCargoHome(s,v){
 return s.regions.find(r=>r.id===v.from&&r.owner===v.seller)||s.regions.filter(r=>r.owner===v.seller&&r.port).map(r=>({r,path:seaRoute(v.zone,portZone(r.id))})).filter(x=>x.path).sort((a,b)=>a.path.length-b.path.length)[0]?.r||null;
}
function sendTradeHome(s,v){
 v.phase='return';const home=v.cargo?tradeCargoHome(s,v):tradeHome(s,v);v.returnPort=home?.id||null;v.path=home?seaRoute(v.zone,portZone(home.id))||[]:[];
}
function finishTradeHome(s,v){
 const landing=v.cargo?tradeCargoHome(s,v):tradeHome(s,v);
 if(!landing){v.returnPort=null;return}
 if(v.zone!==portZone(landing.id)){v.returnPort=landing.id;v.path=seaRoute(v.zone,portZone(landing.id))||[];return}
 v.returnPort=landing.id;
 if(v.cargo){v.cargo-=tradeAccountMove(s,v.seller,v.good,v.cargo,true);if(v.cargo)return}
 if(v.vesselOwner!==v.seller){const vesselHome=tradeHome(s,v);if(vesselHome&&v.zone!==portZone(vesselHome.id)){sendTradeHome(s,v);return}}
 const n=s.naval,original=n.fleets.find(f=>f.id===v.fleetId&&f.owner===v.vesselOwner),emptyOriginal=original&&!ships(original)&&!original.order&&original.hull>0;
 const home=original&&(original.zone===v.zone||emptyOriginal)?original:n.fleets.find(f=>f.owner===v.vesselOwner&&f.zone===v.zone&&f.port===v.returnPort&&!f.reserve);
 if(home){if(emptyOriginal&&home===original){home.zone=v.zone;home.port=s.regions.find(r=>r.id===v.returnPort)?.owner===v.vesselOwner?v.returnPort:null}home.ships.merchant=(home.ships.merchant||0)+1;home.sailors+=v.crew}
 else{const port=v.returnPort&&s.regions.find(r=>r.id===v.returnPort)?.owner===v.vesselOwner?v.returnPort:null,f=makeFleet(`fleet-${n.nextFleet++}`,[`Merchant at ${site(port)?.site[0]||v.zone}`,`${site(port)?.site[1]||v.zone}商船`],v.vesselOwner,port,{merchant:1});f.zone=v.zone;f.sailors=v.crew;n.fleets.push(f)}
 n.voyages.splice(n.voyages.indexOf(v),1);
}
export function harborTradeCapacity(s,port){
 return 2+(port.buildings?.includes('warehouse')?1:0)+(port.buildings?.includes('dockyard')?1:0)+(navalJobEffect(s,port.owner,'harbor',port.id)>0?1:0);
}
function reportInterruptedGrainShortages(s,log){
 const byBuyer=new Map();
 for(const v of s.naval.voyages){
  // Trade arrives after the month's food calculation. Once the delayed ship
  // has one leg left, an undelayed ship would already have delivered. This
  // also applies when that final leg starts in a different sea zone.
  const navigationWaiting=Number.isFinite(v.navigationDelayYear)&&Number.isFinite(v.navigationDelayMonth)&&v.navigationDelayYear*12+v.navigationDelayMonth<s.year*12+s.month&&v.path.length===1;
  if(v.good!=='grain'||v.phase!=='outbound'||v.shortageReported||v.cargo<=0||!Number.isFinite(v.price)||v.price<=0||!(v.blockedMonths>0||v.congestedMonths>0||navigationWaiting)||v.path.length&&!navigationWaiting)continue;
  const buyer=s.factions[v.buyer],from=s.regions.find(r=>r.id===v.from),to=s.regions.find(r=>r.id===v.to);
  const shortage=buyer?.lastFoodShortage;
  if(!shortage||shortage.year!==s.year||shortage.month!==s.month||!Number.isFinite(shortage.deficit)||shortage.deficit<=0||from?.owner!==v.seller||to?.owner!==v.buyer||atWar(s,v.buyer,v.seller))continue;
  const route=s.naval.routes.find(r=>r.id===v.routeId),relations=s.relations?.[[v.buyer,v.seller].sort().join(':')]??0;
  if(!route||route.from!==v.from||route.to!==v.to||route.good!==v.good||relations<=-40||route.pausedBy?.includes(v.buyer)||route.pausedBy?.includes(v.seller))continue;
  const need=tradeNeed(s,route,v.buyer,v.seller);
  if(need<=0)continue;
  if(!byBuyer.has(v.buyer))byBuyer.set(v.buyer,[]);
  byBuyer.get(v.buyer).push(v);
 }
 for(const [owner,voyages] of byBuyer){
  const buyer=s.factions[owner],deficit=buyer.lastFoodShortage.deficit;
  // A common food demand and cash pool must not be counted once per ship.
  // Cheapest-first asks whether a legal order of the already waiting cargo
  // could avert the recorded deficit; it does not change actual deliveries.
  let demand=tradeGrainNeed(s,owner,'grain',voyages[0].seller);
  let cash=Math.max(0,buyer.treasury-tradeCashFloor(s,owner,'grain'));
  let possible=0;const contributing=[];
  for(const v of voyages.sort((a,b)=>a.price-b.price||String(a.id).localeCompare(String(b.id)))){
   const amount=Math.min(v.cargo,demand,Math.floor(cash/v.price),deficit-possible);
   if(amount<=0)continue;
   contributing.push(v);possible+=amount;demand-=amount;cash-=amount*v.price;
   if(possible>=deficit)break;
  }
  if(possible<deficit)continue;
  for(const v of contributing)v.shortageReported=true;
  const ports=[...new Set(contributing.map(v=>v.to))],causes=[...new Set(contributing.map(v=>v.blockedMonths>0?'blockade':v.congestedMonths>0?'congestion':'navigation'))];
  report(s,{kind:'interrupted-grain-shortage',owner,port:ports[0],ports,zone:contributing[0].zone,deficit,cargo:contributing.reduce((sum,v)=>sum+v.cargo,0),shipments:contributing.length,cause:causes.length===1?causes[0]:'mixed',...(causes.length>1?{causes}:{})});
  if(owner===s.player)log(s,contributing.length===1?'Delayed imported grain could have covered this month’s food deficit; the usual shortage rules were applied.':'Delayed imported grain shipments could jointly have covered this month’s food deficit; the usual shortage rules were applied.',contributing.length===1?'延误的进口粮食原本足以填补本月粮食缺口；本月已按常规粮荒规则结算。':'多笔延误的进口粮食合计原本足以填补本月粮食缺口；本月已按常规粮荒规则结算。');
 }
}
function advanceTradeVoyages(s,log){
 const n=s.naval,unloaded=new Map();
 // Voyages already delayed at the quay get the first available berth.
 const voyages=[...n.voyages].sort((a,b)=>(b.congestedMonths||0)-(a.congestedMonths||0));
 for(const v of voyages){
  const route=n.routes.find(r=>r.id===v.routeId),owner=s.factions[v.vesselOwner];
  if(!owner){n.voyages.splice(n.voyages.indexOf(v),1);continue}
  owner.treasury=Math.max(-100,owner.treasury-SHIPS.merchant.upkeep);
  const sailed=v.path.length>0;
  if(sailed)v.zone=v.path.shift();
  if(v.phase==='return'){if(!v.path.length)finishTradeHome(s,v);continue}
  if(!route){sendTradeHome(s,v);continue}
  const {security,piracy,pirates,raiders}=tradeExposure(s,route,v.zone,v.buyer,v.seller);
  if(raiders.length&&security<75){
   const raider=raiders[0],captured=tradeAccountMove(s,raider.owner,v.good,Math.min(v.cargo,Math.max(1,Math.floor(combatPower(s,raider)/3))),true);v.cargo-=captured;raider.supply=Math.max(0,raider.supply-3);
   report(s,{kind:'trade-raid',zone:v.zone,owner:v.buyer,raider:raider.owner,good:v.good,captured});
   if(captured&&!atWar(s,raider.owner,v.seller)){const key=[raider.owner,v.seller].sort().join(':');s.relations[key]=Math.max(-100,(s.relations[key]??0)-6);report(s,{kind:'trade-incident',zone:v.zone,owner:v.seller,raider:raider.owner,good:v.good,captured})}
   tradeRecord(s,route,v.buyer,v.seller,'raid',security,v.price,{captured,zone:v.zone});sendTradeHome(s,v);
   if([v.buyer,v.seller,raider.owner].includes(s.player))log(s,'A hostile fleet seized cargo from a maritime shipment.','敌方舰队夺走海上货运的货物。');continue;
  }
  if(piracy>0&&security<50&&rng(s)>=security/50){
   const pirate=pirates[0];let captured=0;
   if(pirate&&rng(s)<piracy/100){captured=Math.min(v.cargo,route.volume);v.cargo-=captured;pirate.cargo||={};pirate.cargo[v.good]=(pirate.cargo[v.good]||0)+captured;pirate.wealth+=captured;pirate.pressure=Math.min(70,pirate.pressure+2);report(s,{kind:'pirate-raid',zone:v.zone,owner:v.vesselOwner,good:v.good,captured})}
   tradeRecord(s,route,v.buyer,v.seller,'piracy',security,v.price,{captured,zone:v.zone});sendTradeHome(s,v);
   if(v.vesselOwner===s.player)log(s,'Pirates struck a merchant vessel and seized cargo.','海盗袭击商船并夺走货物。');continue;
  }
  const navigationRisk=sailed?navigationTroubleRisk(s,v):0;
  if(navigationRisk>0&&rng(s)<navigationRisk){
   // Revisit this sea zone next month. Cargo and the merchant remain at sea;
   // the extra leg is part of the saved route and cannot be rolled twice.
   v.navigationDelayed=true;v.navigationDelayYear=s.year;v.navigationDelayMonth=s.month;v.path.unshift(v.zone);
   tradeRecord(s,route,v.buyer,v.seller,'navigation',security,v.price,{cargo:v.cargo,zone:v.zone,eta:v.path.length});
   report(s,{kind:'navigation-delay',zone:v.zone,owner:v.buyer,seller:v.seller,vesselOwner:v.vesselOwner,from:v.from,to:v.to,good:v.good,amount:v.cargo,delay:1});
   if([v.buyer,v.seller,v.vesselOwner].includes(s.player))log(s,'Navigation trouble delayed a merchant vessel; its cargo remains aboard and payment awaits arrival.','航行问题耽误了一艘商船；货物仍在船上，付款要等到抵港。');
   continue;
  }
  if(v.path.length){tradeRecord(s,route,v.buyer,v.seller,'enroute',security,v.price,{cargo:v.cargo,zone:v.zone,eta:v.path.length});continue}
  const from=s.regions.find(r=>r.id===v.from),to=s.regions.find(r=>r.id===v.to),relations=s.relations?.[[v.buyer,v.seller].sort().join(':')]??0;
  const open=from?.owner===v.seller&&to?.owner===v.buyer&&!atWar(s,v.buyer,v.seller)&&relations>-40&&!route.pausedBy?.includes(v.buyer)&&!route.pausedBy?.includes(v.seller);
  if(!open){tradeRecord(s,route,v.buyer,v.seller,'closed',security,v.price,{cargo:v.cargo,zone:v.zone});sendTradeHome(s,v);continue}
  if(isPortBlockaded(s,v.to)){
   v.blockedMonths=(v.blockedMonths||0)+1;
   tradeRecord(s,route,v.buyer,v.seller,'blockade',0,v.price,{cargo:v.cargo,zone:v.zone});
   if(v.blockedMonths>=2){sendTradeHome(s,v);if([v.buyer,v.seller,v.vesselOwner].includes(s.player))log(s,'A sustained blockade turned a merchant shipment back without delivery or payment.','持续封锁迫使商船返航，货物未交付，也未付款。')}
   continue;
  }
  v.blockedMonths=0;
  const used=unloaded.get(v.to)||0;
  if(used>=harborTradeCapacity(s,to)){
   v.congestedMonths=Math.max(0,v.congestedMonths||0)+1;
   tradeRecord(s,route,v.buyer,v.seller,'congestion',security,v.price,{cargo:v.cargo,zone:v.zone,waitingMonths:v.congestedMonths});
   if(v.congestedMonths===1){report(s,{kind:'harbor-congestion',owner:v.buyer,seller:v.seller,port:v.to,zone:v.zone,good:v.good,amount:v.cargo});if([v.buyer,v.seller,v.vesselOwner].includes(s.player))log(s,'Merchant cargo is waiting for a free berth; delivery and payment are delayed.','商货正在等待空闲泊位，交付与付款因此延后。')}
   continue;
  }
  unloaded.set(v.to,used+1);v.congestedMonths=0;
  const floor=tradeCashFloor(s,v.buyer,v.good),affordable=v.buyer===v.seller?v.cargo:Math.floor(Math.max(0,s.factions[v.buyer].treasury-floor)/v.price);
  const need=tradeNeed(s,route,v.buyer,v.seller),wanted=open?Math.min(v.cargo,affordable,need):0;
  const amount=marketGoods.has(v.good)?wanted:tradeAccountMove(s,v.buyer,v.good,wanted,true),paid=v.buyer===v.seller?0:amount*v.price;v.cargo-=amount;s.factions[v.buyer].treasury-=paid;s.factions[v.seller].treasury+=paid;
  let marketBenefit=0;
  if(amount&&marketGoods.has(v.good)){
   const baseline=to.civicSatisfaction??to.loyalty??70,lift=Math.max(0,Math.min(amount,80-baseline));
   to.civicSatisfaction=baseline+lift;
   if(lift)(s.naval.marketSupport[to.id]||=[]).push({amount:lift,until:calendarMonth(s)+24,good:v.good});
   marketBenefit=lift;
  }
  const reason=amount?'delivered':!open?'closed':!need?'stocked':affordable<1?(floor?'war-reserve':'payment'):'capacity';tradeRecord(s,route,v.buyer,v.seller,reason,security,v.price,{amount,paid,marketBenefit,zone:v.zone});
  if(['payment','war-reserve'].includes(reason)&&v.buyer!==v.seller){openMerchantDispute(s,v,reason);if([v.buyer,v.seller].includes(s.player))log(s,'A merchant shipment reached port but the buyer did not pay; the cargo is returning and a freight claim is open.','商船抵港后买方未付款；货物正在返航，运费索赔已登记。')}
  if(amount){const lead=recordMerchantContact(s,route);if(lead){report(s,{kind:'merchant-expedition',owner:lead.buyer,seller:lead.seller,from:v.from,to:v.to,good:v.good,amount,paid,leadId:lead.id,leadBranch:lead.branch,leadName:lead.name,expiresTurn:lead.expiresTurn});if(lead.buyer===s.player)log(s,`Merchant contact brought a research lead on ${lead.name[0]}. It expires in six months; research is still required.`,`商贸往来带来了${lead.name[1]}的研究线索。线索六个月后失效，仍须投入研究。`)}}
  sendTradeHome(s,v);
 }
}
export function merchantShipmentCapacity(s,route,tradeAdjustment=0){
 const destination=s.regions.find(r=>r.id===route.to);
 if(!destination)return 0;
 const buyer=destination.owner;
 return Math.min(SHIPS.merchant.capacity,route.volume+(activeEffects(s,buyer).navalTrade||0)+tradeAdjustment+(s.development?.[buyer]?.knownMaterial?.includes('maritime-warehousing')?1:0)+navalJobEffect(s,buyer,'trade')+(destination.buildings?.includes('warehouse')?1:0));
}
// Review happens before this month's departures. A March sailing belongs to June.
function exchangeDue(use){
 return calendarMonth(use)+3-use.month%3;
}
function exchangeAtReview(s,owner,review){
 return (s.naval?.routes||[]).filter(route=>{
  const use=route.lastExchangeCargoUse;
  return use?.buyer===owner&&exchangeDue(use)===review||
   route.otherExchangeBuyers?.some(record=>record.buyer===owner&&exchangeDue(record)===review);
 });
}
function recordExchangeDeparture(s,route,buyer){
 const previous=route.lastExchangeCargoUse;
 const use={buyer,year:s.year,month:s.month};
 // Preserve earlier buyers on a contested route for this review only.
 const others=(route.otherExchangeBuyers||[]).filter(r=>r.buyer!==buyer&&exchangeDue(r)===exchangeDue(use));
 if(previous&&previous.buyer!==buyer&&exchangeDue(previous)===exchangeDue(use))others.push(previous);
 if(others.length)route.otherExchangeBuyers=others;
 else delete route.otherExchangeBuyers;
 route.lastExchangeCargoUse=use;
}
export function maritimeExchangePriorQuarterRoutes(s,owner){
 return s.month%3===0?exchangeAtReview(s,owner,calendarMonth(s)):[];
}
export function maritimeExchangePending(s,owner){
 return exchangeAtReview(s,owner,exchangeDue(s)).length>0;
}
function dispatchTradeVoyage(s,route,log){
 const n=s.naval,from=s.regions.find(r=>r.id===route.from),to=s.regions.find(r=>r.id===route.to);if(!from||!to)return;
 if(n.voyages.some(v=>v.routeId===route.id&&v.phase==='outbound'&&!v.path.length&&v.congestedMonths>0))return;
 if(route.lastDispatch?.year===s.year&&route.lastDispatch?.month===s.month||route.last?.year===s.year&&route.last?.month===s.month&&['raid','piracy','closed'].includes(route.last.reason))return;
 const zones=routeZones(route),originZone=zones[0],vessel=n.fleets.find(f=>(f.owner===from.owner||f.owner===to.owner)&&(f.ships.merchant||0)>0&&f.sailors>=SHIPS.merchant.crew&&f.port===route.from&&f.zone===originZone&&!f.reserve&&!f.mobilizing&&!f.order&&f.hull>20);
 if(!vessel&&n.voyages.some(v=>v.routeId===route.id&&v.phase==='outbound'))return;
 if(!vessel&&route.last?.year===s.year&&route.last?.month===s.month&&route.last.reason==='delivered')return;
 const price=tradeUnitPrice(s,route,zones,to.owner),{security,piracy,pirates,raiders}=tradeExposure(s,route,originZone,to.owner,from.owner);
 const block=isPortBlockaded(s,route.from)||isPortBlockaded(s,route.to);
 const relations=s.relations?.[[from.owner,to.owner].sort().join(':')]??0,need=tradeNeed(s,route,to.owner,from.owner),floor=tradeCashFloor(s,to.owner,route.good);
 const reason=route.pausedBy?.includes(from.owner)||route.pausedBy?.includes(to.owner)?'paused':block?'blockade':atWar(s,from.owner,to.owner)?'war':from.owner!==to.owner&&relations<=-40?'diplomacy':!need?'stocked':null;
 if(reason){tradeRecord(s,route,to.owner,from.owner,reason,block?0:security,price);return}
 const planned=Math.min(merchantShipmentCapacity(s,route),need);
 const affordable=from.owner===to.owner?planned:Math.floor(Math.max(0,s.factions[to.owner].treasury-floor)/price),account=cargoAccount(s,from.owner,route.good);
 if(affordable<1){tradeRecord(s,route,to.owner,from.owner,floor?'war-reserve':'payment',security,price);return}
 const destination=cargoAccount(s,to.owner,route.good);
 if(!account.stock||!(account.stock[account.key]>0)){tradeRecord(s,route,to.owner,from.owner,'origin-stock',security,price);return}
 if(!marketGoods.has(route.good)&&(!destination.stock||(destination.stock[destination.key]||0)>=destination.cap)){tradeRecord(s,route,to.owner,from.owner,'destination-full',security,price);return}
 if(!vessel){tradeRecord(s,route,to.owner,from.owner,'merchant',security,price);return}
 if(raiders.length&&security<75){const raider=raiders[0],captured=transferGood(s,from.owner,raider.owner,route.good,Math.min(planned,affordable,Math.max(1,Math.floor(combatPower(s,raider)/3))));raider.supply=Math.max(0,raider.supply-3);report(s,{kind:'trade-raid',zone:originZone,owner:to.owner,raider:raider.owner,good:route.good,captured});if(captured&&!atWar(s,raider.owner,from.owner)){const key=[raider.owner,from.owner].sort().join(':');s.relations[key]=Math.max(-100,(s.relations[key]??0)-6);report(s,{kind:'trade-incident',zone:originZone,owner:from.owner,raider:raider.owner,good:route.good,captured})}tradeRecord(s,route,to.owner,from.owner,'raid',security,price,{captured,zone:originZone});if([to.owner,from.owner,raider.owner].includes(s.player))log(s,'A hostile fleet seized cargo from a maritime shipment.','敌方舰队夺走海上货运的货物。');return}
 if(piracy>0&&security<50&&rng(s)>=security/50){const pirate=pirates[0];let captured=0;if(pirate&&rng(s)<piracy/100){captured=pirateSeize(s,pirate,from.owner,route.good,Math.min(planned,affordable));pirate.wealth+=captured;pirate.pressure=Math.min(70,pirate.pressure+2);report(s,{kind:'pirate-raid',zone:originZone,owner:vessel.owner,good:route.good,captured})}tradeRecord(s,route,to.owner,from.owner,'piracy',security,price,{captured,zone:originZone});if(vessel.owner===s.player)log(s,'Pirates struck a merchant vessel and seized cargo.','海盗袭击商船并夺走货物。');return}
 const cargo=tradeAccountMove(s,from.owner,route.good,Math.min(planned,affordable),false);if(!cargo){tradeRecord(s,route,to.owner,from.owner,'capacity',security,price);return}
 if(activeEffects(s,to.owner).maritimeExchangeStrain&&cargo>merchantShipmentCapacity(s,route,-1))recordExchangeDeparture(s,route,to.owner);
 vessel.ships.merchant--;vessel.sailors=Math.max(0,vessel.sailors-SHIPS.merchant.crew);const path=seaRoute(originZone,portZone(route.to))||[];
 n.voyages.push({id:`voyage-${n.nextVoyage++}`,routeId:route.id,from:route.from,to:route.to,seller:from.owner,buyer:to.owner,good:route.good,cargo,price,vesselOwner:vessel.owner,fleetId:vessel.id,crew:SHIPS.merchant.crew,zone:originZone,path,phase:'outbound'});
 route.lastDispatch={year:s.year,month:s.month,seller:from.owner,buyer:to.owner};
 tradeRecord(s,route,to.owner,from.owner,'enroute',security,price,{cargo,zone:originZone,eta:Math.max(1,path.length)});
}
function detachReservedMerchants(s,f){
 const count=f.ships.merchant||0,dock=f.port&&s.regions.find(r=>r.id===f.port);
 if(!f.reserve||!count||!fleetUpkeep(f)||!dock||dock.owner!==f.owner||f.order)return null;
 const required=count*SHIPS.merchant.crew+Object.entries(f.ships).reduce((sum,[kind,ships])=>sum+(kind==='merchant'?0:(SHIPS[kind]?.crew||0)*ships),0);
 const crew=Math.min(f.sailors||0,Math.round((f.sailors||0)*count*SHIPS.merchant.crew/Math.max(1,required)));
 let id;do{id=`fleet-${s.naval.nextFleet++}`}while(s.naval.fleets.some(other=>other.id===id));
 const detachment=makeFleet(id,[`Merchant vessels at ${site(f.port)?.site[0]||f.port}`,`${site(f.port)?.site[1]||f.port}商船队`],f.owner,f.port,{merchant:count});
 detachment.sailors=crew;detachment.hull=f.hull;detachment.supply=f.supply;detachment.morale=f.morale;detachment.experience=f.experience;
 f.ships.merchant=0;f.sailors=(f.sailors||0)-crew;s.naval.fleets.push(detachment);
 return detachment;
}
function migratePonticFleetZones(s){
 for(const f of s.naval.fleets){
  if(!f.port||!['t092','bosporus','t097'].includes(f.port)||f.zone!=='aegean')continue;
  f.zone='euxine';
  if(f.order?.targetPort)f.order.path=seaRoute(f.zone,portZone(f.order.targetPort))||[];
 }
}
function migrateAtlanticFleetZones(s){
 for(const f of s.naval.fleets){
  if(!f.port||!['t040','t062','t063','t070','t109','t066','narbo','t024','t082'].includes(f.port))continue;
  f.zone=portZone(f.port);
  if(f.order?.targetPort)f.order.path=seaRoute(f.zone,portZone(f.order.targetPort))||[];
 }
}
export function initializeNaval(s){if(!s.grandMap)return s;if(s.naval){const oldVersion=s.naval.version||2;s.naval.intel||={};s.naval.reports||=[];normalizeNavalReportIds(s.naval);s.naval.queues||=[];s.naval.jobs||=[];s.naval.captives||=[];s.naval.provisions||={};s.naval.inlandProvisions||={};s.naval.wagons||=[];for(const p of s.naval.pirates||[])p.cargo||={};ensureTrade(s);s.naval.nextFleet||=1;if(oldVersion<3)seedMarketMerchants(s);if(oldVersion<5&&['bosporus','t097'].every(id=>s.regions.some(r=>r.id===id&&r.owner==='bosporus'))&&s.naval.fleets.filter(f=>f.owner==='bosporus').reduce((total,f)=>total+(f.ships.transport||0),0)<2)s.naval.fleets.push(bosporanStraitFleet());for(const f of [...s.naval.fleets])detachReservedMerchants(s,f);if(oldVersion<6)migratePonticFleetZones(s);if(oldVersion<7)migrateAtlanticFleetZones(s);s.naval.version=7;return s}const senatePort=s.regions.find(r=>r.id==='italiaS'&&r.owner==='senate')?'italiaS':'epirus',caesarPort=s.regions.find(r=>r.id==='cisalpine'&&r.owner==='caesar')?'cisalpine':'narbo';s.naval={version:7,fleets:[makeFleet('senate-adriatic',['Adriatic Squadron','亚得里亚分舰队'],'senate',senatePort,{trireme:2,transport:2}),makeFleet('caesar-adriatic',['Caesarian Coastal Fleet','凯撒沿岸舰队'],'caesar',caesarPort,{trireme:2,light:2,transport:2}),makeFleet('egypt-grain',['Alexandrian Grain Fleet','亚历山大运粮船队'],'egypt','egypt',{trireme:1,merchant:3}),{...makeFleet('bosporan-strait',['Bosporan Strait Fleet','博斯普鲁斯海峡船队'],'bosporus','bosporus',{transport:2}),reserve:true}],pirates:[{id:'illyrian-raiders',zone:'adriatic',ships:2,pressure:24,wealth:8,backer:null,cargo:{}},{id:'cilician-raiders',zone:'eastern',ships:2,pressure:20,wealth:7,backer:null,cargo:{}}],routes:[{id:'egypt-italy',from:'egypt',to:'t016',good:'grain',volume:4,last:null},{id:'africa-sicily',from:'africa',to:'sicilia',good:'grain',volume:2,last:null},{id:'adriatic-commerce',from:'illyricum',to:'italiaS',good:'timber',volume:2,last:null}],queues:[],reports:[],intel:{},jobs:[],captives:[],provisions:{},inlandProvisions:{},wagons:[],nextFleet:1,nextReport:1};for(const id of [senatePort,caesarPort]){const r=s.regions.find(x=>x.id===id);if(!r)continue;r.buildings||=[];for(const b of ['port','shipyard'])if(!r.buildings.includes(b))r.buildings.push(b);const d=s.development?.[r.owner];if(d)for(const tech of ['port-facilities','shipyard-craft'])if(!d.knownMaterial.includes(tech))d.knownMaterial.push(tech)}ensureTrade(s);seedMarketMerchants(s);return s}
export function fleet(s,id){return s.naval?.fleets.find(f=>f.id===id)}
export function mergeFleets(s,owner,receiverId,donorId){
 initializeNaval(s);
 const receiver=fleet(s,receiverId),donor=fleet(s,donorId);
 if(!receiver||!donor||receiver===donor||receiver.owner!==owner||donor.owner!==owner)return {ok:false,reason:'fleet'};
 const port=s.regions.find(r=>r.id===receiver.port);
 if(!port?.port||port.owner!==owner||donor.port!==receiver.port||receiver.order||donor.order||receiver.reserve||donor.reserve||receiver.mobilizing||donor.mobilizing||donor.commanderId||donor.pendingCommanderId||s.naval.voyages?.some(v=>v.fleetId===donorId))return {ok:false,reason:'port'};
 const countA=ships(receiver),countB=ships(donor),count=countA+countB;
 if(!countA||!countB||receiver.hull<=0||donor.hull<=0)return {ok:false,reason:'ships'};
 const weighted=key=>Math.round((receiver[key]*countA+donor[key]*countB)/count);
 for(const type of Object.keys(SHIPS))receiver.ships[type]=(receiver.ships[type]||0)+(donor.ships[type]||0);
 receiver.sailors+=donor.sailors;
 for(const key of ['hull','supply','morale','experience'])receiver[key]=weighted(key);
 if(Number.isFinite(receiver.lastTacticChange)||Number.isFinite(donor.lastTacticChange))receiver.lastTacticChange=Math.max(Number.isFinite(receiver.lastTacticChange)?receiver.lastTacticChange:-Infinity,Number.isFinite(donor.lastTacticChange)?donor.lastTacticChange:-Infinity);
 s.naval.fleets.splice(s.naval.fleets.indexOf(donor),1);
 return {ok:true,ships:count,port:port.id};
}
// A transport carries fighting men. Merchant hulls alone have no attack.
export function canUseBattleTactics(f){
 return f?.hull>0&&f.sailors>0&&Object.entries(f.ships).some(([id,count])=>count>0&&SHIPS[id]?.power>0);
}
export function setFleetTactic(s,owner,id,tactic){initializeNaval(s);const f=fleet(s,id),month=s.year*12+s.month;if(!canUseBattleTactics(f)||f.owner!==owner||!NAVAL_TACTICS[tactic]||f.reserve||f.mobilizing||f.order?.armyId||f.lastTacticChange===month)return {ok:false,reason:'tactic'};if((f.tactic||'formation')===tactic)return {ok:false,reason:'unchanged'};f.tactic=tactic;f.lastTacticChange=month;return {ok:true}}
export function ransomFleetCommander(s,owner,characterId){initializeNaval(s);const captive=s.naval?.captives?.find(c=>c.characterId===characterId&&c.owner===owner&&c.status==='held'),payer=s.factions[owner],holder=captive&&s.factions[captive.holder];if(!captive||!payer||!holder)return {ok:false,reason:'captive'};if(payer.treasury<18)return {ok:false,reason:'treasury'};payer.treasury-=18;holder.treasury+=18;captive.status='returning';captive.remaining=2;return {ok:true,months:2,cost:18}}
export function reserveFleet(s,owner,id){initializeNaval(s);const f=fleet(s,id),dock=s.regions.find(r=>r.id===f?.port);if(!f||!ships(f)||f.hull<=0||f.owner!==owner||!dock||dock.owner!==owner||f.order||f.reserve||f.mobilizing)return {ok:false,reason:'fleet'};const prior=fleetUpkeepDue(f);f.reserve=true;f.morale=moraleAfterLoss(f.morale,5,10);const detached=detachReservedMerchants(s,f);return {ok:true,saving:prior-fleetUpkeepDue(f),detached:detached?.id}}
export function mobilizeFleet(s,owner,id){initializeNaval(s);const f=fleet(s,id),dock=s.regions.find(r=>r.id===f?.port),budget=s.factions[owner];if(!f||!ships(f)||f.hull<=0||f.owner!==owner||!f.reserve||f.mobilizing||!dock||dock.owner!==owner)return {ok:false,reason:'fleet'};if(budget.treasury<6||budget.food<2)return {ok:false,reason:'resources'};budget.treasury-=6;budget.food-=2;f.mobilizing=2;return {ok:true,months:2,cost:6}}
function readyLift(s,f,owner,port,men){
 return f.owner===owner&&f.port===port&&!f.reserve&&!f.mobilizing&&!f.order?.armyId&&
  fleetCapacity(f,s)>=men&&transportCrewReady(f)&&f.hull>=40&&f.supply>=20;
}
export function portLiftCapacity(s,owner,port){
 return s.naval.fleets.reduce((best,f)=>readyLift(s,f,owner,port,1)?Math.max(best,fleetCapacity(f,s)):best,0);
}
export function accessibleFleet(s,owner,port,men){
 initializeNaval(s);
 return s.naval.fleets.find(f=>readyLift(s,f,owner,port,men));
}
function convoyAt(s,owner,port,men,destination){
 const first=accessibleFleet(s,owner,port,men);
 if(!first||owner===s.player)return first;
 const path=seaRoute(first.zone,portZone(destination.id));
 if(!path)return first;
 const risk=reportedSeaRisk(s,owner),zones=new Set([first.zone,...path]);
 if(!risk.exceeds(zones,warshipCount(first)))return first;
 // Use the same convoy for the AI's risk check and its actual embarkation.
 return s.naval.fleets.find(f=>readyLift(s,f,owner,port,men)&&!risk.exceeds(zones,warshipCount(f)))||first;
}
export function shipConstructionPlan(s,owner,port,type){
 const yard=s.regions.find(r=>r.id===port),d=s.development?.[owner],f=s.factions[owner];
 if(!Object.hasOwn(SHIPS,type))return {ok:false,reason:'technology'};
 const ship=SHIPS[type],known=id=>d?.knownMaterial?.includes(id);
 const heavy=type==='quadrireme'||type==='quinquereme';
 const technology=heavy&&!known('naval-equipment')?'naval-equipment':null;
 const supervisor=navalJobEffect(s,owner,'supervisor',port);
 const baseMonths=ship.months,improved=!!known('improved-shipbuilding');
 const months=Math.max(1,baseMonths-supervisor-Number(improved));
 const missing={};
 for(const [key,amount] of Object.entries({treasury:ship.cost,manpower:ship.crew,...ship.materials})){
  const stock=key==='treasury'||key==='manpower'?f?.[key]:d?.materials?.[key];
  if(!(stock>=amount))missing[key]=amount-(stock||0);
 }
 const queues=s.naval?.queues||[];
 const occupied=queues.some(q=>q.port===port);
 const reason=!yard?.port||yard.owner!==owner||!yard.buildings?.includes('shipyard')||!known('shipyard-craft')?'shipyard':
  technology?'technology':occupied||queues.filter(q=>q.owner===owner).length>=3?'capacity':
  shipyardWorkers(yard)<SHIPYARD_MIN_WORKERS?'workers':missing.treasury||missing.manpower?'resources':Object.keys(missing).length?'materials':null;
 return {ok:!reason,reason,occupied,technology,months,baseMonths,supervisor,improved,missing,cost:ship.cost,crew:ship.crew,materials:{...ship.materials}};
}
export function queueShip(s,owner,port,type){
 initializeNaval(s);
 const plan=shipConstructionPlan(s,owner,port,type);
 if(!plan.ok)return {ok:false,reason:plan.reason};
 const f=s.factions[owner],d=s.development[owner];
 f.treasury-=plan.cost;
 f.manpower-=plan.crew;
 for(const [k,v] of Object.entries(plan.materials))d.materials[k]-=v;
 s.naval.queues.push({owner,port,type,remaining:plan.months,stalledReason:null});
 return {ok:true,months:plan.months};
}
export function cancelShipConstruction(s,owner,port){initializeNaval(s);const q=s.naval.queues.find(q=>q.owner===owner&&q.port===port),f=s.factions[owner];if(!q||!f)return {ok:false,reason:'queue'};s.naval.queues.splice(s.naval.queues.indexOf(q),1);const crew=SHIPS[q.type]?.crew||0;f.manpower+=crew;return {ok:true,crewReturned:crew}}
export function appointFleet(s,owner,id,characterId){const f=fleet(s,id),person=s.world?.characters?.[characterId];if(!f||!ships(f)||f.hull<=0)return {ok:false,reason:'fleet'};if(f.owner!==owner||f.commanderId||f.pendingCommanderId||!person?.alive||person.faction!==owner||person.missing||person.travel||person.specialistJourney||person.loyalty<35||officeOf(s,owner,characterId)||s.armies.some(a=>a.characterId===characterId))return {ok:false,reason:'character'};if(s.naval.fleets.some(x=>x.id!==id&&(x.commanderId===characterId||x.pendingCommanderId===characterId))||s.naval.jobs.some(j=>j.characterId===characterId))return {ok:false,reason:'assigned'};if(s.factions[owner].treasury<5)return {ok:false,reason:'treasury'};s.factions[owner].treasury-=5;navalSkill(person,'commander');f.pendingCommanderId=characterId;f.pendingMonths=person.location===s.regions.find(r=>r.id===f.port)?.macro?1:2;return {ok:true,months:f.pendingMonths,cost:5}}
export function dismissFleetCommander(s,owner,id){const f=fleet(s,id);if(!f||f.owner!==owner||!(f.commanderId||f.pendingCommanderId))return {ok:false,reason:'commander'};const person=s.world?.characters?.[f.commanderId||f.pendingCommanderId];if(person)person.loyalty=Math.max(0,person.loyalty-2);f.commanderId=null;f.pendingCommanderId=null;f.pendingMonths=0;return {ok:true}}
// A quote assumes unchanged stocks and this fleet's upkeep only. Settlement
// passes the actual treasury after upkeep and any earlier squadrons' bills.
export function hullRepairPlan(s,f,portId=f.port,available=s.factions[f.owner].treasury-fleetUpkeepDue(f)){
 const port=s.regions.find(r=>r.id===portId);
 if(!port?.port||port.owner!==f.owner)return {ready:false,reason:'port'};
 if(!port.buildings?.includes('shipyard'))return {ready:false,reason:'yard'};
 if(f.reserve)return {ready:false,reason:'reserve'};
 if(f.hull<=0||f.hull>=100||!ships(f))return {ready:false,reason:'condition'};
 const labor=navalJobEffect(s,f.owner,'engineer',portId);
 const rate=8+(port.buildings.includes('dockyard')?8:0)+(activeEffects(s,f.owner).navalRepair||0)+labor*3;
 const cost=3,timber=1,months=Math.ceil((100-f.hull)/rate);
 const ready=available>=cost&&(s.development?.[f.owner]?.materials?.timber||0)>=timber;
 return {ready,reason:ready?null:'resources',rate,cost,timber,months,nextHull:Math.min(100,f.hull+rate)};
}
export function troopConvoys(s,owner){
 return s.naval.fleets.filter(f=>f.owner===owner&&f.order?.armyId&&['transport','return'].includes(f.order.kind)&&
  !f.port&&ships(f)>0&&f.hull>0&&s.armies.some(a=>a.id===f.order.armyId&&a.owner===owner&&a.men>0&&a.move?.sea&&a.move.transportFleetId===f.id));
}
export function rendezvousZone(convoy){
 const path=convoy.order.path;
 return path.length?path[Math.min(path.length,fleetSpeed(convoy))-1]:convoy.zone;
}
function screenRoute(escort,convoy){
 return seaRoute(escort.zone,rendezvousZone(convoy));
}
function releaseScreens(s,id){
 for(const escort of s.naval.fleets)if(escort.order?.kind==='screen'&&escort.order.target===id)escort.order=null;
}
function updateScreens(s,log,after=false){
 for(const f of s.naval.fleets){
  const order=f.order;if(order?.kind!=='screen')continue;
  const convoy=troopConvoys(s,f.owner).find(c=>c.id===order.target&&c.order.armyId===order.protecting);
  if(convoy&&blockadePower(f)){
   if(!after)order.path=screenRoute(f,convoy);
   if(order.path)continue;
  }
  if(f.supply<20&&!f.port)continue; // station exhaustion routes the squadron home
  f.order=null;
  if(f.owner===s.player)log(s,'The troop escort ended. The squadron awaits orders offshore.','运兵护航已结束，战舰在近海待命。');
 }
}
// Assess support at contact, after interception and supply expenditure.
// Use the same group as naval combat. Nearby patrols have no escort orders.
export function landingCover(s,unit,target){
 const f=s.naval?.fleets.find(x=>x.id===unit.move?.transportFleetId);
 if(!f||f.owner!==unit.owner||f.port||f.reserve||f.mobilizing||f.zone!==portZone(target.id)||
    f.order?.kind!=='transport'||f.order.armyId!==unit.id||f.order.targetPort!==target.id||
    f.order.path?.length||!f.ships.transport||f.hull<=0)return false;
 return battleGroup(s,f).some(v=>!v.reserve&&!v.mobilizing&&blockadePower(v)>0);
}
function battleGroup(s,lead){
 const nearby=s.naval.fleets.filter(f=>f.owner===lead.owner&&f.zone===lead.zone&&!f.port&&ships(f)&&f.hull>0);
 if(lead.order?.kind==='intercept'&&lead.order.reportId)
  return nearby.filter(f=>f.order?.kind==='intercept'&&f.order.reportId===lead.order.reportId);
 if(!lead.order?.armyId&&lead.order?.kind!=='screen')return [lead];
 const convoy=nearby.find(f=>f.order?.armyId&&(f===lead||f.id===lead.order.target&&f.order.armyId===lead.order.protecting));
 if(!convoy)return [lead];
 const escorts=nearby.filter(f=>f.order?.kind==='screen'&&f.order.target===convoy.id&&f.order.protecting===convoy.order.armyId&&blockadePower(f));
 if(lead!==convoy&&!escorts.includes(lead))return [lead];
 // The warships lead the line and take their share of damage before the transports.
 return [...escorts,convoy];
}
export const fleetSupplyBurn=(s,f)=>Math.max(0,8-(activeEffects(s,f.owner).navalSupply||0));
export function freightSupplyPlan(s,f,path){
 const monthly=fleetSupplyBurn(s,f);
 const months=Math.max(1,Math.ceil(path.length/fleetSpeed(f)));
 // Keep one extra month in reserve and retain the commercial departure floor.
 const required=Math.max(25,monthly*(months+1));
 return {monthly,months,required,shortfall:Math.max(0,required-f.supply)};
}
export function orderFleet(s,owner,id,kind,target){
 const f=fleet(s,id);
 if(!f||f.owner!==owner||f.order?.armyId||f.reserve||f.mobilizing||!['patrol','escort','screen','intercept','pursue','blockade','raid','return','recon','supply','freight'].includes(kind))return {ok:false,reason:'fleet'};
 let targetZone=target,targetPort=null,cargo=0,reportId=null;
 const convoy=kind==='screen'?troopConvoys(s,owner).find(c=>c.id===target):null;
 if(kind==='screen'&&!convoy)return {ok:false,reason:'convoy'};
 if(kind==='pursue'){
  const sighting=reportedHostileFleets(s,owner).find(report=>report.id===target&&pursuitWindow(s,report)>0);
  if(!sighting)return {ok:false,reason:'intelligence'};
  targetZone=sighting.zone;reportId=sighting.id;
 }
 if(['return','blockade','supply'].includes(kind)){
  const r=s.regions.find(x=>x.id===target&&x.port);
  if(!r||kind==='return'&&r.owner!==owner||kind==='blockade'&&!atWar(s,owner,r.owner)||kind==='supply'&&r.owner!==owner)return {ok:false,reason:'port'};
  if(kind==='blockade'&&!blockadePower(f))return {ok:false,reason:'warships'};
  targetPort=target;targetZone=portZone(target);
 }
 if(kind==='supply'){
  const origin=s.regions.find(r=>r.id===f.port&&r.owner===owner);
  if(!origin||origin.id===target||f.order)return {ok:false,reason:'departure'};
  const capacity=(f.ships.merchant||0)*4+(f.ships.transport||0)*3;
  const stored=s.naval.provisions?.[target],space=24-(stored?.owner===owner?stored.food:0);
  cargo=Math.min(12,capacity,Math.max(0,Math.floor(s.factions[owner].food)),space);
  if(cargo<4)return {ok:false,reason:'cargo'};
 }
 if(kind==='escort'||kind==='raid'){
  const route=s.naval.routes.find(x=>x.id===target);
  if(!route)return {ok:false,reason:'route'};
  if(kind==='raid'&&!hostileTradeRoute(s,owner,route))return {ok:false,reason:'war'};
  targetZone=kind==='raid'&&routeZones(route).includes(f.zone)?f.zone:portZone(route.from);
 }
 if(kind==='freight'){
  const route=s.naval.routes.find(r=>r.id===target);
  if(!route||!freightRouteOpen(s,owner,route))return {ok:false,reason:'contract'};
  if(!(f.ships.merchant||0)||f.sailors<SHIPS.merchant.crew||f.order)return {ok:false,reason:'merchant'};
  targetPort=route.from;targetZone=portZone(route.from);
  if(f.zone===targetZone&&(!f.port||f.port===targetPort))return {ok:false,reason:'departure'};
 }
 const path=convoy?screenRoute(f,convoy):seaRoute(f.zone,targetZone);
 if(!path)return {ok:false,reason:'sea'};
 if(!ships(f)||f.hull<=0||kind!=='return'&&(f.supply<15||f.hull<25))return {ok:false,reason:'condition'};
 if(kind==='freight'&&freightSupplyPlan(s,f,path).shortfall>0)return {ok:false,reason:'condition'};
 if(['patrol','escort','screen','raid'].includes(kind)&&!blockadePower(f))return {ok:false,reason:'operational-warships'};
 const returning=kind==='return'?f.order?.cargo||0:0;
 if(f.order?.kind==='supply'&&kind!=='return')report(s,{kind:'supply-loss',owner,port:f.order.targetPort,cargo:f.order.cargo,reason:'cancelled'});
 if(kind==='supply')s.factions[owner].food-=cargo;
 const originPort=kind==='supply'?f.port:null;
 f.port=null;f.order={kind:kind==='pursue'?'intercept':kind,target:reportId?targetZone:target,targetPort,path,...(convoy?{protecting:convoy.order.armyId}:{}),...(reportId?{reportId}:{}),...(cargo?{cargo,originPort}:{}),...(returning?{cargo:returning}: {})};
 return {ok:true,months:Math.max(1,Math.ceil(path.length/fleetSpeed(f))),...(cargo?{cargo}: {})};
}
function freightRouteOpen(s,owner,route){
 const from=s.regions.find(r=>r.id===route.from),to=s.regions.find(r=>r.id===route.to);
 if(!from?.port||!to?.port||![from.owner,to.owner].includes(owner))return false;
 if(route.pausedBy?.includes(from.owner)||route.pausedBy?.includes(to.owner)||atWar(s,from.owner,to.owner))return false;
 return from.owner===to.owner||(s.relations?.[[from.owner,to.owner].sort().join(':')]??0)>-40;
}
// Food landed at a port can be carted a few friendly land links inland. A
// hostile occupation breaks the chain, and each field army draws from only
// its nearest stocked port so overlapping routes do not double-charge it.
function inlandSupplyReach(s,owner,port,maxLinks=3){
 const owned=new Set(s.regions.filter(r=>r.owner===owner).map(r=>r.id)),distance=new Map([[port,0]]),queue=[port];
 while(queue.length){const id=queue.shift(),steps=distance.get(id);if(steps>=maxLinks)continue;
  for(const [from,to,kind] of GRAND_ROUTES){if(kind==='sea')continue;const next=from===id?to:to===id?from:null;if(!next||!owned.has(next)||distance.has(next))continue;distance.set(next,steps+1);queue.push(next)}
 }
 return distance;
}
function wagonRoute(s,owner,from,to){
 const owned=new Set(s.regions.filter(r=>r.owner===owner).map(r=>r.id));
 if(!owned.has(from)||!owned.has(to))return null;
 const previous=new Map([[from,null]]),queue=[from];
 while(queue.length&&!previous.has(to)){
  const id=queue.shift();
  for(const [a,b,kind] of GRAND_ROUTES){
   if(kind==='sea')continue;
   const next=a===id?b:b===id?a:null;
   if(next&&owned.has(next)&&!previous.has(next)){previous.set(next,id);queue.push(next)}
  }
 }
 if(!previous.has(to))return null;
 const path=[];for(let id=to;id!==from;id=previous.get(id))path.unshift(id);
 return path;
}
export function wagonSupplyPlan(s,owner,port,to){
 initializeNaval(s);
 const origin=s.regions.find(r=>r.id===port),target=s.regions.find(r=>r.id===to),store=s.naval?.provisions?.[port];
 if(!origin?.port||origin.owner!==owner||target?.owner!==owner)return {ok:false,reason:'owner'};
 if(!s.armies.some(a=>a.owner===owner&&a.region===to&&a.men>=1200))return {ok:false,reason:'army'};
 const path=wagonRoute(s,owner,port,to);
 if(!path||path.length<4||path.length>8)return {ok:false,reason:'route'};
 if(s.naval.wagons.some(w=>w.owner===owner&&w.to===to))return {ok:false,reason:'pending'};
 const existing=s.naval.inlandProvisions[to],space=12-(existing?.owner===owner?existing.food:0);
 const cargo=Math.min(8,store?.owner===owner?store.food:0,space),months=Math.ceil(path.length/2),cost=4+months;
 if(cargo<months+2)return {ok:false,reason:'stock'};
 if(s.factions[owner]?.treasury<cost)return {ok:false,reason:'treasury'};
 return {ok:true,path,cargo,months,cost,expectedDelivery:cargo-months};
}
export function dispatchWagonSupply(s,owner,port,to){
 const plan=wagonSupplyPlan(s,owner,port,to);if(!plan.ok)return plan;
 s.factions[owner].treasury-=plan.cost;
 s.naval.provisions[port].food-=plan.cargo;
 if(!s.naval.provisions[port].food)delete s.naval.provisions[port];
 s.naval.wagons.push({owner,from:port,to,path:plan.path,index:0,food:plan.cargo,loaded:plan.cargo,year:s.year,month:s.month});
 return {ok:true,cost:plan.cost,cargo:plan.cargo,months:plan.months,expectedDelivery:plan.expectedDelivery};
}
function advanceWagons(s,log){
 for(const wagon of [...s.naval.wagons]){
  let blocked=false;
  for(let step=0;step<2&&wagon.index<wagon.path.length;step++){
   if(s.regions.find(r=>r.id===wagon.path[wagon.index])?.owner!==wagon.owner){blocked=true;break}
   wagon.index++;
  }
  if(blocked){
   s.naval.wagons.splice(s.naval.wagons.indexOf(wagon),1);
   report(s,{kind:'wagon-loss',owner:wagon.owner,port:wagon.from,to:wagon.to,cargo:wagon.food,reason:'route occupied'});
   if(wagon.owner===s.player)log(s,'An inland supply column was lost when its route was cut.','陆路粮车路线被截断，余粮损失。');
   continue;
  }
  wagon.food=Math.max(0,wagon.food-1);
  if(wagon.index<wagon.path.length)continue;
  s.naval.wagons.splice(s.naval.wagons.indexOf(wagon),1);
  const store=s.naval.inlandProvisions[wagon.to];
  s.naval.inlandProvisions[wagon.to]={owner:wagon.owner,food:Math.min(12,(store?.owner===wagon.owner?store.food:0)+wagon.food)};
  report(s,{kind:'wagon-delivery',owner:wagon.owner,port:wagon.from,to:wagon.to,cargo:wagon.food,lost:wagon.loaded-wagon.food});
  if(wagon.owner===s.player)log(s,`Wagons delivered ${wagon.food} food to the inland army; ${wagon.loaded-wagon.food} was used on the road.`,`粮车向内陆军队交付${wagon.food}份粮；途中消耗${wagon.loaded-wagon.food}份。`);
 }
}
function consumeMaritimeProvisions(s){
 const reaches=new Map(),demand=new Map();
 for(const [port,store] of Object.entries(s.naval.provisions||{}))if(store.food>0&&s.regions.some(r=>r.id===port&&r.owner===store.owner))reaches.set(`p:${port}`,{owner:store.owner,distance:inlandSupplyReach(s,store.owner,port),store});
 for(const [id,store] of Object.entries(s.naval.inlandProvisions||{}))if(store.food>0&&s.regions.some(r=>r.id===id&&r.owner===store.owner))reaches.set(`i:${id}`,{owner:store.owner,distance:inlandSupplyReach(s,store.owner,id,1),store});
 for(const army of s.armies.filter(a=>a.men>0)){
  const key=[...reaches].filter(([,store])=>store.owner===army.owner&&store.distance.has(army.region)).sort(([a,first],[b,second])=>first.distance.get(army.region)-second.distance.get(army.region)||a.localeCompare(b))[0]?.[0];
  if(key)demand.set(key,(demand.get(key)||0)+army.men);
 }
 for(const [kind,inventory] of [['p',s.naval.provisions],['i',s.naval.inlandProvisions]])for(const [id,store] of Object.entries(inventory)){
  if(s.regions.find(r=>r.id===id)?.owner!==store.owner){delete inventory[id];continue}
  store.food=Math.max(0,store.food-1-Math.min(3,Math.floor((demand.get(`${kind}:${id}`)||0)/4000)));
  if(!store.food)delete inventory[id];
 }
}
function finishMaritimeSupply(s,log){
 for(const f of s.naval.fleets){
  const order=f.order;if(order?.kind!=='supply'||order.path.length)continue;
  const target=s.regions.find(r=>r.id===order.targetPort),cargo=order.cargo||0,carryingCapacity=(f.ships.transport||0)*3+(f.ships.merchant||0)*4;
  if(target?.owner!==f.owner||!cargo||f.hull<20||!carryingCapacity){
   report(s,{kind:'supply-loss',owner:f.owner,port:order.targetPort,cargo,reason:target?.owner!==f.owner?'port captured':'fleet disabled'});
   if(f.owner===s.player)log(s,'A maritime supply shipment was lost.','一批海运军需损失。');
   f.order=null;continue;
  }
  const blockaded=isPortBlockaded(s,target.id);
  if(blockaded){if(!order.blocked){order.blocked=true;report(s,{kind:'supply-blocked',owner:f.owner,port:target.id,cargo});if(f.owner===s.player)log(s,'A blockade kept supply ships outside the harbor.','封锁迫使补给舰停在港外。')}continue}
  const current=s.naval.provisions[target.id],stored=current?.owner===f.owner?current.food:0,carried=Math.min(cargo,carryingCapacity),delivered=Math.min(carried,Math.max(0,24-stored));
  if(carried<cargo)report(s,{kind:'supply-loss',owner:f.owner,port:target.id,cargo:cargo-carried,reason:'carrier lost'});
  s.naval.provisions[target.id]={owner:f.owner,food:stored+delivered};
  s.factions[f.owner].food=Math.min(s.factions[f.owner].foodCapacity||100,s.factions[f.owner].food+carried-delivered);
  f.port=target.id;f.zone=portZone(target.id);f.order=null;
  report(s,{kind:'supply-delivery',owner:f.owner,port:target.id,cargo:delivered,fleetId:f.id});
  if(f.owner===s.player)log(s,`Supply ships delivered ${delivered} food to ${target.name[0]}.`,`补给舰向${target.name[1]}运抵${delivered}份粮食。`);
 }
}
export function commitArmyTransport(s,unit,from,to){const f=convoyAt(s,unit.owner,from.id,unit.men,to),path=f&&seaRoute(f.zone,portZone(to.id));if(!f||!to.port||!path)return {ok:false,reason:'vessels'};
 // Two ports can share one broad sea zone. The crossing still spends a naval
 // phase offshore, where a hostile fleet can intercept the transport.
 const voyage=path.length?path:[portZone(to.id)];
 f.port=null;f.order={kind:'transport',target:to.id,targetPort:to.id,path:voyage,armyId:unit.id,departed:false};return {ok:true,fleetId:f.id,months:Math.max(1,voyage.length)}
}
// A troop voyage occupies its ships until the army actually disembarks or
// fights. Reaching the destination sea zone does not grant hostile harbor use.
export function finishArmyTransport(s,unit,{defeated=false}={}){
 const movement=unit?.move;
 if(!movement?.sea||!movement.transportFleetId||movement.returning)return;
 const convoy=s.naval?.fleets.find(f=>f.id===movement.transportFleetId);
 if(!convoy||convoy.owner!==unit.owner||convoy.order?.kind!=='transport'||convoy.order.armyId!==unit.id)return;
 const destination=s.regions.find(r=>r.id===movement.to);
 if(destination?.owner===convoy.owner&&destination.port&&convoy.zone===portZone(destination.id)){
  convoy.port=destination.id;convoy.order=null;releaseScreens(s,convoy.id);
  if(s.grandMap&&convoy.owner!==s.player&&!movement.path?.length&&
     s.factions[convoy.owner].treasury+nationalBudget(s,convoy.owner).projectedNet<0)
   reserveFleet(s,convoy.owner,convoy.id);
  return;
 }
 const home=nearestFriendlyPort(s,convoy,unit.region,true);
 convoy.port=null;
 if(defeated&&unit.men>0){
  // Survivors of a failed amphibious assault cannot receive land orders
  // until their actual ships carry them back to a friendly harbor.
  Object.assign(movement,{to:home?.port||null,remaining:0,path:[],final:home?.port||null,transportReady:false,returning:true});
  convoy.order={kind:'return',target:home?.port||null,targetPort:home?.port||null,path:home?.path||[],armyId:unit.id};
 }else {releaseScreens(s,convoy.id);convoy.order=home?{kind:'return',target:home.port,targetPort:home.port,path:home.path}:null;}
}
// Older saves could free a convoy as soon as it entered an enemy harbor,
// while the army was still at sea. Reattach those ships on import.
export function reconcileActiveTransports(s){
 for(const unit of s.armies){
  const movement=unit.move;
  if(!movement?.sea||!movement.transportFleetId||movement.returning||!movement.transportReady)continue;
  const convoy=s.naval?.fleets.find(f=>f.id===movement.transportFleetId&&f.owner===unit.owner);
  if(!convoy){unit.move=null;unit.attackIntel=null;continue}
  const destination=s.regions.find(r=>r.id===movement.to),zone=destination&&portZone(destination.id);
  if(!zone){unit.move=null;unit.attackIntel=null;continue}
  const path=seaRoute(convoy.zone,zone);
  if(!path){unit.move=null;unit.attackIntel=null;continue}
  const arrived=path.length===0&&!(destination.owner===convoy.owner&&convoy.port!==destination.id&&isPortBlockaded(s,destination.id));
  convoy.order={kind:'transport',target:destination.id,targetPort:destination.id,path,armyId:unit.id,departed:true,...(arrived?{arrived:true}:{})};
  convoy.port=arrived&&destination.owner===convoy.owner?destination.id:null;
  if(!arrived){movement.transportReady=false;movement.remaining=0}
 }
}
export function cancelArmyTransport(s,unit){
 const movement=unit?.move,convoy=s.naval?.fleets.find(f=>f.id===movement?.transportFleetId),origin=s.regions.find(r=>r.id===unit?.region);
 if(!movement?.transportFleetId)return {ok:true};
 // A boarded army cannot appear back at its departure port once the ship has sailed.
 if(!origin?.port||!convoy||convoy.owner!==unit.owner||convoy.order?.kind!=='transport'||convoy.order.armyId!==unit.id||convoy.order.departed!==false||movement.transportReady||convoy.zone!==portZone(origin.id))return {ok:false,reason:'departed'};
 convoy.order=null;convoy.port=origin.id;releaseScreens(s,convoy.id);
 return {ok:true};
}
// Missing, future or impossible dates are never actionable reports.
export function maritimeReportAge(s,report){
 const age=campaignMonthsBetween(report?.year,report?.month,s.year,s.month);
 return age==null||age<0?Infinity:age;
}
export function pursuitWindow(s,report){return Math.max(0,2-maritimeReportAge(s,report))}
function recentFleetReports(s,owner){initializeNaval(s);return Object.entries(s.naval.intel[owner]||{}).filter(([,report])=>{const age=maritimeReportAge(s,report);return age>=0&&age<=4}).map(([id,report])=>({...report,id}))}
export function reportedHostileFleets(s,owner){return recentFleetReports(s,owner).filter(report=>atWar(s,owner,report.owner))}
export function reportedNonHostileFleets(s,owner){return recentFleetReports(s,owner).filter(report=>report.owner!==owner&&!atWar(s,owner,report.owner))}
const reportedWarshipUpper=report=>validFleetBand(report.warshipRange)?report.warshipRange[1]:validFleetBand(report.range)?report.range[1]:undefined;
// Count distinct hostile contacts seen together. Never add sightings from
// different months or sea zones, or consult the live destination fleets.
export function validFleetBand(range){
 return Array.isArray(range)&&range.length===2&&range.every(v=>Number.isSafeInteger(v)&&v>=0)&&range[1]>range[0];
}
function addBand(sum,band){
 return sum&&validFleetBand(band)?[sum[0]+band[0],sum[1]+band[1]]:null;
}
// The same observation groups drive fleet decisions and route warnings.
// Unknown composition may justify caution but is never displayed as warships.
export function reportedSeaRisk(s,owner,maxAge=4){
 const reports=reportedHostileFleets(s,owner).filter(r=>maritimeReportAge(s,r)<=maxAge);
 const groups=new Map(),peak=new Map();
 for(const r of reports){
  const age=maritimeReportAge(s,r),key=r.zone+':'+age;
  const group=groups.get(key)||{zone:r.zone,year:r.year,month:r.month,age,count:0,range:[0,0],warshipRange:[0,0],upper:0,confidence:'high'};
  group.count++;
  group.range=addBand(group.range,r.range);
  group.warshipRange=addBand(group.warshipRange,r.warshipRange);
  if(!['high','medium'].includes(r.confidence))group.confidence='low';
  else if(r.confidence==='medium'&&group.confidence==='high')group.confidence='medium';
  groups.set(key,group);
  const upper=reportedWarshipUpper(r);
  if(!Number.isFinite(upper)||upper<0)continue;
  group.upper+=upper;
  peak.set(r.zone,Math.max(peak.get(r.zone)||0,group.upper));
 }
 return {reports,groups:[...groups.values()],at:zone=>peak.get(zone)||0,exceeds:(zones,strength)=>
  [...zones].some(zone=>(peak.get(zone)||0)>strength*1.5)};
}
export function reportedTransportDanger(s,unit,destination){
 const convoy=convoyAt(s,unit.owner,unit.region,unit.men,destination),path=convoy&&seaRoute(convoy.zone,portZone(destination.id));
 if(!path)return false;
 const zones=new Set([convoy.zone,...path]),escortStrength=warshipCount(convoy);
 return reportedSeaRisk(s,unit.owner).exceeds(zones,escortStrength);
}
// Nest the trained bands inside the ordinary bands. A second observation
// of an unchanged fleet cannot reveal the count by intersecting offsets.
function sightingBand(count,precise,includeZero=false){
 const width=precise?3:6;
 const start=Math.floor(Math.max(0,count-1)/width)*width;
 return [includeZero&&start===0?0:start+1,start+width];
}
function observe(s,observer,seen,source){
 if(observer===seen.owner)return;
 s.naval.intel[observer]||={};
 const trained=source==='recon'&&(activeEffects(s,observer).navalIntel||navalJobEffect(s,observer,'intelligence'));
 s.naval.intel[observer][seen.id]={
  owner:seen.owner,zone:seen.zone,year:s.year,month:s.month,source,
  range:sightingBand(ships(seen),trained),
  warshipRange:sightingBand(warshipCount(seen),trained||source==='harbor',true),
  confidence:source==='recon'?(trained?'high':'medium'):'low'
 };
}
function normalizeNavalReportIds(naval){
 const reports=naval.reports;
 const greatest=reports.reduce((max,entry)=>{const match=/^naval-r(\d+)$/.exec(entry?.id||'');return match?Math.max(max,Number(match[1])||0):max},0);
 naval.nextReport=Math.max(Number.isSafeInteger(naval.nextReport)&&naval.nextReport>0?naval.nextReport:1,greatest+1);
 const seen=new Set();
 for(const entry of reports){
  if(!entry||typeof entry!=='object')continue;
  if(typeof entry.id!=='string'||seen.has(entry.id)){
   do{entry.id=`naval-r${naval.nextReport++}`}while(seen.has(entry.id));
  }
  seen.add(entry.id);
 }
}
const report=(s,entry)=>{
 const item={year:s.year,month:s.month,...entry,id:'naval-r'+s.naval.nextReport};
 recordNavalEntry(s,item);
 s.naval.nextReport++;
 s.naval.reports.unshift(item);
 s.naval.reports.length=Math.min(s.naval.reports.length,80);
};
const encounterKey=(a,b)=>a<b?`${a}:${b}`:`${b}:${a}`;
function resolveReconOrder(s,f,avoided,log){
 const contacts=s.naval.fleets.filter(other=>other.id!==f.id&&other.owner!==f.owner&&other.zone===f.zone&&ships(other)&&other.hull>0);
 const light=f.ships.light||0,trained=!!(activeEffects(s,f.owner).navalIntel||navalJobEffect(s,f.owner,'intelligence'));
 let confirmed=0,nonHostile=0;
 for(const other of contacts){
  const detection=Math.min(.9,Math.max(.1,.35+light*.12+(trained?.15:0)+(other.order?.kind==='blockade'?.15:0)-(other.reserve?.15:0)));
  if(rng(s)<detection){observe(s,f.owner,other,'recon');if(atWar(s,f.owner,other.owner))confirmed++;else nonHostile++}
  const enemyDetection=Math.min(.9,.35+(other.ships.light||0)*.1+(other.order?.kind==='intercept'?.2:0));
  if(rng(s)<enemyDetection)observe(s,other.owner,f,'sighting');
  const evade=Math.min(.85,Math.max(.05,.35+(fleetSpeed(f)-fleetSpeed(other))*.14+light*.08+(other.reserve?.2:0)-(other.order?.kind==='intercept'?.2:0)));
  if(rng(s)<evade)avoided.add(encounterKey(f.id,other.id));
 }
 if(f.owner===s.player)log(s,confirmed?'Naval scouts reported a dated, approximate hostile sighting. The fleet remains at sea.':nonHostile?'Naval scouts sighted a non-hostile fleet. Its dated report is in Naval Intelligence; the fleet remains at sea.':'Naval scouts found no confirmed fleet; enemies may still be present. The fleet remains at sea.',confirmed?'海军斥候传回注明日期的敌舰概略目击报告。舰队仍在海上。':nonHostile?'海军斥候目击非交战舰队；注明日期的报告已列入海军情报，舰队仍在海上。':'海军斥候未能确认敌舰；敌人仍可能在附近。舰队仍在海上。');
}
const combatPower=(s,f,bonus=activeEffects(s,f.owner).navalPower||0)=>{const commander=s.world?.characters?.[f.commanderId],skill=commander?navalSkill(commander,'commander'):0,fullCrew=Object.entries(f.ships).reduce((n,[k,v])=>n+(SHIPS[k]?.crew||0)*v,0),crewFactor=fullCrew?Math.max(0,Math.min(1,f.sailors/fullCrew)):0,coastalFort=s.regions.find(r=>r.id===f.port&&r.owner===f.owner)?.buildings?.includes('coastal-fort')?4:0;return (Object.entries(f.ships).reduce((n,[k,v])=>n+(SHIPS[k]?.power||0)*v,0)+coastalFort)*(0.5+f.morale/180+f.experience/300+f.hull/400+f.supply/500+skill/200)*crewFactor*(f.reserve?.4:1)*(1+bonus)};
function battleScreenSpeed(f){const armed=Object.entries(f.ships).filter(([type,count])=>count>0&&['light','trireme','quadrireme','quinquereme'].includes(type));const count=armed.reduce((sum,[,n])=>sum+n,0);return count?armed.reduce((sum,[type,n])=>sum+SHIPS[type].speed*n,0)/count:1}
function maneuverFactor(own,opponent,tactic){const weight=tactic==='ramming'?.08:tactic==='formation'?.035:.05;return Math.max(.88,Math.min(1.12,1+(battleScreenSpeed(own)-battleScreenSpeed(opponent))*weight))}
function exposedShipType(target,attackerTactic='formation',defenderTactic='formation'){
 const warships=['light','trireme','quadrireme','quinquereme'].filter(type=>(target.ships[type]||0)>0),slow=['transport','merchant'].filter(type=>(target.ships[type]||0)>0);
 const warshipCount=warships.reduce((sum,type)=>sum+target.ships[type],0),slowCount=slow.reduce((sum,type)=>sum+target.ships[type],0);
 // A formed warship screen protects cargo. Boarding can reach slow hulls when
 // the defender breaks formation and has more vulnerable hulls than escorts.
 if(attackerTactic==='boarding'&&defenderTactic!=='formation'&&slowCount>warshipCount)return slow[0];
 return warships[0]||slow[0]||null;
}
function damageFleet(s,target,amount,attackerTactic='formation',defenderTactic='formation'){if(amount<=0)return {sunk:0,type:null,sailors:0};const before=ships(target),beforeTypes={...target.ships},crew=target.sailors;target.hull=Math.max(0,target.hull-amount);target.sailors=Math.max(0,target.sailors-Math.round(amount*6));target.morale=moraleAfterLoss(target.morale,Math.ceil(amount/3),5);let type=null,sunk=0;if(target.hull<45&&before>0){type=exposedShipType(target,attackerTactic,defenderTactic);if(type)target.ships[type]--;sunk=type?1:0}if(target.hull===0||ships(target)===0){sunk=before;type=null;target.hull=0;target.ships={};if(target.order?.kind==='supply')report(s,{kind:'supply-loss',owner:target.owner,port:target.order.targetPort,cargo:target.order.cargo||0,reason:'fleet sunk'});target.order=null}const byType={};for(const [ship,count] of Object.entries(beforeTypes)){const lost=count-(target.ships[ship]||0);if(lost>0)byType[ship]=lost}return {sunk,type,sailors:crew-target.sailors,...(sunk?{byType}:{})}}
function finalizeDestroyedFleet(s,f,log){
 if(ships(f)||s.naval.voyages.some(v=>v.fleetId===f.id&&v.vesselOwner===f.owner))return;
 const id=f.commanderId,person=s.world?.characters?.[id];
 if(id&&person?.alive&&!person.missing){
  const origin=s.regions.filter(r=>r.owner===f.owner&&r.port).map(r=>({id:r.id,distance:seaRoute(f.zone,portZone(r.id))?.length??Infinity})).sort((a,b)=>a.distance-b.distance)[0]?.id||s.regions.find(r=>r.owner===f.owner)?.id||s.regions[0]?.id||null;
  person.location=null;person.missing={origin,remaining:3,year:s.year,month:s.month};
  if(f.owner===s.player)log(s,'The fleet was lost; its commander is missing.','舰队全灭，舰长失联。');
 }
 f.commanderId=null;f.pendingCommanderId=null;f.pendingMonths=0;
}
function disruptTransport(s,f,armyId,{defeated=false,hullDamage=0,sailorLoss=0,originalSailors=0}={}){
 const army=s.armies.find(x=>x.id===armyId);if(!army||!army.move?.sea)return null;
 const capacityLost=fleetCapacity(f,s)<army.men;
 if(!capacityLost&&!defeated)return null;
 const before=army.men,origin=s.regions.find(r=>r.id===army.region&&r.owner===f.owner&&r.port);
 const lossRate=capacityLost?(f.hull===0?.55:.28):Math.min(.18,.03+hullDamage*.0015+sailorLoss/Math.max(1,originalSailors)*.04);
 army.men=Math.max(0,Math.min(Math.round(before*(1-lossRate)),fleetCapacity(f,s)));
 army.morale=moraleAfterLoss(army.morale,(capacityLost?20:12),10);
 const home=ships(f)>0?nearestFriendlyPort(s,f,origin?.id,true):null;
 if(!army.men){army.move=null;f.order=null;return {armyId:army.id,owner:army.owner,casualties:before,reason:'lost',origin:origin?.id||null}}
 // The army remains embarked and unavailable until its surviving ships dock.
 army.move={...army.move,to:home?.port||null,remaining:0,path:[],final:home?.port||null,transportReady:false,returning:true};
 f.order={kind:'return',target:home?.port||null,targetPort:home?.port||null,path:home?.path||[],armyId:army.id};
 return {armyId:army.id,owner:army.owner,casualties:before-army.men,reason:capacityLost?'capacity':'defeat',origin:origin?.id||null,returnPort:home?.port||null,returning:true};
}
function completeTransportReturn(s,f,order,log){
 const army=s.armies.find(x=>x.id===order.armyId);
 if(!army?.move?.returning||army.move.transportFleetId!==f.id)return;
 army.region=order.targetPort;army.move=null;army.attackIntel=null;
 if(army.owner===s.player)log(s,`${army.name[0]} returned to port after its troop voyage was disrupted.`,`${army.name[1]}的运兵航程受阻后已返港。`);
}
function dockReturningFleet(s,f,order,log){
 const dock=s.regions.find(r=>r.id===order.targetPort&&r.owner===f.owner&&r.port);
 if(!dock||isPortBlockaded(s,dock.id))return false;
 f.port=dock.id;
 if(order.cargo){
  const budget=s.factions[f.owner];
  budget.food=Math.min(budget.foodCapacity||100,budget.food+order.cargo);
  report(s,{kind:'supply-return',owner:f.owner,port:dock.id,cargo:order.cargo});
 }
 if(order.armyId)completeTransportReturn(s,f,order,log);
 f.order=null;
 return true;
}
// A ship ordered back to its base may lose that port while at sea.
// Only compare reported threats on legs still to be sailed. The current
// zone is shared by every route and local docking adds no exposed leg.
function nearestFriendlyPort(s,f,preferred=null,allowBlocked=false){
 const options=s.regions.filter(r=>r.owner===f.owner&&r.port)
  .map(r=>({port:r.id,path:seaRoute(f.zone,portZone(r.id))}))
  .filter(r=>r.path).sort((a,b)=>Number(b.port===preferred)-Number(a.port===preferred)||a.path.length-b.path.length);
 const open=options.filter(r=>!isPortBlockaded(s,r.port));
 if(!open.length)return allowBlocked?options[0]||null:null;
 const nearest=open[0];
 if(f.owner===s.player||!nearest.path.length)return nearest;
 const danger=reportedSeaRisk(s,f.owner),escort=warshipCount(f);
 const safe=r=>!danger.exceeds(r.path,escort);
 if(safe(nearest))return nearest;
 const turns=r=>1+Math.ceil(r.path.length/fleetSpeed(f));
 const burn=fleetSupplyBurn(s,f);
 return open.find(r=>safe(r)&&(turns(r)<=turns(nearest)||f.supply>=burn*turns(r)))||nearest;
}
function withdrawDefeatedFleet(s,f){
 if(!ships(f)||f.hull<=0)return null;
 // A disrupted troop convoy already has a return order tied to its embarked army.
 if(f.order?.kind==='return')return f.order.targetPort?'returning':'offshore';
 const cargo=f.order?.cargo||0,home=nearestFriendlyPort(s,f);
 f.order={kind:'return',target:home?.port||null,targetPort:home?.port||null,path:home?.path||[],...(cargo?{cargo}:{})};
 return home?'returning':'offshore';
}
function rerouteCargoReturn(s,f){
 const order=f.order;
 if(order?.kind!=='return'||!order.cargo||s.regions.some(r=>r.id===order.targetPort&&r.owner===f.owner&&r.port))return;
 const home=nearestFriendlyPort(s,f);
 order.target=home?.port||null;order.targetPort=home?.port||null;order.path=home?.path||[];
}
function maritimeHazards(s,f,log){
 if(f.port||!ships(f))return;
 const elapsed=(s.year-(s.startYear??-49))*12+s.month-(s.startMonth??1);
 if(elapsed<12)return;
 if(rng(s)<.025){
  const armyId=f.order?.armyId,loss=5+Math.floor(rng(s)*9),damage=damageFleet(s,f,loss),disruption=disruptTransport(s,f,armyId);
  report(s,{kind:'storm',zone:f.zone,owner:f.owner,damage:loss,sailors:damage.sailors,...(disruption?{transportDisruptions:{[f.id]:disruption}}:{})});
  if(f.owner===s.player)log(s,disruption?'A storm disrupted the troop voyage; surviving ships are returning to port.':'A storm damaged the fleet and cost sailors.',disruption?'风暴打断运兵航程，幸存舰船正在返港。':'风暴损伤了舰队并造成水手伤亡。');
 }
 if(ships(f)&&f.morale<22&&f.order?.kind!=='return'&&rng(s)<.12){
  const armyId=f.order?.kind==='transport'?f.order.armyId:null,disruption=armyId?disruptTransport(s,f,armyId,{defeated:true}):null;
  const supplyOrder=f.order?.kind==='supply'?f.order:null,cargo=supplyOrder?.cargo||0;
  let home=null;
  if(supplyOrder){
   home=nearestFriendlyPort(s,f,supplyOrder.originPort);
   if(home)f.order={kind:'return',target:home.port,targetPort:home.port,path:home.path,cargo};
   else{f.order=null;report(s,{kind:'supply-loss',zone:f.zone,owner:f.owner,port:supplyOrder.targetPort,cargo,reason:'mutiny'});}
  }else if(!disruption)f.order=null;
  f.morale=moraleAfterLoss(f.morale,4,5);
  report(s,{kind:'mutiny',zone:f.zone,owner:f.owner,...(cargo?{cargo,returnPort:home?.port||null}:{}),...(disruption?{transportDisruptions:{[f.id]:disruption}}:{})});
  if(f.owner===s.player)log(s,disruption?'A naval mutiny forced the troop convoy to return to port.':cargo?(home?'A mutiny forced the supply fleet home with its food still aboard.':'A mutiny lost the supply cargo; no friendly harbor was reachable.'):'A naval mutiny interrupted fleet orders.',disruption?'海军哗变迫使运兵舰队返港。':cargo?(home?'哗变迫使补给舰返港，粮食仍在船上。':'哗变导致补给粮食损失；附近没有可抵达的友方港口。'):'海军哗变中断了舰队命令。');
 }
}
function battleTactic(s,f){
 // Recheck on contact after detachments, losses and old-save imports.
 if(!canUseBattleTactics(f))return 'formation';
 if(f.owner===s.player)return NAVAL_TACTICS[f.tactic]?f.tactic:'formation';
 if(f.order?.armyId||['escort','screen','transport','patrol'].includes(f.order?.kind))return 'formation';
 if(f.hull<40||f.order?.kind==='raid')return 'missile';
 if(f.order?.kind==='blockade')return 'boarding';
 return (f.ships.trireme||0)+(f.ships.quadrireme||0)+(f.ships.quinquereme||0)>1?'ramming':'formation';
}
function tacticPower(f,tactic){
 if(tactic==='ramming'){const warships=(f.ships.light||0)+(f.ships.trireme||0)+(f.ships.quadrireme||0)+(f.ships.quinquereme||0);return .9+.42*warships/Math.max(1,ships(f))}
 return {formation:1.04,boarding:1.03,missile:.94}[tactic]||1;
}
function battleDamage(opponentPower,ownPower,won,opponentTactic,ownTactic){
 if(opponentPower<=0)return 0;
 const outgoing={formation:1,ramming:1.2,boarding:.83,missile:.78}[opponentTactic]||1;
 const protection={formation:.9,ramming:1.1,boarding:1.1,missile:1}[ownTactic]||1;
 const exposure=opponentPower/(ownPower+opponentPower+1);
 // The engagement term also needs an effective fighting crew. Otherwise a
 // barely crewed hull still inflicts the old fixed four or fifteen damage.
 const engagement=(won?4:15)*Math.min(1,opponentPower/4);
 return Math.min(65,Math.max(0,Math.round((exposure*34+engagement)*outgoing*protection)));
}
function observedBattleLosses(loss){
 const sailors=Math.max(0,loss.sailors||0),sunk=Math.max(0,loss.sunk||0);
 const lower=3*Math.floor(sunk/3);
 return {ships:[lower,lower+2],sailors:[Math.max(0,Math.floor(Math.max(0,sailors*.6-15)/25)*25),Math.max(25,Math.ceil((sailors*1.4+15)/25)*25)]};
}
function adjustBattleSailors(f,loss,ownTactic,opponentTactic,opponentPower){
 if(ownTactic==='missile'){const spared=Math.round(loss.sailors*.25);f.sailors+=spared;loss.sailors-=spared}
 // Use the same engagement scale as hull damage. A token crew cannot
 // inflict a full boarding loss independently of its fighting strength.
 const extra=Math.round(((ownTactic==='boarding'?8:0)+(opponentTactic==='boarding'?12:0))*Math.min(1,opponentPower/4));
 if(extra){const taken=Math.min(f.sailors,extra);f.sailors-=taken;loss.sailors+=taken}
}
function captureNavalCommander(s,loser,winner){
 const id=loser.commanderId,person=s.world?.characters?.[id];
 if(!id||!person?.alive||person.missing||winner.hull<=0||!(loser.hull<35||ships(loser)===0)||rng(s)>=(ships(loser)===0?.65:.32))return null;
 person.location=null;person.missing={origin:loser.port||s.regions.find(r=>r.owner===loser.owner&&r.port)?.id||null,year:s.year,month:s.month,capturedBy:winner.owner,remaining:0};
 loser.commanderId=null;s.naval.captives.push({characterId:id,owner:loser.owner,holder:winner.owner,status:'held',year:s.year,month:s.month});
 return {characterId:id,owner:loser.owner,holder:winner.owner};
}
const battleSnapshot=(s,f,tactics)=>({
 ...(f.order?.kind==='screen'?{screenFor:f.order.target}:{}),
 experience:f.experience,
 commanderSkill:s.world?.characters?.[f.commanderId]?navalCommanderAptitude(s.world.characters[f.commanderId]):null,
 tacticPercent:Math.round(tacticPower(f,tactics[f.id])*100),
 owner:f.owner,policyPower:activeEffects(s,f.owner).navalPower||0,name:[...f.name],commanderId:f.commanderId,ships:{...f.ships},sailors:f.sailors,morale:f.morale,hull:f.hull,supply:f.supply,reserve:!!f.reserve,tactic:tactics[f.id],coastalFort:!!s.regions.find(r=>r.id===f.port&&r.owner===f.owner)?.buildings?.includes('coastal-fort')});
// Weather affects the first side only. Store both perspectives before fleets
// disperse so later changes of command or policy cannot rewrite the account.
function battleDecision(s,pa,pb,first,second){
 const weather=1+(rng(s)-.5)*.24,roll=(rng(s)-.5)*.24;
 const factors={
  [first]:{weather:Math.round(weather*100),chance:Math.round((1+roll)*100)},
  [second]:{weather:100,chance:Math.round((1-roll)*100)}
 };
 return {weather,firstWins:pa*weather*(1+roll)>=pb*(1-roll),factors};
}
export function resolveBattle(s,a,b,zone,log){
 const tactics={[a.id]:battleTactic(s,a),[b.id]:battleTactic(s,b)};
 const beforeA=battleSnapshot(s,a,tactics),beforeB=battleSnapshot(s,b,tactics),transported={[a.id]:a.order?.armyId,[b.id]:b.order?.armyId};
 const maneuver={[a.id]:maneuverFactor(a,b,tactics[a.id]),[b.id]:maneuverFactor(b,a,tactics[b.id])};
 const pa=combatPower(s,a,beforeA.policyPower)*tacticPower(a,tactics[a.id])*maneuver[a.id],pb=combatPower(s,b,beforeB.policyPower)*tacticPower(b,tactics[b.id])*maneuver[b.id];
 // Civilian hulls without any armed escort cannot damage another fleet or
 // manufacture a combat victory merely by sharing a sea zone.
 if(pa<=0&&pb<=0)return;
 const {weather,firstWins:attackerWins,factors}=battleDecision(s,pa,pb,a.owner,b.owner);
 const aLoss=damageFleet(s,a,battleDamage(pb,pa,attackerWins,tactics[b.id],tactics[a.id]),tactics[b.id],tactics[a.id]);
 const bLoss=damageFleet(s,b,battleDamage(pa,pb,!attackerWins,tactics[a.id],tactics[b.id]),tactics[a.id],tactics[b.id]);
 adjustBattleSailors(a,aLoss,tactics[a.id],tactics[b.id],pb);adjustBattleSailors(b,bLoss,tactics[b.id],tactics[a.id],pa);
 const victor=attackerWins?a:b,defeated=attackerWins?b:a,defeatedLoss=attackerWins?bLoss:aLoss;
 let captured=0;if(tactics[victor.id]==='boarding'&&victor.hull>0&&defeatedLoss.sunk>0&&defeatedLoss.type){victor.ships[defeatedLoss.type]=(victor.ships[defeatedLoss.type]||0)+1;defeatedLoss.byType[defeatedLoss.type]--;if(!defeatedLoss.byType[defeatedLoss.type])delete defeatedLoss.byType[defeatedLoss.type];defeatedLoss.sunk--;captured=1}
 const capturedCommander=tactics[victor.id]==='boarding'?captureNavalCommander(s,defeated,victor):null;
 if(capturedCommander&&(capturedCommander.owner===s.player||capturedCommander.holder===s.player))log(s,'A fleet commander was taken prisoner in a boarding action.','接舷战中一名舰长被俘。');
 a.experience=Math.min(100,a.experience+3);b.experience=Math.min(100,b.experience+3);
 const transportDisruptions={};
 for(const f of [a,b]){if(f.hull<12&&f.commanderId){const person=s.world?.characters?.[f.commanderId];if(person?.health==='healthy')person.health='wounded'}if(f.commanderId){const person=s.world?.characters?.[f.commanderId];if(person?.alive){const skill=navalSkill(person,'commander');person.navalSkills.commander=Math.min(100,skill+2)}}const loss=f===a?aLoss:bLoss,before=f===a?beforeA:beforeB;const disruption=disruptTransport(s,f,transported[f.id],{defeated:f===defeated,hullDamage:before.hull-f.hull,sailorLoss:loss.sailors,originalSailors:before.sailors});if(disruption)transportDisruptions[f.id]=disruption}
 const withdrawal=withdrawDefeatedFleet(s,defeated),withdrawals=withdrawal?{[defeated.id]:withdrawal}:{};
 report(s,{kind:'battle',zone,factors,participants:[a.id,b.id],snapshots:{[a.id]:beforeA,[b.id]:beforeB},winner:victor.owner,losses:{[a.id]:aLoss,[b.id]:bLoss},observedLosses:{[a.owner]:observedBattleLosses(bLoss),[b.owner]:observedBattleLosses(aLoss)},captured,capturedCommander,tactics,maneuver:{[a.id]:Math.round(maneuver[a.id]*100),[b.id]:Math.round(maneuver[b.id]*100)},weather:Math.round(weather*100),damage:{[a.id]:beforeA.hull-a.hull,[b.id]:beforeB.hull-b.hull},transportDisruptions,withdrawals});
 for(const owner of [a.owner,b.owner])observe(s,owner,owner===a.owner?b:a,'battle');
 finalizeDestroyedFleet(s,a,log);finalizeDestroyedFleet(s,b,log);
}
function resolveCoordinatedBattle(s,sideA,sideB,zone,log){
 const all=[...sideA,...sideB],tactics=Object.fromEntries(all.map(f=>[f.id,battleTactic(s,f)]));
 const snapshots=Object.fromEntries(all.map(f=>[f.id,battleSnapshot(s,f,tactics)]));
 const transported=Object.fromEntries(all.map(f=>[f.id,f.order?.armyId]));
 const maneuvers=Object.fromEntries(all.map(f=>[f.id,maneuverFactor(f,sideA.includes(f)?sideB[0]:sideA[0],tactics[f.id])]));
 const powers=Object.fromEntries(all.map(f=>[f.id,combatPower(s,f,snapshots[f.id].policyPower)*tacticPower(f,tactics[f.id])*maneuvers[f.id]]));
 const pa=sideA.reduce((n,f)=>n+powers[f.id],0),pb=sideB.reduce((n,f)=>n+powers[f.id],0);
 if(pa<=0&&pb<=0)return;
 const {weather,firstWins:aWins,factors}=battleDecision(s,pa,pb,sideA[0].owner,sideB[0].owner);
 const losses={};
 const damageSide=(side,opponentPower,ownPower,won,opponentTactic)=>{
  const total=battleDamage(opponentPower,ownPower,won,opponentTactic,tactics[side[0].id]);
  const weight=side.reduce((n,f)=>n+Math.max(0,powers[f.id]),0);let assigned=0;
  side.forEach((f,i)=>{
   const amount=i===side.length-1?total-assigned:Math.min(total-assigned,Math.round(total*Math.max(0,powers[f.id])/Math.max(1,weight)));
   assigned+=amount;
   const loss=damageFleet(s,f,amount,opponentTactic,tactics[f.id]);
   adjustBattleSailors(f,loss,tactics[f.id],opponentTactic,opponentPower);
   losses[f.id]=loss;
  });
 };
 damageSide(sideA,pb,pa,aWins,tactics[sideB[0].id]);
 damageSide(sideB,pa,pb,!aWins,tactics[sideA[0].id]);
 const winners=aWins?sideA:sideB,defeated=aWins?sideB:sideA,boarding=winners.find(f=>tactics[f.id]==='boarding'&&f.hull>0);
 let captured=0,capturedCommander=null;
 if(boarding){
  const prize=defeated.find(f=>losses[f.id].sunk>0&&losses[f.id].type);
  if(prize){const loss=losses[prize.id];boarding.ships[loss.type]=(boarding.ships[loss.type]||0)+1;loss.byType[loss.type]--;if(!loss.byType[loss.type])delete loss.byType[loss.type];loss.sunk--;captured=1}
  for(const loser of defeated){capturedCommander=captureNavalCommander(s,loser,boarding);if(capturedCommander)break}
 }
 if(capturedCommander&&(capturedCommander.owner===s.player||capturedCommander.holder===s.player))log(s,'A fleet commander was taken prisoner in a boarding action.','接舷战中一名舰长被俘。');
 const transportDisruptions={};
 for(const f of all){
  f.experience=Math.min(100,f.experience+3);
  if(f.hull<12&&f.commanderId){const person=s.world?.characters?.[f.commanderId];if(person?.health==='healthy')person.health='wounded'}
  if(f.commanderId){const person=s.world?.characters?.[f.commanderId];if(person?.alive){const skill=navalSkill(person,'commander');person.navalSkills.commander=Math.min(100,skill+2)}}
  const disruption=disruptTransport(s,f,transported[f.id],{defeated:defeated.includes(f),hullDamage:snapshots[f.id].hull-f.hull,sailorLoss:losses[f.id].sailors,originalSailors:snapshots[f.id].sailors});
  if(disruption)transportDisruptions[f.id]=disruption;
 }
 const sumLoss=side=>side.reduce((sum,f)=>({sunk:sum.sunk+(losses[f.id].sunk||0),sailors:sum.sailors+(losses[f.id].sailors||0)}),{sunk:0,sailors:0});
 const withdrawals=Object.fromEntries(defeated.map(f=>[f.id,withdrawDefeatedFleet(s,f)]).filter(([,status])=>status));
 report(s,{kind:'battle',zone,factors,participants:all.map(f=>f.id),snapshots,winner:winners[0].owner,losses,observedLosses:{[sideA[0].owner]:observedBattleLosses(sumLoss(sideB)),[sideB[0].owner]:observedBattleLosses(sumLoss(sideA))},captured,capturedCommander,tactics,maneuver:Object.fromEntries(all.map(f=>[f.id,Math.round(maneuvers[f.id]*100)])),weather:Math.round(weather*100),damage:Object.fromEntries(all.map(f=>[f.id,snapshots[f.id].hull-f.hull])),transportDisruptions,withdrawals,coordinated:true});
 for(const observer of sideA)for(const seen of sideB)observe(s,observer.owner,seen,'battle');
 for(const observer of sideB)for(const seen of sideA)observe(s,observer.owner,seen,'battle');
 for(const f of all)finalizeDestroyedFleet(s,f,log);
}
function resolvePirateClash(s,p,eligible,log){
 const lead=eligible[0],patrol=eligible.filter(f=>f.owner===lead.owner&&!f.port&&!f.reserve&&!f.mobilizing&&f.hull>0&&f.sailors>0);
 if(!patrol.length||p.ships<=0||p.pressure<24)return;
 const before={ships:p.ships,pressure:p.pressure},tactics=Object.fromEntries(patrol.map(f=>[f.id,battleTactic(s,f)]));
 const snapshots=Object.fromEntries(patrol.map(f=>[f.id,{name:[...f.name],owner:f.owner,ships:{...f.ships},sailors:f.sailors,hull:f.hull,morale:f.morale,tactic:tactics[f.id]}]));
 const powers=Object.fromEntries(patrol.map(f=>[f.id,combatPower(s,f)*tacticPower(f,tactics[f.id])]));
 const strength=patrol.reduce((sum,f)=>sum+powers[f.id],0);
 const piratePower=p.ships*2.8*(.7+p.pressure/100),weather=1+(rng(s)-.5)*.24,roll=(rng(s)-.5)*.24;
 const victory=strength*weather*(1+roll)>=piratePower*(1-roll);
 const losses={},damage={};
 const totalDamage=battleDamage(piratePower,strength,victory,'ramming','formation');let assigned=0;
 for(let i=0;i<patrol.length;i++){
  const f=patrol[i],share=i===patrol.length-1?totalDamage-assigned:Math.min(totalDamage-assigned,Math.round(totalDamage*powers[f.id]/Math.max(1,strength)));
  assigned+=share;const hull=f.hull,loss=damageFleet(s,f,share,'ramming',tactics[f.id]);adjustBattleSailors(f,loss,tactics[f.id],'ramming');
  losses[f.id]=loss;damage[f.id]=hull-f.hull;f.experience=Math.min(100,f.experience+2);
 }
 const sunk=victory?Math.min(p.ships,Math.max(1,Math.floor(strength/Math.max(1,piratePower)))):0;
 p.ships=Math.max(0,p.ships-sunk);p.wealth=Math.max(0,p.wealth-sunk);
 p.pressure=victory?Math.max(0,p.pressure-5*patrol.length-5*sunk):Math.min(70,p.pressure+3);
 const recovered=victory?pirateRecover(s,p,lead.owner):null;
 const casualties=Object.values(losses).reduce((sum,loss)=>sum+(loss.sailors||0),0);
 report(s,{kind:'pirate-clash',zone:p.zone,owner:lead.owner,participants:patrol.map(f=>f.id),snapshots,outcome:victory?'victory':'repelled',strengthBefore:before,losses,damage,sailors:casualties,pirateShipsLost:sunk,recovered,weather:Math.round(weather*100)});
 for(const f of patrol)finalizeDestroyedFleet(s,f,log);
 if(lead.owner===s.player)log(s,victory?(recovered?`Patrols defeated pirates and recovered ${recovered.amount} ${recovered.good}.`:'Patrols defeated pirate vessels.'): 'Patrols were repelled by pirates; sailors were lost.',victory?(recovered?`巡逻舰击败海盗，收回${recovered.amount}份${recovered.good}。`:'巡逻舰击败海盗船。'):'巡逻舰被海盗击退，水手有所伤亡。');
 if(p.pressure<8&&rng(s)<.3)p.zone=byId[p.zone].links[Math.floor(rng(s)*byId[p.zone].links.length)];
}
function advanceNavalCaptives(s,log){
 for(const captive of s.naval.captives){
  const person=s.world?.characters?.[captive.characterId];if(!person?.alive){captive.status='deceased';continue}
  if(captive.status==='held'&&!s.regions.some(r=>r.owner===captive.holder)){captive.status='returning';captive.remaining=0}
  if(captive.status==='held'&&captive.owner!==s.player&&s.factions[captive.owner]?.treasury>=30){ransomFleetCommander(s,captive.owner,captive.characterId);continue}
  if(captive.status!=='returning')continue;
  if(captive.remaining>0){captive.remaining--;if(captive.remaining>0)continue}
  captive.status='released';captive.releasedYear=s.year;captive.releasedMonth=s.month;delete person.missing;
  const home=s.regions.find(r=>r.owner===captive.owner&&r.port)||s.regions.find(r=>r.owner===captive.owner);person.location=home?.macro||null;
  if(captive.owner===s.player)log(s,'A captured fleet commander returned from captivity.','被俘舰长已获释归来。');
 }
}
export const routeZones=route=>{const from=portZone(route.from),to=portZone(route.to);return [from,...(seaRoute(from,to)||[])]};
const hostileTradeRoute=(s,owner,route)=>{const controllers=[route?.from,route?.to].map(id=>s.regions.find(r=>r.id===id)?.owner);return controllers.every(faction=>faction&&faction!==owner)&&controllers.some(faction=>atWar(s,owner,faction))};
function aiNavalCashflow(s,owner){
 return nationalBudget(s,owner).projectedNet;
}
function aiSupplyDestination(s,owner,f){
 if(!f.port||(f.ships.transport||0)*3+(f.ships.merchant||0)*4<4||s.factions[owner].food<10)return null;
 const destinations=s.regions.filter(r=>r.owner===owner&&r.port&&r.id!==f.port&&r.food<.6&&(s.naval.provisions?.[r.id]?.owner!==owner||(s.naval.provisions[r.id].food||0)<4));
 const knownThreats=reportedHostileFleets(s,owner).filter(report=>atWar(s,owner,report.owner));
 const alreadyServed=army=>{
  if(s.naval.wagons.some(w=>w.owner===owner&&w.to===army.region))return true;
  if(Object.entries(s.naval.inlandProvisions).some(([id,store])=>store.owner===owner&&store.food>0&&inlandSupplyReach(s,owner,id,1).has(army.region)))return true;
  if(s.naval.fleets.some(other=>other.owner===owner&&other.order?.kind==='supply'&&inlandSupplyReach(s,owner,other.order.targetPort,8).has(army.region)))return true;
  return Object.entries(s.naval.provisions).some(([id,store])=>{
   if(store.owner!==owner||store.food<4)return false;
   const links=inlandSupplyReach(s,owner,id,8).get(army.region);
   return links!=null&&(links<=3||wagonSupplyPlan(s,owner,id,army.region).ok);
  });
 };
 return destinations.map(r=>{
  const path=seaRoute(f.zone,portZone(r.id));if(!path)return null;
  const reach=inlandSupplyReach(s,owner,r.id,8);
  const nearby=s.armies.filter(a=>a.owner===owner&&a.men>=1200&&!a.move?.sea&&a.operationalSupply<.65&&reach.has(a.region)&&!alreadyServed(a));
  if(!nearby.length)return null;
  const shortage=Math.max(...nearby.map(a=>(.65-a.operationalSupply)*Math.max(.4,1-reach.get(a.region)*.15)));
  const zones=new Set([f.zone,...path]);
  const reportedRisk=knownThreats.reduce((risk,report)=>{
   if(!zones.has(report.zone))return risk;
   const age=Math.max(0,maritimeReportAge(s,report));
   const confidence={high:24,medium:18,low:12}[report.confidence]||12;
   return risk+(confidence+Math.min(12,(reportedWarshipUpper(report)||0)*2))*(1-age/5);
  },0);
  return {region:r,score:shortage*80+(0.6-r.food)*20-path.length*6-reportedRisk};
 }).filter(Boolean).sort((a,b)=>b.score-a.score)[0]?.region||null;
}
function aiWagonOrders(s,owner){
 const cashflow=aiNavalCashflow(s,owner);
 if(s.factions[owner].treasury<Math.max(40,28+3*Math.max(0,-cashflow)))return;
 const candidates=[];
 for(const [port,store] of Object.entries(s.naval.provisions)){
  if(store.owner!==owner||store.food<4)continue;
  for(const army of s.armies.filter(a=>a.owner===owner&&a.men>=1200&&a.operationalSupply<.65&&!a.move)){
   if((s.naval.inlandProvisions[army.region]?.food||0)>0)continue;
   const plan=wagonSupplyPlan(s,owner,port,army.region);
   if(plan.ok)candidates.push({port,to:army.region,plan,score:(.65-army.operationalSupply)*100-plan.months*8});
  }
 }
 const choice=candidates.sort((a,b)=>b.score-a.score||a.plan.months-b.plan.months||a.to.localeCompare(b.to))[0];
 if(choice)dispatchWagonSupply(s,owner,choice.port,choice.to);
}
function hostileSeaLanding(s,owner,origin){
 return GRAND_ROUTES.some(([from,to,kind])=>{if(kind!=='sea')return false;const other=from===origin?to:to===origin?from:null,target=s.regions.find(r=>r.id===other);return !!target?.port&&atWar(s,owner,target.owner)});
}
const LAND_APPROACHES=new Map();
for(const [from,to,kind] of GRAND_ROUTES)if(kind!=='sea'){
 if(!LAND_APPROACHES.has(from))LAND_APPROACHES.set(from,[]);
 if(!LAND_APPROACHES.has(to))LAND_APPROACHES.set(to,[]);
 LAND_APPROACHES.get(from).push(to);LAND_APPROACHES.get(to).push(from);
}
function shortLandApproach(s,owner,origin,destination,maxLegs=5){
 const owners=new Map(s.regions.map(r=>[r.id,r.owner])),seen=new Set([origin]),frontier=[[origin,0]];
 for(let i=0;i<frontier.length;i++){
  const [here,legs]=frontier[i];if(here===destination)return true;if(legs>=maxLegs)continue;
  for(const next of LAND_APPROACHES.get(here)||[]){
   if(seen.has(next)||owners.get(next)!==owner&&!atWar(s,owner,owners.get(next)))continue;
   seen.add(next);frontier.push([next,legs+1]);
  }
 }
 return false;
}
function ownedLandApproach(s,owner,origin,destination,maxLegs=8){
 const sites=new Map(s.regions.map(r=>[r.id,r])),seen=new Set([origin]),queue=[[origin,0]];
 for(let i=0;i<queue.length;i++){
  const [id,legs]=queue[i];if(id===destination)return true;if(legs>=maxLegs)continue;
  for(const next of LAND_APPROACHES.get(id)||[]){if(seen.has(next)||sites.get(next)?.owner!==owner)continue;seen.add(next);queue.push([next,legs+1])}
 }
 return false;
}
function friendlySeaRelayToWarFront(s,owner,origin,allowLeg=null){
 const sites=new Map(s.regions.map(r=>[r.id,r])),seen=new Set([origin]),queue=[[origin,0]];
 for(let i=0;i<queue.length;i++){
  const [id,legs]=queue[i];
  if(legs>0&&!ownedLandApproach(s,owner,origin,id,sites.size)&&(LAND_APPROACHES.get(id)||[]).some(next=>atWar(s,owner,sites.get(next)?.owner)))return true;
  if(legs>=3)continue;
  for(const [from,to,kind] of GRAND_ROUTES){
   if(kind!=='sea')continue;
   const next=from===id?to:to===id?from:null;
   if(!next||seen.has(next)||sites.get(next)?.owner!==owner||!sites.get(next)?.port)continue;
   if(allowLeg&&!allowLeg(id,next,legs+1))continue;
   seen.add(next);queue.push([next,legs+1]);
  }
 }
 return false;
}
function fundedRelay(s,owner,origin,routeSafe,refit=0){
 if(armyHasLandFront(s,owner,origin))return false;
 const cash=s.factions[owner].treasury;
 return friendlySeaRelayToWarFront(s,owner,origin,(from,to,legs)=>
  cash>=refit+24+8*legs&&routeSafe(portZone(from),portZone(to)));
}
function seaLiftNeedsNewShips(s,owner,origin){
 // A new hull takes months, and a distant dock adds a staging voyage. Do not
 // purchase it for a nearby enemy coast already reachable by the same army on land.
 return GRAND_ROUTES.some(([from,to,kind])=>{
  if(kind!=='sea')return false;
  const other=from===origin?to:to===origin?from:null,target=s.regions.find(r=>r.id===other);
  return !!target?.port&&atWar(s,owner,target.owner)&&!shortLandApproach(s,owner,origin,other);
 });
}
function transportAvailableAt(s,owner,port,men,except){
 return s.naval.fleets.some(other=>other.id!==except&&other.owner===owner&&!other.reserve&&!other.mobilizing&&
  !other.order?.armyId&&fleetCapacity(other,s)>=men&&transportCrewReady(other)&&other.hull>=40&&other.supply>=20&&
  (other.port===port||other.order?.kind==='return'&&other.order.targetPort===port));
}
function armyHasLandFront(s,owner,origin){
 const sites=new Map(s.regions.map(r=>[r.id,r.owner])),seen=new Set([origin]);
 for(const here of seen)for(const next of LAND_APPROACHES.get(here)||[]){
  if(atWar(s,owner,sites.get(next)))return true;
  if(sites.get(next)===owner)seen.add(next);
 }
 return false;
}
function fieldTransportCandidate(a,owner){
 return a.owner===owner&&!a.siege&&!a.reconPending&&!a.trainingRemaining&&
  a.aiGarrisonRegion!==a.region&&a.men>=1200;
}
// A convoy already guarding reachable freight must finish that assignment.
// On an empty route a patrol can collect a relief levy in its own sea zone.
function availableForRelief(s,f){
 if(!f.order)return true;
 if(f.order.armyId||f.order.cargo)return false;
 if(f.order.kind==='patrol')return !s.naval.pirates.some(p=>p.zone===f.zone&&p.pressure>=12);
 if(f.order.kind!=='escort')return false;
 const route=s.naval.routes.find(r=>r.id===f.order.target);
 if(!route||['piracy','raid'].includes(route.last?.reason))return false;
 const voyages=s.naval.voyages.filter(v=>v.routeId===route.id&&v.phase==='outbound'&&[v.buyer,v.seller].includes(f.owner));
 return voyages.length>0&&voyages.every(v=>v.path.length>0&&v.path.every((zone,i)=>{
  const path=seaRoute(f.zone,zone);
  return path&&path.length>(i+1)*fleetSpeed(f);
 }));
}
export function reliefSquadron(s,owner,origin,target,men){
 const zone=portZone(origin);
 if(!zone||portZone(target)!==zone||isPortBlockaded(s,origin)||isPortBlockaded(s,target))return;
 const danger=reportedSeaRisk(s,owner).at(zone);
 return s.naval.fleets.find(f=>f.owner===owner&&f.zone===zone&&!f.reserve&&!f.mobilizing&&
   fleetCapacity(f,s)>=men&&transportCrewReady(f)&&f.hull>=50&&f.supply>=40&&
   danger<=warshipCount(f)*1.5&&availableForRelief(s,f)&&
   !s.armies.some(a=>a.aiCoastalRelief?.fleetId===f.id)&&!s.naval.queues.some(q=>q.aiFleetId===f.id));
}
function neededAtHarbor(s,owner,f){
 if(!f.port||!readyLift(s,f,owner,f.port,1200))return false;
 if(s.armies.some(a=>a.owner===owner&&a.region===f.port&&!a.move&&a.aiCoastalRelief?.fleetId===f.id&&a.men<=fleetCapacity(f,s)))return true;
 const direct=hostileSeaLanding(s,owner,f.port);
 const relay=friendlySeaRelayToWarFront(s,owner,f.port);
 if(!direct&&!relay)return false;
 // Match at most one squadron per command, in the army planner's order.
 // An idle garrison cannot reserve the entire harbor's escort force.
 const units=s.armies.filter(a=>fieldTransportCandidate(a,owner)&&!a.move?.sea&&
  (a.region===f.port?!a.move:relay&&s.regions.find(r=>r.id===a.region)?.owner===owner&&ownedLandApproach(s,owner,a.region,f.port)))
  .sort((a,b)=>Number(b.region===f.port)-Number(a.region===f.port)||b.men-a.men);
 if(!units.length)return false;
 const taken=new Set(),risk=reportedSeaRisk(s,owner);
 const shores=GRAND_ROUTES.filter(([x,y,kind])=>kind==='sea'&&(x===f.port||y===f.port))
  .map(([x,y])=>s.regions.find(r=>r.id===(x===f.port?y:x)))
  .filter(r=>r?.port&&(atWar(s,owner,r.owner)||relay&&r.owner===owner));
 for(const unit of units){
  const lift=s.naval.fleets.find(other=>!taken.has(other.id)&&readyLift(s,other,owner,f.port,unit.men)&&shores.some(r=>{
   const path=seaRoute(other.zone,portZone(r.id));
   return path&&!risk.exceeds(new Set([other.zone,...path]),warshipCount(other));
  }));
  if(lift===f)return true;
  if(lift)taken.add(lift.id);
 }
 return false;
}
function stagingStores(s,f,path){
 // Sailing and the final docking phase each consume stores before landfall.
 const burn=fleetSupplyBurn(s,f);
 return 20+burn*(1+Math.ceil(path.length/fleetSpeed(f)));
}
function reviewPickup(s,f){
 const order=f.order;
 if(!order?.aiPickup||order.kind!=='return'||order.armyId||order.cargo||f.owner===s.player)return;
 if(aiTransportStagingPort(s,f.owner,f,order.targetPort)&&f.supply>=stagingStores(s,f,order.path))return;
 // Never cancel a troop or cargo return. This squadron is still empty.
 const home=nearestFriendlyPort(s,f);
 if(home)f.order={kind:'return',target:home.port,targetPort:home.port,path:home.path};
 else delete order.aiPickup;
}
// A field command cut off on every landward side can return across its
// own sea zone. Recompute the rendezvous after every land and naval phase.
// Only public ownership, friendly orders, blockades and dated reports enter.
// A pending probe can leave the last road exposed. Reserve money only,
// never issue a transport order until the road actually closes.
export function extractionReserve(s,owner){
 let reserve=0;
 for(const unit of s.armies){
  if(unit.owner!==owner||unit.move||unit.men>3000)continue;
  const a=unit.reconPending?.kind==='probe'?{...unit,reconPending:null}:unit;
  const plan=coastalExtraction(s,a,true);
  if(plan)reserve=Math.max(reserve,plan.cost);
 }
 return reserve;
}
export function coastalExtraction(s,a,forecast=false){
 if(!s.grandMap||!s.naval||a.owner===s.player||a.owner==='rebels'||a.move||
    a.aiCoastalRelief||a.aiCoastalGuard||a.aiGarrisonRegion||a.men>3000||
    !fieldTransportCandidate(a,a.owner))return;
 const owner=a.owner,ports=new Map(s.regions.map(r=>[r.id,r])),origin=ports.get(a.region);
 if(!origin?.port||origin.owner!==owner||isPortBlockaded(s,a.region))return;
 const land=LAND_APPROACHES.get(a.region)||[];
 const hostile=land.filter(id=>atWar(s,owner,ports.get(id)?.owner)).length;
 if(!hostile||hostile<land.length&&!(forecast&&hostile===land.length-1&&land.some(id=>ports.get(id)?.owner===owner)))return;
 if(s.armies.some(b=>b.id!==a.id&&b.owner===owner&&b.men>=1200&&(b.move?.to||b.region)===a.region))return;
 const zone=portZone(a.region);
 const home=GRAND_ROUTES.filter(([x,y,k])=>k==='sea'&&(x===a.region||y===a.region))
  .map(([x,y])=>ports.get(x===a.region?y:x)).find(r=>r?.owner===owner&&r.port&&portZone(r.id)===zone&&
    !isPortBlockaded(s,r.id)&&LAND_APPROACHES.get(r.id)?.some(id=>ports.get(id)?.owner===owner));
 if(!home)return;
 const danger=reportedSeaRisk(s,owner).at(zone),budget=nationalBudget(s,owner);
 const candidates=s.naval.fleets.filter(f=>f.owner===owner&&f.zone===zone&&
  !f.order&&f.port&&f.hull>=40&&transportCrewReady(f)&&fleetCapacity(f,s)>=a.men&&
  !isPortBlockaded(s,f.port)&&danger<=1.5*warshipCount(f)&&
  !s.naval.queues.some(q=>q.aiFleetId===f.id)&&!s.armies.some(b=>b.aiCoastalRelief?.fleetId===f.id))
  .sort((x,y)=>Number(y.port===a.region)-Number(x.port===a.region)||Number(x.reserve)-Number(y.reserve));
 for(const f of candidates){
  const pickup=Number(f.port!==a.region),refit=f.reserve&&!f.mobilizing;
  const activeNet=budget.projectedNet+fleetUpkeepDue(f)-fleetUpkeepDue({...f,reserve:false});
  const delay=refit?2:f.mobilizing||0;
  const cost=8+(refit?6:0)+delay*Math.max(0,-budget.projectedNet)+(pickup+2)*Math.max(0,-activeNet);
  if(f.supply<20+fleetSupplyBurn(s,f)*(pickup+2)||(!forecast&&s.factions[owner].treasury<cost)||
     s.factions[owner].food<(refit?2:0)+(delay+pickup+2)*Math.max(0,-budget.foodNet))continue;
  if(!pickup&&!f.reserve&&convoyAt(s,owner,a.region,a.men,home)!==f)continue;
  return {fleet:f,to:home.id,refit,pickup,cost};
 }
}

function aiTransportStagingPort(s,owner,f,onlyPort=null){
 const refit=f.reserve?6:0;
 const capacity=fleetCapacity(f,s);
 if(capacity<1200||!transportCrewReady(f)||f.hull<40||f.supply<20||s.factions[owner].treasury<35||!s.wars.some(w=>w.includes(owner)))return null;
 const risk=reportedSeaRisk(s,owner),escortStrength=warshipCount(f);
 const routeSafe=(from,to)=>{
  const path=seaRoute(from,to);
  return path&&!risk.exceeds(new Set([from,...path]),escortStrength);
 };
 return s.armies.filter(a=>fieldTransportCandidate(a,owner)&&!a.move&&a.men<=capacity&&(refit||a.region!==f.port)).map(a=>{
  const origin=s.regions.find(r=>r.id===a.region&&r.owner===owner&&r.port);
  if(!origin||onlyPort&&origin.id!==onlyPort||transportAvailableAt(s,owner,origin.id,a.men,f.id))return null;
  const zone=portZone(origin.id);
  const pickup=seaRoute(f.zone,zone);
  if(!pickup||risk.exceeds(new Set([f.zone,...pickup]),escortStrength))return null;
  const travel=interceptionTurns(f,pickup);
  // A disconnected field army may need friendly ports before it can reach
  // the front. Reserve the cost of every leg but charge only at embarkation.
  if(hostileSeaLanding(s,owner,origin.id)){
   // A remote diversion can take longer than an overland approach. Compare
   // only public routes and reported hazards, never the garrison behind them.
   const useful=GRAND_ROUTES.some(([from,to,kind])=>{
    if(kind!=='sea'||from!==origin.id&&to!==origin.id)return false;
    const dest=s.regions.find(r=>r.id===(from===origin.id?to:from));
    if(!dest?.port||!atWar(s,owner,dest.owner)||!routeSafe(zone,portZone(dest.id)))return false;
    const sailing=interceptionTurns(f,seaRoute(zone,portZone(dest.id)));
    if(refit)return !shortLandApproach(s,owner,origin.id,dest.id);
    return travel<3||!shortLandApproach(s,owner,origin.id,dest.id,Math.min(5,travel+sailing));
   });
   if(!useful)return null;
  }else{
   if(!fundedRelay(s,owner,origin.id,routeSafe,refit))return null;
  }
  return {origin,score:a.men/1000-travel*2};
 }).filter(Boolean).sort((a,b)=>b.score-a.score)[0]?.origin||null;
}
function aiEscortTarget(s,owner,f){
 const month=s.year*12+s.month;
 const assigned=new Set(s.naval.fleets.filter(other=>other.owner===owner&&other.id!==f.id&&other.order?.kind==='escort'&&!other.reserve).map(other=>other.order.target));
 return s.naval.routes.map(route=>{
  const last=route.last;
  const from=s.regions.find(r=>r.id===route.from),to=s.regions.find(r=>r.id===route.to);
  if(![from?.owner,to?.owner].includes(owner)||route.pausedBy?.includes(owner)||!last||last.year*12+last.month!==month||assigned.has(route.id))return null;
  const underway=s.naval.voyages.some(v=>v.routeId===route.id&&v.phase==='outbound'&&[v.buyer,v.seller].includes(owner));
  const recentLoss=['piracy','raid'].includes(last.reason),atRisk=underway&&['enroute','navigation'].includes(last.reason)&&Number.isFinite(last.security)&&last.security<75;
  if(!recentLoss&&!atRisk)return null;
  const path=seaRoute(f.zone,portZone(route.from));
  if(!path)return null;
  return {route,score:(last.reason==='raid'?18:0)+(atRisk?8:0)+route.volume*3+(100-(Number.isFinite(last.security)?last.security:50))/10-path.length*6};
 }).filter(Boolean).sort((a,b)=>b.score-a.score||a.route.id.localeCompare(b.route.id))[0]?.route||null;
}
function aiRaidTarget(s,owner,f){
 const assigned=new Set(s.naval.fleets.filter(other=>other.id!==f.id&&other.owner===owner&&other.order?.kind==='raid').map(other=>other.order.target));
 const risk=reportedSeaRisk(s,owner),strength=warshipCount(f);
 return s.naval.routes.map(route=>{
  const from=s.regions.find(r=>r.id===route.from),to=s.regions.find(r=>r.id===route.to),last=route.lastDelivered||(route.last?.reason==='delivered'?route.last:null);
  if(!from||!to||!atWar(s,owner,from.owner)||!atWar(s,owner,to.owner)||route.pausedBy?.length||assigned.has(route.id)||!last)return null;
  // A completed arrival is a dated commercial signal; an in-flight voyage
  // would disclose a private convoy that this court has not observed.
  const age=maritimeReportAge(s,last);
  if(age<0||age>1||!(last.amount>0))return null;
  const origin=portZone(route.from),path=seaRoute(f.zone,origin);
  if(!path||path.length>fleetSpeed(f)*2)return null;
  const zones=new Set([f.zone,...path]);
  if(risk.exceeds(zones,strength))return null;
  return {route,score:(route.good==='grain'?6:0)+route.volume*3-path.length*4-age*2};
 }).filter(Boolean).sort((a,b)=>b.score-a.score||a.route.id.localeCompare(b.route.id))[0]?.route||null;
}
function interceptionTurns(f,path){
 return path?Math.max(1,Math.ceil(path.length/fleetSpeed(f))):Infinity;
}
// AI orders are issued after sailing. A two-month sighting expires before
// the next movement, even if the squadron is already in the reported zone.
function canReachSighting(f,path,age,movingNow=false){
 const turns=2-age+Number(movingNow);
 return age>=0&&interceptionTurns(f,path)<=turns;
}
export function pursuitStops(f,path){
 if(!path)return [];
 const speed=fleetSpeed(f);
 return Array.from({length:interceptionTurns(f,path)},(_,i)=>path[Math.min(path.length,(i+1)*speed)-1]??f.zone);
}
// Naval encounters resolve after movement. Only ships ending a month in
// the same sea zone on this pursuit can support each other there. Prune
// unsafe groups before counting strength at the next rendezvous.
function viablePursuers(team,target,risk){
 let routes=team.map(f=>({f,stops:pursuitStops(f,seaRoute(f.zone,target))})).filter(x=>x.stops.length);
 const turns=Math.max(0,...routes.map(x=>x.stops.length));
 for(let t=1;t<=turns&&routes.length;t++){
  const strength=new Map();
  for(const route of routes){
   const {f,stops}=route;
   route.stop=stops[t-1]??target;
   strength.set(route.stop,(strength.get(route.stop)||0)+warshipCount(f));
  }
  routes=routes.filter(r=>risk.at(r.stop)<=strength.get(r.stop)*1.5);
 }
 return routes.map(r=>r.f);
}
function aiPursuitTarget(s,owner,f){
 const warships=warshipCount(f);
 if(!warships||f.hull<45||f.supply<30)return null;
 const assigned=new Set(s.naval.fleets.filter(other=>other.id!==f.id&&other.owner===owner&&other.order?.kind==='intercept'&&other.order.reportId).map(other=>other.order.reportId));
 const risk=reportedSeaRisk(s,owner,2);
 return risk.reports.map(report=>{
  const age=maritimeReportAge(s,report),path=seaRoute(f.zone,report.zone);
  if(!canReachSighting(f,path,age)||assigned.has(report.id)||!Number.isFinite(reportedWarshipUpper(report))||!viablePursuers([f],report.zone,risk).length)return null;
  return {report,age,distance:path.length};
 }).filter(Boolean).sort((a,b)=>a.age-b.age||a.distance-b.distance||a.report.id.localeCompare(b.report.id))[0]?.report||null;
}
function quietWatch(s,f){
 return f.order?.kind==='patrol'&&!s.naval.pirates.some(p=>p.zone===f.zone&&p.pressure>=12);
}
function aiCoordinatedPursuitTarget(s,owner,lead){
 const warships=warshipCount;
 const ready=f=>f.owner===owner&&!f.port&&!f.reserve&&!f.mobilizing&&f.hull>=45&&f.supply>=30&&warships(f)>0&&
  (!f.order||quietWatch(s,f)&&!f.order.path?.length&&f.supply>=40&&!aiTransportStagingPort(s,owner,f));
 if(!ready(lead))return null;
 const assigned=new Set(s.naval.fleets.filter(f=>f.owner===owner&&f.order?.kind==='intercept'&&f.order.reportId).map(f=>f.order.reportId));
 const risk=reportedSeaRisk(s,owner,2);
 const candidates=risk.reports.map(report=>{
  const age=maritimeReportAge(s,report),path=seaRoute(lead.zone,report.zone);
  if(!Number.isFinite(reportedWarshipUpper(report))||!canReachSighting(lead,path,age)||assigned.has(report.id)||viablePursuers([lead],report.zone,risk).length)return null;
  const others=s.naval.fleets.filter(f=>f.id!==lead.id&&ready(f)&&!aiEscortTarget(s,owner,f))
   .map(f=>({fleet:f,path:seaRoute(f.zone,report.zone)}))
   .filter(x=>interceptionTurns(x.fleet,x.path)===interceptionTurns(lead,path))
   .sort((a,b)=>a.path.length-b.path.length||a.fleet.id.localeCompare(b.fleet.id));
  if(others.some(x=>viablePursuers([x.fleet],report.zone,risk).length))return null;
  // Prefer a pair. A third squadron may be needed at the first stop,
  // even if the destination itself is lightly defended.
  for(const size of [2,3])for(let i=0;i<others.length;i++){
   const pair=[lead,others[i].fleet];
   const teams=size===2?[pair]:others.slice(i+1).map(x=>[...pair,x.fleet]);
   for(const team of teams)if(viablePursuers(team,report.zone,risk).length===size)
    return {report,team,age,distance:path.length};
  }
  return null;
 }).filter(Boolean).sort((a,b)=>a.age-b.age||a.distance-b.distance||a.report.id.localeCompare(b.report.id));
 return candidates[0]||null;
}
function issueCoordinatedPursuit(s,owner,plan){
 const before=plan.team.map(f=>({fleet:f,port:f.port,order:f.order}));
 for(const f of plan.team){
  const order=orderFleet(s,owner,f.id,'intercept',plan.report.zone);
  if(!order.ok){for(const old of before){old.fleet.port=old.port;old.fleet.order=old.order}return {ok:false,reason:order.reason}}
  f.order.reportId=plan.report.id;
 }
 return {ok:true};
}
function aiTransportShipbuilding(s,owner){
 const treasury=s.factions[owner].treasury,cashflow=aiNavalCashflow(s,owner);
 if(treasury<100||cashflow<=0||!s.wars.some(w=>w.includes(owner)))return false;
 const fleets=s.naval.fleets.filter(f=>f.owner===owner&&ships(f));
 const coastalArmies=s.armies.filter(a=>fieldTransportCandidate(a,owner)&&!a.move&&s.regions.some(r=>r.id===a.region&&r.owner===owner&&r.port)).sort((a,b)=>b.men-a.men);
 for(const army of coastalArmies){
  if(fleets.some(f=>fleetCapacity(f,s)>=army.men))continue;
  const candidate=fleets.filter(f=>f.port&&!f.reserve&&!f.mobilizing&&!f.order&&fleetCapacity(f,s)>0&&s.regions.some(r=>r.id===f.port&&r.owner===owner&&r.buildings?.includes('shipyard'))&&!s.naval.queues.some(q=>q.port===f.port)).sort((a,b)=>fleetCapacity(b,s)-fleetCapacity(a,s))[0];
  if(candidate&&aiSupplyDestination(s,owner,candidate))continue;
  const dock=candidate?.port||(!fleets.some(f=>fleetCapacity(f,s)>0)&&s.regions.find(r=>r.id===army.region&&r.buildings?.includes('shipyard'))?.id);
  if(!dock)continue;
  if(!seaLiftNeedsNewShips(s,owner,army.region)){
   if(hostileSeaLanding(s,owner,army.region))continue;
   const risk=reportedSeaRisk(s,owner),escort=candidate?warshipCount(candidate):0;
   const safe=(from,to)=>{
    const path=seaRoute(from,to);
    return path&&!risk.exceeds(new Set([from,...path]),escort);
   };
   if(!safe(portZone(dock),portZone(army.region))||!fundedRelay(s,owner,army.region,safe))continue;
  }
  const queued=queueShip(s,owner,dock,'transport');
  if(queued.ok){if(candidate)s.naval.queues.at(-1).aiFleetId=candidate.id;return true}
 }
 return false;
}
function aiMerchantRelocation(s,owner){
 const month=s.year*12+s.month;
 const missing=s.naval.routes.filter(route=>route.last?.year*12+route.last?.month===month&&route.last.reason==='merchant'&&freightRouteOpen(s,owner,route)&&!s.naval.fleets.some(f=>f.order?.kind==='freight'&&f.order.target===route.id));
 for(const route of missing){
  const origin=portZone(route.from);
  const idle=s.naval.fleets.filter(f=>f.owner===owner&&(f.ships.merchant||0)>0&&fleetUpkeep(f)===0&&f.sailors>=SHIPS.merchant.crew&&f.hull>=25&&f.port&&!f.order&&!f.reserve&&!f.mobilizing&&(f.zone!==origin||f.port!==route.from))
   // Keep one-port market hulls for a still-open home contract even when this
   // month's buyer is stocked or short of cash. Demand can return later.
   .filter(f=>!s.naval.routes.some(local=>portZone(local.from)===f.zone&&freightRouteOpen(s,owner,local)))
   .map(f=>({f,path:seaRoute(f.zone,origin)})).filter(candidate=>candidate.path)
   .sort((a,b)=>a.path.length-b.path.length||a.f.id.localeCompare(b.f.id));
  for(const {f} of idle)if(orderFleet(s,owner,f.id,'freight',route.id).ok)break;
 }
}
// A laid-up squadron loses hull and returns to full upkeep if its port
// falls. Prefer a rear harbor only if stores and cash cover the voyage.
function reserveHarbor(s,f,cashflow){
 const nearest=nearestFriendlyPort(s,f);
 if(!nearest||!s.grandMap)return nearest?.port;
 const owner=f.owner,ports=new Map(s.regions.map(r=>[r.id,r]));
 const exposed=id=>GRAND_ROUTES.some(([a,b,kind])=>{
  if(kind==='sea'||a!==id&&b!==id)return false;
  const neighbor=ports.get(a===id?b:a);
  return neighbor&&atWar(s,owner,neighbor.owner);
 });
 const threatened=id=>exposed(id)||GRAND_ROUTES.some(([a,b,kind])=>{
  if(kind==='sea'||a!==id&&b!==id)return false;
  const neighbor=ports.get(a===id?b:a);
  return neighbor?.owner===owner&&exposed(neighbor.id);
 });
 if(!threatened(nearest.port)||s.armies.some(a=>a.owner===owner&&a.region===nearest.port&&!a.move&&a.men>=1200))return nearest.port;
 // A damaged or insolvent fleet can still choose a safer berth in the
 // same destination zone. The voyage, docking turn and upkeep are identical.
 const berths=s.regions.filter(r=>r.owner===owner&&r.port&&portZone(r.id)===portZone(nearest.port)&&
  !isPortBlockaded(s,r.id)&&!exposed(r.id));
 const safeBerth=berths.find(r=>!threatened(r.id))||(exposed(nearest.port)&&berths[0]);
 if(safeBerth)return safeBerth.id;
 if(!exposed(nearest.port)||f.hull<40)return nearest.port;
 const danger=reportedSeaRisk(s,owner),escort=warshipCount(f);
 const candidates=s.regions.filter(r=>r.owner===owner&&r.port&&!isPortBlockaded(s,r.id)&&!exposed(r.id))
  .map(r=>({id:r.id,path:seaRoute(f.zone,portZone(r.id))}))
  .filter(({path})=>{
   if(!path||danger.exceeds(path,escort))return false;
   const turns=1+Math.ceil(path.length/fleetSpeed(f)); // Dock on the turn after reaching the zone.
   return f.supply-fleetSupplyBurn(s,f)*turns>=40&&s.factions[owner].treasury+turns*cashflow>=0;
  }).sort((a,b)=>a.path.length-b.path.length||a.id.localeCompare(b.id));
 return candidates[0]?.id||nearest.port;
}
function coastalTarget(s,owner,f,risk){
 return s.regions.find(r=>r.port&&atWar(s,owner,r.owner)&&seaRoute(f.zone,portZone(r.id))?.length<=1&&risk.at(portZone(r.id))<=warshipCount(f)*1.5);
}
// Test the same orders available after refit. Do not inspect unreported fleets
// or reserve a target in advance: the situation may change during those turns.
function wartimeRefitMission(s,owner,f){
 const ready={...f,reserve:false};
 if(ready.hull<35||ready.supply<25)return false;
 // Staging must see the original reserve status to include local pickups
 // and budget the refit before any crossing fares.
 if(aiTransportStagingPort(s,owner,f)||aiSupplyDestination(s,owner,ready))return true;
 if(!blockadePower(ready))return false;
 if(aiEscortTarget(s,owner,ready)||aiRaidTarget(s,owner,ready)||
    s.naval.pirates.some(p=>p.zone===ready.zone&&p.pressure>18))return true;
 return combatPower(s,ready)>4&&!!coastalTarget(s,owner,ready,reportedSeaRisk(s,owner));
}
function aiNavalOrders(s,owner,f,evacuated){
 // Keep the rendezvous available until the army phase can embark.
 if(f.port&&!f.order&&fleetCapacity(f,s)>=1200&&s.armies.some(a=>a.owner===owner&&coastalExtraction(s,a)?.fleet===f))return;
 const idle=f.aiHarborWatch;
 delete f.aiHarborWatch;
 const peaceful=!s.wars.some(w=>w.includes(owner));
 if(peaceful&&f.order?.kind==='intercept'&&!f.order.armyId)f.order=null;
 if(f.port&&!f.order&&s.naval.queues.some(q=>q.owner===owner&&q.aiFleetId===f.id))return;
 // Civilian freight has no state upkeep to save. Older AI saves may already
 // have laid up a merchant-only flotilla; release it without a paid refit.
 const civilianOnly=fleetUpkeep(f)===0&&(f.ships.merchant||0)>0;
 if(civilianOnly&&f.reserve){f.reserve=false;f.mobilizing=0}
 // Patrols and other optional station orders must not leave an AI squadron
 // offshore until its stores are empty. A spent patrol can then be staged for
 // transport or assigned another useful mission.
 if(!f.port&&['patrol','escort','intercept','blockade','raid','recon'].includes(f.order?.kind)&&(f.supply<40||f.hull<40)){
  const home=s.regions.filter(r=>r.owner===owner&&r.port).map(r=>({r,path:seaRoute(f.zone,portZone(r.id))})).filter(x=>x.path).sort((a,b)=>a.path.length-b.path.length)[0];
  if(home)orderFleet(s,owner,f.id,'return',home.r.id);
  else f.order=null;
  return;
 }
 // A quiet wartime patrol still watches its station. Reassign it only when a
 // waiting army, merchant loss or reachable hostile sighting needs attention.
 // In peace it can return instead of consuming stores offshore, unless a
 // recent loss on its own merchant route calls for an escort.
 if(quietWatch(s,f)){
  if(aiTransportStagingPort(s,owner,f)||aiEscortTarget(s,owner,f)||aiPursuitTarget(s,owner,f))f.order=null;
  else if(!s.wars.some(w=>w.includes(owner))){
   const home=s.regions.filter(r=>r.owner===owner&&r.port).map(r=>({id:r.id,path:seaRoute(f.zone,portZone(r.id))})).filter(x=>x.path).sort((a,b)=>a.path.length-b.path.length||a.id.localeCompare(b.id))[0];
   if(home)return orderFleet(s,owner,f.id,'return',home.id);
  }
 }
 if(f.order?.kind==='blockade'&&!s.regions.some(r=>r.id===f.order.targetPort&&atWar(s,owner,r.owner)))f.order=null;
 if(f.order?.kind==='escort'){
  const order=f.order,route=s.naval.routes.find(r=>r.id===order.target);
  const from=route&&s.regions.find(r=>r.id===route.from),to=route&&s.regions.find(r=>r.id===route.to);
  if(!from||!to||from.owner!==owner&&to.owner!==owner||route.pausedBy?.includes(from.owner)||route.pausedBy?.includes(to.owner))f.order=null;
  else{
   const month=s.year*12+s.month,last=route.last;
   if(last?.year*12+last.month===month&&order.lastReviewMonth!==month){
    const zones=new Set(routeZones(route));
    const reportedThreat=reportedHostileFleets(s,owner).some(report=>zones.has(report.zone));
    order.quietMonths=['raid','piracy'].includes(last.reason)||last.security<75||reportedThreat?0:(order.quietMonths||0)+1;
    order.lastReviewMonth=month;
    if(order.quietMonths>=3)f.order=null;
   }
  }
 }
 if(f.order?.kind==='intercept'&&f.order.reportId){
  const report=reportedHostileFleets(s,owner).find(x=>x.id===f.order.reportId);
  if(!report||maritimeReportAge(s,report)>2)f.order=null;
 }
 const cashflow=aiNavalCashflow(s,owner),treasury=s.factions[owner].treasury;
 const ownPortUnderBlockade=!!f.port&&isPortBlockaded(s,f.port);
 const nearbyThreat=ownPortUnderBlockade||reportedHostileFleets(s,owner).some(r=>atWar(s,owner,r.owner)&&seaRoute(f.zone,r.zone)?.length<=1);
 const wartimeReserve=Math.max(35,24+6*Math.max(0,-cashflow));
 const outnumbered=s.wars.some(w=>w.includes(owner)&&s.regions.filter(r=>r.owner===w.find(id=>id!==owner)).length>s.regions.filter(r=>r.owner===owner).length*1.5);
 const landReserveAtRisk=outnumbered&&treasury<wartimeReserve;
 // A smaller army needs one ordinary 24-treasury levy plus a year's projected
 // operating deficit. Preserve that reserve before paying for optional patrols.
 // The fleet can still sail when a nearby hostile fleet is actually reported.
 const landWarFloor=24+12*Math.max(0,-cashflow);
 // Small deficits can also exhaust the land reserve. If laying up this
 // squadron balances the budget, keep the ordinary levy and six months of
 // operations funded instead of immediately resuming an optional blockade.
 // A fleet unable to finance the outward leg and return would cancel an intercept
 // next month. Keep it in reserve if that balances the books. A blockade
 // at this harbor still calls for a sortie.
 const cannotFundReturn=!!f.port&&treasury+2*cashflow<0&&!ownPortUnderBlockade;
 const preventDebt=landReserveAtRisk&&(!nearbyThreat||cannotFundReturn)&&cashflow<0&&
  cashflow+fleetUpkeepDue(f)-fleetUpkeepDue({...f,reserve:true})>=0;
 const resettle=evacuated&&!nearbyThreat&&cashflow<0;
 const retireOptionalFleet=resettle||preventDebt||cashflow< -6&&(!nearbyThreat||landReserveAtRisk)&&(treasury<110||outnumbered&&treasury<=landWarFloor)||treasury<24&&!nearbyThreat;
 if(f.reserve){
  const activeCashflow=cashflow-fleetUpkeepDue({...f,reserve:false})+fleetUpkeepDue(f);
  const reserveFloor=cashflow< -6&&(!nearbyThreat||outnumbered)?116:0;
  const canSustain=treasury>=Math.max(35,26+(outnumbered?6:3)*Math.max(0,-activeCashflow),reserveFloor);
  if(f.mobilizing||!canSustain)return;
  if(!nearbyThreat){
   if(!peaceful){
    if(s.naval.fleets.some(other=>other.owner===owner&&other.mobilizing))return;
    if(cashflow<=3||treasury<75){
     // A solvent force can respond to a local need below the general
     // patrol threshold without consuming the staging reserve.
     if(treasury<41||activeCashflow<0)return;
    }
    // Otherwise the active fleet would be laid up again immediately.
    if(activeCashflow< -6&&(treasury-6<110||outnumbered&&treasury-6<=24-12*activeCashflow))return;
    if(!wartimeRefitMission(s,owner,f))return;
   }else{
    if(cashflow<=3||treasury<75)return;
    // A good month is not a mission. Pay for a peacetime refit only
    // for a supply run, a threatened trade route or local piracy.
    if(treasury<6+24+12*Math.max(0,-activeCashflow))return;
    if(s.naval.fleets.some(other=>other.owner===owner&&other.mobilizing))return;
    const patrol=warshipCount(f)>0&&(s.naval.pirates.some(p=>p.zone===f.zone&&p.pressure>18)||aiEscortTarget(s,owner,f));
    if(!patrol&&!aiSupplyDestination(s,owner,f))return;
   }
  }
  mobilizeFleet(s,owner,f.id);
  return;
 }
 if(f.order&&cashflow<0&&treasury<wartimeReserve&&(!nearbyThreat||landReserveAtRisk)&&!f.order.armyId&&!['return','supply','freight'].includes(f.order.kind)){
  const home=reserveHarbor(s,f,cashflow);
  if(home)orderFleet(s,owner,f.id,'return',home);
  return;
 }
 if(quietWatch(s,f)&&treasury>=wartimeReserve){
  const group=aiCoordinatedPursuitTarget(s,owner,f);
  if(group)return issueCoordinatedPursuit(s,owner,group);
 }
 if(f.order||f.mobilizing)return;
 if(f.supply<25||f.hull<35){if(f.port){if(retireOptionalFleet&&!civilianOnly)reserveFleet(s,owner,f.id);return}const home=nearestFriendlyPort(s,f,null,true);if(home)orderFleet(s,owner,f.id,'return',home.port);return}
 // Support a troop crossing only on a recent sighting on its remaining route.
 if(!ownPortUnderBlockade&&blockadePower(f)&&!landReserveAtRisk){
  const screens=s.naval.fleets.filter(x=>x.owner===owner&&x.order?.kind==='screen');
  const convoy=troopConvoys(s,owner).find(c=>!screens.some(x=>x.order.target===c.id)&&
   screenRoute(f,c)?.length<=fleetSpeed(f)&&reportedHostileFleets(s,owner).some(r=>maritimeReportAge(s,r)<=2&&[c.zone,...c.order.path].includes(r.zone)));
  if(convoy)return orderFleet(s,owner,f.id,'screen',convoy.id);
 }
 // A squadron in its own blockaded harbor can see the blockade itself. It
 // sorties on that evidence, without consulting hidden enemy fleet strength.
 if(ownPortUnderBlockade&&blockadePower(f)>0&&combatPower(s,f)>4){
  const strongRecentReport=reportedSeaRisk(s,owner).at(f.zone)>warshipCount(f)*1.5;
  if(!strongRecentReport)return orderFleet(s,owner,f.id,'intercept',portZone(f.port));
  // A dated estimate can justify staying under harbor protection, but it is
  // not perfect sight of the blockading squadron. Reinforce through the same
  // shipyard order and year-of-deficit reserve used by ordinary AI spending.
  if(!s.naval.queues.some(q=>q.owner===owner&&q.port===f.port)&&treasury>=Math.max(100,SHIPS.trireme.cost+12*Math.max(0,-cashflow)))queueShip(s,owner,f.port,'trireme');
  return;
 }
 if(!f.port&&retireOptionalFleet){const home=reserveHarbor(s,f,cashflow);if(home)return orderFleet(s,owner,f.id,'return',home)}
 const transportBudget=treasury>=Math.max(35,26+3*Math.max(0,-cashflow));
 if(transportBudget&&neededAtHarbor(s,owner,f))return;
 if(f.port&&retireOptionalFleet&&!civilianOnly){reserveFleet(s,owner,f.id);return}
 if(treasury>=40){const destination=aiSupplyDestination(s,owner,f);if(destination)return orderFleet(s,owner,f.id,'supply',destination.id)}
 if(transportBudget){
  const embarkation=aiTransportStagingPort(s,owner,f);
  if(embarkation){
   const path=seaRoute(f.zone,portZone(embarkation.id));
   if(f.supply<stagingStores(s,f,path)){
    if(f.port)return;
    const home=nearestFriendlyPort(s,f);
    if(home)return orderFleet(s,owner,f.id,'return',home.port);
   }else{
    const result=orderFleet(s,owner,f.id,'return',embarkation.id);
    if(result.ok)f.order.aiPickup=true;
    return result;
   }
  }
 }
 const threatened=(f.ships.trireme||f.ships.light||f.ships.quadrireme||f.ships.quinquereme)&&aiEscortTarget(s,owner,f);if(threatened)return orderFleet(s,owner,f.id,'escort',threatened.id);
 if(treasury>=wartimeReserve){const group=aiCoordinatedPursuitTarget(s,owner,f);if(group){const sent=issueCoordinatedPursuit(s,owner,group);if(sent.ok)return sent}}
 const pirate=s.naval.pirates.find(p=>p.zone===f.zone&&p.pressure>18);if(pirate&&(f.ships.trireme||f.ships.light||f.ships.quadrireme||f.ships.quinquereme))return orderFleet(s,owner,f.id,'patrol',f.zone);
 const pursuit=aiPursuitTarget(s,owner,f);if(pursuit){const order=orderFleet(s,owner,f.id,'intercept',pursuit.zone);if(order.ok)f.order.reportId=pursuit.id;return order}
 if(treasury>=wartimeReserve&&!landReserveAtRisk&&blockadePower(f)>0){const commerce=aiRaidTarget(s,owner,f);if(commerce)return orderFleet(s,owner,f.id,'raid',commerce.id)}
 const risk=reportedSeaRisk(s,owner),enemyPort=coastalTarget(s,owner,f,risk);
 if(enemyPort&&blockadePower(f)>0&&combatPower(s,f)>4){
  const zone=portZone(enemyPort.id);
  // Screen an unobserved coast before tying down a light squadron.
  // A missed search is not proof of safety, and must not cause a loop.
  if(f.ships.light&&f.supply>=50&&f.hull>=60&&treasury>=wartimeReserve&&
     !risk.reports.some(r=>r.zone===zone)&&
     !s.naval.fleets.some(x=>x.owner===owner&&
      (x.order?.kind==='recon'&&x.order.target===zone||
       x.lastSweep?.zone===zone&&maritimeReportAge(s,x.lastSweep)<=4)))
   return orderFleet(s,owner,f.id,'recon',zone);
  return orderFleet(s,owner,f.id,'blockade',enemyPort.id);
 }
 // Review only after all useful orders and requests for transport.
 // Returning and entering reserve are separate actions at a real friendly port.
 if(!peaceful||f.ships.merchant||!warshipCount(f)||f.order||ownPortUnderBlockade)return;
 if(!f.port){
  const home=s.regions.filter(r=>r.owner===owner&&r.port)
   .map(r=>({id:r.id,path:seaRoute(f.zone,portZone(r.id))})).filter(x=>x.path)
   .sort((a,b)=>a.path.length-b.path.length||a.id.localeCompare(b.id))[0];
  if(home)return orderFleet(s,owner,f.id,'return',home.id);
  return;
 }
 const elapsed=idle?.port===f.port?maritimeReportAge(s,idle):Infinity;
 const count=elapsed===1?idle.count+1:elapsed===0?idle.count:1;
 if(count>=3)reserveFleet(s,owner,f.id);
 else f.aiHarborWatch={port:f.port,year:s.year,month:s.month,count};
}
function updatePursuitOrders(s,log){
 for(const f of s.naval.fleets){
  const order=f.order;if(order?.kind!=='intercept'||!order.reportId)continue;
  const sighting=reportedHostileFleets(s,f.owner).find(report=>report.id===order.reportId&&maritimeReportAge(s,report)<=2);
  if(!sighting){f.order=null;if(f.owner===s.player)log(s,'Fleet pursuit ended: the sighting expired or the target is no longer hostile.','舰队追击结束：目击情报过期，或目标已不再交战。');continue}
  if(f.owner!==s.player){
   const path=seaRoute(f.zone,sighting.zone),eta=interceptionTurns(f,path);
   const risk=reportedSeaRisk(s,f.owner,2);
   // Only friendly ships pursuing the same report on the same arrival
   // turn can support this engagement. Recheck after a sighting changes.
   const team=s.naval.fleets.filter(x=>x.owner===f.owner&&x.order?.kind==='intercept'&&
    x.order.reportId===order.reportId&&!x.reserve&&!x.mobilizing&&
    interceptionTurns(x,seaRoute(x.zone,sighting.zone))===eta);
   if(!canReachSighting(f,path,maritimeReportAge(s,sighting),true)||!Number.isFinite(reportedWarshipUpper(sighting))||!viablePursuers(team,sighting.zone,risk).includes(f)){
    f.order=null;
    continue;
   }
  }
  if(sighting.zone===order.target)continue;
  const path=seaRoute(f.zone,sighting.zone);
  if(!path){f.order=null;continue}
  order.target=sighting.zone;order.path=path;
  if(f.owner===s.player)log(s,'Fleet pursuit changed course after a new dated sighting. The target may have moved again.','舰队根据新的注明日期的目击报告改航；目标仍可能再次移动。');
 }
}
function updateEscortOrders(s){
 for(const f of s.naval.fleets){
  const order=f.order;if(order?.kind!=='escort')continue;
  const route=s.naval.routes.find(r=>r.id===order.target);
  if(!route)continue;
  // Only a contracting command can track the position of its own shipment.
  // Recompute a connected sea path to its next reported leg; the normal fleet
  // movement loop still limits the escort to its ship speed each month.
  const voyage=s.naval.voyages.filter(v=>v.routeId===route.id&&v.phase==='outbound'&&[v.buyer,v.seller].includes(f.owner))
   .map(v=>({v,path:seaRoute(f.zone,v.path[0]||v.zone)})).filter(x=>x.path)
   .sort((a,b)=>a.path.length-b.path.length||b.v.cargo-a.v.cargo||a.v.id.localeCompare(b.v.id))[0]?.v;
  if(voyage)order.path=seaRoute(f.zone,voyage.path[0]||voyage.zone)||order.path;
 }
}
function settleAIMerchantDisputes(s){
 const reviewed=new Set();
 for(const dispute of s.naval.disputes){
  const buyer=dispute.buyer;
  if(dispute.status!=='open'||buyer===s.player||reviewed.has(buyer)||s.year*12+s.month<=dispute.year*12+dispute.month)continue;
  reviewed.add(buyer);
  if(s.factions[buyer]?.treasury<dispute.compensation+30||nationalBudget(s,buyer).projectedNet<0)continue;
  settleMerchantDispute(s,buyer,dispute.id);
 }
}
function markTransportArrival(s,f,order){
 const army=s.armies.find(a=>a.id===order.armyId);
 if(!army?.move?.sea||army.move.transportFleetId!==f.id||army.move.returning){f.port=null;f.order=null;return true}
 const friendly=s.regions.find(r=>r.id===order.targetPort)?.owner===f.owner;
 if(friendly&&isPortBlockaded(s,order.targetPort)){f.port=null;army.move.transportReady=false;return false}
 delete order.blocked;
 army.move.transportReady=true;order.arrived=true;
 // The convoy may dock at a friendly harbor, but a hostile harbor remains closed.
 f.port=friendly?order.targetPort:null;
 return true;
}
function reviewPirateSponsorship(s,p,patrol,log){
 const sponsor=p.backer;if(!sponsor||!s.factions[sponsor])return;
 if(p.ships<=0){p.backer=null;return}
 const observers=new Set(patrol.map(f=>f.owner));
 for(const route of s.naval.routes){
  const dispatched=route.lastDispatch,age=dispatched?maritimeReportAge(s,dispatched):Infinity;
  if(age<0||age>2||!routeZones(route).includes(p.zone))continue;
  // A change of control cannot transfer the testimony of a previous crew.
  // Older saves may have only a date. Prefer a matching dispatch record
  // before falling back to the original port-based rule for those saves.
  const receipt=route.last;
  const matching=receipt?.reason==='enroute'&&receipt.year===dispatched.year&&receipt.month===dispatched.month;
  const witness=(role,port)=>dispatched[role]??(matching?receipt[role]:null)??s.regions.find(r=>r.id===port)?.owner;
  observers.add(witness('seller',route.from));
  observers.add(witness('buyer',route.to));
 }
 for(const voyage of s.naval.voyages.filter(v=>v.zone===p.zone))for(const owner of [voyage.buyer,voyage.seller,voyage.vesselOwner])observers.add(owner);
 for(const job of s.naval.jobs.filter(j=>j.kind==='intelligence'&&j.remaining===0)){
  if(s.regions.some(r=>r.owner===job.owner&&r.port&&portZone(r.id)===p.zone))observers.add(job.owner);
 }
 observers.delete(sponsor);observers.delete('rebels');observers.delete(undefined);
 const victims=[...observers].filter(owner=>s.factions[owner]).sort();if(!victims.length)return;
 const patrolCount=patrol.filter(f=>f.owner!==sponsor).length;
 const counterintelligence=Math.max(0,...victims.map(owner=>navalJobEffect(s,owner,'intelligence')));
 const cover=navalJobEffect(s,sponsor,'intelligence');
 const chance=Math.max(.01,Math.min(.28,.02+patrolCount*.04+counterintelligence*.02-cover*.015));
 if(rng(s)>=chance)return;
 p.backer=null;s.factions[sponsor].legitimacy=Math.max(0,s.factions[sponsor].legitimacy-3);
 for(const victim of victims){const key=[sponsor,victim].sort().join(':');s.relations[key]=Math.max(-100,(s.relations[key]??0)-4)}
 report(s,{kind:'scandal',zone:p.zone,owner:sponsor,victims,relationLoss:4,pirateId:p.id});
 if(sponsor===s.player)log(s,'Secret pirate support was exposed; legitimacy and foreign relations fell.','秘密资助海盗曝光，合法性及对外关系下降。');
 else if(victims.includes(s.player))log(s,'Evidence linked a foreign court to pirates in your waters; relations fell.','证据显示外国宫廷资助了本国海域的海盗；双方关系下降。');
}
export function advanceNaval(s,log=()=>{}){initializeNaval(s);if(!s.naval)return;const n=s.naval,avoidedNavalBattles=new Set(),blockadedReturns=new Set(),transportArrivals=[];reportInterruptedGrainShortages(s,log);advanceWagons(s,log);consumeMaritimeProvisions(s);expireMarketSupport(s);produceGoods(s);for(const j of [...n.jobs]){const p=s.world?.characters?.[j.characterId],budget=s.factions[j.owner];if(!p?.alive||p.faction!==j.owner||j.port&&s.regions.find(r=>r.id===j.port)?.owner!==j.owner){n.jobs.splice(n.jobs.indexOf(j),1);continue}if(j.remaining>0){j.remaining--;continue}budget.treasury=Math.max(-100,budget.treasury-1);if(budget.treasury<0)p.loyalty=Math.max(0,p.loyalty-1);j.experience=(j.experience||0)+1;if(j.experience%12===0){const skill=navalSkill(p,j.kind);p.navalSkills[j.kind]=Math.min(100,skill+2)}}
 for(const f of n.fleets)finalizeDestroyedFleet(s,f,log);
for(const q of [...n.queues]){
 const yard=s.regions.find(r=>r.id===q.port);
 if(yard?.owner!==q.owner||!yard.buildings?.includes('shipyard')){
  n.queues.splice(n.queues.indexOf(q),1);
  if(q.owner===s.player)log(s,'Shipbuilding stopped when the shipyard was lost.','船厂失守，造船工程中止。');
  continue;
 }
 if(shipyardWorkers(yard)<SHIPYARD_MIN_WORKERS){
  if(q.stalledReason!=='workers'&&q.owner===s.player)log(s,'Shipbuilding paused: the port has too few workers. The crew remains reserved.','港口劳动力不足，造船暂停；已征募水手仍予保留。');
  q.stalledReason='workers';continue;
 }
 if(q.stalledReason==='workers'&&q.owner===s.player)log(s,'Shipbuilding resumed as port labor recovered.','港口劳动力恢复，造船继续。');
 q.stalledReason=null;q.remaining--;
 if(q.remaining>0)continue;
 n.queues.splice(n.queues.indexOf(q),1);
 const available=x=>x.owner===q.owner&&x.port===q.port&&!x.order&&!x.reserve;
 // A named squadron waited in port for this hull. Never deliver it remotely.
 let f=(q.aiFleetId&&n.fleets.find(x=>x.id===q.aiFleetId&&available(x)))||n.fleets.find(available);
 if(!f){f=makeFleet(`fleet-${n.nextFleet++}`,[`Fleet at ${site(q.port)?.site[0]||q.port}`,`${site(q.port)?.site[1]||q.port}舰队`],q.owner,q.port,{});n.fleets.push(f)}
 const existingShips=ships(f);f.ships[q.type]=(f.ships[q.type]||0)+1;
 f.hull=existingShips?Math.round((f.hull*existingShips+100)/(existingShips+1)):100;
 f.sailors+=SHIPS[q.type].crew;
 if(q.owner===s.player)log(s,`A ${SHIPS[q.type].name[0]} was launched at ${site(q.port)?.site[0]}.`,`${SHIPS[q.type].name[1]}在${site(q.port)?.site[1]}下水。`);
}
 const evacuated=new Set();
 updatePursuitOrders(s,log);updateEscortOrders(s);updateScreens(s,log);
 for(const f of n.fleets){
  const lostHarbor=f.port&&s.regions.find(r=>r.id===f.port)?.owner!==f.owner;
  if(!lostHarbor&&(!f.reserve||f.port))continue;
  const formerPort=f.port,wasReserve=!!f.reserve,oldUpkeep=fleetUpkeepDue(f);
  f.reserve=false;f.mobilizing=0;f.port=null;
  if(wasReserve){evacuated.add(f.id);f.hull=Math.max(20,f.hull-8)}
  if(f.owner===s.player){
   const upkeep=fleetUpkeepDue(f);
   const reserveSaving=formerPort?upkeep-fleetUpkeepDue({...f,port:formerPort,reserve:true}):0;
   report(s,{kind:'harbor-lost',reserveSaving,owner:f.owner,fleetId:f.id,fleetName:f.name,port:formerPort,zone:f.zone,wasReserve,oldUpkeep,upkeep});
   recordEvent(s,{type:'navalHarborLost',reserveSaving,category:'military',severity:'major',factionId:f.owner,regionId:formerPort,fleetId:f.id,fleetName:f.name,wasReserve,oldUpkeep,upkeep});
   if(wasReserve&&upkeep===oldUpkeep)log(s,'The fleet lost its harbor and left reserve with hull damage. Upkeep is unchanged.','舰队失去港口，仓促出港，船况受损。维护费不变。');
   else log(s,wasReserve?`The fleet lost its safe harbor and left reserve at reduced readiness. Monthly upkeep rose from ${oldUpkeep}¤ to ${upkeep}¤. If a friendly port is reachable, return and lay up to reduce the cost.`:'The fleet lost its harbor and sailed offshore.',wasReserve?`舰队失去安全港，仓促出港，船况受损。每月维护费从${oldUpkeep}¤升至${upkeep}¤；如有可抵达的友方港口，可返航并封存以降低开支。`:'舰队失去港口，驶往近海。');
  }
 }
 for(const f of n.fleets)if(f.order?.kind==='raid'&&!hostileTradeRoute(s,f.owner,n.routes.find(r=>r.id===f.order.target))){f.order=null;if(f.owner===s.player)log(s,'The trade raid ended because its route no longer serves an enemy.','商路不再涉及敌方，袭扰命令已结束。')}
 for(const f of n.fleets){
  reviewPickup(s,f);
  const order=f.order;
  if(order?.kind!=='return')continue;
  const oldPort=order.targetPort;
  const held=oldPort&&s.regions.some(r=>r.id===oldPort&&r.port&&r.owner===f.owner);
  if(held&&(f.owner===s.player||!isPortBlockaded(s,oldPort)))continue;
  const home=nearestFriendlyPort(s,f,null,true);
  if(held&&(!home||isPortBlockaded(s,home.port)))continue;
  delete order.blocked;
  if(!home){
   order.target=null;order.targetPort=null;order.path=[];
   const army=s.armies.find(a=>a.id===order.armyId&&a.move?.returning&&a.move.transportFleetId===f.id);
   if(army){army.move.to=null;army.move.final=null}
   if(oldPort&&f.owner===s.player)log(s,army?'The return harbor was lost; the troop convoy is waiting offshore for a friendly port.':'The return harbor was lost; the fleet is waiting offshore with its cargo.',army?'返航港口失守，运兵舰队正在近海等待友方港口。':'返航港口失守，舰队携货在近海等待。');
   continue;
  }
  order.target=home.port;order.targetPort=home.port;order.path=home.path;
  const army=s.armies.find(a=>a.id===order.armyId&&a.move?.returning&&a.move.transportFleetId===f.id);if(army){army.move.to=home.port;army.move.final=home.port}
  if(oldPort&&f.owner===s.player)log(s,'The return harbor was lost; the fleet diverted to another friendly port.','返航港口失守，舰队改驶另一友方港口。');
 }
 for(const f of n.fleets){if(!ships(f))continue;const budget=s.factions[f.owner];if(f.pendingCommanderId){f.pendingMonths--;if(f.pendingMonths<=0){const person=s.world?.characters?.[f.pendingCommanderId];if(person?.alive&&person.faction===f.owner&&!person.missing){f.commanderId=f.pendingCommanderId;f.morale=Math.min(100,f.morale+2)}f.pendingCommanderId=null;f.pendingMonths=0}}const upkeep=fleetUpkeepDue(f);budget.treasury=Math.max(-100,budget.treasury-upkeep);if(budget.treasury<0){f.morale=moraleAfterLoss(f.morale,3,10);const commander=s.world?.characters?.[f.commanderId];if(commander)commander.loyalty=Math.max(0,commander.loyalty-1)}if(f.port){const dock=s.regions.find(r=>r.id===f.port);f.supply=Math.min(100,f.supply+25+(dock?.buildings?.includes('naval-depot')?12:0)+navalJobEffect(s,f.owner,'harbor',f.port)*4);
 if(f.hull<100){
  const repair=hullRepairPlan(s,f,f.port,budget.treasury);
  if(repair.ready){
   budget.treasury-=repair.cost;
   s.development[f.owner].materials.timber-=repair.timber;
   f.hull=repair.nextHull;
  }
 }
 const crewNeeded=Object.entries(f.ships).reduce((n,[type,count])=>n+(SHIPS[type]?.crew||0)*count,0)-f.sailors;if(!f.reserve&&crewNeeded>0&&budget.treasury>=2&&budget.manpower>0){const recruited=Math.min(30,crewNeeded,budget.manpower);budget.treasury-=2;budget.manpower-=recruited;f.sailors+=recruited}const training=dock?localBuildingEffects(dock).navalExperience||0:0;if(!f.reserve&&training>0&&transportCrewReady(f))f.experience=Math.min(100,f.experience+training)}else{f.supply=Math.max(0,f.supply-fleetSupplyBurn(s,f));if(f.supply===0)f.morale=moraleAfterLoss(f.morale,3,10)}maritimeHazards(s,f,log);rerouteCargoReturn(s,f);const order=f.order;if(!order||order.kind==='transport'&&order.arrived)continue;if(order.path.length){for(let step=0;step<fleetSpeed(f)&&order.path.length;step++){f.zone=order.path.shift();if(order.kind==='transport')order.departed=true}f.port=null}else if(order.targetPort){f.zone=portZone(order.targetPort);if(order.kind==='return'){if(!dockReturningFleet(s,f,order,log)&&isPortBlockaded(s,order.targetPort))blockadedReturns.add(f.id)}else if(order.kind==='transport')transportArrivals.push([f,order])}}
 for(const f of n.fleets)finalizeDestroyedFleet(s,f,log);
 // All movement precedes observations. A contact sailing into the zone
 // this month can be detected regardless of fleet roster order.
 const scouts=n.fleets.filter(f=>f.order?.kind==='recon'&&!f.order.path.length&&ships(f)&&f.hull>0)
  .sort((a,b)=>a.id.localeCompare(b.id));
 for(const f of scouts){
  resolveReconOrder(s,f,avoidedNavalBattles,log);
  f.lastSweep={zone:f.zone,year:s.year,month:s.month};
  f.order=null;
 }
 // Resolve docking after every fleet has moved, so fleet array order cannot
 // let an inbound transport slip past a newly established blockade.
 const waitingTransports=[];
 for(const [ship,order] of transportArrivals){
  if(ship.order!==order||!ships(ship)||ship.hull<=0)continue;
  if(!markTransportArrival(s,ship,order))waitingTransports.push([ship,order]);
 }
  // Sharing a sea zone does not expose a fleet sheltered in harbor to an
  // open-water encounter. It must sortie before a patrol can engage it.
  const resolvedEncounters=new Set();
  for(const a of n.fleets)for(const b of n.fleets){
   const key=encounterKey(a.id,b.id);
   if(a.id>=b.id||!ships(a)||!ships(b)||a.zone!==b.zone||!atWar(s,a.owner,b.owner)||avoidedNavalBattles.has(key)||resolvedEncounters.has(key)||a.port||b.port)continue;
   const sideA=battleGroup(s,a),sideB=battleGroup(s,b);
   if(sideA.length>1||sideB.length>1){
    resolveCoordinatedBattle(s,sideA,sideB,a.zone,log);
    for(const own of sideA)for(const enemy of sideB)resolvedEncounters.add(encounterKey(own.id,enemy.id));
   }else resolveBattle(s,a,b,a.zone,log);
  }
 // A successful escort may have opened the harbor during this very encounter.
 for(const [ship,order] of waitingTransports){
  if(ship.order!==order||!ships(ship)||ship.hull<=0||ship.zone!==portZone(order.targetPort))continue;
  if(!markTransportArrival(s,ship,order)&&!order.blocked){
   order.blocked=true;
   if(ship.owner===s.player)log(s,'The harbor is blockaded. Reinforcements remain aboard until the sea approach clears.','港口遭封锁，增援部队须留船等待航道恢复。');
  }
 }
 // A returning squadron must clear an active blockade in open water before
 // docking. Keep its cargo and embarked army aboard while the harbor is closed.
 for(const f of n.fleets){
  const order=f.order;
  if(!blockadedReturns.has(f.id)||order?.kind!=='return'||f.port||!ships(f)||f.hull<=0||order.path.length||f.zone!==portZone(order.targetPort))continue;
  if(!dockReturningFleet(s,f,order,log)&&!order.blocked&&isPortBlockaded(s,order.targetPort)){
   order.blocked=true;
   if(f.owner===s.player)log(s,'An enemy blockade keeps the returning fleet outside the harbor.','敌舰封锁阻止返航舰队进入港口。');
  }
 }
 // Freight staging uses the same sea movement and encounter phase as a fleet.
 // A merchant docks only after surviving the final open-water passage.
 for(const f of n.fleets.filter(f=>f.order?.kind==='freight'&&!f.order.path.length&&ships(f)&&f.hull>0)){
  const order=f.order,route=n.routes.find(r=>r.id===order.target);
  if(f.zone!==portZone(order.targetPort))continue;
  f.order=null;
  if(route?.from===order.targetPort&&freightRouteOpen(s,f.owner,route)&&!isPortBlockaded(s,route.from)){
   f.port=order.targetPort;
   if(f.owner===s.player)log(s,'Merchant vessels reached the contracted departure harbor and can carry cargo.','商船抵达合同出发港，可以装载货物。');
  }else{
   const home=s.regions.filter(r=>r.owner===f.owner&&r.port).map(r=>({id:r.id,path:seaRoute(f.zone,portZone(r.id))})).filter(r=>r.path).sort((a,b)=>a.path.length-b.path.length)[0];
   if(home)orderFleet(s,f.owner,f.id,'return',home.id);
   if(f.owner===s.player)log(s,'Merchant staging ended because the trade harbor or contract changed; the vessels are returning if a friendly port is reachable.','商船调动因出发港或合同变化而终止；若有可达的己方港口，船队正在返航。');
  }
 }
 updateScreens(s,log,true);
 finishMaritimeSupply(s,log);
 for(const p of n.pirates){const patrol=n.fleets.filter(f=>f.zone===p.zone&&!f.port&&!f.reserve&&!f.mobilizing&&f.hull>0&&f.sailors>0&&warshipCount(f)>0&&['patrol','escort','intercept'].includes(f.order?.kind));if(patrol.length){if(p.ships>0&&p.pressure>=24){for(const owner of new Set(patrol.map(f=>f.owner))){if(p.ships<=0||p.pressure<24)break;resolvePirateClash(s,p,patrol.filter(f=>f.owner===owner),log)}}else p.pressure=Math.max(0,p.pressure-patrol.length*5)}else p.pressure=p.ships>0?Math.min(70,p.pressure+1):Math.max(0,p.pressure-2);reviewPirateSponsorship(s,p,patrol,log)}
 advanceTradeVoyages(s,log);for(const route of [...n.routes].sort((a,b)=>(a.lastDispatch?a.lastDispatch.year*12+a.lastDispatch.month:-Infinity)-(b.lastDispatch?b.lastDispatch.year*12+b.lastDispatch.month:-Infinity)))dispatchTradeVoyage(s,route,log);
 settleAIMerchantDisputes(s);
 for(const f of n.fleets){
  const mission=f.order?.kind,endedBlockade=mission==='blockade'&&!blockadePower(f);
  const exhaustedStation=!f.port&&f.supply<20&&['patrol','escort','screen','intercept','raid'].includes(mission);
  if(!endedBlockade&&!exhaustedStation)continue;
  // A long station no longer has operational effect without stores. Route its
  // squadron home instead of silently consuming morale offshore forever.
  const targetPort=f.order.targetPort,exhausted=f.supply<20&&!f.port,kind=mission==='blockade'?'blockade-ended':'station-ended';
  const home=exhausted?s.regions.filter(r=>r.owner===f.owner&&r.port&&!isPortBlockaded(s,r.id))
   .map(r=>({id:r.id,path:seaRoute(f.zone,portZone(r.id))})).filter(x=>x.path)
   .sort((a,b)=>a.path.length-b.path.length||a.id.localeCompare(b.id))[0]:null;
  if(home&&orderFleet(s,f.owner,f.id,'return',home.id).ok){
   report(s,{kind,mission,owner:f.owner,fleetId:f.id,fleetName:f.name,zone:f.zone,targetPort,to:home.id,reason:'stores'});
   if(f.owner===s.player)log(s,mission==='blockade'?'The blockade ended as stores ran out. The fleet is returning to a friendly harbor.':'The sea mission ended as stores ran out. The fleet is returning to a friendly harbor.',mission==='blockade'?'补给耗尽，封锁结束；舰队正返航至友方港口。':'补给耗尽，海上任务结束；舰队正返航至友方港口。');
  }else{
   f.order=null;
   report(s,{kind,mission,owner:f.owner,fleetId:f.id,fleetName:f.name,zone:f.zone,targetPort,reason:exhausted?'stores':'warships'});
   if(f.owner===s.player)log(s,exhausted?`${mission==='blockade'?'The blockade':'The sea mission'} ended as stores ran out. No friendly harbor is reachable; order the fleet when a route opens.`:'The blockade ended: the fleet lacks fit, crewed warships.',exhausted?`${mission==='blockade'?'封锁':'海上任务'}因补给耗尽而结束。暂时无法抵达友方港口；航路恢复后请重新下令。`:'封锁已结束：舰队缺少可用且有足够水手的战船。');
  }
 }
 // Harbor observers can see a squadron actively blocking their own port.
 // Refresh only an approximate low-confidence range, so the player and AI
 // share the same dated evidence without learning other offshore fleets.
 for(const f of n.fleets){
  const target=f.order?.kind==='blockade'&&f.order.targetPort;
  const harbor=target&&s.regions.find(r=>r.id===target);
  if(!harbor||!blockadeContribution(s,f,harbor)||!isPortBlockaded(s,target))continue;
  const earlier=s.naval.intel[harbor.owner]?.[f.id],age=earlier?maritimeReportAge(s,earlier):Infinity;
  if(earlier?.source==='recon'&&age>=0&&age<=1)continue;
  observe(s,harbor.owner,f,'harbor');
 }
 for(const f of n.fleets){if(f.mobilizing){f.mobilizing--;if(f.mobilizing<=0){f.mobilizing=0;f.reserve=false;f.morale=Math.min(100,f.morale+2);if(f.owner===s.player)log(s,'The fleet has completed mobilization and can receive orders.','舰队完成整备，可以接受命令。')}}}
 for(const owner of Object.keys(s.factions).filter(x=>x!==s.player&&x!=='rebels')){
  const transportQueued=aiTransportShipbuilding(s,owner);
  aiMerchantRelocation(s,owner);
  for(const f of n.fleets.filter(x=>x.owner===owner&&ships(x)))aiNavalOrders(s,owner,f,evacuated.has(f.id));
  if(transportQueued||s.month!==1||s.factions[owner].treasury<=90||aiNavalCashflow(s,owner)<=0)continue;
  // A quiet dock with a reserve used to launch a new light squadron every
  // January. Use the existing hulls before ordering another routine build.
  const atPeace=!s.wars.some(w=>w.includes(owner));
  if(atPeace&&n.fleets.some(f=>f.owner===owner&&warshipCount(f)>0&&(f.reserve||f.mobilizing||!f.order)))continue;
  if(n.queues.some(q=>q.owner===owner&&BLOCKADE_WARSHIPS.includes(q.type)))continue;
  const dock=s.regions.find(r=>r.owner===owner&&r.buildings?.includes('shipyard'));
  if(dock)queueShip(s,owner,dock.id,'light');
 }
 for(const owner of Object.keys(s.factions).filter(x=>x!==s.player&&x!=='rebels'))aiWagonOrders(s,owner);
 advanceNavalCaptives(s,log);
}
export function supportPirates(s,owner,id){initializeNaval(s);const p=s.naval.pirates.find(x=>x.id===id),f=s.factions[owner];if(!p||!f||f.treasury<12||p.backer===owner)return {ok:false,reason:'resources'};f.treasury-=12;p.backer=owner;p.ships=Math.max(1,p.ships);p.pressure=Math.min(70,p.pressure+8);return {ok:true}}
