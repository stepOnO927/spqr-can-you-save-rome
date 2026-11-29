import {COMMODITIES,marketPrice,produceMarketGood} from '../market-goods.js?v=world-main-merge-1';
import {REGIONS,ROUTES} from './data.js?v=world-main-merge-1';
import {atWar,propose,relation,shiftRelation,treaty} from './frontier.js?v=world-main-merge-1';
import {legOpen,tradePath} from './silk-road.js?v=world-main-merge-1';
import {createMarketMerchant} from './field-identities.js';
import {roll,log} from './util.js?v=world-main-merge-1';
import {agriculturalDisruption,agriculturalProduction} from '../war-economy.js?v=world-main-merge-1';
import {merchantMarketObservation} from '../trade-intelligence.js?v=world-main-merge-1';

const month=s=>s.year*12+s.month;
const clamp=(value,low,high)=>Math.max(low,Math.min(high,value));
const recentSaleKey=(seller,buyer,commodity,destination)=>JSON.stringify([seller,buyer,commodity,destination]);
const region=(s,id)=>s.regions.find(r=>r.id===id);
const route=(a,b)=>ROUTES.find(r=>r.a===a&&r.b===b||r.a===b&&r.b===a);
const tradeTreaty=(s,a,b)=>a===b||!!(treaty(s,'market',a,b)||treaty(s,'caravan',a,b));
const exportBlocked=(markets,faction,good)=>markets.exportRestrictions[faction]?.includes(good)||markets.emergencyExportRestrictions[faction]?.includes(good);
export const TARIFF_POLICIES=Object.freeze({low:.02,standard:.05,high:.15});
export const MERCHANT_PROTECTION_COST=8;
export const MARKET_HOUSE_COST=6;
export const MARKET_HOUSE_MONTHS=24;
const initialOwner=new Map(REGIONS.map(r=>[r.id,r.owner]));
const network=new Map(REGIONS.map(r=>[r.id,[]]));
for(const link of ROUTES){network.get(link.a)?.push({next:link.b,months:link.months});network.get(link.b)?.push({next:link.a,months:link.months})}
// A merchant can seek a public buyer beyond the next market. These are only
// route candidates: the actual treaty, passage, demand and funded bid are
// still checked by quoteEasternTrade before any money or stock changes.
const ventureMarkets=new Map(REGIONS.map(r=>{
 const visited=new Map([[r.id,0]]),queue=[r.id];
 for(const current of queue){const depth=visited.get(current);if(depth>=3)continue;
  for(const link of network.get(current)||[])if(!visited.has(link.next)){visited.set(link.next,depth+1);queue.push(link.next)}
 }
 return [r.id,queue.slice(1)];
}));

// AI route estimates use its dated control reports and the opening map where
// no report exists. Hidden enemy armies can still stop the actual shipment.
function projectedPathsTo(s,to,buyer){
 // One destination tree answers every seller quote for this buyer and market.
 // Reverse an edge only when its destination was reachable to the buyer.
 const distances=new Map([[to,0]]),toward=new Map([[to,null]]),open=new Set([to]),done=new Set();
 while(open.size){let current=null;for(const id of open)if(current===null||distances.get(id)<distances.get(current))current=id;open.delete(current);done.add(current);
  const owner=s.intel?.[buyer]?.[current]?.owner??initialOwner.get(current);
  if(owner&&owner!==buyer&&(atWar(s,buyer,owner)||relation(s,buyer,owner)<-35&&!tradeTreaty(s,buyer,owner)))continue;
  for(const link of network.get(current)||[]){const {next}=link;if(done.has(next))continue;
   const distance=distances.get(current)+Math.max(1,link.months);
   if(distance<(distances.get(next)??Infinity)){distances.set(next,distance);toward.set(next,current);open.add(next)}
  }
 }
 return toward;
}

function profile(r,good){
 const production={
  grain:Math.max(0,Math.round((r.grain||0)/2)),
  provisions:(r.grain||0)>=4?1:0,
  livestock:r.terrain==='steppe'?3:r.terrain==='plain'?2:1,
  horses:r.horses?3:r.terrain==='steppe'?2:0,
  iron:r.iron||r.arsenal?2:r.terrain==='mountain'?1:0,
  weapons:r.arsenal||r.iron?1:0,
  copper:r.iron||r.arsenal?2:['hills','mountain'].includes(r.terrain)?1:0,
  stone:['hills','mountain'].includes(r.terrain)?2:0,
  timber:r.terrain==='forest'?4:['hills','mountain'].includes(r.terrain)?2:1,
  silk:r.silk?3:r.owner==='han'&&r.kind==='capital'?1:0,
  wool:r.terrain==='steppe'?3:r.kind==='oasis'?1:0,
  jade:r.jade?3:0,
  papyrus:0
 }[good];
 // Elite demand consumes luxury cargo in populous courts. Smaller caravan
 // towns can still hold imported silk for onward exchange.
 const consumption={grain:Math.max(1,Math.ceil((r.pop||4)/12)),provisions:0,livestock:1,horses:1,iron:1,weapons:0,copper:1,stone:0,timber:1,silk:(r.pop||0)>=12?1:0,wool:(r.pop||0)>=12?1:0,jade:r.kind==='capital'?1:0,papyrus:0}[good];
 const stock=['weapons','provisions'].includes(good)?production*2+(good==='weapons'&&r.owner?1:0):production===0&&['wool','jade'].includes(good)?0:Math.max(0,production*4+2-consumption);
 return {production,consumption,stock,price:COMMODITIES[good].basePrice};
}

export function initializeEasternMarkets(s){
 const markets=s.tradeMarkets||={regions:{},offers:[],saleOrders:[],shipments:[],transactions:[],supplyContracts:[],nextSupplyContract:1,nextSaleOrder:1,nextShipment:1,merchants:{},tariffs:{},exportRestrictions:{},transitTreasury:{},transportSpent:0,merchantFees:0,diplomacy:{attempts:[],nextAt:{}},lastTick:null};
 markets.regions||={};markets.offers||=[];if(!Array.isArray(markets.saleOrders))markets.saleOrders=[];markets.shipments||=[];markets.transactions||=[];markets.merchants||={};markets.tariffs||={};markets.exportRestrictions||={};markets.emergencyExportRestrictions||={};markets.transitTreasury||={};markets.diplomacy||={attempts:[],nextAt:{}};
 // Older saves have shipment history but no compact resale provenance index.
 // Reconstruct it once, then keep only one recent timestamp per trade pair.
 if(!markets.recentSales||typeof markets.recentSales!=='object'||Array.isArray(markets.recentSales)){
  markets.recentSales={};for(const shipment of markets.shipments){const at=shipment.deliveredAt,age=month(s)-at;
   if(shipment.status!=='delivered'||!(shipment.price>0)||!shipment.destination||!Number.isFinite(at)||age<0||age>=24)continue;
   const key=recentSaleKey(shipment.seller,shipment.buyer,shipment.commodity,shipment.destination);
   markets.recentSales[key]=Math.max(markets.recentSales[key]??-Infinity,at);
  }
 }
 if(!Array.isArray(markets.militaryHorseTransfers))markets.militaryHorseTransfers=[];
 if(!Number.isSafeInteger(markets.requisitionedHorses)||markets.requisitionedHorses<0)markets.requisitionedHorses=0;
 markets.diplomacy.attempts||=[];markets.diplomacy.nextAt||={};if(!Number.isSafeInteger(markets.nextSaleOrder)||markets.nextSaleOrder<1)markets.nextSaleOrder=1;markets.nextShipment||=1;markets.transportSpent??=0;markets.merchantFees??=0;markets.merchantEscortSpent??=0;markets.merchantPrivileges||={};markets.merchantPrivilegeFees??=0;
 if(!Array.isArray(markets.merchantProtectionRequests))markets.merchantProtectionRequests=[];
 if(!Number.isSafeInteger(markets.nextProtectionRequest)||markets.nextProtectionRequest<1)markets.nextProtectionRequest=1;
 while(markets.merchantProtectionRequests.some(request=>request.id===`eastern-protection:${markets.nextProtectionRequest}`))markets.nextProtectionRequest++;
 markets.courtEscortSpent??=0;
 markets.marketHouses||={};markets.marketHouseSpent??=0;markets.marketHouseRent??=0;
 if(!Array.isArray(markets.merchantLoans))markets.merchantLoans=[];
 if(!Number.isSafeInteger(markets.nextMerchantLoan)||markets.nextMerchantLoan<1)markets.nextMerchantLoan=1;
 while(markets.merchantLoans.some(loan=>loan.id===`eastern-merchant-loan:${markets.nextMerchantLoan}`))markets.nextMerchantLoan++;
 if(!Array.isArray(markets.merchantProposals))markets.merchantProposals=[];
 if(!Number.isSafeInteger(markets.nextMerchantProposal)||markets.nextMerchantProposal<1)markets.nextMerchantProposal=1;
 while(markets.merchantProposals.some(proposal=>proposal.id===`eastern-merchant-proposal:${markets.nextMerchantProposal}`))markets.nextMerchantProposal++;
 markets.merchantProposalFees??=0;
 if(!Array.isArray(markets.supplyContracts))markets.supplyContracts=[];
 if(!Number.isSafeInteger(markets.nextSupplyContract)||markets.nextSupplyContract<1)markets.nextSupplyContract=1;
 while(markets.supplyContracts.some(contract=>contract.id===`eastern-supply:${markets.nextSupplyContract}`))markets.nextSupplyContract++;
 markets.externalTreasury??=10000;
 markets.lostGoods||={};
 for(const [owner,rate] of Object.entries(markets.tariffs))markets.tariffs[owner]=Number.isFinite(rate)?clamp(rate,0,.3):TARIFF_POLICIES.standard;
 for(const [owner,goods] of Object.entries(markets.exportRestrictions))markets.exportRestrictions[owner]=Array.isArray(goods)?[...new Set(goods.filter(good=>Object.hasOwn(COMMODITIES,good)))]:[];
 for(const [owner,goods] of Object.entries(markets.emergencyExportRestrictions))markets.emergencyExportRestrictions[owner]=Array.isArray(goods)?[...new Set(goods.filter(good=>Object.hasOwn(COMMODITIES,good)))]:[];
 for(const [faction,ids] of Object.entries(markets.merchants))if(!Array.isArray(ids))markets.merchants[faction]=ids?[ids]:[];
 for(const r of s.regions){const market=markets.regions[r.id]||={id:r.id,goods:{}};market.goods||={};for(const good of Object.keys(COMMODITIES)){const item=market.goods[good]||=profile(r,good);if(r.id==='mediterranean_gate'){item.production=0;item.consumption=0}item.produced??=0;item.consumed??=0;item.surplusDiscarded??=0}markets.regions[r.id]=market}
 return markets;
}

