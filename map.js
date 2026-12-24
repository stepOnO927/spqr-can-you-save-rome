import {campaignDate,campaignYear} from './campaign-calendar.js';
import {IDENTITIES,factionMark} from './identity.js?v=20261213';
import {eagleMark} from './legacy/banner-art.js';
import land from './mediterranean-land.js?v=20261215a';
import {realCoastline} from './coastline.js?v=20261213';
import rivers from './rivers.js?v=20261213';
import detailedRivers from './mediterranean-rivers.js';
import {campaignWaterways} from './historical-hydrography.js';
import lakes from './mediterranean-lakes.js';
import caspian from './caspian-sea.js?v=20261213';
import historical from './historical-territories.js?v=20261213';
import {FACTIONS,REGIONS} from './data.js?v=20261213';
import {reportedArmies} from './character-system.js?v=20261213';
import grandTerritories from './grand-territory-polygons.js?v=20261223n';
import {GRAND_SITES,GRAND_ROUTES,grandRouteCoordinates} from './grand-map-data.js?v=20261215j';
import {historicalSiteName} from './historical-site-chronology.js?v=20261213';

// Anchors identify playable theaters within a historical polygon; they do not create borders.
const locations={gaul:[4.50,47.54],narbo:[3.00,43.18],cisalpine:[12.20,44.42],hispaniaN:[1.25,41.12],hispaniaS:[-4.78,37.88],italiaN:[12.57,44.06],roma:[12.50,41.89],italiaS:[17.95,40.64],sicilia:[15.29,37.08],africa:[10.05,37.05],illyricum:[16.49,43.54],epirus:[19.45,41.31],achaia:[23.73,37.98],anatolia:[27.34,37.94],syria:[36.16,36.20],egypt:[29.92,31.20],numidia:[6.61,36.37],mauretania:[2.19,36.60],armenia:[44.55,39.95],parthia:[44.5,33.1],galatia:[32,39.7],bosporus:[36.5,45.3]};
const W=1200,H=650;
export const GRAND_MAP_WIDTH=W*82/62;
export const GRAND_MAP_HEIGHT=H*33/31;
const project=([lon,lat])=>[(lon+12)/62*W,(55-lat)/31*H];
const grandPoints=Object.fromEntries(GRAND_SITES.map(site=>[site.id,[site.lon,site.lat]]));
export const mapPoint=id=>project(grandPoints[id]||locations[id]||[0,0]);

function rings(geometry){if(geometry.type==='Polygon')return geometry.coordinates;if(geometry.type==='MultiPolygon')return geometry.coordinates.flat();return []}
function landPath(){return land.features.flatMap(f=>rings(f.geometry)).map(r=>r.map((p,i)=>{const [x,y]=project(p);return `${i?'L':'M'}${x.toFixed(1)} ${y.toFixed(1)}`}).join('')+'Z').join('')}
function riverPath(collection,rank=Infinity){return collection.features.filter(f=>(f.properties?.rank??0)<=rank).flatMap(f=>f.geometry.type==='LineString'?[f.geometry.coordinates]:f.geometry.type==='MultiLineString'?f.geometry.coordinates:[]).map(line=>line.map((p,i)=>{const [x,y]=project(p);return `${i?'L':'M'}${x.toFixed(1)} ${y.toFixed(1)}`}).join('')).join('')}
const campaignRivers=campaignWaterways(detailedRivers);
const LAND=landPath(),COAST=riverPath(realCoastline(land)),RIVERS=riverPath(rivers),GRAND_RIVERS_LOCAL=riverPath(campaignRivers,6);
// Natural Earth's overview rank omits several rivers that define the western
// Mediterranean and the Cisalpine plain. Keep those named courses visible at
// opening zoom without drawing every small rank-6 tributary.
const GRAND_RIVER_NAMES=new Set(['Po','Rhône','Ebro']);
const GRAND_RIVERS_OVERVIEW=riverPath({...campaignRivers,features:campaignRivers.features.filter(feature=>(feature.properties?.rank??9)<=4||GRAND_RIVER_NAMES.has(feature.properties?.name))});
const GRAND_RIVERS_EMPHASIS=riverPath({...campaignRivers,features:campaignRivers.features.filter(feature=>GRAND_RIVER_NAMES.has(feature.properties?.name))});
function geoPath(g){return rings(g).map(r=>r.map((p,i)=>{const [x,y]=project(p);return `${i?'L':'M'}${x.toFixed(1)} ${y.toFixed(1)}`}).join('')+'Z').join('')}
const GRAND_LAKES_MAJOR=lakes.features.filter(f=>(f.properties?.rank??9)<=6).map(f=>geoPath(f.geometry)).join('');
const GRAND_LAKES_LOCAL=lakes.features.map(f=>geoPath(f.geometry)).join('');
const CASPIAN=caspian.features.map(f=>geoPath(f.geometry)).join('');
// Approximate modern mountain-range anchors orient the terrain overview.
// These names do not reconstruct 49 BCE administrative or route boundaries.
const GRAND_PHYSICAL_RANGES=[
 {at:[9.3,46.2],name:['ALPS','阿尔卑斯山脉'],rotation:-20},
 {at:[0.5,42.6],name:['PYRENEES','比利牛斯山脉'],rotation:-3},
 {at:[-4.3,32.8],name:['ATLAS','阿特拉斯山脉'],rotation:-5},
 {at:[34.2,37.1],name:['TAURUS','托罗斯山脉'],rotation:-6},
];
const shapes=historical.features.map(f=>({...f,path:geoPath(f.geometry)}));
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const colors=Object.fromEntries(Object.entries(IDENTITIES).map(([id,kit])=>[id,kit.map]));
const controlInk=Object.fromEntries(Object.entries(IDENTITIES).map(([id,kit])=>[id,'#'+[1,3,5].map(index=>Math.round(parseInt(kit.primary.slice(index,index+2),16)*.72).toString(16).padStart(2,'0')).join('')]));
const terrain={plain:'#b8b292',hills:'#a59a7e',forest:'#879680',urban:'#c7bca1',desert:'#d4c29c'};

