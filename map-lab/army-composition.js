import {COMPONENTS} from '../legion-designer.js?v=faces-name-disagreement-1';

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
 return [...counts].map(([id,count])=>`${COMPONENTS[id].name[index]} ×${count}`).join(' · ');
}