export function setEasternTariffPolicy(s,faction,policy){
 if(faction!==s.player||s.finalized||!s.regions.some(r=>r.owner===faction)||!Object.hasOwn(TARIFF_POLICIES,policy))return {ok:false,reason:'invalid'};
 const markets=initializeEasternMarkets(s);
 markets.tariffs[faction]=TARIFF_POLICIES[policy];
 return {ok:true,policy,rate:markets.tariffs[faction]};
}

export function setEasternExportRestriction(s,faction,commodity,restricted){
 if(faction!==s.player||s.finalized||!s.regions.some(r=>r.owner===faction)||!Object.hasOwn(COMMODITIES,commodity)||typeof restricted!=='boolean')return {ok:false,reason:'invalid'};
 const markets=initializeEasternMarkets(s),goods=markets.exportRestrictions[faction]||[];
 markets.exportRestrictions[faction]=restricted?[...new Set([...goods,commodity])]:goods.filter(good=>good!==commodity);
 publishOffers(s);
 return {ok:true,commodity,restricted};
}

// A market batch is 100 head. Only arrived, unreserved local stock may be
// moved into the military remount pool; recruitment then consumes that pool.
export function requisitionEasternHorses(s,regionId,quantity=1){
 const markets=initializeEasternMarkets(s),site=region(s,regionId),item=markets.regions[regionId]?.goods?.horses;
 if(s.finalized||!s.player||site?.owner!==s.player||!Number.isSafeInteger(quantity)||quantity<1||quantity>50)return {ok:false,reason:'invalid'};
 if(item.stock<quantity)return {ok:false,reason:'unavailable'};
 item.stock-=quantity;s.factions[s.player].horses=(s.factions[s.player].horses||0)+quantity*100;
 markets.requisitionedHorses+=quantity;
 const transfer={year:s.year,month:s.month,faction:s.player,region:regionId,quantity,head:quantity*100};
 markets.militaryHorseTransfers.push(transfer);
 if(markets.militaryHorseTransfers.length>100)markets.militaryHorseTransfers.shift();
 publishOffers(s);
 return {ok:true,transfer};
}

export function postEasternSale(s,{origin,commodity,quantity,unitPrice}){
 const markets=initializeEasternMarkets(s),from=region(s,origin),item=markets.regions[origin]?.goods?.[commodity];
 if(s.finalized||!s.player||from?.owner!==s.player||!Object.hasOwn(COMMODITIES,commodity)||!Number.isSafeInteger(quantity)||quantity<1||quantity>50||!Number.isSafeInteger(unitPrice)||unitPrice<1||unitPrice>1000)return {ok:false,reason:'invalid'};
 if(item.stock<quantity)return {ok:false,reason:'unavailable'};
 item.stock-=quantity;
 let id;do{id=`eastern-sale:${markets.nextSaleOrder++}`}while(markets.saleOrders.some(order=>order.id===id));
 const order={id,seller:s.player,origin,commodity,available:quantity,unitPrice,status:'open',year:s.year,month:s.month};
 markets.saleOrders.push(order);publishOffers(s);return {ok:true,order};
}

export function cancelEasternSale(s,id){
 const markets=initializeEasternMarkets(s),order=markets.saleOrders.find(x=>x.id===id&&x.seller===s.player&&x.status==='open');
 if(s.finalized||!order||region(s,order.origin)?.owner!==s.player)return {ok:false,reason:'invalid'};
 markets.regions[order.origin].goods[order.commodity].stock+=order.available;
 order.available=0;order.status='cancelled';publishOffers(s);return {ok:true,order};
}

function legsFor(path){return path.slice(1).map((to,i)=>{const from=path[i],link=route(from,to);return {from,to,months:Math.max(1,link.months),kind:link.kind}})}
function travelQuote(s,path,quantity,price,buyer,seller){
 const legs=legsFor(path),months=legs.reduce((n,l)=>n+l.months,0),transport=Math.max(1,Math.ceil(months*quantity/5));
 const owners=[...new Set(path.slice(1,-1).map(id=>region(s,id)?.owner).filter(owner=>owner&&owner!==buyer&&owner!==seller))];
 const tariffs=owners.map(owner=>({owner,amount:Math.ceil(price*clamp(s.tradeMarkets.tariffs[owner]??.05,0,.3))}));
 return {legs,months,transport,tariffs,total:price+transport+tariffs.reduce((n,t)=>n+t.amount,0)};
}

export function quoteEasternTrade(s,{seller,buyer,origin,destination,commodity,quantity,saleOrderId,contractId,bidPremium=0,carrierId=null,financierId=null}){
 const markets=initializeEasternMarkets(s),from=region(s,origin),to=region(s,destination),stock=markets.regions[origin]?.goods?.[commodity];
 if(s.finalized)return {ok:false,reason:'finalized'};
 const external=buyer==='external'&&seller==='han'&&destination==='mediterranean_gate'&&to?.owner==null;
 if(!COMMODITIES[commodity]||!Number.isSafeInteger(quantity)||quantity<1||quantity>20||!Number.isSafeInteger(bidPremium)||bidPremium<0||bidPremium>Math.ceil(COMMODITIES[commodity].basePrice*.5)||!from||!to||from.owner!==seller||!s.factions[seller]||!external&&(to.owner!==buyer||!s.factions[buyer])||origin===destination)return {ok:false,reason:'invalid'};
 const sale=saleOrderId?markets.saleOrders.find(x=>x.id===saleOrderId):null;
 const contract=contractId?markets.supplyContracts.find(x=>x.id===contractId):null;
 if(contractId&&(!contract||contract.status!=='active'||month(s)<contract.nextDueAt||month(s)>=contract.expiresAt||saleOrderId||bidPremium||financierId||['seller','buyer','origin','destination','commodity','quantity'].some(key=>contract[key]!==({seller,buyer,origin,destination,commodity,quantity})[key])))return {ok:false,reason:'contract'};
 if(financierId&&(external||seller===buyer||carrierId&&carrierId!==financierId))return {ok:false,reason:'merchant'};
 if(saleOrderId&&(!sale||sale.status!=='open'||sale.seller!==seller||sale.origin!==origin||sale.commodity!==commodity||sale.available<quantity))return {ok:false,reason:'unavailable'};
 if(buyer!==seller&&exportBlocked(markets,seller,commodity))return {ok:false,reason:'export_restricted'};
 const financier=financierId?s.persons?.[financierId]:null,financeFaction=financier?.faction;
 if(financierId&&(!financier?.alive||financier.profession!=='merchant'||!Array.isArray(financier.name)||!financier.name[0]||!financier.name[1]||!s.factions[financeFaction]||!(markets.merchants[financeFaction]||[]).includes(financierId)||financier.location!==origin||markets.shipments.some(x=>x.merchantId===financierId&&['traveling','blocked'].includes(x.status))))return {ok:false,reason:'merchant'};
 if(!external&&(financierId?(atWar(s,buyer,seller)||atWar(s,financeFaction,seller)||atWar(s,financeFaction,buyer)||!tradeTreaty(s,financeFaction,seller)||!tradeTreaty(s,financeFaction,buyer)):(atWar(s,buyer,seller)||!tradeTreaty(s,buyer,seller))))return {ok:false,reason:'access'};
 if(!sale&&stock.stock<quantity)return {ok:false,reason:'unavailable'};
 const path=tradePath(s,origin,destination,financierId?financeFaction:external?seller:buyer);if(!path)return {ok:false,reason:'route'};
 const unitPrice=(contract?.unitPrice??sale?.unitPrice??marketPrice(markets.regions[origin],commodity))+bidPremium,price=unitPrice*quantity,travel=travelQuote(s,path,quantity,price,buyer,seller);
 const sponsor=financierId?financeFaction:external?seller:buyer,candidates=availableMerchants(s,sponsor,origin,destination,commodity);
 if(carrierId!=null&&(!carrierId||!financierId&&!candidates.includes(carrierId)))return {ok:false,reason:'merchant'};
 const carrier=financierId||carrierId||candidates[0]||null,experience=carrier?merchantRouteExperience(s.persons[carrier],origin,destination):0;
 const merchantSpecialist=!!carrier&&s.persons[carrier].specialization===commodity;
 const privilegeDiscount=carrier&&activeEasternMerchantPrivilege(s,carrier,sponsor)?markets.merchantPrivileges[carrier].transportDiscount:0;
 const house=markets.marketHouses[destination]?activeEasternMarketHouse(s,destination,buyer):null,discount=Math.max(privilegeDiscount,experience?Math.min(.15,.05*experience):0,merchantSpecialist?.05:0);
 if(discount)travel.transport=Math.max(1,Math.ceil(travel.transport*(1-discount)));
 if(house)travel.transport=Math.max(1,Math.round(travel.transport*.85));
 if(discount||house)travel.total=price+travel.transport+travel.tariffs.reduce((n,t)=>n+t.amount,0);
 if(financierId){
  // The buyer commits its own market price before the merchant risks any
  // capital. Its reserved payment is released only on physical delivery.
  const destinationGood=markets.regions[destination].goods[commodity];
  if(destinationGood.stock>=Math.max(4,destinationGood.consumption*3+destinationGood.production))return {ok:false,reason:'demand'};
  const resalePrice=marketPrice(markets.regions[destination],commodity)*quantity;
  if(resalePrice<=travel.total)return {ok:false,reason:'price'};
  if(!Number.isFinite(s.persons[financierId].wealth)||s.persons[financierId].wealth<travel.total)return {ok:false,reason:'merchant_funds'};
  if(s.factions[buyer].treasury<resalePrice)return {ok:false,reason:'treasury'};
  return {ok:true,unitPrice,price,path,...travel,merchantId:carrier,financierId,resalePrice,margin:resalePrice-travel.total,merchantPrivilege:!!privilegeDiscount,merchantExperience:experience,merchantSpecialist,marketHouseId:house?.merchantId||null};
 }
 if((external?markets.externalTreasury:s.factions[buyer].treasury)<travel.total)return {ok:false,reason:'treasury'};
 return {ok:true,unitPrice,price,path,...travel,merchantId:carrier,merchantPrivilege:!!privilegeDiscount,merchantExperience:experience,merchantSpecialist,marketHouseId:house?.merchantId||null};
}

