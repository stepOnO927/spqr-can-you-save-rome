import {SOUTHERN_COURTS,southernSeat} from './southern-route.js';
import {REGIONS,ROUTES} from './data.js?v=world-main-merge-1';
import {knownAgreement as activeAgreement,knownRelation} from './treaty-observation.js?v=treaty-observation-1';
import {sendAgreementProposal} from './agreement-negotiations.js?v=world-main-merge-1';
import {ROUTES as EURASIAN_ROUTES,REGIONS as EURASIAN_REGIONS} from './han/data.js?v=world-main-merge-1';
import {createFictionalPerson,recordLifeEvent} from './dynasties.js?v=world-main-merge-1';
import {generateFictionalName} from './fictional-names.js?v=world-main-merge-1';
import {reportedControl} from './control-intelligence.js?v=world-main-merge-1';
import {COMMODITIES,marketPrice,produceMarketGood} from './market-goods.js?v=world-main-merge-1';
import {agriculturalDisruption,agriculturalProduction} from './war-economy.js?v=world-main-merge-1';
import {merchantMarketObservation} from './trade-intelligence.js?v=world-main-merge-1';
import {commercialLeagueTradeAccess} from './commercial-leagues.js?v=city-league-2';
import {discoverMerchantRouteLead} from './local-discovery.js?v=world-main-merge-1';
export {COMMODITIES,marketPrice};
export const TARIFF_POLICIES=Object.freeze({low:.02,standard:.05,high:.15});

// One unit is an economic batch, not a single animal or artifact. Prices use
// the campaign's treasury scale. Production and consumption remain separate
// from the older aggregate food/tax economy until that economy is migrated.
const month=s=>s.year*12+s.month;
const clamp=(n,low,high)=>Math.min(high,Math.max(low,n));
const region=(s,id)=>s.regions.find(r=>r.id===id);
const openingOwner=new Map(REGIONS.map(r=>[r.id,r.owner]));
const atWar=(s,a,b)=>a!==b&&s.wars.some(w=>w.includes(a)&&w.includes(b));
const tradeAccess=(s,a,b)=>!!activeAgreement(s,a,b,'trade')||commercialLeagueTradeAccess(s,a,b);
// Domestic courts may dissolve before a shipment ordered under them settles.
// Preserve the payment in the same ledger used for other absent payees.
function creditShipmentPayment(s,owner,amount){
 if(s.factions[owner])s.factions[owner].treasury+=amount;
 else s.markets.transitTreasury[owner]=(s.markets.transitTreasury[owner]||0)+amount;
}
// Reuse the existing Han map's roads. Only the endpoints that denote the
// campaign's broader economic theaters are aliased; all other kingdoms keep
// their own transit identities and never become Han or Parthian provinces.
const HAN_MARKETS={changan:'hanGuanzhong',henan:'hanHenan',shu:'hanShu',dunhuang:'hanHexi',shanshan:'shanshanOasis',ecbatana:'media',ctesiphon:'parthia',parthia:'hecatompylos',aria:'aria',margiana:'merv'};
const silkId=id=>HAN_MARKETS[id]||`silk:${id}`;
const silkNodes=new Map(EURASIAN_REGIONS.filter(r=>!HAN_MARKETS[r.id]).map(r=>[silkId(r.id),r]));
// Reuse the existing caravan durations and customs regime on the three
// newly traversable military edges. A second, faster road would let traders
// bypass the current controller. Older manifests retain their original IDs.
const oldStops=new Map([['silk:parthia','hecatompylos'],['silk:aria','aria'],['silk:margiana','merv']]);
const marketId=id=>oldStops.get(id)??id;
const caravanLinks=EURASIAN_ROUTES.map(r=>({a:silkId(r.a),b:silkId(r.b),kind:r.kind,months:r.months,network:'silk'})).filter(r=>r.a!==r.b);
const corridor=new Set(oldStops.values());
const tradeLinks=[
 ...ROUTES.filter(([a,b])=>!corridor.has(a)&&!corridor.has(b)&&!southernSeat(a)&&!southernSeat(b)).map(([a,b,kind])=>({a,b,kind:kind||'land',months:kind==='sea'||kind==='frontier'?3:null,network:'campaign'})),
 ...caravanLinks
];
// Caravan links keep their own durations. Only an integrated campaign
// resolves oasis stops to operational theaters. A change of occupation must
// affect every trader on that road without changing classic manifests.
const seats=new Map(SOUTHERN_COURTS.map(c=>['silk:'+c.seat,c.seat]));
function buildNeighbors(linked){
 const graph=new Map(),resolve=id=>linked?seats.get(id)??id:id;
 for(const link of tradeLinks){
  for(const [from,to] of [[resolve(link.a),resolve(link.b)],[resolve(link.b),resolve(link.a)]]){
   if(!graph.has(from))graph.set(from,[]);
   graph.get(from).push({link,to});
  }
 }
 return graph;
}
const standardTrade=buildNeighbors(false),southernTrade=buildNeighbors(true);
const neighborsFor=s=>s.eurasia?southernTrade:standardTrade;
const node=(s,id)=>region(s,marketId(id))||silkNodes.get(id);
export const tradeRouteName=(s,id)=>node(s,id)?.name||[id,id];
const relationValue=(s,a,b)=>knownRelation(s,a,b);
function permitted(s,owner,buyer,seller,network,viewer=null){
 if(!owner||owner===buyer||owner===seller)return true;
 if(viewer)return network==='silk'?relationValue(s,viewer,owner)>=-35:tradeAccess(s,viewer,owner);
 if(network==='silk')return relationValue(s,owner,buyer)>=-35&&relationValue(s,owner,seller)>=-35;
 return tradeAccess(s,owner,buyer)&&tradeAccess(s,owner,seller);
}

