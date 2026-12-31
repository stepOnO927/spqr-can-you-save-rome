// These historical ties are named in the character catalogue. Shared house
// labels and matching surnames alone do not establish a personal relationship.
const attestedPairs=new Set([
 'arsinoe:cleopatra','cleopatra:ptolemy','arsinoe:ptolemy','orodes:pacorus'
]);

export function closeKin(state,firstId,secondId){
 if(!firstId||!secondId||firstId===secondId)return false;
 const first=state.world.characters[firstId],second=state.world.characters[secondId];
 if(!first||!second)return false;
 if(attestedPairs.has([firstId,secondId].sort().join(':')))return true;
 if(first.spouse===secondId||second.spouse===firstId)return true;
 const parentsOf=person=>[...(person.parents||[]),...(person.adoptiveParents||[])];
 const firstParents=parentsOf(first),secondParents=parentsOf(second);
 return firstParents.includes(secondId)||secondParents.includes(firstId)||
  (firstParents.length>0&&firstParents.some(id=>secondParents.includes(id)))||
  (first.children||[]).includes(secondId)||(second.children||[]).includes(firstId);
}