const merchantRouteKey=(origin,destination)=>`${origin}:${destination}`;
function merchantRouteExperience(person,origin,destination){return Math.max(0,Math.min(3,Number(person?.marketRoutes?.[merchantRouteKey(origin,destination)])||0))}

function availableMerchants(s,buyer,location,destination,commodity){
 const markets=s.tradeMarkets,ids=markets.merchants[buyer]||[],free=ids.filter(id=>{const person=s.persons[id];return person?.alive&&person.faction===buyer&&person.location===location&&!person.marketReturn&&!markets.shipments.some(x=>x.merchantId===id&&['traveling','blocked'].includes(x.status))});
 free.sort((a,b)=>Number(activeEasternMerchantPrivilege(s,b,buyer))-Number(activeEasternMerchantPrivilege(s,a,buyer))||merchantRouteExperience(s.persons[b],location,destination)-merchantRouteExperience(s.persons[a],location,destination)||Number(s.persons[b].specialization===commodity)-Number(s.persons[a].specialization===commodity)||(s.persons[b].marketReputation||0)-(s.persons[a].marketReputation||0));
 return free;
}

export function easternAvailableMerchants(s,buyer,origin,destination,commodity){
 initializeEasternMarkets(s);
 return buyer===s.player?availableMerchants(s,buyer,origin,destination,commodity):[];
}

export function activeEasternMerchantPrivilege(s,id,faction){
 const privilege=s.tradeMarkets?.merchantPrivileges?.[id],person=s.persons?.[id];
 return !!(privilege&&person?.alive&&person.faction===faction&&privilege.faction===faction&&(privilege.status==='pending'||month(s)<privilege.expiresAt));
}

export function activeEasternMarketHouse(s,regionId,faction){
 const house=s.tradeMarkets?.marketHouses?.[regionId],merchant=s.persons?.[house?.merchantId];
 return house&&house.faction===faction&&region(s,regionId)?.owner===faction&&merchant?.alive&&merchant.faction===faction&&month(s)<house.expiresAt?house:null;
}

function investEasternMarketHouse(s,id,regionId,faction){
 const markets=s.tradeMarkets||initializeEasternMarkets(s),merchant=s.persons?.[id];
 if(s.finalized||!merchant?.alive||merchant.profession!=='merchant'||merchant.faction!==faction||merchant.location!==regionId||region(s,regionId)?.owner!==faction||!(markets.merchants[faction]||[]).includes(id)||!Number.isFinite(merchant.wealth)||(merchant.wealth||0)<MARKET_HOUSE_COST||(merchant.marketReputation||0)<2||activeEasternMarketHouse(s,regionId,faction))return {ok:false,reason:'invalid'};
 merchant.wealth-=MARKET_HOUSE_COST;markets.marketHouseSpent+=MARKET_HOUSE_COST;
 const house={merchantId:id,faction,region:regionId,createdAt:month(s),expiresAt:month(s)+MARKET_HOUSE_MONTHS,cost:MARKET_HOUSE_COST,rentEarned:0};
 markets.marketHouses[regionId]=house;merchant.marketHome=regionId;delete merchant.marketReturn;
 (merchant.history||=[]).push({year:s.year,month:s.month,kind:'market_house',region:regionId,cost:MARKET_HOUSE_COST});
 return {ok:true,house};
}

export function fundEasternMarketHouse(s,id,regionId){
 if(!s.player)return {ok:false,reason:'invalid'};
 return investEasternMarketHouse(s,id,regionId,s.player);
}

export function quoteEasternMerchantLoan(s,id,principal){
 const markets=initializeEasternMarkets(s),person=s.persons?.[id],faction=s.player;
 if(s.finalized||!faction||![4,8].includes(principal)||!person?.alive||person.profession!=='merchant'||person.faction!==faction||!Array.isArray(person.name)||person.name.length!==2||person.name.some(value=>typeof value!=='string'||!value.trim())||!(markets.merchants[faction]||[]).includes(id)||(person.marketReputation||0)<1||!Number.isFinite(person.wealth)||person.wealth<principal+2||markets.merchantLoans.some(loan=>loan.merchantId===id&&loan.faction===faction&&['active','overdue'].includes(loan.status)))return {ok:false,reason:'merchant'};
 const interest=Math.ceil(principal/4);
 return {ok:true,principal,interest,total:principal+interest,dueAt:month(s)+12};
}

export function requestEasternMerchantLoan(s,id,principal){
 const quote=quoteEasternMerchantLoan(s,id,principal);if(!quote.ok)return quote;
 const markets=s.tradeMarkets,person=s.persons[id],faction=s.player;
 let loanId;do{loanId=`eastern-merchant-loan:${markets.nextMerchantLoan++}`}while(markets.merchantLoans.some(loan=>loan.id===loanId));
 person.wealth-=principal;s.factions[faction].treasury+=principal;
 const loan={id:loanId,merchantId:id,faction,principal,interest:quote.interest,paid:0,outstanding:quote.total,createdAt:month(s),dueAt:quote.dueAt,status:'active'};
 markets.merchantLoans.push(loan);
 (person.history||=[]).push({year:s.year,month:s.month,kind:'merchant_loan',loan:loanId,principal,dueAt:quote.dueAt});
 log(s,[`${person.name[0]} advanced ${principal}¤ to the court; ${quote.total}¤ is due in twelve months.`,`${person.name[1]}向朝廷借出${principal}¤；十二个月后应还${quote.total}¤。`],{kind:'trade'});
 return {ok:true,loan};
}

function payEasternMerchantLoan(s,loan,amount){
 if(amount<=0)return 0;
 const person=s.persons[loan.merchantId];
 s.factions[loan.faction].treasury-=amount;person.wealth=(person.wealth||0)+amount;
 loan.paid+=amount;loan.outstanding-=amount;
 (loan.payments||=[]).push({year:s.year,month:s.month,amount});
 if(loan.outstanding===0){loan.status='repaid';loan.settledAt=month(s);(person.history||=[]).push({year:s.year,month:s.month,kind:'merchant_loan_repaid',loan:loan.id,amount:loan.paid})}
 if(loan.faction===s.player)log(s,[`${person.name[0]}'s court loan received ${amount}¤; ${loan.outstanding}¤ remains.`,`${person.name[1]}的朝廷借款已偿还${amount}¤；尚欠${loan.outstanding}¤。`],{kind:'trade'});
 return amount;
}

export function repayEasternMerchantLoan(s,id){
 const loan=initializeEasternMarkets(s).merchantLoans.find(item=>item.id===id);
 if(s.finalized||!loan||loan.faction!==s.player||!['active','overdue'].includes(loan.status)||!s.persons[loan.merchantId]||s.factions[loan.faction].treasury<loan.outstanding)return {ok:false,reason:'treasury'};
 payEasternMerchantLoan(s,loan,loan.outstanding);
 return {ok:true,loan};
}

function advanceEasternMerchantLoans(s,now){
 for(const loan of s.tradeMarkets.merchantLoans){
  if(!['active','overdue'].includes(loan.status)||now<loan.dueAt||!s.persons[loan.merchantId]||!s.factions[loan.faction])continue;
  const treasury=s.factions[loan.faction].treasury,available=Math.max(0,Math.floor(treasury)-30);
  payEasternMerchantLoan(s,loan,Math.min(loan.outstanding,available));
  if(loan.outstanding>0&&loan.overdueAt==null){loan.status='overdue';loan.overdueAt=now;s.factions[loan.faction].stability=Math.max(0,(s.factions[loan.faction].stability||0)-2);s.persons[loan.merchantId].loyalty=Math.max(0,(s.persons[loan.merchantId].loyalty||0)-10);if(loan.faction===s.player)log(s,[`${s.persons[loan.merchantId].name[0]}'s loan is overdue; court stability and merchant loyalty fell.`,`拖欠${s.persons[loan.merchantId].name[1]}的借款，朝廷稳定度与商人忠诚下降。`],{kind:'trade'})}
 }
}

function settleMerchantProtection(s,request,decision){
 const markets=s.tradeMarkets,merchant=s.persons[request.merchantId];
 if(decision==='fund'){
  if(s.factions[request.faction].treasury<MERCHANT_PROTECTION_COST)return {ok:false,reason:'treasury'};
  s.factions[request.faction].treasury-=MERCHANT_PROTECTION_COST;
  markets.courtEscortSpent+=MERCHANT_PROTECTION_COST;
  merchant.courtEscort={faction:request.faction,origin:request.origin,destination:request.destination,expiresAt:month(s)+12};
 }
 request.status=decision==='fund'?'funded':'declined';request.answeredAt=month(s);
 (merchant.history||=[]).push({year:s.year,month:s.month,kind:'protection_request',decision,route:[request.origin,request.destination]});
 return {ok:true,request};
}

