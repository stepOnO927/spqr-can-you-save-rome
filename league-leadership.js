// A departing coordinator must not leave an active league without someone
// able to receive letters and convene a vote. The senior remaining member
// acts only until the charter's ordinary majority ballot confirms a leader.
export function appointActingCoordinator(state,league){
 if(league.status!=='active'||league.parties.length<3)return false;
 league.leader=league.parties[0];
 league.actingLeader=true;
 league.actingSince={year:state.year,month:state.month};
 return true;
}

export function repairLeagueCoordinator(state,league){
 if(league.status==='active'&&league.parties.length>=3&&!league.parties.includes(league.leader))appointActingCoordinator(state,league);
}

export function confirmLeagueCoordinator(league,member){
 league.leader=member;
 delete league.actingLeader;
 delete league.actingSince;
}