// A surviving detachment should never read as an empty army.
const compactMen=men=>men<1000?String(men):Math.round(men/1000)+'k';
export function drawMap(s,{selectedRegion,selectedArmy,mode,lang,view,reachable=[],recentChanges=[],banner='classic'}){
 if(s.grandMap)return drawGrandMap(s,{selectedRegion,selectedArmy,mode,lang,view,reachable,recentChanges,banner});
 const patterns=[];
 const areas=shapes.map(f=>{const ids=f.properties.regions,regions=ids.map(id=>s.regions.find(r=>r.id===id)).filter(Boolean);if(!ids.length)return `<path d="${f.path}" fill="#b9ad8e" stroke="#766a58" stroke-width="1" fill-rule="evenodd"/>`;const owners=[...new Set(regions.map(r=>r.owner))],pattern=`mix-${f.properties.id}`;if(owners.length>1){let segments=owners.map((owner,i)=>`<rect x="${i*10}" y="0" width="10" height="10" fill="${colors[owner]}"/>`).join('');patterns.push(`<pattern id="${pattern}" width="${owners.length*10}" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">${segments}</pattern>`)}const fill=mode==='terrain'?terrain[regions[0].terrain]:(owners.length>1?`url(#${pattern})`:colors[owners[0]]);return `<path data-map-group="${ids.join(',')}" class="map-area ${ids.includes(selectedRegion)?'selected':''} ${ids.some(id=>reachable.includes(id))?'reachable':''} ${ids.some(id=>recentChanges.includes(id))?'changed':''}" d="${f.path}" fill="${fill}" fill-rule="evenodd"><title>${escape(ids.map(id=>s.regions.find(r=>r.id===id)?.name[lang==='zh'?1:0]).filter(Boolean).join(' / '))}</title></path>`}).join('');
 const labels=s.regions.map(r=>{const [x,y]=mapPoint(r.id);return `<g class="map-label ${['italiaN','italiaS','illyricum','epirus','sicilia'].includes(r.id)?'dense':''}"><text x="${x}" y="${y-15}" class="province-label">${escape(r.name[lang==='zh'?1:0])}</text><circle cx="${x}" cy="${y}" r="2.8" class="city-dot"/><text x="${x+5}" y="${y+11}" class="city-name">${escape(r.city)}</text></g>`}).join('');
 // Evidence markers indicate places, not a reconstructed territorial line.
 const evidence=[{pos:[12.405,44.09],label:lang==='zh'?'卢比孔河地区（位置有争议）':'Rubicon area (location disputed)'},{pos:[-3.628,38.047],label:lang==='zh'?'卡斯图洛附近（行省分界参考点）':'Castulo area (boundary reference)'}].map(e=>{const [x,y]=project(e.pos);return `<g class="evidence-point" transform="translate(${x} ${y})"><path d="M0 -5L5 0L0 5L-5 0Z"/><title>${escape(e.label)}</title></g>`}).join('');
 const [ix,iy]=mapPoint('illyricum');
 const illyricumMarker=`<g data-map-group="illyricum" class="evidence-command ${selectedRegion==='illyricum'?'selected':''}" transform="translate(${ix} ${iy})" role="button" tabindex="0" aria-label="${lang==='zh'?'选择伊利里库姆战区，边界不确定':'Select Illyricum theater, boundary uncertain'}"><circle r="9"/><circle r="5"/><title>${lang==='zh'?'伊利里库姆：点击选择；实际管辖边界未确定':'Illyricum: click to select; historical boundary uncertain'}</title></g>`;
 const moves=s.armies.filter(a=>a.move&&a.owner===s.player).map(a=>{const [x,y]=mapPoint(a.region),[u,v]=mapPoint(a.move.to);return `<path d="M${x} ${y} L${u} ${v}" class="march-arrow" marker-end="url(#arrow)"/>`}).join('');
 const markerOffsets={cisalpine:[-38,-32],italiaN:[12,4],roma:[10,5],italiaS:[12,5]};
 const visibleArmies=[...s.armies.filter(a=>a.owner===s.player&&a.men>0),...reportedArmies(s,s.player)];const markers=visibleArmies.map(a=>{const [x,y]=mapPoint(a.region), peers=visibleArmies.filter(b=>b.region===a.region),idx=peers.findIndex(b=>b.id===a.id),[dx,dy]=markerOffsets[a.region]||[9,-7];return `<g data-army="${a.id}" data-region="${a.region}" class="unit ${selectedArmy===a.id?'selected':''}" transform="translate(${x+dx+idx*55} ${y+dy})"><rect width="52" height="22" rx="1" fill="${colors[a.owner]}"/><path d="M2 2h48v18H2z"/>${factionMark(a.owner,'insignia').replace('<svg ','<svg x="3" y="2" width="18" height="18" ')}${banner==='eagle'&&a.owner===s.player&&['caesar','senate'].includes(s.player)?eagleMark({x:43,y:-7,size:13}):''}<text x="36" y="15">${a.owner===s.player?compactMen(a.men):'?'}</text><title>${escape(a.name[lang==='zh'?1:0])} · ${a.owner===s.player?escape(a.commander[lang==='zh'?1:0])+' · '+a.men:(lang==='zh'?'兵力未知；报告于 ':'strength unknown; reported ')+campaignDate(a.year,a.month,lang==='zh')}</title></g>`}).join('');
 return `<svg id="map-svg" class="${view[2]>500?'overview':''}" viewBox="${view.join(' ')}" role="img" aria-label="${lang==='zh'?'约公元前49年历史政体地图':'Historical polity map around 49 BCE'}"><defs><clipPath id="landclip"><path d="${LAND}" fill-rule="evenodd"/></clipPath>${patterns.join('')}<pattern id="grain" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 1l3 2M5 7l2 -1" stroke="#eee2bd" stroke-opacity=".13"/></pattern><marker id="arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="#f7e6ba"/></marker></defs><rect width="1200" height="650" fill="#485f69"/><path d="${LAND}" fill="#b3ad91" fill-rule="evenodd"/><g clip-path="url(#landclip)">${areas}<rect width="1200" height="650" fill="url(#grain)" pointer-events="none"/><path d="${RIVERS}" fill="none" stroke="#788e91" stroke-width="1" opacity=".75" pointer-events="none"/></g><path d="${COAST}" fill="none" stroke="#323e3a" stroke-width="1.2" pointer-events="none"/><text x="530" y="455" class="sea-name">${lang==='zh'?'地中海':'MARE INTERNVM'}</text><g pointer-events="none">${labels}</g>${evidence}${illyricumMarker}${moves}${markers}</svg>`;
}

