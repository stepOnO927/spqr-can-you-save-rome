import {ROUTES} from './data.js?v=world-main-merge-1';
import {reportedControl} from './control-intelligence.js?v=world-main-merge-1';
import {nonMilitaryAccessStatus} from './border-access.js?v=world-main-merge-1';

// A court plots personal travel using its own reported control. A change on
// the road is checked against actual control when the traveler reaches it.
function search(s,person,owner,purpose,arrived,maxFare,cheapest){
 const regions=new Map(s.regions.map((r,index)=>[r.id,{region:r,index}]));
 if(!regions.has(person?.location)||!(maxFare>=3))return null;
 const queue=[{at:person.location,legs:[],months:0,cost:3}],settled=new Map();
 const compare=cheapest?(a,b)=>a.cost-b.cost||a.months-b.months:(a,b)=>a.months-b.months;
 while(queue.length){
  queue.sort((a,b)=>compare(a,b)||regions.get(a.at).index-regions.get(b.at).index);
  const {at,legs,months,cost}=queue.shift();
  // With a spending cap, getting here sooner can leave too little money
  // for a later crossing. Keep slower arrivals if they have a lower fare.
  if(settled.has(at)&&(cheapest||maxFare===Infinity||settled.get(at)<=cost))continue;
  settled.set(at,cost);
  if(arrived(at))return {legs,months,cost};
  for(const [a,b,kind] of ROUTES){
   if(a!==at&&b!==at)continue;
   const to=a===at?b:a,region=regions.get(to)?.region,sea=kind==='sea';
   const fare=cost+(sea?8:0);
   if(!region||fare>maxFare||settled.get(to)<=fare)continue;
   if(!nonMilitaryAccessStatus(s,owner,to,reportedControl(s,owner,to)?.owner??null,purpose).allowed)continue;
   const time=(sea?3:1)+(['hills','desert'].includes(region.terrain)?1:0)+(['frail','wounded'].includes(person.health)?1:0);
   queue.push({at:to,legs:[...legs,{to,months:time,sea}],months:months+time,cost:fare});
  }
 }
 return null;
}

export function personTravelRoute(s,person,owner,destination,purpose='civilian',maxFare=Infinity){
 if(!person?.location||person.location===destination||!s.regions.some(r=>r.id===destination))return null;
 return search(s,person,owner,purpose,id=>id===destination,maxFare,false);
}

// A forecast for an envoy still abroad or expected at a proposed venue.
// Own theaters are known. Traversed theaters use the same dated reports
// as actual route planning. An unknown return path is not a free trip.
export function minimumReturnFare(s,person,actor,location){
 const home=new Set(s.regions.filter(r=>r.owner===actor).map(r=>r.id));
 if(home.has(location))return 0;
 if(!home.size)return null;
 return search(s,{...person,location},actor,'diplomatic',id=>home.has(id),Infinity,true)?.cost??null;
}
