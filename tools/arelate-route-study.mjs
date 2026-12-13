// Inspect a schematic Arles/Fos waterway and its open-sea legs against the
// same modern GSHHG land mask used by the playable atlas.
import land from '../mediterranean-land.js';
import {grandRouteCoordinates} from '../grand-map-data.js';

const rings=land.features.flatMap(feature=>feature.geometry.type==='Polygon'?[feature.geometry.coordinates[0]]:feature.geometry.coordinates.map(polygon=>polygon[0])).map(points=>({points,bounds:[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))]}));
function onLand(x,y){for(const {points,bounds} of rings){if(x<bounds[0]||x>bounds[2]||y<bounds[1]||y>bounds[3])continue;let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[i],b=points[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside}if(inside)return true}return false}
const path=grandRouteCoordinates('t046','t060');
const segments=[];let total=0;
for(let i=0;i<path.length-1;i++){
 const a=path[i],b=path[i+1],km=Math.hypot((b[0]-a[0])*Math.cos((a[1]+b[1])/2*Math.PI/180),b[1]-a[1])*111.2,steps=Math.max(1,Math.ceil(km/1)),inland=[...Array(steps)].reduce((sum,_,j)=>{const t=(j+.5)/steps;return sum+(onLand(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t)?km/steps:0)},0);
 segments.push({index:i,from:a,to:b,km:Number(km.toFixed(1)),inlandKm:Number(inland.toFixed(1))});total+=km;
}
console.log(JSON.stringify({totalKm:Math.round(total),segments},null,2));
