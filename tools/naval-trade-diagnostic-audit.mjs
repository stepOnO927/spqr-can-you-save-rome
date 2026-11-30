// Usage: node tools/naval-trade-diagnostic-audit.mjs [--observer=parthia]
// The chosen player faction receives no orders; all other courts use their ordinary AI.
import {newGrandGame,tick,upgradeSave} from '../engine.js';
import {SHIPS,portZone} from '../naval.js';

const observer=process.argv.find(arg=>arg.startsWith('--observer='))?.slice('--observer='.length)||'egypt';
const results=[];
for(const seed of [101,503,2027]){
 let s=newGrandGame(observer);s.seed=seed;
 const reasons={},perRoute={},merchantMonths={},escortMonths=[],underway=[];
 for(let month=1;month<=120;month++){
  tick(s);
  for(const route of s.naval.routes){
   const reason=route.last?.reason||'none';
   reasons[reason]=(reasons[reason]||0)+1;
   const row=perRoute[route.id]||={};row[reason]=(row[reason]||0)+1;
   if(reason==='enroute')underway.push({month,route:route.id,security:route.last.security,buyer:route.last.buyer,seller:route.last.seller,origin:route.from,...(route.last.security<75?{fleets:s.naval.fleets.filter(f=>[route.last.buyer,route.last.seller].includes(f.owner)&&['light','trireme','quadrireme','quinquereme'].some(type=>(f.ships[type]||0)>0)).map(f=>({id:f.id,owner:f.owner,zone:f.zone,port:f.port,order:f.order?.kind||null,supply:f.supply,hull:f.hull})),treasury:{[route.last.buyer]:s.factions[route.last.buyer]?.treasury,[route.last.seller]:s.factions[route.last.seller]?.treasury}}:{})});
   if(reason==='merchant'){
    const from=s.regions.find(r=>r.id===route.from),to=s.regions.find(r=>r.id===route.to);
    const item=merchantMonths[route.id]||={count:0,months:[],fromOwner:from?.owner,toOwner:to?.owner,originYard:from?.buildings?.includes('shipyard')||false,availability:{}};
    item.count++;if(item.months.length<5)item.months.push(month);
    const hulls=s.naval.fleets.filter(f=>[from?.owner,to?.owner].includes(f.owner)&&(f.ships.merchant||0)>0);
    const crewed=hulls.filter(f=>f.sailors>=SHIPS.merchant.crew&&f.hull>20&&!f.reserve&&!f.mobilizing&&!f.order?.cargo);
    const inZone=crewed.filter(f=>f.zone===portZone(route.from));
    const busyVoyage=s.naval.voyages.some(v=>[from?.owner,to?.owner].includes(v.vesselOwner));
    const availability=!hulls.length?(busyVoyage?'busy-voyage':'no-hull'):!crewed.length?(hulls.every(f=>f.sailors<SHIPS.merchant.crew)?'no-crew':hulls.every(f=>f.hull<=20)?'damaged':hulls.every(f=>f.reserve||f.mobilizing)?'reserved':'mixed-unready'):!inZone.length?'other-sea-zone':'other-port-in-zone';
    item.availability[availability]=(item.availability[availability]||0)+1;
    item.lastFleets=hulls.slice(0,6).map(f=>({id:f.id,owner:f.owner,port:f.port,zone:f.zone,merchants:f.ships.merchant,sailors:f.sailors,hull:f.hull,reserve:!!f.reserve,order:f.order?.kind||null}));
    const good=route.good,source=['timber','stone','metal'].includes(good)?s.development[from?.owner]?.materials?.[good]:good==='grain'?s.factions[from?.owner]?.food:s.naval.stock[from?.owner]?.[good];
    const destination=['timber','stone','metal'].includes(good)?s.development[to?.owner]?.materials?.[good]:good==='grain'?s.factions[to?.owner]?.food:s.naval.stock[to?.owner]?.[good];
    item.last={month,source,destination,buyerTreasury:s.factions[to?.owner]?.treasury,price:route.last?.unitPrice,originZone:route.last?.zone,originYard:from?.buildings?.includes('shipyard')||false,originOwner:from?.owner,destinationOwner:to?.owner};
   }
  }
  const escorts=s.naval.fleets.filter(f=>f.order?.kind==='escort');
  if(escorts.length)escortMonths.push({month,fleets:escorts.map(f=>({id:f.id,owner:f.owner,target:f.order.target}))});
  if(month%24===0)s=upgradeSave(structuredClone(s));
 }
 results.push({observer,seed,reasons,perRoute,merchantMonths,underway,underwayBelow75:underway.filter(v=>v.security<75).length,escortMonths:escortMonths.slice(0,20),escortCount:escortMonths.length,topRoutes:Object.entries(perRoute).sort((a,b)=>(b[1].merchant||0)-(a[1].merchant||0)).slice(0,6)});
}
console.log(JSON.stringify(results,null,2));