function profile(r,good){
 const east=r.id.startsWith('han'),egypt=r.id.startsWith('egypt');
 const production={
  grain:Math.max(1,Math.floor((r.food||0)/2)),
  provisions:(r.food||0)>=4?1:0,
  livestock:['numidia','mauretania','galatia'].includes(r.id)?3:r.terrain==='plain'?2:1,
  horses:['parthia','media','merv','bactra','armenia','numidia','mauretania','shanshanOasis','hanHexi'].includes(r.id)?3:0,
  iron:['media','armenia','galatia','hanShu','hanHenan','cisalpine'].includes(r.id)?2:r.terrain==='hills'?1:0,
  weapons:r.buildings?.includes('metalworking')||['roma','cisalpine','media','egypt'].includes(r.id)?1:0,
  copper:['media','armenia','galatia','hanShu','hanHenan','cisalpine'].includes(r.id)?2:r.terrain==='hills'||r.terrain==='mountain'?1:0,
  stone:['hills','mountain'].includes(r.terrain)?2:0,
  timber:r.terrain==='forest'?4:r.terrain==='hills'?2:1,
  silk:east?2:0,
  wool:['hecatompylos','numidia','mauretania','galatia','shanshanOasis'].includes(r.id)?3:r.terrain==='hills'?1:0,
  jade:r.id==='yutian'?2:0,
  papyrus:egypt?3:0
 }[good];
 const consumption={grain:Math.max(1,Math.floor((r.supply||8)/6)),provisions:0,livestock:1,horses:1,iron:1,weapons:0,copper:1,stone:0,timber:1,silk:0,wool:r.supply>=8?1:0,jade:r.tax>=6?1:0,papyrus:0}[good];
 const stock=['weapons','provisions'].includes(good)?production*2+(good==='weapons'&&r.owner?1:0):production===0&&['wool','jade'].includes(good)?0:Math.max(0,production*4+2-consumption);
 return {production,consumption,stock,price:COMMODITIES[good].basePrice};
}
export function initializeFrontierMarket(s,r){
 const goods=Object.fromEntries(Object.keys(COMMODITIES).map(good=>[good,{...profile(r,good),stock:0}]));
 s.markets.regions[r.id]={id:r.id,goods,disruption:0};
}
export function initializeMarkets(s){
 const markets=s.markets||={regions:{},saleOrders:[],nextSaleOrder:1,shipments:[],transactions:[],nextShipment:1,supplyContracts:[],nextSupplyContract:1,tariffs:{},exportRestrictions:{},lastTick:null,transportSpent:0,transitTreasury:{},merchants:{},merchantFees:0};
 markets.regions||={};if(!Array.isArray(markets.saleOrders))markets.saleOrders=[];if(!Number.isSafeInteger(markets.nextSaleOrder)||markets.nextSaleOrder<1)markets.nextSaleOrder=1;markets.shipments||=[];markets.transactions||=[];markets.tariffs||={};markets.exportRestrictions||={};markets.nextShipment||=1;markets.transportSpent??=0;markets.transitTreasury||={};
 for(const [owner,rate] of Object.entries(markets.tariffs))markets.tariffs[owner]=Number.isFinite(rate)?clamp(rate,0,.3):TARIFF_POLICIES.standard;
 for(const [owner,goods] of Object.entries(markets.exportRestrictions))markets.exportRestrictions[owner]=Array.isArray(goods)?[...new Set(goods.filter(good=>Object.hasOwn(COMMODITIES,good)))]:[];
 markets.merchants||={};markets.merchantFees??=0;markets.merchantPrivileges||={};markets.merchantPrivilegeFees??=0;
 if(!Array.isArray(markets.supplyContracts))markets.supplyContracts=[];
 if(!Number.isSafeInteger(markets.nextSupplyContract)||markets.nextSupplyContract<1)markets.nextSupplyContract=1;
 while(markets.supplyContracts.some(contract=>contract.id===`supply:${markets.nextSupplyContract}`))markets.nextSupplyContract++;
 markets.diplomacy||={attempts:[],nextAt:{},lastTick:null};
 markets.diplomacy.attempts||=[];markets.diplomacy.nextAt||={};
 for(const [buyer,ids] of Object.entries(markets.merchants))if(!Array.isArray(ids))markets.merchants[buyer]=ids?[ids]:[];
 for(const r of s.regions){
  const market=markets.regions[r.id]||={id:r.id,goods:{},disruption:0};market.goods||={};
  for(const good of Object.keys(COMMODITIES)){const item=market.goods[good]||=profile(r,good);item.produced??=0;item.consumed??=0;item.surplusDiscarded??=0}
  markets.regions[r.id]=market;
 }
 // Earlier in-flight orders had no named carrier. Assign one once, while
 // retaining the original inventory reservation and escrow unchanged.
 for(const shipment of markets.shipments)if(['traveling','blocked'].includes(shipment.status)&&!shipment.merchantId&&s.factions[shipment.buyer])shipment.merchantId=merchantFor(s,shipment.buyer,shipment.origin,shipment.destination);
 return markets;
}

export function setTradeTariffPolicy(s,faction,policy){
 if(faction!==s.player||s.defeat||!s.regions.some(r=>r.owner===faction)||!Object.hasOwn(TARIFF_POLICIES,policy))return {ok:false,reason:'invalid'};
 const markets=initializeMarkets(s);markets.tariffs[faction]=TARIFF_POLICIES[policy];return {ok:true,policy,rate:markets.tariffs[faction]};
}

export function setTradeExportRestriction(s,faction,commodity,restricted){
 if(faction!==s.player||s.defeat||!s.regions.some(r=>r.owner===faction)||!Object.hasOwn(COMMODITIES,commodity)||typeof restricted!=='boolean')return {ok:false,reason:'invalid'};
 const markets=initializeMarkets(s),goods=markets.exportRestrictions[faction]||[];
 markets.exportRestrictions[faction]=restricted?[...new Set([...goods,commodity])]:goods.filter(good=>good!==commodity);
 return {ok:true,commodity,restricted};
}

export function postTradeSale(s,{origin,commodity,quantity,unitPrice}){
 const markets=initializeMarkets(s),from=region(s,origin),item=markets.regions[origin]?.goods?.[commodity];
 if(!s.player||from?.owner!==s.player||!Object.hasOwn(COMMODITIES,commodity)||!Number.isSafeInteger(quantity)||quantity<1||quantity>50||!Number.isSafeInteger(unitPrice)||unitPrice<1||unitPrice>1000)return {ok:false,reason:'invalid'};
 if(item.stock<quantity)return {ok:false,reason:'unavailable'};
 item.stock-=quantity;
 let id;do{id=`sale:${markets.nextSaleOrder++}`}while(markets.saleOrders.some(order=>order.id===id));
 const order={id,seller:s.player,origin,commodity,available:quantity,unitPrice,status:'open',year:s.year,month:s.month};
 markets.saleOrders.push(order);return {ok:true,order};
}

