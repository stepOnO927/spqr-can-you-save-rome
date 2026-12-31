// Equal-area weighting of longitude spans on a sphere. This measures the
// supplied shapes only. Guides and display-only outlines cannot add land.
import {territoryChoices,territoryIndex} from '../map-lab/territory-interaction.js';

const rad=Math.PI/180;
function polygons(geometry){
 if(geometry?.type==='Polygon')return [geometry.coordinates];
 if(geometry?.type==='MultiPolygon')return geometry.coordinates;
 return [];
}
function validRing(ring){
 if(!Array.isArray(ring)||ring.length<4||!ring.every(p=>Array.isArray(p)&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&Math.abs(p[0])<=180&&Math.abs(p[1])<=90))return false;
 const [x,y]=ring[0],last=ring.at(-1);
 return x===last[0]&&y===last[1]&&ring.some(([u,v],i)=>i&&Math.abs(u-ring[i-1][0])<180&&(u-x)*(ring[i-1][1]-y)!==(v-y)*(ring[i-1][0]-x));
}
function validGeometry(parts){
 return Array.isArray(parts)&&parts.length>0&&parts.every(p=>Array.isArray(p)&&p.length&&p.every(validRing));
}
function rowCrossings(parts,y){
 const spans=[];
 for(const polygon of parts){
  const cuts=[];
  for(const ring of polygon)for(let i=1;i<ring.length;i++){
   const [x0,y0]=ring[i-1],[x1,y1]=ring[i];
   if((y0>y)!==(y1>y))cuts.push(x0+(x1-x0)*(y-y0)/(y1-y0));
  }
  cuts.sort((a,b)=>a-b);
  for(let i=0;i<cuts.length;i+=2)if(cuts[i+1]>cuts[i])spans.push([cuts[i],cuts[i+1]]);
 }
 return spans;
}

export function measureCoverage(regions,outlines,guides,step=.02){
 if(!Number.isFinite(step)||step<=0||step>1)throw Error('Invalid latitude step');
 const index=territoryIndex(outlines,guides),labels=new Set(),invalidGeometry=[],duplicates=[],unassigned=[],nonPlayable=[],missingHandlers=[],shapes=[],points={};
 const ids=new Set();
 for(const [layer,source] of [['control',outlines],['context-hit',guides]])for(const feature of source.features){
  const {id}=feature.properties;
  if(!id||ids.has(id))duplicates.push(id);
  ids.add(id);
  const parts=polygons(feature.geometry);
  if(!validGeometry(parts)){invalidGeometry.push(id);continue}
  if(layer==='control'&&id==='roman-extent'){nonPlayable.push(id);continue}
  const targets=territoryChoices([{layer:{id:layer},properties:{id}}],regions,index);
  if(!targets.length){
   missingHandlers.push(id);
   if(layer==='control')unassigned.push(id);
  }
  for(const target of targets)labels.add(target);
  const ys=parts.flat(2).map(p=>p[1]);
  shapes.push({id,parts,layer,targets,min:Math.min(...ys),max:Math.max(...ys)});
 }
 const overlap=new Map(),samples=new Map();
 let total=0,covered=0;
 const south=Math.floor(Math.min(...shapes.map(s=>s.min))/step),north=Math.ceil(Math.max(...shapes.map(s=>s.max))/step);
 for(let k=south;k<north;k++){
  const y=(k+.5)*step,events=[];
  for(const shape of shapes){
   if(y<=shape.min||y>=shape.max)continue;
   for(const [lo,hi] of rowCrossings(shape.parts,y)){
    events.push([lo,1,shape],[hi,-1,shape]);
   }
  }
  events.sort((a,b)=>a[0]-b[0]);
  const active=new Map();
  let start;
  for(const [end,delta,shape] of events){
   if(active.size&&end>start){
    const all=[...active.keys()],land=all.filter(s=>s.layer==='control');
    const area=(end-start)*rad*6371.0088**2*(Math.sin((k+1)*step*rad)-Math.sin(k*step*rad));
    if(land.length){
     total+=area;
     if(land.some(s=>s.targets.length))covered+=area;
    }
    if(all.length>1){
     const key=all.map(s=>s.id).sort().join(' + ');
     overlap.set(key,(overlap.get(key)||0)+area);
    }
    if(all.length===1){
     const id=all[0].id;
     if((samples.get(id)||0)<end-start){
      samples.set(id,end-start);
      points[id]=[+((end+start)/2).toFixed(5),+y.toFixed(5)];
     }
    }
   }
   const count=(active.get(shape)||0)+delta;
   if(count)active.set(shape,count);else active.delete(shape);
   start=end;
  }
 }
 return {
  invalidGeometry,duplicateFeatureIds:duplicates,unassigned,nonPlayable,missingHandlers,
  territoriesMissingHitTarget:regions.filter(r=>!labels.has(r.id)).map(r=>r.id),
  noDistinctSample:shapes.filter(s=>!points[s.id]).map(s=>s.id),
  latitudeStepDegrees:step,modeledOutlineUnionKm2:Math.round(total),interactiveOutlineUnionKm2:Math.round(covered),
  percentOfModeledOutlinesWithTarget:total?+(100*covered/total).toFixed(5):null,
  percentOfAllIntendedLand:null,
  scope:'Spherical scanline estimate of supplied playable outlines. Physical land is compared separately. The intended playable frontier has no independent boundary. Display guides and Roman reference excluded from area.',
  overlapKm2:Object.fromEntries([...overlap].map(([key,value])=>[key,+value.toFixed(3)])),
  sampleLocations:points
 };
}

