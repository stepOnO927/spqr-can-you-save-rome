import {ROUTES} from './data.js?v=world-main-merge-1';
import {nonMilitaryAccessStatus} from './border-access.js?v=world-main-merge-1';
import {localCourtKnowsPeer,localDiscoveryLevel,recordLocalDiscovery,LOCAL_DISCOVERY_LEVELS} from './local-discovery.js?v=world-main-merge-1';
import {reportedControl,observeLocalCourtControl} from './control-intelligence.js?v=world-main-merge-1';
import {potentialLocalLeagueMember,eligibleLocalLeagueMember,localLeagueEntity,leaveLocalLeague,settleLocalLeague} from './local-leagues.js';
import {confirmLeagueCoordinator} from './league-leadership.js';

const now=s=>s.year*12+s.month;
const date=s=>({year:s.year,month:s.month});
const sites=s=>s.regions.flatMap(r=>r.localEntities||[]);
const league=(s,id)=>s.world?.localLeagues?.find(x=>x.id===id&&x.status==='active'&&now(s)<x.expiresAt);
const relation=(s,a,b)=>s.relations?.[[a,b].sort().join(':')]??0;
const war=(s,a,b)=>(s.wars||[]).some(pair=>pair.includes(a)&&pair.includes(b));
const adjacent=(a,b)=>a===b||ROUTES.some(([x,y])=>x===a&&y===b||x===b&&y===a);
function route(s,a,b,planning=false){
 const x=localLeagueEntity(s,a),y=localLeagueEntity(s,b);
 if(!x||!y||!adjacent(x.theater,y.theater)||war(s,a,b))return false;
 if(planning)return [x.theater,y.theater].every(theater=>{
  const owner=theater===x.theater?s.regions.find(region=>region.id===theater)?.owner:reportedControl(s,a,theater)?.owner??null;
  return nonMilitaryAccessStatus(s,a,theater,owner,'diplomatic').allowed;
 });
 return [x.theater,y.theater].every(theater=>nonMilitaryAccessStatus(s,a,theater,undefined,'diplomatic').allowed&&nonMilitaryAccessStatus(s,b,theater,undefined,'diplomatic').allowed);
}
function balance(s,id){return s.localCampaign?.id===id&&s.player===id?s.factions[id]?.treasury:localLeagueEntity(s,id)?.treasury}
function pay(s,id,amount){const site=localLeagueEntity(s,id);if(!site||balance(s,id)<amount)return false;if(s.localCampaign?.id===id&&s.player===id){s.factions[id].treasury-=amount;site.treasury=s.factions[id].treasury}else site.treasury-=amount;return true}
function credit(s,id,amount){const site=localLeagueEntity(s,id);if(!site)return;if(s.localCampaign?.id===id&&s.player===id){s.factions[id].treasury+=amount;site.treasury=s.factions[id].treasury}else site.treasury+=amount}
const hash=value=>{let n=2166136261;for(const char of value)n=Math.imul(n^char.charCodeAt(0),16777619)>>>0;return n/4294967296};
const lost=(item,leg)=>hash(`${item.courierSeed}:${item.id}:${leg}`)<.08;

