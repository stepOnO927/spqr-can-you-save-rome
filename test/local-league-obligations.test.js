import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,upgradeSave} from '../engine.js';
import {configureStartingDifficulty} from '../difficulty.js';
import {startLocalCampaign} from '../local-campaign.js';
import {recordLocalDiscovery} from '../local-discovery.js';
import {proposeLocalLeague,advanceLocalLeagueOffers,advanceLocalLeagues,localLeagueEntity} from '../local-leagues.js';
import {proposeLocalLeagueMotion,voteLocalLeagueMotion,advanceLocalLeagueMotions,proposeLocalLeagueMotionsAI} from '../local-league-governance.js';
import {validPlayableCampaign} from '../local-campaign-save.js';

function next(state,fn){state.month++;if(state.month>12){state.month=1;state.year++}fn(state)}
function leagueState(){
 const state=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:6});
 startLocalCampaign(state,'generated:anatolia');state.seed=1;
 for(const id of ['commagene','chalcis']){recordLocalDiscovery(state,state.player,id,3,'council_contact');state.relations[[state.player,id].sort().join(':')]=80}
 assert.equal(proposeLocalLeague(state,state.player,['commagene','chalcis']).ok,true);
 for(let i=0;i<4;i++)next(state,advanceLocalLeagueOffers);
 return state;
}

test('a two-thirds amendment changes the real quarterly charge and persists through a save',()=>{
 const state=leagueState(),league=state.world.localLeagues[0];
 assert.equal(proposeLocalLeagueMotion(state,league.id,state.player,'dues',state.player,{dues:0}).ok,true);
 next(state,s=>{assert.equal(voteLocalLeagueMotion(s,s.world.localLeagueMotions[0].id,'commagene','yes').ok,true);advanceLocalLeagueMotions(s)});
 next(state,advanceLocalLeagueMotions);next(state,advanceLocalLeagueMotions);
 assert.equal(league.charter.quarterlyDues,0);
 const oldReserve=league.reserve,oldTreasury=state.factions[state.player].treasury;
 next(state,advanceLocalLeagues);
 assert.equal(state.month,9);assert.equal(league.reserve,oldReserve);assert.equal(state.factions[state.player].treasury,oldTreasury);
 assert.equal(proposeLocalLeagueMotion(state,league.id,state.player,'dues',state.player,{dues:2}).ok,true);
 for(let i=0;i<3;i++)next(state,advanceLocalLeagueMotions);
 assert.equal(league.charter.quarterlyDues,2);
 const before=state.factions[state.player].treasury,reserve=league.reserve;
 advanceLocalLeagues(state);
 assert.equal(state.factions[state.player].treasury,before-2);assert.equal(league.reserve,reserve+6);
 assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))),true);
 const corrupt=structuredClone(state);corrupt.world.localLeagueMotions[1].dues=9;assert.equal(validPlayableCampaign(corrupt),false);
});

test('a cash-poor AI member may propose relief but cannot invent a charge outside the charter range',()=>{
 const state=leagueState(),league=state.world.localLeagues[0];
 league.charter.quarterlyDues=2;localLeagueEntity(state,'commagene').treasury=7;state.month=10;
 proposeLocalLeagueMotionsAI(state);
 assert.equal(state.world.localLeagueMotions[0].kind,'dues');
 assert.equal(state.world.localLeagueMotions[0].dues,1);
 assert.equal(state.world.localLeagueMotions[0].sponsor,'commagene');
 assert.equal(proposeLocalLeagueMotion(state,league.id,state.player,'dues',state.player,{dues:3}).ok,false);
});

test('AI members lower dues after the shared reserve is funded, with a real vote and save',()=>{
 const state=leagueState(),league=state.world.localLeagues[0];
 league.reserve=24;state.month=10;
 const sponsor=localLeagueEntity(state,'commagene'),before=sponsor.treasury;
 proposeLocalLeagueMotionsAI(state);
 const motion=state.world.localLeagueMotions[0];
 assert.equal(motion.kind,'dues');assert.equal(motion.dues,0);
 assert.equal(motion.sponsor,sponsor.id);assert.equal(sponsor.treasury,before-2);
 for(let i=0;i<3;i++)next(state,s=>advanceLocalLeagueMotions(s));
 assert.equal(motion.status,'passed');assert.equal(league.charter.quarterlyDues,0);
 const reserve=league.reserve,memberTreasury=sponsor.treasury;
 state.month=3;advanceLocalLeagues(state);
 assert.equal(league.reserve,reserve);assert.equal(sponsor.treasury,memberTreasury);
 assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))),true);
});