export function answerEasternMerchantProtection(s,id,decision){
 const markets=initializeEasternMarkets(s),request=markets.merchantProtectionRequests.find(x=>x.id===id&&x.status==='pending');
 if(s.finalized||!request||request.faction!==s.player||!['fund','decline'].includes(decision)||!s.persons[request.merchantId]?.alive||s.persons[request.merchantId].faction!==request.faction)return {ok:false,reason:'invalid'};
 return settleMerchantProtection(s,request,decision);
}

export function grantEasternMerchantPrivilege(s,id,duration=12){
 const markets=initializeEasternMarkets(s),person=s.persons?.[id],faction=s.player,fee=5;
 if(s.finalized||!faction||!person?.alive||person.faction!==faction||!(markets.merchants[faction]||[]).includes(id)||![12,24].includes(duration)||activeEasternMerchantPrivilege(s,id,faction))return {ok:false,reason:'invalid'};
 if(s.factions[faction].treasury<fee)return {ok:false,reason:'treasury'};
 s.factions[faction].treasury-=fee;person.wealth=(person.wealth||0)+fee;markets.merchantPrivilegeFees+=fee;
 const privilege={merchantId:id,faction,createdAt:month(s),startsAt:null,expiresAt:null,status:'pending',duration,fee,transportDiscount:.2};
 markets.merchantPrivileges[id]=privilege;
 (person.history||=[]).push({year:s.year,month:s.month,kind:'market_privilege',duration});
 return {ok:true,privilege};
}

function merchantFor(s,buyer,location,destination,commodity){
 const markets=s.tradeMarkets,ids=markets.merchants[buyer]||[],free=availableMerchants(s,buyer,location,destination,commodity)[0];
 if(free){s.persons[free].marketHome=location;return free}
 const id=createMarketMerchant(s,buyer,location);s.persons[id].marketHome=location;markets.merchants[buyer]=[...ids,id];return id;
}

function releaseMerchant(s,shipment,location){
 const person=s.persons[shipment.merchantId];if(!person?.alive)return;
 person.location=location;
 const home=person.marketHome||shipment.origin;
 if(location===home)delete person.marketReturn;
 else {const months=shipment.legs.reduce((sum,leg)=>sum+leg.months,0);person.marketReturn={to:home,months,arrive:month(s)+months}}
}

function advanceMerchantReturns(s,now){
 for(const [faction,ids] of Object.entries(s.tradeMarkets.merchants))for(const id of ids){
  const person=s.persons[id],trip=person?.marketReturn;
  if(!person?.alive||!trip)continue;
  if(person.faction!==faction){delete person.marketReturn;continue}
  if(now<trip.arrive)continue;
  if(!tradePath(s,person.location,trip.to,faction)){trip.arrive=now+Math.max(1,trip.months||1);continue}
  person.location=trip.to;delete person.marketReturn;
 }
}

export function placeEasternTrade(s,request){
 const quote=quoteEasternTrade(s,request);if(!quote.ok)return quote;
 if(request.maxTotal!=null&&quote.total>request.maxTotal)return {ok:false,reason:'price'};
 const markets=s.tradeMarkets,external=request.buyer==='external',financed=!!quote.financierId,merchantId=quote.merchantId||merchantFor(s,external?request.seller:request.buyer,request.origin,request.destination,request.commodity);
 if(!financed)s.persons[merchantId].marketHome=request.origin;
 else {s.persons[merchantId].marketHome||=region(s,s.persons[merchantId].homeland)?.owner===s.persons[merchantId].faction?s.persons[merchantId].homeland:request.origin;delete s.persons[merchantId].marketReturn}
 const sale=request.saleOrderId?markets.saleOrders.find(x=>x.id===request.saleOrderId):null;
 const observation=request.buyer===s.player&&request.seller!==s.player?merchantMarketObservation(markets.regions[request.origin],request.commodity,{reserved:sale?.available||0,unitPrice:quote.unitPrice,year:s.year,month:s.month}):null;
 const privilege=markets.merchantPrivileges[merchantId];
 if(privilege?.status==='pending'&&activeEasternMerchantPrivilege(s,merchantId,financed?s.persons[merchantId].faction:external?request.seller:request.buyer)){privilege.status='active';privilege.startsAt=month(s);privilege.expiresAt=month(s)+privilege.duration}
 if(request.saleOrderId){const sale=markets.saleOrders.find(x=>x.id===request.saleOrderId);sale.available-=request.quantity;if(sale.available===0)sale.status='filled'}
 else markets.regions[request.origin].goods[request.commodity].stock-=request.quantity;
 if(financed){s.persons[merchantId].wealth-=quote.total;s.factions[request.buyer].treasury-=quote.resalePrice;s.factions[request.seller].treasury+=quote.price}
 else if(external)markets.externalTreasury-=quote.total;else s.factions[request.buyer].treasury-=quote.total;
 const merchant=s.persons[merchantId],riskMemory=merchant?.marketLossRoutes?.[merchantRouteKey(request.origin,request.destination)]||0;
 const merchantEscortCost=merchant?.alive&&riskMemory>0&&(merchant.riskTolerance??50)<=60&&(merchant.wealth||0)>=2?2:0;
 if(merchantEscortCost){merchant.wealth-=merchantEscortCost;markets.merchantEscortSpent+=merchantEscortCost}
 const guard=merchant?.courtEscort,courtEscort=!!(guard&&guard.faction===(financed?merchant.faction:external?request.seller:request.buyer)&&guard.origin===request.origin&&guard.destination===request.destination&&guard.expiresAt>month(s));
 if(courtEscort)delete merchant.courtEscort;
 const shipment={id:`eastern-shipment:${markets.nextShipment++}`,seller:request.seller,buyer:request.buyer,sponsor:financed?s.persons[merchantId].faction:external?request.seller:request.buyer,merchantId,merchantExperience:quote.merchantExperience,merchantSpecialist:quote.merchantSpecialist,merchantEscortCost,courtEscort,marketHouseId:quote.marketHouseId,saleOrderId:request.saleOrderId||null,contractId:request.contractId||null,origin:request.origin,destination:request.destination,commodity:request.commodity,quantity:request.quantity,price:quote.price,transport:quote.transport,tariffs:quote.tariffs,escrow:financed?quote.total+quote.resalePrice-quote.price:quote.total,path:quote.path,legs:quote.legs,leg:0,remaining:quote.legs[0].months,status:'traveling',year:s.year,month:s.month,...(financed?{financierId:merchantId,financeCost:quote.total,resalePrice:quote.resalePrice,buyerEscrow:quote.resalePrice,sellerPaidAtDispatch:true}:{}) ,...(observation?{marketObservation:observation}:{})};
 if(financed)(s.persons[merchantId].history||=[]).push({year:s.year,month:s.month,kind:'merchant_venture',shipment:shipment.id,cost:quote.total,expectedRevenue:quote.resalePrice});
 if(financed&&(request.seller===s.player||request.buyer===s.player))log(s,[`${merchant.name[0]} bought ${request.quantity} batch of ${COMMODITIES[request.commodity].name[0]} for a privately funded caravan.`,`${merchant.name[1]}自费购入${request.quantity}批${COMMODITIES[request.commodity].name[1]}，组织商队出发。`],{kind:'trade',region:request.origin,who:merchantId});
 if(merchantEscortCost)(merchant.history||=[]).push({year:s.year,month:s.month,kind:'funded_escort',shipment:shipment.id,cost:merchantEscortCost});
 markets.shipments.push(shipment);
 if(request.contractId){const contract=markets.supplyContracts.find(x=>x.id===request.contractId);contract.shipments.push(shipment.id);contract.dispatched++;contract.consecutiveMisses=0;contract.nextDueAt=month(s)+contract.interval;contract.lastOutcome='dispatched'}
 return {ok:true,shipment,quote};
}

export function proposeEasternSupplyContract(s,{actor=s.player,seller,buyer,origin,destination,commodity,quantity,interval=3,duration=12}={}){
 const markets=initializeEasternMarkets(s),now=month(s),fee=2;
 if(s.finalized||actor!==s.player||![seller,buyer].includes(actor)||seller===buyer||![3,6,12].includes(interval)||![6,12,24,36].includes(duration)||interval>duration||markets.supplyContracts.some(x=>x.status==='active'&&x.seller===seller&&x.buyer===buyer&&x.origin===origin&&x.destination===destination&&x.commodity===commodity))return {ok:false,reason:'invalid'};
 const quote=quoteEasternTrade(s,{seller,buyer,origin,destination,commodity,quantity});if(!quote.ok)return quote;
 if(s.factions[actor].treasury<fee+(actor===buyer?quote.total:0))return {ok:false,reason:'treasury'};
 const recipient=actor===buyer?seller:buyer,source=markets.regions[origin].goods[commodity],need=markets.regions[destination].goods[commodity];
 if(relation(s,actor,recipient)<20||actor===buyer&&source.production<1||actor===seller&&need.stock>=Math.max(4,need.consumption*3+need.production))return {ok:false,reason:'declined'};
 let id;do{id=`eastern-supply:${markets.nextSupplyContract++}`}while(markets.supplyContracts.some(x=>x.id===id));
 const contract={id,actor,seller,buyer,origin,destination,commodity,quantity,unitPrice:quote.unitPrice,interval,duration,createdAt:now,nextDueAt:now,expiresAt:now+duration,negotiationCost:fee,obligations:['dispatch_on_schedule','prepay_each_shipment','honor_trade_access'],termination:'expiry, war, lost market, treaty loss, withdrawal, or repeated breach',breachPenalty:8,status:'active',consecutiveMisses:0,missed:0,dispatched:0,shipments:[],lastOutcome:null};
 markets.supplyContracts.push(contract);
 const first=placeEasternTrade(s,{seller,buyer,origin,destination,commodity,quantity,contractId:id,maxTotal:quote.total});
 if(!first.ok){markets.supplyContracts.pop();return first}
 s.factions[actor].treasury-=fee;
 return {ok:true,contract,shipment:first.shipment,quote:first.quote};
}