// All inflows share the production ledger. Deliveries and stranded
// caravans can arrive after this month's normal warehouse check.
function receiveStock(market,r,good,quantity){
 const item=market.goods[good];
 const capacity=Math.max(80,item.production*24)+(r?.buildings?.includes('market_halls')?20:0);
 const surplus=Math.max(0,item.stock+quantity-capacity);
 item.stock+=quantity-surplus;
 if(surplus)item.surplusDiscarded=(item.surplusDiscarded||0)+surplus;
 if(quantity)item.price=marketPrice(market,good);
 return surplus;
}

export function cancelTradeSale(s,id){
 const markets=initializeMarkets(s),order=markets.saleOrders.find(x=>x.id===id&&x.seller===s.player&&x.status==='open');
 if(!order||region(s,order.origin)?.owner!==s.player)return {ok:false,reason:'invalid'};
 receiveStock(markets.regions[order.origin],region(s,order.origin),order.commodity,order.available);
 order.available=0;order.status='cancelled';return {ok:true,order};
}

const merchantRouteKey=(origin,destination)=>`${origin}:${destination}`;
function merchantRouteExperience(person,origin,destination){return Math.max(0,Math.min(3,Number(person?.marketRoutes?.[merchantRouteKey(origin,destination)])||0))}

function availableMerchant(s,buyer,location,destination){
 const markets=s.markets,previous=markets.merchants[buyer]||[],free=previous.filter(id=>{const person=s.world.characters[id];return person?.alive&&person.faction===buyer&&person.location===location&&!person.marketReturn&&!markets.shipments.some(x=>x.merchantId===id&&['traveling','blocked'].includes(x.status))});
 free.sort((a,b)=>Number(activeMerchantPrivilege(s,b,buyer))-Number(activeMerchantPrivilege(s,a,buyer))||merchantRouteExperience(s.world.characters[b],location,destination)-merchantRouteExperience(s.world.characters[a],location,destination)||(s.world.characters[b].marketReputation||0)-(s.world.characters[a].marketReputation||0));
 return free[0]||null;
}

export function activeMerchantPrivilege(s,id,faction){
 const privilege=s.markets?.merchantPrivileges?.[id],person=s.world?.characters?.[id];
 return !!(privilege&&person?.alive&&person.faction===faction&&privilege.faction===faction&&(privilege.status==='pending'||month(s)<privilege.expiresAt));
}

export function grantMerchantPrivilege(s,id,duration=12){
 const markets=initializeMarkets(s),person=s.world?.characters?.[id],faction=s.player,fee=5;
 if(s.defeat||!faction||!person?.alive||person.faction!==faction||!(markets.merchants[faction]||[]).includes(id)||![12,24].includes(duration)||activeMerchantPrivilege(s,id,faction))return {ok:false,reason:'invalid'};
 if(s.factions[faction].treasury<fee)return {ok:false,reason:'treasury'};
 s.factions[faction].treasury-=fee;person.wealth=(person.wealth||0)+fee;markets.merchantPrivilegeFees+=fee;
 const privilege={merchantId:id,faction,createdAt:month(s),startsAt:null,expiresAt:null,status:'pending',duration,fee,transportDiscount:.2};
 markets.merchantPrivileges[id]=privilege;
 recordLifeEvent(s,id,'Received a limited caravan privilege from the court.','获宫廷授予有期限的商队特权。');
 return {ok:true,privilege};
}

function merchantFor(s,buyer,location,destination){
 const markets=s.markets,previous=markets.merchants[buyer]||[],available=availableMerchant(s,buyer,location,destination);
 if(available){s.world.characters[available].marketHome=location;return available}
 const homeland=s.regions.find(r=>r.owner===buyer)?.id||destination;
 const identity=generateFictionalName(s,{originFaction:buyer,location:homeland});
 const id=createFictionalPerson(s,{...identity,faction:buyer,birthYear:s.year-35,location,sex:'unknown',role:['Fictional merchant','虚构商人'],wealth:0,origin:'market_merchant'});
 const person=s.world.characters[id];person.institutionalOnly=true;person.profession='merchant';person.title=['Caravan merchant','商队商人'];person.marketHome=location;
 markets.merchants[buyer]=[...previous,id];
 return id;
}

function releaseMerchant(s,shipment,location){
 const person=shipment.merchantId&&s.world.characters[shipment.merchantId];if(!person?.alive)return null;
 person.location=location;
 const home=person.marketHome||shipment.origin;
 if(location===home)delete person.marketReturn;
 else {const months=shipment.legs.reduce((sum,leg)=>sum+leg.months,0);person.marketReturn={to:home,months,arrive:month(s)+months}}
 return person;
}

function advanceMerchantReturns(s,current){
 for(const [faction,ids] of Object.entries(s.markets.merchants))for(const id of ids){
  const person=s.world.characters[id],trip=person?.marketReturn;
  if(!person?.alive||!trip||current<trip.arrive)continue;
  if(!routeFor(s,person.location,trip.to,faction,faction)){trip.arrive=current+Math.max(1,trip.months||1);continue}
  person.location=trip.to;delete person.marketReturn;
 }
}

function routeFor(s,origin,destination,buyer,seller,{planFor=null}={}){
 origin=marketId(origin);destination=marketId(destination);
 const queue=[{id:origin,cost:0,path:[origin],legs:[]}],seen=new Map();
 const campaignNodes=new Map(s.regions.map(r=>[r.id,r]));
 while(queue.length){
  queue.sort((a,b)=>a.cost-b.cost);const current=queue.shift();
  if(current.id===destination)return current;
  if(seen.has(current.id)&&seen.get(current.id)<=current.cost)continue;seen.set(current.id,current.cost);
  for(const {link,to:next} of neighborsFor(s).get(current.id)||[]){
   const r=campaignNodes.get(next)||silkNodes.get(next);
   const owner=planFor&&campaignNodes.has(next)?reportedControl(s,planFor,next)?.owner??openingOwner.get(next):r?.owner;
   if(!r||!permitted(s,owner,buyer,seller,link.network,planFor)||atWar(s,owner,buyer)||atWar(s,owner,seller)||current.path.includes(next))continue;
   const duration=link.months??(r.terrain==='desert'?2:1);
   queue.push({id:next,cost:current.cost+duration,path:[...current.path,next],legs:[...current.legs,{from:current.id,to:next,kind:link.kind,network:link.network,months:duration}]});
  }
 }
 return null;
}

