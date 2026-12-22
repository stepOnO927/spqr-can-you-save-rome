// A departing coordinator must not leave an active league without someone
// able to receive letters and convene a vote. The senior remaining member
// acts only until the charter's ordinary majority ballot confirms a leader.
export function appointActingCoordinator(state,league){
 const members=league.parties||league.members;
 if(league.status!=='active'||!Array.isArray(members)||members.length<3)return false;
 league.leader=members[0];
 league.actingLeader=true;
 league.actingSince={year:state.year,month:state.month};
 return true;
}

export function repairLeagueCoordinator(state,league){
 const members=league.parties||league.members;
 if(league.status==='active'&&Array.isArray(members)&&members.length>=3&&!members.includes(league.leader))appointActingCoordinator(state,league);
}

export function confirmLeagueCoordinator(league,member){
 league.leader=member;
 delete league.actingLeader;
 delete league.actingSince;
}
