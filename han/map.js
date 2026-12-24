// Strategic map of the Han theatre.
//
// Territory shapes are schematic gameplay areas: a Voronoi partition of
// approximate regional anchor points, clipped to the Natural Earth coastline.
// They are not reconstructed historical frontiers. Borders between cells of
// different territories are drawn by level — territory, circuit (州部),
// theatre (战区) and state — so the map shows the administrative and military
// structure. A schematic terrain layer (plateau, ranges, deserts, steppe,
// marsh), lakes and rivers sits under the political colours.
// Map modes: political 政区 · circuits 州部 · theatres 战区 · terrain 地形.
import LAND from '../land.js?v=world-main-merge-1';
import {REGIONS,ROUTES,ZHOU,THEATERS} from './data.js?v=world-main-merge-1';
import {REGION_GEO,OUTSIDE,TERRAIN,LAKES,RIVERS,FRONTIER} from './geography.js?v=world-main-merge-1';
import {COMMODITIES} from '../market-goods.js?v=world-main-merge-1';
import {ownMarketIntelligence} from '../trade-intelligence.js?v=world-main-merge-1';
import {dateLabel,usesContinuousHanCalendar} from './util.js?v=world-main-merge-1';
import {factionMark,identity} from '../identity.js?v=world-main-merge-1';
import {regionFactsForViewer,regionPoliticalKnowledge} from './region-knowledge.js';

export const VIEW={lon0:27,lon1:127,lat0:55,lat1:23,W:1400,H:760};
export const project=([lon,lat])=>[Math.round((lon-VIEW.lon0)/(VIEW.lon1-VIEW.lon0)*VIEW.W*10)/10,Math.round((VIEW.lat0-lat)/(VIEW.lat0-VIEW.lat1)*VIEW.H*10)/10];
export const CAMERAS={all:{name:['Eurasia','欧亚全图'],box:[28,125,53.5,24.5]},central:{name:['Central Asia','中亚'],box:[58,91,47,29]},iran:{name:['Iranian World','伊朗世界'],box:[40,69,43,25]},caucasus:{name:['Caucasus','高加索'],box:[36,52,46,31]},core:{name:['Guanzhong & the Plain','关中与中原'],box:[101,123,41.5,26.5]},hexi:{name:['Hexi Corridor','河西走廊'],box:[90,110,44,33]},west:{name:['Western Regions','西域'],box:[65,96,47,34.5]},steppe:{name:['The Steppe','草原'],box:[82,120,55,38]}};
export function cameraScale(id){const c=CAMERAS[id]||CAMERAS.all;return (c.box[1]-c.box[0])/(VIEW.lon1-VIEW.lon0)}
export function cameraBox(id){const c=CAMERAS[id]||CAMERAS.all;const [a,b]=project([c.box[0],c.box[2]]),[x,y]=project([c.box[1],c.box[3]]);return `${a} ${b} ${x-a} ${y-b}`}
export const MODES={political:['Political','政区'],circuits:['Circuits','州部'],theaters:['Theatres','战区'],terrain:['Terrain','地形']};

// ---------- geometry (computed once) ----------
const pathOf=(pts,close=true)=>pts.map((p,i)=>(i?'L':'M')+p[0]+','+p[1]).join('')+(close?'Z':'');
const lonlatPath=(pts,close=true)=>pathOf(pts.map(project),close);
function smooth(pts){ // Chaikin smoothing for rivers and terrain outlines
 let p=pts;for(let k=0;k<2;k++){const o=[p[0]];for(let i=0;i<p.length-1;i++){const [a,b]=[p[i],p[i+1]];o.push([a[0]*0.75+b[0]*0.25,a[1]*0.75+b[1]*0.25],[a[0]*0.25+b[0]*0.75,a[1]*0.25+b[1]*0.75])}o.push(p[p.length-1]);p=o}return p}
