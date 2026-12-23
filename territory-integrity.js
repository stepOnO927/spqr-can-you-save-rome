import {REGIONS,ROUTES} from './data.js?v=world-main-merge-1';

const eastern=new Set(REGIONS.filter(r=>['han','shanshan'].includes(r.owner)).map(r=>r.id));
const mainIds=new Set(REGIONS.map(r=>r.id));
const corridor=new Set(REGIONS.filter(r=>r.eurasia).map(r=>r.id));
export function validTheaterLabel(r){
 return Array.isArray(r?.name)&&[0,1].every(i=>typeof r.name[i]==='string'&&r.name[i].trim().length);
}

// Classic campaigns retain separate military networks. Embassies between
// worlds are not army paths. This check ignores temporary border closures.
export function militaryNetwork(regions,routes){
 const nodes=new Map(regions.map(r=>[r.id,new Set()])),duplicates=[],broken=[];
 for(const [a,b] of routes){
  if(!nodes.has(a)||!nodes.has(b)||a===b){broken.push([a,b]);continue}
  if(nodes.get(a).has(b)){duplicates.push([a,b]);continue}
  nodes.get(a).add(b);nodes.get(b).add(a);
 }
 const unseen=new Set(nodes.keys()),components=[];
 while(unseen.size){
  const queue=[unseen.values().next().value];unseen.delete(queue[0]);
  for(const id of queue)for(const next of nodes.get(id))if(unseen.delete(next))queue.push(next);
  components.push(queue.sort());
 }
 const disconnected=[];
 for(const group of [false,true]){
  const sets=components.map(c=>c.filter(id=>eastern.has(id)===group)).filter(c=>c.length).sort((a,b)=>b.length-a.length);
  disconnected.push(...sets.slice(1).flat());
 }
 return {components,disconnected,duplicates,broken};
}

export function campaignTerritoryIssues(s){
 const issues=[],report=(code,path,id)=>issues.push({code,path,detail:String(id)});
 const ids=new Set(s.regions.map(r=>r?.id));
 const linked=!!s.eurasia||[...ids].some(id=>corridor.has(id));
 const hasEast=linked||!!s.factions.han||s.player==='han'||[...ids].some(id=>eastern.has(id));
 for(const id of mainIds)if((linked||!corridor.has(id))&&(hasEast||!eastern.has(id))&&!ids.has(id))report('missing-theater','regions',id);
 for(const [i,r] of s.regions.entries()){
  if(!r)continue;
  if(!mainIds.has(r.id))report('unknown-theater','regions['+i+']',r.id);
  if(!validTheaterLabel(r))report('missing-theater-label','regions['+i+'].name',r.id);
  for(const field of ['legalSovereign','militaryOccupier']){
   const party=r[field];
   if(party!=null&&!Object.hasOwn(s.factions,party))report('invalid-territory-authority','regions['+i+'].'+field,party);
  }
 }
 const roads=ROUTES.filter(([a,b])=>ids.has(a)&&ids.has(b));
 const network=militaryNetwork(s.regions.filter(Boolean),roads);
 for(const id of network.disconnected)report('disconnected-theater','regions',id);
 for(const [i,unit] of s.armies.entries()){
  const move=unit?.move;
  if(!move)continue;
  const edge=(a,b)=>roads.some(([x,y])=>(a===x&&b===y)||(a===y&&b===x));
  if(!edge(unit.region,move.to))report('invalid-march-destination','armies['+i+'].move.to',move.to);
  if(move.route!=null&&(!Array.isArray(move.route)||move.route.length<2||move.route.some((id,k)=>!ids.has(id)||(k&&!edge(move.route[k-1],id)))))
   report('invalid-march-route','armies['+i+'].move.route',unit.id);
 }
 return issues;
}
