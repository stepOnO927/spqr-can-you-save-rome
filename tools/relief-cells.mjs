import polygonClipping from 'polygon-clipping';
import {sharedEdges} from '../map-lab/control-borders.js';
import {GRAND_SITES} from '../grand-map-data.js';
import {terrainCatchment} from './terrain-catchment.mjs';

const xScale=Math.cos(42*Math.PI/180);
export function limitStandaloneCells(features){
 const contacts=sharedEdges(features);
 for(const feature of features){
  const {id,source}=feature.properties;
  if(source!=='GSHHG modern land + approximate settlement catchment')continue;
  const site=GRAND_SITES.find(s=>s.id===id);
  const radius=site.macro==='hispaniaS'?1.05:site.macro==='illyricum'?.85:.65;
  const ring=terrainCatchment(site,radius,xScale,true);
  const step=2*Math.PI/ring.length;
  const local=([x,y])=>[(x-site.lon)*xScale,y-site.lat];
  // Blend the radius with the terrain reach to retain the strategic scale.
  const lengths=ring.map(p=>.55*radius+.45*Math.hypot(...local(p)));
  // Keep existing contacts between neighbors. Taper the constraint over
  // nearby bearings so the preserved border does not end in a narrow spike.
  for(const edge of contacts.filter(e=>e.id===id||e.other===id)){
   const [[x,y],[u,v]]=edge.points.map(local);
   const n=Math.ceil(Math.hypot(u-x,v-y)/.003);
   for(let j=0;j<=n;j++){
    const a=x+(u-x)*j/n,b=y+(v-y)*j/n;
    const at=Math.atan2(b,a)/step,dist=Math.hypot(a,b);
    for(let i=Math.floor(at)-12;i<=Math.ceil(at)+12;i++){
     const k=(i+ring.length)%ring.length;
     const floor=dist+.006-radius*.045*Math.max(0,Math.abs(i-at)-1);
     lengths[k]=Math.max(lengths[k],floor);
    }
   }
  }
  const mask=lengths.map((d,i)=>[site.lon+Math.cos(i*step)*d/xScale,site.lat+Math.sin(i*step)*d]);
  // Only trim the polygon holding the settlement. Offshore parts should
  // not disappear because a ray from the city crosses a coastal ridge.
  const parts=feature.geometry.coordinates;
  const contains=ring=>{
   let inside=false;
   for(let i=1;i<ring.length;i++){
    const [x,y]=local(ring[i-1]),[u,v]=local(ring[i]);
    if((y>0)!==(v>0)&&x-y*(u-x)/(v-y)>0)inside=!inside;
   }
   return inside;
  };
  const index=parts.findIndex(([outer,...holes])=>contains(outer)&&!holes.some(contains));
  if(index<0)throw Error('No site polygon for '+id);
  const clipped=polygonClipping.intersection([parts[index]],[mask]);
  if(clipped.length!==1||!contains(clipped[0][0])||clipped[0].slice(1).some(contains))throw Error('Lost or disconnected '+id);
  parts.splice(index,1,...clipped);
  feature.properties.source+='; Mapzen Terrarium relative relief';
 }
 const key=e=>[e.id,e.other].sort().join('/');
 const retained=new Set(sharedEdges(features).map(key));
 for(const edge of contacts)if(!retained.has(key(edge)))throw Error('Lost shared frontier '+key(edge));
}
