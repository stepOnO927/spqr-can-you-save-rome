import rivers from '../mediterranean-rivers.js';
import {historicalWaterways} from '../historical-hydrography.js';
import {GRAND_ROUTES,GRAND_SITES,grandRouteCoordinates} from '../grand-map-data.js';

// Geographic diagnostic only. Operational roads may bend around a waterway,
// and the modern river lines cannot establish exact Republican-era crossings.
const byId=new Map(GRAND_SITES.map(site=>[site.id,site]));
const segments=historicalWaterways(rivers).features.flatMap(feature=>{
 const lines=feature.geometry.type==='MultiLineString'?feature.geometry.coordinates:[feature.geometry.coordinates];
 return lines.flatMap(line=>line.slice(1).map((point,index)=>({name:feature.properties.name,a:line[index],b:point})));
});
function intersection(a,b,c,d){
 const ab=[b[0]-a[0],b[1]-a[1]],cd=[d[0]-c[0],d[1]-c[1]],delta=[c[0]-a[0],c[1]-a[1]],den=ab[0]*cd[1]-ab[1]*cd[0];
 if(Math.abs(den)<1e-10)return null;
 const t=(delta[0]*cd[1]-delta[1]*cd[0])/den,u=(delta[0]*ab[1]-delta[1]*ab[0])/den;
 return t>0.01&&t<0.99&&u>=0&&u<=1?[a[0]+ab[0]*t,a[1]+ab[1]*t]:null;
}
const rows=GRAND_ROUTES.filter(route=>route[2]!=='sea').map(route=>{
 const path=grandRouteCoordinates(route[0],route[1]),hits=[];
 for(let i=1;i<path.length;i++)for(const segment of segments){
  const point=intersection(path[i-1],path[i],segment.a,segment.b);
  if(point&&!hits.some(hit=>hit.name===segment.name&&Math.hypot(hit.point[0]-point[0],hit.point[1]-point[1])<0.03))hits.push({name:segment.name,point:point.map(n=>+n.toFixed(3))});
 }
 return {from:route[0],to:route[1],names:[byId.get(route[0])?.site[0],byId.get(route[1])?.site[0]],distance:route[3].distance,road:route[3].road,river:route[3].river,hits};
});
const candidates=rows.filter(row=>!row.river&&row.hits.length);
console.log(JSON.stringify({unmarked:candidates,marked:rows.filter(row=>row.river),unmarkedIntersections:candidates.length,unmarkedLongLinks:candidates.filter(row=>row.distance>=180)},null,2));