// A cargo already purchased at an exchange still needs the same political
// passage as any other market shipment. Its final carrier is hired by the
// buying court, so that court supplies both sides of the access check.
export function marketCarrierRoute(s,origin,destination,buyer,{planFor=null}={}){
 const from=node(s,origin),owner=planFor&&region(s,origin)?reportedControl(s,planFor,origin)?.owner??openingOwner.get(origin):from?.owner;
 if(!from||!permitted(s,owner,buyer,buyer,'campaign',planFor)||atWar(s,owner,buyer))return null;
 return routeFor(s,origin,destination,buyer,buyer,{planFor});
}
export function marketCarrierRouteOpen(s,route,buyer){
 if(!Array.isArray(route?.path)||!route.path.length||!marketCarrierRoute(s,route.path[0],route.path[0],buyer))return false;
 const legs=Array.isArray(route.legs)?route.legs:route.path.slice(0,-1).map((from,i)=>{const to=route.path[i+1],link=neighborsFor(s).get(marketId(from))?.find(x=>x.to===marketId(to))?.link;return link&&{from,to,network:link.network}});
 if(legs.length!==route.path.length-1)return false;
 return legs.every((leg,i)=>leg?.from===route.path[i]&&leg.to===route.path[i+1]&&marketCarrierLegOpen(s,leg,buyer));
}
export function marketCarrierLegOpen(s,leg,buyer){
 if(!leg||!neighborsFor(s).get(marketId(leg.from))?.some(x=>x.to===marketId(leg.to)&&x.link.network===leg.network))return false;
 return [leg.from,leg.to].every(id=>{const place=node(s,id),owner=place?.owner;return place&&permitted(s,owner,buyer,buyer,leg.network)&&!atWar(s,owner,buyer)});
}

export function quoteTrade(s,{seller,buyer,origin,destination,commodity,quantity,saleOrderId,contractId,bidPremium=0},{encounter=false}={}){
 const markets=initializeMarkets(s),from=region(s,origin),to=region(s,destination),stock=markets.regions[origin]?.goods?.[commodity];
 if(!COMMODITIES[commodity]||!Number.isSafeInteger(quantity)||quantity<1||quantity>20||!Number.isSafeInteger(bidPremium)||bidPremium<0||bidPremium>Math.ceil(COMMODITIES[commodity].basePrice*.5)||!from||!to||!s.factions[seller]||!s.factions[buyer]||from.owner!==seller||to.owner!==buyer||origin===destination)return {ok:false,reason:'invalid'};
 const sale=saleOrderId?markets.saleOrders.find(x=>x.id===saleOrderId):null;
 const contract=contractId?markets.supplyContracts.find(x=>x.id===contractId):null;
 if(contractId&&(!contract||contract.status!=='active'||month(s)<contract.nextDueAt||month(s)>=contract.expiresAt||saleOrderId||bidPremium||['seller','buyer','origin','destination','commodity','quantity'].some(key=>contract[key]!==({seller,buyer,origin,destination,commodity,quantity})[key])))return {ok:false,reason:'contract'};
 if(saleOrderId&&(!sale||sale.status!=='open'||sale.seller!==seller||sale.origin!==origin||sale.commodity!==commodity||sale.available<quantity||buyer===seller))return {ok:false,reason:'unavailable'};
 if(buyer!==seller&&markets.exportRestrictions[seller]?.includes(commodity))return {ok:false,reason:'export_restricted'};
 if(atWar(s,seller,buyer)||seller!==buyer&&(!tradeAccess(s,buyer,seller)||encounter&&!tradeAccess(s,seller,buyer)))return {ok:false,reason:'access'};
 if(!sale&&stock.stock<quantity)return {ok:false,reason:'unavailable'};
 const route=routeFor(s,origin,destination,buyer,seller,{planFor:encounter?null:buyer});if(!route)return {ok:false,reason:'route'};
 const unitPrice=(contract?.unitPrice??sale?.unitPrice??marketPrice(markets.regions[origin],commodity))+bidPremium,price=unitPrice*quantity;
 const carrier=availableMerchant(s,buyer,origin,destination),experience=carrier?merchantRouteExperience(s.world.characters[carrier],origin,destination):0;
 const privilegeDiscount=carrier&&activeMerchantPrivilege(s,carrier,buyer)?markets.merchantPrivileges[carrier].transportDiscount:0;
 const discount=Math.max(privilegeDiscount,experience?Math.min(.15,.05*experience):0);
 const transport=Math.max(1,Math.ceil(Math.ceil(route.cost*quantity/5)*(1-discount)));
 const customs=[...new Set(route.path.slice(1,-1).map(id=>!encounter&&region(s,id)?reportedControl(s,buyer,id)?.owner??openingOwner.get(id):node(s,id)?.owner).filter(owner=>owner&&owner!==seller&&owner!==buyer))];
 const tariffs=customs.map(owner=>({owner,amount:Math.ceil(price*clamp(markets.tariffs[owner]??.05,0,.3))}));
 const total=price+transport+tariffs.reduce((sum,t)=>sum+t.amount,0);
 if(s.factions[buyer].treasury<total)return {ok:false,reason:'treasury'};
 return {ok:true,unitPrice,price,transport,tariffs,total,route:route.path,legs:route.legs,months:route.cost,merchantId:carrier,merchantPrivilege:!!privilegeDiscount,merchantExperience:experience};
}

