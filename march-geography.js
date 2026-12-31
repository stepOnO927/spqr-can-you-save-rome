import {REGIONS,ROUTES} from './data.js?v=world-main-merge-1';

import {SOUTHERN_COURTS} from './southern-route.js';
const corridorPoints=Object.fromEntries(SOUTHERN_COURTS.map(c=>[c.seat,c.point]));
// Strategic anchors are historical places, not claims about precise theater borders.
// ROUTES remains the authoritative connectivity graph. The map's decorative
// polygons and roads cannot create extra traversable edges.
export const MARCH_POINTS=Object.freeze({cisalpine:[11.6,44.75],narbo:[3.3,43.4],italiaN:[13.05,44],picenum:[13.57,42.86],roma:[12.45,42.1],italiaS:[17.5,40.8],illyricum:[16.49,43.54],gaul:[4.5,47.54],hispaniaN:[1.25,41.12],sicilia:[15.29,37.08],epirus:[19.45,41.31],hispaniaS:[-4.78,37.88],africa:[10.05,37.05],achaia:[23.73,37.98],anatolia:[27.34,37.94],syria:[36.16,36.2],egypt:[29.92,31.2],egyptUpper:[32.632,25.665],media:[48.518,34.804],hecatompylos:[54.1,35.95],aria:[62.2,34.4],merv:[62.2,37.66],numidia:[6.61,36.37],mauretania:[2.19,36.6],armenia:[44.55,39.95],parthia:[44.5,33.1],galatia:[32,39.7],bosporus:[36.5,45.3],hanGuanzhong:[108.95,34.27],hanHenan:[112.45,34.62],hanShu:[104.06,30.67],hanHexi:[94.66,40.14],shanshanOasis:[89.5,40.5],...corridorPoints});
export const MARCH_CONFIG=Object.freeze({kmPerMonth:310,provisionPerThousand:0.7,provisionCapacityPerThousand:2.7,shortageLossRate:0.012,exposureLossRate:0.002,roadTime:0.72,roadFood:0.82,forcedTime:0.7,forcedFood:1.4,cautiousTime:1.28,cautiousRisk:0.65,terrainTime:{plain:1,farmland:.92,hills:1.22,forest:1.18,dense_forest:1.38,mountains:1.65,high_mountains:2.1,desert:1.38,marsh:1.55,river:1.2,coast:1,urban:.9,sea:1.4}});
// The extra terrain and edge features are documented gameplay abstractions.
// Only named Roman roads and the major crossings below receive road benefits.
const REGIONAL_TERRAIN={gaul:['forest','dense_forest','farmland'],narbo:['hills','coast'],cisalpine:['plain','farmland'],hispaniaN:['hills','mountains'],hispaniaS:['hills','farmland'],italiaN:['farmland','river'],picenum:['hills','farmland'],roma:['urban','farmland','marsh'],italiaS:['hills','coast'],sicilia:['farmland','coast'],africa:['farmland','coast'],illyricum:['hills','mountains'],epirus:['hills','mountains'],achaia:['hills','coast'],anatolia:['hills','coast'],syria:['desert','coast'],egypt:['desert','river'],egyptUpper:['desert','river'],numidia:['plain','desert'],mauretania:['hills','coast'],armenia:['mountains','high_mountains'],parthia:['desert','river'],media:['mountains','high_mountains'],hecatompylos:['hills','desert'],aria:['desert','river'],merv:['desert','farmland'],galatia:['hills','plain'],bosporus:['coast','plain'],hanGuanzhong:['farmland','urban'],hanHenan:['farmland','river'],hanShu:['hills','farmland'],hanHexi:['desert','plain'],shanshanOasis:['desert'],bactra:['plain','river'],puli:['high_mountains'],shache:['plain','desert'],yutian:['plain','desert'],qiemo:['desert']};
const FEATURES={
 'gaul:narbo':{terrain:'dense_forest'},
 'cisalpine:italiaN':{pass:'Apennine approaches',river:'Rubicon',bridge:true},
 'italiaN:roma':{road:'Via Flaminia',river:'Tiber',bridge:true},
 'italiaS:roma':{road:'Via Appia'},
 'cisalpine:narbo':{pass:'Alpine approaches'},
 'hispaniaN:narbo':{pass:'Pyrenean approaches'},
 'hecatompylos:media':{pass:'Caspian Gates',terrain:'hills'},
 'aria:hecatompylos':{terrain:'desert'},
 'bactra:merv':{terrain:'desert'},
 'bactra:puli':{terrain:'high_mountains',pass:'Pamir crossings',winterClosure:true},
 'puli:shache':{terrain:'mountains',pass:'Eastern Pamir approaches',winterClosure:true},
 'shache:yutian':{terrain:'hills'},
 'qiemo:yutian':{terrain:'desert'},
 'qiemo:shanshanOasis':{terrain:'desert'},
 'aria:merv':{terrain:'desert'},
 'armenia:parthia':{pass:'Armenian highland route'},
 'armenia:galatia':{pass:'Anatolian highland route'},
 'africa:numidia':{terrain:'desert'},
 'egypt:egyptUpper':{river:'Nile',riverCorridor:true}
};
const key=(a,b)=>[a,b].sort().join(':');
const rad=x=>x*Math.PI/180;
export function distanceKm(a,b){const p=MARCH_POINTS[a],q=MARCH_POINTS[b];if(!p||!q)return null;const dLat=rad(q[1]-p[1]),dLon=rad(q[0]-p[0]),h=Math.sin(dLat/2)**2+Math.cos(rad(p[1]))*Math.cos(rad(q[1]))*Math.sin(dLon/2)**2;return Math.round(12742*Math.asin(Math.min(1,Math.sqrt(h))))}
export function terrainFor(id){return REGIONAL_TERRAIN[id]||[REGIONS.find(r=>r.id===id)?.terrain||'plain']}
export function marchEdge(from,to){const raw=ROUTES.find(r=>r[0]===from&&r[1]===to||r[1]===from&&r[0]===to);if(!raw||!MARCH_POINTS[from]||!MARCH_POINTS[to])return null;return {from,to,sea:raw[2]==='sea',frontier:raw[2]==='frontier',km:distanceKm(from,to),...FEATURES[key(from,to)]};}
// Supply columns and armies use the same two-way pass calendar. A paid
// shipment consumes one unit of work per open month, even across New Year.
export function passClosed(month,from,to){
 return (month===12||month===1||month===2)&&FEATURES[key(from,to)]?.winterClosure===true;
}

