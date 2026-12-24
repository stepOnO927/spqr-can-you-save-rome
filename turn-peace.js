// Peace ratified during monthly resolution must survive the other AI phases
// of that same resolution. Outside it the ordinary diplomatic rules apply.
// This is transient turn context, never an additional treaty or save field.
const resolving=new WeakMap();
const pair=(a,b)=>[a,b].sort().join(':');
export function resolveWithPeaceRecords(state,advance){
 if(resolving.has(state))return advance();
 resolving.set(state,new Set());
 try{return advance()}finally{resolving.delete(state)}
}
export function notePeace(state,a,b){
 resolving.get(state)?.add(pair(a,b));
}
export function justSettled(state,a,b){
 return resolving.get(state)?.has(pair(a,b))??false;
}