export function placeTradeOrder(s,request){
 const quote=quoteTrade(s,request,{encounter:true});if(!quote.ok)return quote;
 if(request.maxTotal!=null&&(!Number.isFinite(request.maxTotal)||quote.total>request.maxTotal))return {ok:false,reason:'price'};
 const markets=s.markets,source=markets.regions[request.origin].goods[request.commodity];
 const sale=request.saleOrderId?markets.saleOrders.find(x=>x.id===request.saleOrderId):null;
 const observation=request.buyer===s.player&&request.seller!==s.player?merchantMarketObservation(markets.regions[request.origin],request.commodity,{reserved:sale?.available||0,unitPrice:quote.unitPrice,year:s.year,month:s.month}):null;
 const merchantId=merchantFor(s,request.buyer,request.origin,request.destination);
 const privilege=markets.merchantPrivileges[merchantId];
 if(privilege?.status==='pending'&&activeMerchantPrivilege(s,merchantId,request.buyer)){privilege.status='active';privilege.startsAt=month(s);privilege.expiresAt=month(s)+privilege.duration}
 if(request.saleOrderId){const sale=markets.saleOrders.find(x=>x.id===request.saleOrderId);sale.available-=request.quantity;if(sale.available===0)sale.status='filled'}
 else source.stock-=request.quantity;
 s.factions[request.buyer].treasury-=quote.total;
 const shipment={id:`shipment:${markets.nextShipment++}`,seller:request.seller,buyer:request.buyer,merchantId,merchantExperience:quote.merchantExperience,saleOrderId:request.saleOrderId||null,contractId:request.contractId||null,origin:request.origin,destination:request.destination,commodity:request.commodity,quantity:request.quantity,price:quote.price,transport:quote.transport,tariffs:quote.tariffs,escrow:quote.total,route:quote.route,legs:quote.legs,leg:0,remaining:quote.legs[0].months,status:'traveling',year:s.year,month:s.month,...(observation?{marketObservation:observation}:{})};
 markets.shipments.push(shipment);
 if(request.contractId){const contract=markets.supplyContracts.find(x=>x.id===request.contractId);contract.shipments.push(shipment.id);contract.dispatched++;contract.consecutiveMisses=0;contract.nextDueAt=month(s)+contract.interval;contract.lastOutcome='dispatched'}
 return {ok:true,shipment,quote};
}

// A supply contract is a recurring obligation, never an upfront grant of
// goods or money. Every installment goes through the ordinary escrow and
// physical shipment rules at the agreed goods price; route costs are current.
export function proposeSupplyContract(s,{actor=s.player,seller,buyer,origin,destination,commodity,quantity,interval=3,duration=12}={}){
 const markets=initializeMarkets(s),now=month(s),fee=2;
 if(s.defeat||actor!==s.player||![seller,buyer].includes(actor)||seller===buyer||![3,6,12].includes(interval)||![6,12,24,36].includes(duration)||interval>duration||markets.supplyContracts.some(x=>x.status==='active'&&x.seller===seller&&x.buyer===buyer&&x.origin===origin&&x.destination===destination&&x.commodity===commodity))return {ok:false,reason:'invalid'};
 const quote=quoteTrade(s,{seller,buyer,origin,destination,commodity,quantity});if(!quote.ok)return quote;
 if(s.factions[actor].treasury<fee+(actor===buyer?quote.total:0))return {ok:false,reason:'treasury'};
 const recipient=actor===buyer?seller:buyer,source=markets.regions[origin].goods[commodity],destinationStock=markets.regions[destination].goods[commodity];
 if(relationValue(s,actor,recipient)<20||actor===buyer&&source.production<1||actor===seller&&destinationStock.stock>=Math.max(4,destinationStock.consumption*3+destinationStock.production))return {ok:false,reason:'declined'};
 let id;do{id=`supply:${markets.nextSupplyContract++}`}while(markets.supplyContracts.some(x=>x.id===id));
 const contract={id,actor,seller,buyer,origin,destination,commodity,quantity,unitPrice:quote.unitPrice,interval,duration,createdAt:now,nextDueAt:now,expiresAt:now+duration,negotiationCost:fee,obligations:['dispatch_on_schedule','prepay_each_shipment','honor_trade_access'],termination:'expiry, war, lost market, treaty loss, withdrawal, or repeated breach',breachPenalty:8,status:'active',consecutiveMisses:0,missed:0,dispatched:0,shipments:[],lastOutcome:null};
 markets.supplyContracts.push(contract);
 const first=placeTradeOrder(s,{seller,buyer,origin,destination,commodity,quantity,contractId:id,maxTotal:quote.total});
 if(!first.ok){markets.supplyContracts.pop();return first}
 s.factions[actor].treasury-=fee;
 return {ok:true,contract,shipment:first.shipment,quote:first.quote};
}

function supplyBreach(s,contract,actor,amount){
 const other=actor===contract.seller?contract.buyer:contract.seller,key=[actor,other].sort().join(':');
 s.relations[key]=Math.max(-100,(s.relations[key]??0)-amount);
 if(amount>=contract.breachPenalty){s.diplomaticCredibility||={};s.diplomaticCredibility[actor]=Math.max(0,(s.diplomaticCredibility[actor]??100)-amount)}
}

export function cancelSupplyContract(s,id,actor=s.player){
 const contract=initializeMarkets(s).supplyContracts.find(x=>x.id===id);
 if(!contract||contract.status!=='active'||actor!==s.player||![contract.buyer,contract.seller].includes(actor))return {ok:false,reason:'unavailable'};
 contract.status='withdrawn';contract.endedAt=month(s);contract.endedReason='withdrawal';supplyBreach(s,contract,actor,contract.breachPenalty);
 return {ok:true,contract};
}

function advanceSupplyContracts(s,now){
 for(const contract of s.markets.supplyContracts){
  if(contract.status!=='active')continue;
  if(now>=contract.expiresAt){contract.status='completed';contract.endedAt=now;continue}
  if(region(s,contract.origin)?.owner!==contract.seller||region(s,contract.destination)?.owner!==contract.buyer||!tradeAccess(s,contract.seller,contract.buyer)||atWar(s,contract.seller,contract.buyer)){
   contract.status='terminated';contract.endedAt=now;contract.endedReason='access_lost';continue;
  }
  if(now<contract.nextDueAt)continue;
  const request={seller:contract.seller,buyer:contract.buyer,origin:contract.origin,destination:contract.destination,commodity:contract.commodity,quantity:contract.quantity,contractId:contract.id};
  const result=placeTradeOrder(s,request);
  if(result.ok)continue;
  contract.missed++;contract.nextDueAt=now+contract.interval;contract.lastOutcome=result.reason;
  const responsible=result.reason==='treasury'?contract.buyer:['unavailable','export_restricted'].includes(result.reason)?contract.seller:null;
  contract.consecutiveMisses=responsible?contract.consecutiveMisses+1:0;
  if(responsible)supplyBreach(s,contract,responsible,2);
  if(responsible&&contract.consecutiveMisses>=2){contract.status='breached';contract.endedAt=now;contract.endedReason=result.reason;supplyBreach(s,contract,responsible,contract.breachPenalty)}
 }
}