export function convoyDate(state, elapsed){
 const offset=state.month-1+elapsed;
 return {...state,year:state.year+Math.floor(offset/12),month:offset%12+1};
}

// For a shipment already on the books, the first remaining step is next
// month. Automatic field dispatch can instead advance in the dispatch month.
export function convoyCalendar(month,route,leg=0,duration=()=>1,first=1){
 let wait=0,work=0;
 const legs=[];
 for(let i=leg;i<route.length-1;i++){
  const from=route[i],to=route[i+1],steps=duration(i);
  if(!Number.isInteger(steps)||steps<1||steps>12)return null;
  for(let j=0;j<steps;j++){
   while(passClosed((month-1+first+work+wait)%12+1,from,to))wait++;
   work++;
  }
  legs.push({from,to,elapsed:first+work+wait-1});
 }
 return {months:work+wait,winterWait:wait,legs};
}
export function marchNeighbors(from){return ROUTES.filter(r=>r[0]===from||r[1]===from).map(r=>marchEdge(from,r[0]===from?r[1]:r[0])).filter(Boolean)}
export function marchSeason(month,to){const lat=MARCH_POINTS[to]?.[1]||35,terrains=terrainFor(to),winter=[12,1,2].includes(month),summer=[6,7,8].includes(month);if(winter&&lat>=39&&terrains.some(t=>['high_mountains','mountains'].includes(t)))return {time:1.35,food:1.2,risk:.018,warning:'snow'};if(winter&&lat>=40)return {time:1.12,food:1.08,risk:.002,warning:'mud'};if(summer&&lat<36&&terrains.includes('desert'))return {time:1.2,food:1.3,risk:.01,warning:'heat'};return {time:1,food:1,risk:0,warning:null}}
// A newly issued order first advances next month. Count only open months
// toward a mountain crossing, including closures after the year rolls over.
function winterDelay(month,travel){
 // Departures are March–November. Each nine open months span one winter.
 return 3*Math.floor((month-3+travel)/9);
}
export function estimateMarchEdge(s,a,from,to,{pace='normal',roadBonus=0,doctrine=0,formation=0,delay=0}={}){
 const edge=marchEdge(from,to);if(!edge)return null;const season=marchSeason(s.month,to),terrain=edge.sea?'sea':edge.terrain||terrainFor(to)[0],cfg=MARCH_CONFIG,road=!!edge.road,pass=!!edge.pass;
 if(passClosed(s.month,from,to))return {...edge,blocked:'snow',terrain,season:{...season,warning:'snow'}};
 const highPass=pass&&terrainFor(to).includes('high_mountains');if(highPass&&season.warning==='snow')return {...edge,blocked:'snow',terrain,season};
 const terrainFactor=cfg.terrainTime[terrain]||1,paceTime=pace==='forced'?cfg.forcedTime:pace==='cautious'?cfg.cautiousTime:1;
 const moving=Math.max(1,Math.ceil(Math.max(1,edge.km)/cfg.kmPerMonth*terrainFactor*season.time*(road?cfg.roadTime:1)*paceTime-Math.max(0,roadBonus)-Math.max(0,doctrine)+formation))+(edge.frontier?2:0);
 const winterWait=edge.winterClosure?winterDelay(s.month,moving+delay):0,time=moving+winterWait;
 const travelFood=Math.max(1,Math.ceil(a.men/1000*cfg.provisionPerThousand*time*season.food*(road?cfg.roadFood:1)*(pace==='forced'?cfg.forcedFood:1)));
 const harsh=['desert','high_mountains','marsh'].includes(terrain);
 const risk=Math.min(.12,(season.risk+(harsh ? .004 : 0)+(pace==='forced' ? .008 : 0))*(pace==='cautious'?cfg.cautiousRisk:1));
 const months=time+delay,demand=travelFood+Math.ceil(a.men/1000*cfg.provisionPerThousand*delay);
 return {...edge,terrain,season,months,food:monthlyMarchRations(demand,months)*months,demand,risk,road,pass,...(winterWait?{winterWait}:{})};
}
// The game consumes whole rations each month, including the months a
// column waits to depart. Legacy moves can still hold an unrounded total.
export const monthlyMarchRations=(demand,months)=>Math.max(1,Math.ceil(demand/months));

