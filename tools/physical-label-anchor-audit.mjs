import land from '../mediterranean-land.js';
import ocean from '../mediterranean-ocean.js';
import caspian from '../caspian-sea.js';
import lakes from '../mediterranean-lakes.js';
import {physicalLabels} from '../map-lab/physical-labels.js';

const prepared=collection=>collection.features.map(feature=>{
 const rings=feature.geometry.coordinates,outer=rings[0];
 const xs=outer.map(p=>p[0]),ys=outer.map(p=>p[1]);
 return {rings,west:Math.min(...xs),east:Math.max(...xs),south:Math.min(...ys),north:Math.max(...ys)};
});
function inRing(ring,lon,lat){
 let inside=false;
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const a=ring[i],b=ring[j];
  if((a[1]>lat)!==(b[1]>lat)&&lon<(b[0]-a[0])*(lat-a[1])/(b[1]-a[1])+a[0])inside=!inside;
 }
 return inside;
}
const contains=(polygons,lon,lat)=>polygons.some(p=>lon>=p.west&&lon<=p.east&&lat>=p.south&&lat<=p.north&&inRing(p.rings[0],lon,lat)&&!p.rings.slice(1).some(r=>inRing(r,lon,lat)));
const landPolygons=prepared(land),oceanPolygons=prepared(ocean);
const anchors=physicalLabels.flatMap(label=>label.inset?[label,{...label,id:label.id+"-inset",point:label.inset}]:[label]);
const result=anchors.map(label=>({id:label.id,kind:label.kind,point:label.point,land:contains(landPolygons,...label.point),sea:contains(oceanPolygons,...label.point)}));
const lakeNames={'lake-van':'Lake Van','lake-urmia':'Lake Urmia'};
const lakeIssues=result.filter(item=>lakeNames[item.id]&&!contains(prepared({features:lakes.features.filter(f=>f.properties.name===lakeNames[item.id])}),...item.point));
const mismatches=result.filter(item=>item.id==='caspian-sea'?!contains(prepared(caspian),...item.point):item.kind==='sea'?!item.sea:item.kind==='lake'?item.sea:!item.land);
console.log(JSON.stringify({count:result.length,mismatches,lakeIssues,unclassified:result.filter(item=>item.land===item.sea)},null,2));
if(mismatches.length||lakeIssues.length||result.some(item=>item.land===item.sea))process.exitCode=1;