function settleBlockedShipment(s,shipment){
 const markets=s.markets;
 // Roman market inventories exist only at campaign regions. A caravan that
 // cannot resume returns to the last such market it passed, including origin.
 const visited=(shipment.route||[]).slice(0,shipment.leg+1);
 const location=[...visited].reverse().find(id=>markets.regions[id])||shipment.origin;
 receiveStock(markets.regions[location],region(s,location),shipment.commodity,shipment.quantity);
 const refund=shipment.price+shipment.tariffs.reduce((sum,t)=>sum+t.amount,0);
 creditShipmentPayment(s,shipment.buyer,refund);
 const merchant=shipment.merchantId&&s.world.characters[shipment.merchantId];
 const fee=merchant?.alive?Math.min(shipment.transport,Math.ceil(shipment.transport/4)):0;
 if(merchant?.alive){merchant.wealth=(merchant.wealth||0)+fee;releaseMerchant(s,shipment,location)}
 markets.transportSpent+=shipment.transport-fee;markets.merchantFees+=fee;
 shipment.escrow=0;shipment.status='stranded';shipment.settledAt=month(s);shipment.returnedTo=location;
 markets.transactions.push({shipment:shipment.id,seller:shipment.seller,buyer:shipment.buyer,origin:shipment.origin,destination:location,merchantId:shipment.merchantId||null,merchantFee:fee,commodity:shipment.commodity,quantity:shipment.quantity,price:0,transport:shipment.transport,tariffs:[],refund,status:'stranded',year:s.year,month:s.month});
 if(markets.transactions.length>200)markets.transactions.shift();
 if(shipment.seller===s.player||shipment.buyer===s.player){
  const good=COMMODITIES[shipment.commodity].name,place=region(s,location)?.name||[location,location];
  s.log.unshift({year:s.year,month:s.month,en:`Blocked caravan settled: ${shipment.quantity} ${good[0]} batches returned to ${place[0]}; ${refund}¤ refunded, ${shipment.transport}¤ spent on transport.`,zh:`受阻商队已结算：${shipment.quantity}批${good[1]}退回${place[1]}；退还${refund}¤，运费支出${shipment.transport}¤。`});s.log=s.log.slice(0,80);
 }
}

function rerouteBlockedShipment(s,shipment){
 const leg=shipment.legs?.[shipment.leg];if(!leg||region(s,shipment.destination)?.owner!==shipment.buyer)return false;
 const detour=routeFor(s,leg.from,shipment.destination,shipment.buyer,shipment.seller);
 if(!detour?.legs.length)return false;
 const prefix=shipment.route.slice(0,shipment.leg+1),route=[...prefix,...detour.path.slice(1)];
 if(route.join('|')===shipment.route.join('|'))return false;
 const owners=[...new Set(route.slice(1,-1).map(id=>node(s,id)?.owner).filter(owner=>owner&&owner!==shipment.seller&&owner!==shipment.buyer))];
 const prepaid=new Map(shipment.tariffs.map(t=>[t.owner,t.amount]));
 const tariffs=owners.map(owner=>({owner,amount:prepaid.get(owner)??Math.ceil(shipment.price*clamp(s.markets.tariffs[owner]??.05,0,.3))}));
 const oldTariffs=shipment.tariffs.reduce((sum,t)=>sum+t.amount,0),newTariffs=tariffs.reduce((sum,t)=>sum+t.amount,0);
 const oldMonths=shipment.legs.slice(shipment.leg).reduce((sum,item)=>sum+item.months,0);
 const extraTransport=Math.ceil(Math.max(0,detour.cost-oldMonths)*shipment.quantity/5);
 const additional=extraTransport+newTariffs-oldTariffs,buyer=s.factions[shipment.buyer];
 if(!buyer||buyer.treasury<additional)return false;
 buyer.treasury-=additional;shipment.escrow+=additional;shipment.transport+=extraTransport;shipment.tariffs=tariffs;
 shipment.route=route;shipment.legs=[...shipment.legs.slice(0,shipment.leg),...detour.legs];shipment.remaining=detour.legs[0].months;
 shipment.status='traveling';shipment.blockedAt=null;
 (shipment.reroutes||=[]).push({at:month(s),from:leg.from,via:detour.path.slice(1),extraTransport,tariffChange:newTariffs-oldTariffs});
 if(shipment.buyer===s.player||shipment.seller===s.player){
  const place=tradeRouteName(s,leg.from);
  s.log.unshift({year:s.year,month:s.month,en:`Caravan rerouted from ${place[0]}; additional transport ${extraTransport}¤, customs change ${newTariffs-oldTariffs}¤.`,zh:`商队从${place[1]}改道；新增运费${extraTransport}¤，关税变化${newTariffs-oldTariffs}¤。`});s.log=s.log.slice(0,80);
 }
 return true;
}