function smoothClosed(pts){let p=pts;for(let k=0;k<2;k++){const o=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];o.push([a[0]*0.75+b[0]*0.25,a[1]*0.75+b[1]*0.25],[a[0]*0.25+b[0]*0.75,a[1]*0.25+b[1]*0.75])}p=o}return p}
// clip a convex polygon (vertices tagged with the site that created the edge
// leaving them) to the half-plane closer to site a than to site b.
function clip(poly,a,b,tag){
 const dx=b[0]-a[0],dy=b[1]-a[1],mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,side=p=>(p.x-mx)*dx+(p.y-my)*dy;
 const out=[];
 for(let i=0;i<poly.length;i++){const P=poly[i],Q=poly[(i+1)%poly.length],sp=side(P),sq=side(Q);
  if(sp<=0)out.push(P);
  if((sp<=0)!==(sq<=0)){const t=sp/(sp-sq),I={x:P.x+(Q.x-P.x)*t,y:P.y+(Q.y-P.y)*t};I.tag=sp<=0?tag:P.tag;out.push(I)}}
 return out;
}
function buildGeometry(P,W,H,lonMin,lonMax,latMin,latMax){
 const sites=[];
 for(const r of REGIONS)for(const a of (REGION_GEO[r.id]?.anchors||[[r.lon,r.lat]]))sites.push({region:r.id,p:P(a)});
 OUTSIDE.forEach((o,k)=>{for(const a of o.pts)sites.push({region:null,outside:k,p:P(a)})});
 const box=[{x:-40,y:-40,tag:-1},{x:W+40,y:-40,tag:-1},{x:W+40,y:H+40,tag:-1},{x:-40,y:H+40,tag:-1}];
 const cells=sites.map((s,i)=>{let poly=box.map(v=>({...v}));
  // nearest sites first keeps polygons small quickly
  const order=sites.map((o,j)=>[j,(o.p[0]-s.p[0])**2+(o.p[1]-s.p[1])**2]).filter(([j])=>j!==i).sort((x,y)=>x[1]-y[1]);
  for(const [j] of order){const o=sites[j];
   // a site further than twice the cell radius cannot cut the cell
   const rad=Math.max(...poly.map(v=>(v.x-s.p[0])**2+(v.y-s.p[1])**2));if((o.p[0]-s.p[0])**2+(o.p[1]-s.p[1])**2>4*rad)break;
   poly=clip(poly,s.p,o.p,j);if(poly.length<3)break}
  return poly});
 // territory shapes and border segments
 const regionCells={},segments=[];
 cells.forEach((poly,i)=>{const s=sites[i];const key=s.region||('outside:'+s.outside);(regionCells[key]||=[]).push(poly);
  for(let k=0;k<poly.length;k++){const P=poly[k],Q=poly[(k+1)%poly.length];if(P.tag<=i)continue; // each shared edge once (j>i)
   const o=sites[P.tag];if(!o)continue;const ka=s.region||('outside:'+s.outside),kb=o.region||('outside:'+o.outside);if(ka===kb)continue;
   segments.push({a:ka,b:kb,d:`M${P.x.toFixed(1)},${P.y.toFixed(1)}L${Q.x.toFixed(1)},${Q.y.toFixed(1)}`})}});
 const area=poly=>poly.reduce((a,p,i)=>{const q=poly[(i+1)%poly.length];return a+p.x*q.y-q.x*p.y},0)/2;
 const centroid=polys=>{let A=0,X=0,Y=0;for(const poly of polys){for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length],c=p.x*q.y-q.x*p.y;X+=(p.x+q.x)*c;Y+=(p.y+q.y)*c;A+=c/2}}return A?[X/(6*A),Y/(6*A)]:[0,0]};
 const shapes={},centres={};
 for(const [k,polys] of Object.entries(regionCells)){shapes[k]=polys.map(poly=>'M'+poly.map(v=>v.x.toFixed(1)+','+v.y.toFixed(1)).join('L')+'Z').join('');centres[k]=centroid(polys)}
 // label anchors: prefer the seat for small territories
 for(const r of REGIONS){const seat=P([r.lon,r.lat]),c=centres[r.id];const d=Math.hypot(seat[0]-c[0],seat[1]-c[1]);centres[r.id]=d>60?[(seat[0]*2+c[0])/3,(seat[1]*2+c[1])/3]:c}
 const groupCentre=(field,id)=>{const list=REGIONS.filter(r=>r[field]===id);const xs=list.map(r=>centres[r.id]);return [xs.reduce((a,p)=>a+p[0],0)/xs.length,xs.reduce((a,p)=>a+p[1],0)/xs.length]};
 const land=[];for(const f of LAND.features){const polys=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;
  for(const poly of polys){const ring=poly[0];if(!ring.some(([x,y])=>x>lonMin-10&&x<lonMax+10&&y>latMin-10&&y<latMax+10))continue;land.push(pathOf(ring.map(P)))}}
 return {shapes,centres,segments,land:land.join(''),theaterCentre:Object.fromEntries(Object.keys(THEATERS).map(t=>[t,groupCentre('theater',t)])),zhouCentre:Object.fromEntries(Object.keys(ZHOU).filter(z=>z!=='waifan'&&REGIONS.some(r=>r.zhou===z)).map(z=>[z,groupCentre('zhou',z)])),
  terrain:TERRAIN.map(t=>({...t,d:pathOf(smoothClosed(t.pts.map(P)))})),lakes:LAKES.map(l=>({...l,d:pathOf(smoothClosed(l.pts.map(P)))})),
  rivers:Object.values(RIVERS).map(r=>({...r,d:pathOf(smooth(r.pts.map(P)),false)})),frontier:pathOf(FRONTIER.map(P),false)};
}

