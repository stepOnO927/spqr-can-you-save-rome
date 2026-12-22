import {ROUTES} from './data.js?v=world-main-merge-1';
import {nonMilitaryAccessStatus} from './border-access.js?v=world-main-merge-1';
import {localCourtKnowsPeer,localDiscoveryLevel,recordLocalDiscovery,LOCAL_DISCOVERY_LEVELS} from './local-discovery.js?v=world-main-merge-1';
import {reportedControl,observeLocalCourtControl} from './control-intelligence.js?v=world-main-merge-1';
import {appointActingCoordinator} from './league-leadership.js';

const now=s=>s.year*12+s.month;
const entities=s=>s.regions.flatMap(region=>region.localEntities||[]);
const entity=(s,id)=>entities(s).find(site=>site.id===id);
const relation=(s,a,b)=>s.relations?.[[a,b].sort().join(':')]??0;
const atWar=(s,a,b)=>(s.wars||[]).some(w=>w.includes(a)&&w.includes(b));
const adjacent=(a,b)=>a===b||ROUTES.some(([x,y])=>x===a&&y===b||x===b&&y===a);
const active=(s,id)=>(s.world?.localLeagues||[]).find(league=>league.status==='active'&&league.members.includes(id));
const playableCity=(s,id)=>s.localCampaign?.id===id&&s.player===id;
const treasury=(s,id)=>playableCity(s,id)?s.factions[id]?.treasury:entity(s,id)?.treasury;
function spend(s,id,amount){
 const site=entity(s,id);if(!site||!Number.isInteger(amount)||amount<0||treasury(s,id)<amount)return false;
 if(playableCity(s,id)){s.factions[id].treasury-=amount;site.treasury=s.factions[id].treasury}
 else site.treasury-=amount;
 return true;
}
function grant(s,id,amount){const site=entity(s,id);if(!site)return;if(playableCity(s,id)){s.factions[id].treasury+=amount;site.treasury=s.factions[id].treasury}else site.treasury+=amount}
export const localLeagueEntity=(s,id)=>entity(s,id);
export const potentialLocalLeagueMember=e=>!!e&&['city_state','microstate','tribe'].includes(e.type)&&(e.procedural||e.historical)&&Number.isInteger(e.strategy)&&Number.isInteger(e.population);
function autonomous(s,id){const e=entity(s,id);return potentialLocalLeagueMember(e)&&e.controller===id&&e.legalSovereign===id&&!e.overlord}
export function eligibleLocalLeagueMember(s,id){return autonomous(s,id)&&!entity(s,id).siege}
function reachable(s,a,b,planning=false){
 const x=entity(s,a),y=entity(s,b);if(!x||!y||!adjacent(x.theater,y.theater)||atWar(s,a,b))return false;
 if(planning)return [x.theater,y.theater].every(theater=>{
  const owner=theater===x.theater?s.regions.find(region=>region.id===theater)?.owner:reportedControl(s,a,theater)?.owner??null;
  return nonMilitaryAccessStatus(s,a,theater,owner,'diplomatic').allowed;
 });
 return [x.theater,y.theater].every(theater=>nonMilitaryAccessStatus(s,a,theater,undefined,'diplomatic').allowed&&nonMilitaryAccessStatus(s,b,theater,undefined,'diplomatic').allowed);
}
export function localLeagueCandidates(s,founder,{knownOnly=false}={}){
 const e=entity(s,founder);if(!e||e.type!=='city_state'||!eligibleLocalLeagueMember(s,founder))return [];
 return entities(s).filter(peer=>peer.id!==founder&&potentialLocalLeagueMember(peer)&&(peer.theater!==e.theater||eligibleLocalLeagueMember(s,peer.id))&&reachable(s,founder,peer.id,true)&&relation(s,founder,peer.id)>=-20&&(!knownOnly||(playableCity(s,founder)?localDiscoveryLevel(s,founder,peer.id)>=LOCAL_DISCOVERY_LEVELS.identified:localCourtKnowsPeer(s,founder,peer))));
}
const hash=value=>{let n=2166136261;for(const char of value)n=Math.imul(n^char.charCodeAt(0),16777619)>>>0;return n/4294967296};
function courierLost(s,offer,member,leg){return hash(`${offer.courierSeed??s.seed??0}:${offer.id}:${member}:${leg}`)<.08}
function nameFor(founder){return [`League of ${founder.name[0]}`,`${founder.name[1]}地方同盟`]}
export function proposeLocalLeague(s,founder,members,{name=null,autoplayPlayer=false}={}){
 s.world.localLeagues||=[];s.world.localLeagueOffers||=[];
 const e=entity(s,founder),ids=[founder,...(members||[])];
 if(!e||e.type!=='city_state'||ids.length!==3||new Set(ids).size!==3||!eligibleLocalLeagueMember(s,founder)||treasury(s,founder)<5||active(s,founder)||s.world.localLeagueOffers.some(o=>['outbound','awaiting_decision','return'].includes(o.status)&&o.founder===founder))return {ok:false,reason:'membership'};
 const candidates=new Set(localLeagueCandidates(s,founder,{knownOnly:true}).map(x=>x.id));
 if(members.some(id=>!candidates.has(id)))return {ok:false,reason:'contact'};
 if(!spend(s,founder,3))return {ok:false,reason:'treasury'};
 const id=`local-league-offer:${s.world.nextLocalLeagueOffer||1}`;s.world.nextLocalLeagueOffer=(s.world.nextLocalLeagueOffer||1)+1;
 const title=Array.isArray(name)&&name.length===2&&name.every(x=>typeof x==='string'&&x.trim().length>=3&&x.trim().length<=56)?name.map(x=>x.trim()):nameFor(e);
 const offer={id,founder,parties:ids,memberNames:Object.fromEntries(ids.map(id=>[id,[...entity(s,id).name]])),name:title,status:'outbound',remaining:2,sent:{year:s.year,month:s.month},lastAdvancedAt:now(s),courierSeed:(s.seed??0)>>>0,replies:{},humanRecipient:!autoplayPlayer&&founder!==s.player&&members.includes(s.player)?s.player:null,mailId:null};
 s.world.localLeagueOffers.push(offer);e.lastLocalLeagueAttemptAt=now(s);return {ok:true,id};
}
export function answerLocalLeagueOffer(s,id,decision){
 const o=s.world?.localLeagueOffers?.find(x=>x.id===id&&x.status==='awaiting_decision'&&x.humanRecipient===s.player);
 if(!o||!['accept_local_league','refuse'].includes(decision))return {ok:false,reason:'unavailable'};
 o.replies[s.player]=decision==='accept_local_league'?'accepted':'refused';o.answered={year:s.year,month:s.month};o.status='return';o.remaining=2;o.lastAdvancedAt=now(s);return {ok:true};
}
function willing(s,o,id){
 const e=entity(s,id),leader=entity(s,o.founder),threshold=e?.ruler?.personality==='cautious'?10:-10;
 return !!e&&!!leader&&eligibleLocalLeagueMember(s,id)&&reachable(s,o.founder,id)&&relation(s,o.founder,id)>=threshold&&e.food>=6&&e.militia>=200&&!active(s,id);
}
function conclude(s,o){
 const founder=entity(s,o.founder),members=o.parties;
 const accepted=!!founder&&members.every(id=>id===o.founder?eligibleLocalLeagueMember(s,id):o.replies[id]==='accepted'&&willing(s,o,id))&&members.every(id=>!active(s,id));
 if(!accepted||!members.slice(1).every(id=>treasury(s,id)>=2)){
  grant(s,o.founder,2);o.status='failed';o.ended={year:s.year,month:s.month};return;
 }
 for(const id of members.slice(1))spend(s,id,2);
 const id=`local-league:${s.world.nextLocalLeague||1}`;s.world.nextLocalLeague=(s.world.nextLocalLeague||1)+1;
 const league={id,kind:'local_defensive',name:o.name,founder:o.founder,foundingMembers:[...members],members:[...members],memberNames:structuredClone(o.memberNames),memberTheaters:Object.fromEntries(members.map(id=>[id,entity(s,id).theater])),leader:o.founder,start:{year:s.year,month:s.month},expiresAt:now(s)+36,status:'active',charter:{purpose:'regional_mutual_defense',membershipRequirements:'autonomous_neighboring_local_court',militaryObligations:'finite_food_and_lawful_militia_for_sieged_member',diplomaticObligations:'none',admission:'member_majority_and_invitee_consent',expulsion:'two_thirds_member_vote',leadership:'member_majority',withdrawal:'any_member',dissolution:'fewer_than_three_members_or_term',quarterlyDues:1},goals:['preserve_local_autonomy','defend_member_settlements'],financialCommitments:Object.fromEntries(members.map((id,i)=>[id,i?2:3])),duesArrears:Object.fromEntries(members.map(id=>[id,0])),reserve:7,cohesion:70,disagreements:[],admissions:[],departures:[],lastDuesAt:null};
 s.world.localLeagues.push(league);o.status='formed';o.leagueId=id;o.ended={year:s.year,month:s.month};
 // The signed charter names all founders to one another. An invitation that
 // failed or lost its return courier does not disclose the other invitees.
 for(const member of members)for(const peer of members)if(member!==peer)recordLocalDiscovery(s,member,peer,3,'league_charter');
}
export function advanceLocalLeagueOffers(s){
 for(const o of s.world?.localLeagueOffers||[]){
  if(!['outbound','awaiting_decision','return'].includes(o.status)||o.lastAdvancedAt===now(s))continue;
  o.lastAdvancedAt=now(s);
  if(o.status==='awaiting_decision'){
   if(now(s)-(o.arrivedAt||now(s))>=4){o.replies[o.humanRecipient]='no_reply';o.status='return';o.remaining=2}
   continue;
  }
  if(--o.remaining>0)continue;
  if(o.status==='outbound'){
   for(const id of o.parties.slice(1)){
    if(courierLost(s,o,id,'outbound')||!reachable(s,o.founder,id)||!eligibleLocalLeagueMember(s,id)){o.replies[id]='no_reply';continue}
    recordLocalDiscovery(s,id,o.founder,3,'league_envoy');
    if(id!==o.humanRecipient)o.replies[id]=willing(s,o,id)?'accepted':'refused';
   }
   if(o.humanRecipient){
    if(o.replies[o.humanRecipient]==='no_reply'){o.status='return';o.remaining=2}
    else{o.status='awaiting_decision';o.arrivedAt=now(s)}
   }else{o.status='return';o.remaining=2}
   continue;
  }
  for(const id of o.parties.slice(1))if(['accepted','refused'].includes(o.replies[id])){
   if(courierLost(s,o,id,'return')||!reachable(s,o.founder,id)||!eligibleLocalLeagueMember(s,id)){o.replies[id]='no_reply';continue}
   observeLocalCourtControl(s,entity(s,o.founder),entity(s,id).theater,'league_reply');
  }
  conclude(s,o);
 }
}
export function proposeLocalLeaguesAI(s,{autoplayPlayer=false}={}){
 if(s.month!==4)return;
 const founders=entities(s).filter(e=>e.type==='city_state'&&(autoplayPlayer||e.id!==s.player)).filter(e=>eligibleLocalLeagueMember(s,e.id)&&e.strategy>=3&&treasury(s,e.id)>=10&&!active(s,e.id)&&now(s)-(e.lastLocalLeagueAttemptAt??-Infinity)>=12).sort((a,b)=>b.strategy-a.strategy||b.treasury-a.treasury||a.id.localeCompare(b.id));
 for(const founder of founders){
  const candidates=localLeagueCandidates(s,founder.id,{knownOnly:true}).filter(e=>e.theater!==founder.theater||e.food>=6&&e.militia>=200).sort((a,b)=>relation(s,founder.id,b.id)-relation(s,founder.id,a.id)||(a.theater===founder.theater&&b.theater===founder.theater?b.strategy-a.strategy:0)||a.id.localeCompare(b.id));
  if(candidates.length>=2)proposeLocalLeague(s,founder.id,candidates.slice(0,2).map(e=>e.id),{autoplayPlayer});
 }
}
// Term, vote and membership collapse use the same settlement. Whole coins
// left after equal shares go to the largest contributors, in roster tie order.
export function settleLocalLeague(s,league,reason){
 if(league.status!=='active'||!league.members.length)return false;
 const recipients=[...league.members].sort((a,b)=>(league.financialCommitments?.[b]||0)-(league.financialCommitments?.[a]||0));
 const share=Math.floor(league.reserve/recipients.length),extra=league.reserve%recipients.length;
 for(const [i,id] of recipients.entries())grant(s,id,share+Number(i<extra));
 league.reserve=0;
 league.status=reason==='term'?'expired':'dissolved';
 league.ended={year:s.year,month:s.month,reason};
 lapseReliefBallots(s,league);
 delete league.actingLeader;delete league.actingSince;
 return true;
}
function lapseReliefBallots(s,league){
 for(const m of s.world.localLeagueMotions||[]){
  if(m.leagueId===league.id&&m.kind==='relief'&&m.status==='voting'){
   m.status='lapsed';m.closed={year:s.year,month:s.month};
  }
 }
}
export function leaveLocalLeague(s,id,member,{reason='withdrawn'}={}){
 const league=s.world?.localLeagues?.find(x=>x.id===id&&x.status==='active'&&x.members.includes(member));if(!league)return {ok:false,reason:'membership'};
 league.members=league.members.filter(x=>x!==member);league.departures.push({member,year:s.year,month:s.month,reason});league.cohesion=Math.max(0,league.cohesion-15);
 lapseReliefBallots(s,league);
 if(league.members.length<3)settleLocalLeague(s,league,'fewer_than_three_members');
 else if(league.leader===member)appointActingCoordinator(s,league);
 return {ok:true};
}
export function advanceLocalLeagues(s){
 for(const league of s.world?.localLeagues||[]){
  if(league.status!=='active')continue;
  for(const id of [...league.members])if(!autonomous(s,id))leaveLocalLeague(s,league.id,id);
  if(league.status!=='active')continue;
  if(now(s)>=league.expiresAt){settleLocalLeague(s,league,'term');continue}
  if(s.month%3!==0||league.lastDuesAt===now(s))continue;
  league.lastDuesAt=now(s);
  const dues=league.charter.quarterlyDues;
  for(const id of league.members){
   if(!dues){league.duesArrears[id]=Math.max(0,(league.duesArrears[id]||0)-1);continue}
   if(league.reserve+dues>30)break;
   if(spend(s,id,dues)){league.reserve+=dues;league.financialCommitments[id]=(league.financialCommitments[id]||0)+dues;league.duesArrears[id]=Math.max(0,(league.duesArrears[id]||0)-1)}
   else{league.duesArrears[id]=Math.min(12,(league.duesArrears[id]||0)+1);league.cohesion=Math.max(0,league.cohesion-3);league.disagreements.push({kind:'unpaid_dues',member:id,year:s.year,month:s.month})}
  }
  for(const id of [...league.members])if(id!==s.player&&league.duesArrears[id]>=3)leaveLocalLeague(s,league.id,id);
 }
}
export function localLeagueDefensePartners(s,id){
 const league=active(s,id);return league&&now(s)<league.expiresAt&&autonomous(s,id)?league.members.filter(peer=>peer!==id&&autonomous(s,peer)&&reachable(s,id,peer)):[];
}
export function fundLocalLeagueDefense(s,target,peer,soldiers){
 const league=active(s,target);
 if(!league||!league.members.includes(peer)||league.reserve<1||!localLeagueDefensePartners(s,target).includes(peer)||!localLeagueDefensePartners(s,peer).includes(target)||!Number.isInteger(soldiers)||soldiers<0||soldiers>200)return false;
 league.reserve--;grant(s,peer,1);
 league.aidLedger||=[];league.aidLedger.push({target,peer,food:2,soldiers,subsidy:1,year:s.year,month:s.month});
 if(league.aidLedger.length>80)league.aidLedger.shift();
 return true;
}
export function observeLocalLeagues(s,viewer){
 s.world.localLeagueKnowledge||={};const records=s.world.localLeagueKnowledge[viewer]||={};
 for(const league of s.world.localLeagues||[]){
  if(league.members.includes(viewer))continue;
  const seen=league.members.every(id=>localDiscoveryLevel(s,viewer,id)>=LOCAL_DISCOVERY_LEVELS.identified)&&league.members.some(id=>localDiscoveryLevel(s,viewer,id)>=LOCAL_DISCOVERY_LEVELS.documented);
  if(!seen)continue;
  records[league.id]={id:league.id,kind:'organization',type:'local_defensive',name:[...league.name],parties:[...league.members],memberNames:structuredClone(league.memberNames),memberTheaters:{...league.memberTheaters},leader:league.leader,status:league.status,year:s.year,month:s.month,source:'local_report'};
 }
 s.world.localLeagueKnowledge[viewer]=records;
}
export function knownLocalLeagues(s,viewer){
 const reports=Object.values(s.world?.localLeagueKnowledge?.[viewer]||{}).map(x=>structuredClone(x));
 for(const league of s.world?.localLeagues||[])if(league.status==='active'&&league.members.includes(viewer))reports.push({id:league.id,kind:'organization',type:'local_defensive',name:[...league.name],parties:[...league.members],foundingMembers:[...league.foundingMembers],memberNames:structuredClone(league.memberNames),memberTheaters:{...league.memberTheaters},leader:league.leader,actingLeader:!!league.actingLeader,...(league.actingSince?{actingSince:{...league.actingSince}}:{}),status:league.status,year:s.year,month:s.month,source:'participant',own:true,cohesion:league.cohesion,reserve:league.reserve,start:{...league.start},expiresAt:league.expiresAt,charter:{...league.charter},goals:[...(league.goals||[])],financialCommitments:{...league.financialCommitments},duesArrears:{...league.duesArrears},disagreements:(league.disagreements||[]).slice(-3).map(item=>({...item})),aidLedger:(league.aidLedger||[]).slice(-3).map(item=>({...item})),renewals:(league.renewals||[]).length});
 return reports;
}