// Compare the independent physical land layer with active game geometry.
// Partition each strip into mutually exclusive classes. A reference, guide,
// or inactive theater can explain a click but cannot count as controlled land.
export function auditLandWindows(regions,outlines,guides,land,windows,step=.02,references={features:[]}){
 if(!Number.isFinite(step)||step<.001||step>1)throw Error('Invalid scan step');
 const ids=new Set(regions.map(r=>r.id));
 const layers=[];
 function include(feature,key){
  const parts=polygons(feature.geometry);
  if(!validGeometry(parts))throw Error('Malformed geography '+(feature.properties?.id||key));
  const ys=parts.flat(2).map(p=>p[1]);
  layers.push({key,parts,min:Math.min(...ys),max:Math.max(...ys)});
 }
 for(const f of land.features)include(f,'land');
 const seen=new Set();
 for(const f of references.features){
  const id=f.properties?.id;
  if(!id||seen.has(id))throw Error('Invalid or repeated reference '+id);
  seen.add(id);include(f,'east');
 }
 for(const f of outlines.features){
  if(f.properties.id==='roman-extent')include(f,'reference');
  else if(f.properties.regions?.some(id=>ids.has(id)))include(f,'playable');
 }
 for(const f of guides.features)if(['schematic','operational'].includes(f.properties.kind))include(f,!ids.has(f.properties.id)?'inactive':f.properties.kind==='operational'?'district':'guide');
 return windows.map(({id,bounds})=>{
  const [west,south,east,north]=bounds;
  if(!(west>=-180&&west<east&&east<=180&&south>=-90&&south<north&&north<=90))throw Error('Invalid inspection window');
  const area={land:0,playable:0,guide:0,inactive:0,reference:0,unmodeled:0};
  let gapSample=null,widest=0,easternContext=0,districtLand=0;
  for(let row=0;south+row*step<north;row++){
   const lo=south+row*step,hi=Math.min(north,south+(row+1)*step),y=(lo+hi)/2;
   const weight=rad*6371.0088**2*(Math.sin(hi*rad)-Math.sin(lo*rad));
   const events=[];
   for(const layer of layers){
    if(y<=layer.min||y>=layer.max)continue;
    for(const [a,b] of rowCrossings(layer.parts,y)){
     if(a<east&&b>west)events.push([Math.max(a,west),layer.key,1],[Math.min(b,east),layer.key,-1]);
    }
   }
   events.sort((a,b)=>a[0]-b[0]);
   const active={};
   let start=west;
   for(const [x,key,delta] of events){
    if(active.land&&x>start){
     const category=active.playable?'playable':(active.guide||active.district)?'guide':active.inactive?'inactive':(active.reference||active.east)?'reference':'unmodeled';
     if(category==='guide'&&active.district)districtLand+=(x-start)*weight;
     if(category==='reference'&&active.east)easternContext+=(x-start)*weight;
     area.land+=(x-start)*weight;
     area[category]+=(x-start)*weight;
     if(category==='unmodeled'&&x-start>widest){
      gapSample=[+((start+x)/2).toFixed(5),+y.toFixed(5)];widest=x-start;
     }
    }
    active[key]=(active[key]||0)+delta;
    start=x;
   }
  }
  const km2=Object.fromEntries(Object.entries(area).map(([key,value])=>[key,Math.round(value)]));
  // The guide bucket is separate from historical area in older reports.
  // Count an operational footprint only where it intersects modeled land.
  const selectable=area.playable+districtLand;
  return {id,bounds,latitudeStepDegrees:step,km2,operationalDistrictKm2:Math.round(districtLand),selectableLandKm2:Math.round(selectable),percentOfWindowLandSelectable:area.land?+(100*selectable/area.land).toFixed(4):null,easternContextKm2WithinReference:Math.round(easternContext),percentOfWindowLandInPlayableOutlines:area.land?+(100*area.playable/area.land).toFixed(4):null,gapSample};
 });
}
