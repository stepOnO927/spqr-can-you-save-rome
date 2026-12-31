import {referencesFor,referenceLabel} from './eastern-atlas.js';
import {mapLife} from './living-art.js';
import {MARCH_POINTS} from './march-geography.js';
import {contextAreas} from './context-areas.js';
import {westernHan,hanSeat} from './han-front.js';
import {campaignYear,campaignDate} from './campaign-date.js?v=world-main-merge-1';
import {identity,factionMark} from './identity.js?v=world-main-merge-1';
import land from './land.js?v=world-main-merge-1';
import rivers from './rivers.js?v=world-main-merge-1';
import historical from './historical-territories.js?v=world-main-merge-1';
import {FACTIONS} from './data.js?v=world-main-merge-1';
import {reportedArmies} from './character-system.js?v=world-main-merge-1';
import {reportedControl} from './control-intelligence.js?v=world-main-merge-1';

// Anchors identify playable theaters within a historical polygon; they do not create borders.
const locations={gaul:[4.50,47.54],narbo:[3.00,43.18],cisalpine:[12.20,44.42],hispaniaN:[1.25,41.12],hispaniaS:[-4.78,37.88],italiaN:[12.57,44.06],picenum:[13.57,42.86],roma:[12.50,41.89],italiaS:[17.95,40.64],sicilia:[15.29,37.08],africa:[10.05,37.05],illyricum:[16.49,43.54],epirus:[19.45,41.31],achaia:[23.73,37.98],anatolia:[27.34,37.94],syria:[36.16,36.20],egypt:[29.92,31.20],egyptUpper:[32.632,25.665],media:[48.518,34.804],numidia:[6.61,36.37],mauretania:[2.19,36.60],armenia:[44.55,39.95],parthia:[44.5,33.1],galatia:[32,39.7],bosporus:[36.5,45.3]};
const W=1200,H=650;
const project=([lon,lat])=>[(lon+12)/62*W,(55-lat)/31*H];
export const mapPoint=id=>project(locations[id]||MARCH_POINTS[id]||[0,0]);
// The eastern layer shares the Roman projection; extended width is a display bound.
export const romanProject=p=>project(p);
export const MAP_W=W,MAP_H=H;
export const worldWidthFor=lon=>Math.ceil(project([lon,0])[0]);

function rings(geometry){if(geometry.type==='Polygon')return geometry.coordinates;if(geometry.type==='MultiPolygon')return geometry.coordinates.flat();return []}
function landPath(){return land.features.flatMap(f=>rings(f.geometry)).map(r=>r.map((p,i)=>{const [x,y]=project(p);return `${i?'L':'M'}${x.toFixed(1)} ${y.toFixed(1)}`}).join('')+'Z').join('')}
function riverPath(){return rivers.features.flatMap(f=>f.geometry.type==='LineString'?[f.geometry.coordinates]:f.geometry.type==='MultiLineString'?f.geometry.coordinates:[]).map(line=>line.map((p,i)=>{const [x,y]=project(p);return `${i?'L':'M'}${x.toFixed(1)} ${y.toFixed(1)}`}).join('')).join('')}
export const LAND=landPath(),RIVERS=riverPath();
function geoPath(g){return rings(g).map(r=>r.map((p,i)=>{const [x,y]=project(p);return `${i?'L':'M'}${x.toFixed(1)} ${y.toFixed(1)}`}).join('')+'Z').join('')}
const guideShapes=contextAreas.features.map(f=>({id:f.properties.id,path:geoPath(f.geometry)}));
function theaterGuides(s,lang,selected,reachable){
 const zh=lang==='zh',regions=new Map(s.regions.map(r=>[r.id,r]));
 return guideShapes.map(({id,path})=>{
  const r=regions.get(id);
  if(!r)return '';
  const label=escape(r.name[zh?1:0]+(zh?' · 推定战区，非历史疆界':' · Reconstructed campaign district, historical limits uncertain'));
  const active=id===selected,available=reachable.includes(id);
  const report=reportedControl(s,s.player,id);
  const tint=report?.owner&&report.owner!=='shared'?colorFor(s,report.owner):'#777b76';
  const ink=active?'#ffe689':available?'#99f5dc':'#e0c791';
  return `<g><path d="${path}" fill="none" stroke="#3d382b" stroke-opacity=".75" stroke-width="3.5" stroke-dasharray="5 3" pointer-events="none" vector-effect="non-scaling-stroke"/>
   <path data-theater-guide="${id}" role="button" tabindex="0" aria-label="${label}" aria-pressed="${active}" cursor="pointer" d="${path}" fill="${tint}" fill-opacity="${active||available ? .62 : .43}" fill-rule="evenodd" stroke="${ink}" stroke-width="${active||available?2.5:1.5}" stroke-dasharray="5 3" vector-effect="non-scaling-stroke"><title>${label}</title></path></g>`;
 }).join('');
}
const shapes=historical.features.map(f=>({...f,path:geoPath(f.geometry)}));
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const colorFor=(s,id)=>identity(id,s).map;
const terrain={plain:'#b8b292',hills:'#a59a7e',forest:'#879680',urban:'#c7bca1',desert:'#d4c29c'};

