import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,upgradeSave,tick} from '../engine.js?v=world-main-merge-1';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {startLocalCampaign} from '../local-campaign.js';
import {recordLocalDiscovery} from '../local-discovery.js?v=world-main-merge-1';
import {advanceLocalLeagueOffers,advanceLocalLeagues,proposeLocalLeague,leaveLocalLeague,localLeagueEntity,knownLocalLeagues} from '../local-leagues.js';
import {proposeLocalLeagueMotion,advanceLocalLeagueMotions,localReliefQuote,voteLocalLeagueMotion,proposeLocalLeagueMotionsAI} from '../local-league-governance.js';
import {validPlayableCampaign} from '../local-campaign-save.js';

const council=s=>s.world.localLeagues[0];
const motion=s=>s.world.localLeagueMotions.at(-1);
const applicant=s=>s.factions[s.player];
const members=['commagene','chalcis'];
const cash=(s,id)=>id===s.player?applicant(s).treasury:localLeagueEntity(s,id).treasury;
const total=s=>council(s).reserve+council(s).foundingMembers.reduce((sum,id)=>sum+cash(s,id),0);
const advance=(s,n=1)=>{while(n--){if(++s.month>12){s.year++;s.month=1}advanceLocalLeagueMotions(s)}};
const request=s=>proposeLocalLeagueMotion(s,council(s).id,s.player,'relief',s.player);
function fixture(){
 const s=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:6});
 startLocalCampaign(s,'generated:anatolia');s.seed=1;
 for(const id of members){recordLocalDiscovery(s,s.player,id,3,'council_contact');s.relations[[s.player,id].sort().join(':')]=80}
 assert.ok(proposeLocalLeague(s,s.player,members).ok);
 for(let i=0;i<4;i++){s.month++;advanceLocalLeagueOffers(s)}
 applicant(s).treasury=0;localLeagueEntity(s,s.player).treasury=0;
 s.month=6;advanceLocalLeagues(s);
 assert.equal(council(s).duesArrears[s.player],1);
 return s;
}
test('a cashless court requests finite support and the same reserve cannot pay twice across a reload',()=>{
 let s=fixture();
 const before=total(s),balance=council(s).reserve;
 assert.ok(request(s).ok);
 assert.equal(request(s).reason,'pending');
 assert.equal(applicant(s).treasury,0);
 advance(s,2);
 assert.equal(motion(s).status,'voting');
 assert.equal(applicant(s).treasury,0);
 assert.ok(validPlayableCampaign(s));
 s=upgradeSave(JSON.parse(JSON.stringify(s)));
 advance(s);advanceLocalLeagueMotions(s);
 assert.equal(motion(s).status,'passed');
 assert.equal(motion(s).paid,4);
 assert.equal(applicant(s).treasury,4);
 assert.equal(localLeagueEntity(s,s.player).treasury,4);
 assert.equal(council(s).reserve,balance-4);
 assert.equal(council(s).duesArrears[s.player],1);
 assert.equal(total(s),before);
 assert.ok(validPlayableCampaign(s));
 s=upgradeSave(JSON.parse(JSON.stringify(s)));
 advance(s);
 assert.equal(total(s),before);
 assert.equal(applicant(s).treasury,4);
 council(s).reserve=12;
 assert.equal(request(s).reason,'cooldown');
 advance(s,8);
 assert.ok(request(s).ok);
});
test('full monthly turns close the June ballot once, even across dues processing and a save each month',()=>{
 let s=fixture();
 assert.ok(request(s).ok);
 for(let i=0;i<3;i++){
  assert.ok(validPlayableCampaign(s));
  s=upgradeSave(JSON.parse(JSON.stringify(s)));
  tick(s);
  assert.equal(s.month,7+i);
 }
 assert.ok(validPlayableCampaign(s));
 const paid=s.world.localLeagueMotions.filter(m=>m.kind==='relief'&&m.paid===4);
 assert.equal(paid.length,1);
 assert.equal(paid[0].target,s.player);
 assert.equal(paid[0].closed.month,9);
});
test('unavailable common funds, lost autonomy and an electorate change stop payout',()=>{
 for(const change of ['spent','vassal','exit']){
  const s=fixture();
  assert.ok(request(s).ok);advance(s,2);
  if(change==='spent')council(s).reserve=6;
  if(change==='vassal')localLeagueEntity(s,s.player).overlord='senate';
  if(change==='exit'){
   assert.ok(leaveLocalLeague(s,council(s).id,'chalcis').ok);
   assert.equal(motion(s).status,'lapsed');
   assert.ok(validPlayableCampaign(s));
  }
  const before=total(s),cashBefore=applicant(s).treasury;
  advance(s);
  assert.equal(total(s),before);
  assert.equal(applicant(s).treasury,cashBefore);
  assert.equal(motion(s).status,'lapsed');
  assert.equal(motion(s).paid,undefined);
 }
});
test('diplomatic standing, ruler personality and a manual refusal influence grants without checking a foreign purse',()=>{
 const s=fixture();
 for(const id of members)s.relations[[s.player,id].sort().join(':')]=5;
 council(s).cohesion=60;
 for(const [id,personality] of [['chalcis','cautious'],['commagene','bold']]){
  const site=localLeagueEntity(s,id);
  site.ruler={...site.ruler,personality};
 }
 assert.ok(request(s).ok);
 const other=structuredClone(s);applicant(other).treasury=1000;
 advance(s);advance(other);
 assert.equal(motion(s).votes.chalcis,'no');
 assert.equal(motion(s).votes.commagene,'yes');
 assert.deepEqual(motion(s).votes,motion(other).votes);
 const ai=fixture(),c=council(ai);
 c.duesArrears.commagene=1;
 localLeagueEntity(ai,'commagene').treasury=0;
 ai.relations[['commagene','chalcis'].sort().join(':')]=-60;
 proposeLocalLeagueMotionsAI(ai);
 assert.equal(motion(ai).sponsor,'commagene');
 assert.equal(motion(ai).kind,'relief');
 advance(ai);
 assert.ok(voteLocalLeagueMotion(ai,motion(ai).id,ai.player,'no').ok);
 const reserve=c.reserve;
 advance(ai,2);
 assert.equal(motion(ai).status,'rejected');
 assert.equal(c.reserve,reserve);
 assert.equal(cash(ai,'commagene'),0);
 assert.deepEqual(knownLocalLeagues(ai,'senate'),[]);
});
test('a healthy member cannot seek relief or redirect a grant, and altered ballots fail save validation',()=>{
 const s=fixture(),c=council(s);
 assert.equal(localReliefQuote(s,c.id,'commagene').reason,'current');
 assert.equal(proposeLocalLeagueMotion(s,c.id,s.player,'relief','commagene').reason,'target');
 c.reserve=6;assert.equal(request(s).reason,'reserve');c.reserve=7;
 assert.ok(request(s).ok);
 for(const altered of [{target:'chalcis'},{paid:4},{votes:{commagene:'yes'}},{noticeAt:0}]){
  const copy=structuredClone(s);Object.assign(motion(copy),altered);
  assert.equal(validPlayableCampaign(copy),false);
 }
 advance(s,3);
 assert.equal(c.reserve,3);
 for(const altered of [{paid:8},{threshold:1},{yes:1},{closed:{year:200,month:1}}]){
  const copy=structuredClone(s);Object.assign(motion(copy),altered);
  assert.equal(validPlayableCampaign(copy),false);
 }
});
test('term expiry, loss of membership and dissolution votes conserve all remaining coins and settle only once',()=>{
 for(const how of ['term','vote','withdrawal']){
  const s=fixture(),c=council(s);
  c.reserve=11;
  if(how==='vote'){
   applicant(s).treasury=2;
   c.cohesion=10;
   assert.ok(proposeLocalLeagueMotion(s,c.id,s.player,'dissolution',s.player).ok);
  }
  const before=total(s);
  if(how==='term'){
   s.year=Math.floor((c.expiresAt-1)/12);s.month=c.expiresAt-12*s.year;
   advanceLocalLeagues(s);
  }else if(how==='vote')advance(s,3);
  else leaveLocalLeague(s,c.id,'chalcis');
  assert.equal(c.reserve,0);
  assert.equal(total(s),before);
  advanceLocalLeagues(s);advanceLocalLeagueMotions(s);
  assert.equal(total(s),before);
 }
});