let GEO=null;
function geometry(){return GEO||=buildGeometry(project,VIEW.W,VIEW.H,VIEW.lon0,VIEW.lon1,VIEW.lat1,VIEW.lat0)}
const GEO_BY_KEY={};
// Geometry in any equirectangular projection (used to draw the East inside the Roman map).
export function geometryFor(key,P,{W,H,lonMin=VIEW.lon0,lonMax=VIEW.lon1,latMin=VIEW.lat1,latMax=VIEW.lat0}){return GEO_BY_KEY[key]||=buildGeometry(P,W,H,lonMin,lonMax,latMin,latMax)}
export function regionPoint(id){const r=REGIONS.find(x=>x.id===id);return project([r.lon,r.lat])}
export const territoryGeometry=()=>geometry();

const TERRAIN_FILL={plateau:'url(#t-plateau)',mountain:'url(#t-mountain)',desert:'url(#t-desert)',steppe:'url(#t-steppe)',hills:'url(#t-hills)',marsh:'url(#t-marsh)'};
const TERRAIN_TINT={plateau:'#c9b9a0',mountain:'#b8a68a',desert:'#e8d39c',steppe:'#cdd2a0',hills:'#cbbd98',marsh:'#b9c6a8'};
const defsFor=k=>`<defs>
<clipPath id="land-clip"><path d="${''}"/></clipPath>
<pattern id="t-mountain" width="18" height="14" patternUnits="userSpaceOnUse" patternTransform="scale(${k})"><path d="M1 12 L6 4 L11 12 M8 12 L12 6 L16 12" fill="none" stroke="#6e5a3e" stroke-width="1.1" stroke-linejoin="round" opacity=".55"/></pattern>
<pattern id="t-plateau" width="22" height="16" patternUnits="userSpaceOnUse" patternTransform="scale(${k})"><path d="M2 13 L7 6 L12 13" fill="none" stroke="#7d6b55" stroke-width="1" opacity=".35"/><path d="M13 8h6" stroke="#7d6b55" opacity=".25"/></pattern>
<pattern id="t-desert" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="scale(${k})"><circle cx="2" cy="3" r=".9" fill="#a8823e" opacity=".55"/><circle cx="7" cy="8" r=".8" fill="#a8823e" opacity=".45"/><circle cx="8" cy="2" r=".5" fill="#a8823e" opacity=".4"/></pattern>
<pattern id="t-steppe" width="14" height="10" patternUnits="userSpaceOnUse" patternTransform="scale(${k})"><path d="M2 8 l1.5 -4 M4 8 l0 -4.5 M6 8 l-1.5 -4" stroke="#6f7a3e" stroke-width=".8" opacity=".45"/></pattern>
<pattern id="t-hills" width="16" height="10" patternUnits="userSpaceOnUse" patternTransform="scale(${k})"><path d="M1 8 q4 -6 8 0" fill="none" stroke="#7d6a48" stroke-width=".9" opacity=".45"/></pattern>
<pattern id="t-marsh" width="12" height="8" patternUnits="userSpaceOnUse" patternTransform="scale(${k})"><path d="M1 5h4M7 3h4" stroke="#4f7b8f" stroke-width=".9" opacity=".6"/></pattern>
<pattern id="protect-stripes" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="scale(${k}) rotate(45)"><rect width="3" height="8" fill="#a2311f" opacity=".42"/></pattern>
<pattern id="outside-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="scale(${k}) rotate(-35)"><path d="M0 0v7" stroke="#6d6250" stroke-width=".7" opacity=".35"/></pattern>
<filter id="paper"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" result="n"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="table" tableValues="0 .07"/></feComponentTransfer><feBlend in="SourceGraphic" mode="multiply"/></filter>
</defs>`;

