// Physical roads are public. Political control, troops and stocks are not.
// All forecasts use the observer's reports and the army's actual template.
import {neighbours,marchMonths,routeBetween,supplyFor} from './military.js?v=world-main-merge-1';
import {regionPoliticalKnowledge} from './region-knowledge.js';
import {monthIndex} from './util.js?v=world-main-merge-1';

export function routesForArmy(s,army,goals,rules,{mission='preview',limit=3}={}){
 const {access,atWar,relation,treaty}=rules,viewer=army.owner,now=monthIndex(s);
 const regions=new Map(s.regions.map(r=>[r.id,r])),targets=new Set(goals);
 targets.delete(army.region);
 if(!targets.size||!regions.has(army.region)||army.men<=0)return [];
 // Alternative searches on the same frame share reports and per-season
 // travel estimates. Nothing is reused after a change of date or treaty.
 const reports=new Map(),roads=new Map(),forecasts=new Map(),automatic=mission!=='preview';
 function information(id){
  if(reports.has(id))return reports.get(id);
  const r=regions.get(id),report=regionPoliticalKnowledge(s,r,viewer);
  const sighting=s.intel?.[viewer]?.[id],age=now-sighting?.month;
  const recent=Number.isInteger(age)&&age>=0&&age<=6;
  const owner=report.known?report.owner:null;
  const stale=report.source!=='own'&&(!Number.isInteger(report.age)||report.age>6||report.source==='opening');
  const threats=recent?(sighting.armies||[]).filter(a=>atWar(s,viewer,a.owner)).reduce((n,a)=>n+a.men,0):null;
  const info={owner,name:report.name,known:report.known,age:report.age,stale,threats,
   // A name from an old treaty, or an army marker alone, cannot confirm an AI corridor.
   observed:report.source==='own'||(recent&&sighting.owner===owner)};
  reports.set(id,info);return info;
 }
 function advance(path,id){
  const from=path.at,info=information(id);
  const clock={month:(s.month-1+path.months)%12+1};
  const key=from+'/'+id+'/'+clock.month;
  if(!forecasts.has(key)){
   forecasts.set(key,{
    edge:routeBetween(from,id),duration:marchMonths(clock,{...army,region:from},id),
    supply:info.owner===viewer?supplyFor({...clock,regions:[regions.get(id)]},{...army,region:id}):null
   });
  }
  const {edge,duration,supply}=forecasts.get(key),months=path.months+duration;
  const host=info.owner,own=host===viewer;
  if(automatic&&(!info.known||!info.observed||info.stale))return;
  let right;
  if(!info.known)right='unknown';
  else if(own)right='own';
  else if(!host)right='unclaimed';
  else if(atWar(s,viewer,host))right='war';
  else if(access(s,viewer,host,months))right=treaty(s,'military_access',viewer,host)&&
   !rules.compactAccess(s,viewer,host)?'permit':'compact';
  else right=treaty(s,'military_access',viewer,host)?'expires':'request';
  if(automatic){
   if(['war','expires'].includes(right)||info.threats>0&&!own)return;
   if(right==='request'){
    const last=s.proposals.findLast(p=>p.type==='military_access'&&p.from===viewer&&p.to===host);
    if(relation(s,viewer,host)<10||last&&last.status!=='pending'&&now-last.month<12)return;
   }
  }
  // Foreign granaries and local supply are not public. The road rating is.
  const thin=edge.supply<=0||!!(supply&&supply.need>supply.capacity*2.5);
  const risk=thin?4:edge.supply===1?1:0;
  const political={unknown:36,war:22,request:12,expires:18}[right]||0;
  const permitMonths=['permit','expires'].includes(right)?treaty(s,'military_access',viewer,host).expiresAt-now:null;
  const leg={...info,id,from,duration,months,right,permitMonths,kind:edge.kind,roadSupply:edge.supply,thin,
   capacity:supply?.capacity??null,need:supply?.need??null};
  return {at:id,months,legs:[...path.legs,leg],
   cost:path.cost+duration+political+risk+(info.stale&&info.known?8:0)+(info.threats>0?8:0)};
 }
 // Keep earlier arrivals as well as cheaper ones: a cheap detour may miss
 // the last month of a letter. Exclude loops even when a permit expires.
 function best(avoid,excludedStarts){
  const queue=[{at:army.region,months:0,cost:0,legs:[]}],labels=new Map();
  while(queue.length){
   queue.sort((a,b)=>a.cost-b.cost||a.months-b.months);
   const path=queue.shift();
   if(targets.has(path.at))return path;
   const old=labels.get(path.at)||[];
   if(old.some(p=>p.cost<=path.cost&&p.months<=path.months))continue;
   labels.set(path.at,[...old,path]);
   if(!roads.has(path.at))roads.set(path.at,neighbours(path.at));
   for(const id of roads.get(path.at)){
    if(!regions.has(id)||id===army.region||path.legs.some(l=>l.id===id))continue;
    if(!path.legs.length&&excludedStarts?.has(id))continue;
    if(avoid?.from===path.at&&avoid.id===id)continue;
    const next=advance(path,id);
    if(next)queue.push(next);
   }
  }
 }
 const first=best();
 if(!first)return [];
 const choices=[first];
 if(limit>1){
  // Preserve distinct first orders before offering detours that diverge
  // later. Comparing each edge of the best path alone misses a third gate.
  const starts=new Set([first.legs[0].id]);
  while(choices.length<limit){
   const alt=best(null,starts);
   if(!alt)break;
   choices.push(alt);starts.add(alt.legs[0].id);
  }
  if(choices.length<limit)for(const leg of first.legs.slice(1)){
   const alt=best(leg);
   if(alt&&!choices.some(c=>c.legs.length===alt.legs.length&&c.legs.every((l,i)=>l.id===alt.legs[i].id)))choices.push(alt);
  }
  choices.sort((a,b)=>a.cost-b.cost||a.months-b.months);
 }
 return choices.slice(0,limit);
}
