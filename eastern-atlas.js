import outlines from './eastern-outlines.js';
import {contains} from './geo-contains.js';
import {REGIONS} from './data.js?v=world-main-merge-1';
import {MARCH_POINTS} from './march-geography.js';

// Spatial intersections with fixed seats only. Never use campaign ownership,
// military access, sightings or randomized settlement data to build this index.
const anchors=new Map(outlines.features.map(f=>[f.properties.id,
 REGIONS.filter(r=>MARCH_POINTS[r.id]&&contains(f,...MARCH_POINTS[r.id])).map(({id,name})=>({id,name}))
]));
export function referenceChoices(id,regions){
 const enabled=new Set(regions.map(r=>r.id));
 return (anchors.get(id)||[]).filter(r=>enabled.has(r.id));
}
export function referencesFor(regions){
 return {type:'FeatureCollection',features:outlines.features.filter(f=>referenceChoices(f.properties.id,regions).length)};
}
export function referenceAt(regions,lng,lat){
 const x=((lng+180)%360+360)%360-180;
 return referencesFor(regions).features.find(f=>contains(f,x,lat))?.properties.id;
}
export function referenceForTheater(id){
 return outlines.features.find(f=>anchors.get(f.properties.id).some(r=>r.id===id))?.properties.id;
}
export function referenceLabel(id,zh){
 const name=id==='han-49'?(zh?'西汉':'Han Dynasty'):(zh?'月氏':'Yuezhi');
 return name+(zh?' · 约公元前49年 · 历史参考':' · c. 49 BCE · Historical reference');
}
export function referenceNote(zh){
 return zh?'Cliopatria 复原的大致范围。下列战区的据点位于轮廓内，绿洲政权仍各自运作。轮廓不界定地方疆界、当前控制权或通行权。选择战区仅供查看。':
 'Approximate extent from Cliopatria. The listed seats lie inside this outline. Oasis courts remain distinct. Local borders, current control and passage rights cannot be inferred. Choose a theater to inspect it.';
}
export function appendChoices(root,id,regions,zh,visit){
 for(const place of referenceChoices(id,regions)){
  const button=document.createElement('button');
  button.type='button';button.dataset.easternChoice=place.id;
  button.textContent=place.name[zh?1:0];
  button.onclick=()=>visit(place.id);
  root.append(button);
 }
}
