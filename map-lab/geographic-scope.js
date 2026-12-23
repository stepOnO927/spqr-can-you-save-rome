import land from '../land.js?v=world-main-merge-1';
import {MARCH_POINTS} from '../march-geography.js?v=world-main-merge-1';
import {contextAreas} from '../context-areas.js';

// Repeatable inspection windows in WGS84, not political or scenario borders.
// Keep longitudes disjoint so a gap can be counted in only one window.
export const windows=[
 {id:'mediterranean',bounds:[-10,24,40,51],name:['Mediterranean and Gaul','地中海与高卢']},
 {id:'iran',bounds:[40,24,60,44],name:['Iranian plateau and approaches','伊朗高原及周边']},
 {id:'centralAsia',bounds:[60,33,88,47],name:['Central Asia','中亚']},
 {id:'east',bounds:[88,28,116,43],name:['Han and the eastern oases','汉地与东部绿洲']}
];
function inside(ring,x,y){
 let hit=false;
 for(let i=1;i<ring.length;i++){
  const [a,b]=ring[i-1],[c,d]=ring[i];
  if((b>y)!==(d>y)&&x<a+(y-b)*(c-a)/(d-b))hit=!hit;
 }
 return hit;
}
function contains({geometry:g},x,y){
 const parts=g.type==='Polygon'?[g.coordinates]:g.coordinates;
 return parts.some(([outer,...holes])=>inside(outer,x,y)&&!holes.some(h=>inside(h,x,y)));
}

// Called only after the actual control, guide and road layers miss.
// A camera shortcut never confers knowledge, ownership or military access.
export function geographyAt(regions,longitude,latitude){
 const x=((longitude+180)%360+360)%360-180,y=latitude;
 const area=windows.find(({bounds:[w,s,e,n]})=>x>=w&&x<e&&y>=s&&y<n);
 const ids=new Set(regions.map(r=>r.id));
 const inactive=contextAreas.features.find(f=>!ids.has(f.properties.id)&&contains(f,x,y));
 const onLand=land.features.some(f=>contains(f,x,y));
 const nearby=regions.filter(r=>MARCH_POINTS[r.id]).map(({id})=>{
  const [lon,lat]=MARCH_POINTS[id],rad=Math.PI/180;
  const angle=Math.sin((lat-y)*rad/2)**2+Math.cos(y*rad)*Math.cos(lat*rad)*Math.sin((lon-x)*rad/2)**2;
  return {id,km:Math.round(12742*Math.asin(Math.sqrt(Math.min(1,angle))))};
 }).sort((a,b)=>a.km-b.km).slice(0,2);
 return {area,inactive:inactive?.properties.id,onLand,nearby};
}
