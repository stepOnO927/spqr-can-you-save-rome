import {commercialContact} from './commercial-leagues.js?v=city-league-2';
import {initializeCulturalLeagues,culturalTraditionShare,admitCulturalLeagueMember,expelCulturalLeagueMember,dissolveCulturalLeague} from './cultural-leagues.js';
import {confirmLeagueCoordinator} from './league-leadership.js';
import {organizationReplyChance} from './organization-social-influence.js';

const now=s=>s.year*12+s.month;
const date=s=>({year:s.year,month:s.month});
const relation=(s,a,b)=>s.relations[[a,b].sort().join(':')]??0;
const war=(s,a,b)=>s.wars.some(pair=>pair.includes(a)&&pair.includes(b));
const league=(s,id)=>s.world?.culturalLeagues?.find(c=>c.id===id&&c.status==='active'&&now(s)<c.expiresAt);
const alive=(s,id)=>!!s.factions[id]&&id!=='rebels'&&s.regions.some(r=>r.owner===id);

export function initializeCulturalLeaguePolitics(s){
 initializeCulturalLeagues(s);
 s.world.culturalLeagueMotions||=[];s.world.culturalLeagueAdmissions||=[];
 s.world.nextCulturalLeagueMotionId||=1;s.world.nextCulturalLeagueAdmissionId||=1;
 return s;
}
export function eligibleCulturalLeagueTargets(s,c,actor){
 if(!c||c.status!=='active'||!c.parties.includes(actor)||c.parties.length>=5)return [];
 return Object.keys(s.factions).filter(id=>alive(s,id)&&!c.parties.includes(id)&&s.factions[id].treasury>=3&&culturalTraditionShare(s,id,c.tradition)>=25&&commercialContact(s,actor,id)&&!c.parties.some(member=>war(s,member,id))).sort((a,b)=>relation(s,actor,b)-relation(s,actor,a)||a.localeCompare(b));
}
export function proposeCulturalLeagueMotion(s,id,sponsor,kind,target,{dues=null}={}){
 initializeCulturalLeaguePolitics(s);
 const c=league(s,id);
 if(!c||!c.parties.includes(sponsor)||!['admission','leadership','expulsion','dissolution','dues'].includes(kind))return {ok:false,reason:'membership'};
 if(s.world.culturalLeagueMotions.some(m=>m.leagueId===id&&m.status==='voting'))return {ok:false,reason:'pending'};
 if(kind==='admission'&&(!eligibleCulturalLeagueTargets(s,c,sponsor).includes(target)||s.world.culturalLeagueAdmissions.some(x=>x.leagueId===id&&x.target===target&&x.status==='pending')))return {ok:false,reason:'target'};
 if(kind==='leadership'&&(target!==sponsor||sponsor===c.leader&&!c.actingLeader))return {ok:false,reason:'candidate'};
 if(kind==='expulsion'&&(target===sponsor||!c.parties.includes(target)))return {ok:false,reason:'target'};
 if(kind==='dissolution'&&target!==sponsor)return {ok:false,reason:'target'};
 if(kind==='dues'&&(target!==sponsor||!Number.isInteger(dues)||dues<0||dues>3||dues===c.charter?.dues))return {ok:false,reason:'dues'};
 const cost=kind==='admission'?4:2;
 if(s.factions[sponsor].treasury<cost)return {ok:false,reason:'treasury'};
 while(s.world.culturalLeagueMotions.length>=80){const index=s.world.culturalLeagueMotions.findIndex(m=>m.status!=='voting');if(index<0)return {ok:false,reason:'pending'};s.world.culturalLeagueMotions.splice(index,1)}
 s.factions[sponsor].treasury-=cost;
 const motion={id:s.world.nextCulturalLeagueMotionId++,leagueId:id,kind,sponsor,target,status:'voting',leaderAtProposal:c.leader,electorate:[...c.parties],votes:{[sponsor]:'yes'},opened:date(s),noticeAt:now(s)+1,closesAt:now(s)+4,...(kind==='admission'?{courierEscrow:2}:{}),...(kind==='dues'?{dues,previousDues:c.charter.dues}:{})};
 s.world.culturalLeagueMotions.push(motion);return {ok:true,motion,cost};
}
export function voteCulturalLeagueMotion(s,id,voter,choice){
 const m=s.world?.culturalLeagueMotions?.find(x=>x.id===Number(id)&&x.status==='voting'),c=m&&league(s,m.leagueId);
 if(!c||now(s)<m.noticeAt||now(s)>=m.closesAt||!c.parties.includes(voter)||!m.electorate.includes(voter)||m.votes[voter]||!['yes','no','abstain'].includes(choice))return {ok:false,reason:'unavailable'};
 m.votes[voter]=choice;return {ok:true};
}
function aiVote(s,c,m,voter){
 if(m.kind==='expulsion'&&voter===m.target)return 'no';
 if(m.kind==='admission')return relation(s,voter,m.target)>=20&&culturalTraditionShare(s,m.target,c.tradition)>=25&&!war(s,voter,m.target)?'yes':'no';
 if(m.kind==='leadership')return c.actingLeader&&m.sponsor===c.leader?(relation(s,voter,c.leader)>=0?'yes':'no'):relation(s,voter,m.sponsor)-relation(s,voter,c.leader)+(c.cohesion<45?12:0)>=12?'yes':'no';
 if(m.kind==='expulsion')return relation(s,voter,m.sponsor)-relation(s,voter,m.target)+(c.cohesion<40?10:0)>=25?'yes':'no';
 if(m.kind==='dues'){
  if(m.dues<c.charter.dues)return s.factions[voter].treasury<8||c.duesArrears?.[voter]>0?'yes':c.reserve>=m.electorate.length*3?'yes':'no';
  return s.factions[voter].treasury>=m.dues*3+3&&(c.reserve<m.electorate.length*4||c.cohesion>=70)?'yes':'no';
 }
 return c.cohesion<30?'yes':'no';
}
function refundEscrow(s,m){if(m.courierEscrow&&s.factions[m.sponsor]){s.factions[m.sponsor].treasury+=m.courierEscrow;m.courierEscrow=0}}
function closeMotion(s,m,c){
 const yes=Object.values(m.votes).filter(v=>v==='yes').length,threshold=m.kind==='admission'?m.electorate.length:m.kind==='leadership'?Math.floor(m.electorate.length/2)+1:Math.ceil(m.electorate.length*2/3);
 m.status=yes>=threshold?'passed':'rejected';m.closed=date(s);
 if(m.status==='passed'){
  if(m.kind==='admission'){
   const sent=sendCulturalLeagueAdmission(s,c.id,c.leader,m.target,{introducedBy:m.sponsor,prepaid:true});
   if(sent.ok){m.invitationId=sent.id;m.courierEscrow=0;c.cohesion=Math.min(100,c.cohesion+1)}else{m.status='lapsed';m.reason=sent.reason}
  }
  if(m.kind==='leadership'){confirmLeagueCoordinator(c,m.target);c.cohesion=Math.max(0,c.cohesion-8)}
  if(m.kind==='dues'){c.charter.dues=m.dues;c.cohesion=Math.max(0,c.cohesion-(m.dues>m.previousDues?2:0))}
  if(m.kind==='expulsion'&&!expelCulturalLeagueMember(s,c.id,m.target,m.id).ok)m.status='lapsed';
  if(m.kind==='dissolution'&&!dissolveCulturalLeague(s,c.id).ok)m.status='lapsed';
 }
 refundEscrow(s,m);
 c.motions.push({id:m.id,kind:m.kind,sponsor:m.sponsor,target:m.target,status:m.status,yes,eligible:m.electorate.length,at:date(s),...(m.kind==='dues'?{dues:m.dues,previousDues:m.previousDues}:{}),...(m.invitationId?{invitationId:m.invitationId}:{})});
 if(c.motions.length>30)c.motions.shift();
 if(m.electorate.includes(s.player)){s.log.unshift({year:s.year,month:s.month,en:`Cultural league ${m.kind} motion ${m.status}: ${yes} of ${m.electorate.length} supported it.${m.kind==='dues'?` Proposed quarterly dues: ${m.dues} treasury.`:''}`,zh:`文化共同体${{admission:'增员',leadership:'改选',expulsion:'逐出',dissolution:'解散',dues:'会费调整'}[m.kind]}议案${m.status==='passed'?'通过':m.status==='lapsed'?'失效':'未通过'}：${m.electorate.length}名成员中${yes}名赞成。${m.kind==='dues'?`拟议每季会费${m.dues}国库。`:''}`});s.log=s.log.slice(0,80)}
}
export function advanceCulturalLeagueMotions(s,{autoplayPlayer=false}={}){
 initializeCulturalLeaguePolitics(s);
 for(const m of s.world.culturalLeagueMotions){
  if(m.status!=='voting')continue;
  const c=league(s,m.leagueId);
  if(!c||c.leader!==m.leaderAtProposal||!m.electorate.every(id=>c.parties.includes(id))){m.status='lapsed';m.closed=date(s);refundEscrow(s,m);continue}
  if(now(s)>=m.noticeAt)for(const voter of m.electorate)if(!m.votes[voter]&&(autoplayPlayer||voter!==s.player))m.votes[voter]=aiVote(s,c,m,voter);
  if(now(s)>=m.closesAt)closeMotion(s,m,c);
 }
}
export function sendCulturalLeagueAdmission(s,leagueId,leader,target,{introducedBy=leader,prepaid=false}={}){
 initializeCulturalLeaguePolitics(s);
 const c=league(s,leagueId);
 if(!c||c.leader!==leader||!eligibleCulturalLeagueTargets(s,c,introducedBy).includes(target))return {ok:false,reason:'contact'};
 if(!prepaid&&s.factions[leader].treasury<2)return {ok:false,reason:'treasury'};
 if(s.world.culturalLeagueAdmissions.some(x=>x.leagueId===leagueId&&x.target===target&&(x.status==='pending'||now(s)-(x.sent.year*12+x.sent.month)<12)))return {ok:false,reason:'cooldown'};
 while(s.world.culturalLeagueAdmissions.length>=100){const index=s.world.culturalLeagueAdmissions.findIndex(x=>x.status!=='pending');if(index<0)return {ok:false,reason:'pending'};s.world.culturalLeagueAdmissions.splice(index,1)}
 if(!prepaid)s.factions[leader].treasury-=2;
 const x={id:s.world.nextCulturalLeagueAdmissionId++,leagueId,leader,target,introducedBy,status:'pending',phase:'outbound',remaining:2,sent:date(s),...(target===s.player?{humanRecipient:s.player}:{})};
 s.world.culturalLeagueAdmissions.push(x);return {ok:true,id:x.id,cost:2};
}
export function answerCulturalLeagueAdmission(s,id,decision){
 const x=s.world?.culturalLeagueAdmissions?.find(item=>item.id===Number(id)&&item.status==='pending'&&item.phase==='awaiting_player'&&item.humanRecipient===s.player);
 if(!x||!['accept','refuse','ignore'].includes(decision))return {ok:false,reason:'unavailable'};
 if(decision==='accept'&&s.factions[s.player].treasury<3)return {ok:false,reason:'treasury'};
 x.playerDecision=decision==='accept'?'accepted':decision==='refuse'?'refused':'no_reply';x.phase='return';x.remaining=2;return {ok:true};
}
function concludeAdmission(s,x,autoplayPlayer){
 if(x.status==='accepted'){
  const result=admitCulturalLeagueMember(s,x.leagueId,x.target,{introducedBy:x.introducedBy,consentingPlayer:autoplayPlayer||x.playerDecision==='accepted'});
  if(!result.ok){x.status='lapsed';x.reason=result.reason}
 }
 x.phase='delivered';x.delivered=date(s);delete x.sealed;
 if(x.leader===s.player||x.target===s.player){s.log.unshift({year:s.year,month:s.month,en:x.status==='accepted'?'A new member joined the cultural league.':'The cultural league invitation did not establish membership.',zh:x.status==='accepted'?'新成员加入文化共同体。':'文化共同体增员邀请未达成。'});s.log=s.log.slice(0,80)}
}
export function advanceCulturalLeagueAdmissions(s,roll,{autoplayPlayer=false}={}){
 initializeCulturalLeaguePolitics(s);
 for(const x of s.world.culturalLeagueAdmissions){
  if(x.status!=='pending')continue;
  if(x.phase==='awaiting_player'){if(--x.remaining<=0){x.playerDecision='no_reply';x.phase='return';x.remaining=2}continue}
  if(--x.remaining>0)continue;
  const c=league(s,x.leagueId);
  if(x.phase==='outbound'){
   if(!c||c.leader!==x.leader||c.parties.length>=5||c.parties.includes(x.target)){x.status='lapsed';concludeAdmission(s,x,autoplayPlayer);continue}
   if(roll(s,x.leader,x.id*31)<.08){x.status='no_reply';concludeAdmission(s,x,autoplayPlayer);continue}
   if(x.humanRecipient&&!autoplayPlayer){x.phase='awaiting_player';x.remaining=6;continue}
   const possible=alive(s,x.target)&&s.factions[x.target].treasury>=3&&culturalTraditionShare(s,x.target,c.tradition)>=25&&relation(s,x.target,x.leader)>=10&&!c.parties.some(id=>war(s,id,x.target));
   x.sealed=possible&&roll(s,x.target,x.id*31+1)<organizationReplyChance(s,x.target,x.leader,Math.min(.9,.55+Math.max(0,relation(s,x.target,x.leader))*.004))?'accepted':'refused';x.phase='return';x.remaining=2;continue;
  }
  if(x.phase==='confirmation'){x.status=roll(s,x.leader,x.id*31+3)<.08?'no_reply':x.provisional;delete x.provisional;concludeAdmission(s,x,autoplayPlayer);continue}
  const outcome=roll(s,x.leader,x.id*31+2)<.08?'no_reply':x.playerDecision??x.sealed;
  if(x.humanRecipient&&x.playerDecision==='accepted'){x.provisional=outcome;x.phase='confirmation';x.remaining=2;delete x.sealed;continue}
  x.status=outcome;concludeAdmission(s,x,autoplayPlayer);
 }
}
export function proposeCulturalLeagueMotionsAI(s,{autoplayPlayer=false}={}){
 if(s.month%6!==0)return;
 for(const c of s.world?.culturalLeagues||[]){
  if(c.status!=='active'||now(s)-(c.start.year*12+c.start.month)<6||s.world.culturalLeagueMotions.some(m=>m.leagueId===c.id&&m.status==='voting'))continue;
  const candidates=c.parties.filter(id=>(autoplayPlayer||id!==s.player)&&id!==c.leader&&s.factions[id]?.treasury>=2);
  if(c.actingLeader){const sponsor=(autoplayPlayer||c.leader!==s.player)&&s.factions[c.leader]?.treasury>=2?c.leader:candidates[0];if(sponsor){proposeCulturalLeagueMotion(s,c.id,sponsor,'leadership',sponsor);continue}}
  const challenger=candidates.find(id=>relation(s,id,c.leader)<-20&&c.cohesion<50);
  if(challenger){proposeCulturalLeagueMotion(s,c.id,challenger,'leadership',challenger);continue}
  const relief=candidates.find(id=>c.charter.dues>0&&(c.duesArrears?.[id]>=2||s.factions[id].treasury<8));
  if(relief){proposeCulturalLeagueMotion(s,c.id,relief,'dues',relief,{dues:c.charter.dues-1});continue}
  if(c.reserve<c.parties.length*2&&c.charter.dues<3&&(autoplayPlayer||c.leader!==s.player)&&s.factions[c.leader]?.treasury>=2){
   proposeCulturalLeagueMotion(s,c.id,c.leader,'dues',c.leader,{dues:c.charter.dues+1});continue
  }
  const sponsor=c.parties.find(id=>(autoplayPlayer||id!==s.player)&&s.factions[id]?.treasury>=4&&eligibleCulturalLeagueTargets(s,c,id).some(other=>relation(s,id,other)>=35));
  const target=sponsor&&eligibleCulturalLeagueTargets(s,c,sponsor).find(id=>relation(s,sponsor,id)>=35);
  if(target&&c.cohesion>=45){proposeCulturalLeagueMotion(s,c.id,sponsor,'admission',target);continue}
  const dissenter=candidates.find(id=>c.cohesion<25&&relation(s,id,c.leader)<-30);
  if(dissenter)proposeCulturalLeagueMotion(s,c.id,dissenter,'dissolution',dissenter);
 }
}