export function advanceMarkets(s){
 const markets=initializeMarkets(s),current=month(s);if(markets.lastTick===current)return markets;
 markets.lastTick=current;
 for(const sale of markets.saleOrders)if(sale.status==='open'&&region(s,sale.origin)?.owner!==sale.seller){receiveStock(markets.regions[sale.origin],region(s,sale.origin),sale.commodity,sale.available);sale.available=0;sale.status='seized'}
 advanceMerchantReturns(s,current);
 for(const r of s.regions)for(const [good,item] of Object.entries(markets.regions[r.id].goods)){
  const produced=produceMarketGood(markets.regions[r.id],good,good==='grain'?agriculturalProduction(s,r,item.production):item.production);
  item.stock+=produced;item.produced+=produced;item.warDisrupted=good==='grain'&&agriculturalDisruption(s,r);
  const used=Math.min(item.stock,item.consumption);item.stock-=used;item.consumed+=used;
  item.shortage=item.consumption-used;
  receiveStock(markets.regions[r.id],r,good,0);
 }
 for(const market of Object.values(markets.regions))for(const [good,item] of Object.entries(market.goods))item.price=marketPrice(market,good);
 for(const shipment of markets.shipments.filter(x=>x.status==='traveling'||x.status==='blocked')){
  let leg=shipment.legs[shipment.leg],next=node(s,leg?.to);
  if(!leg||!next||!permitted(s,next.owner,shipment.buyer,shipment.seller,leg.network)||atWar(s,next.owner,shipment.buyer)||atWar(s,next.owner,shipment.seller)||shipment.leg===shipment.legs.length-1&&region(s,shipment.destination)?.owner!==shipment.buyer){
   if(rerouteBlockedShipment(s,shipment)){leg=shipment.legs[shipment.leg];next=node(s,leg.to)}
   else {
   if(shipment.status!=='blocked')(shipment.routeDisruptions||=[]).push({at:current,location:leg?.from||shipment.origin});
   shipment.status='blocked';shipment.blockedAt??=current;
   if(current-shipment.blockedAt>=12)settleBlockedShipment(s,shipment);
   continue;
   }
  }
  shipment.status='traveling';shipment.blockedAt=null;shipment.remaining--;if(shipment.remaining>0)continue;
  shipment.leg++;
  if(shipment.leg<shipment.legs.length){shipment.remaining=shipment.legs[shipment.leg].months;continue}
  const destination=region(s,shipment.destination);
  if(destination?.owner!==shipment.buyer){(shipment.routeDisruptions||=[]).push({at:current,location:shipment.legs[shipment.leg-1]?.from||shipment.origin});shipment.status='blocked';shipment.leg--;shipment.remaining=1;shipment.blockedAt??=current;continue}
  const destinationMarket=markets.regions[shipment.destination],destinationGood=destinationMarket.goods[shipment.commodity];
  const marketEffect={stockBefore:destinationGood.stock,priceBefore:marketPrice(destinationMarket,shipment.commodity)};
  const overflow=receiveStock(destinationMarket,destination,shipment.commodity,shipment.quantity);
  if(overflow)marketEffect.surplusDiscarded=overflow;
  marketEffect.stockAfter=destinationGood.stock;marketEffect.priceAfter=destinationGood.price;
  creditShipmentPayment(s,shipment.seller,shipment.price);
  for(const tariff of shipment.tariffs)creditShipmentPayment(s,tariff.owner,tariff.amount);
  const merchant=shipment.merchantId&&s.world.characters[shipment.merchantId],fee=merchant?.alive?Math.min(shipment.transport,Math.ceil(shipment.transport/4)):0;
  if(merchant?.alive){merchant.wealth=(merchant.wealth||0)+fee;merchant.marketRoutes||={};const key=merchantRouteKey(shipment.origin,shipment.destination);merchant.marketRoutes[key]=Math.min(3,merchantRouteExperience(merchant,shipment.origin,shipment.destination)+1);merchant.marketReputation=Math.min(100,(merchant.marketReputation||0)+1);releaseMerchant(s,shipment,shipment.destination);recordLifeEvent(s,merchant.id,`Delivered ${shipment.quantity} batches of ${shipment.commodity} to ${destination.name[0]}.`,`向${destination.name[1]}运抵${shipment.quantity}批${COMMODITIES[shipment.commodity].name[1]}。`)}
  markets.transportSpent+=shipment.transport-fee;markets.merchantFees+=fee;
  shipment.escrow=0;shipment.status='delivered';shipment.deliveredYear=s.year;shipment.deliveredMonth=s.month;
  const localLead=discoverMerchantRouteLead(s,shipment.buyer,shipment.route,shipment.id);
  markets.transactions.push({shipment:shipment.id,seller:shipment.seller,buyer:shipment.buyer,origin:shipment.origin,destination:shipment.destination,merchantId:shipment.merchantId||null,merchantFee:fee,commodity:shipment.commodity,quantity:shipment.quantity,price:shipment.price,transport:shipment.transport,tariffs:shipment.tariffs,marketEffect,year:s.year,month:s.month});
  if(markets.transactions.length>200)markets.transactions.shift();
  if(shipment.seller===s.player||shipment.buyer===s.player){const item=COMMODITIES[shipment.commodity].name;s.log.unshift({year:s.year,month:s.month,en:`${shipment.quantity} ${item[0]} trade batches reached ${destination.name[0]}.${localLead&&shipment.buyer===s.player?' The returning caravan brought one local lead from its route.':''}`,zh:`${shipment.quantity}批${item[1]}运抵${destination.name[1]}。${localLead&&shipment.buyer===s.player?'返程商队带回一条沿途地方线索。':''}`});s.log=s.log.slice(0,80)}
 }
 if(markets.shipments.length>300){const completed=markets.shipments.filter(x=>x.status==='delivered');const excess=markets.shipments.length-300;const remove=new Set(completed.slice(0,excess).map(x=>x.id));markets.shipments=markets.shipments.filter(x=>!remove.has(x.id))}
 advanceSupplyContracts(s,current);
 return markets;
}

// Courts can seek market access without inspecting another country's live
// stock. They use their own shortages, public geographic export reputation,
// the road network and the recipient's ordinary treaty decision.
export function advanceMarketDiplomacy(s,{autoplayPlayer=false}={}){
 if(s.month%6!==0)return [];
 const markets=initializeMarkets(s),now=month(s),diplomacy=markets.diplomacy;
 if(diplomacy.lastTick===now)return [];
 diplomacy.lastTick=now;
 const attempts=[];
 for(const buyer of Object.keys(s.factions).filter(id=>id!=='rebels'&&(autoplayPlayer||id!==s.player))){
  const owned=s.regions.filter(r=>r.owner===buyer),candidates=[];
  if(!owned.length||s.factions[buyer].treasury<12)continue;
  for(const destination of owned)for(const [commodity,item] of Object.entries(markets.regions[destination.id].goods)){
   // No region exports these manufactured goods at the reputation threshold
   // below, so do not search every foreign route for impossible candidates.
   if(commodity==='weapons'||commodity==='provisions')continue;
   const target=Math.max(4,item.consumption*3+item.production),deficit=target-item.stock;
   if(deficit<=0)continue;
   for(const origin of s.regions){
    const seller=reportedControl(s,buyer,origin.id)?.owner||openingOwner.get(origin.id),key=[buyer,seller].sort().join(':');
    if(!seller||seller==='rebels'||seller===buyer||seller===s.player&&!autoplayPlayer||!s.factions[seller]||tradeAccess(s,buyer,seller)||atWar(s,buyer,seller)||now<(diplomacy.nextAt[key]||-Infinity))continue;
    // Production potential is a public export reputation, not a reading of
    // the seller's current warehouse or concealed military resources.

    const reputation=profile(REGIONS.find(r=>r.id===origin.id)||origin,commodity).production;
    if(reputation<2)continue;
    const standing=relationValue(s,buyer,seller),distance=Math.hypot((origin.x||0)-(destination.x||0),(origin.y||0)-(destination.y||0))/100;
    candidates.push({seller,commodity,origin:origin.id,destination:destination.id,rough:deficit*3+reputation*2+standing/8-distance,key});
   }
  }
  candidates.sort((a,b)=>b.rough-a.rough||a.seller.localeCompare(b.seller)||a.commodity.localeCompare(b.commodity));
  let candidate=null;
  for(const option of candidates.slice(0,6)){
   const route=routeFor(s,option.origin,option.destination,buyer,option.seller,{planFor:buyer});
   if(!route)continue;
   const score=option.rough-route.cost;if(score>0&&(!candidate||score>candidate.score))candidate={...option,score};
  }
  if(!candidate)continue;
  const result=sendAgreementProposal(s,buyer,candidate.seller,'trade');
  diplomacy.nextAt[candidate.key]=now+12;
  const attempt={year:s.year,month:s.month,buyer,seller:candidate.seller,commodity:candidate.commodity,origin:candidate.origin,destination:candidate.destination,status:result.ok?'pending':result.reason,...(result.ok?{proposalId:result.id}:{})};
  diplomacy.attempts.push(attempt);attempts.push(attempt);
  if(diplomacy.attempts.length>100)diplomacy.attempts.shift();
 }
 return attempts;
}

