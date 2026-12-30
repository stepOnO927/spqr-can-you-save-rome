const key=(first,second)=>[first,second].sort().join(':');

// The host retains the dated acceptance, even when a later report is stale.
// Never query a foreign person's current location to populate an audience menu.
export function recordedRefuge(state,host,home,claimant){
 const now=state.year*12+state.month;
 return state.world?.dynasties?.asylumRequests?.find(x=>
  x.status==='accepted'&&x.claimant===claimant&&x.host===host&&x.reportedFaction===home&&
  Number.isSafeInteger(x.resolvedYear)&&Number.isInteger(x.resolvedMonth)&&x.resolvedMonth>=1&&
  x.resolvedMonth<=12&&x.resolvedYear*12+x.resolvedMonth<=now);
}

export function refugeAudienceNote(state,home,claimant,zh){
 const r=recordedRefuge(state,state.player,home,claimant);
 if(!r)return '';
 const place=state.regions.find(x=>x.id===r.reception)?.name?.[zh?1:0];
 const signer=r.signerName?.[zh?1:0];
 const items=[zh?'庇护期间的私人会面，不增加两国关系':'Private audience under asylum, no gain in state relations'];
 if(place)items.push((zh?'接待地为':'Received in ')+place);
 if(signer)items.push((zh?'庇护信签署人是':'Signed by ')+signer);
 return ' · '+items.join(' · ');
}

// A personal favor belongs to the signer alone, never a successor or a
// court. It can change a marginal refusal, never silence or eligibility.
export function refugeFavor(state,request,person){
 if(!request?.signer||request.signer!==person||!request.reception||
    !state.regions.some(r=>r.id===request.reception)||
    !Number.isSafeInteger(request.year)||!Number.isInteger(request.month)||
    request.month<1||request.month>12)return 0;
 const arrival=request.resolvedYear*12+request.resolvedMonth;
 const age=state.year*12+state.month-arrival;
 return arrival-request.year*12-request.month===3&&age>=0&&age<36 ? .08 : 0;
}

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