// Small relief strokes are ornamental. They never define borders or access.
function reliefInk(month){
 const winter=[12,1,2].includes(month);
 const leaves=winter?'#546c66':month>=9?'#a05729':'#395b42';
 const ranges=[[[5.7,44.5],[6.5,45.5],[7.7,46.2],[9.6,46.6],[11.4,46.8],[13.4,46.5]],
 [[-1.5,42.9],[.3,42.75],[1.8,42.7],[2.9,42.54]],[[35.4,40.7],[37,40.6],[39.6,40.5],[41.5,41.2]],
 [[-6.8,32],[-5.1,32.6],[-3.4,33.3],[-2.2,33.6]],[[19,43.6],[20,42.4],[20.8,41],[21.5,39.6]]];
 const strokes=[];
 for(const range of ranges)for(let j=1;j<range.length;j++){
  const [x,y]=project(range[j-1]),[u,v]=project(range[j]);
  const count=Math.ceil(Math.hypot(x-u,y-v)/12);
  for(let i=0;i<count;i++){
   const h=8+(j*3+i*7)%9;
   strokes.push(`<g transform="translate(${Math.round(x+(u-x)*i/count)} ${Math.round(y+(v-y)*i/count)+(i%2)*3})"><path d="M-12 4L0 -${h}L11 4Z" fill="#d9bf8d" stroke="#655537" stroke-width=".7"/><path d="M0 -${h}L-2 1L11 4Z" fill="#605947"/><path d="M-6 -${h*.42}L0 -${h}L6 -${h*.4}L1 -${h*.59}L0 -${h*.4}L-2 -${h*.61}Z" fill="#fff5da" opacity="${winter?1:.54}"/></g>`);
  }
 }
 const forest=[];
 for(const pos of [[1,47],[5,46],[8,48],[12,48],[16,48],[21,47],[26,46],[23,44],[-6,41],[15.7,44],[24,42],[30,41],[33,40],[3.4,45.4]]){
  const [x,y]=project(pos);
  for(let i=0;i<12;i++){
   const a=Math.round(x+i*13%51-23),b=Math.round(y+i*7%27-12);
   forest.push(`M${a} ${b}l3-5h-2l3-4h-1l3-5 3 5h-1l3 4h-2l3 5-5-1v3h-2v-3Z`);
  }
 }
 const trees=forest.join('');
 return `<g opacity=".77" pointer-events="none"><path d="${trees}" fill="${leaves}" stroke="${winter?'#fff9d8':'#2c4537'}" stroke-width=".7" opacity=".8"/>${strokes.join('')}</g>`;
}