export function cancelEasternSupplyContract(s,id,actor=s.player){
 const contract=initializeEasternMarkets(s).supplyContracts.find(x=>x.id===id);
 if(!contract||contract.status!=='active'||actor!==s.player||![contract.buyer,contract.seller].includes(actor))return {ok:false,reason:'unavailable'};
 contract.status='withdrawn';contract.endedAt=month(s);contract.endedReason='withdrawal';shiftRelation(s,actor,actor===contract.buyer?contract.seller:contract.buyer,-contract.breachPenalty);
 return {ok:true,contract};
}

function offerEasternMerchantContract(s,shipment,merchant){
 const markets=s.tradeMarkets,source=markets.regions[shipment.origin]?.goods?.[shipment.commodity];
 if(!merchant?.alive||merchant.faction!==s.player||shipment.buyer!==s.player||shipment.seller===s.player||(merchant.marketReputation||0)<2||!source?.production||relation(s,s.player,shipment.seller)<20||!tradeTreaty(s,s.player,shipment.seller)||atWar(s,s.player,shipment.seller)||markets.merchantProposals.some(proposal=>proposal.status==='pending'&&proposal.merchantId===merchant.id&&proposal.origin===shipment.origin&&proposal.destination===shipment.destination&&proposal.commodity===shipment.commodity)||markets.supplyContracts.some(contract=>contract.status==='active'&&contract.seller===shipment.seller&&contract.buyer===s.player&&contract.origin===shipment.origin&&contract.destination===shipment.destination&&contract.commodity===shipment.commodity))return;
 const id=`eastern-merchant-proposal:${markets.nextMerchantProposal++}`;
 const proposal={id,merchantId:merchant.id,faction:s.player,seller:shipment.seller,buyer:s.player,origin:shipment.origin,destination:shipment.destination,commodity:shipment.commodity,quantity:1,interval:6,duration:12,createdAt:month(s),expiresAt:month(s)+12,sourceShipment:shipment.id,status:'pending'};
 markets.merchantProposals.push(proposal);
 (merchant.history||=[]).push({year:s.year,month:s.month,kind:'supply_proposal',proposal:id,route:[shipment.origin,shipment.destination]});
}

export function answerEasternMerchantProposal(s,id,decision){
 const markets=initializeEasternMarkets(s),proposal=markets.merchantProposals.find(x=>x.id===id&&x.status==='pending'),merchant=s.persons?.[proposal?.merchantId];
 if(s.finalized||!proposal||proposal.faction!==s.player||!merchant?.alive||merchant.faction!==s.player||!['accept','decline'].includes(decision)||month(s)>=proposal.expiresAt)return {ok:false,reason:'invalid'};
 if(decision==='accept'){
  const result=proposeEasternSupplyContract(s,proposal);
  if(!result.ok)return result;
  result.contract.brokerId=merchant.id;
  merchant.wealth=(merchant.wealth||0)+result.contract.negotiationCost;
  markets.merchantProposalFees+=result.contract.negotiationCost;
  proposal.contractId=result.contract.id;
 }
 proposal.status=decision==='accept'?'accepted':'declined';proposal.answeredAt=month(s);
 (merchant.history||=[]).push({year:s.year,month:s.month,kind:'supply_proposal_answer',proposal:id,decision});
 return {ok:true,proposal};
}

function advanceEasternSupplyContracts(s,now){
 for(const contract of s.tradeMarkets.supplyContracts){
  if(contract.status!=='active')continue;
  if(now>=contract.expiresAt){contract.status='completed';contract.endedAt=now;continue}
  if(region(s,contract.origin)?.owner!==contract.seller||region(s,contract.destination)?.owner!==contract.buyer||!tradeTreaty(s,contract.seller,contract.buyer)||atWar(s,contract.seller,contract.buyer)){
   contract.status='terminated';contract.endedAt=now;contract.endedReason='access_lost';continue;
  }
  if(now<contract.nextDueAt)continue;
  const request={seller:contract.seller,buyer:contract.buyer,origin:contract.origin,destination:contract.destination,commodity:contract.commodity,quantity:contract.quantity,contractId:contract.id};
  const result=placeEasternTrade(s,request);if(result.ok)continue;
  contract.missed++;contract.nextDueAt=now+contract.interval;contract.lastOutcome=result.reason;
  const responsible=result.reason==='treasury'?contract.buyer:['unavailable','export_restricted'].includes(result.reason)?contract.seller:null;
  contract.consecutiveMisses=responsible?contract.consecutiveMisses+1:0;
  if(responsible)shiftRelation(s,responsible,responsible===contract.buyer?contract.seller:contract.buyer,-2);
  if(responsible&&contract.consecutiveMisses>=2){contract.status='breached';contract.endedAt=now;contract.endedReason=result.reason;shiftRelation(s,responsible,responsible===contract.buyer?contract.seller:contract.buyer,-contract.breachPenalty)}
 }
}

function publishOffers(s){
 const markets=s.tradeMarkets,offers=[];
 for(const r of s.regions){if(!r.owner||!s.factions[r.owner]||r.owner===s.player)continue;const market=markets.regions[r.id];
  for(const [good,item] of Object.entries(market.goods)){
   if(exportBlocked(markets,r.owner,good))continue;
   // A non-producing market can resell a physically imported surplus. Its
   // opening buffer is two units; local consumption keeps priority over export.
   const reserve=item.production>0?Math.max(4,item.production*2):Math.max(2,item.consumption*3);
   const available=Math.max(0,item.stock-reserve);
   if(available>0)offers.push({seller:r.owner,origin:r.id,commodity:good,available,price:marketPrice(market,good),resale:item.production===0});
  }}
 for(const sale of markets.saleOrders)if(sale.status==='open'&&sale.available>0&&region(s,sale.origin)?.owner===sale.seller&&!exportBlocked(markets,sale.seller,sale.commodity))offers.push({seller:sale.seller,origin:sale.origin,commodity:sale.commodity,available:sale.available,price:sale.unitPrice,saleOrderId:sale.id});
 markets.offers=offers;return offers;
}

export function easternMarketOffers(s){initializeEasternMarkets(s);return publishOffers(s)}

function rerouteEasternShipment(s,shipment){
 const leg=shipment.legs?.[shipment.leg],sponsor=shipment.sponsor||shipment.buyer;
 if(!leg||atWar(s,sponsor,shipment.seller))return false;
 const dest=region(s,shipment.destination);
 if(shipment.buyer==='external'?dest?.owner!=null:dest?.owner!==shipment.buyer)return false;
 const detour=tradePath(s,leg.from,shipment.destination,sponsor);
 if(!detour||detour.length<2)return false;
 const path=[...shipment.path.slice(0,shipment.leg+1),...detour.slice(1)];
 if(path.join('|')===shipment.path.join('|'))return false;
 const legs=legsFor(detour),oldMonths=shipment.legs.slice(shipment.leg).reduce((sum,item)=>sum+item.months,0);
 const extraTransport=Math.ceil(Math.max(0,legs.reduce((sum,item)=>sum+item.months,0)-oldMonths)*shipment.quantity/5);
 const prepaid=new Map(shipment.tariffs.map(t=>[t.owner,t.amount]));
 const tariffs=travelQuote(s,path,shipment.quantity,shipment.price,shipment.buyer,shipment.seller).tariffs.map(t=>({owner:t.owner,amount:prepaid.get(t.owner)??t.amount}));
 const oldTariffs=shipment.tariffs.reduce((sum,item)=>sum+item.amount,0),newTariffs=tariffs.reduce((sum,item)=>sum+item.amount,0);
 const additional=extraTransport+newTariffs-oldTariffs;
 const cash=shipment.financierId?s.persons[shipment.financierId]?.wealth:shipment.buyer==='external'?s.tradeMarkets.externalTreasury:s.factions[shipment.buyer]?.treasury;
 if(cash==null||cash<additional)return false;
 if(shipment.financierId)s.persons[shipment.financierId].wealth-=additional;
 else if(shipment.buyer==='external')s.tradeMarkets.externalTreasury-=additional;else s.factions[shipment.buyer].treasury-=additional;
 if(shipment.financierId)shipment.financeCost+=additional;
 shipment.escrow+=additional;shipment.transport+=extraTransport;shipment.tariffs=tariffs;
 shipment.path=path;shipment.legs=[...shipment.legs.slice(0,shipment.leg),...legs];shipment.remaining=legs[0].months;
 shipment.status='traveling';shipment.blockedAt=null;
 (shipment.reroutes||=[]).push({at:month(s),from:leg.from,via:detour.slice(1),extraTransport,tariffChange:newTariffs-oldTariffs});
 if(shipment.buyer===s.player||shipment.seller===s.player){const place=region(s,leg.from)?.name||[leg.from,leg.from];
  log(s,[`Caravan rerouted from ${place[0]}; additional transport ${extraTransport}¤, customs change ${newTariffs-oldTariffs}¤.`,`商队从${place[1]}改道；新增运费${extraTransport}¤，关税变化${newTariffs-oldTariffs}¤。`],{kind:'trade',region:leg.from});}
 return true;
}

