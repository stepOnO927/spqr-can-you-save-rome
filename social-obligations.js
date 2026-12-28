const key=(first,second)=>[first,second].sort().join(':');

// A missed promise is a personal fact even if the two people never met.
// It remains private until ordinary contact and reporting rules reveal it.
export function personalGrievance(state,holderId,otherId){
 const value=state.world.personalRelations[key(holderId,otherId)]?.grievancesBy?.[holderId];
 return Number.isFinite(value)?Math.max(0,Math.min(100,value)):0;
}

export function recordBrokenVisit(state,hostId,guestId){
 const id=key(hostId,guestId),bond=state.world.personalRelations[id]||{};
 bond.grievancesBy||={};
 bond.grievancesBy[hostId]=Math.min(100,personalGrievance(state,hostId,guestId)+8);
 bond.lastYear=state.year;bond.lastMonth=state.month;
 state.world.personalRelations[id]=bond;
 return bond;
}

export function reconcileVisit(state,hostId,guestId){
 const bond=state.world.personalRelations[key(hostId,guestId)];
 if(bond?.grievancesBy?.[hostId])bond.grievancesBy[hostId]=Math.max(0,personalGrievance(state,hostId,guestId)-2);
 return bond;
}
