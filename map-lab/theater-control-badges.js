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