function advanceShipments(s){
 const markets=s.tradeMarkets;
 for(const shipment of markets.shipments.filter(x=>['traveling','blocked'].includes(x.status))){
  let leg=shipment.legs[shipment.leg];
  if(!leg||!legOpen(s,leg.from,leg.to,shipment.sponsor||shipment.buyer).ok||atWar(s,shipment.sponsor||shipment.buyer,shipment.seller)||shipment.leg===shipment.legs.length-1&&(shipment.buyer==='external'?region(s,shipment.destination)?.owner!=null:region(s,shipment.destination)?.owner!==shipment.buyer)){
   if(rerouteEasternShipment(s,shipment))leg=shipment.legs[shipment.leg];
   else {
   if(shipment.status!=='blocked')(shipment.routeDisruptions||=[]).push({at:month(s),location:leg?.from||shipment.origin});
   shipment.status='blocked';shipment.blockedAt??=month(s);
   if(month(s)-shipment.blockedAt>=12)settleStrandedShipment(s,shipment);
   continue;
   }
  }
  shipment.status='traveling';shipment.blockedAt=null;shipment.remaining--;if(shipment.remaining>0)continue;
  const next=region(s,leg.to),guarded=s.armies.some(x=>x.region===leg.to&&x.owner===shipment.sponsor&&x.men>0)||next.fort>=2;
  const protection=shipment.sponsor==='han'?(s.silk?.security||0):0;
  const houseGuards=shipment.marketHouseId&&leg.to===shipment.destination&&activeEasternMarketHouse(s,shipment.destination,shipment.buyer)?.merchantId===shipment.marketHouseId;
  const risk=Math.max(0,(next.unrest?.06:0)+(guarded?0:.02)-protection*.01-Math.min(2,shipment.merchantExperience||0)*.01-(shipment.merchantSpecialist?.01:0)-(shipment.merchantEscortCost||0)*.01-(shipment.courtEscort?.03:0)-(houseGuards ? .01 : 0));
  if(roll(s,`market-bandit:${shipment.id}:${leg.to}`)<risk){settleLostShipment(s,shipment,leg.to);continue}
  shipment.leg++;if(shipment.leg<shipment.legs.length){shipment.remaining=shipment.legs[shipment.leg].months;continue}
  const dest=region(s,shipment.destination);if(shipment.buyer==='external'?dest?.owner!=null:dest?.owner!==shipment.buyer){(shipment.routeDisruptions||=[]).push({at:month(s),location:shipment.legs[shipment.leg-1]?.from||shipment.origin});shipment.status='blocked';shipment.leg--;shipment.remaining=1;shipment.blockedAt??=month(s);continue}
  const destinationMarket=markets.regions[shipment.destination],destinationGood=destinationMarket.goods[shipment.commodity];
  const marketEffect={stockBefore:destinationGood.stock,priceBefore:marketPrice(destinationMarket,shipment.commodity)};
  destinationGood.stock+=shipment.quantity;destinationGood.price=marketPrice(destinationMarket,shipment.commodity);
  marketEffect.stockAfter=destinationGood.stock;marketEffect.priceAfter=destinationGood.price;
  if(!shipment.sellerPaidAtDispatch)s.factions[shipment.seller].treasury+=shipment.price;
  for(const tariff of shipment.tariffs){if(s.factions[tariff.owner])s.factions[tariff.owner].treasury+=tariff.amount;else markets.transitTreasury[tariff.owner]=(markets.transitTreasury[tariff.owner]||0)+tariff.amount}
  const merchant=s.persons[shipment.merchantId],fee=merchant?.alive?Math.min(shipment.transport,Math.ceil(shipment.transport/4)):0;
  if(merchant?.alive){merchant.wealth=(merchant.wealth||0)+fee;merchant.marketRoutes||={};const key=merchantRouteKey(shipment.origin,shipment.destination);merchant.marketRoutes[key]=Math.min(3,merchantRouteExperience(merchant,shipment.origin,shipment.destination)+1);merchant.marketReputation=Math.min(100,(merchant.marketReputation||0)+1);releaseMerchant(s,shipment,shipment.destination);(merchant.history||=[]).push({year:s.year,month:s.month,kind:'trade_delivery',shipment:shipment.id});if(merchant.faction!==s.player&&merchant.faction===shipment.buyer)investEasternMarketHouse(s,merchant.id,shipment.destination,merchant.faction);else offerEasternMerchantContract(s,shipment,merchant)}
  if(shipment.financierId){merchant.wealth=(merchant.wealth||0)+shipment.buyerEscrow;(merchant.history||=[]).push({year:s.year,month:s.month,kind:'merchant_venture_sold',shipment:shipment.id,revenue:shipment.buyerEscrow});shipment.buyerEscrow=0}
  const house=activeEasternMarketHouse(s,shipment.destination,shipment.buyer),landlord=house?.merchantId===shipment.marketHouseId?s.persons[house.merchantId]:null,rent=landlord?Math.min(1,shipment.transport-fee):0;
  if(rent){landlord.wealth=(landlord.wealth||0)+rent;house.rentEarned+=rent}
  markets.transportSpent+=shipment.transport-fee-rent;markets.merchantFees+=fee;markets.marketHouseRent+=rent;shipment.marketHouseRent=rent;shipment.escrow=0;shipment.status='delivered';shipment.deliveredAt=month(s);
  markets.transactions.push({shipment:shipment.id,seller:shipment.seller,buyer:shipment.buyer,origin:shipment.origin,destination:shipment.destination,merchantId:shipment.merchantId,merchantFee:fee,marketHouseId:shipment.marketHouseId,marketHouseRent:rent,financierId:shipment.financierId||null,financeCost:shipment.financeCost||0,resalePrice:shipment.resalePrice||0,commodity:shipment.commodity,quantity:shipment.quantity,price:shipment.price,transport:shipment.transport,tariffs:shipment.tariffs,marketEffect,year:s.year,month:s.month});
  markets.recentSales[recentSaleKey(shipment.seller,shipment.buyer,shipment.commodity,shipment.destination)]=month(s);
  if(shipment.financierId&&(shipment.seller===s.player||shipment.buyer===s.player))log(s,[`${merchant.name[0]}'s own caravan delivered ${shipment.quantity} batch of ${COMMODITIES[shipment.commodity].name[0]} and received ${shipment.resalePrice}¤ from the buyer.`,`${merchant.name[1]}的自费商队运抵${shipment.quantity}批${COMMODITIES[shipment.commodity].name[1]}，收到买方${shipment.resalePrice}¤。`],{kind:'trade',region:shipment.destination,who:merchant.id});
  if(markets.transactions.length>300)markets.transactions.shift();
 }
}

function settleLostShipment(s,shipment,location){
 const markets=s.tradeMarkets,refund=shipment.price+shipment.tariffs.reduce((sum,t)=>sum+t.amount,0);
 if(shipment.financierId){s.factions[shipment.buyer].treasury+=shipment.buyerEscrow;s.persons[shipment.financierId].wealth=(s.persons[shipment.financierId].wealth||0)+refund-shipment.price;shipment.buyerEscrow=0}
 else if(shipment.buyer==='external')markets.externalTreasury+=refund;else s.factions[shipment.buyer].treasury+=refund;
 markets.lostGoods[shipment.commodity]=(markets.lostGoods[shipment.commodity]||0)+shipment.quantity;
 const merchant=s.persons[shipment.merchantId],fee=merchant?.alive?Math.min(shipment.transport,Math.ceil(shipment.transport/4)):0;
 if(merchant?.alive){merchant.wealth=(merchant.wealth||0)+fee;merchant.marketReputation=Math.max(-100,(merchant.marketReputation||0)-2);merchant.marketLossRoutes||={};const key=merchantRouteKey(shipment.origin,shipment.destination);merchant.marketLossRoutes[key]=Math.min(3,(merchant.marketLossRoutes[key]||0)+1);releaseMerchant(s,shipment,location);(merchant.history||=[]).push({year:s.year,month:s.month,kind:'trade_loss',shipment:shipment.id})}
 markets.transportSpent+=shipment.transport-fee;markets.merchantFees+=fee;
 shipment.escrow=0;shipment.status='lost';shipment.lostAt=month(s);shipment.lostNear=location;
 if(shipment.financierId&&(shipment.seller===s.player||shipment.buyer===s.player))log(s,[`${merchant.name[0]}'s privately purchased cargo was lost near ${region(s,location)?.name?.[0]||location}; the buyer's reserved payment was returned.`,`${merchant.name[1]}自费购买的货物在${region(s,location)?.name?.[1]||location}附近遭劫；买方预留货款已退还。`],{kind:'trade',region:location,who:merchant.id});
 const sponsor=shipment.sponsor;
 if(merchant?.alive&&merchant.faction===sponsor&&s.factions[sponsor]&&!(sponsor==='han'&&s.player!=='han')&&!markets.merchantProtectionRequests.some(x=>x.status==='pending'&&x.merchantId===merchant.id&&x.origin===shipment.origin&&x.destination===shipment.destination)){
  const request={id:`eastern-protection:${markets.nextProtectionRequest++}`,merchantId:merchant.id,faction:sponsor,origin:shipment.origin,destination:shipment.destination,shipmentId:shipment.id,createdAt:month(s),status:'pending'};
  markets.merchantProtectionRequests.push(request);
  if(sponsor!==s.player){const worthwhile=shipment.quantity*COMMODITIES[shipment.commodity].basePrice>=MERCHANT_PROTECTION_COST,funded=worthwhile&&s.factions[sponsor].treasury>=120+MERCHANT_PROTECTION_COST;settleMerchantProtection(s,request,funded?'fund':'decline')}
 }
 markets.transactions.push({shipment:shipment.id,seller:shipment.seller,buyer:shipment.buyer,origin:shipment.origin,destination:location,merchantId:shipment.merchantId,merchantFee:fee,financierId:shipment.financierId||null,sellerAdvance:shipment.sellerPaidAtDispatch?shipment.price:0,buyerRefund:shipment.financierId?shipment.resalePrice:0,commodity:shipment.commodity,quantity:shipment.quantity,price:0,transport:shipment.transport,tariffs:[],refund:shipment.financierId?refund-shipment.price:refund,status:'lost',year:s.year,month:s.month});
 if(markets.transactions.length>300)markets.transactions.shift();
}

