import {TERRAIN,LAKES,RIVERS,FRONTIER} from './han/geography.js?v=world-main-merge-1';
import {ROUTES} from './data.js?v=world-main-merge-1';
import {reportedControl} from './control-intelligence.js?v=world-main-merge-1';
import {identity} from './identity.js?v=world-main-merge-1';

// Optional Southern Route seats extend the five eastern anchors without importing provinces from
// the independent eastern simulation or manufacture territorial boundaries.
const seats={
 hanGuanzhong:['Chang’an','长安',-32,35],
 hanHenan:['Luoyang','洛阳',41,31],
 hanShu:['Chengdu','成都',-20,34],
 hanHexi:['Dunhuang','敦煌',19,34],
 bactra:['Bactra','巴克特拉',0,39],puli:['Puli','蒲犁',-45,42],shache:['Yarkand','莎车',0,-39],
 yutian:['Khotan','于阗',24,42],qiemo:['Qiemo','且末',-13,42],
 shanshanOasis:['Shanshan','鄯善',-23,36]
};
export const hanSeat=id=>Object.hasOwn(seats,id);
export function hanCamera(width){
 return width<=800?[1880,131,610,519]:width>1100&&width<1320?[1580,94,1000,556]:[1664,94,969,556];
}
const colors={plateau:'#a39678',steppe:'#929e77',mountain:'#877958',hills:'#889371',desert:'#dab578',marsh:'#77a294'};
function geography(P,terrain,zh,winter){
 const points=pts=>pts.map(p=>P(p).map(Math.round).join(',')).join(' ');
 const ridges=[];
 const zones=TERRAIN.filter(r=>r.pts.some(p=>p[0]>=78)).map(r=>{
  if(r.kind==='mountain'){
   for(let i=1;i<=r.pts.length;i++){
    const [x,y]=P(r.pts[i-1]),[a,b]=P(r.pts[i%r.pts.length]);
    if(a<=x)continue;
    const count=Math.ceil((a-x)/15);
    for(let j=0;j<count;j++){
     const h=7+((i+j)*7%14);
     ridges.push(`<g transform="translate(${Math.round(x+(a-x)*j/count)} ${Math.round(y+(b-y)*j/count+4*Math.sin(j*7+i))})">
      <path d="M-13 6L0 -${h}L12 6L-1 3Z" stroke="#574630" fill="#caa370"/>
      <path d="M0 -${h}L12 6L0 3L3 -1L-1 -3Z" fill="#4a493e"/>
      <path d="M-7 -${h*.35}L0 -${h}L7 -${h*.32}L1 -${h*.58}L-1 -${h*.4}L-3 -${h*.53}Z" fill="#fffae3" opacity="${winter?1:.55}"/></g>`);
    }
   }
  }
  return `<polygon points="${points(r.pts)}" fill="${colors[r.kind]}" opacity="${terrain ? .84 : .46}"/>`;
 }).join('');
 const sands=[];
 for(const pos of [[90,43],[100,44],[104,45],[87,41],[96,42],[101,42]]){
  const [x,y]=P(pos);
  for(let k=0;k<8;k++)sands.push(`M${Math.round(x+(k*17)%55-30)} ${Math.round(y+k*5-22)}q11-8 24 0q-10-4-24 0Z`);
 }
 const lakes=LAKES.map(r=>`<polygon points="${points(r.pts)}" fill="#557e84"/>`).join('');
 const rivers=Object.values(RIVERS).filter(r=>r.pts.some(p=>p[0]>=79)).map(r=>`<polyline points="${points(r.pts)}" fill="none" stroke="#477989" stroke-width="${r.major?2.3:1.1}"/>`).join('');
 const names=[[96,44.4,'GOBI','戈 壁'],[93,32,'TIBETAN PLATEAU','青 藏 高 原'],[104,46,'STEPPE','北 方 草 原'],[100,36.6,'QILIAN','祁 连 山'],[118,37.9,'BOHAI','渤 海'],[106.7,32.8,'QINLING','秦 岭'],[110,29.1,'YANGTZE','长 江'],[107,41.5,'YELLOW RIVER','黄 河']];
 return `<g pointer-events="none" class="han-geography"><g clip-path="url(#landclip)">${zones}<path d="${sands.join('')}" fill="#9b6b39" opacity=".55"/>${lakes}${rivers}<g opacity=".65">${ridges.join('')}</g>
 <polyline points="${points(FRONTIER)}" fill="none" stroke="#584a34" stroke-dasharray="4 3" stroke-width="1.7"/></g>
 ${names.map(([lon,lat,en,cn])=>{const [x,y]=P([lon,lat]);return `<text x="${x}" y="${y}" fill="#382e1e" opacity=".68" text-anchor="middle" font-size="11" letter-spacing="1">${zh?cn:en}</text>`}).join('')}</g>`;
}
const landscapes=new Map();
export function westernHan(s,P,point,lang,mode,selected,reachable,guides=''){
 const zh=lang==='zh',terrain=mode==='terrain',winter=[1,2,12].includes(s.month),key=lang+mode+winter;
 if(!landscapes.has(key))landscapes.set(key,geography(P,terrain,zh,winter));
 const regions=s.regions.filter(r=>hanSeat(r.id)),visible=new Set(regions.map(r=>r.id));
 if(s.eurasia)visible.add('merv');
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
  <rect x="${Math.min(-19,dx-36)}" y="-19" width="${Math.max(19,dx+36)-Math.min(-19,dx-36)}" height="${Math.max(38,dy+26)}" fill="transparent"/>
  <title>${name} · ${label}</title>
  <path d="M0 0L${dx} ${dy-5}" stroke="#544634" fill="none"/>
  <rect x="-19" y="-19" width="38" height="38" fill="transparent"/>
  <ellipse cy="4" rx="20" ry="7" fill="#271c19" opacity=".45"/>
  <path d="M-17 5V-8H17V5L0 9Z" fill="${color}" stroke="#34221d" stroke-width="2"/>
  <path d="M-16 4V-9H16V4L0 8Z" fill="none" stroke="${ring}" stroke-width="${selected===r.id?2.6:1.4}"/>
  <path fill="#5a3725" d="M-4 6V0A4 4 0 0 1 4 0V6Z"/>
  <path fill="#294b4b" stroke="#f1cc8d" d="M-22-12Q-11-8 0-21Q11-8 22-12L17-6H-17Z"/>
  ${r.id==='hanGuanzhong'?'<path fill="#1b3c46" stroke="#f8cd7f" d="M-15-21Q-4-18 0-30Q4-18 15-21L10-16H-10Z"/>':''}
  <rect x="${dx-36}" y="${dy-13}" width="72" height="20" rx="3" fill="#211c17" stroke="${ring}"/>
  <text x="${dx}" y="${dy+1}" fill="#ffe7b7" text-anchor="middle" font-size="12" font-weight="bold">${label}</text>
  </g>`;
 }).join('');
 return landscapes.get(key)+guides+`<g pointer-events="none">${links}</g>`+towns;
}
