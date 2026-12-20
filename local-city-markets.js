import {COMMODITIES,marketPrice} from './market-goods.js?v=world-main-merge-1';
import {COMMERCIAL_CARGO_GOODS} from './commercial-league-goods.js';

const month=state=>state.year*12+state.month;
const cityFor=(state,id)=>state.localCampaign?.id===id?state.regions.flatMap(region=>region.localEntities||[]).find(entity=>entity.id===id&&entity.type==='city_state'&&entity.controller===id):null;

export function validLocalCityMarket(market,current){
 if(market===undefined)return true; // Old city saves predate this ledger.
 if(!market||typeof market!=='object'||Array.isArray(market)||!Number.isSafeInteger(market.lastTick)||market.lastTick>current||!market.goods||typeof market.goods!=='object'||Array.isArray(market.goods))return false;
 const keys=Object.keys(market.goods);
 if(keys.length!==COMMERCIAL_CARGO_GOODS.length||keys.some(good=>!COMMERCIAL_CARGO_GOODS.includes(good)))return false;
 return COMMERCIAL_CARGO_GOODS.every(good=>{
  const item=market.goods[good];
  return item&&typeof item==='object'&&!Array.isArray(item)&&Number.isSafeInteger(item.production)&&item.production>=0&&item.production<=10&&Number.isSafeInteger(item.consumption)&&item.consumption>=0&&item.consumption<=10&&Number.isSafeInteger(item.stock)&&item.stock>=0&&item.stock<=30&&Number.isSafeInteger(item.price)&&item.price>=1&&item.price<=COMMODITIES[good].basePrice*3;
 });
}

// A city's ledger is separate from its host theater's market and its older
// faction-level food account. These are economic batches, not head counts.
export function localCityMarket(state,id){
 const city=cityFor(state,id);if(!city)return null;
 if(!city.marketGoods){
  const terrain=state.regions.find(region=>region.id===city.theater)?.terrain;
  const population=Math.max(0,city.population||0);
  const goods={};
  for(const good of COMMERCIAL_CARGO_GOODS){
   const production=good==='grain'?terrain==='plain'?3:1:good==='timber'?terrain==='forest'?3:terrain==='hills'?2:1:good==='stone'?terrain==='hills'?2:0:good==='wool'?terrain==='hills'?2:1:good==='livestock'?terrain==='plain'?2:1:0;
   const consumption=good==='grain'?Math.max(2,Math.ceil(population/5000)):['timber','iron','livestock','stone','wool'].includes(good)?1:0;
   goods[good]={production,consumption,stock:Math.max(0,production*2+2-consumption),price:COMMODITIES[good].basePrice};
  }
  city.marketGoods={goods,lastTick:month(state)};
 }
 return city.marketGoods;
}

export function advanceLocalCityMarket(state){
 const city=cityFor(state,state.localCampaign?.id),market=city&&localCityMarket(state,city.id);
 if(!market||market.lastTick===month(state))return market;
 // The normal turn advances one month. A loaded old save starts its ledger at
 // the current month instead of inventing retroactive stock.
 for(const good of COMMERCIAL_CARGO_GOODS){
  const item=market.goods[good];
  item.stock=Math.max(0,Math.min(30,item.stock+item.production-item.consumption));
  item.price=marketPrice(market,good);
 }
 market.lastTick=month(state);
 return market;
}
