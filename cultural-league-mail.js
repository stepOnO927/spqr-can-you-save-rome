import {FACTIONS} from './data.js?v=world-main-merge-1';
import {TRADITIONS} from './religious-demographics.js';
import {initializeMail,sendLetter} from './epistulae.js?v=world-main-merge-1';

const now=s=>s.year*12+s.month;
const faction=id=>FACTIONS[id]?.short||[id,id];
function received(s,spec,sent){
 const result=sendLetter(s,spec);
 if(!result.ok)return null;
 result.letter.created={...sent};result.letter.arrival=now(s);result.letter.delivery='received';
 return result.letter;
}

export function syncCulturalLeagueLetters(s){
 initializeMail(s);
 for(const o of s.world?.culturalLeagueOffers||[]){
  if(o.humanRecipient!==s.player)continue;
  if(o.status==='pending'&&o.phase==='awaiting_player'&&!o.mailId){
   const leader=faction(o.leader),other=faction(o.members.find(id=>id!==s.player)),tradition=TRADITIONS[o.tradition]?.name||[o.tradition,o.tradition];
   const letter=received(s,{senderInstitution:o.leader,senderFaction:o.leader,recipient:s.player,category:'diplomatic',priority:'important',subject:['Cultural league charter invitation','文化共同体章程邀请'],body:[`${leader[0]} invites us and ${other[0]} to form ${o.name} around ${tradition[0]}. The tradition shares are gameplay estimates. A reply does not yet form the league. Each court pays 3 treasury only if all agree and the charter concludes. Members keep separate territory, armies and diplomacy; quarterly dues of 1 support local patronage.`,`${leader[1]}邀请本方与${other[1]}围绕${tradition[1]}成立“${o.name}”。传统比例是游戏估算。回信不会立即成立组织；全体同意并完成往返后，各方才支付3国库。成员仍各自拥有领土、军队与外交权；每季缴1国库支持地方公共事务。`],options:['accept_cultural_league','refuse','ignore'],expires:now(s)+Math.max(0,o.remaining-1),context:{kind:'cultural_league_offer',offerId:o.id}},o.sent);
   if(letter)o.mailId=letter.id;
  }
  if(o.phase==='delivered'&&o.playerDecision&&!o.resultMailId){
   const accepted=o.status==='accepted',letter=received(s,{senderInstitution:o.leader,senderFaction:o.leader,recipient:s.player,category:'diplomatic',priority:'important',subject:accepted?['Cultural league formed','文化共同体已成立']:['Cultural league did not form','文化共同体未成立'],body:accepted?[`${o.name} is active. The agreed 3-treasury contribution was collected.`,`“${o.name}”已成立，约定的3国库会费已划拨。`]:[`${o.name} did not form. No membership contribution was collected.`,`“${o.name}”未能成立，没有扣除加入会费。`],options:[],context:{kind:'cultural_league_result',offerId:o.id}},o.delivered||{year:s.year,month:s.month});
   if(letter)o.resultMailId=letter.id;
  }
 }
 for(const x of s.world?.culturalLeagueAdmissions||[]){
  if(x.humanRecipient!==s.player)continue;
  const c=s.world.culturalLeagues.find(item=>item.id===x.leagueId),label=c?.name||x.leagueId,leader=faction(x.leader);
  if(x.status==='pending'&&x.phase==='awaiting_player'&&!x.mailId){
   const letter=received(s,{senderInstitution:x.leader,senderFaction:x.leader,recipient:s.player,category:'diplomatic',priority:'important',subject:['Cultural league membership invitation','文化共同体增员邀请'],body:[`${leader[0]} invites us to join ${label}. All current members have approved. Our reply still travels back; 3 treasury is due only if membership is later confirmed. The charter grants no military passage or shared sovereignty.`,`${leader[1]}邀请本方加入“${label}”，现有成员均已赞成。本方回信仍须送达；成员资格最终确认后才支付3国库。章程不赋予军事通行权，也不合并主权。`],options:['accept_cultural_admission','refuse','ignore'],expires:now(s)+Math.max(0,x.remaining-1),context:{kind:'cultural_league_admission',admissionId:x.id}},x.sent);
   if(letter)x.mailId=letter.id;
  }
  if(x.phase==='delivered'&&x.playerDecision&&!x.resultMailId){
   const accepted=x.status==='accepted',letter=received(s,{senderInstitution:x.leader,senderFaction:x.leader,recipient:s.player,category:'diplomatic',priority:'important',subject:accepted?['Cultural league membership confirmed','文化共同体成员资格已确认']:['Cultural league membership not concluded','未能加入文化共同体'],body:accepted?[`Membership in ${label} was confirmed; 3 treasury was paid.`,`本方加入“${label}”已获确认，支付了3国库。`]:[`The invitation to ${label} did not establish membership; no joining dues were taken.`,`加入“${label}”的邀请未达成；没有扣除加入会费。`],options:[],context:{kind:'cultural_league_admission_result',admissionId:x.id}},x.delivered||{year:s.year,month:s.month});
   if(letter)x.resultMailId=letter.id;
  }
 }
 for(const m of s.world?.culturalLeagueMotions||[]){
  if(!m.electorate.includes(s.player))continue;
  const c=s.world.culturalLeagues.find(item=>item.id===m.leagueId),label=c?.name||m.leagueId,target=faction(m.target);
  const issue={admission:[`inviting ${target[0]} to join, subject to its own consent`,`邀请${target[1]}加入，仍须对方同意`],leadership:[`electing ${target[0]} as coordinator`,`由${target[1]}担任召集者`],expulsion:[`expelling ${target[0]}`,`逐出${target[1]}`],dissolution:['dissolving the league','解散共同体'],dues:[`changing each member's quarterly dues from ${m.previousDues} to ${m.dues} treasury`,`将每国每季会费从${m.previousDues}国库改为${m.dues}国库`]}[m.kind];
  if(m.status==='voting'&&now(s)>=m.noticeAt&&!m.votes[s.player]&&!m.mailId){
   const threshold=m.kind==='admission'?m.electorate.length:m.kind==='leadership'?Math.floor(m.electorate.length/2)+1:Math.ceil(m.electorate.length*2/3);
   const letter=received(s,{senderInstitution:m.sponsor,senderFaction:m.sponsor,recipient:s.player,category:'diplomatic',priority:'important',subject:['Cultural league council ballot','文化共同体成员表决'],body:[`${label} votes on ${issue[0]}. ${threshold} of ${m.electorate.length} members must approve. Vote before the deadline; silence abstains.`,`${label}就${issue[1]}表决。${m.electorate.length}名成员中须${threshold}名赞成；截止前投票，未答复按弃权处理。`],options:['yes','no','abstain'],expires:m.closesAt-1,context:{kind:'cultural_league_motion',motionId:m.id}},m.opened);
   if(letter)m.mailId=letter.id;
  }
  if(m.status!=='voting'&&!m.resultMailId){
   const sender=m.sponsor===s.player?m.electorate.find(id=>id!==s.player&&s.factions[id]):m.sponsor;
   if(!sender)continue;
   const yes=Object.values(m.votes).filter(v=>v==='yes').length,letter=received(s,{senderInstitution:sender,senderFaction:sender,recipient:s.player,category:'diplomatic',priority:'important',subject:['Cultural league council decision','文化共同体议事结果'],body:[`${label}: the ${m.kind} motion ${m.status==='passed'?'passed':m.status==='lapsed'?'lapsed':'failed'}; ${yes} of ${m.electorate.length} approved.${m.kind==='admission'&&m.status==='passed'?' An invitation was sent; membership still needs the recipient’s consent.':''}${m.kind==='dues'?` Proposed quarterly dues were ${m.dues} treasury per member; ${m.status==='passed'?'the new rate applies to future quarters':'the former rate remains'}.`:''}`,`${label}：${{admission:'增员',leadership:'改选',expulsion:'逐出',dissolution:'解散',dues:'会费调整'}[m.kind]}议案${m.status==='passed'?'通过':m.status==='lapsed'?'失效':'未通过'}；${m.electorate.length}名成员中${yes}名赞成。${m.kind==='admission'&&m.status==='passed'?'邀请已寄出，仍须受邀方同意。':''}${m.kind==='dues'?`拟议每季每国${m.dues}国库；${m.status==='passed'?'新费率从下季生效':'原费率不变'}。`:''}`],options:[],context:{kind:'cultural_league_motion_result',motionId:m.id}},m.closed||{year:s.year,month:s.month});
   if(letter)m.resultMailId=letter.id;
  }
 }
}
