import historical from '../historical-territories.js?v=world-main-merge-1';
import {contextAreas} from '../context-areas.js';

// Use the source registry, not tile properties. MapLibre may stringify arrays,
// split polygons across tiles, and return several overlapping features.
export const territoryLayers = ['control','context-hit'];
export function territoryIndex(outlines=historical,guides=contextAreas){
 const bindings=new Map();
 for(const {properties:p} of outlines.features){
  if(p.id!=='roman-extent'&&Array.isArray(p.regions)&&p.regions.length)
   bindings.set('control:'+p.id,p.regions);
 }
 for(const {properties:p} of guides.features){
  if(p.kind==='operational')bindings.set('context-hit:'+p.id,[p.id]);
 }
 return bindings;
}
const defaults=territoryIndex();
export function territoryChoices(hits,regions,index=defaults){
 const available=new Set(regions.map(r=>r.id)),choices=new Set();
 for(const hit of hits){
  const key=hit.layer.id+':'+hit.properties.id;
  for(const id of index.get(key)||[])if(available.has(id))choices.add(id);
 }
 return [...choices];
}
export function scenarioGuides(regions){
 const ids=new Set(regions.map(region=>region.id));
 return {type:'FeatureCollection',features:contextAreas.features.filter(f=>ids.has(f.properties.id))};
}
export function installGuides(map,regions){
 map.addSource('contextAreas',{type:'geojson',data:scenarioGuides(regions)});
 // The separate hit layer keeps the same controls across map modes.
 map.addLayer({id:'context-hit',source:'contextAreas',type:'fill',
  paint:{'fill-color':'#000000','fill-opacity':0}},'control');
 map.addLayer({id:'district-control',source:'contextAreas',type:'fill',
  paint:{'fill-color':'#777b76','fill-opacity':.43}},'context-hit');
 map.addLayer({id:'guide-theme',source:'contextAreas',type:'line',
  paint:{'line-color':'#777b76','line-width':4}});
 map.addLayer({id:'context-envelopes',source:'contextAreas',type:'line',
  paint:{'line-color':'#ffe7ab','line-dasharray':[3,3],'line-width':2,'line-opacity':.85}});
}
