import {reportedControl} from '../control-intelligence.js?v=world-main-merge-1';

// An outline can contain several game theaters. Its fill cannot show their
// individual controllers without inventing historical internal borders.
export function sharedOutlineTheaters(outlines,points){
 return [...new Set(outlines.features.flatMap(feature=>{
  const ids=feature.properties.regions||[];
  return ids.length>1?ids.filter(id=>points[id]):[];
 }))];
}

export function theaterControlBadge(state,viewer,id){
 const report=reportedControl(state,viewer,id);
 return {owner:report?.owner||null,year:report?.year??null,month:report?.month??null,own:!!report?.own};
}

// Match only exact shared segments of the model geometry. Nearby coastlines
// and schematic guides provide no evidence of a common political border.
export function boundaryGeometry(outlines){
 const segments=new Map();
 for(const {geometry,properties} of outlines.features){
  if(!properties.regions?.length)continue;
  const polygons=geometry.type==='Polygon'?[geometry.coordinates]:geometry.coordinates;
  for(const polygon of polygons)for(const ring of polygon)for(let i=1;i<ring.length;i++){
   const a=ring[i-1],b=ring[i];
   if(String(a)===String(b))continue;
   const key=[String(a),String(b)].sort().join('|');
   if(!segments.has(key))segments.set(key,{points:[a,b],ids:new Set()});
   segments.get(key).ids.add(properties.id);
  }
 }
 const groups=new Map();
 for(const {points,ids} of segments.values()){
  const neighbors=[...ids].sort(),key=neighbors.join('|');
  if(!groups.has(key))groups.set(key,{type:'Feature',properties:{id:key},geometry:{type:'MultiLineString',coordinates:[]}});
  const lines=groups.get(key).geometry.coordinates,last=lines.at(-1);
  if(last&&String(last.at(-1))===String(points[0]))last.push(points[1]);
  else lines.push(points);
 }
 return {type:'FeatureCollection',features:[...groups.values()]};
}

export function politicalBoundaries(state,viewer,outlines,edges){
 const owners=new Map(),mixed=[],occupied=[],unknown=[];
 for(const {properties:{id,regions}} of outlines.features){
  if(!regions?.length)continue;
  const active=state.regions.filter(r=>regions.includes(r.id));
  const reports=active.map(r=>reportedControl(state,viewer,r.id)?.owner);
  if(!reports.length||reports.some(x=>!x||x==='shared')){unknown.push(id);continue}
  if(new Set(reports).size>1){mixed.push(id);continue}
  owners.set(id,reports[0]);
  // A foreign title is not available from a control report alone.
  if(reports[0]===viewer&&active.every(r=>r.legalSovereign&&r.legalSovereign!==viewer))occupied.push(id);
 }
 const internal=[];
 for(const {properties:{id}} of edges.features){
  const sides=id.split('|');
  if(sides.length===2&&owners.has(sides[0])&&owners.get(sides[0])===owners.get(sides[1]))internal.push(id);
 }
 return {internal,mixed,occupied,unknown};
}

export function theaterFocus(id,outlines,guides){
 if(!id)return null;
 const shape=outlines.features.find(f=>f.properties.regions?.includes(id));
 if(shape)return {id:shape.properties.id,kind:shape.properties.regions.length===1?'single':'shared'};
 return guides.features.some(f=>f.properties.id===id)?{id,kind:'guide'}:null;
}

const none=['==',['get','id'],''];
const anyOf=ids=>ids.length?['in',['get','id'],['literal',ids]]:none;

export function installPoliticalLayers(map,edges){
 map.addSource('political-edges',{type:'geojson',data:edges});
 map.addLayer({id:'political-boundary',type:'line',source:'political-edges',layout:{visibility:'none'},
  paint:{'line-width':2.4,'line-color':'#f8e1ac','line-opacity':.94}},'province-outline');
 const pixels=new Uint8Array(8*8*4);
 for(let y=0;y<8;y++)for(let x=0;x<8;x++)if((x+y)%8<2)pixels.set([255,229,168,132],(y*8+x)*4);
 map.addImage('control-stripe',{width:8,height:8,data:pixels});
 map.addLayer({id:'divided-control',type:'fill',source:'historical',filter:none,paint:{'fill-pattern':'control-stripe','fill-opacity':.63}},'political-boundary');
 for(const kind of ['single','shared','guide']){
  const paint={'line-width':4,'line-color':'#fff1a9'};
  if(kind!=='single')paint['line-dasharray']=kind==='guide'?[1,2]:[5,2];
  map.addLayer({id:'focus-'+kind,type:'line',source:kind==='guide'?'contextAreas':'historical',filter:none,paint});
 }
}

export function paintPoliticalLayers(map,political,borders){
 if(!map.getLayer('political-boundary'))return;
 map.setLayoutProperty('political-boundary','visibility',political?'visible':'none');
 map.setLayoutProperty('province-outline','visibility',political?'none':'visible');
 map.setFilter('divided-control',political?anyOf([...borders.mixed,...borders.occupied]):none);
 if(!political)return;
 map.setPaintProperty('political-boundary','line-width',['case',anyOf(borders.internal),.85,2.4]);
 map.setPaintProperty('political-boundary','line-color',['case',anyOf(borders.internal),'#c5bc9f','#f8e1ac']);
}

export function paintTheaterFocus(map,focus){
 if(!map.getLayer('focus-single'))return;
 for(const kind of ['single','shared','guide'])map.setFilter('focus-'+kind,focus?.kind===kind?['==',['get','id'],focus.id]:none);
}