export function eligibleLocalLeagueAdmissionTargets(s,id,sponsor,{knownOnly=false}={}){
 const c=league(s,id);if(!c||!c.members.includes(sponsor)||c.members.length>=5)return [];
 const origin=localLeagueEntity(s,sponsor);
 if(!origin)return [];
 return sites(s).filter(site=>!c.members.includes(site.id)&&potentialLocalLeagueMember(site)&&(site.theater!==origin.theater||eligibleLocalLeagueMember(s,site.id))&&route(s,sponsor,site.id,true)&&relation(s,sponsor,site.id)>=-10&&(!knownOnly||(sponsor===s.player?localDiscoveryLevel(s,sponsor,site.id)>=LOCAL_DISCOVERY_LEVELS.identified:localCourtKnowsPeer(s,sponsor,site))));
}
function canAdmitNow(s,c,sponsor,target){
 // The charter requires a member majority and the invitee's consent. Its
 // leader has no separate veto after the council has passed the motion.
 return !!c&&!c.members.includes(target)&&c.members.length<5&&eligibleLocalLeagueMember(s,target)&&balance(s,target)>=2&&!(s.world.localLeagues||[]).some(other=>other.status==='active'&&other.members.includes(target))&&route(s,sponsor,target);
}
const motionKinds=['admission','expulsion','leadership','dissolution','dues','renewal','relief'];
const reliefAmount=4,defenseFloor=3;
export function localReliefQuote(s,id,member){
 const c=league(s,id);
 if(!c?.members.includes(member))return {ok:false,reason:'membership'};
 if(!Number.isInteger(c.duesArrears?.[member])||c.duesArrears[member]<1)return {ok:false,reason:'current'};
 if(c.expiresAt-now(s)<=3)return {ok:false,reason:'term'};
 if(c.reserve<reliefAmount+defenseFloor)return {ok:false,reason:'reserve'};
 const motions=(s.world.localLeagueMotions||[]).filter(m=>m.leagueId===id);
 if(motions.some(m=>m.status==='voting'))return {ok:false,reason:'pending'};
 if(motions.some(m=>m.kind==='relief'&&m.sponsor===member&&now(s)-m.noticeAt+1<12))return {ok:false,reason:'cooldown'};
 return {ok:true,amount:reliefAmount,retained:defenseFloor};
}
export function proposeLocalLeagueMotion(s,id,sponsor,kind,target,{dues=null}={}){
 const c=league(s,id);s.world.localLeagueMotions||=[];s.world.localLeagueAdmissions||=[];
 if(!c||!c.members.includes(sponsor)||!motionKinds.includes(kind))return {ok:false,reason:'membership'};
 if(s.world.localLeagueMotions.some(m=>m.leagueId===id&&m.status==='voting'))return {ok:false,reason:'pending'};
 if(kind==='admission'&&!eligibleLocalLeagueAdmissionTargets(s,id,sponsor,{knownOnly:true}).some(site=>site.id===target))return {ok:false,reason:'target'};
 if(kind==='expulsion'&&(target===sponsor||!c.members.includes(target)))return {ok:false,reason:'target'};
 if(kind==='leadership'&&(!c.members.includes(target)||target===c.leader&&!c.actingLeader))return {ok:false,reason:'target'};
 if(kind==='dissolution'&&target!==sponsor)return {ok:false,reason:'target'};
 if(kind==='dues'&&(target!==sponsor||!Number.isInteger(dues)||dues<0||dues>2||dues===c.charter.quarterlyDues))return {ok:false,reason:'dues'};
 if(kind==='renewal'&&(target!==sponsor||c.expiresAt-now(s)<4||c.expiresAt-now(s)>9||(c.renewals||[]).length>=20||s.world.localLeagueMotions.some(m=>m.leagueId===id&&m.kind==='renewal'&&m.opened.year*12+m.opened.month>=c.expiresAt-12)))return {ok:false,reason:'term'};
 if(kind==='relief'){
  if(target!==sponsor)return {ok:false,reason:'target'};
  const quote=localReliefQuote(s,id,sponsor);if(!quote.ok)return quote;
 }else if(!pay(s,sponsor,2))return {ok:false,reason:'treasury'};
 const motion={id:`local-league-motion:${s.world.nextLocalLeagueMotion||1}`,leagueId:id,kind,sponsor,target,status:'voting',electorate:[...c.members],votes:{[sponsor]:'yes'},opened:date(s),noticeAt:now(s)+1,closesAt:now(s)+3,leaderAtProposal:c.leader,...(kind==='dues'?{dues,previousDues:c.charter.quarterlyDues}:{}),...(kind==='renewal'?{previousExpiry:c.expiresAt}:{})};
 s.world.nextLocalLeagueMotion=(s.world.nextLocalLeagueMotion||1)+1;s.world.localLeagueMotions.push(motion);return {ok:true,id:motion.id};
}
export function voteLocalLeagueMotion(s,id,voter,choice){
 const m=s.world?.localLeagueMotions?.find(item=>item.id===id&&item.status==='voting'),c=m&&league(s,m.leagueId);
 if(!c||now(s)<m.noticeAt||now(s)>=m.closesAt||!m.electorate.includes(voter)||!c.members.includes(voter)||m.votes[voter]||!['yes','no','abstain'].includes(choice))return {ok:false,reason:'unavailable'};
 m.votes[voter]=choice;return {ok:true};
}
function aiVote(s,c,m,voter){
 if(m.kind==='relief'){
  // Only the public arrears, relations and common reserve inform other courts.
  const personality=localLeagueEntity(s,voter)?.ruler?.personality;
  const caution=({cautious:10,ambitious:5,pragmatic:-5,bold:-10})[personality]||0;
  const support=relation(s,voter,m.sponsor)+Math.floor((c.cohesion-50)/2)+(c.reserve>=12?10:0);
  return c.reserve>=reliefAmount+defenseFloor&&!war(s,voter,m.target)&&support>=10+caution?'yes':'no';
 }
 if(m.kind==='expulsion'&&m.target===voter)return 'no';
 if(m.kind==='admission')return relation(s,voter,m.target)>=-10&&c.cohesion>=50?'yes':'no';
 if(m.kind==='leadership')return c.actingLeader&&m.target===c.leader?(relation(s,voter,m.target)>=0?'yes':'no'):relation(s,voter,m.target)-relation(s,voter,c.leader)+(c.cohesion<45?15:0)>=10?'yes':'no';
 if(m.kind==='expulsion')return relation(s,voter,m.target)<-25&&c.cohesion<55?'yes':'no';
 if(m.kind==='dues')return m.dues<c.charter.quarterlyDues?balance(s,voter)<10||c.duesArrears[voter]>0||c.reserve>=18?'yes':'no':balance(s,voter)>=m.dues*3+4&&c.reserve<12?'yes':'no';
 if(m.kind==='renewal')return c.cohesion>=45&&balance(s,voter)>=3&&(c.duesArrears[voter]||0)<=1&&relation(s,voter,c.leader)>=-20?'yes':'no';
 return c.cohesion<30?'yes':'no';
}
function closeMotion(s,c,m){
 const yes=Object.values(m.votes).filter(x=>x==='yes').length,threshold=['admission','leadership'].includes(m.kind)?Math.floor(m.electorate.length/2)+1:Math.ceil(m.electorate.length*2/3);
 m.status=yes>=threshold?'passed':'rejected';m.closed=date(s);m.yes=yes;m.threshold=threshold;
 if(m.status!=='passed')return;
 if(m.kind==='relief'){
  const recipient=localLeagueEntity(s,m.target);
  if(c.reserve<reliefAmount+defenseFloor||!recipient||recipient.controller!==m.target||recipient.legalSovereign!==m.target||recipient.overlord){
   m.status='lapsed';return;
  }
  c.reserve-=reliefAmount;
  credit(s,m.target,reliefAmount);
  m.paid=reliefAmount;
 }else if(m.kind==='admission'){
  s.world.localLeagueAdmissions||=[];
  const invitation={id:`local-league-admission:${s.world.nextLocalLeagueAdmission||1}`,leagueId:c.id,target:m.target,sponsor:m.sponsor,leader:c.leader,status:'pending',phase:'outbound',remaining:2,lastAdvancedAt:now(s),courierSeed:(s.seed??0)>>>0,sent:date(s),humanRecipient:m.target===s.player?s.player:null,mailId:null,motionId:m.id};
  s.world.nextLocalLeagueAdmission=(s.world.nextLocalLeagueAdmission||1)+1;s.world.localLeagueAdmissions.push(invitation);m.invitationId=invitation.id;
 }else if(m.kind==='leadership'){confirmLeagueCoordinator(c,m.target);c.cohesion=Math.max(0,c.cohesion-5)}
 else if(m.kind==='dues'){c.charter.quarterlyDues=m.dues;c.cohesion=Math.max(0,c.cohesion-(m.dues>m.previousDues?3:1))}
 else if(m.kind==='renewal'){
  if(c.expiresAt!==m.previousExpiry){m.status='lapsed';return}
  c.expiresAt+=36;c.renewals||=[];c.renewals.push({motionId:m.id,priorExpiry:m.previousExpiry,newExpiry:c.expiresAt,year:s.year,month:s.month});c.cohesion=Math.min(100,c.cohesion+2);
 }
 else if(m.kind==='expulsion')leaveLocalLeague(s,c.id,m.target,{reason:'expelled_by_vote'});
 else settleLocalLeague(s,c,'member_vote');
}
export function advanceLocalLeagueMotions(s,{autoplayPlayer=false}={}){
 for(const m of s.world?.localLeagueMotions||[]){
  if(m.status!=='voting')continue;
  const c=league(s,m.leagueId);
  if(!c||c.leader!==m.leaderAtProposal||!m.electorate.every(id=>c.members.includes(id))){m.status='lapsed';m.closed=date(s);continue}
  if(now(s)>=m.noticeAt)for(const id of m.electorate)if(!m.votes[id]&&(autoplayPlayer||id!==s.player))m.votes[id]=aiVote(s,c,m,id);
  if(now(s)>=m.closesAt)closeMotion(s,c,m);
 }
}
export function answerLocalLeagueAdmission(s,id,decision){
 const item=s.world?.localLeagueAdmissions?.find(x=>x.id===id&&x.status==='pending'&&x.phase==='awaiting_decision'&&x.humanRecipient===s.player);
 if(!item||!['accept_local_league_admission','refuse'].includes(decision))return {ok:false,reason:'unavailable'};
 item.reply=decision==='accept_local_league_admission'?'accepted':'refused';item.phase='return';item.remaining=2;item.lastAdvancedAt=now(s);return {ok:true};
}
export function advanceLocalLeagueAdmissions(s){
 for(const item of s.world?.localLeagueAdmissions||[]){
  if(item.status!=='pending'||item.lastAdvancedAt===now(s))continue;
  item.lastAdvancedAt=now(s);
  if(item.phase==='awaiting_decision'){
   if(now(s)-item.arrivedAt>=4){item.reply='no_reply';item.phase='return';item.remaining=2}
   continue;
  }
  if(--item.remaining>0)continue;
  const c=league(s,item.leagueId);
  if(item.phase==='outbound'){
   if(!c||c.members.length>=5||c.members.includes(item.target)||lost(item,'outbound')){item.status='no_reply';item.ended=date(s);continue}
   if(!route(s,item.sponsor,item.target)||!eligibleLocalLeagueMember(s,item.target)){item.status='no_reply';item.ended=date(s);continue}
   recordLocalDiscovery(s,item.target,item.sponsor,3,'league_envoy');
   if(item.humanRecipient){item.phase='awaiting_decision';item.arrivedAt=now(s)}
   else{item.reply=canAdmitNow(s,c,item.sponsor,item.target)&&relation(s,item.target,c.leader)>=10?'accepted':'refused';item.phase='return';item.remaining=2}
   continue;
  }
  if(item.reply==='no_reply'){item.status='no_reply';item.ended=date(s);continue}
  if(!c||lost(item,'return')||!route(s,item.sponsor,item.target)||!eligibleLocalLeagueMember(s,item.target)){item.status='no_reply';item.ended=date(s);continue}
  if(['accepted','refused'].includes(item.reply))observeLocalCourtControl(s,localLeagueEntity(s,item.sponsor),localLeagueEntity(s,item.target).theater,'league_admission_reply');
  if(item.reply!=='accepted'||!canAdmitNow(s,c,item.sponsor,item.target)||!pay(s,item.target,2)){item.status=item.reply==='refused'?'refused':'lapsed';item.ended=date(s);continue}
  const target=localLeagueEntity(s,item.target);
  c.members.push(target.id);c.memberNames[target.id]=[...target.name];c.memberTheaters[target.id]=target.theater;c.financialCommitments[target.id]=2;c.duesArrears[target.id]=0;c.reserve=Math.min(100,c.reserve+2);c.admissions.push({member:target.id,status:'accepted',year:s.year,month:s.month,motionId:item.motionId});c.cohesion=Math.min(100,c.cohesion+2);
  // A completed admission shares the new member's identity with every
  // signatory and gives the joining court the same charter roster.
  for(const member of c.members)if(member!==target.id){recordLocalDiscovery(s,member,target.id,3,'league_admission');recordLocalDiscovery(s,target.id,member,3,'league_admission')}
  item.status='accepted';item.ended=date(s);
 }
}
export function proposeLocalLeagueMotionsAI(s,{autoplayPlayer=false}={}){
 for(const c of s.world?.localLeagues||[]){
  if(c.status!=='active'||!c.actingLeader||s.world?.localLeagueMotions?.some(m=>m.leagueId===c.id&&m.status==='voting'))continue;
  const actingAt=c.actingSince.year*12+c.actingSince.month;
  if(s.world?.localLeagueMotions?.some(m=>m.leagueId===c.id&&m.kind==='leadership'&&m.opened.year*12+m.opened.month>=actingAt&&now(s)-m.closesAt<6))continue;
  const sponsor=(autoplayPlayer||c.leader!==s.player)&&balance(s,c.leader)>=2?c.leader:c.members.find(id=>(autoplayPlayer||id!==s.player)&&balance(s,id)>=2);
  if(sponsor)proposeLocalLeagueMotion(s,c.id,sponsor,'leadership',sponsor);
 }
 for(const c of s.world?.localLeagues||[]){
  if(c.status!=='active'||c.expiresAt-now(s)>6||c.expiresAt-now(s)<4||c.cohesion<50||s.world?.localLeagueMotions?.some(m=>m.leagueId===c.id&&m.status==='voting')||s.world?.localLeagueAdmissions?.some(x=>x.leagueId===c.id&&x.status==='pending'))continue;
  const sponsor=c.members.find(id=>(autoplayPlayer||id!==s.player)&&balance(s,id)>=8);
  if(sponsor)proposeLocalLeagueMotion(s,c.id,sponsor,'renewal',sponsor);
 }
 for(const c of s.world?.localLeagues||[]){
  if(c.status!=='active'||c.actingLeader||c.cohesion<30||c.reserve<reliefAmount+defenseFloor)continue;
  const applicant=c.members.find(id=>(autoplayPlayer||id!==s.player)&&balance(s,id)<=4&&localReliefQuote(s,c.id,id).ok);
  if(applicant)proposeLocalLeagueMotion(s,c.id,applicant,'relief',applicant);
 }
 if(s.month!==10)return;
 for(const c of s.world?.localLeagues||[]){
  if(c.status!=='active'||s.world?.localLeagueMotions?.some(m=>m.leagueId===c.id&&m.status==='voting')||s.world?.localLeagueAdmissions?.some(x=>x.leagueId===c.id&&x.status==='pending'))continue;
  const sponsor=c.members.find(id=>(autoplayPlayer||id!==s.player)&&balance(s,id)>=8);if(!sponsor)continue;
  if(c.cohesion<25){proposeLocalLeagueMotion(s,c.id,sponsor,'dissolution',sponsor);continue}
  const challenger=c.members.find(id=>(autoplayPlayer||id!==s.player)&&id!==c.leader&&balance(s,id)>=8&&relation(s,id,c.leader)<-20);
  if(challenger&&c.cohesion<50){proposeLocalLeagueMotion(s,c.id,challenger,'leadership',challenger);continue}
  const dissenter=c.members.find(id=>id!==sponsor&&(c.duesArrears[id]>=2||relation(s,sponsor,id)<-35));
  if(dissenter&&c.cohesion<55){proposeLocalLeagueMotion(s,c.id,sponsor,'expulsion',dissenter);continue}
  // A fully stocked common reserve no longer needs to collect the same dues.
  // This gives independent courts a reason to renegotiate before anyone defaults.
  const relief=c.members.find(id=>(autoplayPlayer||id!==s.player)&&c.charter.quarterlyDues>0&&(balance(s,id)<10||c.duesArrears[id]>0||c.reserve>=24));
  if(relief&&balance(s,relief)>=2){proposeLocalLeagueMotion(s,c.id,relief,'dues',relief,{dues:c.charter.quarterlyDues-1});continue}
  if(c.reserve<8&&c.charter.quarterlyDues<2&&balance(s,sponsor)>=12){proposeLocalLeagueMotion(s,c.id,sponsor,'dues',sponsor,{dues:c.charter.quarterlyDues+1});continue}
  if(c.members.length>=5||c.cohesion<55)continue;
  const target=eligibleLocalLeagueAdmissionTargets(s,c.id,sponsor,{knownOnly:true}).filter(site=>relation(s,sponsor,site.id)>=20).sort((a,b)=>relation(s,sponsor,b.id)-relation(s,sponsor,a.id)||a.id.localeCompare(b.id))[0];
  if(target)proposeLocalLeagueMotion(s,c.id,sponsor,'admission',target.id);
 }
}
export function validLocalLeagueGovernance(s){
 const motions=s.world?.localLeagueMotions,admissions=s.world?.localLeagueAdmissions;
 if(motions===undefined&&admissions===undefined)return !(s.world?.localLeagues||[]).some(c=>c.renewals?.length);
 if(!Array.isArray(motions)||!Array.isArray(admissions)||motions.length>2000||admissions.length>2000)return false;
 const ids=new Set(sites(s).map(site=>site.id)),leagues=new Set((s.world.localLeagues||[]).map(c=>c.id)),dateIndex=now(s);
 const motionById=new Map(motions.map(m=>[m?.id,m]));if(motionById.size!==motions.length)return false;
 for(const m of motions)if(!m||!/^local-league-motion:\d+$/.test(m.id)||!leagues.has(m.leagueId)||!motionKinds.includes(m.kind)||!ids.has(m.sponsor)||!ids.has(m.target)||!['voting','passed','rejected','lapsed'].includes(m.status)||!Array.isArray(m.electorate)||m.electorate.length<3||m.electorate.length>5||new Set(m.electorate).size!==m.electorate.length||m.electorate.some(id=>!ids.has(id))||!m.votes||typeof m.votes!=='object'||Array.isArray(m.votes)||Object.entries(m.votes).some(([id,vote])=>!m.electorate.includes(id)||!['yes','no','abstain'].includes(vote))||!Number.isInteger(m.noticeAt)||!Number.isInteger(m.closesAt)||m.noticeAt>dateIndex+1||m.closesAt!==m.noticeAt+2||m.kind==='dues'&&(!Number.isInteger(m.dues)||m.dues<0||m.dues>2||!Number.isInteger(m.previousDues)||m.previousDues<0||m.previousDues>2||m.dues===m.previousDues)||m.kind==='renewal'&&(m.target!==m.sponsor||!Number.isInteger(m.previousExpiry)||m.previousExpiry<m.closesAt))return false;
 const requests=new Map();
 for(const m of motions){
  if(m.kind!=='relief')continue;
  const c=s.world.localLeagues.find(x=>x.id===m.leagueId);
  const start=m.opened?.year*12+m.opened?.month;
  if(m.sponsor!==m.target||!m.electorate.includes(m.sponsor)||m.votes[m.sponsor]!=='yes'||
    !Number.isInteger(m.opened?.year)||!Number.isInteger(m.opened?.month)||m.opened.month<1||m.opened.month>12||
    start<c.start.year*12+c.start.month||m.noticeAt!==start+1||m.closesAt>=c.expiresAt)return false;
  const key=m.leagueId+'|'+m.sponsor,dates=requests.get(key)||[];
  if(dates.some(other=>Math.abs(other-start)<12))return false;
  dates.push(start);requests.set(key,dates);
  if(m.status==='voting'&&(m.closed||m.closesAt<=dateIndex||m.electorate.some(id=>!c.members.includes(id))))return false;
  if(m.status==='passed'){
   const yes=Object.values(m.votes).filter(v=>v==='yes').length;
   if(m.paid!==reliefAmount||yes!==m.yes||m.threshold!==Math.ceil(m.electorate.length*2/3)||yes<m.threshold||
     !Number.isInteger(m.closed?.year)||!Number.isInteger(m.closed?.month)||m.closed.month<1||m.closed.month>12||
     m.closed.year*12+m.closed.month<m.closesAt||m.closed.year*12+m.closed.month>dateIndex)return false;
  }else if(m.paid!==undefined)return false;
 }
 for(const c of s.world.localLeagues||[])for(const item of c.renewals||[]){const m=motionById.get(item.motionId);if(!m||m.leagueId!==c.id||m.kind!=='renewal'||m.status!=='passed'||m.previousExpiry!==item.priorExpiry)return false}
 for(const m of motions)if(m.kind==='renewal'&&m.status==='passed'&&!(s.world.localLeagues||[]).some(c=>c.id===m.leagueId&&c.renewals?.some(item=>item.motionId===m.id)))return false;
 for(const item of admissions)if(!item||!/^local-league-admission:\d+$/.test(item.id)||!leagues.has(item.leagueId)||!ids.has(item.target)||!ids.has(item.sponsor)||!['pending','accepted','refused','no_reply','lapsed'].includes(item.status)||!['outbound','awaiting_decision','return'].includes(item.phase)||!Number.isInteger(item.remaining)||item.remaining<0||item.remaining>2||!Number.isInteger(item.lastAdvancedAt)||item.lastAdvancedAt>dateIndex||!Number.isInteger(item.courierSeed)||item.courierSeed<0||item.courierSeed>0xffffffff||item.humanRecipient!=null&&item.humanRecipient!==s.player)return false;
 return true;
}
