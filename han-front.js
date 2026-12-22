import {TERRAIN,LAKES,RIVERS,FRONTIER} from './han/geography.js?v=world-main-merge-1';
import {ROUTES} from './data.js?v=world-main-merge-1';
import {reportedControl} from './control-intelligence.js?v=world-main-merge-1';
import {identity} from './identity.js?v=world-main-merge-1';

// The integrated campaign has five anchors. Do not substitute provinces from
// the independent eastern simulation or manufacture territorial boundaries.
const seats={
 hanGuanzhong:['Chang’an','长安',-32,35],
 hanHenan:['Luoyang','洛阳',41,31],
 hanShu:['Chengdu','成都',-20,34],
 hanHexi:['Dunhuang','敦煌',19,34],
 shanshanOasis:['Shanshan','鄯善',-23,36]
};
export const hanSeat=id=>Object.hasOwn(seats,id);
export function hanCamera(width){
 return width<=800?[1880,131,610,519]:width>1100&&width<1320?[1580,94,1000,556]:[1664,94,969,556];
}
const colors={plateau:'#a39678',steppe:'#929e77',mountain:'#877958',hills:'#889371',desert:'#dab578',marsh:'#77a294'};
function geography(P,terrain,zh){
 const points=pts=>pts.map(p=>P(p).map(Math.round).join(',')).join(' ');
 const ridges=[];
 const zones=TERRAIN.filter(r=>r.pts.some(p=>p[0]>=78)).map(r=>{
  if(r.kind==='mountain'){
   for(let i=1;i<=r.pts.length;i++){
    const [x,y]=P(r.pts[i-1]),[a,b]=P(r.pts[i%r.pts.length]);
    if(a<=x)continue;
    const count=Math.ceil((a-x)/15);
    for(let j=0;j<count;j++){
     const h=6+((i+j)*7%6);
     ridges.push(`<path transform="translate(${Math.round(x+(a-x)*j/count)} ${Math.round(y+(b-y)*j/count)})" d="M-9 4L0 -${h} 9 4 0 1Z" stroke="#67583c" stroke-width=".8" fill="#d1be93"/>`);
    }
   }
  }
  return `<polygon points="${points(r.pts)}" fill="${colors[r.kind]}" opacity="${terrain ? .84 : .46}"/>`;
 }).join('');
 const lakes=LAKES.map(r=>`<polygon points="${points(r.pts)}" fill="#557e84"/>`).join('');
 const rivers=Object.values(RIVERS).filter(r=>r.pts.some(p=>p[0]>=79)).map(r=>`<polyline points="${points(r.pts)}" fill="none" stroke="#477989" stroke-width="${r.major?2.3:1.1}"/>`).join('');
 const names=[[96,44.4,'GOBI','戈 壁'],[93,32,'TIBETAN PLATEAU','青 藏 高 原'],[104,46,'STEPPE','北 方 草 原'],[100,36.6,'QILIAN','祁 连 山'],[118,37.9,'BOHAI','渤 海'],[106.7,32.8,'QINLING','秦 岭'],[110,29.1,'YANGTZE','长 江'],[107,41.5,'YELLOW RIVER','黄 河']];
 return `<g pointer-events="none" class="han-geography"><g clip-path="url(#landclip)">${zones}${lakes}${rivers}<g opacity=".65">${ridges.join('')}</g>
 <polyline points="${points(FRONTIER)}" fill="none" stroke="#584a34" stroke-dasharray="4 3" stroke-width="1.7"/></g>
 ${names.map(([lon,lat,en,cn])=>{const [x,y]=P([lon,lat]);return `<text x="${x}" y="${y}" fill="#382e1e" opacity=".68" text-anchor="middle" font-size="11" letter-spacing="1">${zh?cn:en}</text>`}).join('')}</g>`;
}
const landscapes=new Map();
export function westernHan(s,P,point,lang,mode,selected,reachable){
 const zh=lang==='zh',terrain=mode==='terrain',key=lang+mode;
 if(!landscapes.has(key))landscapes.set(key,geography(P,terrain,zh));
 const regions=s.regions.filter(r=>hanSeat(r.id)),visible=new Set(regions.map(r=>r.id));
 const links=ROUTES.filter(([from,to])=>visible.has(from)&&visible.has(to)).map(([from,to,type])=>{
  const [x,y]=point(from),[u,v]=point(to);
  return `<path data-han-road="${from}-${to}" d="M${x} ${y}L${u} ${v}" fill="none" stroke="#564029" stroke-width="2.2" stroke-dasharray="${type==='frontier'?'3 6':'8 3'}"/>`;
 }).join('');
 const towns=regions.map(r=>{
  const [x,y]=point(r.id),[en,cn,dx,dy]=seats[r.id],info=reportedControl(s,s.player,r.id);
  const color=info?.owner?identity(info.owner,s).map:'#544d43',name=r.name[zh?1:0];
  const ring=selected===r.id?'#fff3aa':reachable.includes(r.id)?'#7affe4':'#ecd8a8';
  const label=zh?cn:en;
  return `<g class="evidence-command han-town" data-map-group="${r.id}" role="button" tabindex="0" aria-label="${name}" transform="translate(${x} ${y})" style="cursor:pointer;pointer-events:all">
  <rect x="${Math.min(-19,dx-36)}" y="-19" width="${Math.max(19,dx+36)-Math.min(-19,dx-36)}" height="${dy+26}" fill="transparent"/>
  <title>${name} · ${label}</title>
  <path d="M0 0L${dx} ${dy-5}" stroke="#544634" fill="none"/>
  <rect x="-19" y="-19" width="38" height="38" fill="transparent"/>
  <rect x="-13" y="-13" width="26" height="26" rx="4" fill="${color}" stroke="#382515" stroke-width="3"/>
  <rect x="-12" y="-12" width="24" height="24" rx="3" fill="none" stroke="${ring}" stroke-width="${selected===r.id?3:1.4}"/>
  <path fill="#ffefc4" d="M-10 -3L0 -9 10 -3H7V0H9V7H2V3H-2V7H-9V0H-7V-3Z"/>
  <rect x="${dx-36}" y="${dy-13}" width="72" height="20" rx="3" fill="#211c17" stroke="${ring}"/>
  <text x="${dx}" y="${dy+1}" fill="#ffe7b7" text-anchor="middle" font-size="12" font-weight="bold">${label}</text>
  </g>`;
 }).join('');
 return landscapes.get(key)+`<g pointer-events="none">${links}</g>`+towns;
}
