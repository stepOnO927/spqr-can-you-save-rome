// Epic challenges compare gains since the same opening snapshot, not empire size.
import {metrics} from './paths.js';

const holds=(s,id)=>s.regions.some(r=>r.owner===id);
const routes=[2,3,0,1];
export function openGames(s){
 const a=s.race;
 if(a.key!=='epic'||a.result)return;
 const start={};
 for(const id of Object.keys(a.players)){
  if(holds(s,id))start[id]=metrics(s,id).map(x=>x.pct);
 }
 a.games={path:routes[a.round%4],start,entries:{}};
}
export function challenge(s,id,target){
 const a=s.race,g=a?.games;
 if(a?.key!=='epic'||a.result||!g||g.entries[id]||id===target||
    !g.start[id]||!g.start[target]||!holds(s,id)||!holds(s,target))return false;
 const elapsed=s.year*12+s.month-a.start-a.round*24;
 if(elapsed<0||elapsed>=12)return false;
 g.entries[id]={target};
 return true;
}
export function contest(s,id){
 const g=s.race.games,base=g.start[id];
 const gains=s.paths.nations[id].progress.map((x,i)=>x-base[i]);
 // At opening the engine hasn't calculated the first public standings yet.
 if(s.year*12+s.month===s.race.start)return 0;
 return gains[g.path]*2+Math.max(0,...gains.filter((_,i)=>i!==g.path));
}
export function sponsor(s,id,kind){
 const a=s.race,g=a?.games,e=g?.entries[id],f=s.factions[id];
 if(a?.key!=='epic'||a.result||!e||e.backing||!holds(s,id)||!holds(s,e.target))return false;
 const elapsed=s.year*12+s.month-a.start-a.round*24;
 if(elapsed<12||elapsed>=24)return false;
 if(kind==='grain'&&f.food>=18)f.food-=18;
 else if(kind==='gold'&&f.treasury>=12)f.treasury-=12;
 else return false;
 e.backing=kind;
 return true;
}
export function playGames(s,t,auto){
 const a=s.race;
 if(!a.games)openGames(s);
 const g=a.games,ids=Object.keys(g.start).filter(id=>holds(s,id));
 const bots=ids.filter(id=>auto||id!==s.player);
 for(const id of bots){
  const f=s.factions[id];
  if(!g.entries[id]&&t.left>12){
   const rivals=ids.filter(k=>k!==id).sort((x,y)=>
    Math.abs(g.start[x][g.path]-g.start[id][g.path])-Math.abs(g.start[y][g.path]-g.start[id][g.path]));
   if(rivals.length)challenge(s,id,rivals[0]);
  }
  const e=g.entries[id];
  if(t.left<=12&&t.left>0&&e&&!e.backing&&holds(s,e.target)){
   const gap=contest(s,e.target)-contest(s,id);
   if(gap>=0&&gap<=3&&contest(s,id)>0){
    if(f.food>=85)sponsor(s,id,'grain');
    else if(f.treasury>=65)sponsor(s,id,'gold');
   }
  }
 }
 if(t.left!==0)return;
 for(const id of ids){
  const p=a.players[id],e=g.entries[id];
  p.duel=null;
  if(!e)continue;
  const raw=contest(s,id),mine=raw+(e.backing?4:0);
  const rival=holds(s,e.target)?contest(s,e.target)+(g.entries[e.target]?.backing?4:0):0;
  // No award for buying a tie-break without developing any route.
  const points=raw>0&&mine>rival?6:0;
  p.points+=points;
  p.duel={target:e.target,path:g.path,mine,rival,points,raw};
 }
}
