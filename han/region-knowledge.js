// An army sighting identifies control and forces, not a foreign treasury,
// census, depot capacity, tax roll or the state of a distant siege.
export function regionFactsForViewer(s,region){
 const own=s.player===undefined||region.owner===s.player;
 return {
  own,
  population:own?region.pop:null,
  supply:own?region.supply:null,
  tax:own?region.tax:null,
  fort:own?region.fort:null,
  siege:own?!!region.siege:false,
  disaster:own?!!region.disaster:false
 };
}
