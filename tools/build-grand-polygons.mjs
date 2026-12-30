import {writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import polygonClipping from 'polygon-clipping';
import {limitStandaloneCells} from './relief-cells.mjs';
import {terrainCatchment} from './terrain-catchment.mjs';
import historical from '../historical-territories.js';
import modernLand from '../mediterranean-land.js';
import {GRAND_SITES} from '../grand-map-data.js';

const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const xScale=Math.cos(42*Math.PI/180);
const bounds=[[-40,-10],[80,-10],[80,75],[-40,75]];
const geometryParts=geometry=>geometry.type==='Polygon'?[geometry.coordinates]:geometry.coordinates;
function signedDistance(p,a,b){const x=p[0]*xScale,y=p[1],ax=a.lon*xScale,ay=a.lat,bx=b.lon*xScale,by=b.lat;return (x-ax)**2+(y-ay)**2-(x-bx)**2-(y-by)**2}
function clipConvex(ring,a,b){const output=[];for(let i=0;i<ring.length;i++){const p=ring[i],q=ring[(i+1)%ring.length],fp=signedDistance(p,a,b),fq=signedDistance(q,a,b),insideP=fp<=1e-10,insideQ=fq<=1e-10;if(insideP)output.push(p);if(insideP!==insideQ){const t=fp/(fp-fq);output.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}}return output}
function partition(parts,site,contenders){
 let result=parts;
 for(const other of contenders){
  if(other===site||!result.length)continue;
  const half=clipConvex(bounds,site,other);
  if(half.length<3)return [];
  result=polygonClipping.intersection(result,[half]);
 }
 return result;
}
function insideRing([x,y],ring){let inside=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){
 const [xi,yi]=ring[i],[xj,yj]=ring[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)inside=!inside;
}return inside}
function nearOutline(site,polygons){
 const point=[site.lon,site.lat],scale=Math.cos(site.lat*Math.PI/180),x=site.lon*scale,y=site.lat;
 let distance=Infinity;
 for(const rings of polygons){
  if(insideRing(point,rings[0])&&!rings.slice(1).some(ring=>insideRing(point,ring)))return true;
  for(const ring of rings)for(let i=0;i<ring.length-1;i++){
   const [ax,ay]=ring[i],[bx,by]=ring[i+1],dx=(bx-ax)*scale,dy=by-ay,t=Math.max(0,Math.min(1,((x-ax*scale)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)));
   distance=Math.min(distance,Math.hypot(x-(ax*scale+t*dx),y-(ay+t*dy))*111);
  }
 }
 return distance<=100;
}
const features=[];
for(const feature of historical.features){
 if(!feature.properties.regions?.length)continue;
 const polygons=geometryParts(feature.geometry);
 // A disconnected outline must not assign a remote lobe to a distant city.
 const sites=GRAND_SITES.filter(site=>feature.properties.regions.includes(site.macro)&&nearOutline(site,polygons));
 for(const site of sites){
  const parts=partition(polygons,site,sites);
  if(parts.length)features.push({type:'Feature',properties:{id:site.id,macro:site.macro,site:site.site[0],source:feature.properties.source,boundary:'approximate gameplay partition from settlement anchors; not an ancient administrative border'},geometry:{type:'MultiPolygon',coordinates:parts}});
 }
}
const landFeatures=modernLand.features.map(feature=>{
 const polygons=geometryParts(feature.geometry),points=polygons.flat(2);
 return {polygons,bounds:[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))]};
});
// Historical outlines omit several theaters. Their catchments are clipped to
// the same modern coast used for display, then split between nearby anchors.
for(const site of GRAND_SITES.filter(site=>!features.some(feature=>feature.properties.id===site.id))){
 const radius=site.macro==='hispaniaS'?1.05:site.macro==='illyricum'?.85:.65;
 const circle=Array.from({length:16},(_,i)=>{const angle=i*2*Math.PI/16;return [site.lon+Math.cos(angle)*radius/xScale,site.lat+Math.sin(angle)*radius]});
 const extent=[Math.min(...circle.map(p=>p[0])),Math.min(...circle.map(p=>p[1])),Math.max(...circle.map(p=>p[0])),Math.max(...circle.map(p=>p[1]))];
 const contenders=GRAND_SITES.filter(other=>other.macro===site.macro);
 const parts=[];
 for(const land of landFeatures){
  const b=land.bounds;if(b[2]<extent[0]||b[0]>extent[2]||b[3]<extent[1]||b[1]>extent[3])continue;
  const clipped=polygonClipping.intersection(land.polygons,[circle]);
  if(clipped.length)parts.push(...partition(clipped,site,contenders));
 }
 if(parts.length)features.push({type:'Feature',properties:{id:site.id,macro:site.macro,site:site.site[0],source:'GSHHG modern land + approximate settlement catchment',boundary:'uncertain gameplay catchment, not an ancient administrative border'},geometry:{type:'MultiPolygon',coordinates:parts}});
}
// Some coarse source outlines stop short of independently documented Roman
// settlements. Retain the attested site coordinates and add a small, land-only
// operational catchment. These are explicitly gameplay boundaries, not claims
// about the exact extent of an ancient province.
const documentedCatchments=new Map([
 ['t003',.68], // Aquileia: Pleiades 187290 / Digital Atlas of the Roman Empire.
 ['italiaN',.08], // Ariminum: DARE 10562; the coastal city lies beyond the coarse source outline.
 ['t019',.025], // Tarracina: DARE 16712; a narrow coastal gap in its source cell.
 ['t016',.05], // Ostia: DARE 15960; modern silted city site beyond the coarse source cell.
 ['t022',.045], // Neapolis: Oxford CHRE / Pleiades 433014; coastal city beyond the source cell.
 ['t013',.08], // Ancona: DARE 1454; the coastal source outline stops inland.
 ['italiaS',.035], // Brundisium: DARE 10962; retain its documented harbor-side city anchor.
 ['t024',.10], // Tarentum: DARE 16562; its historical city lies beyond the coarse cell.
 ['t028',.025], // Messana: DARE 16875; the strait-side city needs a narrow land catchment.
 ['sicilia',.115], // Syracuse: DARE 16570; the coarse outline omits its southeastern city.
 ['epirus',.10], // Dyrrhachium: DARE / Pleiades 481818; the coarse outline gives its site to Scodra.
 ['t044',.135], // Massilia: DARE 176; the historical outline misses the harbor city.
 ['t049',.075], // Forum Iulii: documented Frejus point; the 49 BCE founding date remains disputed.
 ['hispaniaN',.09], // Tarraco: DARE 6535; the source cell stops short of Tarragona.
 ['t055',.06], // Saguntum: DARE 18310; the inland city is separate from its Grau Vell port.
 ['t056',.025], // Valentia: DARE 16823; a small inland source gap.
 ['t060',.035], // Emporiae: DARE 18301; the coastal settlement misses its source outline.
 ['t063',.06], // Gades: DARE 22428; the island city needs a land-clipped catchment.
 ['t066',.03], // Malaca: DARE 16832; the city lies just beyond the source cell.
 ['t102',.018], // Hadrumetum: DARE 21633; the coastal point falls just beyond the source cell.
 ['t091',.185], // Halicarnassus: DARE 21187; the source outline stops short of Bodrum.
 ['t092',.045], // Sinope: Pleiades 857321 / KBR SILVER; land-aligned approximate point on the isthmus.
 ['t099',.055], // Tigranocerta: Arzan/Silvan siting is disputed; keep the approximate marker selectable.
 ['t103',.04], // Thapsus: Ras Dimass site; the coarse source outline stops inland.
 ['t106',.055], // Zama: the Jama identification is contested; its operational cell must contain the marker.
 ['t114',.095], // Laodicea ad Mare: DARE 21505; the coast-side point is outside the source cell.
 ['t069',.50], // Metellinum: the coarse Hispania outline misses the city.
 ['t116',.72], // Damascus: Pleiades 678106 / Digital Atlas of the Roman Empire.
]);
for(const [id,radius] of documentedCatchments){
 const site=GRAND_SITES.find(candidate=>candidate.id===id),target=features.find(feature=>feature.properties.id===id);
 if(!target)throw new Error(`Missing historical cell for ${id}`);
 const point=[site.lon,site.lat];
 if(target.geometry.coordinates.some(polygon=>insideRing(point,polygon[0])&&!polygon.slice(1).some(hole=>insideRing(point,hole))))continue;
 const circle=Array.from({length:24},(_,i)=>{const angle=i*2*Math.PI/24;return [site.lon+Math.cos(angle)*radius/xScale,site.lat+Math.sin(angle)*radius]});
 const extent=[Math.min(...circle.map(p=>p[0])),Math.min(...circle.map(p=>p[1])),Math.max(...circle.map(p=>p[0])),Math.max(...circle.map(p=>p[1]))];
 let patch=[circle];
 if(['t003','t069','t116'].includes(id)){
  const reach=terrainCatchment(site,radius,xScale,id!=='t003');
  // The supplementary area must stay joined to its source outline.
  // Reduce the terrain adjustment when a mountain range cuts the join.
  const source=target.geometry.coordinates;
  const maxParts=polygonClipping.union(source,[circle]).length;
  for(const weight of [1,.75,.5,.25,0]){
   const envelope=reach.map(([x,y],i)=>{
    const a=i*2*Math.PI/reach.length;
    return [weight*x+(1-weight)*(site.lon+Math.cos(a)*radius/xScale),
     weight*y+(1-weight)*(site.lat+Math.sin(a)*radius)];
   });
   patch=weight===1?polygonClipping.intersection([circle],[reach]):weight?polygonClipping.intersection([circle],[envelope]):[circle];
   if(polygonClipping.union(source,patch).length<=maxParts){
    console.log('Relief weight',id,weight);
    break;
   }
  }
 }
 const nearby=GRAND_SITES.filter(other=>Math.hypot((other.lon-site.lon)*xScale,other.lat-site.lat)<radius*2.5);
 const patches=[];
 for(const land of landFeatures){
  const b=land.bounds;if(b[2]<extent[0]||b[0]>extent[2]||b[3]<extent[1]||b[1]>extent[3])continue;
  const clipped=polygonClipping.intersection(land.polygons,patch);
  if(clipped.length)patches.push(...partition(clipped,site,nearby));
 }
 if(!patches.some(polygon=>insideRing(point,polygon[0])&&!polygon.slice(1).some(hole=>insideRing(point,hole))))throw new Error(`Land catchment misses ${id}`);
 target.geometry.coordinates=polygonClipping.union(target.geometry.coordinates,patches);
 // Historical source shorelines sometimes extend beyond the modern sea mask
 // used by the playable atlas. Keep the entire corrected cell on that mask.
 const cellPoints=target.geometry.coordinates.flat(2);
 const cellExtent=[Math.min(...cellPoints.map(p=>p[0])),Math.min(...cellPoints.map(p=>p[1])),Math.max(...cellPoints.map(p=>p[0])),Math.max(...cellPoints.map(p=>p[1]))];
 const landPieces=[];
 for(const land of landFeatures){
  const b=land.bounds;if(b[2]<cellExtent[0]||b[0]>cellExtent[2]||b[3]<cellExtent[1]||b[1]>cellExtent[3])continue;
  landPieces.push(...polygonClipping.intersection(target.geometry.coordinates,land.polygons));
 }
 if(!landPieces.length)throw new Error(`Modern coast excludes ${id}`);
 target.geometry.coordinates=landPieces;
 target.properties.source+='; GSHHG land-clipped settlement catchment';
 if(['t003','t069','t116'].includes(id))target.properties.source+='; Mapzen Terrarium relief limits the supplementary area';
 for(const feature of features.filter(feature=>feature!==target))feature.geometry.coordinates=polygonClipping.difference(feature.geometry.coordinates,patches);
}
// The source outlines predate the high-resolution GSHHG coast used by both
// playable maps. Align each visible cell to that same land mask, including
// cells that never needed a settlement catchment. Preserve any future outline
// beyond the source's eastern edge, where it has no coverage.
let coastAligned=0;
const eastEdge=Math.max(...landFeatures.map(land=>land.bounds[2]));
const coverage=[[[[-20,18],[eastEdge,18],[eastEdge,58],[-20,58],[-20,18]]]];
for(const feature of features){
 const coordinates=feature.geometry.coordinates;
 if(!coordinates.length)continue;
 const points=coordinates.flat(2);
 const extent=[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))];
 const inside=extent[2]>eastEdge?polygonClipping.intersection(coordinates,coverage):coordinates;
 const beyond=extent[2]>eastEdge?polygonClipping.difference(coordinates,coverage):[];
 const landPieces=[];
 for(const land of landFeatures){
  const b=land.bounds;if(b[2]<extent[0]||b[0]>extent[2]||b[3]<extent[1]||b[1]>extent[3])continue;
  landPieces.push(...polygonClipping.intersection(inside,land.polygons));
 }
 if(!landPieces.length)throw new Error(`Modern coast excludes ${feature.properties.id}`);
 feature.geometry.coordinates=beyond.length?polygonClipping.union(landPieces,beyond):landPieces;
 coastAligned++;
}
function roundRing(ring){
 const points=[];
 for(const point of ring){
  const rounded=point.map(value=>Number(value.toFixed(5)));
  if(!points.length||points.at(-1)[0]!==rounded[0]||points.at(-1)[1]!==rounded[1])points.push(rounded);
 }
 if(points.length>1&&(points.at(-1)[0]!==points[0][0]||points.at(-1)[1]!==points[0][1]))points.push([...points[0]]);
 return points;
}
const rounded=features.map(feature=>({...feature,geometry:{...feature.geometry,coordinates:feature.geometry.coordinates.map(polygon=>polygon.map(roundRing))}}));
// Source outlines from different dates and catchment families may overlap.
// Partition only positive-area intersections; merely touching source rings
// can be topologically fragile in the clipping library.
const siteById=new Map(GRAND_SITES.map(site=>[site.id,site]));
const featureBounds=feature=>{const points=feature.geometry.coordinates.flat(2);return [Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))]};
const ringArea=ring=>Math.abs(ring.slice(1).reduce((sum,p,i)=>sum+ring[i][0]*p[1]-p[0]*ring[i][1],0))/2;
const sharedArea=parts=>parts.reduce((sum,polygon)=>sum+ringArea(polygon[0])-polygon.slice(1).reduce((holes,ring)=>holes+ringArea(ring),0),0);
const overlaps=[];
for(let i=0;i<rounded.length;i++)for(let j=i+1;j<rounded.length;j++){
 const a=rounded[i],b=rounded[j],ab=featureBounds(a),bb=featureBounds(b);
 if(ab[2]<=bb[0]||bb[2]<=ab[0]||ab[3]<=bb[1]||bb[3]<=ab[1])continue;
 const shared=polygonClipping.intersection(a.geometry.coordinates,b.geometry.coordinates);
 if(sharedArea(shared)>1e-8)overlaps.push([i,j]);
}
let reconciled=0;
for(const [i,j] of overlaps){
 const a=rounded[i],b=rounded[j];
 if(!a.geometry.coordinates.length||!b.geometry.coordinates.length)continue;
 const shared=polygonClipping.intersection(a.geometry.coordinates,b.geometry.coordinates);
 if(sharedArea(shared)<=1e-8)continue;
 const siteA=siteById.get(a.properties.id),siteB=siteById.get(b.properties.id);
 const forA=partition(shared,siteA,[siteA,siteB]);
 const forB=forA.length?polygonClipping.difference(shared,forA):shared;
 if(forB.length)a.geometry.coordinates=polygonClipping.difference(a.geometry.coordinates,forB);
 if(forA.length)b.geometry.coordinates=polygonClipping.difference(b.geometry.coordinates,forA);
 reconciled++;
}
// The historical Sicily outline also intersects the shore of Lake Bizerte.
 // Assign whole detached pieces there to Utica, without moving their coast.