export function drawMap(s,{selectedRegion,selectedArmy,mode,lang,view,reachable=[],eastLayer='',worldW=1200,ordering=false}){
 const patterns=[];
 const easternContext=referencesFor(s.regions).features.map(({geometry,properties:{id}})=>{
  const label=escape(referenceLabel(id,lang==='zh'));
  const action=ordering?'pointer-events="none"':`data-east-reference="${id}" role="button" tabindex="0" aria-label="${label}" cursor="pointer"`;
  return `<path ${action} d="${geoPath(geometry)}" fill="#186055" fill-opacity=".14" fill-rule="evenodd" stroke="#205751" stroke-width="1.6" stroke-dasharray="2 4"><title>${label}</title></path>`;
 }).join('');
 const areas=shapes.map(f=>{const ids=f.properties.regions,regions=ids.map(id=>s.regions.find(r=>r.id===id)).filter(Boolean);if(!ids.length)return `<path data-map-category="historical-reference" d="${f.path}" fill="#b9ad8e" stroke="#766a58" stroke-width="1" fill-rule="evenodd"/>`;const owners=[...new Set(regions.map(r=>reportedControl(s,s.player,r.id)?.owner||'shared'))],pattern=`mix-${f.properties.id}`;if(owners.length>1){let segments=owners.map((owner,i)=>`<rect x="${i*10}" y="0" width="10" height="10" fill="${colorFor(s,owner)}"/>`).join('');patterns.push(`<pattern id="${pattern}" width="${owners.length*10}" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">${segments}</pattern>`)}const fill=mode==='terrain'?terrain[regions[0].terrain]:(owners.length>1?`url(#${pattern})`:colorFor(s,owners[0]));return `<path data-map-group="${ids.join(',')}" class="map-area ${ids.includes(selectedRegion)?'selected':''} ${ids.some(id=>reachable.includes(id))?'reachable':''}" d="${f.path}" fill="${fill}" fill-rule="evenodd"><title>${escape(ids.map(id=>s.regions.find(r=>r.id===id)?.name[lang==='zh'?1:0]).filter(Boolean).join(' / '))}</title></path>`}).join('');
 // Offset labels away from the standards in the crowded Italian corridor.
 const labelOffsets={cisalpine:[-78,-8],italiaN:[-65,13],picenum:[96,24],roma:[-51,19],italiaS:[77,47],narbo:[-31,-10],hispaniaN:[-34,-8],media:[-58,0],hecatompylos:[0,-26],aria:[0,30],merv:[0,-23]};
 const labels=s.regions.filter(r=>!hanSeat(r.id)).map(r=>{const [x,y]=mapPoint(r.id);
 const [dx,dy]=labelOffsets[r.id]||[0,-15];
 const leader=dx?`<path class="place-leader" d="M${x} ${y}L${x+dx*.78} ${y+dy*.8}" stroke="#322e24" stroke-opacity=".65" stroke-width=".95" fill="none"/>`:'';
 return `<g class="map-label ${['italiaN','italiaS','illyricum','epirus','sicilia'].includes(r.id)?'dense':''}">${leader}<text x="${x+dx}" y="${y+dy}" class="province-label">${escape(r.name[lang==='zh'?1:0])}</text><circle cx="${x}" cy="${y}" r="2.8" class="city-dot"/><text x="${x+5}" y="${y+11}" class="city-name">${escape(r.city)}</text></g>`}).join('');
 // Evidence markers indicate places, not a reconstructed territorial line.
 const evidence=[{pos:[12.405,44.09],label:lang==='zh'?'卢比孔河地区（位置有争议）':'Rubicon area (location disputed)'},{pos:[-3.628,38.047],label:lang==='zh'?'卡斯图洛附近（行省分界参考点）':'Castulo area (boundary reference)'}].map(e=>{const [x,y]=project(e.pos);return `<g class="evidence-point" transform="translate(${x} ${y})"><path d="M0 -5L5 0L0 5L-5 0Z"/><title>${escape(e.label)}</title></g>`}).join('');
 const [ix,iy]=mapPoint('illyricum');
 const illyricumMarker=`<g data-map-group="illyricum" class="evidence-command ${selectedRegion==='illyricum'?'selected':''}" transform="translate(${ix} ${iy})" role="button" tabindex="0" aria-label="${lang==='zh'?'选择伊利里库姆战区，边界不确定':'Select Illyricum theater, boundary uncertain'}"><circle r="9"/><circle r="5"/><title>${lang==='zh'?'伊利里库姆：点击选择；实际管辖边界未确定':'Illyricum: click to select; historical boundary uncertain'}</title></g>`;
 const [px,py]=mapPoint('picenum');
 const picenumMarker=`<g data-map-group="picenum" class="evidence-command ${selectedRegion==='picenum'?'selected':''}" transform="translate(${px} ${py})" role="button" tabindex="0" aria-label="${lang==='zh'?'选择皮凯努姆战区，边界未绘制':'Select Picenum theater, boundary unmapped'}"><circle r="9"/><circle r="5"/><title>${lang==='zh'?'皮凯努姆：点击选择；战区边界仅为游戏近似':'Picenum: click to select; theater boundary is a game approximation'}</title></g>`;
 const relief=reliefInk(s.month);
 const guides=theaterGuides(s,lang,selectedRegion,reachable);
 const front=s.player==='han'||s.eurasia?westernHan(s,project,mapPoint,lang,mode,selectedRegion,reachable,guides):guides;
 const moves=s.armies.filter(a=>a.move&&a.owner===s.player).map(a=>{const [x,y]=mapPoint(a.region),[u,v]=mapPoint(a.move.to);const done=Math.max(0,Math.min(1,a.move.progress??0));
 const tx=x+(u-x)*done,ty=y+(v-y)*done;
 return `<g pointer-events="none"><path d="M${x} ${y} L${u} ${v}" class="march-arrow" marker-end="url(#arrow)"/><path d="M${x} ${y}L${tx} ${ty}" class="marched"/><circle cx="${tx}" cy="${ty}" r="5" fill="#ffe49a" stroke="#342b20" stroke-width="2"/></g>`}).join('');
 const markerOffsets={hanGuanzhong:[-57,-49],hanHenan:[6,-51],hanHexi:[-25,-50],shanshanOasis:[-60,-47],hanShu:[-72,-45],cisalpine:[-45,-44],italiaN:[16,-12],roma:[10,8],italiaS:[12,5]};
 const visibleArmies=[...s.armies.filter(a=>a.owner===s.player&&a.men>0),...reportedArmies(s,s.player)];const markers=visibleArmies.map(a=>{const [x,y]=mapPoint(a.region), peers=visibleArmies.filter(b=>b.region===a.region),idx=peers.findIndex(b=>b.id===a.id),[dx,dy]=markerOffsets[a.region]||[9,-7];
 const row=Math.floor(idx/2),offsetX=dx+(idx%2)*56,offsetY=dy+(a.region==='cisalpine'||hanSeat(a.region)?-1:1)*row*(peers.some(b=>b.move||b.siege)?46:34);
 const pace=a.owner===s.player&&a.siege?`<g class="time-flag"><rect y="27" width="52" height="14" rx="2" fill="#762e1c"/><path fill="#ffe49a" d="M4 30h3v3h2v-3h3v3h2v-3h3v9h-5v-3H9v3H4z"/><text x="34" y="38">${a.siege.remaining}${lang==='zh'?'月':' mo'}</text></g>`:a.owner===s.player&&a.move?`<g class="time-flag"><rect x="0" y="27" width="52" height="13" rx="2" fill="#132225"/><text x="26" y="37">${a.move.paused?'Ⅱ':a.move.remaining+(lang==='zh'?'月':' mo')}</text></g>`:'';
 return `<g data-army="${a.id}" data-region="${a.region}" class="unit ${selectedArmy===a.id?'selected':''} ${a.owner===s.player?'own':'reported'}" transform="translate(${x+offsetX} ${y+offsetY})"><path class="unit-pole" d="M-2.5 -6V31M-6 -3.5h7"/><circle class="unit-finial" cx="-2.5" cy="-7.5" r="2.2"/><rect width="52" height="22" rx="1" fill="${colorFor(s,a.owner)}"/><path d="M2 2h48v18H2z"/><path class="unit-fringe" d="M0 22l4.3 4 4.4-4 4.3 4 4.3-4 4.4 4 4.3-4 4.3 4 4.4-4 4.3 4 4.3-4 4.4 4 4.3-4" fill="${colorFor(s,a.owner)}"/>${factionMark(a.owner,'insignia',s).replace('<svg ','<svg x="3" y="2" width="18" height="18" ')}<text x="36" y="15">${a.owner===s.player?(a.men<1000?a.men:Math.round(a.men/100)/10+'k'):'?'}</text>${pace}<title>${escape(a.name[lang==='zh'?1:0])} · ${a.owner===s.player?escape(a.commander[lang==='zh'?1:0])+' · '+a.men:(lang==='zh'?'兵力未知；报告于 ':'strength unknown; reported ')+a.month+'/'+campaignYear(a.year)}</title></g>`}).join('');
 return `<svg id="map-svg" class="${view[2]>500?'overview':''}" viewBox="${view.join(' ')}" role="${guides||(easternContext&&!ordering)?'group':'img'}" aria-label="${s.player==='han'?(lang==='zh'?'西汉战役地图':'Western Han campaign map'):lang==='zh'?'约公元前49年历史政体地图':'Historical polity map around 49 BCE'}"><defs><radialGradient id="inner-sea" cx="45%" cy="54%" r="70%"><stop offset="0%" stop-color="#397978"/><stop offset="100%" stop-color="#102d42"/></radialGradient><clipPath id="landclip"><path d="${LAND}" fill-rule="evenodd"/></clipPath>${patterns.join('')}<pattern id="grain" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 1l3 2M5 7l2 -1" stroke="#eee2bd" stroke-opacity=".13"/></pattern><pattern id="seawave" width="46" height="18" patternUnits="userSpaceOnUse"><path d="M0 9c6-4 11-4 17 0s11 4 17 0" fill="none" stroke="#dfe7de" stroke-opacity=".12"/></pattern><marker id="arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="#f7e6ba"/></marker></defs><rect class="map-sea" width="${worldW}" height="650" fill="#485f69"/><rect class="map-sea-grain" width="${worldW}" height="650" fill="url(#seawave)" pointer-events="none"/><path class="map-coast-wash" d="${LAND}" fill="none" fill-rule="evenodd" pointer-events="none"/><path class="map-coast-wash near" d="${LAND}" fill="none" fill-rule="evenodd" pointer-events="none"/><path class="map-land" data-map-category="outside" d="${LAND}" fill="#b3ad91" stroke="#323e3a" stroke-width="1.2" fill-rule="evenodd"/><g clip-path="url(#landclip)">${easternContext}${areas}${relief}<rect width="${worldW}" height="650" fill="url(#grain)" pointer-events="none"/><path d="${RIVERS}" fill="none" stroke="#788e91" stroke-width="1" opacity=".75" pointer-events="none"/></g><text x="400" y="465" class="sea-name">MARE INTERNVM</text><g pointer-events="none">${labels}</g>${eastLayer}${front}${evidence}${illyricumMarker}${picenumMarker}${moves}${mapLife(s,mapPoint)}${markers}</svg>`;
}
