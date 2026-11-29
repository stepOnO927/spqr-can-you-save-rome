import {COMPONENTS} from '../legion-designer.js?v=world-main-merge-1';

// A formation is a saved snapshot. Show only its recorded components, using
// the same names as the legion designer instead of exposing internal IDs.
export function armyCompositionText(unit,lang='en'){
 const formation=unit?.formation;
 const groups=formation?.main||formation?.support
  ?[formation.main,formation.support]
  :[formation?.comp||unit?.composition];
 const counts=new Map();
 for(const group of groups)for(const [id,count] of Object.entries(group||{})){
  if(!COMPONENTS[id]||!Number.isInteger(count)||count<=0)continue;
  counts.set(id,(counts.get(id)||0)+count);
 }
 const index=lang==='zh'?1:0;
 const listed=[...counts].map(([id,count])=>`${COMPONENTS[id].name[index]} ×${count}`);
 if(Number.isInteger(unit?.mounted)&&unit.mounted>0){
  const men=Number.isInteger(unit.men)?Math.max(0,Math.min(unit.mounted,unit.men)):unit.mounted;
  if(men)listed.push(`${lang==='zh'?'骑乘侦察兵':'Mounted scouts'} ${men.toLocaleString()}`);
 }
 return listed.join(' · ');
}