function settleStrandedShipment(s,shipment){
 const markets=s.tradeMarkets,location=shipment.legs[shipment.leg]?.from||shipment.origin;
 markets.regions[location].goods[shipment.commodity].stock+=shipment.quantity;
 const refund=shipment.price+shipment.tariffs.reduce((sum,t)=>sum+t.amount,0);
 if(shipment.financierId){s.factions[shipment.buyer].treasury+=shipment.buyerEscrow;s.persons[shipment.financierId].wealth=(s.persons[shipment.financierId].wealth||0)+refund-shipment.price;shipment.buyerEscrow=0}
 else if(shipment.buyer==='external')markets.externalTreasury+=refund;else s.factions[shipment.buyer].treasury+=refund;
 const merchant=s.persons[shipment.merchantId],fee=merchant?.alive?Math.min(shipment.transport,Math.ceil(shipment.transport/4)):0;
 if(merchant?.alive){merchant.wealth=(merchant.wealth||0)+fee;releaseMerchant(s,shipment,location)}
 markets.transportSpent+=shipment.transport-fee;markets.merchantFees+=fee;
 shipment.escrow=0;shipment.status='stranded';shipment.settledAt=month(s);
 markets.transactions.push({shipment:shipment.id,seller:shipment.seller,buyer:shipment.buyer,origin:shipment.origin,destination:location,merchantId:shipment.merchantId,merchantFee:fee,financierId:shipment.financierId||null,sellerAdvance:shipment.sellerPaidAtDispatch?shipment.price:0,buyerRefund:shipment.financierId?shipment.resalePrice:0,commodity:shipment.commodity,quantity:shipment.quantity,price:0,transport:shipment.transport,tariffs:[],refund:shipment.financierId?refund-shipment.price:refund,status:'stranded',year:s.year,month:s.month});
 if(markets.transactions.length>300)markets.transactions.shift();
}

function advanceEasternMarketAI(s){
 const markets=s.tradeMarkets,now=month(s),orders=[],plans=new Map(),pathCache=new Map();
 const regionsByOwner=new Map(),regionsById=new Map(),oasisOwners=new Set(),offersByGood=new Map(),activeByBuyer=new Map();
 for(const r of s.regions){regionsById.set(r.id,r);if(!regionsByOwner.has(r.owner))regionsByOwner.set(r.owner,[]);regionsByOwner.get(r.owner).push(r);if(r.kind?.startsWith('oasis'))oasisOwners.add(r.owner)}
 for(const offer of markets.offers){if(!offersByGood.has(offer.commodity))offersByGood.set(offer.commodity,[]);offersByGood.get(offer.commodity).push(offer)}
 for(const shipment of markets.shipments)if(['traveling','blocked'].includes(shipment.status)){if(!activeByBuyer.has(shipment.buyer))activeByBuyer.set(shipment.buyer,[]);activeByBuyer.get(shipment.buyer).push(shipment)}
 // A court should not immediately bid back the same good it just sold to a
 // neighbor. This avoids circular one-batch caravans while still allowing a
 // later purchase if genuine demand develops after the trade window expires.
 const recentSales=new Set(Object.keys(markets.recentSales));
 // Recent receipts also cover old saves and externally authored market state.
 for(const tx of markets.transactions){const elapsed=now-(tx.year*12+tx.month);if(tx.price>0&&tx.destination&&Number.isFinite(elapsed)&&elapsed>=0&&elapsed<24)recentSales.add(recentSaleKey(tx.seller,tx.buyer,tx.commodity,tx.destination))}
 const towardFor=(destination,buyer)=>{
  const key=`${buyer}:${destination}`;
  if(!pathCache.has(key))pathCache.set(key,projectedPathsTo(s,destination,buyer));
  return pathCache.get(key);
 };
 const pathFor=(origin,destination,buyer)=>{
  const toward=towardFor(destination,buyer);if(!toward.has(origin))return null;
  const path=[];for(let id=origin;id;id=toward.get(id))path.push(id);
  return path;
 };
 const reserve=(id,good)=>id==='han'?100:oasisOwners.has(id)?good==='silk'?2:12:
  (regionsByOwner.get(id)||[]).some(r=>(r.pop||0)>=8)?12:Math.max(12,Math.ceil((s.factions[id]?.treasury||0)*.75));
 // Small populated courts take turns checking the market twice a year. This
 // includes them without making every quarterly decision search 94 markets.
 const quarter=Math.floor((s.month-1)/3);
 const smallCourtTurn=id=>{let hash=0;for(const char of id)hash=(Math.imul(hash,31)+char.charCodeAt(0))>>>0;return (hash&1)===(quarter&1)};
 const buyers=Object.keys(s.factions).filter(id=>{if(id===s.player)return false;const owned=regionsByOwner.get(id)||[];return owned.some(r=>(r.pop||0)>=8||r.kind?.startsWith('oasis'))||owned.some(r=>(r.pop||0)>0)&&smallCourtTurn(id)});
 for(const buyer of buyers){
  if(s.factions[buyer].treasury<2+COMMODITIES.grain.basePrice)continue;
  const active=activeByBuyer.get(buyer)||[],activeSellerGood=new Set(active.map(x=>`${x.seller}:${x.commodity}`));
  if(active.some(x=>x.status==='traveling')||active.some(x=>x.status==='blocked'&&now-(x.blockedAt??now)<3))continue;
  const candidates=[];
  for(const destination of (regionsByOwner.get(buyer)||[]).filter(r=>(r.pop||0)>0))for(const [good,item] of Object.entries(markets.regions[destination.id].goods)){
   if(['weapons','provisions'].includes(good)&&!s.wars.some(w=>w.includes(buyer)))continue;
   const target=Math.max(4,item.consumption*3+item.production),deficit=target-item.stock;if(deficit<=0)continue;
   const nearby=(offersByGood.get(good)||[]).filter(x=>x.seller!==buyer&&(x.seller!==s.player||x.saleOrderId)&&!atWar(s,buyer,x.seller)&&!activeSellerGood.has(`${x.seller}:${good}`)&&!(x.resale&&recentSales.has(recentSaleKey(buyer,x.seller,good,x.origin)))&&towardFor(destination.id,buyer).has(x.origin))
    .sort((a,b)=>{const sourceA=regionsById.get(a.origin),sourceB=regionsById.get(b.origin);
     const costA=a.price+Math.abs(sourceA.lon-destination.lon)*.15+Math.abs(sourceA.lat-destination.lat)*.15;
     const costB=b.price+Math.abs(sourceB.lon-destination.lon)*.15+Math.abs(sourceB.lat-destination.lat)*.15;
      return costA-costB}).slice(0,4).map(offer=>({...offer,path:pathFor(offer.origin,destination.id,buyer)}));
   for(const offer of nearby){
    const path=offer.path;
    // Small intermediary courts can fund one batch when a larger lot would
    // exceed their treasury reserve. Every size still uses the real route.
    for(let quantity=Math.min(3,deficit,offer.available);quantity>=1;quantity--){
     const price=offer.price*quantity,travel=travelQuote(s,path,quantity,price,buyer,offer.seller);
     const utility=marketPrice(markets.regions[destination.id],good)*quantity+(item.stock===0?COMMODITIES[good].basePrice*quantity:0)-travel.total;
     if(utility<0||s.factions[buyer].treasury-travel.total<reserve(buyer,good))continue;
     candidates.push({request:{seller:offer.seller,buyer,origin:offer.origin,destination:destination.id,commodity:good,quantity,saleOrderId:offer.saleOrderId},utility,path:travel.months,route:path,unitPrice:offer.price,value:utility+travel.total});break;
    }
   }
  }
  candidates.sort((a,b)=>b.utility-a.utility||a.path-b.path||a.request.seller.localeCompare(b.request.seller));
  if(candidates.length)plans.set(buyer,candidates);
 }
 // A listed lot and ordinary regional stock are separate finite supplies.
 const available=request=>{
  if(request.saleOrderId)return markets.saleOrders.find(x=>x.id===request.saleOrderId&&x.status==='open')?.available??0;
  const item=markets.regions[request.origin].goods[request.commodity];
  const reserve=item.production>0?Math.max(4,item.production*2):Math.max(2,item.consumption*3);
  return Math.max(0,item.stock-reserve);
 };
 while(plans.size){
  const groups=new Map();
  for(const [buyer,candidates] of plans){
   while(candidates.length&&(candidates[0].request.quantity>available(candidates[0].request)||atWar(s,buyer,candidates[0].request.seller)))candidates.shift();
   if(!candidates.length){plans.delete(buyer);continue}
   const candidate=candidates[0],r=candidate.request,key=r.saleOrderId||`${r.origin}:${r.commodity}`;
   if(!groups.has(key))groups.set(key,[]);groups.get(key).push(candidate);
  }
  if(!groups.size)break;
  for(const group of groups.values()){
   const scarce=group.reduce((sum,c)=>sum+c.request.quantity,0)>available(group[0].request);
   const bids=group.map(candidate=>{
    const {request,route,value}=candidate,minCash=reserve(request.buyer,request.commodity);
    for(let premium=scarce?Math.ceil(COMMODITIES[request.commodity].basePrice*.5):0;premium>=0;premium--){
     const unitPrice=candidate.unitPrice+premium,price=unitPrice*request.quantity;
     const travel=travelQuote(s,route,request.quantity,price,request.buyer,request.seller);
     if(travel.total<=value&&s.factions[request.buyer].treasury-travel.total>=minCash)return {candidate,premium,unitPrice};
    }
    return null;
   }).filter(Boolean);
   bids.sort((a,b)=>b.unitPrice-a.unitPrice||relation(s,b.candidate.request.seller,b.candidate.request.buyer)-relation(s,a.candidate.request.seller,a.candidate.request.buyer)||a.candidate.path-b.candidate.path||a.candidate.request.buyer.localeCompare(b.candidate.request.buyer));
   const winner=bids[0];
   if(!winner){for(const candidate of group)plans.get(candidate.request.buyer)?.shift();continue}
   const {request,value}=winner.candidate,{buyer,seller}=request,key=[buyer,seller].sort().join(':');
   if(!tradeTreaty(s,buyer,seller)){
    if(now<(markets.diplomacy.nextAt[key]||-Infinity)){plans.get(buyer)?.shift();continue}
    const result=propose(s,buyer,seller,'market');markets.diplomacy.nextAt[key]=now+(result.proposal?.status==='accepted'?36:12);
    markets.diplomacy.attempts.push({year:s.year,month:s.month,buyer,seller,status:result.proposal?.status||result.reason});
    if(markets.diplomacy.attempts.length>150)markets.diplomacy.attempts.shift();
    if(!tradeTreaty(s,buyer,seller)){plans.get(buyer)?.shift();continue}
   }
   const bid={...request,bidPremium:winner.premium},quote=quoteEasternTrade(s,bid),minCash=reserve(buyer,request.commodity);
   const placed=quote.ok&&quote.total<=value&&s.factions[buyer].treasury-quote.total>=minCash?placeEasternTrade(s,bid):{ok:false,reason:quote.reason||'price'};
   if(placed.ok){orders.push(placed.shipment);plans.delete(buyer)}
   else {plans.get(buyer)?.shift();if(placed.reason==='route'){markets.diplomacy.attempts.push({year:s.year,month:s.month,buyer,seller,status:'route_blocked'});markets.diplomacy.nextAt[key]=now+3}}
  }
 }
 return orders;
}