// Buyers plan independently. A seller with scarce stock compares affordable
// bids before any buyer reserves goods; losing buyers may try another source.
// Every accepted bid still uses ordinary escrow, route and delivery settlement.
export function advanceMarketAI(s,{autoplayPlayer=false}={}){
 if(s.month%3!==0)return [];
 const markets=initializeMarkets(s),orders=[],plans=new Map();
 for(const buyer of Object.keys(s.factions).filter(id=>id!=='rebels'&&(autoplayPlayer||id!==s.player))){
  if(markets.shipments.some(x=>x.buyer===buyer&&['traveling','blocked'].includes(x.status)))continue;
  const candidates=[];
  for(const destination of s.regions.filter(r=>r.owner===buyer)){
   const treatyMarkets=s.regions.filter(r=>r.owner!==buyer&&r.owner!=='rebels'&&tradeAccess(s,buyer,r.owner));
   for(const origin of treatyMarkets){
    const seller=origin.owner;if(seller===buyer||!s.factions[seller]||!tradeAccess(s,seller,buyer))continue;
    for(const commodity of Object.keys(COMMODITIES)){
     if(['weapons','provisions'].includes(commodity)&&!s.wars.some(w=>w.includes(buyer)))continue;
     const need=markets.regions[destination.id].goods[commodity],supply=markets.regions[origin.id].goods[commodity];
     const target=Math.max(4,need.consumption*3+need.production),available=supply.stock-Math.max(4,supply.production*2);
     const sales=seller===s.player&&!autoplayPlayer?markets.saleOrders.filter(x=>x.status==='open'&&x.seller===seller&&x.origin===origin.id&&x.commodity===commodity):[null];
     for(const sale of sales){
      const offered=sale?sale.available:available;if(need.stock>=target||offered<1)continue;
      const quantity=Math.min(3,target-need.stock,offered),request={seller,buyer,origin:origin.id,destination:destination.id,commodity,quantity,...(sale?{saleOrderId:sale.id}:{})},quote=quoteTrade(s,request);
      if(!quote.ok||s.factions[buyer].treasury-quote.total<(buyer==='han'?100:20))continue;
      const gain=marketPrice(markets.regions[destination.id],commodity)*quantity-quote.total;
      if(gain<0)continue;
      candidates.push({request,gain,value:marketPrice(markets.regions[destination.id],commodity)*quantity});
     }
    }
   }
  }
  candidates.sort((a,b)=>b.gain-a.gain||a.request.destination.localeCompare(b.request.destination)||a.request.commodity.localeCompare(b.request.commodity));
  if(candidates.length)plans.set(buyer,candidates);
 }
 const available=request=>request.saleOrderId?markets.saleOrders.find(x=>x.id===request.saleOrderId&&x.status==='open')?.available??0:Math.max(0,markets.regions[request.origin].goods[request.commodity].stock-Math.max(4,markets.regions[request.origin].goods[request.commodity].production*2));
 while(plans.size){
  const groups=new Map();
  for(const [buyer,candidates] of plans){
   while(candidates.length&&(candidates[0].request.quantity>available(candidates[0].request)||!quoteTrade(s,candidates[0].request).ok))candidates.shift();
   if(!candidates.length){plans.delete(buyer);continue}
   const candidate=candidates[0],r=candidate.request,key=r.saleOrderId||`${r.origin}:${r.commodity}`;
   if(!groups.has(key))groups.set(key,[]);groups.get(key).push(candidate);
  }
  if(!groups.size)break;
  for(const group of groups.values()){
   const scarce=group.reduce((sum,c)=>sum+c.request.quantity,0)>available(group[0].request);
   const bids=group.map(candidate=>{
    const {request,value}=candidate,base=quoteTrade(s,request),reserve=request.buyer==='han'?100:20;
    for(let premium=scarce?Math.ceil(COMMODITIES[request.commodity].basePrice*.5):0;premium>=0;premium--){
     const bid={...request,bidPremium:premium},quote=premium?quoteTrade(s,bid):base;
     if(quote.ok&&quote.total<=value&&s.factions[request.buyer].treasury-quote.total>=reserve)return {candidate,bid,quote};
    }
    return null;
   }).filter(Boolean);
   bids.sort((a,b)=>b.quote.unitPrice-a.quote.unitPrice||relationValue(s,b.bid.seller,b.bid.buyer)-relationValue(s,a.bid.seller,a.bid.buyer)||a.bid.buyer.localeCompare(b.bid.buyer));
   const winner=bids[0];
   if(winner){const result=placeTradeOrder(s,winner.bid);if(result.ok){orders.push(result.shipment);plans.delete(winner.bid.buyer);continue}}
   for(const candidate of group)plans.get(candidate.request.buyer)?.shift();
  }
 }
 return orders;
}
