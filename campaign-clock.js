import {buildNetwork,networkScore} from './campaign-network.js';
import {openGames,playGames} from './campaign-rivals.js';
// A separate race, never a substitute for an earned four-path victory.
export const clocks={
 blitz:['闪电','Blitz',36,12],quick:['快速','Quick',72,12],
 standard:['标准','Standard',144,18],epic:['史诗','Epic',240,24],
 marathon:['马拉松','Marathon',432,24]
};
const date=s=>s.year*12+s.month;
const land=(s,id)=>s.regions.filter(r=>r.owner===id);
const knowledge=(s,id)=>{
 const x=s.inventions[id];
 return x?x.knownIdeas.length+x.knownMaterial.length:0;
};
const targets=['march','study','relief'];
const active=(s,id)=>s.paths.nations[id]&&land(s,id).length>0;
function baseline(s,id){
 const rs=land(s,id);
 return {size:rs.length,books:knowledge(s,id),town:rs.sort((a,b)=>a.loyalty-b.loyalty)[0]?.id};
}
export function startClock(s,key){
 if(!Object.hasOwn(clocks,key)||!s.paths?.nations[s.player]||!active(s,s.player))return;
 const players={};
 for(const id of Object.keys(s.paths.nations)){
  if(active(s,id))players[id]={...baseline(s,id),points:0};
 }
 s.race={key,start:date(s),round:0,players};
 openGames(s);
}
export function timing(s){
 const a=s.race;
 if(!a||!Object.hasOwn(clocks,a.key))return;
 const [zh,en,total,span]=clocks[a.key],elapsed=date(s)-a.start;
 return {zh,en,total,span,elapsed,left:(1+a.round)*span-elapsed,window:Math.ceil(span/3)+a.round*span-elapsed};
}
export function pledge(s,id,target){
 const a=s.race,p=a?.players?.[id];
 if(!p||a.result||p.target||target===p.ban||!targets.includes(target)||!(timing(s)?.window>0)||!active(s,id))return false;
 p.target=target;
 return true;
}
export function objectives(s,id){
 const p=s.race.players[id],rs=land(s,id),town=rs.find(r=>r.id===p.town);
 return {march:[rs.length,p.size+1],study:[knowledge(s,id),p.books+2],
  relief:[town?Math.min(town.loyalty,s.factions[id].food):0,65]};
}
function plan(s,id,p){
 const f=s.factions[id],n=s.paths.nations[id];
 const priorities=[
  [f.food<30||n.goal===2?'march':'study',2],
  ['relief',f.food>=65&&land(s,id).some(r=>r.id===p.town&&r.loyalty>=60)?3:0],
  ['march',s.wars.some(w=>w.includes(id))?1.5:0],['study',1]
 ];
 for(const [key] of priorities.sort((a,b)=>b[1]-a[1]))if(pledge(s,id,key))break;
}
function settle(s,id,p){
 const f=s.factions[id],key=p.target;
 if(key){
  const [got,need]=objectives(s,id)[key];
  const ok=got>=need;
  p.last={key,ok,got,need};
  p.ban=ok?key:null;
  if(ok){
   p.points+=4;
   if(key==='march')f.food+=24;
   if(key==='study')f.treasury+=16;
   if(key==='relief')for(const r of land(s,id))r.loyalty=Math.min(100,r.loyalty+4);
  }
 }else{p.last=null;p.ban=null}
 p.target=null;
 Object.assign(p,baseline(s,id));
}
export function standings(s){
 const rows=[];
 for(const [id,p] of Object.entries(s.race.players)){
  if(!active(s,id))continue;
  const paths=[...s.paths.nations[id].progress].sort((a,b)=>b-a);
  const score=paths[0]+Math.floor(paths[1]/2)+p.points+(s.race.key==='marathon'?networkScore(s,id):0);
  rows.push({id,score});
 }
 return rows.sort((a,b)=>b.score-a.score);
}
export function advanceClock(s,auto){
 const a=s.race,t=timing(s);
 if(!t||a.result||a.checked===date(s))return;
 a.checked=date(s);
 if(a.key==='epic')playGames(s,t,auto);
 if(a.key==='marathon')buildNetwork(s,t,auto);
 for(const [id,p] of Object.entries(a.players)){
  if(!active(s,id)){
   // Do not carry an expired pledge into a later reconquest.
   if(t.left===0){p.target=null;p.ban=null;p.last=null}
   p.landless=true;
   continue;
  }
  if(p.landless){
   if(!p.target)Object.assign(p,baseline(s,id));
   delete p.landless;
  }
  if(!p.target&&(auto||id!==s.player)&&t.window>0)plan(s,id,p);
  if(t.left===0)settle(s,id,p);
 }
 if(t.left===0){a.round++;openGames(s)}
 if(t.elapsed>=t.total||Object.keys(a.players).filter(id=>active(s,id)).length<=1){
  a.result=standings(s);
  a.finished=t.elapsed;
 }
}