// Successful carriers can risk accumulated personal wealth on a small public
// treaty bid across up to three actual legs, including from a foreign market
// where their previous caravan ended. An unknown change of controller cannot
// direct their choice.
export function advanceEasternMerchantVentures(s){
 const markets=initializeEasternMarkets(s),orders=[];
 if(s.finalized||s.month%3!==0)return orders;
 for(const [faction,ids] of Object.entries(markets.merchants)){
  if(faction===s.player||!s.factions[faction])continue;
  for(const id of ids){
   const person=s.persons[id],origin=person?.location,good=person?.specialization,site=region(s,origin),item=markets.regions[origin]?.goods?.[good];
   if(!person?.alive||person.faction!==faction||!site?.owner||site.owner===s.player||!item||!COMMODITIES[good]||(person.marketReputation||0)<1||(person.wealth||0)<4||markets.shipments.some(x=>x.merchantId===id&&['traveling','blocked'].includes(x.status)))continue;
   if(item.stock<=Math.max(4,item.production*2,item.consumption*3))continue;
   const options=[];
   for(const destinationId of ventureMarkets.get(origin)||[]){
    const destination=region(s,destinationId),buyer=destination?.owner,seller=site.owner;
    if(!buyer||buyer===seller||buyer===s.player||seller===s.player||!s.factions[buyer]||((s.intel?.[faction]?.[destination.id]?.owner??initialOwner.get(destination.id))!==buyer)||!tradeTreaty(s,faction,buyer)||!tradeTreaty(s,faction,seller)||atWar(s,faction,buyer)||atWar(s,faction,seller))continue;
    const request={seller,buyer,origin,destination:destination.id,commodity:good,quantity:1,financierId:id},quote=quoteEasternTrade(s,request);
    if(quote.ok&&quote.path.length<=4)options.push({request,quote});
   }
   options.sort((a,b)=>b.quote.margin-a.quote.margin||a.quote.months-b.quote.months);
   if(!options.length)continue;
   const placed=placeEasternTrade(s,options[0].request);
   if(placed.ok){orders.push(placed.shipment);break}
  }
 }
 return orders;
}

// A threatened NPC Han depot must receive real equipment before it can raise
// formations. Use the same paid caravan and loss rules as any trade.
export function advanceHanMilitarySupply(s){
 const markets=initializeEasternMarkets(s),destination=s.aiHanDefense?.reserveDepot;
 if(s.player==='han'||!s.wars.some(w=>w.includes('han'))||!destination||region(s,destination)?.owner!=='han')return null;
 if(s.factions.han.treasury<200)return null;
 for(const commodity of ['iron','weapons']){
  const depot=markets.regions[destination]?.goods[commodity];
  if(!depot||depot.stock>=1||markets.shipments.some(x=>x.buyer==='han'&&x.destination===destination&&x.commodity===commodity&&['traveling','blocked'].includes(x.status)))continue;
  const sources=s.regions.filter(r=>{const item=markets.regions[r.id]?.goods[commodity];return r.owner==='han'&&r.id!==destination&&item?.stock>(commodity==='iron'?Math.max(4,item.consumption*3):Math.max(2,item.production*2))});
  const options=sources.map(r=>({origin:r.id,quote:quoteEasternTrade(s,{seller:'han',buyer:'han',origin:r.id,destination,commodity,quantity:1})})).filter(x=>x.quote.ok&&s.factions.han.treasury-x.quote.total>=200).sort((a,b)=>a.quote.months-b.quote.months||a.quote.total-b.quote.total);
  if(!options.length)continue;
  const placed=placeEasternTrade(s,{seller:'han',buyer:'han',origin:options[0].origin,destination,commodity,quantity:1});
  if(placed.ok){placed.shipment.purpose='military_recruitment';return placed.shipment}
 }
 return null;
}

// Courts use only their own depots and known war state. This policy never
// rewrites a player's manual controls or the price of cargo already in transit.
function updateEmergencyExportRestrictions(s){
 const markets=s.tradeMarkets;if(!s.wars?.length&&!Object.keys(markets.emergencyExportRestrictions).length)return;
 const atWarOwners=new Set((s.wars||[]).flat()),byOwner=new Map(),armySites=new Map();
 for(const site of s.regions){if(!site.owner)continue;if(!byOwner.has(site.owner))byOwner.set(site.owner,[]);byOwner.get(site.owner).push(site)}
 for(const army of s.armies)if(army.men>0){if(!armySites.has(army.owner))armySites.set(army.owner,new Set());armySites.get(army.owner).add(army.region)}
 for(const faction of new Set([...Object.keys(markets.emergencyExportRestrictions),...atWarOwners])){
  if(faction===s.player)continue;
  const owned=byOwner.get(faction)||[];
  if(!atWarOwners.has(faction)||!owned.length){delete markets.emergencyExportRestrictions[faction];continue}
  const depots=owned.filter(site=>site.kind==='capital'||site.id===faction||armySites.get(faction)?.has(site.id));
  if(!depots.length)depots.push(owned[0]);
  const goods=['grain','provisions','horses','iron','weapons'].filter(good=>depots.some(site=>{
   const item=markets.regions[site.id]?.goods?.[good];if(!item)return false;
   const reserve=good==='grain'?Math.max(2,item.consumption*3):good==='provisions'?1:2;
   return item.stock<reserve;
  }));
  if(goods.length)markets.emergencyExportRestrictions[faction]=goods;
  else delete markets.emergencyExportRestrictions[faction];
 }
}

export function advanceEasternMarkets(s){
 const markets=initializeEasternMarkets(s),now=month(s);if(s.finalized||markets.lastTick===now)return markets;
 markets.lastTick=now;
 for(const [key,at] of Object.entries(markets.recentSales))if(!Number.isFinite(at)||now-at<0||now-at>=24)delete markets.recentSales[key];
 for(const request of markets.merchantProtectionRequests)if(request.status==='pending'&&(now-request.createdAt>=12||!s.persons[request.merchantId]?.alive||s.persons[request.merchantId].faction!==request.faction)){request.status='expired';request.answeredAt=now}
 markets.merchantProtectionRequests=markets.merchantProtectionRequests.filter(request=>request.status==='pending'||now-(request.answeredAt??request.createdAt)<24);
 for(const proposal of markets.merchantProposals)if(proposal.status==='pending'&&(now>=proposal.expiresAt||!s.persons[proposal.merchantId]?.alive||s.persons[proposal.merchantId].faction!==proposal.faction||region(s,proposal.origin)?.owner!==proposal.seller||region(s,proposal.destination)?.owner!==proposal.buyer||!tradeTreaty(s,proposal.seller,proposal.buyer)||atWar(s,proposal.seller,proposal.buyer))){proposal.status='expired';proposal.answeredAt=now}
 markets.merchantProposals=markets.merchantProposals.filter(proposal=>proposal.status==='pending'||now-(proposal.answeredAt??proposal.createdAt)<24);
 for(const sale of markets.saleOrders)if(sale.status==='open'&&region(s,sale.origin)?.owner!==sale.seller){markets.regions[sale.origin].goods[sale.commodity].stock+=sale.available;sale.available=0;sale.status='seized'}
 advanceEasternMerchantLoans(s,now);
 advanceMerchantReturns(s,now);
 for(const r of s.regions)for(const [good,item] of Object.entries(markets.regions[r.id].goods)){
  const produced=produceMarketGood(markets.regions[r.id],good,good==='grain'?agriculturalProduction(s,r,item.production):item.production);
  item.stock+=produced;item.produced+=produced;item.warDisrupted=good==='grain'&&agriculturalDisruption(s,r);
  const used=Math.min(item.stock,item.consumption);item.stock-=used;item.consumed+=used;item.shortage=item.consumption-used;
  const limit=Math.max(80,item.production*24);if(item.stock>limit){item.surplusDiscarded=(item.surplusDiscarded||0)+item.stock-limit;item.stock=limit}
 }
 for(const market of Object.values(markets.regions))for(const [good,item] of Object.entries(market.goods))item.price=marketPrice(market,good);
 updateEmergencyExportRestrictions(s);
 advanceShipments(s);publishOffers(s);advanceEasternSupplyContracts(s,now);
 if(s.month%3===0)advanceHanMilitarySupply(s);
 if((!markets.embeddedRoman||markets.autonomousEnabled)&&s.month%3===0){advanceEasternMarketAI(s);publishOffers(s)}
 if(s.month%3===0)advanceEasternMerchantVentures(s);
 return markets;
}