const utica=rounded.find(f=>f.properties.id==='africa');
const bizerte=[];
for(const f of rounded.filter(f=>['t029','t030'].includes(f.properties.id))){
 f.geometry.coordinates=f.geometry.coordinates.filter(polygon=>{
  const local=polygon[0].every(([x,y])=>x>9.7&&x<9.9&&y>37.1&&y<37.3);
  if(local)bizerte.push(polygon);
  return !local;
 });
}
if(bizerte.length)utica.geometry.coordinates=polygonClipping.union(utica.geometry.coordinates,bizerte);
// Keep the exact shared clipping points on both sides of a reconciled border.
// Only drop adjacent near-duplicates; a second independent rounding pass can
// shift one side of a border and create crossing edges or sliver overlaps.
function cleanRing(ring){
 const points=[];
 for(const point of ring)if(!points.length||Math.abs(points.at(-1)[0]-point[0])>=1e-7||Math.abs(points.at(-1)[1]-point[1])>=1e-7)points.push(point);
 if(points.length>1){if(Math.abs(points.at(-1)[0]-points[0][0])<1e-7&&Math.abs(points.at(-1)[1]-points[0][1])<1e-7)points[points.length-1]=[...points[0]];else points.push([...points[0]])}
 return points;
}
const output={type:'FeatureCollection',features:rounded.map(feature=>({...feature,geometry:{...feature.geometry,coordinates:feature.geometry.coordinates.map(polygon=>polygon.map(cleanRing))}}))};
limitStandaloneCells(output.features);
const destination=resolve(root,process.env.SPQR_GRAND_POLYGON_OUTPUT||'grand-territory-polygons.js');
await writeFile(destination,`// Derived from the existing AWMC / Cliopatria historical outlines.\n// Internal lines are approximate gameplay partitions from settlement anchors.\nexport default ${JSON.stringify(output)};\n`);
console.log('territory polygons',rounded.length,'bytes',JSON.stringify(output).length,destination);
console.log('cross-source overlaps reconciled',reconciled);
console.log('cells aligned to modern coast',coastAligned);
