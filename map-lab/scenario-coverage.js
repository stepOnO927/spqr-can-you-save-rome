import {referencesFor,referenceLabel,referenceForTheater} from '../eastern-atlas.js';
import land from '../land.js?v=world-main-merge-1';
import {REGIONS} from '../data.js?v=world-main-merge-1';
import {contextAreas} from '../context-areas.js';
import {MARCH_POINTS} from '../march-geography.js';
import {territoryIndex} from './territory-interaction.js';

// The directory uses public names and the same bindings as a map click.
// Do not serialize live campaign records into either the directory or the tiles.
const bindings=territoryIndex();
const styles={
 single:['#63c8b1','One theater','单一战区'],
 shared:['#75a9ec','Shared outline','共用轮廓'],
 guide:['#ffda83','Campaign district','推定战区'],
 inactive:['#da9fd8','Outside this scenario','本局未开放']
};
export function scenarioDirectory(regions){
 const active=new Set(regions.map(r=>r.id)),rows=[];
 for(const {id,name} of REGIONS){
  const guide=contextAreas.features.find(f=>f.properties.id===id);
  const entry=[...bindings].find(([key,ids])=>key.startsWith('control:')&&ids.includes(id));
  if(!guide&&!entry)continue;
  const kind=!active.has(id)?'inactive':guide?'guide':entry[1].length>1?'shared':'single';
  const row={id,name,kind,point:MARCH_POINTS[id]};
  if(guide){
   const pts=guide.geometry.coordinates.flat(2);
   const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
   row.bounds=[[Math.min(...xs),Math.min(...ys)],[Math.max(...xs),Math.max(...ys)]];
   row.evidence=guide.properties;
  }else row.outline=entry[0].slice('control:'.length);
  rows.push(row);
 }
 return rows;
}

const layers=['scope-land','scope-outlines','scope-guides','scope-inactive','scope-edge'];
export function installScope(map){
 if(!map.getSource?.('scope-land'))map.addSource('scope-land',{type:'geojson',data:land});
 map.addSource('scope-all-guides',{type:'geojson',data:contextAreas});
 const add=(id,source,paint,filter)=>map.addLayer({
  id,source,type:id==='scope-edge'?'line':'fill',layout:{visibility:'none'},paint,...(filter?{filter}:{})
 },'province-outline');
 add('scope-land','scope-land',{'fill-color':'#121c27','fill-opacity':.68});
 const shared=[...bindings].filter(([key,ids])=>key.startsWith('control:')&&ids.length>1).map(([key])=>key.slice('control:'.length));
 add('scope-outlines','historical',{'fill-color':['case',['in',['get','id'],['literal',shared]],styles.shared[0],styles.single[0]],'fill-opacity':.68},['!=',['get','id'],'roman-extent']);
 add('scope-guides','contextAreas',{'fill-color':styles.guide[0],'fill-opacity':.56});
 add('scope-inactive','scope-all-guides',{'fill-color':styles.inactive[0],'fill-opacity':.25});
 add('scope-edge','scope-all-guides',{'line-color':styles.inactive[0],'line-width':2.5,'line-dasharray':[1,2]});
}

export function paintScope(map,enabled,regions){
 if(!map.getLayer('scope-land'))return;
 if(enabled){
  const inactive=scenarioDirectory(regions).filter(r=>r.kind==='inactive'&&r.evidence).map(r=>r.id);
  const filter=inactive.length?['in',['get','id'],['literal',inactive]]:['==',['get','id'],''];
  for(const id of ['scope-inactive','scope-edge'])map.setFilter(id,filter);
 }
 for(const id of layers)map.setLayoutProperty(id,'visibility',enabled?'visible':'none');
}

export function renderScope(regions,zh,visit){
 const rows=scenarioDirectory(regions),root=document.querySelector('#map-mode-details');
 const title=zh?'查看战区':'Inspect a theater';
 const select=document.createElement('select');
 select.id='scope-directory';
 select.setAttribute('aria-label',title);
 select.add(new Option(title,''));
 const key=document.querySelector('.legend');
 key.replaceChildren();
 for(const [kind,[color,en,cn]] of Object.entries(styles)){
  const group=rows.filter(r=>r.kind===kind);
  if(!group.length)continue;
  const label=(zh?cn:en)+' · '+group.length;
  const tag=document.createElement('span'),chip=document.createElement('b');
  chip.className='swatch';chip.style.background=color;tag.append(chip,label);key.append(tag);
  const options=document.createElement('optgroup');options.label=label;
  for(const {id,name} of group)options.append(new Option(name[zh?1:0],id));
  select.append(options);
 }
 const count=rows.filter(r=>r.kind!=='inactive').length;
 document.querySelector('.legend-title').textContent=zh?'可查看战区 · '+count:'ACTIVE THEATERS · '+count;
 document.querySelector('#map-mode-note').textContent=zh?
  '暗色陆地尚无可选战区。金色虚线为推定战区界线，紫色点线为其他剧本。数字按战区统计。查看不会下令或探明控制方。':
  'Dark land has no selectable theater. Gold dashes mark reconstructed campaign districts. Lilac dots mark other scenarios. Counts are theaters. Viewing gives no orders or new intelligence.';
 if(referencesFor(regions).features.length)document.querySelector('#map-mode-note').textContent+=zh?
  ' 青色点线可点选，显示历史大致范围，不能据此判断控制权。':
  ' Select a teal dotted outline to inspect a historical extent. It gives no claim to control.';
 const note=document.createElement('div');note.id='scope-evidence';
 root.replaceChildren(select,note);
 select.onchange=()=>{
  const row=rows.find(r=>r.id===select.value);
  if(row)visit(row);
  else note.replaceChildren();
 };
 return id=>{
  const row=rows.find(r=>r.id===id);
  select.value=row?.id||'';
  note.replaceChildren();
  if(!row?.evidence)return;
  const p=row.evidence,link=document.createElement('a');
  link.href=p.url;link.target='_blank';link.rel='noopener noreferrer';
  link.textContent=p.source;
  note.append(row.name[zh?1:0]+' · '+(zh?p.zh:p.en),document.createElement('br'),p.places,document.createElement('br'),link);
  const context=referenceForTheater(id);
  if(context&&row.kind!=='inactive')note.append(document.createElement('br'),referenceLabel(context,zh)+' · Cliopatria');
 };
}