const grandShapes=grandTerritories.features.map(f=>({...f,path:geoPath(f.geometry)}));
export const grandSharedEdges=(()=>{
 const segments=[],buckets=new Map(),size=.5;
 for(const feature of grandTerritories.features)for(const ring of rings(feature.geometry))for(let i=0;i<ring.length-1;i++){
  const a=ring[i],b=ring[i+1],length=Math.hypot(b[0]-a[0],b[1]-a[1]);if(length<1e-6)continue;
  const segment={a,b,id:feature.properties.id,length},index=segments.push(segment)-1;
  const minX=Math.floor(Math.min(a[0],b[0])/size),maxX=Math.floor(Math.max(a[0],b[0])/size),minY=Math.floor(Math.min(a[1],b[1])/size),maxY=Math.floor(Math.max(a[1],b[1])/size);
  for(let x=minX;x<=maxX;x++)for(let y=minY;y<=maxY;y++){const key=`${x},${y}`;if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(index)}
 }
 const seen=new Set(),drawn=new Set(),shared=[];
 for(const bucket of buckets.values())for(let i=0;i<bucket.length;i++)for(let j=i+1;j<bucket.length;j++){
  const one=bucket[i],two=bucket[j],pairKey=one<two?`${one}|${two}`:`${two}|${one}`;if(seen.has(pairKey))continue;seen.add(pairKey);
  const first=segments[one],second=segments[two];if(first.id===second.id)continue;
  const ux=(first.b[0]-first.a[0])/first.length,uy=(first.b[1]-first.a[1])/first.length;
  const offA=Math.abs((second.a[0]-first.a[0])*uy-(second.a[1]-first.a[1])*ux),offB=Math.abs((second.b[0]-first.a[0])*uy-(second.b[1]-first.a[1])*ux);
  if(offA>7e-5||offB>7e-5)continue;
  const tA=(second.a[0]-first.a[0])*ux+(second.a[1]-first.a[1])*uy,tB=(second.b[0]-first.a[0])*ux+(second.b[1]-first.a[1])*uy;
  const from=Math.max(0,Math.min(tA,tB)),to=Math.min(first.length,Math.max(tA,tB));if(to-from<1e-4)continue;
  const a=[first.a[0]+ux*from,first.a[1]+uy*from],b=[first.a[0]+ux*to,first.a[1]+uy*to],regions=[first.id,second.id].sort();
  const projected=[project(a),project(b)].map(point=>point.map(value=>value.toFixed(1)));
  const key=regions.join('|')+'|'+projected.map(point=>point.join(',')).sort().join('|');if(drawn.has(key))continue;drawn.add(key);
  shared.push({regions,path:`M${projected[0].join(' ')}L${projected[1].join(' ')}`});
 }
 return shared;
})();
// Use only visible reports and friendly armies. Layout in marker units so
// clearance remains constant as the map zooms.
function standardPositions(armies,view,scale){
 const [vx,vy,w,h]=view,placed=[];
 const anchors=armies.map(a=>mapPoint(a.region));
 const inFrame=([x,y])=>x>=vx&&x<=vx+w&&y>=vy&&y<=vy+h;
 const order=anchors.map((_,i)=>i).sort((a,b)=>Number(inFrame(anchors[b]))-Number(inFrame(anchors[a])));
 const result=[];
 for(const i of order){
  const [x,y]=anchors[i];
  let best,score=Infinity;
  for(let ring=0;ring<=armies.length;ring++){
   for(let col=0;col<=ring;col++)for(const dx of [7+41*col,-43-41*col])for(const dy of [-27-31*(ring-col),10+31*(ring-col)]){
    const left=x+dx*scale,top=y+dy*scale,right=left+36*scale,bottom=top+19*scale;
    const box={left,right,top:top-8*scale,bottom};
    if(placed.some(p=>box.left<p.right+4*scale&&box.right+4*scale>p.left&&box.top<p.bottom+3*scale&&box.bottom+3*scale>p.top))continue;
    const clipped=inFrame(anchors[i])&&(left<vx+2*scale||right>vx+w-2*scale||box.top<vy||bottom>vy+h-2*scale);
    const covers=anchors.some(([ax,ay])=>ax>left-4*scale&&ax<right+4*scale&&ay>top-4*scale&&ay<bottom+4*scale);
    const cost=ring*10+(clipped?1000:0)+(covers?100:0);
    if(cost<score){best={box,left,top,x,y};score=cost}
   }
   if(score<=ring*10)break;
  }
  placed.push(best.box);result[i]=best;
 }
 return result;
}
function grandPlaceLayout(sites,view,lang,selectedRegion,visibleArmies,year,standards){
 const scale=Math.min(1,view[3]/480),mobile=typeof window==='object'&&window.innerWidth<=700,textScale=mobile?1.5:1,padding=(mobile?(window.innerWidth<390&&view[3]>500?14:8):3)*scale,topInset=mobile?5*scale:2*scale,occupied=standards.map(p=>p.box),placements=new Map();
 const armyRegions=new Set(visibleArmies.map(army=>army.region));
 const ranked=sites.map(site=>({site,point:mapPoint(site.id),name:historicalSiteName(site.id,year,lang,site.site),priority:(site.id===selectedRegion?1000:0)+(armyRegions.has(site.id)?200:0)+(site.id==='roma'?100:0)+(site.terrain==='urban'?40:0)+(site.id===site.macro?20:0)}))
  .filter(({point:[x,y]})=>x>=view[0]-30&&x<=view[0]+view[2]+30&&y>=view[1]-20&&y<=view[1]+view[3]+20)
  .sort((a,b)=>b.priority-a.priority||a.site.id.localeCompare(b.site.id));
 for(const {site,point:[x,y],name} of ranked){
  const glyphs=[...name],width=(lang==='zh'?glyphs.length*8:glyphs.reduce((sum,char)=>sum+('il., '.includes(char)?2.8:'MW'.includes(char)?7.5:5),0))*scale*textScale;
  const below=armyRegions.has(site.id),vertical=below?['below','above']:['above','below'];
  for(const [position,side] of vertical.flatMap(position=>['right','left'].map(side=>[position,side]))){
   const baseline=position==='below'?11:-4,top=position==='below'?(mobile?-2:2):(mobile?-17:-13),bottom=position==='below'?(mobile?14:13):-2;
   const box={left:side==='right'?x+5*scale:x-8*scale-width,right:side==='right'?x+8*scale+width:x-5*scale,top:y+top*scale,bottom:y+bottom*scale};
   if(box.left<view[0]+2*scale||box.right>view[0]+view[2]-2*scale||box.top<view[1]+topInset||box.bottom>view[1]+view[3]-2*scale)continue;
   if(mobile&&box.right>view[0]+view[2]*.5&&box.top<view[1]+view[3]*.055)continue;
   if(occupied.some(other=>box.left<other.right+padding&&box.right+padding>other.left&&box.top<other.bottom+padding&&box.bottom+padding>other.top))continue;
   occupied.push(box);placements.set(site.id,{x:side==='right'?6:-6,y:baseline,anchor:side==='right'?'start':'end'});break;
  }
 }
 return {scale,placements};
}
function drawGrandMap(s,{selectedRegion,selectedArmy,mode,lang,view,reachable,recentChanges,banner}){
 const byId=Object.fromEntries(s.regions.map(r=>[r.id,r]));
 const compact=view[2]/view[3]<.65;
 const labelCandidates=compact&&view[2]>=180?GRAND_SITES.filter(x=>x.id===x.macro||x.terrain==='urban'):view[2]<450?GRAND_SITES:view[2]<850?GRAND_SITES.filter(x=>x.id===x.macro||x.terrain==='urban'):[];
 const visibleLabels=[...new Map([...labelCandidates,GRAND_SITES.find(site=>site.id==='roma'),GRAND_SITES.find(site=>site.id===selectedRegion)].filter(Boolean).map(site=>[site.id,site])).values()];
 const fills=grandShapes.map(f=>{const r=byId[f.properties.id];if(!r)return '';const color=mode==='terrain'?terrain[r.terrain]:colors[r.owner]||'#968d77',texture={hills:'hill-contours',forest:'forest-dots',desert:'desert-dots'}[r.terrain]||null;return `<path data-map-group="${r.id}" data-macro="${r.macro}" class="map-area grand-area ${r.id===selectedRegion?'selected':''} ${reachable.includes(r.id)?'reachable':''} ${recentChanges.includes(r.id)?'changed':''}" d="${f.path}" fill="${color}" fill-opacity="${mode==='terrain'?(r.id===selectedRegion?.16:.08):r.id===selectedRegion?.70:mode==='military'?.09:.30}" fill-rule="evenodd"><title>${escape(historicalSiteName(r.id,s.year,lang,r.name))} · ${escape(f.properties.boundary)}</title></path>${texture?`<path d="${f.path}" fill="url(#${texture})" fill-rule="evenodd" opacity="${mode==='terrain'?.03:.07}" pointer-events="none"/>`:''}`}).join('');
 const frontiers=grandSharedEdges.flatMap(edge=>{const [a,b]=edge.regions.map(id=>byId[id]?.owner);if(!a||!b||a===b)return [];return [`<path class="grand-frontier outer" d="${edge.path}" stroke="${colors[a]||'#968d77'}"/><path class="grand-frontier inner" d="${edge.path}" stroke="${colors[b]||'#968d77'}"/>`]}).join('');
 // Operational links are shown only while planning a march. The generated land
 // graph is not a survey of ancient roads and obscures geography when drawn whole.
 const origin=s.armies.find(a=>a.id===selectedArmy&&a.owner===s.player)?.region;
 const lines=origin&&reachable.length?GRAND_ROUTES.filter(([a,b])=>a===origin&&reachable.includes(b)||b===origin&&reachable.includes(a)).map(([a,b,kind])=>{const destination=a===origin?b:a,path=grandRouteCoordinates(origin,destination).map((point,i)=>`${i?'L':'M'}${project(point).join(' ')}`).join('');return `<path d="${path}" class="grand-route planned ${kind==='sea'?'sea':'land'}"/>`}).join(''):'';
 const visible=[...s.armies.filter(a=>a.owner===s.player&&a.men>0),...reportedArmies(s,s.player)];
 const markerScale=Math.min(1,view[3]/650),standards=standardPositions(visible,view,markerScale);
 const placeLayout=grandPlaceLayout(visibleLabels,view,lang,selectedRegion,visible,s.year,standards);
 const labels=visibleLabels.map(site=>{const [x,y]=mapPoint(site.id),placement=placeLayout.placements.get(site.id),name=historicalSiteName(site.id,s.year,lang,site.site),owner=byId[site.id]?.owner;return `<g class="grand-place ${site.id===selectedRegion?'selected':''}" data-site="${site.id}" data-map-group="${site.id}" role="button" tabindex="0" aria-label="${lang==='zh'?'选择':'Inspect'} ${escape(name)}" style="--site-ink:${colors[owner]||'#f9ebc7'}" transform="translate(${x} ${y}) scale(${placeLayout.scale})"><circle r="${site.terrain==='urban'?3.8:2.5}"/>${placement?`<text x="${placement.x}" y="${placement.y}" text-anchor="${placement.anchor}">${escape(name)}</text>`:''}<title>${escape(name)}</title></g>`}).join('');
 // Site averages can fall on straits or busy command markers. Place these
 // compact historic regions at a defensible landward center before collision
 // avoidance moves or hides the rendered name.
 const labelAnchors={achaia:[22.1,38.9],sicilia:[14.1,37.5]};
 const controlMark=sites=>{
  const owners=[...new Set(sites.map(site=>byId[site.id]?.owner).filter(Boolean))];
  const owner=owners.length===1?owners[0]:null;
  const label=owner?FACTIONS[owner]?.short?.[lang==='zh'?1:0]||owner:lang==='zh'?'多方控制':'Mixed control';
  return {color:owner?controlInk[owner]||'#544a3a':'#544a3a',label};
 };
 const groupLabels=view[2]>850?Object.values(Object.groupBy(GRAND_SITES,x=>x.macro)).map(sites=>{
  const macro=sites[0].macro,base=REGIONS.find(r=>r.id===macro),cluster=macro==='africa'?sites.filter(site=>site.id!=='t121'):sites;
  const lon=cluster.reduce((sum,site)=>sum+site.lon,0)/cluster.length,lat=cluster.reduce((sum,site)=>sum+site.lat,0)/cluster.length,[x,y]=project(labelAnchors[macro]||[lon,lat]);
  const fullName=base?.name[lang==='zh'?1:0]||macro;
  const label=lang==='zh'&&macro==='bosporus'?'博斯普鲁斯王国':lang==='en'&&macro==='italiaN'?'N. Italy':lang==='en'&&macro==='italiaS'?'S. Italy':fullName;
  const control=controlMark(sites);
  return `<text x="${x}" y="${y}" data-macro="${macro}" class="grand-region-label" style="--control-ink:${control.color}" pointer-events="none"><title>${escape(fullName)} · ${escape(control.label)}</title>${escape(label)}</text>`;
 }).join('')+(()=>{const [x,y]=mapPoint('t121'),control=controlMark(GRAND_SITES.filter(site=>site.id==='t121')),label=lang==='zh'?'昔兰尼加':'Cyrenaica';return `<text x="${x}" y="${y+25}" class="grand-region-label" style="--control-ink:${control.color}" pointer-events="none"><title>${label} · ${escape(control.label)}</title>${label}</text>`})():'';
 const leaders=standards.map(({x,y,left,top})=>{
  const tipX=left+(left>x?3:33)*markerScale,tipY=top+(top>y?0:19)*markerScale;
  return `<path d="M${x} ${y}L${tipX} ${tipY}" stroke="#473626" stroke-width="1.2" vector-effect="non-scaling-stroke" fill="none" pointer-events="none"/>`;
 }).join('');
 const military=mode==='military';
 const strength=a=>{
  if(!military)return `<text x="27" y="14">${a.owner===s.player?compactMen(a.men):'?'}</text>`;
  const own=a.owner===s.player;
  const value=own?String(a.men):'?';
  const title=own?(lang==='zh'?'己方兵力 '+value:'Friendly troops '+value):(lang==='zh'?'情报所示位置，兵力未确认':'Reported position, strength unconfirmed');
  const date=own?'':' · '+campaignDate(a.year,a.month,lang==='zh');
  return `<title>${title}${date}</title><rect class="strength-paper" x="14" y="1.5" width="20.5" height="16" rx="1"/><text class="strength-count" x="24.25" y="12.8"${value.length>=4?' textLength="18" lengthAdjust="spacingAndGlyphs"':''}>${value}</text>`;
 };
 const units=visible.map((a,i)=>{const {left,top}=standards[i];const size=military?12:16;return `<g data-army="${a.id}" data-region="${a.region}" class="unit ${selectedArmy===a.id?'selected':''}" transform="translate(${left} ${top}) scale(${markerScale})"><rect width="36" height="19" rx="2" fill="${colors[a.owner]}"/>${factionMark(a.owner,'insignia').replace('<svg ',`<svg x="${military?1:2}" y="${military?3:1}" width="${size}" height="${size}" `)}${banner==='eagle'&&a.owner===s.player&&['caesar','senate'].includes(s.player)?eagleMark({x:28,y:-8,size:12}):''}${strength(a)}</g>`}).join('');
 const moves=s.armies.filter(a=>a.owner===s.player&&a.move).map(a=>{const path=grandRouteCoordinates(a.region,a.move.to).map((point,i)=>`${i?'L':'M'}${project(point).join(' ')}`).join('');return `<path d="${path}" class="march-arrow" marker-end="url(#arrow)"/>`}).join('');
 // Do not leave half a sea caption hanging at the edge of a panned camera.
 // Widths include the rendered letter-spacing and a little room for fallback fonts.
 const captionFits=(left,top,right,bottom)=>view[2]>500&&left>=view[0]+8&&right<=view[0]+view[2]-8&&top>=view[1]+8&&bottom<=view[1]+view[3]-8;
 const seaName=(captionFits(528,428,lang==='zh'?620:810,456)?`<text x="530" y="450" class="sea-name">${lang==='zh'?'地中海':'MARE INTERNVM'}</text>`:'')+
  (captionFits(lang==='zh'?933:872,256,lang==='zh'?968:1027,274)?`<text x="950" y="270" class="sea-name secondary" text-anchor="middle">${lang==='zh'?'黑海':'PONTVS EVXINVS'}</text>`:'');
 const physicalLabels=mode==='terrain'&&view[2]>850?GRAND_PHYSICAL_RANGES.map(({at,name,rotation})=>{const [x,y]=project(at);return `<text x="${x}" y="${y}" transform="rotate(${rotation} ${x} ${y})" class="grand-physical-label" pointer-events="none">${name[lang==='zh'?1:0]}</text>`}).join(''):'';
 const reliefAsset='./assets/mediterranean-relief-ochre.webp?v=1';
 // Keep Political focused on ownership and coastlines; Terrain retains the
 // stronger elevation rendering for studying passes and mountain barriers.
 const mapDate=campaignYear(s.year,lang==='zh');
 const politicalFills=mode==='terrain'?fills:`<g id="grand-political-wash" filter="url(#grand-wash-blur)">${fills}</g>`;
 return `<svg id="map-svg" class="grand-map ${view[2]>500?'overview':''}" viewBox="${view.join(' ')}" role="img" aria-label="${lang==='zh'?`${mapDate}大战役作战地图`:`Grand campaign operational map, ${mapDate}`}"><defs><clipPath id="landclip"><path d="${LAND}" fill-rule="evenodd"/></clipPath><linearGradient id="grand-sea" x1="0" y1="0" x2=".85" y2="1"><stop stop-color="#34717a"/><stop offset=".55" stop-color="#2b626d"/><stop offset="1" stop-color="#24545f"/></linearGradient><linearGradient id="grand-land" x1="0" y1="0" x2=".7" y2="1"><stop stop-color="#e8dbb9"/><stop offset=".6" stop-color="#d9c8a4"/><stop offset="1" stop-color="#c6b48f"/></linearGradient><filter id="grand-wash-blur" x="-15%" y="-15%" width="130%" height="130%"><feGaussianBlur stdDeviation="7"/></filter><pattern id="grain" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="2" cy="3" r=".35" fill="#fff8df" opacity=".3"/></pattern><pattern id="hill-contours" width="36" height="28" patternUnits="userSpaceOnUse"><path d="M-4 24Q8 10 20 24T44 24M-6 11Q8 -2 22 11T46 11" fill="none" stroke="#594f3e" stroke-width=".7"/></pattern><pattern id="forest-dots" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.2" fill="#315143"/><circle cx="8" cy="8" r="1" fill="#315143"/></pattern><pattern id="desert-dots" width="13" height="13" patternUnits="userSpaceOnUse"><path d="M1 10q3 -3 6 0" fill="none" stroke="#8d6e4c" stroke-width="1"/></pattern><marker id="arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="#f7e6ba"/></marker></defs><rect width="${GRAND_MAP_WIDTH}" height="${GRAND_MAP_HEIGHT}" fill="url(#grand-sea)" pointer-events="none"/><image href="./assets/mediterranean-sea-main.webp?v=2" x="0" y="0" width="${GRAND_MAP_WIDTH}" height="${GRAND_MAP_HEIGHT}" preserveAspectRatio="none" opacity=".84" pointer-events="none"/><path d="${LAND}" fill="url(#grand-land)" stroke="none" fill-rule="evenodd"/><image href="${reliefAsset}" x="0" y="0" width="${GRAND_MAP_WIDTH}" height="${GRAND_MAP_HEIGHT}" preserveAspectRatio="none" opacity="${mode==='terrain'?'.55':'.22'}" style="${mode==='terrain'?'':'filter:contrast(1.05) saturate(.8)'}" clip-path="url(#landclip)" pointer-events="none"/><g clip-path="url(#landclip)">${politicalFills}${frontiers}<path id="grand-lakes" d="${view[2]>850?GRAND_LAKES_MAJOR:GRAND_LAKES_LOCAL}" fill="#568e96" fill-rule="evenodd" stroke="#d0d2b3" stroke-width=".45" pointer-events="none"/><path id="grand-rivers" d="${view[2]>850?GRAND_RIVERS_OVERVIEW:GRAND_RIVERS_LOCAL}" fill="none" stroke="#548e99" stroke-width=".7" stroke-opacity=".84" pointer-events="none"/><rect width="${GRAND_MAP_WIDTH}" height="${GRAND_MAP_HEIGHT}" fill="url(#grain)" pointer-events="none"/><path id="grand-highlight-rivers" d="${GRAND_RIVERS_EMPHASIS}" fill="none" stroke="#447c89" stroke-width="1.35" stroke-opacity=".9" pointer-events="none"/></g><path id="grand-caspian" d="${CASPIAN}" fill="#2b626d" stroke="#f0dfb8" stroke-width=".6" pointer-events="none"/>${lines}<path d="${COAST}" fill="none" stroke="#f0dfb8" stroke-width="1.6" stroke-opacity=".55" stroke-linejoin="round" vector-effect="non-scaling-stroke" fill-rule="evenodd" pointer-events="none"/><path d="${COAST}" fill="none" stroke="#28515c" stroke-width=".7" stroke-opacity=".8" stroke-linejoin="round" vector-effect="non-scaling-stroke" fill-rule="evenodd" pointer-events="none"/>${seaName}${physicalLabels}${groupLabels}${leaders}${labels}${moves}${units}</svg>`;
}