function validLeagueTerms(league,date){
 const start=league.start,renewals=league.renewals||[];
 if(!Number.isInteger(start?.year)||!Number.isInteger(start?.month)||start.month<1||start.month>12||start.year*12+start.month>date||!Array.isArray(renewals)||renewals.length>20)return false;
 let expiry=start.year*12+start.month+36;
 for(const item of renewals){
  const voted=item?.year*12+item?.month;
  if(!/^local-league-motion:\d+$/.test(item?.motionId)||!Number.isInteger(item?.year)||!Number.isInteger(item?.month)||item.month<1||item.month>12||voted>date||voted<expiry-9||voted>=expiry||item.priorExpiry!==expiry||item.newExpiry!==expiry+36)return false;
  expiry=item.newExpiry;
 }
 return league.expiresAt===expiry&&expiry<=date+45;
}

export function validLocalLeagues(s){
 const leagues=s.world?.localLeagues,offers=s.world?.localLeagueOffers;
 if(leagues===undefined&&offers===undefined)return true;
 if(!Array.isArray(leagues)||!Array.isArray(offers)||leagues.length>1000||offers.length>2000)return false;
 const ids=new Set(entities(s).map(site=>site.id)),date=now(s),names=x=>Array.isArray(x)&&x.length===2&&x.every(part=>typeof part==='string'&&part.length>=3&&part.length<=80),parties=x=>Array.isArray(x)&&x.length===3&&new Set(x).size===3&&x.every(id=>ids.has(id));
 const seen=new Set();
 for(const league of leagues){
  if(!league||!/^local-league:\d+$/.test(league.id)||seen.has(league.id)||league.kind!=='local_defensive'||!names(league.name)||!parties(league.foundingMembers)||!league.foundingMembers.includes(league.founder)||!Array.isArray(league.members)||league.members.length>5||new Set(league.members).size!==league.members.length||league.members.some(id=>!ids.has(id)||!league.foundingMembers.includes(id)&&!league.admissions?.some(item=>item.member===id&&item.status==='accepted'))||!['active','dissolved','expired'].includes(league.status)||league.status==='active'&&(league.members.length<3||!league.members.includes(league.leader))||!Number.isInteger(league.reserve)||league.reserve<0||league.reserve>100||!Number.isInteger(league.cohesion)||league.cohesion<0||league.cohesion>100||!validLeagueTerms(league,date)||!Number.isInteger(league.charter?.quarterlyDues)||league.charter.quarterlyDues<0||league.charter.quarterlyDues>2)return false;
  if(league.actingLeader!==undefined){
   const since=league.actingSince,started=since?.year*12+since?.month;
   if(league.actingLeader!==true||league.status!=='active'||!Number.isInteger(since?.year)||!Number.isInteger(since?.month)||since.month<1||since.month>12||started<league.start.year*12+league.start.month||started>date)return false;
  }else if(league.actingSince!==undefined)return false;
  if(league.aidLedger!==undefined&&(!Array.isArray(league.aidLedger)||league.aidLedger.length>80||league.aidLedger.some(item=>!item||!ids.has(item.target)||!ids.has(item.peer)||item.target===item.peer||item.food!==2||item.subsidy!==1||!Number.isInteger(item.soldiers)||item.soldiers<0||item.soldiers>200||!Number.isInteger(item.year)||!Number.isInteger(item.month)||item.month<1||item.month>12||item.year*12+item.month>date)))return false;
  seen.add(league.id);
 }
 for(const offer of offers){
  if(!offer||!/^local-league-offer:\d+$/.test(offer.id)||seen.has(offer.id)||!parties(offer.parties)||offer.parties[0]!==offer.founder||!names(offer.name)||!['outbound','awaiting_decision','return','formed','failed'].includes(offer.status)||!Number.isInteger(offer.remaining)||offer.remaining<0||offer.remaining>2||!Number.isInteger(offer.lastAdvancedAt)||offer.lastAdvancedAt>date||!Number.isInteger(offer.courierSeed)||offer.courierSeed<0||offer.courierSeed>0xffffffff||!offer.replies||Array.isArray(offer.replies)||typeof offer.replies!=='object'||Object.entries(offer.replies).some(([id,value])=>!offer.parties.slice(1).includes(id)||!['accepted','refused','no_reply'].includes(value))||offer.humanRecipient!=null&&(offer.humanRecipient!==s.player||!offer.parties.slice(1).includes(offer.humanRecipient)))return false;
  seen.add(offer.id);
 }
 return true;
}