// A missed monthly share must be covered in full. A half ration for
// 1,500 soldiers costs 750 soldier-months, not an entire market batch.
export const fieldRationCost=(men,missing,monthly)=>Math.ceil(men*missing/monthly);

// Use the same monthly priority and rounding as the live march. Keep any
// unusable remainder for a smaller shortage on a later leg.
export function projectMarchRations(men,provisions,fieldRations,demand,months){
 const monthly=monthlyMarchRations(demand,months);
 let shortfall=0;
 for(let i=0;i<months;i++){
  const consumed=Math.min(provisions,monthly);
  provisions-=consumed;
  if(consumed===monthly)continue;
  const missing=monthly-consumed,charge=fieldRationCost(men,missing,monthly);
  if(fieldRations>=charge)fieldRations-=charge;
  else shortfall+=missing;
 }
 return {provisions,fieldRations,shortfall};
}

// A bounded Dijkstra search over the validated theaters. No map polygon or
// arbitrary click position can become a movement node.
export function findMarchPath(s,a,start,goal,{priority='balanced',pace='normal',canEnter=()=>true,canArrive=null,elapsed=0,estimateOptions={}}={}){
 if(!MARCH_POINTS[start]||!MARCH_POINTS[goal])return {ok:false,reason:'unknown_terrain'};
 const score={fastest:e=>e.months,safest:e=>e.months+e.risk*300+e.demand*.18,balanced:e=>e.months+e.risk*140+e.demand*.09}[priority]||((e)=>e.months+e.risk*140+e.demand*.09);
 const pending=new Set(s.regions?s.regions.map(r=>r.id):Object.keys(MARCH_POINTS)),dist=new Map([[start,0]]),prev=new Map(),reason=new Map();
 const monthsTo=new Map([[start,elapsed]]);
 while(pending.size){let current=null;for(const id of pending)if(dist.has(id)&&(current===null||dist.get(id)<dist.get(current)))current=id;if(current===null)break;if(current===goal)break;pending.delete(current);
  const departure=monthsTo.get(current),month=(s.month-1+departure)%12+1;
  for(const edge of marchNeighbors(current)){
   if(!pending.has(edge.to))continue;
   const access=canEnter(edge.to,edge);
   if(access!==true){reason.set(edge.to,access||'access');continue}
   const modifiers=typeof estimateOptions==='function'?estimateOptions(current,edge):estimateOptions;
   const estimate=estimateMarchEdge({month},a,current,edge.to,{...modifiers,pace});
   if(!estimate||estimate.blocked){reason.set(edge.to,estimate?.blocked||'blocked');continue}
   const arrival=departure+estimate.months;
   if(canArrive&&!canArrive(edge.to,arrival)){reason.set(edge.to,'peace');continue}
   const next=dist.get(current)+score(estimate);
   if(next<(dist.get(edge.to)??Infinity)){
    dist.set(edge.to,next);monthsTo.set(edge.to,arrival);prev.set(edge.to,{from:current,estimate});
   }
  }
 }
 if(!dist.has(goal))return {ok:false,reason:reason.get(goal)||'no_route'};
 const segments=[];for(let id=goal;id!==start;){const step=prev.get(id);if(!step)return {ok:false,reason:'no_route'};segments.unshift(step.estimate);id=step.from}
 return {ok:true,nodes:[start,...segments.map(e=>e.to)],segments,months:segments.reduce((n,e)=>n+e.months,0),km:segments.reduce((n,e)=>n+e.km,0),food:segments.reduce((n,e)=>n+e.food,0),risk:Math.min(1,segments.reduce((n,e)=>n+e.risk,0))};
}
