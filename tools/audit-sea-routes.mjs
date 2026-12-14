// Screen operational sea routes against the bundled modern GSHHG land mask.
// Ports can sit inland on the modern coast, notably ancient Utica.
import land from '../mediterranean-land.js';
import rivers from '../mediterranean-rivers.js';
import SEA_CORRIDORS from '../sea-corridors.js';
import {GRAND_ROUTES, GRAND_SITES, grandRouteCoordinates} from '../grand-map-data.js';

const sites=Object.fromEntries(GRAND_SITES.map(site=>[site.id,site]));
const rings=land.features.flatMap(feature=>feature.geometry.type==='Polygon'?[feature.geometry.coordinates[0]]:feature.geometry.coordinates.map(polygon=>polygon[0])).map(points=>({points,bounds:[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))]}));
function onLand(x,y){for(const {points,bounds} of rings){if(x<bounds[0]||x>bounds[2]||y<bounds[1]||y>bounds[3])continue;let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[i],b=points[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside}if(inside)return true}return false}
const result=[],riverChecks=[],canalChecks=[],lagoonChecks=[];
const baetis=rivers.features.find(feature=>feature.properties.name==='Guadalquivir'&&feature.geometry.coordinates.length===57)?.geometry.coordinates;
function distanceToRiverKm(x,y){
 const scale=Math.cos(y*Math.PI/180),px=x*scale,py=y;
 let best=Infinity;
 for(let i=1;i<baetis.length;i++){
  const a=baetis[i-1],b=baetis[i],ax=a[0]*scale,ay=a[1],bx=b[0]*scale,by=b[1],dx=bx-ax,dy=by-ay;
  const t=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy)));
  best=Math.min(best,Math.hypot(px-ax-dx*t,py-ay-dy*t)*111.2);
 }
 return best;
}
for(const [a,b,kind,meta] of GRAND_ROUTES.filter(route=>route[2]==='sea')){
 const path=grandRouteCoordinates(a,b);let inland=0,maximum=0,run=0;const segments=[];
 const riverLegs=meta.ancientRiverApproach==='Baetis'&&a==='t062'&&b==='t109'?SEA_CORRIDORS['t062:t109']?.riverApproachLegs:0;
 const canalLegs=meta.ancientRiverApproach==='Fossa Mariana'&&a==='t046'&&b==='t060'?SEA_CORRIDORS['t046:t060']?.riverApproachLegs:0;
 const lagoonLegs=meta.ancientRiverApproach==='Atax lagoon'&&a==='narbo'&&b==='t044'?SEA_CORRIDORS['narbo:t044']?.riverApproachLegs:0;
 let riverDeviation=0,estuaryInland=0,canalInland=0,canalOutside=0,lagoonInland=0,lagoonOutside=0;
 for(let segment=0;segment<path.length-1;segment++){
  const [x1,y1]=path[segment],[x2,y2]=path[segment+1],length=Math.hypot((x2-x1)*Math.cos((y1+y2)/2*Math.PI/180),y2-y1)*111.2,steps=Math.max(1,Math.ceil(length/2));
  let segmentInland=0;
  for(let i=0;i<steps;i++){const t=(i+.5)/steps,x=x1+(x2-x1)*t,y=y1+(y2-y1)*t,sample=length/steps;if(onLand(x,y)){inland+=sample;segmentInland+=sample;run+=sample;maximum=Math.max(maximum,run);if(riverLegs&&segment>=9&&segment<riverLegs)estuaryInland+=sample;if(canalLegs&&segment<canalLegs)canalInland+=sample;if(lagoonLegs&&segment<lagoonLegs)lagoonInland+=sample}else run=0;if(riverLegs&&segment<9)riverDeviation=Math.max(riverDeviation,distanceToRiverKm(x,y));if(canalLegs&&segment<canalLegs&&(x<4.60||x>4.93||y<43.35||y>43.69))canalOutside+=sample;if(lagoonLegs&&segment<lagoonLegs&&(x<2.98||x>3.17||y<43.08||y>43.19))lagoonOutside+=sample}
  segments.push({from:path[segment],to:path[segment+1],inlandKm:Number(segmentInland.toFixed(1))});
 }
 // Ancient Utica, Narona and Pelusium had navigable river/delta approaches now partly
 // under modern land. The exceptions apply only to their port approach,
 // never to a segment across open-water geography or another harbor.
 // Strabo describes shipping to Hispalis via the Baetis. The first nine
 // segments follow the bundled modern Guadalquivir line; the lower estuary
 // is schematic because the modern Natural Earth river ends inland.
 const riverValid=!riverLegs||riverLegs===13&&riverDeviation<=3&&estuaryInland<=36&&inland<=110;
 if(riverLegs)riverChecks.push({a,b,riverLegs,inlandKm:Math.round(inland),estuaryInlandKm:Math.round(estuaryInland),maximumRiverOffsetKm:Number(riverDeviation.toFixed(2)),valid:riverValid});
 // Caesar's Arelate ships and the Marius-canal research support access, not
 // an exact 49 BCE channel. Only the short, delta-bounded approach is exempt
 // from the modern land mask; the rest of the route must remain in open water.
 const canalValid=!canalLegs||canalLegs===8&&canalOutside===0&&canalInland<=40&&inland<=45;
 if(canalLegs)canalChecks.push({a,b,canalLegs,inlandKm:Math.round(inland),canalInlandKm:Math.round(canalInland),outsideDeltaKm:Math.round(canalOutside),valid:canalValid});
 const lagoonValid=!lagoonLegs||lagoonLegs===1&&lagoonOutside===0&&lagoonInland<=15&&inland<=18;
 if(lagoonLegs)lagoonChecks.push({a,b,lagoonLegs,inlandKm:Math.round(inland),lagoonInlandKm:Math.round(lagoonInland),outsideLagoonKm:Math.round(lagoonOutside),valid:lagoonValid});
 const interior=segments.slice(1,-1).filter((item,i)=>item.inlandKm>2&&!(riverLegs&&i+1<riverLegs)&&!(canalLegs&&i+1<canalLegs)&&!(lagoonLegs&&i+1<lagoonLegs));
 const approaches=path.length>2?[segments[0],segments.at(-1)]:segments;
 const limit=id=>id==='africa'?21:id==='t073'?17:id==='narbo'?15:9;
 const limits=path.length>2?[limit(a),limit(b)]:[Math.max(limit(a),limit(b))];
 if(!riverValid||!canalValid||!lagoonValid||interior.length||approaches.some((item,i)=>item.inlandKm>limits[i]))result.push({a,b,from:sites[a].site[0],to:sites[b].site[0],inlandKm:Math.round(inland),longestRunKm:Math.round(maximum),distance:meta.distance,interior,approaches});
}
console.log(JSON.stringify({seaRoutes:GRAND_ROUTES.filter(route=>route[2]==='sea').length,invalidRoutes:result.length,riverChecks,canalChecks,lagoonChecks,result},null,2));
if(result.length)throw new Error('One or more sea routes cross modern land outside a short port approach.');