// ---------- draw ----------
export function drawMap(s,{lang=0,selected=null,selectedArmy=null,visibleArmy=()=>true,colors={},targets=new Set(),silkPath=null,camera='all',mode='political',oasisStanding={}}={}){
 const g=geometry(),L=v=>Array.isArray(v)?v[lang]:v,k=cameraScale(camera),f=n=>(n*k).toFixed(2);
 const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const knowledge=Object.fromEntries(s.regions.map(r=>[r.id,regionPoliticalKnowledge(s,r)]));
 const owner=Object.fromEntries(s.regions.map(r=>[r.id,knowledge[r.id].owner]));
 const reg=Object.fromEntries(s.regions.map(r=>[r.id,r]));
 const fillFor=id=>{if(id.startsWith('outside'))return '#cfc3a6';const r=reg[id];
  if(mode==='political')return colors[owner[id]]||'#9a9080';
  if(mode==='circuits')return ZHOU[r.zhou]?.color||'#8a785d';
  if(mode==='theaters'){const keys=Object.keys(THEATERS),i=keys.indexOf(r.theater);return `hsl(${(i*47)%360} 32% 55%)`}
  if(mode==='supply'){const supply=regionFactsForViewer(s,r).supply;return supply==null?'#a99b7e':supply>=6?'#627751':supply>=3?'#b5a26b':'#9d614f'}
  if(mode==='economy'){const tax=regionFactsForViewer(s,r).tax;return tax==null?'#a99b7e':tax>=5?'#8b7150':tax>=3?'#aa916a':'#c3b495'}
  if(mode==='military')return s.armies.some(a=>a.region===id&&a.owner===s.player&&a.men>0)?'#8d4f38':'#a99b7e';
  return 'transparent'};
 const op=mode==="terrain"?0:mode==="political"?0.5:0.6;
 const territories=Object.entries(g.shapes).map(([id,d])=>{
  if(id.startsWith('outside'))return `<path class="outside" d="${d}"><title>${L(OUTSIDE[+id.split(':')[1]].name)}</title></path>`;
  const r=reg[id],sel=selected===id,tgt=targets.has(id),facts=regionFactsForViewer(s,r);
  return `<path class="territory ${sel?'selected':''} ${tgt?'target':''} ${facts.siege?'besieged':''} ${facts.disaster?'calamity':''}" data-region="${id}" d="${d}" fill="${fillFor(id)}" fill-opacity="${op}"><title>${escape(L(knowledge[id].name))} · ${L(ZHOU[r.zhou]?.name||['Regional polity','地方政体'])} · ${L(THEATERS[r.theater]?.name||['Eurasian corridor','欧亚通道'])}</title></path>${mode==='political'&&owner[id]&&(oasisStanding[owner[id]]||0)>=60?`<path class="protected" d="${d}" fill="url(#protect-stripes)" pointer-events="none"/>`:''}`}).join('');
 // borders by level
 const level=sg=>{if(sg.a.startsWith('outside')||sg.b.startsWith('outside'))return 'b-outside';const A=reg[sg.a],B=reg[sg.b];
  if(owner[sg.a]&&owner[sg.b]&&owner[sg.a]!==owner[sg.b])return 'b-state';if(mode==='theaters'&&A.theater!==B.theater)return 'b-theater';if(mode==='circuits'&&A.zhou!==B.zhou)return 'b-circuit';
  if(A.theater!==B.theater)return 'b-theater-soft';if(A.zhou!==B.zhou)return 'b-circuit-soft';return 'b-territory'};
 const groups={};for(const sg of g.segments)(groups[level(sg)]||=[]).push(sg.d);
 const borders=['b-territory','b-circuit-soft','b-theater-soft','b-circuit','b-theater','b-outside','b-state'].filter(k=>groups[k]).map(k=>`<path class="border ${k}" d="${groups[k].join('')}"/>`).join('');
 const terrain=g.terrain.map(t=>`<path class="terrain t-${t.kind}" d="${t.d}" fill="${TERRAIN_TINT[t.kind]}" fill-opacity="${mode==='terrain'?0.75:0.45}"/><path d="${t.d}" fill="${TERRAIN_FILL[t.kind]}" pointer-events="none"/>`).join('');
 const terrainLabels=g.terrain.filter(t=>mode==='terrain'?['desert','mountain','plateau','marsh','steppe'].includes(t.kind):['desert','plateau'].includes(t.kind)).map(t=>{const c=t.pts.map(project).reduce((a,p)=>[a[0]+p[0]/t.pts.length,a[1]+p[1]/t.pts.length],[0,0]);return `<text class="geo-label ${t.kind}" x="${c[0].toFixed(0)}" y="${c[1].toFixed(0)}">${L(t.name)}</text>`}).join('');
 const lakes=g.lakes.map(l=>`<path class="lake" d="${l.d}"><title>${L(l.name)}</title></path>`).join('');
 const rivers=g.rivers.map(r=>`<path class="river ${r.major?'major':''}" d="${r.d}"><title>${L(r.name)}</title></path>`).join('');
 const silkSet=new Set();if(silkPath)for(let i=0;i<silkPath.length-1;i++)silkSet.add([silkPath[i],silkPath[i+1]].sort().join(':'));
 const routeName={road:['road','道路'],river:['river route','水道'],pass:['pass','关隘'],desert:['desert crossing','沙碛'],steppe:['steppe route','草原道'],oasis:['oasis road','绿洲道']};
 const ownShipments=mode==='trade'?(s.tradeMarkets?.shipments||[]).filter(x=>x.buyer===s.player||x.seller===s.player):[];
 const tradeLegs=new Set(),blockedLegs=new Set(),routeCargo=new Map();for(const shipment of ownShipments.filter(x=>['traveling','blocked'].includes(x.status))){for(const leg of shipment.legs||[]){const key=[leg.from,leg.to].sort().join(':');tradeLegs.add(key);if(!routeCargo.has(key))routeCargo.set(key,[]);routeCargo.get(key).push(`${L(COMMODITIES[shipment.commodity]?.name||[shipment.commodity,shipment.commodity])} × ${shipment.quantity}`)}if(shipment.status==='blocked'){const leg=shipment.legs?.[shipment.leg];if(leg)blockedLegs.add([leg.from,leg.to].sort().join(':'))}}
 const routes=ROUTES.map(l=>{const [x1,y1]=regionPoint(l.a),[x2,y2]=regionPoint(l.b),key=[l.a,l.b].sort().join(':'),cargo=routeCargo.get(key);const title=`${L(l.name||routeName[l.kind])} · ${l.months}${lang?'月':' mo'}${cargo?.length?` · ${L(['Known cargo','已知货流'])}: ${cargo.slice(0,3).join(', ')}${cargo.length>3?` +${cargo.length-3}`:''}`:''}`;return `<line class="route r-${l.kind} ${silkSet.has(key)?'silk-leg':''} ${mode==='trade'?(blockedLegs.has(key)?'trade-blocked':tradeLegs.has(key)?'trade-active':'trade-corridor'):''}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><title>${escape(title)}</title></line>`}).join('');
 const markets=s.tradeMarkets?.regions||{},observations=mode==='trade'?ownMarketIntelligence(s.tradeMarkets,s.player).observations:[];
 const supplyLabel={scarce:['scarce','偏紧'],adequate:['adequate','尚可'],surplus:['surplus','充裕']};
 const tradeMarkets=mode==='trade'?s.regions.filter(r=>knowledge[r.id].known&&(r.owner===s.player||r.id===r.owner||observations.some(o=>o.origin===r.id)||['capital','protectorate','oasis','external_market','arsacid_monarchy'].includes(r.kind))).map(r=>{
  const [x,y]=regionPoint(r.id),own=r.owner===s.player,item=markets[r.id]?.goods,known=observations.filter(o=>o.origin===r.id).slice(0,2);
  const ownedGoods=own&&item?['grain','horses','silk'].map(good=>{const market=item[good]||{},details=`${L(['output','产出'])} ${market.production??0}, ${L(['use','消耗'])} ${market.consumption??0}`;return `${L(COMMODITIES[good].name)} ${market.stock??0} @${market.price??COMMODITIES[good].basePrice} (${details}${market.shortage>0?`, ${L(['shortage','短缺'])} ${market.shortage}`:''})`}).join(' · '):'';
  const reports=known.map(o=>`${L(COMMODITIES[o.commodity]?.name||[o.commodity,o.commodity])} ${o.unitPrice} · ${L(supplyLabel[o.supply]||['unknown','未知'])} (${dateLabel(o.year,o.month,lang,usesContinuousHanCalendar(s))})`).join(' · ');
  const detail=own?ownedGoods:(reports||L(['Foreign stock unknown','外国库存未知']));
  const restrictions=own?(s.tradeMarkets?.exportRestrictions?.[s.player]||[]):[];
  const title=`${L(knowledge[r.id].name)} · ${detail}${restrictions.length?` · ${L(['Export restricted','限制出口'])}: ${restrictions.map(good=>L(COMMODITIES[good]?.name||[good,good])).join(', ')}`:''}`;
  const port=r.kind==='external_market';
  return `<g class="trade-market ${own?'own':'foreign'} ${port?'port':''} ${restrictions.length?'restricted':''}" ${own?`data-market="${escape(r.id)}" role="button" tabindex="0"`:''}><title>${escape(title)}</title><circle cx="${(x+9*k).toFixed(1)}" cy="${(y+9*k).toFixed(1)}" r="${f(port?7:5)}"/></g>`
 }).join(''):'';
 const tradeCaravans=mode==='trade'?ownShipments.filter(x=>['traveling','blocked'].includes(x.status)).map(shipment=>{
  const leg=shipment.legs?.[shipment.leg];if(!leg)return '';
  const [ax,ay]=regionPoint(leg.from),[bx,by]=regionPoint(leg.to),progress=shipment.status==='blocked'?0:Math.max(0,Math.min(1,(leg.months-(shipment.remaining||0))/Math.max(1,leg.months))),x=ax+(bx-ax)*progress,y=ay+(by-ay)*progress;
  const good=L(COMMODITIES[shipment.commodity]?.name||[shipment.commodity,shipment.commodity]),title=`${good} × ${shipment.quantity} · ${L(knowledge[shipment.origin]?.name||['Unsurveyed area','未调查地区'])} → ${L(knowledge[shipment.destination]?.name||['Unsurveyed area','未调查地区'])} · ${shipment.status==='blocked'?L(['Road blocked','道路受阻']):L(['En route','运输中'])}`;
  return `<g class="trade-caravan ${shipment.status}" data-shipment="${escape(shipment.id)}" role="button" tabindex="0" aria-label="${escape(title)}"><title>${escape(title)}</title><path d="M${x.toFixed(1)} ${(y-7*k).toFixed(1)}L${(x+7*k).toFixed(1)} ${y.toFixed(1)}L${x.toFixed(1)} ${(y+7*k).toFixed(1)}L${(x-7*k).toFixed(1)} ${y.toFixed(1)}Z"/></g>`
 }).join(''):'';
 const groupLabels=mode==='theaters'?Object.entries(g.theaterCentre).map(([t,[x,y]])=>`<text class="group-label theater" x="${x.toFixed(0)}" y="${(y-14*k).toFixed(1)}">${L(THEATERS[t].name)}</text>`).join('')
  :mode==='circuits'?Object.entries(g.zhouCentre).map(([z,[x,y]])=>`<text class="group-label circuit" x="${x.toFixed(0)}" y="${(y-14*k).toFixed(1)}">${L(ZHOU[z].name)}</text>`).join(''):'';
 const seats=s.regions.map(r=>{if(!knowledge[r.id].known&&!knowledge[r.id].contacted)return '';const [x,y]=regionPoint(r.id),[cx,cy]=g.centres[r.id],identified=knowledge[r.id].known;const cap=identified&&r.kind==='capital';
  const mark=cap?`<rect x="${x-5*k}" y="${y-5*k}" width="${f(10)}" height="${f(10)}" class="seat capital"/>`:`<circle cx="${x}" cy="${y}" r="${f(identified&&r.kind==='kingdom'?3.8:3.2)}" class="seat ${identified?r.kind:'community'}"/>`;
  const label=L(knowledge[r.id].name).split(/[（(]/)[0];
  return `<g class="seat-g" data-region="${r.id}">${mark}${targets.has(r.id)?`<circle class="target-ring" cx="${x}" cy="${y}" r="${f(11)}"/>`:''}<text class="region-label ${identified?r.kind:'community'}" x="${cx.toFixed(1)}" y="${(cy+(Math.abs(cy-y)<8*k?14*k:0)).toFixed(1)}">${label}</text></g>`}).join('');
 const stacks={};for(const a of s.armies.filter(a=>a.men>0&&visibleArmy(a)))(stacks[a.region]||=[]).push(a);
 const armies=Object.entries(stacks).map(([rid,list])=>{const [x,y]=regionPoint(rid);return list.map((a,i)=>{const ax=x+(10+i*26)*k,ay=y-22*k,sel=selectedArmy===a.id,n=a.men>=10000?(a.men/10000).toFixed(1).replace('.0','')+(lang?'万':'0k'):Math.round(a.men/1000)+'k';
  const label=lang&&a.men>=10000?(a.men/10000).toFixed(1).replace('.0','')+'万':Math.round(a.men/1000)+'k';
  const mark=factionMark(a.owner,'standard',s).replace('<svg ','<svg x="-10" y="-8" width="15" height="16" ');
  return `<g class="army ${sel?'selected':''} ${a.move?'moving':''}" data-army="${a.id}" role="button" tabindex="0"><title>${a.men}</title>${a.move?(()=>{const [tx,ty]=regionPoint(a.move.to);return `<path class="march" d="M${ax},${ay+8*k}L${tx},${ty}" marker-end="url(#arrow)"/>`})():''}<g transform="translate(${ax} ${ay}) scale(${k})"><rect x="-11" y="-9" width="24" height="18" rx="2" fill="${identity(a.owner,s).primary}"/>${mark}<text class="count" x="6" y="4">${label}</text></g></g>`}).join('')}).join('');
 const box=cameraBox(camera);
 return `<svg class="han-map mode-${mode} camera-${camera}" viewBox="${box}" preserveAspectRatio="xMidYMid meet" style="font-size:${f(21)}px" role="img" aria-label="${mode==='trade'?(lang?'汉代商路与市场地图':'Han trade routes and markets map'):(lang?'汉代战略地图':'Han strategic map')}">${defsFor(k).replace(`<path d="${''}"/>`,`<path d="${g.land}"/>`)}<marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#fff8e6"/></marker>
<rect class="sea" x="-100" y="-100" width="${VIEW.W+200}" height="${VIEW.H+200}"/>
<path class="land" d="${g.land}" filter="url(#paper)"/>
<g clip-path="url(#land-clip)">${terrain}${territories}${borders}${lakes}${rivers}</g>
<path class="coast" d="${g.land}"/>
<path class="frontier-wall" d="${g.frontier}"><title>${lang?'汉塞：长城、亭障与烽燧（示意）':'Han frontier: walls, forts and beacons (schematic)'}</title></path>
${terrainLabels}<g class="routes">${routes}</g>${groupLabels}${seats}${tradeMarkets}${armies}${tradeCaravans}</svg>`;
}

// ---------- the East inside the Roman campaign map ----------
// Draws the eastern world in the Roman map's own projection so that the
// Mediterranean and the East form one continuous map. Only territories east
// of `minLon` are drawn: further west the Roman campaign's own theatres
// (Syria, Armenia, Mesopotamia…) are authoritative. Ownership comes from the
// caller — in the Roman campaign, the latest report that has reached Rome.
export function drawEastLayer(view,{P,key,W,H,lang=0,colors={},mode='political',selected=null,minLon=51.5,clipId="landclip",fontSize=11}){
 const g=geometryFor(key,P,{W,H,lonMin:minLon-6,lonMax:VIEW.lon1});
 const L=v=>Array.isArray(v)?v[lang]:v,esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const reg=Object.fromEntries(view.regions.map(r=>[r.id,r]));
 const shown=id=>id.startsWith('outside')||(reg[id]&&reg[id].lon>=minLon);
 const [cutX]=P([minLon,0]);
 const fill=id=>{if(id.startsWith('outside'))return 'url(#outside-hatch)';const r=reg[id];if(mode==='terrain')return 'transparent';return r.owner?(colors[r.owner]||'#9a9080'):'#a89e86'};
 const territories=Object.entries(g.shapes).filter(([id])=>shown(id)).map(([id,d])=>{
  if(id.startsWith('outside'))return `<path class="outside" d="${d}"><title>${esc(L(OUTSIDE[+id.split(':')[1]].name))}</title></path>`;
  const r=reg[id];return `<path class="territory ${selected===id?'selected':''}" data-east-region="${id}" d="${d}" fill="${fill(id)}" fill-opacity="${mode==='terrain'?0:0.5}"><title>${esc(L(r.name))}</title></path>`}).join('');
 const level=sg=>{if(sg.a.startsWith('outside')||sg.b.startsWith('outside'))return 'b-outside';const A=reg[sg.a],B=reg[sg.b];if(!A||!B)return 'b-outside';if(A.owner!==B.owner)return 'b-state';if(A.theater!==B.theater)return 'b-theater-soft';if(A.zhou!==B.zhou)return 'b-circuit-soft';return 'b-territory'};
 const groups={};for(const sg of g.segments){if(!shown(sg.a)&&!shown(sg.b))continue;(groups[level(sg)]||=[]).push(sg.d)}
 const borders=['b-territory','b-circuit-soft','b-theater-soft','b-outside','b-state'].filter(k=>groups[k]).map(k=>`<path class="border ${k}" d="${groups[k].join('')}"/>`).join('');
 const terrain=g.terrain.map(t=>`<path class="terrain t-${t.kind}" d="${t.d}" fill="${TERRAIN_TINT[t.kind]}" fill-opacity="${mode==='terrain'?0.75:0.4}"/><path d="${t.d}" fill="${TERRAIN_FILL[t.kind]}" pointer-events="none"/>`).join('');
 const lakes=g.lakes.map(l=>`<path class="lake" d="${l.d}"><title>${esc(L(l.name))}</title></path>`).join('');
 const rivers=g.rivers.map(r=>`<path class="river ${r.major?'major':''}" d="${r.d}"><title>${esc(L(r.name))}</title></path>`).join('');
 const labels=view.regions.filter(r=>r.lon>=minLon).map(r=>{const [x,y]=P([r.lon,r.lat]),[cx,cy]=g.centres[r.id]||[x,y];const cap=r.kind==='capital';return `<g class="seat-g" data-east-region="${r.id}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${cap?2.6:1.8}" class="seat ${cap?'capital':r.kind}"/><text class="region-label ${r.kind}" x="${cx.toFixed(1)}" y="${(cy+(Math.abs(cy-y)<6?7:0)).toFixed(1)}">${esc(L(r.name).split(/[（(]/)[0])}</text></g>`}).join('');
 const frontier=g.frontier?`<path class="frontier-wall" d="${g.frontier}"/>`:'';
 return `<g class="han-map han-east-layer mode-${mode==='terrain'?'terrain':'political'}" style="font-size:${fontSize}px">${defsFor(0.55)}<clipPath id="east-cut"><rect x="${cutX.toFixed(1)}" y="-50" width="${W}" height="${H+100}"/></clipPath><g clip-path="url(#east-cut)"><g clip-path="url(#${clipId})">${terrain}${territories}${borders}${lakes}${rivers}</g>${frontier}</g>${labels}</g>`;
}
